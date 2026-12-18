import SwiftUI
import AppKit
import AVFoundation

private final class MiniDecoder {
    private var format: CMVideoFormatDescription?
    private var parameterSets = [Data]()
    private var serial: Int64 = 0
    var rate: Int32 = 60

    func sample(_ packet: Data) throws -> CMSampleBuffer {
        let invalid = CocoaError(.fileReadCorruptFile)
        var data = packet
        var next = [Data]()
        for _ in 0..<3 {
            guard let value = try MiniWire.take(&data, limit: 65536) else { throw invalid }
            next.append(value)
        }
        if next != parameterSets {
            let result = next[0].withUnsafeBytes { a in next[1].withUnsafeBytes { b in next[2].withUnsafeBytes { c in
                CMVideoFormatDescriptionCreateFromHEVCParameterSets(allocator: nil, parameterSetCount: 3,
                    parameterSetPointers: [a.bindMemory(to: UInt8.self).baseAddress!, b.bindMemory(to: UInt8.self).baseAddress!, c.bindMemory(to: UInt8.self).baseAddress!],
                    parameterSetSizes: [a.count,b.count,c.count], nalUnitHeaderLength: 4, extensions: nil, formatDescriptionOut: &format)
            }}}
            guard result == noErr else { throw invalid }
            parameterSets = next
        }
        var block: CMBlockBuffer?
        var size = data.count
        guard size > 4, let format,
              CMBlockBufferCreateWithMemoryBlock(allocator: nil, memoryBlock: nil, blockLength: size,
                blockAllocator: nil, customBlockSource: nil, offsetToData: 0, dataLength: size, flags: 0,
                blockBufferOut: &block) == noErr, let block,
              data.withUnsafeBytes({ CMBlockBufferReplaceDataBytes(with: $0.baseAddress!, blockBuffer: block,
                offsetIntoDestination: 0, dataLength: $0.count) }) == noErr else { throw invalid }
        var sample: CMSampleBuffer?
        var timing = CMSampleTimingInfo(duration: CMTime(value: 1, timescale: rate),
                presentationTimeStamp: CMTime(value: serial, timescale: rate), decodeTimeStamp: .invalid)
        serial += 1
        guard CMSampleBufferCreateReady(allocator: nil, dataBuffer: block, formatDescription: format,
                sampleCount: 1, sampleTimingEntryCount: 1, sampleTimingArray: &timing, sampleSizeEntryCount: 1,
                sampleSizeArray: &size, sampleBufferOut: &sample) == noErr, let sample,
              let array = CMSampleBufferGetSampleAttachmentsArray(sample, createIfNecessary: true) else { throw invalid }
        let entry = unsafeBitCast(CFArrayGetValueAtIndex(array, 0), to: CFMutableDictionary.self)
        CFDictionarySetValue(entry, Unmanaged.passUnretained(kCMSampleAttachmentKey_DisplayImmediately).toOpaque(),
                                    Unmanaged.passUnretained(kCFBooleanTrue).toOpaque())
        return sample
    }
}

private final class MiniSurface: NSView {
    let video = AVSampleBufferDisplayLayer()
    var send: ((MiniInput) -> Void)?
    var size = CGSize(width: 16, height: 9)
    var interactive = false
    private var buttons = Set<Int>()
    private var tracking: NSTrackingArea?
    private var remoteCursor: NSCursor? {
        didSet { window?.invalidateCursorRects(for: self) }
    }

    // Let AppKit own cursor transitions, including the window's native resize
    // border. Delayed packets can update only the image, never another window.
    override func resetCursorRects() {
        super.resetCursorRects()
        guard interactive, let window, let remoteCursor else { return }
        let inset: CGFloat = window.styleMask.contains(.fullScreen) ? 0 : 4
        let area = picture.intersection(bounds.insetBy(dx: inset, dy: inset)).intersection(visibleRect)
        if !area.isEmpty { addCursorRect(area, cursor: remoteCursor) }
    }

    func receiveCursor(_ pointer: MiniCursor) {
        guard pointer.size.width >= 1, pointer.size.height >= 1,
              pointer.size.width <= 128, pointer.size.height <= 128,
              CGRect(origin:.zero,size:pointer.size).contains(pointer.hotSpot),
              let rep = NSBitmapImageRep(data:pointer.png),
              (1...384).contains(rep.pixelsWide), (1...384).contains(rep.pixelsHigh),
              !rep.hasAlpha || (0..<rep.pixelsHigh).contains(where: { y in
                  (0..<rep.pixelsWide).contains { x in (rep.colorAt(x:x,y:y)?.alphaComponent ?? 0) > 0.25 }
              }) else {
            remoteCursor = nil
            return
        }
        let image = NSImage(size:pointer.size)
        rep.size = pointer.size
        image.addRepresentation(rep)
        remoteCursor = NSCursor(image:image,hotSpot:pointer.hotSpot)
    }
    override var mouseDownCanMoveWindow: Bool { false }
    var escape: (() -> Void)?
    override var acceptsFirstResponder: Bool { true }
    override var isFlipped: Bool { true }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }

    override init(frame: NSRect) {
        super.init(frame: frame)
        wantsLayer = true
        layer?.backgroundColor = NSColor.black.cgColor
        video.videoGravity = .resizeAspect
        layer?.addSublayer(video)
    }
    required init?(coder: NSCoder) { nil }

    var picture: CGRect { AVMakeRect(aspectRatio: size, insideRect: bounds) }
    override func layout() {
        super.layout()
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        video.frame = bounds
        CATransaction.commit()
    }
    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let tracking { removeTrackingArea(tracking) }
        let area = NSTrackingArea(rect: picture, options: [.activeAlways, .mouseMoved], owner: self, userInfo: nil)
        addTrackingArea(area)
        tracking = area
    }
    func reset() {
        remoteCursor = nil
        buttons.removeAll()
        send?(MiniInput(action: .reset))
    }

    private func mouse(_ event: NSEvent, _ action: MiniInput.Action, _ button: Int = 0) {
        if !PointerScope.allowsMini(event) && !buttons.contains(button) { return }
        // The first press can arrive before the accessory app becomes key.
        // Only a real press in the picture may focus it, never a hover.
        if action == .down, interactive, let window, !window.isKeyWindow,
           window.isVisible, picture.contains(convert(event.locationInWindow,from:nil)) {
            NSApp.activate(ignoringOtherApps:true)
            window.makeKeyAndOrderFront(nil)
        }
        guard interactive, let window, (0...2).contains(button) else { return }
        if !window.isKeyWindow {
            // A shared pointer may cross a visible picture without taking keyboard
            // focus. Never move through another app, an overlay or a hidden Space.
            guard event.type == .mouseMoved, PointerScope.roamsToMini(event),
                  WorkspaceRouter.shared.graph.usesMiniSurface,
                  window.isVisible, window.isOnActiveSpace, !window.isMiniaturized,
                  NSWindow.windowNumber(at: window.convertPoint(toScreen: event.locationInWindow),
                                        belowWindowWithWindowNumber: 0) == window.windowNumber else { return }
        }
        let pos = convert(event.locationInWindow, from: nil)
        let rect = picture
        guard rect.width > 1, rect.height > 1, rect.contains(pos) || buttons.contains(button) else { return }
        if action == .down {
            window.makeFirstResponder(self)
            buttons.insert(button)
        }
        if action == .up && buttons.remove(button) == nil { return }
        let scale: Double = action == .scroll && !event.hasPreciseScrollingDeltas ? 15 : 1
        var input = MiniInput(action: action, x: (pos.x-rect.minX)/rect.width, y: (pos.y-rect.minY)/rect.height, button: button)
        input.flags = UInt64(event.modifierFlags.rawValue)
        if action == .scroll {
            input.dx = event.scrollingDeltaX * scale
            input.dy = event.scrollingDeltaY * scale
        } else if action == .down || action == .up { input.clicks = event.clickCount }
        send?(input)
    }
    override func mouseMoved(with e: NSEvent) { mouse(e,.move) }
    override func mouseDown(with e: NSEvent) { mouse(e,.down) }
    override func mouseDragged(with e: NSEvent) { mouse(e,.move) }
    override func mouseUp(with e: NSEvent) { mouse(e,.up) }
    override func rightMouseDown(with e: NSEvent) { mouse(e,.down,1) }
    override func rightMouseDragged(with e: NSEvent) { mouse(e,.move,1) }
    override func rightMouseUp(with e: NSEvent) { mouse(e,.up,1) }
    override func otherMouseDown(with e: NSEvent) { mouse(e,.down,e.buttonNumber) }
    override func otherMouseDragged(with e: NSEvent) { mouse(e,.move,e.buttonNumber) }
    override func otherMouseUp(with e: NSEvent) { mouse(e,.up,e.buttonNumber) }
    override func scrollWheel(with e: NSEvent) { mouse(e,.scroll) }
    private func key(_ e: NSEvent, _ action: MiniInput.Action) {
        guard interactive, window?.isKeyWindow == true else { return }
        send?(MiniInput(action: action, key: e.keyCode, flags: UInt64(e.modifierFlags.rawValue),
                         repeated: action == .press && e.isARepeat))
    }
    override func keyDown(with event: NSEvent) {
        if event.keyCode == 53 { escape?(); return }
        key(event,.press)
    }
    override func cancelOperation(_ sender: Any?) { escape?() }
    override func keyUp(with event: NSEvent) { key(event,.release) }
    override func flagsChanged(with event: NSEvent) { key(event,.flags) }
    override func performKeyEquivalent(with e: NSEvent) -> Bool {
        guard e.type == .keyDown, window?.isKeyWindow == true, e.modifierFlags.contains(.command) else { return false }
        if e.keyCode == 13 { window?.performClose(nil); return true }
        if e.keyCode == 3 && e.modifierFlags.contains(.control) { window?.toggleFullScreen(nil); return true }
        if [12,46,4,48].contains(e.keyCode) || !interactive { return false }
        key(e,.press)
        return true
    }
}

private final class MiniFrameCount: @unchecked Sendable {
    private let lock = NSLock()
    private var count = 0
    func add() { lock.withLock { count += 1 } }
    func take() -> Int { lock.withLock { defer { count = 0 }; return count } }
}

final class MiniLink {
    let task = Process()
    private let outgoing = Pipe()
    private let incoming = Pipe()
    private let writing = DispatchQueue(label: "me.cuberoot.dev.mini-input", qos: .userInteractive)
    var output: FileHandle { incoming.fileHandleForReading }

    // The initial signed Mini build reads exactly 16 KiB at a time. Keep it
    // usable without changing its privacy identity. Send one action per block,
    // filling unused slots with inert pings only when a real packet is sent.
    // Newer Mini builds advertise "stream" and never need the padding.
    private var streamMode: Bool?
    private let encoder = JSONEncoder()
    private lazy var padding: Data = {
        guard let ping = try? encoder.encode(MiniInput(action: .ping)) else { return Data() }
        let filler = MiniWire.field(ping + Data(repeating: 32, count: 1020 - ping.count))
        var padding = Data()
        for _ in 0..<15 { padding.append(filler) }
        return padding
    }()
    func configure(stream: Bool, cursor: Bool = true) {
        writing.async { [self] in streamMode = stream }
        send(MiniInput(action: .ping, wantsCursor:cursor))
    }
    private func write(_ input: MiniInput) {
        guard let streamMode, let bytes = try? encoder.encode(input), bytes.count <= 1020 else { return }
        var data = MiniWire.field(bytes)
        if !streamMode {
            data = MiniWire.field(bytes + Data(repeating: 32, count: 1020 - bytes.count))
            data.append(padding)
            guard data.count == 16384 else { return }
        }
        do { try outgoing.fileHandleForWriting.write(contentsOf: data) }
        catch { if task.isRunning { task.terminate() } }
    }
    private static func configure(_ task: Process, _ quality: String) throws {
        guard ["native-auto","4k-auto","1080-auto","native-extend","4k-extend","1080-extend","windows-extend","warm-extend","native","4k","1080","windows","warm","windows-mirror","warm-mirror","studio-status"].contains(quality) else { throw CocoaError(.fileReadUnknown) }
        task.executableURL = URL(fileURLWithPath: "/usr/bin/ssh")
        task.arguments = ["-T","-o","BatchMode=yes","-o","StrictHostKeyChecking=yes","-o","ConnectTimeout=5",
                          "-o","BindInterface=bridge0","-o","HostName=192.168.248.2","-o","ServerAliveInterval=2",
                          "-o","ServerAliveCountMax=2","-o","ClearAllForwardings=yes","-o","ControlPath=none",
                          "mini", "exec /usr/bin/python3 \"$HOME/Applications/CubeRoot Mini.app/Contents/Resources/relay.py\" " + quality]
    }

    // Query just the paired panel identity, even before a cast has started.
    static func studioAttached() -> Bool {
        let query = Process(), result = Pipe()
        query.standardInput = FileHandle.nullDevice
        query.standardError = FileHandle.nullDevice
        query.standardOutput = result
        do {
            try configure(query, "studio-status")
            try query.run()
            let data = result.fileHandleForReading.readDataToEndOfFile()
            query.waitUntilExit()
            return query.terminationStatus == 0 && data == Data("direct\n".utf8)
        } catch { return false }
    }

    func run(_ quality: String) throws {
        try Self.configure(task, quality)
        task.standardInput = outgoing
        task.standardOutput = incoming
        _ = fcntl(outgoing.fileHandleForWriting.fileDescriptor, F_SETNOSIGPIPE, 1)
        try task.run()
    }
    func send(_ input: MiniInput) {
        writing.async { [self] in write(input) }
    }
    func close() {
        send(MiniInput(action: .stop))
        writing.async { [self] in try? outgoing.fileHandleForWriting.close() }
        DispatchQueue.global().asyncAfter(deadline: .now()+1) { [task] in
            if task.isRunning { task.terminate() }
        }
    }
}

final class MiniDesktop: NSObject, ObservableObject, NSWindowDelegate {
    static let shared = MiniDesktop()
    @Published private(set) var active = false
    @Published private(set) var message = ""
    @Published private(set) var visible = false
    @Published private(set) var soundWarning = ""
    @Published var playSound = UserDefaults.standard.object(forKey: "miniDesktopPlaySound") as? Bool ?? true {
        didSet {
            UserDefaults.standard.set(playSound, forKey: "miniDesktopPlaySound")
            updateSound()
        }
    }
    var soundRouted = false { didSet { if soundRouted != oldValue { updateSound() } } }
    private var viewerSound: Bool { playSound && !soundRouted }
    private func updateSound() {
        soundWarning = ""
        playback?.setEnabled(viewerSound)
        link?.send(MiniInput(action: .ping, wantsSound: viewerSound))
    }
    private var playback: MiniSoundPlayer?
    private var link: MiniLink?
    // A Windows click can take over while this window is still key. Send
    // a new token only on deliberate interaction, never on mouse movement.
    private var studioInteraction: UInt64 = 1
    var studioFocus: UInt64 {
        guard visible, onStudio, let window, window.isOnActiveSpace,
              window.occlusionState.contains(.visible) else { return 0 }
        return studioInteraction
    }
    func windowDidBecomeKey(_ notification: Notification) { studioInteraction &+= 1 }
    private var window: NSWindow?
    private var surface: MiniSurface?
    private var timer: Timer?
    var controlsPicture: Bool { visible && control && window?.isMiniaturized == false }
    func containsPicture(_ point:CGPoint) -> Bool {
        guard controlsPicture,let window,let surface,window.isVisible,window.isOnActiveSpace else {return false}
        let screenPoint=CGPoint(x:point.x,y:CGDisplayBounds(CGMainDisplayID()).height-point.y)
        guard NSWindow.windowNumber(at:screenPoint,belowWindowWithWindowNumber:0)==window.windowNumber else {return false}
        return surface.picture.contains(surface.convert(window.convertPoint(fromScreen:screenPoint),from:nil))
    }
    private var control = false
    private var rate = 60
    private var caption = ""
    private var lastStart = Date()
    private var pendingSize: CGSize?
    private var fullScreenOnStudio = true
    private var changingFullScreen = false
    private var moveAfterExit: Bool?
    private var observer: NSObjectProtocol?

    override init() {
        super.init()
        observer = NotificationCenter.default.addObserver(forName: NSApplication.willTerminateNotification, object: nil, queue: .main) { [weak self] _ in self?.disconnect() }
    }
    deinit {
        if let observer { NotificationCenter.default.removeObserver(observer) }
        timer?.invalidate()
        playback?.setEnabled(false)
        link?.close()
    }
    @Published private(set) var requestedMirror: Bool?
    @Published private(set) var usingPrimary = false
    var mirroring: Bool { requestedMirror ?? usingPrimary }
    func connect(_ quality: String, fullScreenOnStudio: Bool = true, mirror: Bool? = nil) {
        guard !active else { show(); return }
        let connection = MiniLink()
        requestedMirror = mirror
        usingPrimary = false
        let suffix = mirror.map { $0 ? "" : "-extend" } ?? "-auto"
        do { try connection.run(quality + suffix) } catch { message = error.localizedDescription; return }
        link = connection
        self.fullScreenOnStudio = fullScreenOnStudio
        soundWarning = ""
        let sound = MiniSoundPlayer { [weak self, weak connection] available in
            DispatchQueue.main.async { [weak self, weak connection] in
                guard let self, let connection, self.link === connection, self.viewerSound else { return }
                self.soundWarning = available ? "" : localized("本机音频输出暂不可用，正在重试。", "Local audio output unavailable. Retrying…")
            }
        }
        playback = sound
        active = true
        lastStart = Date()
        message = localized("正在通过雷雳连接…", "Connecting over Thunderbolt…")
        let view = MiniSurface(frame: NSRect(x:0,y:0,width:960,height:540))
        surface = view
        view.escape = { [weak self] in self?.disconnect() }
        view.send = { [weak self, weak connection] input in
            switch input.action {
            case .down, .press, .scroll: self?.studioInteraction &+= 1
            default: break
            }
            connection?.send(input)
        }
        let renderer = view.video.sampleBufferRenderer
        let delivered = MiniFrameCount()
        var previous = ProcessInfo.processInfo.systemUptime
        let watchdog = Timer(timeInterval: 0.5, repeats: true) { [weak self] _ in
            guard let self else { return }
            connection.send(MiniInput(action: .ping))
            let now = ProcessInfo.processInfo.systemUptime
            if now - previous >= 1 && self.visible {
                let received = Int((Double(delivered.take()) / (now - previous)).rounded())
                previous = now
                self.window?.subtitle = self.caption + "  ·  " + localized("收到 \(received) 帧/秒", "Received \(received) fps")
            }
            if renderer.status == .failed || renderer.requiresFlushToResumeDecoding {
                self.disconnect(localized("解码中断，请降低画质重连。", "Decoder stopped. Reconnect at a lower resolution."))
            } else if !self.visible && view.video.isReadyForDisplay && self.pendingSize != nil {
                self.present()
            } else if !self.visible && Date().timeIntervalSince(self.lastStart) > 15 {
                self.disconnect(localized("等待画面超时，请检查雷雳线和 Mini 的录屏权限。", "No video. Check Thunderbolt and screen recording access on the Mini."))
            }
        }
        timer = watchdog
        RunLoop.main.add(watchdog, forMode: .common)
        DispatchQueue.global(qos:.userInteractive).async { [weak self] in
            let decoder = MiniDecoder()
            var buffer = Data()
            var header = true
            var failure = localized("连接已断开，请检查雷雳线和 Mini 上的 CubeRoot Mini。", "Disconnected. Check Thunderbolt and CubeRoot Mini.")
            defer {
                let reason = failure
                DispatchQueue.main.async { [weak self] in
                    guard let self, self.link === connection else { return }
                    self.disconnect(reason)
                }
            }
            do {
                while let bytes = try MiniWire.readChunk(connection.output, size: 256*1024), !bytes.isEmpty {
                    buffer.append(bytes)
                    while let packet = try MiniWire.take(&buffer) {
                        if header {
                            let fields = String(decoding:packet,as:UTF8.self).split(separator:" ")
                            if fields.first == "screen" {
                                failure = localized("请在 Mini 的隐私与安全性中允许 CubeRoot Mini 录屏。", "Allow screen recording for CubeRoot Mini in Privacy & Security on the Mini.")
                                return
                            }
                            if fields.first == "extension-error" {
                                failure = localized("无法创建 Mini 扩展桌面。", "Could not create an extended desktop on the Mini.")
                                return
                            }
                            if fields.first == "busy" {
                                failure = localized("Mini 已有连接，请先断开。", "Disconnect the existing Mini session first.")
                                return
                            }
                            if fields.first == "reverse" {
                                failure = localized("请先关闭 Mini 上反向打开的屏幕共享窗口。", "Close the reverse Screen Sharing window on the Mini first.")
                                return
                            }
                            let primary = mirror == nil && fields.count == 6 && fields[5] == "stream-main"
                            guard fields.count == 5 || primary || (fields.count == 6 && fields[5] == "stream"), let rate = Int(fields[4]), (1...120).contains(rate), fields[0] == "ready", let width = Int(fields[1]), let height = Int(fields[2]),
                                  (1...5120).contains(width), (1...5120).contains(height) else { return }
                            connection.configure(stream: fields.count == 6)
                            header = false
                            decoder.rate = Int32(rate)
                            DispatchQueue.main.async { [weak self] in
                                guard let self, self.link === connection else { return }
                                self.usingPrimary = primary
                                self.pendingSize = CGSize(width:width,height:height)
                                self.rate = rate
                                self.control = fields[3] == "1"
                                if self.viewerSound {
                                    sound.setEnabled(true)
                                    connection.send(MiniInput(action: .ping, wantsSound: true))
                                }
                            }
                        } else if packet.starts(with: MiniAudioWire.tag) {
                            sound.receive(packet)
                        } else if packet == MiniAudioWire.unavailable {
                            DispatchQueue.main.async { [weak self] in
                                guard let self, self.link === connection, self.viewerSound else { return }
                                self.soundWarning = localized("Mini 无法共享系统声音，请检查录屏与系统录音权限后重新开启声音。", "Check Screen & System Audio Recording on the Mini, then toggle sound back on.")
                            }
                        } else if packet.starts(with:MiniCursor.tag) {
                            guard packet.count <= MiniCursor.limit + MiniCursor.tag.count,
                                  let cursor = try? JSONDecoder().decode(MiniCursor.self,from:packet.dropFirst(MiniCursor.tag.count)) else { continue }
                            DispatchQueue.main.async { [weak self] in
                                guard let self, self.link === connection else { return }
                                self.surface?.receiveCursor(cursor)
                            }
                        } else {
                            let sample = try decoder.sample(packet)
                            renderer.enqueue(sample)
                            delivered.add()
                        }
                    }
                }
            } catch {
                failure = localized("无法读取画面，请尝试 4K 或 1080p。", "Could not read the stream. Try 4K or 1080p.")
            }
        }
    }

    private func present() {
        guard let view = surface, let size = pendingSize,
              let screen = WindowsProjection.studioDisplay ?? NSScreen.main else { return }
        let area = screen.visibleFrame
        let frame = AVMakeRect(aspectRatio: size, insideRect: area.insetBy(dx: area.width*0.055,dy: max(40,area.height*0.065)))
        view.size = size
        view.interactive = control
        let panel = NSWindow(contentRect: frame, styleMask: [.titled,.closable,.miniaturizable,.resizable], backing: .buffered, defer: false)
        panel.isReleasedWhenClosed = false
        // Keep AppKit's default sharing so macOS region screenshots include
        // the visible Mini desktop in both windowed and full-screen Spaces.
        panel.title = "Mac mini  ·  " + localized("Esc 断开", "Esc to disconnect")
        panel.subtitle = "\(Int(size.width)) × \(Int(size.height))  ·  " + localized("目标 \(rate) 帧/秒", "Target \(rate) fps") + "  ·  " + (control ? localized("可控制", "Control") : localized("仅查看", "View only"))
        caption = panel.subtitle
        panel.collectionBehavior = [.fullScreenPrimary]
        panel.contentMinSize = NSSize(width:480,height:270)
        panel.contentView = view
        panel.acceptsMouseMovedEvents = true
        panel.delegate = self
        window = panel
        visible = true
        message = panel.subtitle + "  ·  " + (control ? localized("Esc 断开", "Esc to disconnect") : localized("请在 Mini 上开启辅助功能后重连。", "Allow Accessibility on the Mini, then reconnect."))
        show()
        // Only the first frame of a new Studio session requests full screen.
        // Wait for AppKit to place this specific window on its display. A
        // manual exit, or a saved windowed scene, must remain windowed.
        if fullScreenOnStudio, screen == WindowsProjection.studioDisplay {
            DispatchQueue.main.async { [weak self, weak panel] in
                guard let self, let panel, self.window === panel, self.onStudio,
                      panel.isVisible, !self.fullScreen, !self.changingFullScreen else { return }
                panel.toggleFullScreen(nil)
            }
        }
    }
    var onStudio: Bool {
        guard let window, let screen = WindowsProjection.studioDisplay else { return false }
        return window.screen == screen && !window.isMiniaturized
    }
    var fullScreen: Bool { window?.styleMask.contains(.fullScreen) == true }
    func presentOnStudio(fullScreen requested: Bool) {
        guard let window, WindowsProjection.studioDisplay != nil, !changingFullScreen else { return }
        if !onStudio && fullScreen {
            moveAfterExit = requested
            window.toggleFullScreen(nil)
            return
        }
        showOnStudio()
        if onStudio && requested != fullScreen { window.toggleFullScreen(nil) }
    }
    func windowWillEnterFullScreen(_ notification: Notification) { changingFullScreen = true }
    func windowWillExitFullScreen(_ notification: Notification) { changingFullScreen = true }
    func windowDidEnterFullScreen(_ notification: Notification) { changingFullScreen = false }
    func windowDidFailToEnterFullScreen(_ window: NSWindow) { changingFullScreen = false }
    func windowDidFailToExitFullScreen(_ window: NSWindow) {
        changingFullScreen = false
        moveAfterExit = nil
    }
    func windowDidExitFullScreen(_ notification: Notification) {
        changingFullScreen = false
        guard let requested = moveAfterExit, let panel = window else { return }
        moveAfterExit = nil
        DispatchQueue.main.async { [weak self, weak panel] in
            guard let self, let panel, self.window === panel else { return }
            self.presentOnStudio(fullScreen:requested)
        }
    }
    func windowDidChangeScreen(_ notification: Notification) { objectWillChange.send() }
    func windowDidMiniaturize(_ notification: Notification) { objectWillChange.send() }
    func windowDidDeminiaturize(_ notification: Notification) { objectWillChange.send() }
    func showOnStudio() {
        guard let window, let screen = WindowsProjection.studioDisplay else { return }
        if window.isMiniaturized { window.deminiaturize(nil) }
        if window.screen != screen && !window.styleMask.contains(.fullScreen) {
            let area = screen.visibleFrame.insetBy(dx: 20, dy: 20)
            window.setFrame(AVMakeRect(aspectRatio: window.frame.size, insideRect: area), display: true)
        }
        show()
    }
    func show() {
        guard let window else { return }
        NSApp.activate(ignoringOtherApps:true)
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(surface)
    }
    func windowDidResignKey(_ notification: Notification) { surface?.reset() }
    func windowWillClose(_ notification: Notification) {
        window?.delegate = nil
        window = nil
        disconnect()
    }
    func disconnect(_ reason: String = "") {
        surface?.reset()
        surface?.send = nil
        surface?.interactive = false
        timer?.invalidate()
        timer = nil
        playback?.setEnabled(false)
        playback = nil
        soundWarning = ""
        link?.close()
        link = nil
        window?.delegate = nil
        window?.orderOut(nil)
        window?.close()
        window = nil
        surface = nil
        control = false
        pendingSize = nil
        changingFullScreen = false
        moveAfterExit = nil
        visible = false
        active = false
        message = reason
    }
}
