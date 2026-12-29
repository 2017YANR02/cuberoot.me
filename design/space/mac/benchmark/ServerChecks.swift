// Run from the checkout root. The stalled reader takes about 30 seconds.
// mkdir -p .tmp/scratch/macgame-server
// xcrun swiftc -swift-version 5 design/space/mac/{WorldServer,benchmark/ServerChecks}.swift -o .tmp/scratch/macgame-server/check
// .tmp/scratch/macgame-server/check
import Darwin
import Foundation

@main
struct ServerChecks {
  // Never open the game's preferences or WebKit data store.
  private final class MemoryDefaults: UserDefaults {
    private var values: [String: Int] = [:]
    override func integer(forKey key: String) -> Int { values[key] ?? 0 }
    override func set(_ value: Int, forKey key: String) { values[key] = value }
  }
  private struct Failure: Error { let reason: String }
  private static func check(_ condition: Bool, _ name: String) throws {
    guard condition else { throw Failure(reason: name) }
    print("PASS", name)
  }

  static func main() async {
    do {
      try await run()
    } catch {
      print("FAIL", error)
      exit(1)
    }
  }

  private static func run() async throws {
    let root = URL(fileURLWithPath: ".tmp/scratch/macgame-server/\(UUID().uuidString)")
    try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
    defer { try? FileManager.default.removeItem(at: root) }
    let file = root.appendingPathComponent("index.html")
    let size = 512 * 1024 + 6
    let fixture = Data((0..<size).map { UInt8(truncatingIfNeeded: $0) })
    try fixture.write(to: file)
    let defaults = MemoryDefaults()
    func start() async throws -> (WorldServer, URL) {
      let server = WorldServer(root: root, defaults: defaults)
      let url: URL = try await withCheckedThrowingContinuation { continuation in
        server.start { continuation.resume(with: $0) }
      }
      return (server, url)
    }
    let (first, original) = try await start()
    defer { first.stop() }
    let (second, temporary) = try await start()
    defer { second.stop() }
    try check(
      original != temporary && !first.usesTemporarySave(at: original)
        && second.usesTemporarySave(at: temporary), "occupied save origin stays preferred")
    first.stop()

    let session = URLSession(configuration: .ephemeral)
    defer { session.invalidateAndCancel() }
    let launch = second.launchRequest(temporary.appendingPathComponent("space"))
    let cases: [(String, Int, Range<Int>, String?)] = [
      ("bytes=0-1", 206, 0..<2, "bytes 0-1/\(size)"),
      ("bytes=3-", 206, 3..<size, "bytes 3-\(size - 1)/\(size)"),
      ("bytes=-4", 206, (size - 4)..<size, "bytes \(size - 4)-\(size - 1)/\(size)"),
      ("bytes=\(size)-", 416, 0..<0, "bytes */\(size)"),
      ("bytes=0-1,4-5", 200, 0..<size, nil),
    ]
    for (range, status, bytes, contentRange) in cases {
      var request = launch
      request.setValue(range, forHTTPHeaderField: "Range")
      let (body, response) = try await session.data(for: request)
      let http = response as? HTTPURLResponse
      try check(
        http?.statusCode == status && body == fixture[bytes]
          && http?.value(forHTTPHeaderField: "Content-Length") == String(bytes.count)
          && http?.value(forHTTPHeaderField: "Content-Range") == contentRange
          && http?.value(forHTTPHeaderField: "Cache-Control") == "no-store", range)
    }
    let (third, recovered) = try await start()
    defer { third.stop() }
    try check(
      recovered == original && !third.usesTemporarySave(at: recovered), "restore save origin")
    try await checkStall(file, launch)
  }

  private static func checkStall(_ file: URL, _ launch: URLRequest) async throws {
    // A sparse file and a tiny receive buffer let one connection exercise
    // backpressure without loading a real world or timing a bulk download.
    let handle = try FileHandle(forWritingTo: file)
    try handle.truncate(atOffset: 4 * 1024 * 1024)
    try handle.close()
    let fd = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP)
    defer { close(fd) }
    var buffer: Int32 = 1024
    guard let port = launch.url?.port,
      let ticket = launch.value(forHTTPHeaderField: "X-Space-Launch"),
      setsockopt(fd, SOL_SOCKET, SO_RCVBUF, &buffer, socklen_t(MemoryLayout<Int32>.size)) == 0
    else { throw Failure(reason: "configure reader") }
    var address = sockaddr_in()
    address.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
    address.sin_family = sa_family_t(AF_INET)
    address.sin_port = UInt16(port).bigEndian
    address.sin_addr.s_addr = inet_addr("127.0.0.1")
    let result = withUnsafePointer(to: &address) {
      $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
        connect(fd, $0, socklen_t(MemoryLayout<sockaddr_in>.size))
      }
    }
    let request =
      "GET /space HTTP/1.1\r\nHost: 127.0.0.1:\(port)\r\nX-Space-Launch: \(ticket)\r\n\r\n"
    var ready = pollfd(fd: fd, events: Int16(POLLIN), revents: 0)
    guard result == 0,
      request.withCString({ write(fd, $0, request.utf8.count) }) == request.utf8.count,
      poll(&ready, 1, 3000) == 1
    else { throw Failure(reason: "start stalled reader") }
    let expected = file.resolvingSymlinksInPath().path
    var path = [CChar](repeating: 0, count: Int(MAXPATHLEN))
    func isReading(_ descriptor: Int32) -> Bool {
      fcntl(descriptor, F_GETPATH, &path) == 0 && String(cString: path) == expected
    }
    guard let reader = (0..<getdtablesize()).first(where: isReading) else {
      throw Failure(reason: "reader did not stall")
    }
    let start = ContinuousClock.now
    while isReading(reader) && start.duration(to: .now) < .seconds(35) {
      try await Task.sleep(for: .milliseconds(250))
    }
    try check(
      !isReading(reader) && start.duration(to: .now) >= .seconds(28), "stalled reader released")
  }
}
