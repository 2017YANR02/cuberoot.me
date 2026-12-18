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
    // A cable ends at a particular device on a host. Two machines can have
    // identically named speakers, and one host can play to multiple devices.
    func endpoint(_ host: DesktopComputer, speaker: String = "-") -> OutputPort {
        let uid = speaker == "-" ? graph[host]?.standard ?? "-" : speaker
        return OutputPort(host.outputColumn, speaker:audio ? uid : nil)
    }
    var destinations: [DesktopComputer:OutputPort] {
        slots.compactMapValues { slot in
            guard let host = graph.target(slot) else { return nil }
            let port = endpoint(host,speaker:graph[slot]?.choice.speaker ?? "-")
            guard !audio || speaker(port) != nil else { return nil }
            return port
        }
    }
    var roaming: [DesktopComputer:[OutputPort]] {
        slots.compactMapValues { slot in
            guard slot.canShare else { return nil }
            let screens=graph.destinations(slot)
            return DesktopComputer.allCases.filter(screens.contains).map {endpoint($0)}
        }
    }
    func speaker(_ port: OutputPort) -> RouteSpeaker? {
        graph[port.screen.workstation]?.speakers.first { $0.id == port.speaker }
    }
    func label(_ port: OutputPort) -> String {
        let host = port.screen.workstation
        guard audio else { return host.routeName }
        guard let device = speaker(port) else { return host.routeName }
        if host == .windows && device.id == "-" { return localized("Windows 默认输出","Windows default output") }
        if device.name.localizedCaseInsensitiveContains("Studio Display") {
            return device.name.replacingOccurrences(of:"扬声器",with:"")
                .replacingOccurrences(of:" Speakers",with:"").trimmingCharacters(in:.whitespaces)
        }
        return device.name.replacingOccurrences(of:"Mac mini扬声器",with:"Mac Mini 扬声器")
            .replacingOccurrences(of:"MacBook Pro扬声器",with:"MacBook Pro 扬声器")
    }
    func outputHelp(_ port: OutputPort) -> String {
        let host = port.screen.workstation.routeName
        guard audio else { return host }
        let device = speaker(port)?.name ?? label(port)
        return localized("\(host) 上的 \(device)", "\(device) on \(host)")
    }
    func caption(_ column: DesktopComputer) -> String {
        guard let slot = slots[column], let origin = graph.source(slot), let port = destinations[column]
        else { return localized("未连接","Offline") }
        if !audio {
            let hosts=graph.destinations(slot)
            return origin.routeName + " → " + DesktopComputer.allCases.filter(hosts.contains).map(\.routeName).joined(separator:", ")
        }
        return label(port)
    }
    func available(_ port: OutputPort) -> Bool {
        guard let info = graph[port.screen.workstation] else { return false }
        return info.unlocked && (!audio || speaker(port) != nil)
    }
    var ports: [OutputPort] {
        // Computer columns follow the host order, independently of the physical panels.
        guard audio else { return DesktopComputer.allCases.map { endpoint($0) } }
        // Keep endpoint positions stable as defaults change. Core Audio also
        // publishes temporary tap aggregates which aren't playback choices.
        let active = Set(destinations.values)
        return DesktopComputer.allCases.flatMap { host -> [OutputPort] in
            let standard = endpoint(host)
            let outputs = (graph[host]?.speakers ?? []).compactMap { device -> OutputPort? in
                let port = endpoint(host,speaker:device.id)
                if device.name.hasPrefix("CADefaultDeviceAggregate-"), port != standard,
                   !active.contains(port) { return nil }
                return port
            }
            return outputs.contains(standard) ? outputs : [standard] + outputs
        }
    }
    func online(_ column: DesktopComputer) -> Bool {
        guard let slot = slots[column], let source = graph.source(slot) else { return false }
        return graph[source]?.unlocked == true
    }
    func waiting(_ route: DisplayRoute) -> Bool {
        guard let slot = slots[route.source], let session = graph[slot] else { return false }
        return session.choice.destinations.contains(route.screen.workstation) && graph.waiting(slot,on:route.screen.workstation)
    }
    func choice(_ route: DisplayRoute) -> RouteSelection? {
        guard let slot = slots[route.source], let origin = graph.source(slot) else { return nil }
        let target = route.screen.workstation
        if !audio { return graph.adding(slot,to:target) }
        guard let uid = route.output.speaker, speaker(route.output) != nil else { return nil }
        if let current = graph[slot]?.choice, destinations[route.source] == route.output { return current }
        return RouteSelection(slot:slot,source:origin,target:target,speaker:uid)
    }
}

struct DevicePatchPhoto: View {
    let slot: RoutingSlot
    private static let alienware = ComputerPhoto.photo("alienware-input.webp",fallback:"keyboard")
    private static let book = ComputerPhoto.photo("macbook-input.webp",fallback:"keyboard")
    // Show only the relevant part of the laptop deck. Both photos are 384 × 256.
    private var builtInInput: some View {
        let win = slot.computer == .windows
        let area: CGRect
        if slot.keyboard {
            area = win ? CGRect(x:10,y:57,width:364,height:112) : CGRect(x:42,y:21,width:300,height:126)
        } else {
            area = win ? CGRect(x:86,y:171,width:116,height:75) : CGRect(x:105,y:145,width:174,height:103)
        }
        let scale = min(136/area.width, 51/area.height)
        return (win ? Self.alienware : Self.book).resizable().interpolation(.high)
            .frame(width:384*scale,height:256*scale)
            .offset(x:-area.minX*scale,y:-area.minY*scale)
            .frame(width:area.width*scale,height:area.height*scale,alignment:.topLeading)
            .clipShape(RoundedRectangle(cornerRadius:5,style:.continuous))
            .overlay(RoundedRectangle(cornerRadius:5,style:.continuous).strokeBorder(.secondary.opacity(0.5)))
    }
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
            case .winKeys,.bookKeys,.winPad,.bookPad: builtInInput
            default: ComputerPhoto(computer:slot.computer).frame(width:100,height:62)
            }
        }
        .overlay {
            if [.winPad,.bookPad,.magicPad].contains(slot) {
                Image(systemName:"hand.tap").font(.system(size:22,weight:.medium))
                    .foregroundStyle(slot == .winPad ? Color.black : Color.white)
            }
        }
        .accessibilityHidden(true).allowsHitTesting(false)
    }
}

private extension RoutingSlot {
    var symbol: String {
        if keyboard { return "keyboard" }
        switch self {
        case .magicMouse, .mxMouse: return "computermouse"
        case .phone: return "iphone"
        default: return "hand.tap"
        }
    }
}

private enum InputGroup: CaseIterable {
    case keyboards, trackpads, pointers
    var title: String {
        switch self {
        case .keyboards: return localized("键盘","Keyboards")
        case .trackpads: return localized("触控板","Trackpads")
        case .pointers: return localized("鼠标与移动端","Mice & Mobile")
        }
    }
    var slots: [DesktopComputer:RoutingSlot] {
        switch self {
        case .keyboards: return [.windows:.winKeys, .book:.bookKeys, .mini:.magicKeys]
        case .trackpads: return [.windows:.winPad, .book:.bookPad, .mini:.magicPad]
        case .pointers: return [.windows:.mxMouse, .book:.phone, .mini:.magicMouse]
        }
    }
}

struct DevicePatchView: View {
    @ObservedObject var router: WorkspaceRouter
    let audio: Bool
    var shareWindows: ((Bool)->Void)?
    @State private var group: InputGroup?
    @State private var expanded=false
    @State private var pairing = false
    @State private var previous: [RouteSelection]?
    private let columns = DesktopComputer.allCases
    private var matrix: DevicePatch {
        let slots = audio ? Dictionary(uniqueKeysWithValues: columns.map { ($0, RoutingSlot.sound($0)) })
                          : (group ?? .keyboards).slots
        return DevicePatch(graph:router.graph,slots:slots,audio:audio)
    }
    private func apply(_ selection: RouteSelection) {
        let slot = selection.slot
        let old = router.graph[slot]?.choice ?? RouteSelection(slot:slot,source:selection.source,target:selection.source,
            speaker:audio ? router.graph[selection.source]?.standard ?? "-" : "-")
        guard old != selection else { return }
        if audio { previous=[old]; router.route(selection) }
        else { apply(router.graph.linked(selection)) }
    }
    private func apply(_ choices:[RouteSelection]) {
        let graph=router.graph
        if let code=graph.groupProblem(choices) {router.message=RouteWire.error(code);return}
        previous=choices.compactMap {graph.snapshot($0.slot)}
        if choices.contains(where:{$0.screens?.contains(.windows)==true}) {shareWindows?(true)}
        router.routeGroup(choices)
    }
    private func reason(_ route: DisplayRoute) -> String? {
        if !audio, let slot = matrix.slots[route.source], !slot.canShare {
            return router.graph.inputProblem(slot,to:route.screen.workstation).map(RouteWire.error)
        }
        guard let choice = matrix.choice(route) else { return RouteWire.error("offline") }
        return router.graph.problem(choice).map(RouteWire.error)
    }
    private func disconnect(_ route: DisplayRoute) -> DesktopDeviceMap.Disconnect? {
        guard let slot = matrix.slots[route.source], !slot.pinned(to:route.screen.workstation),
              let current = router.graph[slot]?.choice else { return nil }
        if current.screens != nil {
            let host=route.screen.workstation
            guard let next=router.graph.removing(slot,from:host) else {return nil}
            let label=localized("断开\(slot.name)与\(host.routeName)","Disconnect \(slot.name) from \(host.routeName)")
            return .init(fallback:route,label:label) {
                apply(next)
                return nil
            }
        }
        let host = router.graph.fallback(slot) ?? current.source
        let fallback = DisplayRoute(source:route.source, output:matrix.endpoint(host))
        let label = localized("让\(slot.name)返回\(host.routeName)", "Return \(slot.name) to \(host.routeName)")
        return .init(fallback:fallback,label:label) {
            previous = router.graph.linked(current)
            router.reset(slot)
            return nil
        }
    }
    private var undo: (() -> Void)? {
        previous.map { old in { previous = nil; router.routeGroup(old) } }
    }

    @ViewBuilder private func cables(_ patch: DevicePatch) -> some View {
        let outputs = patch.ports
        let map = DesktopDeviceMap(disconnect:disconnect,sources:[:],detail:{ $0.workstation.routeName },
                                   blocked:reason,connect:{ link in
            if let choice = patch.choice(link) { apply(choice) }
        },undo:undo,summary:router.message,devices:patch,outputs:outputs)
            .id(group)
        if audio {
            // Keep every endpoint on the same board, even in a narrow window.
            let minimum = CGFloat(outputs.count) * 74 - 6
            ViewThatFits(in: .horizontal) {
                map.frame(minWidth:minimum)
                ScrollView(.horizontal) { map.frame(width:minimum).padding(.bottom,6) }
            }
        } else {
            map
        }
    }

    private var graph: RoutingGraph { router.graph }
    private var split: Bool {
        graph.followPointer != nil || RoutingSlot.wireless.contains {
            graph.destinations($0) != graph.destinations(.magicKeys)
        }
    }
    private func cell(_ slots:[RoutingSlot], _ title:String, _ host:DesktopComputer) -> some View {
        let slot=slots[0]
        let selected=slots.allSatisfy {graph.destinations($0).contains(host)}
        let pending=selected && slots.contains {graph.waiting($0,on:host)}
        let fixed=slot.pinned(to:host)
        let choices=graph.edit(slots,host:host) ?? []
        let changed=choices.contains {graph.snapshot($0.slot) != $0}
        let issue=choices.isEmpty ? nil : graph.groupProblem(choices).map(RouteWire.error)
        let label=title + " → " + host.routeName
        let status=fixed ? localized("固定连接","Built in") : pending ? localized("等待连接","Connecting") :
            selected ? localized("已连接","Connected") : localized("未连接","Not connected")
        let locked=fixed && (slot.builtIn || graph[slot] == nil)
        return Button {
            apply(choices)
        } label: {
            Group {
                if pending { ProgressView().controlSize(.small) }
                else {
                    Image(systemName:fixed ? "lock.fill" : selected ? "checkmark.circle.fill" : "circle")
                        .font(.system(size:18))
                        .foregroundStyle(selected || fixed ? host.routeColor : Color.secondary.opacity(0.6))
                }
            }
            .frame(maxWidth:.infinity,minHeight:40).contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .disabled(locked || !changed || issue != nil)
        .opacity(!selected && !fixed && (issue != nil || choices.isEmpty) ? 0.36 : 1)
        .help(issue ?? (label + "  " + status))
        .accessibilityLabel(label).accessibilityValue(status)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func row(_ slots:[RoutingSlot],_ title:String,_ detail:String,_ icon:String) -> some View {
        let bundle=slots == RoutingSlot.wireless
        let offline=slots.contains {graph.source($0) == nil}
        return HStack(spacing:0) {
            HStack(spacing:10) {
                Image(systemName:icon).font(.title2).frame(width:24).foregroundStyle(.secondary)
                VStack(alignment:.leading,spacing:3) {
                    Text(title).font(.headline)
                    Text(offline ? localized("未连接","Offline") : detail).font(.callout).foregroundStyle(.secondary)
                }.lineLimit(1).minimumScaleFactor(0.8)
                Spacer(minLength:1)
                if bundle && !split {
                    Button { expanded.toggle() } label: {
                        Image(systemName:expanded ? "chevron.up" : "chevron.down").frame(width:22,height:26)
                    }.buttonStyle(.plain)
                    .accessibilityLabel(expanded ? localized("收起套装","Collapse set") : localized("分开设置","Configure separately"))
                    .help(localized("分别设置妙控键盘、鼠标和触控板","Set up each Magic device separately"))
                }
            }.frame(width:215,alignment:.leading)
            ForEach(columns,id:\.self) { host in cell(slots,title,host) }
        }.frame(minHeight:48)
    }

    private var overview: some View {
        VStack(spacing:6) {
            HStack(spacing:0) {
                Text(localized("控制设备","Input devices")).font(.headline)
                    .frame(width:215,alignment:.leading)
                ForEach(columns,id:\.self) { host in
                    VStack(spacing:4) {
                        ComputerPhoto(computer:host).frame(width:75,height:44).accessibilityHidden(true)
                        Text(host.routeName).font(.headline)
                        if graph[host]?.unlocked != true {
                            Text(graph[host] == nil ? localized("离线","Offline") : localized("已锁定","Locked"))
                                .font(.caption).foregroundStyle(.secondary)
                        }
                    }.frame(maxWidth:.infinity)
                }
            }.padding(.bottom,4)
            Divider()
            row([.winPad,.winKeys],localized("Alienware 内置","Alienware built-in"),
                localized("键盘和触控板","Keyboard and touchpad"),"laptopcomputer")
            Divider()
            row([.bookPad,.bookKeys],localized("MacBook Pro 内置","MacBook Pro built-in"),
                localized("键盘和触控板","Keyboard and trackpad"),"laptopcomputer")
            Divider()
            row(RoutingSlot.wireless,localized("妙控套装","Magic devices"),
                split ? localized("已分开，点选电脑可合并","Select a computer to regroup") :
                localized("键盘、鼠标和触控板","Keyboard, mouse and trackpad"),"keyboard")
            if expanded || split {
                ForEach([RoutingSlot.magicKeys,.magicPad,.magicMouse]) { slot in
                    row([slot],slot.name,slot == .magicKeys ?
                        graph.followPointer.map {localized("跟随 \($0.name) 点击","Follow \($0.name) clicks")} ??
                        localized("固定到一台电脑","One computer") :
                        localized("可跨屏","Can roam"),slot.symbol)
                }
            }
            Divider()
            row([.mxMouse],RoutingSlot.mxMouse.name,localized("独立鼠标，可跨屏","Independent mouse"),"computermouse")
            if graph.source(.phone) != nil {
                Divider()
                row([.phone],"iPhone / iPad",localized("移动触控板","Mobile trackpad"),"iphone")
            }
            Divider()
        }
    }

    private var options: some View {
        Menu {
            Menu(localized("妙控键盘跟随点击","Magic Keyboard follows clicks")) {
                Button(localized("关闭跟随，返回 Mac Mini","Stop following and return to Mac Mini")) { previous=nil;router.followClicks(nil) }
                    .disabled(graph.followPointer == nil)
                ForEach([RoutingSlot.mxMouse,.magicMouse,.magicPad]) { slot in
                    Button { previous=nil;expanded=true;router.followClicks(slot) } label: {
                        if graph.followPointer == slot {Label(slot.name,systemImage:"checkmark")}
                        else {Text(slot.name)}
                    }.disabled(!graph.canFollow(slot) || graph.followPointer == slot)
                }
            }
            Menu(localized("查看连线","View connections")) {
                ForEach(InputGroup.allCases,id:\.self) { item in Button(item.title) {group=item} }
            }
            Divider()
            Button(localized("连接 iPhone / iPad","Connect iPhone / iPad")) { pairing.toggle() }
            Button(localized("配对蓝牙设备","Pair Bluetooth device")) {
                if let url=URL(string:"x-apple.systempreferences:com.apple.BluetoothSettings") {NSWorkspace.shared.open(url)}
            }
        } label: {Label(localized("更多","More"),systemImage:"ellipsis.circle")}.fixedSize()
    }

    var body: some View {
        VStack(alignment:.leading,spacing:12) {
            if audio {
                cables(matrix)
                if !graph.sessions.isEmpty {
                    HStack { Spacer();Button(localized("全部恢复本机","Reset all routes")) { previous=nil;router.releaseAll() } }
                }
            } else {
                if let group {
                    HStack {
                        Button(localized("返回总览","Overview")) {self.group=nil}
                        Text(group.title).font(.headline)
                        Spacer()
                        options
                    }
                    cables(matrix)
                } else {
                    overview
                    HStack {
                        Text(localized("锁定的连接始终保留。鼠标可选多台，只控制指针所在的屏幕。","Locks keep local access. Shared mice control only the screen under the pointer."))
                            .font(.callout).foregroundStyle(.secondary).fixedSize(horizontal:false,vertical:true)
                        Spacer()
                        options
                    }
                    if !router.message.isEmpty {Text(router.message).foregroundStyle(.secondary)}
                }
                if pairing { TrackpadPairPanel(host:router.trackpad,visible:$pairing) {group=nil} }
                if graph[router.local]?.accessible == false {
                    Button(localized("允许本机控制键鼠","Allow keyboard and pointer control")) {router.requestAccessibility()}
                }
                HStack {
                    Text(localized("Control + Esc 返回本机","Control + Esc to return")).foregroundStyle(.secondary)
                    Spacer()
                    if router.local == .book && graph.usesMiniSurface {
                        Button(localized("显示 Mini 桌面","Show Mini desktop")) {router.showMiniSurface()}
                    }
                    if group == nil, let undo {
                        Button(action:undo) {Label(localized("撤销","Undo"),systemImage:"arrow.uturn.backward")}
                    }
                    Button(localized("键鼠恢复本机","Return inputs home")) {
                        previous=nil;router.releaseInputs();shareWindows?(false)
                    }
                }.font(.callout)
            }
        }.onAppear { router.message="";router.refresh(true) }
    }
}
