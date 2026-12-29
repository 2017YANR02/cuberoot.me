import AppKit
import AVFoundation
import Combine

import MetalFX
import VideoToolbox

// A bounded hardware decode / MetalFX path. The original AV layer remains the
// fallback on Macs without the required GPU or on a stream with a new format.
private final class StudioScaler: @unchecked Sendable {
    let view = CAMetalLayer()
    private let scaler: MTLFXSpatialScaler
    private let queue: MTLCommandQueue
    private let target: MTLTexture
    private let cache: CVMetalTextureCache
    private var decoder: VTDecompressionSession?
    private let slots = DispatchSemaphore(value: 2)
    private let lock = NSLock()
    private var failed = false
    private var total = 0
    private var closed = false
    var stats: (Bool,Int) { lock.withLock { (failed,total) } }
    init?(width: Int, height: Int) {
        guard let device = MTLCreateSystemDefaultDevice(), MTLFXSpatialScalerDescriptor.supportsDevice(device),
              let commands = device.makeCommandQueue(), width >= 1920, width*9 == height*16 else { return nil }
        let description = MTLFXSpatialScalerDescriptor()
        description.inputWidth = 1920
        description.inputHeight = 1080
        description.outputWidth = width
        description.outputHeight = height
        description.colorTextureFormat = .bgra8Unorm
        description.outputTextureFormat = .bgra8Unorm
        description.colorProcessingMode = .perceptual
        guard let effect = description.makeSpatialScaler(device: device) else { return nil }
        let texture = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .bgra8Unorm, width: width, height: height, mipmapped: false)
        texture.storageMode = .private
        texture.usage = effect.outputTextureUsage
        var pool: CVMetalTextureCache?
        guard let output = device.makeTexture(descriptor: texture),
              CVMetalTextureCacheCreate(nil, nil, device, nil, &pool) == 0, let pool else { return nil }
        queue = commands
        scaler = effect
        cache = pool
        target = output
        view.device = device
        view.pixelFormat = .bgra8Unorm
        view.framebufferOnly = false
        view.colorspace = CGColorSpace(name: CGColorSpace.sRGB)
        view.drawableSize = CGSize(width: width, height: height)
        view.maximumDrawableCount = 3
    }
    func close() { lock.withLock { closed = true } }
    private func fail() { lock.withLock { failed = true } }
    deinit { if let decoder { VTDecompressionSessionInvalidate(decoder) } }
    func decode(_ sample: CMSampleBuffer) {
        guard !lock.withLock({ closed || failed }), let format = sample.formatDescription else { return }
        if decoder == nil {
            let attrs: [CFString: Any] = [kCVPixelBufferPixelFormatTypeKey: kCVPixelFormatType_32BGRA,
                kCVPixelBufferMetalCompatibilityKey: true, kCVPixelBufferIOSurfacePropertiesKey: [:]]
            let spec: [CFString: Any] = [kVTVideoDecoderSpecification_RequireHardwareAcceleratedVideoDecoder: true]
            guard VTDecompressionSessionCreate(allocator: nil, formatDescription: format, decoderSpecification: spec as CFDictionary,
                imageBufferAttributes: attrs as CFDictionary, outputCallback: nil, decompressionSessionOut: &decoder) == 0 else { fail(); return }
            if let decoder { VTSessionSetProperty(decoder, key: kVTDecompressionPropertyKey_RealTime, value: kCFBooleanTrue) }
        }
        guard let decoder else { return }
        let result = VTDecompressionSessionDecodeFrame(decoder, sampleBuffer: sample, flags: [], infoFlagsOut: nil) {
            [weak self] status, _, image, _, _ in
            guard let self, status == 0, let image else { self?.fail(); return }
            self.render(image)
        }
        if result != 0 { fail() }
    }
    private func render(_ pixel: CVPixelBuffer) {
        guard CVPixelBufferGetWidth(pixel) == 1920, CVPixelBufferGetHeight(pixel) == 1080 else { fail(); return }
        guard slots.wait(timeout: .now()) == .success else { return }
        var source: CVMetalTexture?
        guard CVMetalTextureCacheCreateTextureFromImage(nil, cache, pixel, nil, .bgra8Unorm, 1920, 1080, 0, &source) == 0,
              let source, let color = CVMetalTextureGetTexture(source), let buffer = queue.makeCommandBuffer(),
              let drawable = view.nextDrawable(), drawable.texture.width == target.width, drawable.texture.height == target.height
        else { slots.signal(); fail(); return }
        scaler.colorTexture = color
        scaler.outputTexture = target
        scaler.encode(commandBuffer: buffer)
        guard let blit = buffer.makeBlitCommandEncoder() else { slots.signal(); fail(); return }
        blit.copy(from: target, to: drawable.texture)
        blit.endEncoding()
        drawable.addPresentedHandler { [weak self] _ in
            guard let self else { return }
            self.lock.withLock { self.total += 1 }
        }
        buffer.present(drawable)
        buffer.addCompletedHandler { [weak self, slots] command in
            withExtendedLifetime((source,pixel)) {}
            if command.status == .error { self?.fail() }
            slots.signal()
        }
        buffer.commit()
    }
}

// Reassemble the NVENC Annex B byte stream across arbitrary SSH packet boundaries.
// The receiver inserts AUD markers so multiple slices belong to the same frame.
private final class VideoReader {
    private let marker = Data([0, 0, 1])
    private var buffer = Data()
    private var offset = 0
    private var sps = Data(), pps = Data(), frame = Data()
    private var format: CMVideoFormatDescription?
    private var serial: Int64 = 0
    private let submit: (CMSampleBuffer) -> Void
    init(submit: @escaping (CMSampleBuffer) -> Void) { self.submit = submit }

    func read(_ input: FileHandle) {
        while true {
            let bytes = input.availableData
            guard !bytes.isEmpty else { return }
            buffer.append(bytes)
            while let range = buffer.range(of: marker, in: offset..<buffer.endIndex) {
                var end = range.lowerBound
                while end > buffer.startIndex && buffer[end-1] == 0 { end -= 1 }
                if end > buffer.startIndex { consume(Data(buffer[..<end])) }
                buffer.removeSubrange(..<range.upperBound)
                offset = buffer.startIndex
            }
            guard buffer.count < 12_000_000, frame.count < 12_000_000 else { return }
            offset = max(buffer.startIndex, buffer.endIndex - 2)
        }
    }

    private func consume(_ nal: Data) {
        switch nal[0] & 31 {
        case 9:
            emit()
            frame.removeAll(keepingCapacity: true)
        case 7:
            if sps != nal { sps = nal; format = nil }
        case 8:
            if pps != nal { pps = nal; format = nil }
        case 1, 5:
            var length = UInt32(nal.count).bigEndian
            withUnsafeBytes(of: &length) { frame.append(contentsOf: $0) }
            frame.append(nal)
        default: break
        }
    }

    private func emit() {
        guard !frame.isEmpty, !sps.isEmpty, !pps.isEmpty else { return }
        if format == nil {
            let result = sps.withUnsafeBytes { a in pps.withUnsafeBytes { b in
                CMVideoFormatDescriptionCreateFromH264ParameterSets(
                    allocator: nil, parameterSetCount: 2,
                    parameterSetPointers: [a.bindMemory(to: UInt8.self).baseAddress!, b.bindMemory(to: UInt8.self).baseAddress!],
                    parameterSetSizes: [a.count, b.count], nalUnitHeaderLength: 4, formatDescriptionOut: &format)
            }}
            guard result == noErr else { return }
        }
        var storage: CMBlockBuffer?
        guard let format, CMBlockBufferCreateWithMemoryBlock(allocator: nil, memoryBlock: nil,
            blockLength: frame.count, blockAllocator: nil, customBlockSource: nil, offsetToData: 0,
            dataLength: frame.count, flags: 0, blockBufferOut: &storage) == noErr, let storage else { return }
        guard frame.withUnsafeBytes({ CMBlockBufferReplaceDataBytes(with: $0.baseAddress!, blockBuffer: storage,
            offsetIntoDestination: 0, dataLength: $0.count) }) == noErr else { return }
        var sample: CMSampleBuffer?
        var timing = CMSampleTimingInfo(duration: CMTime(value: 1, timescale: 60),
            presentationTimeStamp: CMTime(value: serial, timescale: 60), decodeTimeStamp: .invalid)
        serial += 1
        var size = frame.count
        guard CMSampleBufferCreateReady(allocator: nil, dataBuffer: storage, formatDescription: format,
            sampleCount: 1, sampleTimingEntryCount: 1, sampleTimingArray: &timing,
            sampleSizeEntryCount: 1, sampleSizeArray: &size, sampleBufferOut: &sample) == noErr, let sample else { return }
        guard let array = CMSampleBufferGetSampleAttachmentsArray(sample, createIfNecessary: true) else { return }
        let attributes = unsafeBitCast(CFArrayGetValueAtIndex(array, 0), to: CFMutableDictionary.self)
        CFDictionarySetValue(attributes, Unmanaged.passUnretained(kCMSampleAttachmentKey_DisplayImmediately).toOpaque(),
                             Unmanaged.passUnretained(kCFBooleanTrue).toOpaque())
        submit(sample)
    }
}

private final class ProjectionWindow: NSWindow {
    var stop: (() -> Void)?
    var switchMode: (() -> Void)?
    // Extending the Windows desktop creates a display on the PC. It does
    // not give the video receiver exclusive use of the Mac's workspace.
    static func previewFrame(on screen: NSScreen, avoiding workspace: NSWindow?) -> CGRect {
        let area = screen.visibleFrame.insetBy(dx: 16, dy: 16)
        let video = CGSize(width: 16, height: 9)
        let maxWidth = min(960, area.width * 0.48)
        var slot = area
        if let workspace, workspace.isVisible, workspace.screen == screen {
            let frame = workspace.frame
            let left = frame.minX - area.minX - 16
            let right = area.maxX - frame.maxX - 16
            if max(left, right) >= 480 {
                slot.size.width = max(left, right)
                if right >= left { slot.origin.x = area.maxX - right }
            }
        }
        slot.size.height -= 48 // Leave space for the native title bar.
        let width = min(maxWidth, slot.width)
        let box = CGRect(x: slot.maxX - width, y: slot.minY, width: width, height: slot.height)
        return AVMakeRect(aspectRatio: video, insideRect: box).integral
    }
    @objc func toggleMode() { switchMode?() }
    @objc func disconnect() { stop?() }
    override var canBecomeKey: Bool { true }
    override func keyDown(with event: NSEvent) {
        if event.keyCode == 53 { stop?() }
    }
    override func cancelOperation(_ sender: Any?) { stop?() }
    override func performClose(_ sender: Any?) { stop?() }
    override func close() {
        if let stop { stop() } else { super.close() }
    }
}

final class WindowsProjection: ObservableObject {
    @Published private(set) var active = false
    @Published private(set) var message = ""
    @Published private(set) var mirroring = false
    private var process: Process?
    private var window: ProjectionWindow?
    private var timer: Timer?
    private var last = Date()
    private var received = 0
    private var scaler: StudioScaler?

    var presenting: Bool { active && received > 0 }
    static var studioDisplay: NSScreen? {
        NSScreen.screens.first { screen in
            guard let id = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? UInt32,
                  CGDisplayIsInMirrorSet(id) == 0 else { return false }
            return screen.localizedName.contains("Studio Display") ||
                (CGDisplayVendorNumber(id) == 1552 && CGDisplayModelNumber(id) == 44610)
        }
    }

    func startOnMini(mirror: Bool = false) {
        let resources = FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent("Applications/CubeRoot Mini.app/Contents/Resources")
        guard FileManager.default.fileExists(atPath: resources.appendingPathComponent("projection.py").path) else {
            message = localized("请更新 CubeRoot Mini 后再投屏。", "Update CubeRoot Mini to receive Windows video.")
            return
        }
        start(in: resources, mirror: mirror, direct: true)
    }

    func start(in directory: URL, mirror: Bool = false, direct: Bool = false) {
        guard !active else { return }
        guard let screen = Self.studioDisplay else {
            message = localized("请先连接 Studio Display 并关闭镜像。", "Connect Studio Display and turn off mirroring first.")
            return
        }
        mirroring = mirror
        let pipe = Pipe(), task = Process()
        task.currentDirectoryURL = directory
        task.executableURL = URL(fileURLWithPath: "/usr/bin/python3")
        let script = directory.appendingPathComponent(direct ? "autocast.py" : "agent.py")
        task.arguments = (direct ? ["-I", "-B"] : []) + ["-u", script.path, mirror ? "--project" : "--extend"]
        task.standardOutput = pipe
        task.standardInput = FileHandle.nullDevice
        do { try task.run() } catch { message = error.localizedDescription; return }
        process = task
        active = true
        received = 0
        last = Date()
        message = localized("正在连接 Windows…", "Connecting to Windows…")
        // Background scene changes can arrive with no main window.
        let workspace = NSApp.windows.first { $0.isMainWindow && $0.screen == screen }
            ?? NSApp.windows.first { $0.isVisible && $0.canBecomeMain && $0.screen == screen }
        let windowed = direct || workspace != nil || screen == NSScreen.screens.first
        let frame = windowed ? ProjectionWindow.previewFrame(on: screen, avoiding: workspace) : screen.frame
        let style: NSWindow.StyleMask = windowed ? [.titled, .closable, .miniaturizable, .resizable] : .borderless
        let panel = ProjectionWindow(contentRect: frame, styleMask: style, backing: .buffered, defer: false)
        panel.isReleasedWhenClosed = false
        panel.title = "Alienware M17 R4"
        if windowed {
            panel.collectionBehavior = [.fullScreenPrimary]
            panel.contentMinSize = CGSize(width: 480, height: 270)
            panel.contentAspectRatio = CGSize(width: 16, height: 9)
        }
        panel.backgroundColor = .black
        panel.stop = { [weak self] in self?.stop() }
        if direct {
            panel.switchMode = { [weak self] in
                self?.stop()
                self?.startOnMini(mirror: !mirror)
            }
            let menu = NSMenu()
            let mode = mirror ? localized("扩展桌面", "Extend Desktop") : localized("镜像模式", "Mirror")
            menu.addItem(withTitle: mode, action: #selector(ProjectionWindow.toggleMode), keyEquivalent: "").target = panel
            menu.addItem(withTitle: localized("停止投屏", "Stop projection"), action: #selector(ProjectionWindow.disconnect), keyEquivalent: "").target = panel
            panel.contentView?.menu = menu
        }
        let layer = AVSampleBufferDisplayLayer()
        layer.videoGravity = .resizeAspect
        let size = screen.convertRectToBacking(screen.frame).size
        let fx = StudioScaler(width: Int(size.width), height: Int(size.height))
        scaler = fx
        let surface: CALayer = fx?.view ?? layer
        surface.contentsScale = screen.backingScaleFactor
        panel.contentView?.layer = surface
        panel.contentView?.wantsLayer = true
        fx?.view.drawableSize = size
        window = panel
        // Present once. Minimize, resize, Spaces and keyboard focus then
        // belong to the user, even if the decoder switches to its fallback.
        var presented = false
        let present = { [weak panel, weak workspace] in
            guard !presented, let panel else { return }
            presented = true
            if windowed {
                if let workspace, workspace.isVisible, panel.frame.intersects(workspace.frame) {
                    panel.order(.below, relativeTo: workspace.windowNumber)
                } else {
                    panel.orderFront(nil)
                }
            } else {
                panel.makeKeyAndOrderFront(nil)
            }
        }
        let renderer = layer.sampleBufferRenderer
        let source = pipe.fileHandleForReading
        DispatchQueue.global(qos: .userInteractive).async { [weak self] in
            var count = 0, previous = 0, firstSample = true
            var began = ProcessInfo.processInfo.systemUptime
            let reader = VideoReader { [weak self] sample in
                if firstSample {
                    firstSample = false
                    DispatchQueue.main.async { [weak self] in
                        guard self?.process === task else { return }
                        present()
                    }
                }
                if let fx, !fx.stats.0 { fx.decode(sample) }
                else { renderer.enqueue(sample) }
                count += 1
                let now = ProcessInfo.processInfo.systemUptime
                if now - began >= 1 {
                    let rate = Int((Double(count) / (now - began)).rounded())
                    let stats = fx?.stats
                    let presented = stats?.1 ?? 0
                    let fps = Int((Double(presented - previous) / (now - began)).rounded())
                    previous = presented
                    let quality = stats?.0 == false ? "MetalFX \(Int(size.width)) × \(Int(size.height))  \(fps) fps" : "1080p"
                    if stats?.0 == false && fps > 0 { NSLog("CubeRoot projection %@, received %d fps", quality, rate) }
                    count = 0
                    began = now
                    DispatchQueue.main.async { [weak self] in
                        guard let self, self.process === task, self.received > 0 else { return }
                        self.message = quality + "  " + localized("每秒接收 \(rate) 帧。按 Esc 停止并恢复原模式。", "Receiving \(rate) fps. Press Esc to restore the previous mode.")
                    }
                }
            }
            reader.read(source)
            try? source.close()
            DispatchQueue.main.async { [weak self] in
                guard let self, self.process === task else { return }
                let reason = mirror ? localized("请检查 Windows 登录和有线连接。", "Check the Windows login and wired connection.")
                    : localized("扩展未启动，请检查 Windows 虚拟显示驱动和有线连接。", "Check the Windows virtual display driver and wired connection.")
                self.stop(error: self.received == 0 ? reason : "")
            }
        }
        timer = Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { [weak self] _ in
            guard let self, let panel = self.window else { return }
            guard let target = Self.studioDisplay else { self.stop(); return }
            if renderer.status == .failed || (self.received == 0 && Date().timeIntervalSince(self.last) > 18) {
                self.stop(error: localized("未能播放 Windows 画面，请重新连接。", "Could not play the Windows desktop. Reconnect to try again."))
                return
            }
            if let effect = self.scaler, effect.stats.0 {
                panel.contentView?.layer = layer
                self.scaler = nil
                self.received = 0
                self.last = Date()
            }
            if (layer.isReadyForDisplay || (self.scaler?.stats.1 ?? 0) > 0) && self.received == 0 {
                self.received = 1
                self.message = localized("按 Esc 停止投屏并恢复原模式。", "Press Esc to stop and restore the previous mode.")
                present()
            }
            if !windowed && panel.isVisible && panel.frame != target.frame { panel.setFrame(target.frame, display: true) }
        }
    }

    func stop(error: String = "") {
        timer?.invalidate()
        timer = nil
        if let task = process, task.isRunning { task.terminate() }
        process = nil
        scaler?.close()
        scaler = nil
        window?.stop = nil
        window?.close()
        window = nil
        active = false
        message = error
    }
}
