import AppKit
import Combine

/// The Mini coordinates the three endpoints. It keeps only live sessions. A
/// stale command from a previous connection can never re-enable a device.
final class WorkspaceRouter: ObservableObject {
    static let shared = WorkspaceRouter()
    @Published private(set) var graph = RoutingGraph()
    @Published var message = ""
    private(set) var local: DesktopComputer = .book
    lazy var trackpad = TrackpadHost(self)
    private var runtime: RouteRuntime?
    private let listener = RouteSocket()
    private var links: [DesktopComputer:RouteLink] = [:]
    private var timer: Timer?
    private var lastDial = 0.0
    private var lastInventory: RouteInventory?
    private var pending: [String: (waitingFor:DesktopComputer, since:TimeInterval)] = [:]
    private var now: TimeInterval { ProcessInfo.processInfo.systemUptime }
    private var hub: Bool { local == .mini }
    private var closing = false
    private var observers = [NSObjectProtocol]()
    private var workspaceObservers = [NSObjectProtocol]()
    private var suspended = false

    func start() {
        guard runtime == nil, MiniStudioPanel.installed || DesktopDevices.hasDisplay else { return }
        local = MiniStudioPanel.installed ? .mini : .book
        let engine = RouteRuntime(local)
        runtime = engine
        engine.reply = { [weak self] line in
            guard let self else { return }
            if self.hub { self.process(line,from:self.local) }
            else { self.links[.mini]?.send(line) }
        }
        engine.release = { [weak self] in self?.releaseAll() }
        if hub {
            listener.start { [weak self] link in self?.attach(link,to:.book) }
        }
        let ws = NSWorkspace.shared.notificationCenter
        for name in [NSWorkspace.willSleepNotification, NSWorkspace.sessionDidResignActiveNotification,
                     NSWorkspace.didWakeNotification, NSWorkspace.sessionDidBecomeActiveNotification] {
            let pause = name == NSWorkspace.willSleepNotification || name == NSWorkspace.sessionDidResignActiveNotification
            workspaceObservers.append(ws.addObserver(forName:name,object:nil,queue:.main) { [weak self] _ in self?.suspend(pause) })
        }
        for notification in ["com.apple.screenIsLocked","com.apple.screenIsUnlocked"] {
            let pause = notification == "com.apple.screenIsLocked"
            observers.append(DistributedNotificationCenter.default().addObserver(
                forName: Notification.Name(notification), object:nil, queue:.main) { [weak self] _ in self?.suspend(pause) })
        }
        tick()
        trackpad.start()
        let watch = Timer(timeInterval:1,repeats:true) { [weak self] _ in self?.tick() }
        timer = watch
        RunLoop.main.add(watch, forMode:.common)
    }

    private func suspend(_ pause: Bool) {
        suspended = pause
        if pause { releaseAll() } else { trackpad.start() }
        refresh(true)
    }

    func stop() {
        closing = true
        timer?.invalidate()
        timer = nil
        releaseAll()
        listener.stop()
        Array(links.values).forEach { $0.end() }
        for token in observers { DistributedNotificationCenter.default().removeObserver(token) }
        for token in workspaceObservers { NSWorkspace.shared.notificationCenter.removeObserver(token) }
        observers.removeAll()
        workspaceObservers.removeAll()
        runtime = nil
    }

    private func tick() {
        guard runtime != nil, !closing else { return }
        for link in Array(links.values) {
            if now - link.lastSeen > 4.5 { link.end() } else { link.send("p") }
        }
        let peer: DesktopComputer = hub ? .windows : .mini
        if links[peer] == nil, now - lastDial >= 5, !suspended {
            lastDial = now
            if let link = RouteLink.dial(peer == .mini) { attach(link,to:peer) }
        }
        refresh()
        if hub {
            for (token, request) in pending where now - request.since > 8 {
                fail(token,"timeout")
            }
        }
    }

    private func attach(_ link: RouteLink, to peer: DesktopComputer) {
        guard !closing else { link.end(); return }
        links[peer]?.end()
        links[peer] = link
        link.lost = { [weak self,weak link] in
            guard let self, self.links[peer] === link else { return }
            self.links.removeValue(forKey:peer)
            self.lastDial = self.now - 2
            if self.hub {
                self.update(peer,nil)
            } else {
                let interrupted = !self.graph.sessions.isEmpty
                self.runtime?.stopAll()
                var isolated = RoutingGraph()
                isolated[self.local] = self.lastInventory
                self.publish(isolated)
                if interrupted { self.message = RouteWire.error("offline") }
            }
        }
        link.deliver = { [weak self,weak link] line in
            guard let self, self.links[peer] === link, line != "p" else { return }
            if self.hub { self.process(line,from:peer) }
            else { self.follow(line) }
        }
        link.start()
        if !hub { lastInventory = nil; refresh(true) }
    }

    func refresh(_ force: Bool = false) {
        guard var node = runtime?.inventory(refresh:force) else { return }
        if suspended { node.unlocked = false }
        guard node != lastInventory || force else { return }
        lastInventory = node
        if hub { update(local,node) }
        else {
            if !node.unlocked { runtime?.stopAll() }
            if let mini = links[.mini] { mini.send("node " + RouteWire.encode(node)) }
            else { update(local,node) }
        }
    }

    private func update(_ machine: DesktopComputer, _ inventory: RouteInventory?) {
        guard graph[machine] != inventory else { return }
        var current = graph
        current[machine] = inventory
        publish(current)
        guard hub else { return }
        for session in Array(current.sessions.values) {
            if let reason = current.problem(session.choice) { fail(session.token,reason) }
        }
    }

    private func publish(_ value: RoutingGraph) {
        if graph != value {
            graph = value
            trackpad.changed()
        }
        if hub { links[.book]?.send("graph " + RouteWire.encode(value)) }
        else { MiniDesktop.shared.soundRouted = value[.miniAudio]?.ready == true }
    }

    func route(_ choice: RouteSelection) {
        message = ""
        if let reason = graph.problem(choice) { message = RouteWire.error(reason); return }
        if hub { change(choice) }
        else if graph[.mini] != nil, let link = links[.mini] {
            link.send("change " + RouteWire.encode(choice))
        } else if choice.target == local && choice.source == local {
            setLocal(choice)
        } else { message = RouteWire.error("offline") }
    }
    func reset(_ slot: RoutingSlot) {
        guard let source = graph.source(slot) else { return }
        route(RouteSelection(slot:slot,source:source,target:source))
    }
    func releaseAll() {
        trackpad.pause()
        runtime?.stopAll()
        if hub { for s in Array(graph.sessions.values) { end(s) } }
        else {
            links[.mini]?.send("release")
            if graph[.mini] == nil { MiniDesktop.shared.soundRouted = false }
        }
    }
    func policy(_ key: String,_ value: Bool) {
        guard StudioPolicy.supported.contains(key) else { return }
        if hub {
            do { try StudioPolicy.change(key,value); refresh(true) }
            catch { warn("offline") }
        } else if graph[.mini] != nil { links[.mini]?.send("auto \(key) \(value ? 1 : 0)") }
        else { message = RouteWire.error("offline") }
    }
    func requestAccessibility() {
        guard !AXIsProcessTrusted() else { return }
        let key = kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String
        _ = AXIsProcessTrustedWithOptions([key:true] as CFDictionary)
    }

    private func warn(_ code: String) {
        message = RouteWire.error(code)
        if hub { links[.book]?.send("warning " + code) }
    }
    private func setLocal(_ c: RouteSelection) {
        guard c.slot.audio, c.speaker != "-" else { return }
        if c.source == local {
            if !RouteAudio.select(c.speaker) { warn("speaker") }
            refresh(true)
        } else { links[c.source]?.send("speaker " + c.speaker) }
    }
    private func change(_ choice: RouteSelection) {
        if let code = graph.problem(choice) { warn(code); return }
        if let previous = graph[choice.slot] {
            if previous.choice == choice { publish(graph); return }
            end(previous)
        }
        if choice.source == choice.target { setLocal(choice); publish(graph); return }
        let session = RouteSession(choice:choice,token:UUID().uuidString)
        var current = graph
        current[choice.slot] = session
        publish(current)
        prepare(session,on:choice.target)
    }

    private func prepare(_ session: RouteSession,on machine: DesktopComputer) {
        pending[session.token] = (machine,now)
        if machine == local { runtime?.start(session) }
        else if let link = links[machine] { link.send(session.command) }
        else { fail(session.token,"offline") }
    }
    private func find(_ token: String) -> RouteSession? {
        graph.sessions.values.first(where:{ $0.token == token })
    }
    private func fail(_ token: String, _ code: String) {
        guard let session = find(token) else { return }
        end(session)
        warn(code)
    }
    private func end(_ session: RouteSession) {
        let c = session.choice
        guard graph[c.slot]?.token == session.token else { return }
        pending[session.token] = nil
        var current = graph
        current[c.slot] = nil
        for host in [c.source,c.target] {
            if host == local { runtime?.stop(session.token) }
            else { links[host]?.send("off " + session.token) }
        }
        publish(current)
    }

    private func follow(_ line: String) {
        if line.hasPrefix("d ") {
            let fields = line.split(separator:" ",maxSplits:2)
            if fields.count == 3 { runtime?.receive(String(fields[1]),String(fields[2])) }
            return
        }
        let fields = RouteWire.fields(line)
        guard fields.count >= 2 else { return }
        let id = fields[1]
        switch fields[0] {
        case "graph":
            guard let current: RoutingGraph = RouteWire.decode(id) else { return }
            publish(current)
        case "warning": message = RouteWire.error(id)
        case "typed" where fields.count == 4:
            guard let session = find(id), session.choice.slot == .phone, session.choice.source == local else { return }
            trackpad.typed(fields[2],result:.init(wire:fields[3]))
        case "open":
            guard let session = find(id), line == session.command, !suspended,
                  session.choice.source == local || session.choice.target == local else { links[.mini]?.send("err \(id) locked"); return }
            runtime?.start(session)
        case "off": runtime?.stop(id)
        case "speaker":
            if !RouteAudio.select(id) { links[.mini]?.send("warning speaker") }
            refresh(true)
        default: return
        }
    }

    private func process(_ line: String,from machine: DesktopComputer) {
        if line.hasPrefix("d ") {
            let parts = line.split(separator:" ",maxSplits:2)
            guard parts.count == 3, let session = find(String(parts[1])), session.ready,
                  session.choice.source == machine else { return }
            let target = session.choice.target
            if target == local { runtime?.receive(session.token,String(parts[2])) }
            else if target == .windows && session.choice.slot.keyboard {
                if let data = WindowsKey.convert(String(parts[2])) {
                    links[target]?.send("d \(session.token) \(data)")
                }
            }
            else { links[target]?.send(line) }
            return
        }
        if machine == .book && line == "release" { releaseAll(); return }
        let fields = RouteWire.fields(line)
        guard fields.count >= 2 else { return }
        let id = fields[1]
        switch fields[0] {
        case "node" where machine == .book:
            guard let node: RouteInventory = RouteWire.decode(id) else { return }
            update(.book,node)
        case "pc" where machine == .windows && fields.count >= 4:
            let speakers = fields.dropFirst(3).compactMap { text -> RouteSpeaker? in
                let split = text.split(separator:":",maxSplits:1)
                guard split.count == 2, let data = Data(base64Encoded:String(split[1])),
                      let name = String(data:data,encoding:.utf8) else { return nil }
                return RouteSpeaker(id:String(split[0]), name:name)
            }
            var node = RouteInventory(inputs:[.winKeys,.winPad,.winAudio],speakers:speakers,standard:"-",
                                      unlocked:id == "1",accessible:true)
            node.viewer = fields[2] == "1"
            update(.windows,node)
        case "change" where machine == .book:
            if let selection: RouteSelection = RouteWire.decode(id) { change(selection) }
        case "auto" where machine == .book && fields.count == 3:
            policy(id,fields[2] == "1")
        case "warning" where machine == .book: warn(id)
        case "typed" where fields.count == 4:
            guard let session = find(id), session.ready, session.choice.slot == .phone,
                  session.choice.target == machine, UUID(uuidString:fields[2]) != nil else { return }
            if session.choice.source == local { trackpad.typed(fields[2],result:.init(wire:fields[3])) }
            else { links[session.choice.source]?.send(line) }
        case "ready","err":
            guard let session = find(id), machine == session.choice.source || machine == session.choice.target else { return }
            if fields[0] == "err" { fail(id,fields.count == 3 ? fields[2] : "offline"); return }
            guard pending[id]?.waitingFor == machine else { return }
            if machine == session.choice.target { prepare(session,on:session.choice.source) }
            else {
                pending[id] = nil
                var current = graph
                current[session.choice.slot]?.ready = true
                publish(current)
            }
        default: break
        }
    }

    func setPhonePresent(_ on: Bool) {
        if on { runtime?.phonePresent = true }
        else { runtime?.resetPhone() }
        refresh(true)
    }
    func phoneInput(_ event: String) { runtime?.phoneInput(event) }
    func phoneText(_ id: String,body: String,target: DesktopComputer) {
        guard let runtime, !suspended else { trackpad.typed(id,result:.failed); return }
        if let result = runtime.phoneText(id,body:body,target:target) { trackpad.typed(id,result:result) }
    }
}
