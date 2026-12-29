import ScreenCaptureKit
import CoreImage
import ImageIO
import AppKit

// A real key window on the virtual display resigns the previous editor.
// Only events delivered to this window can go to Windows.
private final class StudioKeyboardWindow: NSWindow {
    var forward: ((NSEvent) -> Void)?
    var lostFocus: (() -> Void)?
    override var canBecomeKey: Bool { true }
    override func sendEvent(_ event: NSEvent) {
        switch event.type {
        case .keyDown, .keyUp, .flagsChanged: forward?(event)
        default: super.sendEvent(event)
        }
    }
    override func performKeyEquivalent(with event: NSEvent) -> Bool {
        guard isKeyWindow, event.type == .keyDown else { return false }
        forward?(event)
        return true
    }
    override func resignKey() {
        super.resignKey()
        lostFocus?()
    }
}

// A second, wired destination for the Mini's real display. Only the
// authenticated control session talks to the Pro. Pixels go straight to the
// existing CubeRootCross named pipe over the Mini's wired SSH connection.
final class MiniWindowsOutput: NSObject, SCStreamDelegate, SCStreamOutput {
    private var media: FileHandle?
    private let captureQueue = DispatchQueue(label: "me.cuberoot.mini.windows.frames", qos: .userInteractive)
    private let encoder = DispatchQueue(label: "me.cuberoot.mini.windows.encode", qos: .userInitiated)
    private let wire = DispatchQueue(label: "me.cuberoot.mini.windows.wire", qos: .userInitiated)
    private let context = CIContext(options: [.cacheIntermediates: false])
    private let letterboxColor = CGColor(gray: 0, alpha: 1)
    private let display: SCDisplay
    private let apps: [SCRunningApplication]
    private var stream: SCStream?
    private let report: (String) -> Void
    private let finish: (String) -> Void
    private var timer: Timer?
    private var closed = false
    private var connected = false
    private var live = false
    private var supportsInput = false
    private var granted = false
    var receiverEvent: ((String) -> Void)?
    func grantInput(_ enabled: Bool) {
        guard granted != enabled else { return }
        granted = enabled
        if !enabled { updatePointer(false) }
        if connected && !closed { sendMode() }
    }
    // In a direct Studio cast the virtual display stays connected even
    // when the user switches the Alienware back to its Windows desktop.
    private let studioExtension: Bool
    private var tap: CFMachPort?
    private var localUntil: TimeInterval = 0
    private var mouse = CRWindowsMouse()
    private var driving = false
    private var supportsKeys = false
    private var supportsClipboard = false
    private var windowsRevision: UInt32?
    private var localRevision = 0
    private var copyRevision: UInt32?
    private static let maxText = 256 * 1024
    private var keyboard: StudioKeyboardWindow?
    private var held = Set<Int>()
    private var commandKeys = Set<Int>()

    private func focusWindows() {
        guard supportsKeys, keyboard == nil, let screen = NSScreen.screens.first(where: {
            $0.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? UInt32 == display.displayID
        }) else { return }
        let frame = NSRect(x: screen.frame.midX, y: screen.frame.midY, width: 2, height: 2)
        let panel = StudioKeyboardWindow(contentRect: frame, styleMask: .borderless, backing: .buffered, defer: false)
        panel.isReleasedWhenClosed = false
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.ignoresMouseEvents = true
        panel.collectionBehavior = [.canJoinAllSpaces, .ignoresCycle]
        panel.forward = { [weak self] in self?.routeKey($0) }
        panel.lostFocus = { [weak self] in self?.releaseKeyboard(restore: false) }
        keyboard = panel
        NSApp.activate(ignoringOtherApps: true)
        panel.makeKeyAndOrderFront(nil)
    }

    private func releaseKeyboard(restore: Bool) {
        guard let panel = keyboard else { return }
        keyboard = nil
        panel.lostFocus = nil
        held.removeAll()
        commandKeys.removeAll()
        sendInput([14, 0, 0])
        if restore && NSApp.isActive { NSApp.hide(nil) }
        panel.orderOut(nil)
    }

    private func routeKey(_ event: NSEvent) {
        guard keyboard?.isKeyWindow == true, NSApp.isActive, driving, granted, pointerReady,
              ProcessInfo.processInfo.systemUptime < localUntil else { releasePointer(); return }
        if event.keyCode == 53 && event.modifierFlags.contains(.control) {
            releasePointer()
            let main = CGDisplayBounds(CGMainDisplayID())
            CGWarpMouseCursorPosition(CGPoint(x: main.midX, y: main.midY))
            return
        }
        let phase = event.type == .flagsChanged ? 2 : event.type == .keyDown ? 1 : 0
        let flags = CGEventFlags(rawValue: UInt64(event.modifierFlags.rawValue))
        guard let (code, down) = WindowsKey.mapped(Int(event.keyCode), phase: phase, flags: flags) else { return }
        if phase == 1 && event.isARepeat && !held.contains(code) { return }
        // A modifier may already be held when this window takes focus.
        // AppKit can also consume keyUp for a Command key equivalent.
        if phase == 1 {
            for (mask, vk): (CGEventFlags, Int) in [(.maskCommand, 17), (.maskShift, 16), (.maskAlternate, 18), (.maskControl, 91)] {
                if flags.contains(mask), held.insert(vk).inserted { sendInput([14, Int32(vk), 1]) }
            }
            if flags.contains(.maskCommand) { commandKeys.insert(code) }
        } else if !down && code == 17 {
            for key in commandKeys where held.remove(key) != nil { sendInput([14, Int32(key), 0]) }
            commandKeys.removeAll()
        } else if !down {
            commandKeys.remove(code)
        }
        if down {
            if !held.insert(code).inserted && phase == 2 { return }
        } else if held.remove(code) == nil { return }
        if down && held.contains(17) && !held.contains(18) && !held.contains(91) && !held.contains(16),
           routeClipboard(code) { return }
        sendInput([14, Int32(code), down ? 1 : 0])
    }

    // Leave the Windows clipboard alone until an explicit paste. Only a
    // copy/cut sent from this window can return text to the Mac.
    private func routeClipboard(_ code: Int) -> Bool {
        guard supportsClipboard, let expected = windowsRevision, [67, 88, 86].contains(code) else { return false }
        let board = NSPasteboard.general
        let revision = board.changeCount
        var data = Data()
        if code == 86 {
            guard revision != localRevision else { return false }
            let types = board.types ?? []
            if types.contains(.fileURL) { return true }
            guard types.contains(.string) else { return false }
            guard !types.contains(where: { ["org.nspasteboard.ConcealedType", "org.nspasteboard.TransientType",
                                            "org.nspasteboard.AutoGeneratedType"].contains($0.rawValue) }),
                  let value = board.string(forType: .string), !value.isEmpty,
                  value.utf8.count <= Self.maxText, revision == board.changeCount else { return true }
            let windows = value.replacingOccurrences(of: "\r\n", with: "\n")
                .replacingOccurrences(of: "\n", with: "\r\n")
            guard windows.utf8.count <= Self.maxText else { return true }
            data = Data(windows.utf8)
        } else {
            copyRevision = UInt32(truncatingIfNeeded: revision)
        }
        sendInput([15, Int32(code), Int32(truncatingIfNeeded: revision), Int32(bitPattern: expected), Int32(data.count)], data)
        return true
    }

    private func receiveCopy(_ line: String) {
        let fields = line.split(separator: " ", maxSplits: 2)
        let board = NSPasteboard.general
        guard fields.count == 3, let source = UInt32(fields[1]), source == copyRevision,
              source == UInt32(truncatingIfNeeded: board.changeCount), granted, tap != nil,
              ProcessInfo.processInfo.systemUptime < localUntil,
              let data = Data(base64Encoded: String(fields[2])), data.count <= Self.maxText,
              let value = String(data: data, encoding: .utf8) else { return }
        copyRevision = nil
        board.prepareForNewContents(with: .currentHostOnly)
        board.setString(value.replacingOccurrences(of: "\r\n", with: "\n"), forType: .string)
        localRevision = board.changeCount
    }

    private func sendPointer(_ x: Int32, _ y: Int32 = 0) {
        // Same big-endian type 6 packet as the Pro, serialized with video.
        sendInput([6, x, y, mouse.buttons, mouse.vertical, mouse.horizontal])
    }
    private func sendInput(_ fields: [Int32], _ payload: Data = Data()) {
        let packet = fields.map { $0.bigEndian }.withUnsafeBytes { Data($0) } + payload
        wire.async { [weak self] in self?.write(packet) }
    }
    private func releasePointer() {
        guard driving else { return }
        releaseKeyboard(restore: true)
        driving = false
        mouse = CRWindowsMouse()
        sendPointer(-1)
    }
    private func routePointer(_ type: CGEventType, _ event: CGEvent) -> Bool {
        guard type != .tapDisabledByTimeout, type != .tapDisabledByUserInput,
              granted, pointerReady, ProcessInfo.processInfo.systemUptime < localUntil,
              CRExtensionEvent(type, event, CGDisplayBounds(display.displayID), &mouse) else {
            releasePointer()
            return false
        }
        driving = true
        sendPointer(Int32(mouse.position.x), Int32(mouse.position.y))
        if type == .leftMouseDown || type == .rightMouseDown { focusWindows() }
        return true
    }
    private func updatePointer(_ local: Bool) {
        guard studioExtension else { return }
        guard local, granted, pointerReady else {
            localUntil = 0
            releasePointer()
            copyRevision = nil
            windowsRevision = nil
            if let tap {
                CFMachPortInvalidate(tap)
                self.tap = nil
                if supportsClipboard { report("images-off") }
            }
            return
        }
        localUntil = ProcessInfo.processInfo.systemUptime + 1.15
        if let tap {
            if !CGEvent.tapIsEnabled(tap: tap) { CGEvent.tapEnable(tap: tap, enable: true) }
            return
        }
        MiniAllowContinuousMotion()
        guard let port = CGEvent.tapCreate(tap: .cgSessionEventTap, place: .tailAppendEventTap,
            options: .defaultTap, eventsOfInterest: CRExtensionMask(), callback: { _, type, event, info in
                let owner = Unmanaged<MiniWindowsOutput>.fromOpaque(info!).takeUnretainedValue()
                return owner.routePointer(type, event) ? nil : Unmanaged.passUnretained(event)
            }, userInfo: Unmanaged.passUnretained(self).toOpaque()),
            let source = CFMachPortCreateRunLoopSource(nil, port, 0) else { return }
        tap = port
        if supportsClipboard { report("images-on") }
        CFRunLoopAddSource(CFRunLoopGetMain(), source, .commonModes)
    }
    private func sendMode() {
        // Legacy receivers understand only the original view-only heartbeat.
        let mode: UInt8 = supportsInput ? (granted && pointerReady ? 11 : 10) : 2
        // Swiping must work from either desktop. local-pointer only exists
        // while the Alienware is already showing its Windows desktop.
        if studioExtension { MiniSetSwipeDisplay(mode == 11 ? display.displayID : 0) }
        wire.async { [weak self] in self?.write(Data([0, 0, 0, mode])) }
    }
    private let warm: Bool
    // Capture queue only. A hidden Mini retains one current sample locally.
    private var paused = true
    private var announced = false
    private var firstAfterResume = false
    private var received = 0
    private var lastReply = ProcessInfo.processInfo.systemUptime
    // Read on the main queue. A receiver heartbeat alone is insufficient
    // when an outstanding frame has stopped being displayed.
    private var viewport = CGRect.zero
    // The helper reports positions on the 1080p panel, including any bars.
    // Reject clicks outside the image, but always finish a drag at the edge.
    func mappedMouse(_ input: MiniInput) -> MiniInput? {
        guard viewport.width > 1, viewport.height > 1 else { return nil }
        let x = input.x * 1919 - viewport.minX, y = input.y * 1079 - viewport.minY
        if input.action == .down || input.action == .scroll {
            guard x >= 0, y >= 0, x < viewport.width, y < viewport.height else { return nil }
        }
        var result = input
        result.x = min(1, max(0, x / (viewport.width-1)))
        result.y = min(1, max(0, y / (viewport.height-1)))
        return result
    }
    private var stalled = false
    var pointerReady: Bool {
        live && !closed && !stalled && ProcessInfo.processInfo.systemUptime - lastReply < 1.35
    }
    private var lastStatus = ProcessInfo.processInfo.systemUptime
    // Confined to captureQueue. Never buffer a train of old images, but keep
    // the final update if the desktop stops changing during back pressure.
    private var pending: CVPixelBuffer?
    // Compare with the last submitted frame, never a capture discarded by
    // back pressure. A retained buffer also supplies the idle lossless redraw.
    private var previous: CVPixelBuffer?
    private static let lanes = (0..<4).map { CGRect(x: 0, y: $0 * 270, width: 1920, height: 270) }
    private var refinement = Array(repeating: CGRect.null, count: lanes.count)
    private var lastLossy: TimeInterval = 0
    private var outstanding = 0
    private var awaitingAckSince: TimeInterval = 0

    init(_ display: SCDisplay, apps: [SCRunningApplication], warm: Bool = false, studioExtension: Bool,
         report: @escaping (String) -> Void, finish: @escaping (String) -> Void) {
        self.display = display
        self.apps = apps
        self.warm = warm
        self.studioExtension = studioExtension
        self.report = report
        self.finish = finish
    }

    func start(_ socket: FileHandle) {
        media = socket
        // Prepare the surface while the wired SSH transport starts.
        Task { @MainActor in
            do { try await self.beginCapture() } catch { self.fail("capture") }
        }
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            var data = Data()
            do {
                while let bytes = try MiniWire.readChunk(socket, size: 16384) {
                    data.append(bytes)
                    while let newline = data.firstIndex(of: 10) {
                        let line = String(decoding: data[..<newline], as: UTF8.self)
                        data.removeSubrange(...newline)
                        DispatchQueue.main.async { [weak self] in self?.receive(line) }
                    }
                    if data.count > Self.maxText * 4 / 3 + 64 { break }
                }
            } catch {}
            DispatchQueue.main.async { [weak self] in self?.fail("receiver") }
        }
        let beat = Timer(timeInterval: 0.5, repeats: true) { [weak self] _ in self?.pulse() }
        timer = beat
        RunLoop.main.add(beat, forMode: .common)
    }

    private func receive(_ line: String) {
        guard !closed else { return }
        lastReply = ProcessInfo.processInfo.systemUptime
        if !connected {
            guard line == "hello" else { fail("handshake"); return }
            connected = true
            pulse()
            captureQueue.async { [self] in
                paused = warm
                announced = true
                if warm { DispatchQueue.main.async { self.report("standby") } }
                pump()
            }
        } else if line == "local-pointer" || line == "viewer" {
            updatePointer(line == "local-pointer")
        } else if line == "mini-clipboard", studioExtension {
            supportsClipboard = true
        } else if supportsClipboard, line.hasPrefix("clip "), let version = UInt32(line.dropFirst(5)) {
            windowsRevision = version
            localRevision = NSPasteboard.general.changeCount
        } else if supportsClipboard, line.hasPrefix("copied ") {
            receiveCopy(line)
        } else if line == "mini-keys" {
            supportsKeys = true
        } else if line == "mini-input" && !supportsInput {
            supportsInput = true
            sendMode()
        } else if warm && (line == "go" || line == "pause") {
            live = false
            grantInput(false)
            let resume = line == "go"
            captureQueue.async { [self] in
                guard announced, paused == resume else { return }
                paused = !resume
                pending = pending ?? previous
                previous = nil
                refinement = Array(repeating: .null, count: Self.lanes.count)
                firstAfterResume = resume
                if !resume { DispatchQueue.main.async { self.report("standby") } }
                pump()
            }
        } else if line == "a" || (warm && line == "painted") {
            captureQueue.async { [self] in
                guard outstanding > 0 else { return }
                outstanding -= 1
                awaitingAckSince = ProcessInfo.processInfo.systemUptime
                pump()
            }
            received += 1
            if !live && (!warm || line == "painted") {
                live = true
                lastStatus = lastReply
                received = 0
                report("live")
            }
        } else if ["off", "auto", "on"].contains(line) {
            finish("mode " + line)
        } else if supportsInput && granted && pointerReady && line.count <= 64 &&
                  (line == "r" || line.hasPrefix("k ") || line.hasPrefix("m ") || line.hasPrefix("w ")) {
            receiverEvent?(line)
        }
    }

    private func pulse() {
        guard !closed else { return }
        let now = ProcessInfo.processInfo.systemUptime
        if tap != nil && (now >= localUntil || !pointerReady) { updatePointer(false) }
        guard now - lastReply < (connected ? 3 : 9) else { fail("heartbeat"); return }
        guard connected else { return }
        captureQueue.async { [weak self] in
            guard let self else { return }
            let delayed = self.outstanding > 0 && now - self.awaitingAckSince > 1
            DispatchQueue.main.async { self.stalled = delayed }
            if self.outstanding > 0 {
                if now - self.awaitingAckSince > 3 { DispatchQueue.main.async { self.fail("ack") } }
            } else if !self.paused && now - self.lastLossy >= 0.35, let pixels = self.previous {
                let patches = self.refinement.filter { !$0.isNull }
                guard !patches.isEmpty else { return }
                self.submit(pixels, regions: patches, lossless: true)
                self.refinement = Array(repeating: .null, count: Self.lanes.count)
            }
        }
        sendMode()
        if warm && connected && !live && now - lastStatus >= 1 {
            report("keepalive")
            lastStatus = now
        }
        if live && now - lastStatus >= 1 {
            report("fps " + String(Int((Double(received) / (now - lastStatus)).rounded())))
            received = 0
            lastStatus = now
        }
    }

    @MainActor private func beginCapture() async throws {
        guard !closed else { return }
        let config = SCStreamConfiguration()
        config.width = 1920
        config.height = 1080
        // Don't impose a second clock on a 60 Hz display. A frame arriving
        // just under 1/60 s after the previous one is still a real refresh.
        let hz = CGDisplayCopyDisplayMode(display.displayID)?.refreshRate ?? 0
        config.minimumFrameInterval = hz > 0 && hz <= 60.01 ? .zero : CMTime(value: 1, timescale: 60)
        // Leave sourceRect unset to capture the entire display in points.
        // Only the output surface and destinationRect are in physical pixels.
        let source = display.frame.size
        guard source.width > 0, source.height > 0 else { throw CocoaError(.featureUnsupported) }
        let scale = min(1920 / source.width, 1080 / source.height)
        let w = (source.width * scale).rounded(), h = (source.height * scale).rounded()
        viewport = CGRect(x: floor((1920-w)/2), y: floor((1080-h)/2), width: w, height: h)
        config.destinationRect = viewport
        config.backgroundColor = letterboxColor
        config.queueDepth = 5
        config.scalesToFit = true
        config.preservesAspectRatio = true
        config.pixelFormat = kCVPixelFormatType_32BGRA
        config.showsCursor = true
        config.capturesAudio = false
        let video = SCStream(filter: MiniCapture.displayFilter(display, apps: apps), configuration: config, delegate: self)
        stream = video
        try video.addStreamOutput(self, type: .screen, sampleHandlerQueue: captureQueue)
        try await video.startCapture()
    }

    func stream(_ stream: SCStream, didStopWithError error: Error) {
        DispatchQueue.main.async { [weak self] in self?.fail("stream") }
    }
    func stream(_ stream: SCStream, didOutputSampleBuffer sample: CMSampleBuffer, of type: SCStreamOutputType) {
        guard type == .screen, sample.isValid,
              let attributes = (CMSampleBufferGetSampleAttachmentsArray(sample, createIfNecessary: false)
                    as? [[SCStreamFrameInfo: Any]])?.first,
              attributes[.status] as? Int == SCFrameStatus.complete.rawValue,
              let pixels = sample.imageBuffer else { return }
        pending = pixels
        pump()
    }
    private func pump() {
        guard !paused, outstanding < 2, let pixels = pending else { return }
        pending = nil
        guard CVPixelBufferGetWidth(pixels) == 1920, CVPixelBufferGetHeight(pixels) == 1080,
              CVPixelBufferGetPixelFormatType(pixels) == kCVPixelFormatType_32BGRA else {
            DispatchQueue.main.async { self.fail("format") }
            return
        }
        let changes = changedBounds(pixels)
        let patches = changes.filter { !$0.isNull }
        guard !patches.isEmpty else { return }
        previous = pixels
        let lossless = patches.reduce(0) { $0 + $1.width * $1.height } <= 145_000
        if !lossless {
            for i in changes.indices where !changes[i].isNull {
                refinement[i] = refinement[i].union(changes[i])
            }
            lastLossy = ProcessInfo.processInfo.systemUptime
        }
        submit(pixels, regions: patches, lossless: lossless)
    }

    // Keep the menu bar and distant animations separate. Scan each of the
    // original four strips in 32-pixel blocks, respecting each buffer's stride.
    private func changedBounds(_ pixels: CVPixelBuffer) -> [CGRect] {
        let full = Self.lanes
        guard let previous, CVPixelBufferLockBaseAddress(previous, .readOnly) == kCVReturnSuccess else { return full }
        defer { CVPixelBufferUnlockBaseAddress(previous, .readOnly) }
        guard CVPixelBufferLockBaseAddress(pixels, .readOnly) == kCVReturnSuccess else { return full }
        defer { CVPixelBufferUnlockBaseAddress(pixels, .readOnly) }
        guard let a = CVPixelBufferGetBaseAddress(previous), let b = CVPixelBufferGetBaseAddress(pixels) else { return full }
        let pitchA = CVPixelBufferGetBytesPerRow(previous), pitchB = CVPixelBufferGetBytesPerRow(pixels)
        return full.map { lane in
            var x0 = 1920, x1 = 0, y0 = 1080, y1 = 0
            for y in Int(lane.minY)..<Int(lane.maxY) {
                let old = a.advanced(by: pitchA*y), new = b.advanced(by: pitchB*y)
                if memcmp(old, new, 1920*4) == 0 { continue }
                var l = 0, r = 1920
                while l < x0 && memcmp(old.advanced(by: l*4), new.advanced(by: l*4), 128) == 0 { l += 32 }
                while r > x1 && memcmp(old.advanced(by: r*4-128), new.advanced(by: r*4-128), 128) == 0 { r -= 32 }
                x0 = min(x0, l)
                x1 = max(x1, r)
                y0 = min(y0, y)
                y1 = y+1
            }
            guard y1 > y0 else { return .null }
            return CGRect(x: x0, y: y0, width: x1-x0, height: y1-y0)
        }
    }

    private func submit(_ pixels: CVPixelBuffer, regions: [CGRect], lossless: Bool) {
        if outstanding == 0 { awaitingAckSince = ProcessInfo.processInfo.systemUptime }
        outstanding += 1
        let full = firstAfterResume
        firstAfterResume = false
        // Encode the next update while SSH sends this one. Both queues are
        // serial so dependent patches always reach the receiver in order.
        encoder.async { [weak self] in
            guard let self else { return }
            autoreleasepool {
                guard let packet = self.encode(pixels, regions: regions, lossless: lossless) else {
                    DispatchQueue.main.async { self.fail("encode") }
                    return
                }
                self.wire.async { [weak self] in self?.write(full ? Data([0,0,0,9]) + packet : packet) }
            }
        }
    }

    // Strips are independent. The wire uses top-left coordinates, whereas
    // Core Image crops from the lower left. All sections share the same edges.
    private func encode(_ pixels: CVPixelBuffer, regions: [CGRect], lossless: Bool) -> Data? {
        let image = CIImage(cvPixelBuffer: pixels)
        guard let color = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        let lock = NSLock()
        var frame = Data()
        var count = 0
        DispatchQueue.concurrentPerform(iterations: regions.count) { index in
            let r = regions[index]
            let crop = image.cropped(to: CGRect(x: r.minX, y: 1080-r.maxY, width: r.width, height: r.height))
            let part: Data?
            if lossless {
                part = context.pngRepresentation(of: crop, format: .RGBA8, colorSpace: color)
            } else {
                let quality = CIImageRepresentationOption(rawValue: kCGImageDestinationLossyCompressionQuality as String)
                part = context.jpegRepresentation(of: crop, colorSpace: color, options: [quality: 0.94])
            }
            guard let part, !part.isEmpty else { return }
            var offset = UInt32((Int(r.minX) << 16) | Int(r.minY)).bigEndian
            lock.withLock {
                withUnsafeBytes(of: &offset) { frame.append(contentsOf: $0) }
                frame.append(MiniWire.field(part))
                count += 1
            }
        }
        guard count == regions.count, frame.count <= 12_000_000 else { return nil }
        return MiniWire.field(frame)
    }
    private func write(_ data: Data) {
        do { try media?.write(contentsOf: data) }
        catch { DispatchQueue.main.async { [weak self] in self?.fail("write") } }
    }
    private func fail(_ reason: String) {
        if !closed { finish("windows-error " + reason) }
    }
    func stop() {
        guard !closed else { return }
        if studioExtension { MiniSetSwipeDisplay(0) }
        updatePointer(false)
        closed = true
        timer?.invalidate()
        stream?.stopCapture { _ in }
        if let media { shutdown(media.fileDescriptor, SHUT_RDWR) }
    }
}
