import AppKit
import ScreenCaptureKit
import Darwin

private func text(_ zh: String, _ en: String) -> String {
    Locale.preferredLanguages.first?.hasPrefix("zh") == true ? zh : en
}

// Only the registered local launch agent can supervise a paired Studio cast.
// The Pro's interactive control stream still requires the SSH relay.
func authenticatedRelay(_ fd: Int32, localStudio: Bool = false) -> Bool {
    var pid: pid_t = 0
    var length = socklen_t(MemoryLayout.size(ofValue: pid))
    var uid: uid_t = 0, gid: gid_t = 0
    guard getpeereid(fd, &uid, &gid) == 0, uid == getuid(),
          getsockopt(fd, SOL_LOCAL, LOCAL_PEERPID, &pid, &length) == 0, pid > 1 else { return false }
    var info = kinfo_proc()
    var mib = [CTL_KERN, KERN_PROC, KERN_PROC_PID, pid]
    var bytes = MemoryLayout.size(ofValue: info)
    guard sysctl(&mib, 4, &info, &bytes, nil, 0) == 0, bytes > 0 else { return false }
    if localStudio {
        guard info.kp_eproc.e_ppid == 1 else { return false }
        let command = Process()
        let pipe = Pipe()
        command.executableURL = URL(fileURLWithPath: "/bin/launchctl")
        command.arguments = ["list", "me.cuberoot.mini-studio"]
        command.standardOutput = pipe
        command.standardError = FileHandle.nullDevice
        do { try command.run() } catch { return false }
        let listing = String(decoding: pipe.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self)
        command.waitUntilExit()
        return command.terminationStatus == 0 && listing.split(separator: "\n").contains {
            $0.trimmingCharacters(in: .whitespaces) == "\"PID\" = \(pid);"
        }
    }
    var path = [CChar](repeating: 0, count: 4096)
    guard proc_pidpath(info.kp_eproc.e_ppid, &path, UInt32(path.count)) > 0 else { return false }
    return ["/usr/libexec/sshd-session", "/usr/libexec/ssh/sshd-session", "/usr/sbin/sshd"].contains(String(cString: path))
}

private func connectSession(_ path: String, localStudio: Bool = false) -> FileHandle? {
    guard path.hasPrefix("/private/tmp/cr-mini-"), path.hasSuffix("/session"),
          path.split(separator: "/").count == 4, path.utf8.count < 104 else { return nil }
    var st = stat()
    let dir = (path as NSString).deletingLastPathComponent
    guard lstat(dir, &st) == 0, st.st_uid == getuid(), (st.st_mode & S_IFMT) == S_IFDIR,
          st.st_mode & 0o077 == 0 else { return nil }
    var addr = sockaddr_un()
    addr.sun_family = sa_family_t(AF_UNIX)
    addr.sun_len = UInt8(MemoryLayout<sockaddr_un>.size)
    withUnsafeMutableBytes(of: &addr.sun_path) { $0.copyBytes(from: path.utf8) }
    let fd = socket(AF_UNIX, SOCK_STREAM, 0)
    guard fd >= 0 else { return nil }
    let status = withUnsafePointer(to: &addr) {
        $0.withMemoryRebound(to: sockaddr.self, capacity: 1) { connect(fd,$0,socklen_t(MemoryLayout<sockaddr_un>.size)) }
    }
    guard status == 0, authenticatedRelay(fd, localStudio: localStudio) else { close(fd); return nil }
    return FileHandle(fileDescriptor: fd, closeOnDealloc: true)
}

// Both streams show the same desktop. Only the interactive Windows session
// owns temporary mode changes. The viewer keeps its fixed 5K encoder surface.
private final class MiniDesktopScale {
    let display: CGDirectDisplayID
    let studio: CGDisplayMode
    let windows: CGDisplayMode
    private var token: UInt64?
    private var preferWindows = false
    private var changedAt: TimeInterval = 0
    private var appliedWindows = false
    private var disabled = false

    // Only the single BetterDisplay virtual 16:9 display. Never reconfigure
    // a physical panel, a mirrored set, or the unattended Studio receiver.
    static func eligible(_ id: CGDirectDisplayID) -> Bool {
        id == CGMainDisplayID() && CGDisplayVendorNumber(id) == 0x896 &&
        CGDisplayIsBuiltin(id) == 0 && CGDisplayIsInMirrorSet(id) == 0 && NSScreen.screens.count == 1
    }

    init?(_ id: CGDirectDisplayID, current: CGDisplayMode, owner: Bool) {
        guard Self.eligible(id),
              let modes = CGDisplayCopyAllDisplayModes(id, [kCGDisplayShowDuplicateLowResolutionModes: true] as CFDictionary) as? [CGDisplayMode] else { return nil }
        func mode(_ width: Int) -> CGDisplayMode? {
            modes.first { $0.width == width && $0.height * 16 == width * 9 &&
                $0.pixelWidth == width * 2 && $0.pixelHeight == $0.height * 2 &&
                abs($0.refreshRate - 60) < 0.1 && $0.isUsableForDesktopGUI() }
        }
        guard let large = mode(2560), let small = mode(1920),
              current.ioDisplayModeID == large.ioDisplayModeID ||
              (!owner && current.ioDisplayModeID == small.ioDisplayModeID) else { return nil }
        display = id
        studio = large
        windows = small
    }

    func accepts(_ mode: CGDisplayMode) -> Bool {
        mode.ioDisplayModeID == studio.ioDisplayModeID || mode.ioDisplayModeID == windows.ioDisplayModeID
    }

    private func request(_ small: Bool) {
        if preferWindows != small {
            preferWindows = small
            changedAt = ProcessInfo.processInfo.systemUptime
        }
    }
    func focus(_ value: UInt64) {
        guard token != value else { return }
        token = value
        request(value == 0)
    }
    func input(_ event: MiniInput) {
        guard token != nil else { return }
        switch event.action {
        case .down, .scroll, .press: request(true)
        default: break
        }
    }
    func standby() {
        token = nil
        request(false)
    }
    func update(ready: Bool) {
        guard !disabled, appliedWindows != preferWindows, !preferWindows || ready,
              ProcessInfo.processInfo.systemUptime - changedAt >= 0.4,
              ![CGMouseButton.left, .right, .center].contains(where: {
                  CGEventSource.buttonState(.combinedSessionState, button: $0)
              }),
              Self.eligible(display), let current = CGDisplayCopyDisplayMode(display) else { return }
        // A manual display change takes precedence. Never retry in a loop.
        guard current.ioDisplayModeID == (appliedWindows ? windows : studio).ioDisplayModeID else {
            disabled = true
            return
        }
        var config: CGDisplayConfigRef?
        guard CGBeginDisplayConfiguration(&config) == .success else { disabled = true; return }
        let target = preferWindows ? windows : studio
        guard CGConfigureDisplayWithDisplayMode(config, display, target, nil) == .success else {
            CGCancelDisplayConfiguration(config)
            disabled = true
            return
        }
        // Core Graphics reverts the temporary mode even on process exit.
        guard CGCompleteDisplayConfiguration(config, .forAppOnly) == .success else { disabled = true; return }
        appliedWindows = preferWindows
    }
}

@main
final class MiniHost: NSObject, NSApplicationDelegate {
    private var item: NSStatusItem?
    private var connection: FileHandle?
    private var sink: MiniInputSink?
    private var capture: MiniCapture?
    private var windowsOutput: MiniWindowsOutput?
    private var last = ProcessInfo.processInfo.systemUptime
    private var display: CGDirectDisplayID = 0
    private var sourceSize = CGSize.zero
    private var scale: MiniDesktopScale?
    private var canControl = false
    private var lock: Int32 = -1
    private var closing = false
    private var localStudio = false
    private var attachedStudio: CGDirectDisplayID?
    private var extensionScreen: CGVirtualDisplay?
    private var extended = false

    // Only reuse the known BetterDisplay 16:9 desktop. Do not pick an
    // arbitrary extra monitor, or fall back to sharing the main desktop.
    @MainActor private func prepareExtension(_ studio: CGDirectDisplayID) async throws -> CGDirectDisplayID {
        guard CGDisplayIsInMirrorSet(studio) == 0, studio == CGMainDisplayID() else {
            throw CocoaError(.featureUnsupported)
        }
        let candidates = NSScreen.screens.compactMap { screen -> CGDirectDisplayID? in
            guard let id = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? UInt32,
                  id != studio, CGDisplayVendorNumber(id) == 0x896, CGDisplayModelNumber(id) == 31821,
                  CGDisplayIsInMirrorSet(id) == 0 else { return nil }
            return id
        }
        let id: CGDirectDisplayID
        if candidates.count == 1 {
            id = candidates[0]
        } else {
            guard NSScreen.screens.count == 1, let created = MiniCreateOutput(.windows) else {
                throw CocoaError(.featureUnsupported)
            }
            extensionScreen = created
            id = created.displayID
        }
        for _ in 0..<20 {
            if CGDisplayIsActive(id) != 0 && CGDisplayCopyDisplayMode(id) != nil { break }
            try await Task.sleep(for: .milliseconds(50))
        }
        guard !closing, CGDisplayIsActive(id) != 0, CGDisplayIsInMirrorSet(id) == 0,
              CGMainDisplayID() == studio, pairedScreen() == studio,
              let modes = CGDisplayCopyAllDisplayModes(id, [kCGDisplayShowDuplicateLowResolutionModes: true] as CFDictionary) as? [CGDisplayMode],
              let mode = modes.first(where: { $0.width == 1920 && $0.height == 1080 &&
                  $0.pixelWidth == 3840 && $0.pixelHeight == 2160 && abs($0.refreshRate - 60) < 0.1 }) else {
            throw CocoaError(.featureUnsupported)
        }
        // The physical Studio remains primary. Leave a custom arrangement
        // alone when other displays are in use.
        var config: CGDisplayConfigRef?
        guard CGBeginDisplayConfiguration(&config) == .success else { throw CocoaError(.featureUnsupported) }
        guard CGConfigureDisplayWithDisplayMode(config, id, mode, nil) == .success,
              NSScreen.screens.count > 2 || CGConfigureDisplayOrigin(config, id, -1920, 0) == .success else {
            CGCancelDisplayConfiguration(config)
            throw CocoaError(.featureUnsupported)
        }
        guard CGCompleteDisplayConfiguration(config, .forAppOnly) == .success else { throw CocoaError(.featureUnsupported) }
        return id
    }
    // A headless Mini already has a desktop with its Dock and open windows.
    // The independent Windows output may have been connected first.
    @MainActor private func headlessPrimary(_ id: CGDirectDisplayID) -> Bool {
        guard id == CGMainDisplayID(), CGDisplayIsActive(id) != 0,
              CGDisplayIsBuiltin(id) == 0, CGDisplayIsInMirrorSet(id) == 0 else { return false }
        let vendor = CGDisplayVendorNumber(id), model = CGDisplayModelNumber(id)
        let screens = NSScreen.screens
        // With no panel or BetterDisplay, macOS replaces its "unkn"/"virt"
        // desktop when another display appears. Capture it before creating any output.
        if MiniSystemDesktop(id) {
            return screens.count == 1 &&
                screens.first?.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? UInt32 == id
        }
        guard MiniMatches(id, .primary) || (vendor == 0x896 && model == 31821) else { return false }
        return screens.allSatisfy { screen in
            guard let other = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? UInt32 else { return false }
            return other == id || (MiniMatches(other, .windows) &&
                CGDisplayIsInMirrorSet(other) == 0)
        }
    }

    // Keep separate display identities so two concurrent streams never
    // reuse each other's canvas or capture the Mini's primary desktop.
    @MainActor private func createOutput(studio: Bool) async throws -> CGDirectDisplayID {
        let main = CGMainDisplayID()
        guard let output = MiniCreateOutput(studio ? .studio : .windows) else { throw CocoaError(.featureUnsupported) }
        extensionScreen = output
        let id = output.displayID
        for _ in 0..<40 {
            if CGDisplayIsActive(id) != 0, CGDisplayCopyDisplayMode(id) != nil { break }
            try await Task.sleep(for:.milliseconds(50))
        }
        guard !closing, CGMainDisplayID() == main, main != id, CGDisplayIsActive(id) != 0,
              CGDisplayIsInMirrorSet(id) == 0 else { throw CocoaError(.featureUnsupported) }
        let bounds = CGDisplayBounds(main)
        let x = studio ? bounds.maxX : bounds.minX - CGDisplayBounds(id).width
        var config: CGDisplayConfigRef?
        guard CGBeginDisplayConfiguration(&config) == .success else { throw CocoaError(.featureUnsupported) }
        guard CGConfigureDisplayOrigin(config,id,Int32(x),0) == .success else {
            CGCancelDisplayConfiguration(config)
            throw CocoaError(.featureUnsupported)
        }
        guard CGCompleteDisplayConfiguration(config,.forAppOnly) == .success else { throw CocoaError(.featureUnsupported) }
        return id
    }
    private func validExtension() -> Bool {
        guard let studio = attachedStudio else {
            return extensionScreen?.displayID == display && display != CGMainDisplayID() &&
                CGDisplayIsActive(display) != 0 && CGDisplayIsInMirrorSet(display) == 0 &&
                !CGDisplayBounds(display).intersects(CGDisplayBounds(CGMainDisplayID()))
        }
        return pairedScreen() == studio && CGMainDisplayID() == studio &&
            CGDisplayIsActive(display) != 0 && CGDisplayIsInMirrorSet(display) == 0 &&
            CGDisplayIsInMirrorSet(studio) == 0 && !CGDisplayBounds(studio).intersects(CGDisplayBounds(display))
    }

    private func pairedScreen() -> CGDirectDisplayID? {
        let folder = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        let path = folder.appendingPathComponent("CubeRoot Mini/Studio/display.json")
        guard let data = try? Data(contentsOf: path),
              let pair = try? JSONDecoder().decode([UInt32].self, from: data),
              pair.count == 3, pair[2] != 0 else { return nil }
        for screen in NSScreen.screens {
            guard let id = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? CGDirectDisplayID,
                  CGDisplayIsBuiltin(id) == 0, CGDisplayIsOnline(id) != 0,
                  [CGDisplayVendorNumber(id), CGDisplayModelNumber(id), CGDisplaySerialNumber(id)] == pair else { continue }
            return id
        }
        return nil
    }

    static func main() {
        signal(SIGPIPE, SIG_IGN)
        let delegate = MiniHost()
        let app = NSApplication.shared
        app.setActivationPolicy(.accessory)
        app.delegate = delegate
        withExtendedLifetime(delegate) { app.run() }
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        let args = CommandLine.arguments
        if args.count == 1 { setup(); return }
        guard args.count == 3 else { stop(); return }
        localStudio = args[2] == "studio" || args[2] == "studio-check"
        guard let client = connectSession(args[1], localStudio: localStudio) else { stop(); return }
        connection = client
        let warm = args[2] == "warm" || args[2] == "warm-mirror" || args[2] == "warm-extend"
        let windows = localStudio || warm || args[2] == "windows" || args[2] == "windows-mirror" || args[2] == "windows-extend"
        let screen = CGPreflightScreenCaptureAccess()
        canControl = !windows && AXIsProcessTrusted() && CGPreflightPostEventAccess()
        if args[2] == "check" || args[2] == "studio-check" {
            report("access \(screen ? 1 : 0) \(canControl ? 1 : 0)")
            stop()
            return
        }
        guard screen else { report("screen"); stop(); return }
        let folder = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("CubeRoot Mini")
        do { try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true) }
        catch { report("busy"); stop(); return }
        lock = open(folder.appendingPathComponent(windows ? "windows.lock" : "session.lock").path, O_CREAT|O_RDWR|O_NOFOLLOW|O_CLOEXEC, 0o600)
        guard lock >= 0, flock(lock, LOCK_EX|LOCK_NB) == 0 else { report("busy"); stop(); return }
        let status = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        status.button?.title = warm ? text("Windows 待命", "Windows standby") : windows ? text("正投到 Windows", "Casting to Windows") : canControl ? text("远程控制中", "Remote control") : text("屏幕共享中", "Screen sharing")
        status.button?.image = NSImage(systemSymbolName: "display", accessibilityDescription: nil)
        status.button?.imagePosition = .imageLeading
        let menu = NSMenu()
        menu.addItem(withTitle: windows ? text("停止投到 Windows", "Stop casting to Windows") : text("断开 MacBook Pro", "Disconnect MacBook Pro"), action: #selector(stopFromMenu), keyEquivalent: "").target = self
        status.menu = menu
        item = status
        for event in [NSWorkspace.sessionDidResignActiveNotification, NSWorkspace.willSleepNotification, NSWorkspace.screensDidSleepNotification] {
            NSWorkspace.shared.notificationCenter.addObserver(self, selector: #selector(stop), name: event, object: nil)
        }
        DistributedNotificationCenter.default().addObserver(self, selector: #selector(stop), name: .init("com.apple.screenIsLocked"), object: nil)
        Task { @MainActor [self] in
            do {
                // During login or unplug, let the supervisor replace the temporary
                // desktop before either stream binds to its short-lived display ID.
                let studioFolder = folder.appendingPathComponent("Studio")
                if MiniSystemDesktop(CGMainDisplayID()),
                   FileManager.default.fileExists(atPath: studioFolder.appendingPathComponent("display.json").path),
                   !FileManager.default.fileExists(atPath: studioFolder.appendingPathComponent("disable-headless-5k").path) {
                    for _ in 0..<30 {
                        if !MiniSystemDesktop(CGMainDisplayID()) { break }
                        try await Task.sleep(for: .milliseconds(100))
                    }
                    guard !closing else { return }
                }
                attachedStudio = windows ? pairedScreen() : nil
                if localStudio && (attachedStudio == nil || !sessionUnlocked()) { report("display"); stop(); return }
                display = CGMainDisplayID()
                if let studio = attachedStudio {
                    let mirror = localStudio ? FileManager.default.fileExists(atPath: folder.appendingPathComponent("Studio/mirror").path)
                                             : args[2].hasSuffix("-mirror")
                    if mirror { display = studio }
                    else {
                        do { display = try await prepareExtension(studio) }
                        catch { report("extension-error"); stop(); return }
                        extended = true
                        guard validExtension() else { report("extension-error"); stop(); return }
                    }
                }
                let automatic = !windows && args[2].hasSuffix("-auto")
                let usePrimary = automatic && headlessPrimary(display)
                if attachedStudio == nil && (args[2].hasSuffix("-extend") || (automatic && !usePrimary)) {
                    do { display = try await createOutput(studio: !windows) }
                    catch { report("extension-error"); stop(); return }
                    extended = true
                    guard validExtension() else { report("extension-error"); stop(); return }
                }
                let content = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: true)
                guard let source = content.displays.first(where: { $0.displayID == display }),
                      let mode = CGDisplayCopyDisplayMode(display) else { report("display"); stop(); return }
                if reverseViewerOpen() { report("reverse"); stop(); return }
                sourceSize = CGSize(width:mode.pixelWidth,height:mode.pixelHeight)
                if !localStudio { scale = MiniDesktopScale(display, current: mode, owner: windows) }
                if windows {
                    let output = MiniWindowsOutput(source, apps: content.applications, warm: warm,
                                                   studioExtension: localStudio && extended, report: { [weak self] in
                        if $0 == "standby" { self?.scale?.standby() }
                        if warm && ($0 == "live" || $0 == "standby") {
                            status.button?.title = $0 == "live" ? text("正投到 Windows", "Casting to Windows") : text("Windows 待命", "Windows standby")
                            if $0 == "standby" { self?.endMouse(); self?.endReceiver() }
                        }
                        self?.report($0)
                    }, finish: { [weak self] reason in
                        self?.report(reason)
                        self?.stop()
                    })
                    output.receiverEvent = { [weak self] in self?.acceptReceiver($0) }
                    windowsOutput = output
                    if !localStudio && attachedStudio != nil { report(extended ? "studio-extended" : "studio-mirror") }
                    if !localStudio && attachedStudio == nil && extended { report("extended") }
                    report("armed")
                    readInput(client)
                    return
                }
                let fps = mode.refreshRate > 0 ? Int(mode.refreshRate.rounded()) :
                    (NSScreen.screens.first?.maximumFramesPerSecond ?? 60)
                let rate = max(1, min(120, fps))
                let limit = args[2].hasPrefix("1080") ? 1920 : args[2].hasPrefix("4k") ? 3840 : 5120
                let canvas = scale?.studio ?? mode
                let ratio = min(1, Double(limit)/Double(max(canvas.pixelWidth,canvas.pixelHeight)))
                let width = Int(Double(canvas.pixelWidth)*ratio)/2*2
                let height = Int(Double(canvas.pixelHeight)*ratio)/2*2
                sink = MiniInputSink(CGDisplayBounds(display))
                let video = MiniCapture(client) { [weak self] in DispatchQueue.main.async { self?.stop() } }
                capture = video
                let stream = usePrimary ? "stream-main" : "stream"
                report("ready \(width) \(height) \(canControl ? 1 : 0) \(rate) \(stream)")
                readInput(client)
                try await video.start(source, width: width, height: height, fps: rate, apps: content.applications)
            } catch { stop() }
        }
    }

    private func sessionUnlocked() -> Bool {
        guard let session = CGSessionCopyCurrentDictionary() as? [String: Any] else { return false }
        return session["CGSSessionScreenIsLocked"] as? Bool != true &&
            session[kCGSessionOnConsoleKey as String] as? Bool == true
    }

    @objc private func stopFromMenu() {
        if localStudio { report("pause") }
        stop()
    }

    private func report(_ status: String) {
        try? connection?.write(contentsOf: MiniWire.field(Data(status.utf8)))
    }

    // Do not reflect a Screen Sharing viewer back through the same link.
    private func reverseViewerOpen() -> Bool {
        let pids = Set(NSRunningApplication.runningApplications(withBundleIdentifier: "com.apple.ScreenSharing").map(\.processIdentifier))
        if pids.isEmpty { return false }
        let windows = CGWindowListCopyWindowInfo([.optionOnScreenOnly,.excludeDesktopElements],kCGNullWindowID) as? [[String:Any]]
        return windows?.contains { info in
            guard let pid = info[kCGWindowOwnerPID as String] as? pid_t,
                  pids.contains(pid) else { return false }
            return info[kCGWindowLayer as String] as? Int == 0
        } ?? true
    }

    // A live heartbeat grants the foreground Windows receiver a short lease.
    // The MacBook pointer is always a separate, Pro-only input source.
    private var receiverSink: MiniInputSink?
    private var receiverEvents = MiniReceiverEvents()
    private var receiverUntil: TimeInterval = 0
    private func endReceiver() {
        receiverUntil = 0
        windowsOutput?.grantInput(false)
        receiverSink?.clear()
        receiverSink = nil
        receiverEvents = MiniReceiverEvents()
    }
    private func acceptReceiver(_ line: String) {
        guard !closing, let output = windowsOutput, output.pointerReady,
              ProcessInfo.processInfo.systemUptime < receiverUntil, let receiverSink,
              receiverSink.bounds == CGDisplayBounds(display) else { endReceiver(); return }
        guard let event = receiverEvents.decode(line) else { return }
        scale?.input(event)
        switch event.action {
        case .move, .down, .up, .scroll:
            if let mapped = output.mappedMouse(event) { receiverSink.accept(mapped) }
        case .press:
            // Keyboard focus is shared by both displays. Never forward text
            // to the colleague's primary window when using the extension.
            if extended && !MiniWindowDrag.focusedWindowIsOn(receiverSink.bounds) { return }
            receiverSink.accept(event)
        case .release, .reset: receiverSink.accept(event)
        default: break
        }
    }
    private var mousePulses = [Int: TimeInterval]()
    private func endMouse() {
        mousePulses.removeAll()
        sink?.clear()
        sink = nil
    }
    private func windowsInput(_ input: MiniInput, _ output: MiniWindowsOutput) {
        if localStudio {
            // Local heartbeats may only grant the paired Windows receiver.
            // Never accept Pro pointer pulses or synthetic input from the supervisor.
            guard input.action == .ping, input.pointerPulse == nil, input.receiverInput == true,
                  attachedStudio != nil, output.pointerReady else { endReceiver(); return }
        }
        let now = ProcessInfo.processInfo.systemUptime
        if input.action == .reset { sink?.clear(); return }
        if input.action == .ping {
            if let token = input.studioFocus, output.pointerReady { scale?.focus(token) }
            guard input.receiverInput == true || input.pointerPulse != nil else { endReceiver(); endMouse(); return }
            guard output.pointerReady, sessionUnlocked(), AXIsProcessTrusted(), CGPreflightPostEventAccess() else {
                endReceiver()
                endMouse()
                report("pointer unavailable")
                return
            }
            if input.receiverInput == true {
                if receiverSink == nil { receiverSink = MiniInputSink(CGDisplayBounds(display)) }
                receiverUntil = now + 1.15
                output.grantInput(true)
            } else { endReceiver() }
            guard let pulse = input.pointerPulse else { endMouse(); return }
            if sink == nil { sink = MiniInputSink(CGDisplayBounds(display)) }
            mousePulses = mousePulses.filter { now - $0.value < 1.15 }
            mousePulses[pulse] = now
            report("pointer " + String(pulse))
            return
        }
        guard output.pointerReady, let pulse = input.pointerPulse, let issued = mousePulses[pulse],
              now - issued < 1.15, let sink, sink.bounds == CGDisplayBounds(display) else { return }
        scale?.input(input)
        switch input.action {
        case .down, .up, .move, .scroll:
            if let mouse = output.mappedMouse(input) { sink.accept(mouse) }
        case .press, .release, .flags: sink.accept(input)
        default: break
        }
    }
    private func syncBounds() -> Bool {
        guard let mode = CGDisplayCopyDisplayMode(display) else { return false }
        let size = CGSize(width: mode.pixelWidth, height: mode.pixelHeight)
        guard sourceSize != size || (sink != nil && sink?.bounds != CGDisplayBounds(display)) else { return true }
        guard let scale, scale.accepts(mode), MiniDesktopScale.eligible(display) else { return false }
        let rect = CGDisplayBounds(display)
        guard rect.width == CGFloat(mode.width), rect.height == CGFloat(mode.height) else { return false }
        sourceSize = size
        sink?.remap(to: rect)
        receiverSink?.remap(to: rect)
        return true
    }
    private var windowsStarted = false
    private var cursorRequested = false
    private func readInput(_ client: FileHandle) {
        let pointer = Timer(timeInterval:1.0/30, repeats:true) { [weak self] timer in
            guard let self, !self.closing else { timer.invalidate(); return }
            if self.canControl && self.cursorRequested, let cursor = self.sink?.changedCursor() {
                self.capture?.writeCursor(cursor)
            }
        }
        if windowsOutput == nil { RunLoop.main.add(pointer, forMode:.common) }
        last = ProcessInfo.processInfo.systemUptime
        let timer = Timer(timeInterval: 0.5, repeats: true) { [weak self] _ in
            guard let self else { return }
            guard self.syncBounds(), !self.reverseViewerOpen() else { self.stop(); return }
            if let output = self.windowsOutput, self.sink?.dragging != true, self.receiverSink?.dragging != true {
                self.scale?.update(ready: output.pointerReady)
                guard self.syncBounds() else { self.stop(); return }
            }
            if let output = self.windowsOutput, let receiver = self.receiverSink,
               !output.pointerReady || receiver.bounds != CGDisplayBounds(self.display) ||
               ProcessInfo.processInfo.systemUptime >= self.receiverUntil {
                self.endReceiver()
            }
            if let output = self.windowsOutput, let sink = self.sink,
               !output.pointerReady || sink.bounds != CGDisplayBounds(self.display) ||
               !self.mousePulses.values.contains(where: { ProcessInfo.processInfo.systemUptime - $0 < 1.15 }) {
                self.endMouse()
            }
            let present: Bool
            if self.extended { present = self.validExtension() && self.sessionUnlocked() }
            else if self.attachedStudio != nil { present = self.pairedScreen() == self.display && self.sessionUnlocked() }
            else { present = self.display == CGMainDisplayID() }
            if ProcessInfo.processInfo.systemUptime - self.last > 3 || !present
                || (self.windowsOutput == nil && self.sink?.bounds != CGDisplayBounds(self.display))
                || (self.canControl && !CGPreflightPostEventAccess()) { self.stop() }
        }
        RunLoop.main.add(timer, forMode: .common)
        DispatchQueue.global(qos: .userInteractive).async { [self] in
            var buffer = Data()
            let decoder = JSONDecoder()
            do {
                while let bytes = try MiniWire.readChunk(client, size: 16384), !bytes.isEmpty {
                    buffer.append(bytes)
                    while let next = try MiniWire.take(&buffer, limit: 1024) {
                        let input = try decoder.decode(MiniInput.self, from: next)
                        DispatchQueue.main.sync {
                            if input.action == .stop { stop(); return }
                            guard !closing else { return }
                            last = ProcessInfo.processInfo.systemUptime
                            if let windowsOutput {
                                if input.action == .ping && input.startWindows == true && !windowsStarted {
                                    windowsStarted = true
                                    guard let media = connectSession(CommandLine.arguments[1], localStudio: localStudio) else {
                                        report("windows-error launch"); stop(); return
                                    }
                                    windowsOutput.start(media)
                                } else if windowsStarted {
                                    windowsInput(input, windowsOutput)
                                }
                                return
                            }
                            if input.wantsCursor == true { cursorRequested = true }
                            if let enabled = input.wantsSound { capture?.setSound(enabled) }
                            if canControl {
                                if sink?.bounds != CGDisplayBounds(display), !syncBounds() { stop(); return }
                                sink?.accept(input)
                            }
                        }
                    }
                }
            } catch {}
            DispatchQueue.main.async { self.stop() }
        }
    }

    @objc private func stop() {
        guard !closing else { return }
        closing = true
        endReceiver()
        windowsOutput?.stop()
        sink?.clear()
        if let connection { shutdown(connection.fileDescriptor, SHUT_RDWR) }
        NSApp.terminate(nil)
    }
    func applicationWillTerminate(_ notification: Notification) { endReceiver(); windowsOutput?.stop(); sink?.clear() }

    private func setup() {
        let alert = NSAlert()
        alert.messageText = text("设置 Mac mini 远程桌面", "Set up Mac mini remote desktop")
        alert.informativeText = text("在隐私与安全性中为 CubeRoot Mini 开启录屏与系统录音以及设备控制和数据访问。可在工作台选择是否播放 Mini 的系统声音。设置后从 MacBook Pro 重新连接。", "Allow Screen & System Audio Recording to share the desktop and optional system audio. Allow Accessibility for remote mouse and keyboard control. Then reconnect from MacBook Pro.")
        alert.addButton(withTitle: text("检查权限", "Check permissions"))
        alert.addButton(withTitle: text("取消", "Cancel"))
        NSApp.activate(ignoringOtherApps: true)
        if alert.runModal() == .alertFirstButtonReturn {
            if !CGPreflightScreenCaptureAccess() { _ = CGRequestScreenCaptureAccess() }
            if !AXIsProcessTrusted() {
                _ = AXIsProcessTrustedWithOptions(["AXTrustedCheckOptionPrompt": true] as CFDictionary)
            } else if !CGPreflightPostEventAccess() { _ = CGRequestPostEventAccess() }
        }
        stop()
    }
}
