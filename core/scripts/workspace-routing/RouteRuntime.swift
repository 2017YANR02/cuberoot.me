import AppKit
import Carbon.HIToolbox

// Per-Mac resources. Inputs are armed only after the intended destination
// has acknowledged the route. Tokens make stale frames harmless after a switch.
final class RouteRuntime {
    let local: DesktopComputer
    private let input = RouteInputSource()
    private var players: [String: MiniSoundPlayer] = [:]
    private var pointers: [String: RouteInputSink] = [:]
    private var sessions: [String: RouteSession] = [:]
    private var audio: RoutedSoundSource?
    private var displayItem: NSStatusItem?
    private var lastHardware = Date.distantPast
    private var outputs = ([RouteSpeaker](), "-")
    var reply: ((String) -> Void)?
    var release: (() -> Void)?
    var resetAll: (() -> Void)?
    var clicked: ((RoutingSlot,CGPoint) -> Void)?
    var phonePresent = false
    private let phone = RouteInputSink()
    private var lastInputTime = Date.distantPast

    init(_ local: DesktopComputer) {
        self.local = local
        input.send = { [weak self] slot, data in self?.send(slot, data) }
        input.release = { [weak self] in self?.release?() }
        input.clicked = { [weak self] slot,point in self?.clicked?(slot,point) }
    }
    static var usable: Bool { TrackpadSession.unlocked }

    func inventory(refresh: Bool = false) -> RouteInventory {
        if refresh || Date().timeIntervalSince(lastHardware) > 3 {
            input.hardware = RouteHardware()
            outputs = RouteAudio.choices()
            lastHardware = Date()
        }
        let live = Self.usable
        if !live { phone.clear() }
        if !sessions.isEmpty { audio?.check() }
        var inputs = input.hardware.available
        if phonePresent { inputs.append(.phone) }
        if !outputs.0.isEmpty { inputs.append(.sound(local)) }
        var node = RouteInventory(inputs: inputs, speakers: outputs.0, standard: outputs.1,
                                  unlocked: live, accessible: AXIsProcessTrusted())
        node.studio = WindowsProjection.studioDisplay != nil
        if local == .book {
            node.miniSurface = MiniDesktop.shared.controlsPicture
            node.windowsSurface = DesktopPointerStatus.current?.available == true
        }
        if local == .mini { StudioPolicy.read(into:&node) }
        return node
    }

    private func send(_ slot: RoutingSlot, _ data: String) {
        guard let current = sessions.values.first(where: { $0.choice.source == local && $0.choice.slot == slot }) else { return }
        reply?("d \(current.token) \(data)")
    }

    func phoneInput(_ data: String) {
        if data == "r" { phone.clear(); RouteText.hidePreview() }
        guard phonePresent, Self.usable else { return }
        if sessions.values.contains(where: { $0.choice.slot == .phone && $0.choice.source == local }) {
            send(.phone,data)
        } else if data.hasPrefix("pre ") {
            RouteText.preview(String(data.dropFirst(4)))
        } else { phone.consume(.phone,data,flags:0) }
    }
    func resetPhone() { phoneInput("r"); phonePresent = false; phone.clear() }

    // Text must go to the exact acknowledged target. A stale session may
    // never fall back to typing in an unrelated local window.
    func phoneText(_ id: String,body: String,target: DesktopComputer) -> TrackpadText.Result? {
        guard phonePresent, Self.usable else { return .failed }
        let route = sessions.values.first { $0.choice.slot == .phone && $0.choice.source == local }
        if target == local { return route == nil ? RouteText.insert(body) : .failed }
        guard let route, route.choice.target == target else { return .failed }
        reply?("d \(route.token) text \(id) \(body)")
        return nil
    }

    func start(_ session: RouteSession) {
        let c = session.choice, token = session.token
        guard !c.slot.builtIn || (c.source == .book && c == c.preservingBook && c.screens != nil)
        else { reply?("err \(token) input"); return }
        guard Self.usable else { reply?("err \(token) locked"); return }
        sessions[token] = session
        indicator()
        if let screens=c.screens, c.source==local && c.target==local {
            guard input.begin(c.slot,screens:screens) else {reply?("err \(token) input");return}
        } else if c.target == local {
            if c.slot.audio {
                let id = RouteAudio.outputs().first { $0.1.id == c.speaker }?.0
                guard c.speaker == "-" || id != nil else { reply?("err \(token) speaker"); return }
                let player = MiniSoundPlayer(device: id) { [weak self] ok in
                    DispatchQueue.main.async {
                        guard let self, self.sessions[token] != nil else { return }
                        self.reply?(ok ? "ready \(token)" : "err \(token) speaker")
                    }
                }
                players[token] = player
                player.prepare()
                return
            }
            guard AXIsProcessTrusted() else { reply?("err \(token) access-\(local.rawValue)"); return }
            pointers[token] = RouteInputSink(screens:c.screens)
            pointers[token]?.clicked = clicked
        } else if c.source == local {
            if c.slot.audio {
                let source = RoutedSoundSource()
                audio = source
                var first = true
                source.failure = { [weak self] in self?.reply?("err \(token) capture") }
                source.send = { [weak self] data in
                    guard let self, self.sessions[token] != nil else { return }
                    if first {
                        first = false
                        self.reply?("ready \(token)")
                    }
                    self.reply?("d \(token) \(data)")
                }
                if !source.start() { reply?("err \(token) capture") }
                return
            } else if c.slot == .phone {
                phone.clear()
                guard phonePresent else { reply?("err \(token) offline"); return }
            } else if !input.begin(c.slot,screens:c.slot.builtIn ? c.screens : nil) {
                reply?("err \(token) input")
                return
            }
        }
        reply?("ready \(token)")
    }

    func receive(_ token: String, _ payload: String) {
        guard let c = sessions[token]?.choice, c.target == local else { return }
        if c.slot.audio {
            guard let bytes = Data(base64Encoded:payload), bytes.starts(with:MiniAudioWire.tag) else { return }
            players[token]?.receive(bytes)
        } else if c.slot == .phone, payload.hasPrefix("pre "), pointers[token] != nil {
            RouteText.preview(Self.usable ? String(payload.dropFirst(4)) : "-")
        } else if c.slot == .phone, payload.hasPrefix("text "), pointers[token] != nil {
            let text = RouteWire.fields(payload)
            guard text.count == 3, UUID(uuidString:text[1]) != nil else { return }
            let result = Self.usable ? RouteText.insert(text[2]) : .failed
            reply?("typed \(token) \(text[1]) \(result.rawValue)")
        } else if let sink = pointers[token], payload.utf8.count < 96 {
            if c.slot == .phone && payload == "r" { RouteText.hidePreview() }
            if Date().timeIntervalSince(lastInputTime) > 0.2 {
                lastInputTime = Date()
                guard Self.usable else { release?(); return }
            }
            let flags = pointers.values.reduce(UInt64(0)) { $0 | $1.flags }
            sink.consume(c.slot,payload,flags:flags)
        }
    }

    func stop(_ token: String) {
        guard let session = sessions.removeValue(forKey:token) else { return }
        let c = session.choice
        if c.slot == .phone { RouteText.hidePreview() }
        if c.source == local {
            if c.slot.audio { audio?.stop(); audio = nil }
            else if c.slot == .phone { phone.clear() }
            else { input.end(c.slot) }
        }
        players.removeValue(forKey:token)?.setEnabled(false)
        pointers.removeValue(forKey:token)?.clear()
        indicator()
    }
    func stopInputs() {
        for entry in Array(sessions.values) where !entry.choice.slot.audio { stop(entry.token) }
        phone.clear()
    }
    func stopAll() {
        for key in Array(sessions.keys) { stop(key) }
        phone.clear()
    }

    private func indicator() {
        if sessions.isEmpty {
            if let item = displayItem { NSStatusBar.system.removeStatusItem(item); displayItem = nil }
            return
        }
        if displayItem == nil {
            let item = NSStatusBar.system.statusItem(withLength:NSStatusItem.variableLength)
            item.button?.image = NSImage(systemSymbolName:"arrow.triangle.branch",accessibilityDescription:localized("设备连接","Device routing"))
            displayItem = item
        }
        let menu = NSMenu()
        for session in sessions.values {
            let c = session.choice
            let title = c.slot.audio ? c.source.routeName + localized(" 音频"," audio") : c.slot.name
            for host in DesktopComputer.allCases where c.destinations.contains(host) {
                menu.addItem(withTitle:title + " → " + host.routeName,action:nil,keyEquivalent:"")
            }
        }
        menu.addItem(.separator())
        menu.addItem(withTitle: localized("全部恢复本机","Return all to local"), action:#selector(reset), keyEquivalent:"").target = self
        displayItem?.menu = menu
    }
    @objc private func reset() { resetAll?() }
}

// The existing Mini login agent owns unplug/replug and manual-pause semantics,
// even if the MacBook is asleep or the routing UI has been closed.
enum StudioPolicy {
    static let root = FileManager.default.homeDirectoryForCurrentUser
        .appendingPathComponent("Library/Application Support/CubeRoot Mini/Studio")
    static let supported = ["disabled","paused","allow-with-book","mirror","windows-input"]
    static func exists(_ key: String) -> Bool { FileManager.default.fileExists(atPath:root.appendingPathComponent(key).path) }
    static func read(into node: inout RouteInventory) {
        node.automatic = !exists("disabled")
        node.paused = exists("paused")
        node.allowWithBook = exists("allow-with-book")
        node.mirror = exists("mirror")
        node.windowsInput = exists("windows-input")
        if let data = try? Data(contentsOf:root.appendingPathComponent("status.json")),
           let info = try? JSONSerialization.jsonObject(with:data) as? [String:Any],
           let time = info["time"] as? Double, Date().timeIntervalSince1970 - time < 20 {
            node.miniPhase = info["phase"] as? String ?? ""
        }
    }
    static func change(_ key: String, _ on: Bool) throws {
        guard supported.contains(key), exists("display.json") else { throw CocoaError(.fileNoSuchFile) }
        let url = root.appendingPathComponent(key)
        if on { try Data().write(to:url,options:.atomic) }
        else if exists(key) { try FileManager.default.removeItem(at:url) }
    }
}
