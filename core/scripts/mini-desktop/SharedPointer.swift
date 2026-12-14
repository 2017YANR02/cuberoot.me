import AppKit

// Convert the existing helper's absolute 1080p positions and button mask to
// ordered Mini events. Keyboard events share the same remote-only lease.
struct MiniPointerEvents {
    private var held = 0
    private var modifiers: UInt64 = 0

    mutating func decode(_ line: String) -> [MiniInput] {
        let fields = line.split(separator: " ")
        if fields.count == 5, fields[0] == "k" {
            guard let key = UInt16(fields[1]), key < 128, key != 59, key != 62,
                  let phase = Int(fields[2]), (0...2).contains(phase),
                  let flags = UInt64(fields[3]), fields[4] == "0" || fields[4] == "1" else { return [] }
            modifiers = flags
            return [MiniInput(action: phase == 2 ? .flags : (phase == 1 ? .press : .release),
                              key: key, flags: flags, repeated: phase == 1 && fields[4] == "1")]
        }
        guard fields.count == 7, fields[0] == "m",
              let x = Int(fields[1]), (0..<1920).contains(x),
              let y = Int(fields[2]), (0..<1080).contains(y),
              let mask = Int(fields[3]), (0...7).contains(mask),
              let dy = Int(fields[4]), (-1200...1200).contains(dy),
              let dx = Int(fields[5]), (-1200...1200).contains(dx),
              let clicks = Int(fields[6]), (1...3).contains(clicks) else { return [] }
        let u = Double(x)/1919, v = Double(y)/1079
        var events: [MiniInput] = []
        for button in 0...2 where (mask ^ held) & (1 << button) != 0 {
            let down = mask & (1 << button) != 0
            events.append(MiniInput(action: down ? .down : .up, x: u, y: v, button: button, clicks: clicks))
        }
        held = mask
        if dx != 0 || dy != 0 {
            events.append(MiniInput(action: .scroll, x: u, y: v, dx: Double(dx), dy: Double(dy)))
        } else if events.isEmpty {
            events.append(MiniInput(action: .move, x: u, y: v, button: mask == 0 ? 0 : mask.trailingZeroBitCount))
        }
        for index in events.indices { events[index].flags = modifiers }
        return events
    }
}

// Main queue only. The Display agent starts its existing mouse helper with
// drag/drop disabled. A fresh, round-tripped Mini heartbeat renews its lease.
final class MiniSharedPointer {
    private let root: URL
    private let post: (MiniInput) -> Void
    private let update: (String) -> Void
    private var channel: DispatchSourceRead?
    private var buffer = Data()
    private var events = MiniPointerEvents()
    private var remote = false
    private var lastPulse = 0
    private var now: Int { Int(ProcessInfo.processInfo.systemUptime * 1000) }
    private var fresh: Bool { lastPulse > 0 && (0..<1050).contains(now - lastPulse) }

    init(root: URL, post: @escaping (MiniInput) -> Void, update: @escaping (String) -> Void) {
        self.root = root
        self.post = post
        self.update = update
    }

    func heartbeat() -> Int {
        if channel != nil && !fresh { close("waiting") }
        return now
    }

    func renew(_ pulse: Int) {
        guard pulse > lastPulse, (0..<750).contains(now - pulse) else { return }
        if channel == nil && !connect() { close("unavailable"); return }
        lastPulse = pulse
        guard let channel, write(Int32(channel.handle), ".\n", 2) == 2 else { close("unavailable"); return }
    }

    private func trusted(_ fd: Int32) -> Bool {
        var uid: uid_t = 0, gid: gid_t = 0, pid: pid_t = 0
        var len = socklen_t(MemoryLayout<pid_t>.size)
        guard getpeereid(fd, &uid, &gid) == 0, uid == getuid(),
              getsockopt(fd, SOL_LOCAL, LOCAL_PEERPID, &pid, &len) == 0, pid > 1 else { return false }
        var info = kinfo_proc()
        var mib = [CTL_KERN, KERN_PROC, KERN_PROC_PID, pid]
        var size = MemoryLayout<kinfo_proc>.size
        guard sysctl(&mib, 4, &info, &size, nil, 0) == 0, size > 0 else { return false }
        let owner = NSRunningApplication(processIdentifier: info.kp_eproc.e_ppid)
        let expected = root.appendingPathComponent("CubeRoot Display.app/Contents/MacOS/CubeRootDisplay")
        return owner?.executableURL?.standardizedFileURL.path == expected.standardizedFileURL.path
    }

    private func connect() -> Bool {
        let path = root.appendingPathComponent("mini-pointer.sock").path
        var addr = sockaddr_un()
        addr.sun_family = sa_family_t(AF_UNIX)
        addr.sun_len = UInt8(MemoryLayout<sockaddr_un>.size)
        guard path.utf8.count < MemoryLayout.size(ofValue: addr.sun_path) else { return false }
        withUnsafeMutableBytes(of: &addr.sun_path) { $0.copyBytes(from: path.utf8) }
        let fd = socket(AF_UNIX, SOCK_STREAM, 0)
        guard fd >= 0 else { return false }
        let result = withUnsafePointer(to: &addr) {
            $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                Darwin.connect(fd, $0, socklen_t(MemoryLayout<sockaddr_un>.size))
            }
        }
        guard result == 0, trusted(fd), fcntl(fd, F_SETFD, FD_CLOEXEC) == 0,
              fcntl(fd, F_SETNOSIGPIPE, 1) == 0, fcntl(fd, F_SETFL, O_NONBLOCK) == 0 else {
            Darwin.close(fd)
            return false
        }
        let source = DispatchSource.makeReadSource(fileDescriptor: fd, queue: .main)
        source.setCancelHandler { Darwin.close(fd) }
        source.setEventHandler { [weak self] in self?.readEvents(fd) }
        channel = source
        source.resume()
        return true
    }

    private func readEvents(_ fd: Int32) {
        guard channel?.handle == UInt(fd) else { return }
        guard fresh else { close("waiting"); return }
        var bytes = [UInt8](repeating: 0, count: 8192)
        let n = Darwin.read(fd, &bytes, bytes.count)
        if n < 0 && (errno == EAGAIN || errno == EINTR) { return }
        guard n > 0 else { close("unavailable"); return }
        buffer.append(contentsOf: bytes.prefix(n))
        while let end = buffer.firstIndex(of: 10) {
            let line = String(decoding: buffer[..<end], as: UTF8.self)
            buffer.removeSubrange(...end)
            switch line {
            case "left", "right", "top", "bottom", "keyboard":
                update(line)
            case "remote":
                remote = true
                update(line)
            case "release":
                reset()
            default:
                guard remote else { continue }
                for var input in events.decode(line) {
                    input.pointerPulse = lastPulse
                    post(input)
                }
            }
        }
        if buffer.count > 128 { close("unavailable") }
    }

    private func reset() {
        if remote { post(MiniInput(action: .reset)) }
        remote = false
        events = MiniPointerEvents()
    }

    func close(_ reason: String = "") {
        reset()
        lastPulse = 0
        if let channel {
            shutdown(Int32(channel.handle), SHUT_RDWR)
            channel.cancel()
            self.channel = nil
        }
        buffer.removeAll()
        update(reason)
    }
}
