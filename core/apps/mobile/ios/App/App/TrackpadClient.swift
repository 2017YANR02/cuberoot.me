import UIKit
import CryptoKit
import SwiftUI
import Network

enum TrackpadPresenter {
    static let activity = "me.cuberoot.app.trackpad.resume"
    static func restoreActivity(in window: UIWindow?) -> NSUserActivity? {
        var controller = window?.rootViewController
        while let current = controller {
            if let page = current as? UIHostingController<TrackpadPage>,
               !page.isBeingDismissed, page.rootView.client.shouldRestore {
                return NSUserActivity(activityType:activity)
            }
            controller = current.presentedViewController
        }
        return nil
    }
    static var title: String { String(localized:"Trackpad") }
    private static let keyboardURL = "me.cuberoot.app://trackpad/keyboard"
    private static let padURL = "me.cuberoot.app://trackpad"
    private static let padAction = "me.cuberoot.app.trackpad"
    private static let keyboardAction = "me.cuberoot.app.trackpad.keyboard"
    static var shortcuts: [UIApplicationShortcutItem] {
        [.init(type:padAction,localizedTitle:title,localizedSubtitle:nil,
               icon:UIApplicationShortcutIcon(systemImageName:"hand.draw"),userInfo:nil),
         .init(type:keyboardAction,localizedTitle:String(localized:"Remote keyboard"),localizedSubtitle:nil,
               icon:UIApplicationShortcutIcon(systemImageName:"keyboard"),userInfo:nil)]
    }
    static func entry(_ item: UIApplicationShortcutItem?) -> URL? {
        switch item?.type {
        case padAction: return URL(string:padURL)
        case keyboardAction: return URL(string:keyboardURL)
        default: return nil
        }
    }
    static func handles(_ url: URL) -> Bool {
        url.absoluteString == padURL || url.absoluteString == keyboardURL || cableEndpoint(url) != nil
    }
    private static func cableEndpoint(_ url: URL) -> NWEndpoint? {
        guard url.absoluteString.hasPrefix("me.cuberoot.app://trackpad?"),
              url.fragment == nil, let items = URLComponents(url:url,resolvingAgainstBaseURL:false)?.queryItems,
              items.count == 2, let raw = items.first(where:{ $0.name == "host" })?.value,
              !raw.contains("%"), let ip = IPv6Address(raw), ip.rawValue.first == 0xfd,
              let portNumber = items.first(where:{ $0.name == "port" })?.value.flatMap(UInt16.init),
              portNumber >= 1024, let port = NWEndpoint.Port(rawValue:portNumber) else { return nil }
        return .hostPort(host:.ipv6(ip),port:port)
    }

    @discardableResult static func show(in window: UIWindow?,from url: URL? = nil) -> Bool {
        guard let root = window?.rootViewController else { return false }
        let endpoint = url.flatMap(cableEndpoint)
        let keyboard = url?.absoluteString == keyboardURL
        var parent = root
        while let top = parent.presentedViewController {
            if let page = top as? UIHostingController<TrackpadPage> {
                if let endpoint { page.rootView.client.cable(endpoint) }
                if keyboard { page.rootView.client.wantsKeyboard = true }
                return true
            }
            guard !(top is UIAlertController), !top.isBeingDismissed else { return false }
            parent = top
        }
        let client = TrackpadClient()
        client.wantsKeyboard = keyboard
        if let endpoint { client.cable(endpoint) }
        let page = UIHostingController(rootView:TrackpadPage(client:client))
        page.modalPresentationStyle = .fullScreen
        parent.present(page,animated:true)
        return true
    }
}

final class TrackpadClient: ObservableObject {
    enum Destination: String, CaseIterable, Identifiable {
        case book, mini, windows, mac
        var id: String { rawValue }
        var title: String {
            switch self {
            case .book: return "MacBook Pro"
            case .mini: return "Mac Mini"
            case .windows: return "Alienware"
            case .mac: return "Mac"
            }
        }
    }
    struct Nearby: Identifiable {
        let name: String
        let endpoint: NWEndpoint
        let id: String
    }
    enum Stage: Equatable { case idle, connecting, confirming(String), active }
    @Published private(set) var stage = Stage.idle
    @Published private(set) var nearby = [Nearby]()
    @Published private(set) var options = [Destination]()
    @Published private(set) var target: Destination?
    @Published private(set) var revision = ""
    @Published private(set) var switching = false
    @Published var wantsKeyboard = false
    @Published var notice = ""
    private var browser: NWBrowser?
    private var attempts = [TrackpadChannel]()
    private var peer: TrackpadChannel?
    private var waitForRoute: DispatchWorkItem?
    private var visible = false
    private var touchRevision: String?
    private var wired: NWEndpoint?
    private var scanDelay: DispatchWorkItem?
    private var textRequest: (id: String, reply: (TrackpadText.Result) -> Void)?
    @Published private(set) var pairing = TrackpadPairing.load()
    private var lastAddress: NWEndpoint.Host?
    private var resumeOnStart = true
    private var waitingForReturn = false
    private var restoring: Destination?
    private var retry: DispatchWorkItem?
    private var attemptLimit: DispatchWorkItem?
    private var retryCount = 0
    private var pendingKey: SymmetricKey?
    private var didRequestPairing = false
    private static var accessNotice: String { String(localized:"Check Local Network access for CubeRoot in Settings.") }
    var rememberedName: String? {
        pairing.flatMap { $0.displayName ?? Destination(rawValue:$0.host)?.title }
    }
    var destinations: [Destination] {
        target == .mac || options.contains(.mac) ? [.mac] : [.book, .mini, .windows]
    }
    func name(of destination: Destination) -> String {
        destination == .mac ? (pairing?.displayName ?? destination.title) : destination.title
    }
    var shouldRestore: Bool { pairing != nil && (stage == .active || restoring != nil || resumeOnStart) }
    var resuming: Bool { stage == .connecting && resumeOnStart && pairing != nil }
    var showingPad: Bool { stage == .active || resuming || (!visible && shouldRestore) }
    private(set) var session = UUID()

    func cable(_ endpoint: NWEndpoint) {
        guard stage == .idle else { return }
        wired = endpoint
        if visible { start() }
    }

    func start() {
        visible = true
        guard stage == .idle else { return }
        if let endpoint = wired {
            wired = nil
            connect([endpoint],usb:true)
            return
        }
        if resumeOnStart, pairing != nil { reconnect(); return }
        guard browser == nil else { return }
        let discovery = NWBrowser(for:.bonjour(type:TrackpadInvite.service,domain:nil),using:TrackpadChannel.parameters)
        browser = discovery
        discovery.stateUpdateHandler = { [weak self,weak discovery] state in
            guard let self, let discovery, discovery === self.browser else { return }
            switch state {
            case .waiting(let error),.failed(let error):
                self.nearby = []
                // DNSServiceErr_PolicyDenied. Losing Wi-Fi or waking from
                // cellular can also put a browser in waiting, without denial.
                if case .dns(-65570) = error, self.notice.isEmpty { self.notice = Self.accessNotice }
            case .ready:
                if self.notice == Self.accessNotice { self.notice = "" }
            default: break
            }
        }
        discovery.browseResultsChangedHandler = { [weak self,weak discovery] results,_ in
            guard let self, let discovery, discovery === self.browser else { return }
            // After a long outage, pick up the same Mac when it returns.
            // Require an absent → present transition to avoid retrying
            // continuously against a visible but locked or busy Mac.
            if self.resumeOnStart, let pair = self.pairing, self.stage == .idle {
                let present = results.contains { item in
                    guard case .service(let name,_,_,_) = item.endpoint else { return false }
                    return name == pair.serviceName
                }
                if present && self.waitingForReturn { self.reconnect(); return }
                self.waitingForReturn = !present
            }
            var seen = Set<String>()
            self.nearby = results.compactMap { result -> Nearby? in
                guard case .service(let name,_,_,_) = result.endpoint, name.hasPrefix("CubeRoot · "),
                      seen.insert(name).inserted else { return nil }
                let label = name.components(separatedBy:" #")[0].replacingOccurrences(of:"CubeRoot · ",with:"")
                return Nearby(name:label,endpoint:result.endpoint,id:name)
            }.sorted { $0.name < $1.name }
            if !self.nearby.isEmpty, self.notice == Self.accessNotice {
                self.notice = ""
            }
        }
        discovery.start(queue:.main)
    }
    private func stopSearch() {
        browser?.cancel()
        browser = nil
        nearby = []
    }
    // iOS may suspend networking in another app. Release input immediately.
    // Only this client remembers which route to request when it returns.
    func stop() {
        visible = false
        let resume = shouldRestore
        disconnect()
        resumeOnStart = resume
    }

    func forget() {
        peer?.send("forget")
        pairing = nil
        lastAddress = nil
        let removed = TrackpadPairing.forget()
        disconnect(removed ? "" : String(localized:"Couldn’t remove this pairing. Unlock this device and try again."))
    }

    func disconnect(_ message: String = "") {
        resumeOnStart = false
        waitingForReturn = false
        restoring = nil
        pendingKey = nil
        didRequestPairing = false
        finishText(.failed)
        release()
        stopSearch()
        wired = nil
        retry?.cancel()
        retry = nil
        attemptLimit?.cancel()
        attemptLimit = nil
        scanDelay?.cancel()
        scanDelay = nil
        waitForRoute?.cancel()
        waitForRoute = nil
        let current = peer
        peer = nil
        let pending = attempts
        attempts.removeAll()
        pending.forEach { $0.close() }
        current?.close()
        stage = .idle
        notice = message
        revision = ""
        target = nil
        switching = false
        options = []
        if visible { start() }
    }

    func reconnect() {
        guard visible, stage == .idle, let pairing else { return }
        var addresses = [pairing.endpoint]
        if let lastAddress, let port = NWEndpoint.Port(rawValue:pairing.port) {
            addresses.insert(.hostPort(host:lastAddress,port:port),at:0)
        }
        restoring = Destination(rawValue:pairing.target ?? pairing.host)
        connect(addresses,resume:pairing)
    }

    func scan(_ payload: String) {
        guard let invite = TrackpadInvite(payload), let port = NWEndpoint.Port(rawValue:invite.port) else {
            notice = String(localized:"Scan the trackpad pairing code on your Mac.")
            return
        }
        // Do not depend on the browser having received an advertisement
        // before the camera finishes scanning. Resolve the authenticated
        // instance on all local links, including link-local IPv6 on Wi-Fi.
        var endpoints = [NWEndpoint]()
        if let match = nearby.first(where:{ $0.id.hasSuffix(invite.suffix) }) {
            endpoints.append(match.endpoint)
        }
        for mac in [Destination.book, .mini] {
            let name = TrackpadInvite.serviceName(mac.title,key:invite.key)
            let service = NWEndpoint.service(name:name,type:TrackpadInvite.service,domain:"local.",interface:nil)
            if !endpoints.contains(service) { endpoints.append(service) }
        }
        endpoints += invite.hosts.map { .hostPort(host:.init($0),port:port) }
        connect(endpoints,invite:invite)
    }
    func connect(_ nearby: Nearby) { connect([nearby.endpoint]) }

    private func connect(_ addresses: [NWEndpoint],invite: TrackpadInvite? = nil,
                         resume: TrackpadPairing? = nil,usb: Bool = false) {
        guard visible, stage == .idle, !addresses.isEmpty else { return }
        stopSearch()
        notice = ""
        stage = .connecting
        resumeOnStart = resume != nil
        var reached = false
        var denied = false
        for (index,address) in addresses.enumerated() {
            let socket = NWConnection(to:address,using:TrackpadChannel.parameters)
            let channel = TrackpadChannel(socket,secret:resume?.key ?? invite?.key,server:false,resuming:resume != nil)
            attempts.append(channel)
            channel.connected = { [weak self,weak channel] in
                guard let self, let channel, let code = channel.pairingCode else { return }
                guard resume == nil, invite == nil, self.choose(channel) else { channel.close(); return }
                self.stage = .confirming(code)
                let limit = DispatchWorkItem { [weak self,weak channel] in
                    guard let self, let channel, self.peer === channel, self.stage != .active else { return }
                    self.disconnect(String(localized:"Pairing expired. Try again."))
                }
                self.waitForRoute = limit
                DispatchQueue.main.asyncAfter(deadline:.now()+TrackpadInvite.lifetime,execute:limit)
            }
            channel.received = { [weak self,weak channel] data in
                guard let self, let channel else { return }
                // When several paths race, only the channel accepted by the
                // Mac will receive state. A TCP handshake alone isn't enough.
                if self.peer == nil && data.hasPrefix("state ") { _ = self.choose(channel) }
                if self.peer === channel { self.receive(data,from:channel) }
            }
            channel.ended = { [weak self,weak channel] in
                guard let self, let channel else { return }
                if self.peer === channel {
                    if self.stage == .active, self.pairing != nil, self.visible { self.retryResume() }
                    else { self.disconnect(String(localized:"Disconnected. Pair again to continue.")) }
                } else if let index = self.attempts.firstIndex(where:{ $0 === channel }) {
                    reached = reached || channel.reachedHost
                    denied = denied || channel.denied
                    self.attempts.remove(at:index)
                    if self.attempts.isEmpty, self.peer == nil {
                        if usb { self.disconnect(String(localized:"USB connection failed. Unlock this device and reconnect the cable.")) }
                        else if denied { self.disconnect(Self.accessNotice) }
                        else if resume != nil { self.retryResume() }
                        else if invite?.expired == true || (invite != nil && reached) {
                            self.disconnect(String(localized:"Scan the new code shown on the Mac."))
                        } else {
                            self.disconnect(String(localized:"Couldn’t connect. Check Wi-Fi and reopen pairing on the Mac."))
                        }
                    }
                }
            }
            if index == 0 { channel.start() }
        }
        if attempts.count > 1 {
            let fallback = Array(attempts.dropFirst())
            let task = DispatchWorkItem { [weak self] in
                guard let self, self.peer == nil else { return }
                for channel in fallback where self.attempts.contains(where:{ $0 === channel }) { channel.start() }
            }
            scanDelay = task
            DispatchQueue.main.asyncAfter(deadline:.now()+0.25,execute:task)
        }
        let limit = DispatchWorkItem { [weak self] in
            guard let self, self.stage == .connecting else { return }
            if resume != nil { self.retryResume() }
            else if invite?.expired == true { self.disconnect(String(localized:"Scan the new code shown on the Mac.")) }
            else { self.disconnect(String(localized:"Couldn’t connect. Check Wi-Fi and reopen pairing on the Mac.")) }
        }
        attemptLimit = limit
        DispatchQueue.main.asyncAfter(deadline:.now() + (resume != nil ? 3.5 : 9),execute:limit)
    }

    private func choose(_ channel: TrackpadChannel) -> Bool {
        guard peer == nil, attempts.contains(where:{ $0 === channel }) else { return false }
        peer = channel
        session = UUID()
        scanDelay?.cancel()
        attemptLimit?.cancel()
        let pending = attempts
        attempts.removeAll()
        for other in pending where other !== channel { other.close() }
        if case .hostPort(let host,_)? = channel.remoteEndpoint { lastAddress = host }
        return true
    }

    private func retryResume() {
        let canRetry = visible && pairing != nil && retryCount < 2
        disconnect(canRetry ? "" : String(localized:"Mac unavailable. Your pairing is saved."))
        guard canRetry else {
            retryCount = 0
            // A connection timeout is not a manual disconnect.
            resumeOnStart = pairing != nil
            return
        }
        stopSearch()
        retryCount += 1
        resumeOnStart = true
        stage = .connecting
        let task = DispatchWorkItem { [weak self] in
            guard let self, self.visible, self.resumeOnStart else { return }
            self.stage = .idle
            self.reconnect()
        }
        retry = task
        DispatchQueue.main.asyncAfter(deadline:.now() + (retryCount == 1 ? 0.35 : 1),execute:task)
    }

    private func receive(_ data: String,from channel: TrackpadChannel) {
        let fields = data.split(separator:" ").map(String.init)
        if fields.count == 3, fields[0] == "typed", fields[1] == textRequest?.id {
            finishText(.init(wire:fields[2]))
            return
        }
        if (3...4).contains(fields.count), fields[0] == "paired", ["book","mini","mac"].contains(fields[1]),
           let port = UInt16(fields[2]), port >= 1024, let key = channel.resuming ? pairing?.key : pendingKey {
            var saved = TrackpadPairing(key:key,host:fields[1],port:port)
            saved.target = restoring?.rawValue ?? target?.rawValue
            if fields[1] == "mac", fields.count == 4, let data = Data(base64Encoded:fields[3]),
               data.count <= 40, let label = String(data:data,encoding:.utf8), !label.isEmpty,
               label.rangeOfCharacter(from:.controlCharacters) == nil {
                saved.displayName = label
            }
            pendingKey = nil
            pairing = saved
            saved.save()
            return
        }
        guard fields.count >= 3, fields[0] == "state", UInt64(fields[1]) != nil else { return }
        waitForRoute?.cancel()
        waitForRoute = nil
        touchRevision = nil
        switching = false
        retryCount = 0
        options = fields.dropFirst(3).compactMap { Destination(rawValue:$0) }
        revision = fields[1]
        let next = Destination(rawValue:fields[2]).flatMap { options.contains($0) ? $0 : nil }
        stage = .active
        if !channel.resuming, !didRequestPairing, let key = channel.pairingKey {
            pendingKey = key
            didRequestPairing = true
            channel.send("remember")
        }
        if let desired = restoring, next != desired {
            target = nil
            if next != nil, options.contains(desired) { request(desired) }
            return
        }
        restoring = nil
        target = next
        if let next, pendingKey == nil, var saved = pairing, saved.target != next.rawValue {
            saved.target = next.rawValue
            pairing = saved
            saved.save()
        }
    }
    func select(_ destination: Destination) {
        guard options.contains(destination), destination != target, !switching else { return }
        restoring = nil
        request(destination)
    }
    private func request(_ destination: Destination) {
        release()
        switching = true
        peer?.send("target \(revision) \(destination.rawValue)")
        let limit = DispatchWorkItem { [weak self] in self?.switching = false }
        waitForRoute = limit
        DispatchQueue.main.asyncAfter(deadline:.now() + 9,execute:limit)
    }
    private func finishText(_ result: TrackpadText.Result) {
        let request = textRequest
        textRequest = nil
        request?.reply(result)
    }
    func insert(_ draft: String,revision expected: String,reply: @escaping (TrackpadText.Result) -> Void) {
        guard visible, ready, let peer, revision == expected, textRequest == nil,
              let body = TrackpadText.encode(draft) else { reply(.failed); return }
        let id = UUID().uuidString
        textRequest = (id,reply)
        peer.send("text \(revision) \(id) \(body)")
        DispatchQueue.main.asyncAfter(deadline:.now() + 5) { [weak self] in
            if self?.textRequest?.id == id { self?.finishText(.failed) }
        }
    }
    var ready: Bool { stage == .active && target != nil && !switching }
    func preview(_ value: String) {
        guard visible, ready else { return }
        let packet = TrackpadSpelling.valid(value) ? Data(value.utf8).base64EncodedString() : "-"
        peer?.send("pre \(revision) \(packet)")
    }
    func beginTouch() { touchRevision = ready ? revision : nil }
    func input(_ event: String) {
        guard visible, ready, touchRevision == revision, TrackpadMotion.valid(event) else { return }
        peer?.send("event \(revision) \(event)")
    }
    func release() {
        if !revision.isEmpty { peer?.send("event \(revision) r") }
        touchRevision = nil
    }
}
