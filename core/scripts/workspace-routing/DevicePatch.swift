import SwiftUI

extension DesktopScreen {
    var workstation: DesktopComputer {
        switch self {
        case .windows: return .windows
        case .studio: return .mini
        case .builtIn: return .book
        }
    }
}
extension DesktopComputer {
    var outputColumn: DesktopScreen {
        switch self {
        case .windows: return .windows
        case .mini: return .studio
        case .book: return .builtIn
        }
    }
}

struct DevicePatch {
    let graph: RoutingGraph
    let slots: [DesktopComputer:RoutingSlot]
    let audio: Bool
    var destinations: [DesktopComputer:DesktopScreen] {
        slots.compactMapValues { graph.target($0)?.outputColumn }
    }
    func label(_ screen: DesktopScreen) -> String { screen.workstation.routeName }
    func caption(_ column: DesktopComputer) -> String {
        guard let slot = slots[column], let origin = graph.source(slot), let target = graph.target(slot)
        else { return localized("未连接","Offline") }
        if !slot.audio { return origin.routeName + " → " + target.routeName }
        return speaker(slot)?.name ?? target.routeName
    }
    func speaker(_ slot: RoutingSlot) -> RouteSpeaker? {
        guard let dest = graph.target(slot), let node = graph[dest] else { return nil }
        let id = graph[slot]?.choice.speaker ?? "-"
        return node.speakers.first { $0.id == (id == "-" ? node.standard : id) }
    }
    func available(_ screen: DesktopScreen) -> Bool {
        guard let info = graph[screen.workstation] else { return false }
        return info.unlocked && (!audio || !info.speakers.isEmpty)
    }
    func online(_ column: DesktopComputer) -> Bool {
        guard let slot = slots[column], let source = graph.source(slot) else { return false }
        return graph[source]?.unlocked == true
    }
    func waiting(_ route: DisplayRoute) -> Bool {
        guard let slot = slots[route.source], let session = graph[slot] else { return false }
        return session.choice.target == route.screen.workstation && !session.ready
    }
    @ViewBuilder func picture(_ screen: DesktopScreen) -> some View {
        ComputerPhoto(computer:screen.workstation).frame(width:100,height:62)
            .overlay(alignment:.bottomTrailing) {
                if audio {
                    Image(systemName:"speaker.wave.2.fill").font(.caption.bold())
                        .frame(width:24,height:24).background(.regularMaterial,in:Circle())
                }
            }
    }
    func choice(_ route: DisplayRoute) -> RouteSelection? {
        guard let slot = slots[route.source], let origin = graph.source(slot) else { return nil }
        let target = route.screen.workstation
        let existing = graph[slot]?.choice
        return RouteSelection(slot:slot,source:origin,target:target,
                              speaker:existing?.target == target ? existing?.speaker ?? "-" : "-")
    }
}

struct DevicePatchPhoto: View {
    let slot: RoutingSlot
    private static let keyboard = ComputerPhoto.photo("apple-magic-keyboard-touch-id-numeric-black.webp",fallback:"keyboard")
    private static let mouse = ComputerPhoto.photo("apple-magic-mouse-black.webp",fallback:"computermouse")
    private static let pad = ComputerPhoto.photo("apple-magic-trackpad-black.webp",fallback:"rectangle")
    private static let phone = ComputerPhoto.photo("iphone-duo-night-sky.png",fallback:"iphone")
    private func image(_ source: Image,_ width: CGFloat) -> some View {
        source.resizable().interpolation(.high).scaledToFit().frame(width:width,height:width)
            .frame(height:60).clipped()
    }
    var body: some View {
        Group {
            switch slot {
            case .magicKeys: image(Self.keyboard,142)
            case .magicMouse: image(Self.mouse,112)
            case .magicPad: image(Self.pad,124)
            case .phone: image(Self.phone,117)
            case .mxMouse: Image(systemName:"computermouse.fill").font(.system(size:32)).foregroundStyle(.secondary)
            case .winKeys,.bookKeys,.winPad,.bookPad:
                ComputerPhoto(computer:slot.computer,inputOnly:true).frame(width:100,height:62)
                    .overlay(alignment:.bottomTrailing) {
                        Image(systemName:slot.keyboard ? "keyboard" : "rectangle.inset.filled")
                            .font(.caption.bold()).frame(width:25,height:25).background(.regularMaterial,in:Circle())
                    }
            default: ComputerPhoto(computer:slot.computer).frame(width:100,height:62)
            }
        }.accessibilityHidden(true).allowsHitTesting(false)
    }
}

struct DevicePatchView: View {
    @ObservedObject var router: WorkspaceRouter
    let audio: Bool
    @State private var group = 0
    @State private var pairing = false
    @State private var previous: RouteSelection?
    private var matrix: DevicePatch {
        let items: [RoutingSlot]
        if audio { items = [.winAudio,.miniAudio,.bookAudio] }
        else if group == 0 { items = [.magicKeys,.magicMouse,.magicPad] }
        else if group == 1 { items = [.bookKeys,.mxMouse,.bookPad] }
        else { items = [.winKeys,.winPad,.phone] }
        let columns: [DesktopComputer] = [.windows,.mini,.book]
        return DevicePatch(graph:router.graph,slots:Dictionary(uniqueKeysWithValues:zip(columns,items)),audio:audio)
    }
    private func apply(_ selection: RouteSelection) {
        let slot = selection.slot
        let old = router.graph[slot]?.choice ?? RouteSelection(slot:slot,source:selection.source,target:selection.source,
            speaker:audio ? router.graph[selection.source]?.standard ?? "-" : "-")
        if old != selection { previous = old }
        router.route(selection)
    }
    private func reason(_ route: DisplayRoute) -> String? {
        guard let choice = matrix.choice(route) else { return RouteWire.error("offline") }
        return router.graph.problem(choice).map(RouteWire.error)
    }
    private func disconnect(_ route: DisplayRoute) -> DesktopDeviceMap.Disconnect? {
        guard let slot = matrix.slots[route.source], let current = router.graph[slot]?.choice else { return nil }
        let fallback = DisplayRoute(source:route.source, screen:current.source.outputColumn)
        let label = localized("让\(slot.name)返回\(current.source.routeName)", "Return \(slot.name) to \(current.source.routeName)")
        return .init(fallback:fallback,label:label) {
            previous = current
            router.reset(slot)
            return nil
        }
    }
    @ViewBuilder private func destinations(_ source: DesktopComputer) -> some View {
        let slot = RoutingSlot.sound(source)
        let target = router.graph.target(slot)
        let uid = matrix.speaker(slot)?.id
        Menu {
            ForEach([DesktopComputer.windows,.mini,.book],id:\.self) { host in
                if let node = router.graph[host] {
                    Section(host.routeName) {
                        ForEach(node.speakers) { speaker in
                            let choice = RouteSelection(slot:slot,source:source,target:host,speaker:speaker.id)
                            Button {
                                apply(choice)
                            } label: {
                                if host == target && uid == speaker.id { Label(speaker.name,systemImage:"checkmark") }
                                else { Text(speaker.name) }
                            }.disabled(router.graph.problem(choice) != nil || (source == .windows && host == .windows && speaker.id != "-"))
                        }
                    }
                }
            }
        } label: {
            Label(matrix.speaker(slot)?.name ?? localized("未连接","Offline"),systemImage:"speaker.wave.2")
                .lineLimit(1).truncationMode(.middle)
        }
        .help(source.routeName).disabled(router.graph.source(slot) == nil)
        .frame(maxWidth:.infinity)
    }
    var body: some View {
        let patch = matrix
        VStack(alignment:.leading,spacing:14) {
            if !audio {
                HStack {
                    Picker(localized("输入设备","Input devices"),selection:$group) {
                        Text(localized("妙控设备","Magic devices")).tag(0)
                        Text("MacBook Pro").tag(1)
                        Text(localized("其他设备","Other devices")).tag(2)
                    }.pickerStyle(.segmented).labelsHidden().fixedSize()
                    Spacer()
                    Button { pairing.toggle() } label: {
                        let connected = router.graph.source(.phone) == router.local
                        Label("iPhone / iPad",systemImage:connected ? "checkmark.circle.fill" : "iphone")
                            .foregroundStyle(connected || pairing ? Color.accentColor : Color.primary)
                    }.help(localized("将 iPhone 或 iPad 用作触控板和键盘","Use iPhone or iPad as a trackpad and keyboard"))
                    Button {
                        if let url = URL(string:"x-apple.systempreferences:com.apple.BluetoothSettings") { NSWorkspace.shared.open(url) }
                    } label: { Image(systemName:"plus") }
                    .help(localized("配对蓝牙设备","Pair a Bluetooth device"))
                }
                if pairing { TrackpadPairPanel(host:router.trackpad,visible:$pairing) { group = 2 } }
            }
            DesktopDeviceMap(disconnect:disconnect,sources:[:],detail:{ screen in
                patch.available(screen) ? patch.label(screen) : localized("未连接","Offline")
            },blocked:reason,connect:{ link in
                if let choice = patch.choice(link) { apply(choice) }
            },undo:previous.map { old in { previous = nil; router.route(old) } },summary:router.message,devices:patch)
                .id(group)
            if audio {
                HStack(spacing:12) {
                    ForEach([DesktopComputer.windows,.mini,.book],id:\.self) { host in destinations(host) }
                }
            } else if router.graph[router.local]?.accessible == false {
                Button(localized("允许本机控制键鼠","Allow keyboard and pointer control")) { router.requestAccessibility() }
            }
            if !router.graph.sessions.isEmpty {
                HStack {
                    if !audio { Text(localized("Control + Esc 返回本机","Control + Esc to return")).foregroundStyle(.secondary) }
                    Spacer()
                    Button(localized("全部恢复本机","Reset all routes")) { previous = nil; router.releaseAll() }
                }.font(.callout)
            }
        }
        .onChange(of:group) { _,_ in previous = nil; router.message = "" }
        .onAppear { router.refresh(true) }
    }
}
