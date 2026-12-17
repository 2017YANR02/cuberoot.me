import Foundation
import Network
import CoreGraphics

enum TrackpadSession {
    static var unlocked: Bool {
        guard let session = CGSessionCopyCurrentDictionary() as? [String: Any],
              session["CGSSessionScreenIsLocked"] as? Bool != true,
              session["kCGSessionOnConsoleKey"] as? Bool != false else { return false }
        return true
    }
}

/// A paired device can return after iOS suspends its socket. Each listener
/// never accepts discovery-mode logins or presents an approval request.
@available(macOS 11.0, *)
final class TrackpadResumer {
    private var listeners = [TrackpadReturnListener]()
    private weak var current: TrackpadReturnListener?
    var connected: ((TrackpadChannel) -> Bool)?
    var available: (() -> Void)?
    var count: Int { listeners.count }
    var pairing: TrackpadPairing? { current?.pairing }
    var port: UInt16? { current?.port }

    func start() {
        if listeners.isEmpty, let record = TrackpadPairing.load() {
            record.devices.forEach { add($0) }
        }
        listeners.forEach { $0.start() }
    }
    private func add(_ pair: TrackpadPairing) {
        let service = TrackpadReturnListener(pair)
        service.available = { [weak self,weak service] in
            if self?.current === service { self?.available?() }
        }
        service.connected = { [weak self,weak service] channel in
            guard let self, let service, self.listeners.contains(where:{ $0 === service }),
                  self.connected?(channel) == true else { channel.close(); return }
            self.current = service
            self.available?()
        }
        listeners.append(service)
    }
    func remember(_ pair: TrackpadPairing) -> Bool {
        guard listeners.count < TrackpadPairing.deviceLimit else { return false }
        add(pair)
        current = listeners.last
        let saved = TrackpadPairing.saveDevices(listeners.map(\.pairing))
        current?.start()
        return saved
    }
    func stop() {
        listeners.forEach { $0.stop() }
        current = nil
    }
    func forget(currentOnly: Bool) -> Bool {
        if currentOnly && current == nil { return false }
        let remaining = currentOnly ? listeners.filter { $0 !== current } : []
        guard TrackpadPairing.saveDevices(remaining.map(\.pairing)) else { return false }
        for service in listeners where !currentOnly || service === current { service.stop() }
        listeners = remaining
        current = nil
        return true
    }
}

@available(macOS 11.0, *)
private final class TrackpadReturnListener {
    private var listener: NWListener?
    private var attempts = [TrackpadChannel]()
    private var retry: DispatchWorkItem?
    private var active = false
    let pairing: TrackpadPairing
    init(_ pairing: TrackpadPairing) { self.pairing = pairing }
    var connected: ((TrackpadChannel) -> Void)?
    var available: (() -> Void)?
    var port: UInt16? { listener?.port?.rawValue }
    func start() {
        guard listener == nil else { return }
        let pairing = self.pairing
        active = true
        retry?.cancel()
        do {
            let service = try NWListener(using:TrackpadChannel.parameters)
            listener = service
            service.service = .init(name:pairing.serviceName,type:TrackpadInvite.service)
            service.stateUpdateHandler = { [weak self,weak service] state in
                guard let self, let service, self.listener === service else { return }
                switch state {
                case .ready: self.available?()
                case .failed: self.recover()
                default: break
                }
            }
            service.newConnectionHandler = { [weak self,weak service] socket in
                guard let self, let service, self.listener === service, self.attempts.count < 4,
                      TrackpadSession.unlocked else { socket.cancel(); return }
                let channel = TrackpadChannel(socket,secret:pairing.key,server:true,resuming:true)
                self.attempts.append(channel)
                channel.ended = { [weak self,weak channel] in self?.attempts.removeAll { $0 === channel } }
                channel.connected = { [weak self,weak service,weak channel] in
                    guard let self, let channel, let service, self.listener === service,
                          self.attempts.contains(where:{ $0 === channel }),
                          TrackpadSession.unlocked else { channel?.close(); return }
                    self.attempts.removeAll { $0 === channel }
                    self.connected?(channel)
                }
                channel.start()
            }
            service.start(queue:.main)
        } catch { recover() }
    }
    private func recover() {
        listener?.cancel()
        listener = nil
        let job = DispatchWorkItem { [weak self] in
            if self?.active == true { self?.start() }
        }
        retry = job
        DispatchQueue.main.asyncAfter(deadline:.now()+4,execute:job)
    }
    func stop() {
        active = false
        retry?.cancel()
        retry = nil
        listener?.cancel()
        listener = nil
        let old = attempts
        attempts.removeAll()
        for channel in old { channel.close() }
    }
}
