import AppKit
import Darwin

// The Mini is the hub. The only network transports for computer-to-computer
// routes are the existing paired SSH accounts on the two point-to-point cables.
// Neither audio nor desktop control opens a TCP listening port.
final class RouteLink {
    private let fd: Int32
    private let process: Process?
    private let readQueue = DispatchQueue(label: "me.cuberoot.routing.read", qos: .userInteractive)
    private let writeQueue = DispatchQueue(label: "me.cuberoot.routing.write", qos: .userInteractive)
    private let outstanding = DispatchSemaphore(value: 96)
    private var closed = false
    private(set) var lastSeen = ProcessInfo.processInfo.systemUptime
    var deliver: ((String) -> Void)?
    var lost: (() -> Void)?

    init(socket: Int32, process: Process? = nil) {
        self.fd = socket
        self.process = process
        var one: Int32 = 1
        setsockopt(fd, SOL_SOCKET, SO_NOSIGPIPE, &one, 4)
        var limit = timeval(tv_sec: 0, tv_usec: 400000)
        setsockopt(fd, SOL_SOCKET, SO_SNDTIMEO, &limit, socklen_t(MemoryLayout.size(ofValue: limit)))
        _ = fcntl(fd, F_SETFD, FD_CLOEXEC)
    }

    static func dial(_ mini: Bool) -> RouteLink? {
        var sockets: [Int32] = [0,0]
        guard socketpair(AF_UNIX, SOCK_STREAM, 0, &sockets) == 0 else { return nil }
        let peer = FileHandle(fileDescriptor: sockets[1], closeOnDealloc: true)
        let task = Process()
        task.executableURL = URL(fileURLWithPath: "/usr/bin/ssh")
        task.arguments = ["-T", "-oBatchMode=yes", "-oStrictHostKeyChecking=yes", "-oClearAllForwardings=yes",
                          "-oProxyCommand=none", "-oControlPath=none", "-oConnectTimeout=3",
                          "-oServerAliveInterval=2", "-oServerAliveCountMax=2", "-oLogLevel=ERROR"] +
            (mini ? ["-oBindInterface=bridge0", "-oHostName=192.168.248.2", "mini",
                     #"test -S "$HOME/Library/Application Support/CubeRoot Mini/routes.sock" && exec "$HOME/Applications/CubeRoot Dev.app/Contents/MacOS/Launch" --route-bridge"#]
                  : ["-oBindAddress=192.168.247.2", "-oHostName=192.168.247.1", "win",
                     #"if exist "%LOCALAPPDATA%\CubeRootCross\route.v1" "%LOCALAPPDATA%\CubeRootCross\CubeRootCross.exe" route"#])
        task.standardInput = peer
        task.standardOutput = peer
        task.standardError = FileHandle.nullDevice
        let link = RouteLink(socket: sockets[0], process: task)
        defer { try? peer.close() }
        do { try task.run(); return link } catch { return nil }
    }

    func start() {
        readQueue.async { [self] in
            defer { DispatchQueue.main.async { self.end() } }
            var buffer = [UInt8](repeating: 0, count: 32768)
            var backlog = Data()
            while true {
                let n = Darwin.read(fd, &buffer, buffer.count)
                if n < 0 && errno == EINTR { continue }
                if n <= 0 { break }
                backlog.append(contentsOf: buffer[0..<n])
                var batch = [String]()
                while let split = backlog.firstIndex(of: 10) {
                    guard split - backlog.startIndex <= 49152,
                          let line = String(data: backlog[..<split], encoding: .utf8) else { return }
                    backlog.removeSubrange(...split)
                    batch.append(line)
                }
                guard backlog.count <= 49152 else { return }
                if !batch.isEmpty {
                    DispatchQueue.main.sync {
                        guard !self.closed else { return }
                        self.lastSeen = ProcessInfo.processInfo.systemUptime
                        for line in batch { self.deliver?(line) }
                    }
                }
            }
        }
    }

    // Never block the event tap or play a backlog of delayed input on recovery.
    func send(_ line: String) {
        guard !closed else { return }
        guard outstanding.wait(timeout: .now()) == .success else { end(); return }
        let bytes = Data((line + "\n").utf8)
        writeQueue.async { [self] in
            defer { outstanding.signal() }
            if !bytes.withUnsafeBytes({ Self.copy($0.baseAddress!, count: bytes.count, to: fd) }) {
                DispatchQueue.main.async { self.end() }
            }
        }
    }

    fileprivate static func copy(_ pointer: UnsafeRawPointer, count: Int, to fd: Int32) -> Bool {
        var offset = 0
        while offset < count {
            let result = Darwin.write(fd, pointer.advanced(by: offset), count - offset)
            if result < 0 && errno == EINTR { continue }
            guard result > 0 else { return false }
            offset += result
        }
        return true
    }
    func end() {
        if closed { return }
        closed = true
        shutdown(fd, SHUT_RDWR)
        if process?.isRunning == true { process?.terminate() }
        deliver = nil
        let callback = lost
        lost = nil
        callback?()
    }
    deinit { Darwin.close(fd) }
}

final class RouteSocket {
    private static let folder = FileManager.default.homeDirectoryForCurrentUser
        .appendingPathComponent("Library/Application Support/CubeRoot Mini")
    private static var path: String { folder.appendingPathComponent("routes.sock").path }
    private var server: DispatchSourceRead?

    private static func openSocket(_ listening: Bool) -> Int32 {
        var address = sockaddr_un()
        address.sun_family = sa_family_t(AF_UNIX)
        let len = MemoryLayout<sockaddr_un>.size
        address.sun_len = UInt8(len)
        let bytes = path.utf8CString
        guard bytes.count <= MemoryLayout.size(ofValue: address.sun_path) else { return -1 }
        withUnsafeMutableBytes(of: &address.sun_path) { dst in bytes.withUnsafeBytes { dst.copyBytes(from: $0) } }
        let fd = socket(AF_UNIX, SOCK_STREAM, 0)
        guard fd >= 0 else { return -1 }
        _ = fcntl(fd, F_SETFD, FD_CLOEXEC)
        let ok = withUnsafePointer(to: &address) {
            $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                listening ? bind(fd, $0, socklen_t(len)) : connect(fd, $0, socklen_t(len))
            }
        }
        if ok == 0 { return fd }
        Darwin.close(fd)
        return -1
    }

    private static func trusted(_ fd: Int32) -> Bool {
        var uid: uid_t = 0, gid: gid_t = 0, pid: pid_t = 0
        var len = socklen_t(MemoryLayout.size(ofValue: pid))
        var name = [CChar](repeating: 0, count: Int(MAXPATHLEN))
        guard getpeereid(fd, &uid, &gid) == 0, uid == getuid(),
              getsockopt(fd, SOL_LOCAL, LOCAL_PEERPID, &pid, &len) == 0, pid > 0,
              proc_pidpath(pid, &name, UInt32(name.count)) > 0 else { return false }
        return String(cString: name) == Bundle.main.executableURL?.resolvingSymlinksInPath().path
    }

    func start(_ acceptPeer: @escaping (RouteLink) -> Void) {
        guard server == nil else { return }
        let existing = Self.openSocket(false)
        if existing >= 0 { Darwin.close(existing); return }
        unlink(Self.path)
        let listener = Self.openSocket(true)
        guard listener >= 0 else { return }
        guard chmod(Self.path, 0o600) == 0, listen(listener, 2) == 0 else { Darwin.close(listener); return }
        _ = fcntl(listener, F_SETFL, O_NONBLOCK)
        let source = DispatchSource.makeReadSource(fileDescriptor: listener, queue: .main)
        source.setEventHandler {
            let fd = accept(listener, nil, nil)
            guard fd >= 0 else { return }
            guard Self.trusted(fd) else { Darwin.close(fd); return }
            _ = fcntl(fd, F_SETFL, 0)
            acceptPeer(RouteLink(socket: fd))
        }
        source.setCancelHandler { Darwin.close(listener) }
        server = source
        source.resume()
    }
    func stop() {
        if let server { server.cancel(); self.server = nil; unlink(Self.path) }
    }

    // SSH process. Only the GUI process talks to Accessibility and Core Audio.
    static func bridge() -> Int32 {
        let peer = (ProcessInfo.processInfo.environment["SSH_CONNECTION"] ?? "").split(separator: " ")
        guard peer.count == 4, peer[0] == "192.168.248.1", peer[2] == "192.168.248.2" else { return 2 }
        let fd = openSocket(false)
        guard fd >= 0, trusted(fd) else { return 3 }
        signal(SIGPIPE, SIG_IGN)
        func pump(_ source: Int32, _ target: Int32) {
            var bytes = [UInt8](repeating: 0, count: 32768)
            while true {
                let n = Darwin.read(source, &bytes, bytes.count)
                if n < 0 && errno == EINTR { continue }
                if n <= 0 || !bytes.withUnsafeBytes({ RouteLink.copy($0.baseAddress!, count: n, to: target) }) { return }
            }
        }
        DispatchQueue.global(qos: .userInteractive).async { pump(STDIN_FILENO, fd); shutdown(fd, SHUT_RDWR) }
        pump(fd, STDOUT_FILENO)
        return 0
    }
}
