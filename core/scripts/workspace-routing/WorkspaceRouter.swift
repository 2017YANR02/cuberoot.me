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
        engine.resetAll = { [weak self] in self?.releaseAll() }
        engine.release = { [weak self] in self?.releaseInputs() }
        engine.clicked = { [weak self] slot,point in self?.clicked(slot,at:point) }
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
        if let pointer=current.followPointer, !current.canFollow(pointer) { followClicks(nil) }
        for session in Array(current.sessions.values) {
            if let reason = current.problem(session.choice) { fail(session.token,reason) }
        }
    }

    func showMiniSurface() {
        guard local == .book,graph.usesMiniSurface else {return}
        MiniDesktop.shared.connect("native",fullScreenOnStudio:false)
    }

    private func publish(_ value: RoutingGraph) {
        let openMini = !hub && !graph.hasMiniPointer && value.hasMiniPointer
        if graph != value {
            graph = value
            trackpad.changed()
        }
        if hub { links[.book]?.send("graph " + RouteWire.encode(value)) }
        else {
            MiniDesktop.shared.soundRouted = value[.miniAudio]?.ready == true
            if openMini && !MiniDesktop.shared.active {showMiniSurface()}
        }
    }

    func route(_ requested:RouteSelection) { routeGroup([requested]) }

    func routeGroup(_ requests:[RouteSelection]) {
        let choices=graph.plan(requests)
        guard !choices.isEmpty else {return}
        message = ""
        if let reason=graph.groupProblem(choices) {message=RouteWire.error(reason);return}
        if hub { changeGroup(choices) }
        else if graph[.mini] != nil, let link=links[.mini] {
            link.send("group " + RouteWire.encode(choices))
        } else if choices.allSatisfy({$0.source == local && $0.target == local && $0.screens == nil}) {
            choices.forEach(setLocal)
        } else {message=RouteWire.error("offline")}
    }

    func releaseInputs() {
        message=""
        if hub {
            var current=graph
            current.followPointer=nil
            publish(current)
            for session in Array(graph.sessions.values) where !session.choice.slot.audio {end(session)}
        } else {
            runtime?.stopInputs()
            links[.mini]?.send("inputs home")
        }
    }

    func followClicks(_ slot:RoutingSlot?) {
        message=""
        if !hub {
            links[.mini]?.send("follow " + (slot?.rawValue ?? "off"))
            return
        }
        if let slot,!graph.canFollow(slot) {warn("offline");return}
        if let old=graph[.magicKeys] {end(old)}
        var current=graph
        current.followPointer=slot
        publish(current)
    }

    // Only the owner of a live shared pointer can change the typing target.
    // Neither motion, scrolling nor keyboard events call this path.
    private func clicked(_ slot:RoutingSlot,at point:CGPoint) {
        guard !hub,graph.followPointer == slot,graph.canFollow(slot),
              let session=graph[slot] else {return}
        let target:DesktopComputer
        if DesktopPointerStatus.current?.ownsKeyboard(at:Date().timeIntervalSince1970) == true {
            target = .windows
        } else {
            target = MiniDesktop.shared.containsPicture(point) ? .mini : .book
        }
        guard session.choice.destinations.contains(target) else {return}
        links[.mini]?.send("focus " + session.token + " " + target.rawValue)
    }

    func reset(_ slot: RoutingSlot) {
        guard let source = graph.source(slot) else { return }
        route(RouteSelection(slot:slot,source:source,target:source))
    }
    func releaseAll() {
        trackpad.pause()
        runtime?.stopAll()
        if hub {
            releaseInputs()
            for s in Array(graph.sessions.values) { end(s) }
        }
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
    private func changeGroup(_ requested:[RouteSelection], following:Bool=false) {
        let choices=graph.plan(requested)
        guard !choices.isEmpty else {return}
        if let code=graph.groupProblem(choices) {warn(code);return}
        if !following,let pointer=graph.followPointer,
           choices.contains(where:{$0.slot == pointer || $0.slot == .magicKeys}) {
            followClicks(nil)
        }
        // Stop old destinations before opening any new one. Publish every
        // member before preparing the first, even for synchronous local replies.
        for choice in choices {
            if let previous=graph[choice.slot] {end(previous)}
        }
        let batch=choices.count>1 ? UUID().uuidString : nil
        var current=graph
        var opening=[RouteSession]()
        for choice in choices {
            if choice.source == choice.target && choice.screens == nil {
                setLocal(choice)
            } else {
                let session=RouteSession(choice:choice,token:UUID().uuidString,batch:batch)
                current[choice.slot]=session
                pending[session.token]=(choice.target,now)
                opening.append(session)
            }
        }
        publish(current)
        for s in opening where find(s.token) != nil { prepare(s,on:s.choice.target) }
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
        if graph.followPointer == session.choice.slot || session.choice.slot == .magicKeys && graph.followPointer != nil {
            followClicks(nil)
        }
        for member in Array(graph.sessions.values) where member.token == token ||
            (session.batch != nil && member.batch == session.batch) {
            end(member)
        }
        warn(code)
    }
    private func end(_ session: RouteSession) {
        let c = session.choice
        guard graph[c.slot]?.token == session.token else { return }
        pending[session.token] = nil
        var current = graph
        current[c.slot] = nil
        for host in Set([c.source,c.target]) {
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
        case "pc" where machine == .windows && fields.count >= 3:
            let speakers = fields.dropFirst(3).compactMap { text -> RouteSpeaker? in
                let split = text.split(separator:":",maxSplits:1)
                guard split.count == 2, let data = Data(base64Encoded:String(split[1])),
                      let name = String(data:data,encoding:.utf8) else { return nil }
                return RouteSpeaker(id:String(split[0]), name:name)
            }
            var node = RouteInventory(inputs:[.winKeys,.winPad,.winAudio],speakers:speakers,standard:"-",
                                      unlocked:id == "1",accessible:true)
            node.viewer = fields[2] == "1"
            if node.viewer {
                if fields.contains("view=book") { node.viewerInput = .book }
                if fields.contains("view=mini") { node.viewerInput = .mini }
            }
            update(.windows,node)
        case "change" where machine == .book:
            if let selection: RouteSelection = RouteWire.decode(id) { changeGroup([selection]) }
        case "group" where machine == .book:
            if let choices:[RouteSelection]=RouteWire.decode(id),choices.count <= RoutingSlot.allCases.count {
                changeGroup(choices)
            }
        case "inputs" where machine == .book && id == "home": releaseInputs()
        case "follow" where machine == .book:
            if id == "off" {followClicks(nil)}
            else if let slot=RoutingSlot(rawValue:id) {followClicks(slot)}
        case "focus" where machine == .book && fields.count == 3:
            if let host=DesktopComputer(rawValue:fields[2]),
               let choice=graph.followChoice(token:id,host:host) {
                changeGroup([choice],following:true)
            }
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
            if machine == session.choice.target && machine != session.choice.source { prepare(session,on:session.choice.source) }
            else {
                pending[id] = nil
                var current = graph
                let members=current.sessions.values.filter { $0.token == id ||
                    (session.batch != nil && $0.batch == session.batch) }
                guard members.allSatisfy({pending[$0.token] == nil}) else {return}
                for member in members { current[member.choice.slot]?.ready = true }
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
