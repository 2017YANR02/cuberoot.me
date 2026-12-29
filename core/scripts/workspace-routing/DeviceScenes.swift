import SwiftUI
import CoreGraphics

// A layout is local to the screen topology (including scale), not the ephemeral
// CG display IDs. Never replay coordinates against a different group of screens.
struct SceneLayout: Codable, Equatable {
    let origins: [String:CGPoint]

    static func screens() -> [String:CGDirectDisplayID] {
        var map = [String:CGDirectDisplayID]()
        for screen in NSScreen.screens {
            guard let id = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? UInt32,
                  CGDisplayIsInMirrorSet(id) == 0, CGDisplayIsAsleep(id) == 0 else { return [:] }
            let bounds = CGDisplayBounds(id)
            let key = "\(CGDisplayVendorNumber(id))-\(CGDisplayModelNumber(id))-\(CGDisplaySerialNumber(id))-\(Int(bounds.width))x\(Int(bounds.height))"
            guard map[key] == nil else { return [:] }
            map[key] = id
        }
        return map
    }
    static func capture() -> SceneLayout? {
        let group = screens()
        guard group.count > 1 else { return nil }
        return SceneLayout(origins:group.mapValues { CGDisplayBounds($0).origin })
    }
    func restore(scope: CGConfigureOption = .forSession) -> Bool {
        let ids = Self.screens()
        guard Set(ids.keys) == Set(origins.keys), !ids.isEmpty,
              origins.values.filter({ $0 == .zero }).count == 1,
              origins.values.allSatisfy({ abs($0.x)<100000 && abs($0.y)<100000 }) else { return false }
        // Done must persist even when a session preview already moved the displays.
        if scope != .permanently && origins == ids.mapValues({ CGDisplayBounds($0).origin }) { return true }
        var config: CGDisplayConfigRef?
        guard CGBeginDisplayConfiguration(&config) == .success else { return false }
        for (key,id) in ids {
            guard let point = origins[key],
                  CGConfigureDisplayOrigin(config,id,Int32(point.x),Int32(point.y)) == .success else {
                CGCancelDisplayConfiguration(config)
                return false
            }
        }
        return CGCompleteDisplayConfiguration(config,scope) == .success
    }
}

struct DeviceScene: Codable, Identifiable {
    var id = UUID()
    var name: String
    var windows: DesktopComputer
    var studio: DesktopComputer?
    var studioCable: DesktopComputer?
    var mode: String
    var layout: SceneLayout?
    var fullScreen = false
    var mirror = false
    var studioMirror: Bool?
    var bookMirror: Bool?
    var useViewerAudio: Bool?
    var windowsInput: Bool?
    var pointer: Bool?
    var miniPointer: Bool?
    var miniInput: Bool?
    var preferFast: Bool?
    var quality: String?
    var miniAuto: Bool?
    var allowWithBook: Bool?
    var routes: [RouteSelection]?
    var localRoutes: [RouteSelection]?
    var localSpeakers: [RouteSelection]?
    var keepDisplays: Bool?
    var miniPaused: Bool?

    mutating func saveRoutes(_ graph: RoutingGraph) {
        let transient:RoutingSlot? = graph.followPointer == nil ? nil : .magicKeys
        routes = graph.sessions.values.filter { $0.ready && $0.choice.slot != transient }.map(\.choice)
        localRoutes = RoutingSlot.allCases.compactMap { slot in
            guard let source = graph.source(slot), graph[slot] == nil || slot == transient else { return nil }
            return RouteSelection(slot:slot,source:source,target:source)
        }
        localSpeakers = DesktopComputer.allCases.compactMap { host in
            guard let node = graph[host], node.standard != "-" else { return nil }
            return RouteSelection(slot:.sound(host),source:host,target:host,speaker:node.standard)
        }
    }
    func restoreRoutes(_ router: WorkspaceRouter) {
        guard let routes else { return }
        // Only reset devices present in the snapshot and still attached to
        // that same source. Leave newly connected devices alone.
        if router.graph.followPointer != nil {router.followClicks(nil)}
        for slot in [RoutingSlot.bookPad,.winPad] {
            let pair=router.graph.scenePair(slot,records:(localRoutes ?? []) + routes)
            if pair.contains(where:{router.graph.snapshot($0.slot) != $0}) {router.routeGroup(pair)}
        }
        for local in localRoutes ?? [] where local.slot.pair == nil && router.graph.source(local.slot) == local.source &&
            router.graph[local.slot] != nil {
            router.route(local)
        }
        for speaker in localSpeakers ?? [] where router.graph[speaker.source]?.standard != speaker.speaker {
            router.route(speaker)
        }
        for choice in routes where choice.slot.pair == nil && router.graph[choice.slot]?.choice != choice { router.route(choice) }
    }
}

struct SceneBar: View {
    @ObservedObject var router: WorkspaceRouter
    var applying: Bool
    var presets: [DeviceScene]
    var capture: () -> DeviceScene?
    var apply: (DeviceScene) -> Void
    var cancel: () -> Void
    var independentWindows: Bool
    var arrangingBlocked: Bool
    @State private var arranging = false
    @AppStorage("workbench.scenes.v1") private var stored = Data()
    @State private var naming = false
    @State private var name = ""
    @State private var snapshot: DeviceScene?
    @State private var last: DeviceScene?
    @State private var showAuto = false

    private var saved: [DeviceScene] { (try? JSONDecoder().decode([DeviceScene].self,from:stored)) ?? [] }
    private func save(_ scenes: [DeviceScene]) { if let data = try? JSONEncoder().encode(scenes) { stored = data } }
    private func switchTo(_ scene: DeviceScene) {
        last = capture()
        apply(scene)
    }
    var body: some View {
        HStack(spacing:10) {
            Menu {
                ForEach(presets) { scene in Button(scene.name) { switchTo(scene) } }
                if !saved.isEmpty {
                    Divider()
                    ForEach(saved) { scene in Button(scene.name) { switchTo(scene) } }
                }
                Divider()
                Button {
                    snapshot = capture()
                    if snapshot != nil { name = ""; naming = true }
                    else { router.message = localized("请等设备连接稳定后再保存。","Wait for the connections to settle before saving.") }
                } label: { Label(localized("保存当前场景…","Save current scene…"),systemImage:"plus") }
                if let last {
                    Button(localized("还原上一场景","Restore previous scene")) { switchTo(last) }
                }
                if !saved.isEmpty {
                    Menu(localized("删除场景","Delete scene")) {
                        ForEach(saved) { scene in Button(scene.name,role:.destructive) { save(saved.filter { $0.id != scene.id }) } }
                    }
                }
            } label: {
                Label(localized("场景","Scenes"),systemImage:"rectangle.3.group")
            }.fixedSize().disabled(applying)
            Button { arranging = true } label: {
                Label(localized("排列显示器", "Arrange Displays"), systemImage: "rectangle.3.offgrid")
            }
            .disabled(applying || arrangingBlocked)
            .sheet(isPresented:$arranging) {
                DisplayArrangement(independentWindows:independentWindows, blocked:applying || arrangingBlocked)
            }
            NearbyPointerButton().disabled(applying)
            if applying {
                ProgressView().controlSize(.small)
                Button(action:cancel) { Image(systemName:"xmark.circle.fill") }.buttonStyle(.plain)
                    .help(localized("停止切换","Cancel switching"))
            }
            Spacer()
            Button { showAuto.toggle() } label: {
                Label(localized("自动切换","Auto switch"),systemImage:"arrow.triangle.2.circlepath")
            }.buttonStyle(.borderless)
                .popover(isPresented:$showAuto,arrowEdge:.bottom) { AutomaticRouting(router:router) }
        }
        .alert(localized("保存场景","Save scene"),isPresented:$naming) {
            TextField(localized("场景名称","Scene name"),text:$name)
            Button(localized("取消","Cancel"),role:.cancel) {}
            Button(localized("保存","Save")) {
                if var scene = snapshot {
                    scene.name = String(name.trimmingCharacters(in:.whitespacesAndNewlines).prefix(48))
                    save(saved + [scene])
                }
            }.disabled(name.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty ||
                       saved.contains { $0.name == String(name.trimmingCharacters(in:.whitespacesAndNewlines).prefix(48)) })
        }
    }
}

private struct AutomaticRouting: View {
    @ObservedObject var router: WorkspaceRouter
    var body: some View {
        VStack(alignment:.leading,spacing:14) {
            if let mini = router.graph[.mini] {
                Toggle(localized("拔走 MacBook 后切到 Mac Mini","Switch to Mac Mini when MacBook disconnects"),
                       isOn:Binding(get:{mini.automatic},set:{ value in
                           if value { router.policy("paused",false) }
                           router.policy("disabled",!value)
                       }))
                Text(localized("Studio Display 直连 Mini 时生效。重新接入后优先使用 MacBook 的屏幕设置。",
                               "With Studio Display wired to the Mini. Reconnecting gives priority to the MacBook’s display settings."))
                    .font(.callout).foregroundStyle(.secondary).fixedSize(horizontal:false,vertical:true)
                Divider()
                Toggle(localized("两台 Mac 连接时也允许 Mini 投屏","Allow Mini casting with both Macs connected"),
                       isOn:Binding(get:{mini.allowWithBook},set:{router.policy("allow-with-book",$0)}))
                Toggle(localized("Windows 作为扩展屏","Extend onto Windows"),
                       isOn:Binding(get:{!mini.mirror},set:{router.policy("mirror",!$0)}))
                Toggle(localized("使用 Alienware 键盘和触控板","Use Alienware keyboard and trackpad"),
                       isOn:Binding(get:{mini.windowsInput},set:{router.policy("windows-input",$0)}))
            } else { Text(localized("请打开 Mac Mini 上的 CubeRoot Dev。","Open CubeRoot Dev on Mac Mini.")) }
        }.toggleStyle(.switch).frame(width:330,alignment:.leading).padding(18)
    }
}
