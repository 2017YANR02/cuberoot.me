import Foundation
import Network

// WKWebView needs a secure, same-origin URL for SHA-256 verification, module
// workers, IndexedDB and WebAssembly. Only listen on this Mac's IPv4 loopback.
// Serve a sealed Resources/World; no directory listings or project paths.
final class WorldServer {
  private let root: URL
  private let queue = DispatchQueue(
    label: "me.cuberoot.space.world", autoreleaseFrequency: .workItem)
  private let ticket = UUID().uuidString
  private let launchHeader = "X-Space-Launch"
  private var listener: NWListener?
  private var connections: [ObjectIdentifier: Request] = [:]
  private let defaults: UserDefaults?
  private let savedPort = "WorldPort"
  private var preferredPort: UInt16 {
    UInt16(exactly: defaults?.integer(forKey: savedPort) ?? 0) ?? 0
  }
  private var port: UInt16 = 0
  private var host: String { "127.0.0.1:\(port)" }
  private var cookie: String { "CubeSpace\(port)=\(ticket)" }
  private var running = false
  init(root: URL, defaults: UserDefaults? = .standard) {
    self.root = root.resolvingSymlinksInPath()
    self.defaults = defaults
  }

  func usesTemporarySave(at origin: URL) -> Bool {
    let preferred = preferredPort
    return preferred != 0 && origin.port != Int(preferred)
  }

  func start(completion: @escaping (Result<URL, Error>) -> Void) {
    queue.async {
      self.running = true
      self.bind(self.preferredPort, completion)
    }
  }

  private func bind(_ preferred: UInt16, _ completion: @escaping (Result<URL, Error>) -> Void) {
    let params = NWParameters.tcp
    params.requiredLocalEndpoint = .hostPort(
      host: .ipv4(.loopback),
      port: NWEndpoint.Port(rawValue: preferred) ?? .any)
    params.allowLocalEndpointReuse = true
    do {
      let listener = try NWListener(using: params)
      self.listener = listener
      listener.newConnectionHandler = { [weak self] connection in
        guard let self, self.running, self.connections.count < 48 else {
          connection.cancel()
          return
        }
        let request = Request(connection, self)
        self.connections[ObjectIdentifier(connection)] = request
        request.start()
      }
      listener.stateUpdateHandler = { [weak self, weak listener] state in
        guard let self, let listener, self.running, self.listener === listener else { return }
        switch state {
        case .ready:
          guard let port = listener.port else { return }
          self.port = port.rawValue
          // The port is part of WebKit's storage origin. Keep the original
          // save reachable next launch even when this run needs a fallback.
          if self.preferredPort == 0 {
            self.defaults?.set(Int(self.port), forKey: self.savedPort)
          }
          let url = URL(string: "http://\(self.host)")!
          DispatchQueue.main.async { completion(.success(url)) }
        case .failed(let error):
          listener.cancel()
          if preferred != 0 && self.port == 0 {
            self.bind(0, completion)
          } else {
            DispatchQueue.main.async { completion(.failure(error)) }
          }
        default: break
        }
      }
      listener.start(queue: queue)
    } catch {
      if preferred != 0 {
        bind(0, completion)
      } else {
        DispatchQueue.main.async { completion(.failure(error)) }
      }
    }
  }

  // Grant access only to this specific app launch. The cookie is HttpOnly
  // and scoped to the loopback session, not passed in a URL or a log.
  func launchRequest(_ url: URL) -> URLRequest {
    var request = URLRequest(url: url)
    request.setValue(ticket, forHTTPHeaderField: launchHeader)
    return request
  }

  func stop() {
    queue.async {
      self.running = false
      self.listener?.cancel()
      let requests = Array(self.connections.values)
      for request in requests { request.finish(abort: true) }
    }
  }

  private static let types = [
    "html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8",
    "mjs": "text/javascript; charset=utf-8",
    "css": "text/css; charset=utf-8", "json": "application/json", "geojson": "application/geo+json",
    "pbf": "application/vnd.mapbox-vector-tile", "gltf": "model/gltf+json",
    "glb": "model/gltf-binary", "mp3": "audio/mpeg", "wasm": "application/wasm",
    "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "webp": "image/webp",
    "svg": "image/svg+xml", "woff2": "font/woff2", "ttf": "font/ttf", "ktx2": "image/ktx2",
    "txt": "text/plain; charset=utf-8",
  ]
  private static let headers = [
    "Cache-Control: no-store", "Connection: close", "X-Content-Type-Options: nosniff",
    "Cross-Origin-Resource-Policy: same-origin", "Referrer-Policy: no-referrer",
    "Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; connect-src 'self' blob: data:; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  ]
  private static let pages = Set(["/space", "/zh/space", "/space/atlas", "/zh/space/atlas"])

  private final class Request {
    let connection: NWConnection
    weak var server: WorldServer?
    private var message = Data()
    private var file: FileHandle?
    private var remaining = 0
    private var timeout: DispatchSourceTimer?
    private var finished = false
    init(_ connection: NWConnection, _ server: WorldServer) {
      self.connection = connection
      self.server = server
    }

    func start() {
      guard let server else {
        finish()
        return
      }
      connection.stateUpdateHandler = { [weak self] state in
        switch state {
        case .failed, .cancelled: self?.finish()
        default: break
        }
      }
      let timeout = DispatchSource.makeTimerSource(queue: server.queue)
      self.timeout = timeout
      timeout.setEventHandler { [weak self] in self?.finish(abort: true) }
      timeout.schedule(deadline: .now() + 12)
      timeout.activate()
      connection.start(queue: server.queue)
      receive()
    }
    func finish(abort: Bool = false) {
      if finished { return }
      finished = true
      timeout?.cancel()
      timeout = nil
      try? file?.close()
      file = nil
      if abort { connection.forceCancel() } else { connection.cancel() }
      server?.connections.removeValue(forKey: ObjectIdentifier(connection))
    }
    private func receive() {
      connection.receive(minimumIncompleteLength: 1, maximumLength: 8192) {
        [weak self] data, _, end, error in
        guard let self, !self.finished else { return }
        guard error == nil, let data, !data.isEmpty else {
          self.finish()
          return
        }
        self.message.append(data)
        if self.message.count > 16384 {
          self.reject()
          return
        }
        guard let terminator = self.message.range(of: Data("\r\n\r\n".utf8)) else {
          if end { self.finish() } else { self.receive() }
          return
        }
        self.serve(String(decoding: self.message[..<terminator.lowerBound], as: UTF8.self))
      }
    }
    private func reject() {
      respond("404 Not Found")
    }
    // Ignore unsupported units, malformed syntax and multipart requests.
    // An empty interval represents an unsatisfiable single byte range.
    private static func byteRange(_ value: String, size: Int) -> Range<Int>? {
      guard value.prefix(6).lowercased() == "bytes=" else { return nil }
      let bounds = value.dropFirst(6).split(
        separator: "-", maxSplits: 1, omittingEmptySubsequences: false)
      guard bounds.count == 2, !bounds.allSatisfy(\.isEmpty),
        bounds.allSatisfy({ $0.utf8.allSatisfy { (48...57).contains($0) } })
      else { return nil }
      // A decimal larger than Int.max is also larger than any local file.
      let last = Int(bounds[1]) ?? Int.max
      if bounds[0].isEmpty { return (size - min(size, last))..<size }
      let first = Int(bounds[0]) ?? Int.max
      guard first < size, first <= last else { return 0..<0 }
      return first..<(min(last, size - 1) + 1)
    }
    private func serve(_ header: String) {
      guard let server else {
        finish()
        return
      }
      let lines = header.components(separatedBy: "\r\n")
      let request = lines[0].split(separator: " ")
      guard request.count == 3, request[0] == "GET" || request[0] == "HEAD",
        let path = request[1].split(separator: "?", maxSplits: 1).first?.removingPercentEncoding,
        path.first == "/", !path.contains("\\"), !path.contains("\0"),
        path.split(separator: "/").allSatisfy({ !$0.hasPrefix(".") })
      else {
        reject()
        return
      }
      var fields: [String: String] = [:]
      for line in lines.dropFirst() {
        guard let colon = line.firstIndex(of: ":") else { continue }
        let key = line[..<colon].lowercased()
        fields[key] = line[line.index(after: colon)...].trimmingCharacters(in: .whitespaces)
      }
      let page = WorldServer.pages.contains(path)
      let launch = page && fields[server.launchHeader.lowercased()] == server.ticket
      let cookie = fields["cookie"]?.components(separatedBy: "; ").contains(server.cookie) ?? false
      guard fields["host"] == server.host, launch || cookie,
        fields["origin"].map({ $0 == "http://" + server.host }) ?? true
      else {
        reject()
        return
      }
      let item = server.root.appendingPathComponent(page ? "index.html" : String(path.dropFirst()))
        .resolvingSymlinksInPath()
      guard item.path.hasPrefix(server.root.path + "/"),
        let info = try? item.resourceValues(forKeys: [.isRegularFileKey, .fileSizeKey]),
        info.isRegularFile == true, let bytes = info.fileSize,
        let handle = try? FileHandle(forReadingFrom: item)
      else {
        #if SPACE_REVIEW
          print("Asset not found", path)
        #endif
        reject()
        return
      }
      file = handle
      // The loader inflates .gz and checks the compressed digest itself.
      let mime = WorldServer.types[item.pathExtension.lowercased()] ?? "application/octet-stream"
      var headers = ["Accept-Ranges: bytes", "Content-Type: " + mime]
      var status = "200 OK"
      var length = bytes
      // HEAD describes the entire resource. Without a validator we cannot
      // satisfy If-Range, so send a fresh full response in that case.
      if request[0] == "GET", fields["if-range"] == nil, let value = fields["range"],
        let range = Self.byteRange(value, size: bytes)
      {
        guard !range.isEmpty else {
          respond(
            "416 Range Not Satisfiable",
            headers: ["Accept-Ranges: bytes", "Content-Range: bytes */\(bytes)"])
          return
        }
        do {
          try handle.seek(toOffset: UInt64(range.lowerBound))
        } catch {
          reject()
          return
        }
        status = "206 Partial Content"
        length = range.count
        headers.append("Content-Range: bytes \(range.lowerBound)-\(range.upperBound - 1)/\(bytes)")
      }
      if launch {
        headers.append("Set-Cookie: \(server.cookie); Path=/; HttpOnly; SameSite=Strict")
      }
      remaining = request[0] == "HEAD" ? 0 : length
      respond(status, length: length, headers: headers)
    }
    private func respond(_ status: String, length: Int = 0, headers: [String] = []) {
      let fields =
        ["HTTP/1.1 " + status, "Content-Length: \(length)"] + headers + WorldServer.headers
      send(Data((fields.joined(separator: "\r\n") + "\r\n\r\n").utf8))
    }
    private func send(_ data: Data) {
      // Time out stalled writes, not the total duration of a large transfer.
      timeout?.schedule(deadline: .now() + 30)
      connection.send(
        content: data, contentContext: remaining == 0 ? .finalMessage : .defaultMessage,
        completion: .contentProcessed { [weak self] error in
          guard let self, !self.finished else { return }
          guard error == nil, self.remaining > 0 else {
            self.finish()
            return
          }
          // Keep just one chunk in flight. Never read past Content-Length,
          // even when WebKit asks for only the first two bytes of an MP3.
          let count = min(self.remaining, 512 * 1024)
          guard let chunk = try? self.file?.read(upToCount: count), !chunk.isEmpty else {
            self.finish(abort: true)
            return
          }
          self.remaining -= chunk.count
          self.send(chunk)
        })
    }
  }
}
