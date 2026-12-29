// Shared by CubeRoot for iOS and CubeRoot Dev. Session keys are ephemeral.
import Foundation
import Network
import CryptoKit

@available(macOS 11.0, *)
struct TrackpadInvite {
    static let service = "_cuberoot-pad._tcp"
    let hosts: [String]
    let port: UInt16
    let key: SymmetricKey
    let expiry: Int?
    static let lifetime: TimeInterval = 120
    static func serviceName(_ computer: String,key: SymmetricKey) -> String {
        "CubeRoot · \(computer)" + suffix(for:key)
    }
    var expired: Bool { expiry.map { Int(Date().timeIntervalSince1970) >= $0 } ?? false }
    var suffix: String { Self.suffix(for:key) }
    static func suffix(for key: SymmetricKey) -> String {
        let id = key.withUnsafeBytes { SHA256.hash(data:Data($0)) }
        return " #" + id.prefix(6).map { String(format:"%02x",$0) }.joined()
    }

    static func local(_ address: String) -> Bool {
        guard let ip = IPv4Address(address) else { return false }
        let octets = [UInt8](ip.rawValue)
        guard address == octets.map(String.init).joined(separator:".") else { return false }
        return octets[0] == 10 || (octets[0] == 192 && octets[1] == 168) ||
               (octets[0] == 172 && (16...31).contains(octets[1]))
    }

    init(hosts: [String],port: UInt16,key: SymmetricKey = .init(size:.bits256)) {
        self.hosts = Array(hosts.filter(Self.local).prefix(4))
        self.port = port
        self.key = key
        expiry = Int(Date().addingTimeInterval(Self.lifetime).timeIntervalSince1970)
    }

    var payload: String {
        let secret = key.withUnsafeBytes { Data($0).base64EncodedString() }
        let base = "CubeRootPad1 \(hosts.joined(separator:",")) \(port) \(secret)"
        return expiry.map { base + " \($0)" } ?? base
    }

    init?(_ payload: String) {
        guard payload.utf8.count < 180 else { return nil }
        let parts = payload.split(separator:" ",omittingEmptySubsequences:false)
        guard (4...5).contains(parts.count), parts[0] == "CubeRootPad1",
              let number = UInt16(parts[2]), number >= 1024,
              let bytes = Data(base64Encoded:String(parts[3])), bytes.count == 32 else { return nil }
        let addresses = parts[1].split(separator:",",omittingEmptySubsequences:false).map(String.init)
        guard (1...4).contains(addresses.count), addresses.allSatisfy(Self.local),
              Set(addresses).count == addresses.count else { return nil }
        hosts = addresses
        port = number
        key = SymmetricKey(data:bytes)
        expiry = parts.count == 5 ? Int(parts[4]) : nil
        if parts.count == 5 && expiry == nil { return nil }
    }
}

// This channel does not accept physical key codes or arbitrary commands.
// Confirmed text is a separate, bounded UTF-8 message. Line breaks are spaces
// so a transcription can never simulate pressing Return, Escape or Tab.
enum TrackpadText {
    enum Result: String {
        case failed = "0", pasted = "1", copied = "2"
        init(wire: String) { self = Self(rawValue:wire) ?? .failed }
    }
    static let limit = 4096
    static func encode(_ draft: String) -> String? {
        let value = draft.components(separatedBy:.newlines.union(.controlCharacters).subtracting(.init(charactersIn:"\u{200d}")))
            .joined(separator:" ")
        // The next commit may begin with the space that follows a word sent
        // earlier. Keep word boundaries across typing and dictation pauses.
        guard value.utf8.count <= limit, !value.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty else { return nil }
        return Data(value.utf8).base64EncodedString()
    }
    static func decode(_ raw: String) -> String? {
        guard raw.utf8.count <= (limit + 2) / 3 * 4, let bytes = Data(base64Encoded:raw),
              let text = String(data:bytes,encoding:.utf8), encode(text) == raw else { return nil }
        return text
    }
}

// Only IME spelling is eligible for a transient preview. Never interpret
// marked text as a paste, or forward arbitrary interim dictation.
enum TrackpadSpelling {
    static func valid(_ text: String) -> Bool {
        !text.isEmpty && text.utf8.count <= 128 &&
        text.unicodeScalars.allSatisfy { scalar in
            (65...90).contains(scalar.value) || (97...122).contains(scalar.value)
                || "üÜ'’ āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ".unicodeScalars.contains(scalar)
        }
    }
}

enum TrackpadMotion {
    static func valid(_ event: String) -> Bool {
        if event == "r" { return true }
        let parts = event.split(separator:" ",omittingEmptySubsequences:false)
        guard parts.count >= 3, let x = Int(parts[1]), let y = Int(parts[2]) else { return false }
        if parts[0] == "b" {
            return parts.count == 4 && (0...1).contains(x) && (0...1).contains(y) &&
                (parts[3] == "1" || parts[3] == "2")
        }
        return (parts[0] == "m" || parts[0] == "w") && parts.count == 3 &&
               (-4096...4096).contains(x) && (-4096...4096).contains(y)
    }
}

// All callbacks run on the main queue. Both endpoints contribute a fresh
// challenge. Each session uses independent authenticated, ordered streams.
@available(macOS 11.0, *)
final class TrackpadChannel {
    static var parameters: NWParameters {
        let tcp = NWProtocolTCP.Options()
        tcp.noDelay = true
        let p = NWParameters(tls:nil,tcp:tcp)
        p.prohibitedInterfaceTypes = [.cellular]
        p.includePeerToPeer = true
        return p
    }
    private let socket: NWConnection
    private let server: Bool
    private let nearbyPointer: Bool
    let resuming: Bool
    private var secret: SymmetricKey?
    private(set) var pairingKey: SymmetricKey?
    // Nil for scanned invitations and authenticated rejoin. A new nearby peer must
    // match this code on both screens and get explicit approval on the Mac.
    private(set) var pairingCode: String?
    private var outbound: SymmetricKey?
    private var inbound: SymmetricKey?
    private var tx: UInt64 = 0
    private var rx: UInt64 = 0
    private var backlog = 0
    private var authenticated = false
    private(set) var reachedHost = false
    private(set) var denied = false
    private var closed = false
    private var timer: Timer?
    private var now: TimeInterval { ProcessInfo.processInfo.systemUptime }
    private var lastRx = 0.0
    private var lastTx = 0.0
    var connected: (() -> Void)?
    var received: ((String) -> Void)?
    var ended: (() -> Void)?

    init(_ socket: NWConnection, secret: SymmetricKey?, server: Bool, resuming: Bool = false, nearbyPointer: Bool = false) {
        self.nearbyPointer = nearbyPointer
        self.socket = socket
        self.secret = secret
        self.server = server
        self.resuming = resuming
    }
    var remoteEndpoint: NWEndpoint? { socket.currentPath?.remoteEndpoint ?? socket.endpoint }
    func start() {
        lastRx = now
        let watch = Timer(timeInterval:0.5,repeats:true) { [weak self] _ in
            guard let self else { return }
            if self.now - self.lastRx > (self.authenticated ? 3 : 8) { self.close() }
            else if self.authenticated, self.now - self.lastTx > 0.8 { self.send("p") }
        }
        timer = watch
        RunLoop.main.add(watch,forMode:.common)
        socket.stateUpdateHandler = { [weak self] state in
            guard let self, !self.closed else { return }
            switch state {
            case .ready:
                self.reachedHost = true
                if self.outbound == nil { self.hello() }
            case .failed,.cancelled: self.close()
            case .waiting:
                if self.socket.currentPath?.unsatisfiedReason == .localNetworkDenied {
                    self.denied = true
                    self.close()
                } else if self.authenticated { self.close() }
            default: break
            }
        }
        socket.start(queue:.main)
    }

    func close() {
        guard !closed else { return }
        closed = true
        timer?.invalidate()
        timer = nil
        socket.stateUpdateHandler = nil
        socket.cancel()
        secret = nil; pairingKey = nil; inbound = nil; outbound = nil
        ended?()
        ended = nil; received = nil; connected = nil
    }
    deinit { timer?.invalidate(); socket.cancel() }

    private func read(_ size: Int,_ body: @escaping (TrackpadChannel,Data) -> Void) {
        socket.receive(minimumIncompleteLength:size,maximumLength:size) { [weak self] data,_,done,error in
            guard let self, !self.closed else { return }
            guard let data, data.count == size, error == nil else { self.close(); return }
            body(self,data)
            if done { self.close() }
        }
    }
    private func write(_ data: Data) {
        guard !closed, backlog < 96 else { close(); return }
        backlog += 1
        lastTx = now
        socket.send(content:data,completion:.contentProcessed { [weak self] error in
            self?.backlog -= 1
            if error != nil { self?.close() }
        })
    }
    private func hello() {
        let ephemeral = Curve25519.KeyAgreement.PrivateKey()
        let mode: UInt8 = resuming ? 2 : (!server && secret != nil ? 1 : 0)
        let nonce = Data([mode]) + ephemeral.publicKey.rawRepresentation
        write(nonce)
        read(33) { owner,peer in
            guard let mode = peer.first,
                  owner.resuming ? mode == 2 : (mode == 0 || (mode == 1 && owner.server)),
                  let remote = try? Curve25519.KeyAgreement.PublicKey(rawRepresentation:peer.dropFirst()),
                  remote.rawRepresentation != ephemeral.publicKey.rawRepresentation,
                  let exchange = try? ephemeral.sharedSecretFromKeyAgreement(with:remote)
            else { owner.close(); return }
            var salt = owner.server ? nonce + peer : peer + nonce
            if owner.nearbyPointer {
                guard mode == 0 else { owner.close(); return }
                salt += Data("CubeRootPointer1".utf8)
            }
            if owner.resuming || (owner.server ? mode : nonce[0]) == 1 {
                guard let secret = owner.secret else { owner.close(); return }
                salt += secret.withUnsafeBytes { Data($0) }
            } else {
                let proof = exchange.hkdfDerivedSymmetricKey(using:SHA256.self,salt:salt,
                    sharedInfo:Data("CubeRootPad1/approval".utf8),outputByteCount:4)
                let n = proof.withUnsafeBytes { $0.reduce(UInt32(0)) { ($0 << 8) | UInt32($1) } }
                owner.pairingCode = String(format:"%06u",n % 1_000_000)
            }
            func channelKey(_ mac: Bool) -> SymmetricKey {
                exchange.hkdfDerivedSymmetricKey(using:SHA256.self,salt:salt,
                    sharedInfo:Data((mac ? "CubeRootPad1/Mac" : "CubeRootPad1/iOS").utf8), outputByteCount:32)
            }
            owner.secret = nil
            if !owner.resuming {
                owner.pairingKey = exchange.hkdfDerivedSymmetricKey(using:SHA256.self,salt:salt,
                    sharedInfo:Data("CubeRootPad1/paired-device".utf8),outputByteCount:32)
            }
            owner.outbound = channelKey(owner.server)
            owner.inbound = channelKey(!owner.server)
            owner.send("hello")
            owner.receiveFrame()
        }
    }
    private func sequence(_ value: UInt64) -> Data {
        withUnsafeBytes(of:value.bigEndian) { Data($0) }
    }
    func send(_ text: String) {
        guard !closed, let key = outbound, (1...6144).contains(text.utf8.count),
              text.utf8.count <= 192 || (!server && text.hasPrefix("text ")),
              let box = try? ChaChaPoly.seal(Data(text.utf8),using:key,authenticating:sequence(tx)) else { return }
        let data = box.combined
        tx += 1
        let header = data.count <= 220 ? Data([UInt8(data.count)]) :
            Data([255,UInt8(data.count >> 8),UInt8(data.count & 255)])
        write(header + data)
    }
    private func receiveFrame() {
        guard !closed else { return }
        read(1) { owner,header in
            if header.first == 255, owner.server, owner.authenticated, !owner.nearbyPointer {
                owner.read(2) { peer,count in
                    let size = count.reduce(0) { ($0 << 8) + Int($1) }
                    guard (221...6172).contains(size) else { peer.close(); return }
                    peer.readFrame(size)
                }
            } else if let size = header.first, (29...220).contains(size) { owner.readFrame(Int(size)) }
            else { owner.close() }
        }
    }
    private func readFrame(_ size: Int) {
        read(size) { peer,body in
            guard let key = peer.inbound, let box = try? ChaChaPoly.SealedBox(combined:body),
                  let clear = try? ChaChaPoly.open(box,using:key,authenticating:peer.sequence(peer.rx)),
                  let text = String(data:clear,encoding:.utf8),
                  size <= 220 || text.hasPrefix("text ") else { peer.close(); return }
            peer.rx += 1
            peer.lastRx = peer.now
            if !peer.authenticated {
                guard text == "hello" else { peer.close(); return }
                peer.authenticated = true
                peer.connected?()
            } else if text != "p" { peer.received?(text) }
            peer.receiveFrame()
        }
    }
}
