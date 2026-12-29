import SwiftUI
import Network
import AppKit

// A peer is authorized for one connection only. There is no automatic rejoin.
private let pointerPort: NWEndpoint.Port = 48736
private enum PointerEdge: Int, CaseIterable {
    case right, left, above, below
    var label: String {
        switch self {
        case .left: return localized("左侧","Left")
        case .right: return localized("右侧","Right")
        case .above: return localized("上方","Above")
        case .below: return localized("下方","Below")
        }
    }
    var opposite: Self {
        switch self {
        case .left: return .right
        case .right: return .left
        case .above: return .below
        case .below: return .above
        }
    }
    var horizontal: Bool { self == .left || self == .right }
    var sign: CGFloat { self == .right || self == .below ? 1 : -1 }
    func outward(_ point: CGPoint) -> CGFloat { sign * (horizontal ? point.x : point.y) }
    func along(_ point: CGPoint) -> CGFloat { horizontal ? point.y : point.x }
    func fraction(_ point: CGPoint, in rect: CGRect) -> CGFloat {
        let length = horizontal ? rect.height : rect.width
        return min(1,max(0,(along(point)-along(rect.origin))/(length-1)))
    }
    func location(in rect: CGRect, fraction: CGFloat, inset: CGFloat) -> CGPoint {
        let x = sign > 0 ? rect.maxX-1-inset : rect.minX+inset
        let y = sign > 0 ? rect.maxY-1-inset : rect.minY+inset
        return horizontal ? CGPoint(x:x,y:rect.minY+fraction*(rect.height-1))
                          : CGPoint(x:rect.minX+fraction*(rect.width-1),y:y)
    }
}

private final class PointerPeer: Identifiable {
    let channel: TrackpadChannel
    let ip: String
    var platform = ""
    var bounds = CGRect.zero
    var allowed = false
    var edge: PointerEdge?
    init(_ socket: NWConnection, ip: String) {
        self.ip = ip
        channel = TrackpadChannel(socket,secret:nil,server:true,nearbyPointer:true)
    }
}

// Only listen during a user-initiated invitation. An edge belongs to exactly
// one approved peer. Only the current peer gets events, including button ups.
private final class NearbyPointer: ObservableObject {
    static let shared = NearbyPointer()
    @Published private(set) var peers = [PointerPeer]()
    @Published private(set) var listener: NWListener?
    @Published private(set) var listening = false
    @Published var notice = ""
    @Published var addresses = [String]()
    private var active: PointerPeer?
    private var tap: CFMachPort?
    private var source: CFRunLoopSource?
    private var screens = [CGRect]()
    private var origin = CGRect.zero
    private var cursor = CGPoint.zero
    private var held = Set<Int>()
    private var cooldown = 0.0
    var connected: Int { peers.filter { $0.edge != nil }.count }
    var available: [PointerEdge] { PointerEdge.allCases.filter { edge in !peers.contains { $0.edge == edge } } }

    private init() {
        let workspace = NSWorkspace.shared.notificationCenter
        for event in [NSWorkspace.willSleepNotification,NSWorkspace.screensDidSleepNotification,NSWorkspace.sessionDidResignActiveNotification] {
            workspace.addObserver(forName:event,object:nil,queue:.main) { [weak self] _ in self?.stop() }
        }
        NotificationCenter.default.addObserver(forName:NSApplication.didChangeScreenParametersNotification,object:nil,queue:.main) { [weak self] _ in
            self?.releasePointer()
            self?.refreshScreens()
        }
        NotificationCenter.default.addObserver(forName:NSApplication.willTerminateNotification,object:nil,queue:.main) { [weak self] _ in self?.stop() }
        DistributedNotificationCenter.default().addObserver(forName:.init("com.apple.screenIsLocked"),object:nil,queue:.main) { [weak self] _ in self?.stop() }
    }
    func invite() {
        guard listener == nil, peers.count < 4 else { return }
        notice = ""
        addresses = TrackpadHost.addresses()
        guard !addresses.isEmpty else { notice = localized("请先连接局域网。","Connect to a local network first."); return }
        do {
            let server = try NWListener(using:TrackpadChannel.parameters,on:pointerPort)
            listener = server
            server.stateUpdateHandler = { [weak self,weak server] state in
                guard let self, let server, self.listener === server else { return }
                switch state {
                case .ready:
                    self.listening = true
                    self.notice = ""
                case .waiting:
                    self.listening = false
                    self.notice = localized("网络暂不可用，正在等待恢复。","Waiting for the local network.")
                case .failed:
                    self.notice = localized("无法等待连接，请检查局域网权限和端口。","Check local network permission and port availability.")
                    self.endInvitation()
                default: break
                }
            }
            server.newConnectionHandler = { [weak self,weak server] socket in
                guard let self, let server, self.listener === server, self.peers.count < 4,
                      case .hostPort(.ipv4(let address),_) = socket.endpoint else { socket.cancel(); return }
                let ip = address.rawValue.map(String.init).joined(separator:".")
                guard TrackpadInvite.local(ip) else { socket.cancel(); return }
                self.add(socket,ip:ip)
            }
            server.start(queue:.main)
        } catch { notice = error.localizedDescription; endInvitation() }
    }
    func endInvitation() {
        listener?.cancel()
        listener = nil
        listening = false
        for p in peers where p.edge == nil { p.channel.close() }
    }
    func stop() {
        endInvitation()
        for p in peers { p.channel.close() }
    }
    private func add(_ socket: NWConnection, ip: String) {
        let p = PointerPeer(socket,ip:ip)
        peers.append(p)
        p.channel.ended = { [weak self,weak p] in
            guard let self, let p else { return }
            if self.active === p { self.releasePointer() }
            self.peers.removeAll { $0 === p }
            if self.connected == 0 { self.removeTap() }
        }
        p.channel.received = { [weak self,weak p] msg in
            guard let self, let p else { return }
            if p.platform.isEmpty {
                let fields = msg.split(separator:" ")
                guard fields.count == 4, fields[0] == "pointer", ["win","mac"].contains(fields[1]),
                      let w = Int(fields[2]), let h = Int(fields[3]),
                      (320...32768).contains(w), (200...32768).contains(h)
                else { p.channel.close(); return }
                p.bounds = CGRect(x:0,y:0,width:w,height:h)
                p.platform = fields[1] == "mac" ? "Mac" : "Windows"
            } else if msg == "allow", !p.allowed { p.allowed = true }
            else { p.channel.close(); return }
            self.objectWillChange.send()
        }
        // Expire each unapproved request, never the whole open panel.
        DispatchQueue.main.asyncAfter(deadline:.now()+120) { [weak p] in
            if let p, p.edge == nil { p.channel.close() }
        }
        p.channel.start()
    }
    func approve(_ p: PointerPeer, on edge: PointerEdge) {
        guard p.allowed, p.edge == nil, available.contains(edge), peers.contains(where: { $0 === p }) else { return }
        guard installTap() else {
            notice = localized("请在系统设置的辅助功能里允许 CubeRoot Dev 控制鼠标。","Allow CubeRoot Dev in Accessibility settings.")
            return
        }
        notice = ""
        p.edge = edge
        objectWillChange.send()
        p.channel.send("ready")
        if connected == 4 { endInvitation() }
    }
    private func refreshScreens() {
        screens = NSScreen.screens.compactMap { screen in
            guard let n = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? UInt32 else { return nil }
            return CGDisplayBounds(n)
        }
    }
    private func installTap() -> Bool {
        if tap != nil { return true }
        refreshScreens()
        let events: [CGEventType] = [.mouseMoved,.leftMouseDragged,.rightMouseDragged,.otherMouseDragged,
            .leftMouseDown,.leftMouseUp,.rightMouseDown,.rightMouseUp,.otherMouseDown,.otherMouseUp,.scrollWheel,.keyDown]
        let mask = events.reduce(CGEventMask(0)) { $0 | (1 << $1.rawValue) }
        guard AXIsProcessTrusted(), let port = CGEvent.tapCreate(tap:.cghidEventTap,place:.headInsertEventTap,
            options:.defaultTap,eventsOfInterest:mask,callback:{ _,type,event,info in
                let host = Unmanaged<NearbyPointer>.fromOpaque(info!).takeUnretainedValue()
                return host.handle(type,event) ? nil : Unmanaged.passUnretained(event)
            },userInfo:Unmanaged.passUnretained(self).toOpaque()),
            let source = CFMachPortCreateRunLoopSource(nil,port,0) else { return false }
        self.tap = port
        self.source = source
        CFRunLoopAddSource(CFRunLoopGetMain(),source,.commonModes)
        CGEvent.tapEnable(tap:port,enable:true)
        return true
    }
    private func removeTap() {
        if let tap { CFMachPortInvalidate(tap); self.tap = nil }
        if let source { CFRunLoopRemoveSource(CFRunLoopGetMain(),source,.commonModes); self.source = nil }
    }
    private func releasePointer() {
        guard let p = active, let edge = p.edge else { return }
        active = nil
        held.removeAll()
        cooldown = ProcessInfo.processInfo.systemUptime + 0.25
        let point = edge.location(in:origin,fraction:edge.fraction(cursor,in:p.bounds),inset:14)
        CGWarpMouseCursorPosition(point)
        CGDisplayShowCursor(CGMainDisplayID())
        p.channel.send("leave")
    }
    private func handle(_ type: CGEventType,_ event: CGEvent) -> Bool {
        if type == .tapDisabledByTimeout || type == .tapDisabledByUserInput { stop(); return false }
        if type == .keyDown {
            if event.flags.contains(.maskControl), event.getIntegerValueField(.keyboardEventKeycode) == 53 {
                stop()
                return true
            }
            return false
        }
        let delta = CGPoint(x:Int(event.getIntegerValueField(.mouseEventDeltaX)),y:Int(event.getIntegerValueField(.mouseEventDeltaY)))
        guard let p = active, let edge = p.edge else {
            guard type == .mouseMoved, ProcessInfo.processInfo.systemUptime > cooldown,
                  let screen = screens.first(where: { $0.contains(event.location) }) else { return false }
            for peer in peers {
                guard let side = peer.edge, side.outward(delta) > 0 else { continue }
                let fraction = side.fraction(event.location,in:screen)
                let boundary = side.location(in:screen,fraction:fraction,inset:0)
                let outside = side.location(in:screen,fraction:fraction,inset:-2)
                guard abs(side.outward(event.location)-side.outward(boundary)) <= 1,
                      !screens.contains(where:{ $0.contains(outside) }) else { continue }
                origin = screen
                cursor = side.opposite.location(in:peer.bounds,fraction:fraction,inset:1)
                active = peer
                CGDisplayHideCursor(CGMainDisplayID())
                peer.channel.send("m \(Int(cursor.x)) \(Int(cursor.y))")
                return true
            }
            return false
        }
        switch type {
        case .mouseMoved,.leftMouseDragged,.rightMouseDragged,.otherMouseDragged:
            let next = CGPoint(x:cursor.x+delta.x,y:cursor.y+delta.y)
            if held.isEmpty, edge.outward(delta) < 0,
               edge.outward(next) < edge.outward(edge.opposite.location(in:p.bounds,fraction:0,inset:0)) {
                cursor = next
                releasePointer()
            } else {
                cursor.x = min(p.bounds.width-1,max(0,next.x))
                cursor.y = min(p.bounds.height-1,max(0,next.y))
                p.channel.send("m \(Int(cursor.x)) \(Int(cursor.y))")
            }
        case .scrollWheel:
            func lines(_ field: CGEventField) -> Int64 { min(20,max(-20,event.getIntegerValueField(field))) }
            p.channel.send("w \(lines(.scrollWheelEventDeltaAxis2)) \(lines(.scrollWheelEventDeltaAxis1))")
        default:
            let button = Int(event.getIntegerValueField(.mouseEventButtonNumber))
            guard (0...2).contains(button) else { return true }
            let down = type == .leftMouseDown || type == .rightMouseDown || type == .otherMouseDown
            if down { held.insert(button) } else { held.remove(button) }
            p.channel.send("b \(button) \(down ? 1 : 0)")
        }
        return true
    }
}

// Receiving on a second Mac is foreground opt-in. Dismissing the panel
// always closes its connection, including during confirmation.
private final class PointerReceiver: ObservableObject {
    @Published var ip = ""
    @Published var channel: TrackpadChannel?
    @Published var code = ""
    @Published var allowed = false
    @Published var ready = false
    @Published var message = ""
    private var bounds = CGRect.zero
    private var point: CGPoint?
    private var down = Set<Int>()
    private let press: [CGEventType] = [.leftMouseDown,.rightMouseDown,.otherMouseDown]
    private let lift: [CGEventType] = [.leftMouseUp,.rightMouseUp,.otherMouseUp]
    private let drag: [CGEventType] = [.leftMouseDragged,.rightMouseDragged,.otherMouseDragged]
    func start() {
        guard channel == nil, TrackpadInvite.local(ip), !TrackpadHost.addresses().contains(ip) else {
            message = localized("请填写另一台 Mac 的局域网地址。","Enter the other Mac’s local IP address.")
            return
        }
        guard AXIsProcessTrusted() else {
            message = localized("请在辅助功能里允许 CubeRoot Dev 控制鼠标。","Allow CubeRoot Dev in Accessibility settings.")
            return
        }
        message = ""
        bounds = CGDisplayBounds(CGMainDisplayID())
        let socket = NWConnection(host:NWEndpoint.Host(ip),port:pointerPort,using:TrackpadChannel.parameters)
        let link = TrackpadChannel(socket,secret:nil,server:false,nearbyPointer:true)
        channel = link
        link.connected = { [weak self,weak link] in
            guard let self,let link,let code = link.pairingCode else { return }
            self.code = code
            link.send("pointer mac \(Int(self.bounds.width)) \(Int(self.bounds.height))")
        }
        link.ended = { [weak self] in
            guard let self else { return }
            self.leave()
            self.channel = nil
            self.ready = false
            self.allowed = false
            self.code = ""
            self.message = localized("连接已结束。","Connection ended.")
        }
        link.received = { [weak self, weak link] msg in
            if self?.handle(msg) != true { link?.close() }
        }
        link.start()
        DispatchQueue.main.asyncAfter(deadline:.now()+120) { [weak self,weak link] in
            if self?.ready != true { link?.close() }
        }
    }
    func approve() {
        guard !code.isEmpty, !allowed else { return }
        allowed = true
        channel?.send("allow")
    }
    private func post(_ event: CGEventType, _ index: Int) {
        guard let point, let button = CGMouseButton(rawValue:UInt32(index)) else { return }
        CGEvent(mouseEventSource:nil,mouseType:event,mouseCursorPosition:point,mouseButton:button)?.post(tap:.cghidEventTap)
    }
    private func leave() {
        for index in down { post(lift[index],index) }
        down.removeAll()
        point = nil
    }
    private func handle(_ msg: String) -> Bool {
        guard allowed, bounds == CGDisplayBounds(CGMainDisplayID()) else { return false }
        if !ready { ready = msg == "ready"; return ready }
        if msg == "leave" { leave(); return true }
        let parts = msg.split(separator:" ")
        guard parts.count == 3, let x = Int32(parts[1]), let y = Int32(parts[2]) else { return false }
        switch parts[0] {
        case "m":
            let next = CGPoint(x:Int(x),y:Int(y))
            guard bounds.contains(next) else { return false }
            point = next
            if let index = down.first { post(drag[index],index) }
            else { post(.mouseMoved,0) }
        case "b":
            guard point != nil,(0...2).contains(x),(0...1).contains(y) else { return false }
            let i = Int(x)
            if y == 1 { down.insert(i); post(press[i],i) }
            else if down.remove(i) != nil { post(lift[i],i) }
        case "w":
            guard point != nil,(-20...20).contains(x),(-20...20).contains(y) else { return false }
            CGEvent(scrollWheelEvent2Source:nil,units:.line,wheelCount:2,wheel1:y,wheel2:x,wheel3:0)?.post(tap:.cghidEventTap)
        default: return false
        }
        return true
    }
}

struct NearbyPointerButton: View {
    @ObservedObject private var host = NearbyPointer.shared
    @State private var showing = false
    var body: some View {
        Button { showing = true } label: {
            Label(localized("跨屏控制","Mouse sharing") + (host.connected > 0 ? " (\(host.connected))" : ""),
                  systemImage:"cursorarrow.motionlines")
        }
        .sheet(isPresented:$showing) { NearbyPointerPanel(host:host, showing:$showing) }
    }
}

private struct NearbyPointerPanel: View {
    @ObservedObject var host: NearbyPointer
    @Binding var showing: Bool
    @StateObject private var receiver = PointerReceiver()
    @State private var receiving = false
    var body: some View {
        VStack(alignment:.leading,spacing:16) {
            Text(localized("跨屏控制","Mouse sharing")).font(.title2.bold())
            Picker("",selection:$receiving) {
                Text(localized("控制其他电脑","Control other computers")).tag(false)
                Text(localized("允许控制这台 Mac","Receive on this Mac")).tag(true)
            }.labelsHidden().pickerStyle(.segmented)
                .disabled(host.connected > 0 || receiver.channel != nil)
                .onChange(of:receiving) { _, receiving in
                    if receiving { host.endInvitation() } else { host.invite() }
                }
            if receiving { receivePanel } else { hostPanel }
            Divider()
            HStack {
                if host.connected > 0 {
                    Button(localized("全部断开","Disconnect all")) { host.stop() }
                }
                Spacer()
                Button(receiver.channel != nil ? localized("停止并关闭","Stop and close") : localized("完成","Done")) {
                    showing = false
                }.keyboardShortcut(.cancelAction)
            }
        }.padding(24).frame(width:550)
        .onAppear { if !receiving && host.connected == 0 { host.invite() } }
        .onDisappear { host.endInvitation(); receiver.channel?.close() }
        .onReceive(NSWorkspace.shared.notificationCenter.publisher(for:NSWorkspace.screensDidSleepNotification)) { _ in receiver.channel?.close() }
        .onReceive(DistributedNotificationCenter.default().publisher(for:.init("com.apple.screenIsLocked"))) { _ in receiver.channel?.close() }
    }
    @ViewBuilder var hostPanel: some View {
        if host.listener != nil {
            if host.listening {
                Label(localized("正在等待连接","Waiting for connections"),systemImage:"wifi")
            } else {
                ProgressView(localized("正在准备连接","Starting listener")).controlSize(.small)
            }
            HStack {
                Text(host.addresses.joined(separator:"  ")).font(.body.monospaced()).textSelection(.enabled)
                Spacer()
                Button(localized("停止等待","Stop waiting")) { host.endInvitation() }
            }
            Text(localized("保持此面板打开。在对方电脑上输入上面的地址，点「连接」，再核对配对码。","Keep this panel open. Enter the address on the other computer, click Connect and compare both codes.")).foregroundStyle(.secondary).fixedSize(horizontal:false,vertical:true)
        } else if host.connected < 4 {
            HStack {
                Text(localized("每个方向可连接一台 Windows 电脑或 Mac。","Connect one Windows PC or Mac per edge."))
                Spacer()
                Button(localized("添加电脑","Add computer")) { host.invite() }
            }
        }
        ForEach(host.peers) { p in
            HStack(spacing:12) {
                Image(systemName:p.platform == "Mac" ? "laptopcomputer" : "desktopcomputer")
                VStack(alignment:.leading) {
                    Text("\(p.platform)  \(p.ip)")
                    if let side = p.edge { Text(side.label).foregroundStyle(.secondary) }
                    else if !p.platform.isEmpty, let code = p.channel.pairingCode {
                        Text(code).font(.title3.monospacedDigit().bold())
                    }
                }
                Spacer()
                if p.edge == nil {
                    if p.allowed {
                        Menu(localized("确认并选择方向","Approve and place")) {
                            ForEach(host.available,id:\.rawValue) { side in
                                Button(side.label) { host.approve(p,on:side) }
                            }
                        }.fixedSize()
                    } else { Text(localized("等待对方同意","Awaiting approval")).foregroundStyle(.secondary) }
                }
                Button(p.edge == nil ? localized("拒绝","Reject") : localized("断开","Disconnect")) { p.channel.close() }
            }.padding(12).background(.quaternary,in:RoundedRectangle(cornerRadius:10))
        }
        if !host.notice.isEmpty { Text(host.notice).foregroundStyle(.secondary) }
        Text(localized("从选定的屏幕边缘移出，沿原边移回。键盘留在本机。按 Control + Esc 可全部断开。","Cross the chosen edge to enter and use the same edge to return. Keyboard stays local. Control + Esc disconnects all."))
            .foregroundStyle(.secondary).fixedSize(horizontal:false,vertical:true)
    }
    @ViewBuilder var receivePanel: some View {
        HStack {
            TextField(localized("控制方 Mac 的 IP 地址","Controller Mac IP address"),text:$receiver.ip)
                .disabled(receiver.channel != nil)
            if receiver.channel == nil { Button(localized("连接","Connect")) { receiver.start() } }
            else { Button(localized("停止","Stop")) { receiver.channel?.close() } }
        }
        if receiver.ready { Text(localized("对方可以操作这台 Mac 的鼠标。关闭面板即可停止。","Your mouse is shared until you close this panel.")) }
        else if !receiver.code.isEmpty {
            HStack {
                Text(receiver.code).font(.title.monospacedDigit())
                Spacer()
                if receiver.allowed { Text(localized("等待对方确认","Awaiting confirmation")) }
                else { Button(localized("配对码一致，允许本次控制","Codes match, allow this session")) { receiver.approve() } }
            }
        } else if receiver.channel != nil { ProgressView().controlSize(.small) }
        else { Text(receiver.message.isEmpty ? localized("仅共享鼠标，不传输画面或键盘输入。","Mouse only. No screen or keyboard sharing.") : receiver.message) }
    }
}
