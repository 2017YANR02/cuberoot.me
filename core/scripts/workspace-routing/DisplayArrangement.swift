import SwiftUI
import AppKit

// All geometry uses Quartz desktop points (positive y down). Keep the existing
// primary at the origin even when the user moves its tile.
struct DisplayPlan: Equatable {
    var frames: [String:CGRect]
    let primary: String
    static let cross = "CROSS-1920x1080"

    private static func touches(_ r: CGRect, _ s: CGRect) -> Bool {
        let overlap = r.intersection(s)
        return !overlap.isNull && (overlap.width > 0 || overlap.height > 0)
    }

    // Project onto each open edge. Include the ends of obstructing screens so
    // a tile can slide into a corner without jumping through another display.
    private static func nearest(_ rect: CGRect, to fixed: [CGRect], snap: CGFloat) -> CGRect {
        var best = CGRect.null
        var distance = CGFloat.infinity
        func consider(_ x: CGFloat, _ y: CGFloat) {
            let r = CGRect(origin:CGPoint(x:x.rounded(),y:y.rounded()),size:rect.size)
            let delta = hypot(r.minX-rect.minX,r.minY-rect.minY)
            guard delta < distance, !fixed.contains(where: { !$0.intersection(r).isEmpty }) else { return }
            best = r
            distance = delta
        }
        func offsets(_ target: CGFloat, _ span: CGFloat, _ low: CGFloat, _ high: CGFloat,
                     _ edges: [CGFloat]) -> [CGFloat] {
            let contact = min(64,span/3,(high-low)/3)
            let range = (low+contact-span)...(high-contact)
            // A second display can meet this tile at a right angle. Snap to
            // that seam too, or a few points of daylight break mouse crossing.
            let corners = edges.filter(range.contains)
            let guides = [low,high-span,(low+high-span)/2] + corners
            let near = guides.min { abs($0-target) < abs($1-target) }!
            let offset = abs(near-target) <= snap ? near : min(range.upperBound,max(range.lowerBound,target))
            return [offset] + corners
        }
        let xs = fixed.flatMap { [$0.minX-rect.width,$0.maxX] }
        let ys = fixed.flatMap { [$0.minY-rect.height,$0.maxY] }
        for s in fixed {
            for y in offsets(rect.minY,rect.height,s.minY,s.maxY,ys) {
                consider(s.minX-rect.width,y)
                consider(s.maxX,y)
            }
            for x in offsets(rect.minX,rect.width,s.minX,s.maxX,xs) {
                consider(x,s.minY-rect.height)
                consider(x,s.maxY)
            }
        }
        return best
    }

    func moving(_ id: String, by delta: CGSize, snap: CGFloat) -> DisplayPlan {
        guard let current = frames[id], frames.count > 1 else { return self }
        var fixed = frames
        fixed[id] = nil
        // If the middle screen moves, close the gap between the remaining
        // screens. Independent Windows must never separate two Mac displays.
        let root = fixed[primary] != nil ? primary : fixed.keys.sorted().first { $0 != Self.cross } ?? Self.cross
        var connected = [root:fixed.removeValue(forKey:root)!]
        while !fixed.isEmpty {
            let base = connected.values.sorted { ($0.minX,$0.minY) < ($1.minX,$1.minY) }
            let candidates = fixed.keys.sorted().filter { $0 != Self.cross || fixed.count == 1 }
            let key = candidates.first { k in base.contains { Self.touches(fixed[k]!, $0) } } ?? candidates[0]
            let old = fixed.removeValue(forKey:key)!
            connected[key] = base.contains(where:{ Self.touches($0,old) }) && !base.contains(where:{ !$0.intersection(old).isEmpty })
                ? old : Self.nearest(old,to:base,snap:0)
        }
        let target = current.offsetBy(dx:delta.width,dy:delta.height)
        let anchors = connected.keys.sorted().compactMap { key in
            key == Self.cross && connected.count > 1 ? nil : connected[key]
        }
        let frame = Self.nearest(target,to:anchors,snap:snap)
        guard !frame.isNull else { return self }
        connected[id] = frame
        if id != Self.cross, let win = connected.removeValue(forKey:Self.cross) {
            connected[Self.cross] = Self.nearest(win,to:Array(connected.values),snap:0)
        }
        return DisplayPlan(frames:connected,primary:primary)
    }

    var bounds: CGRect { frames.values.reduce(.null) { $0.union($1) } }

    private func scale(in size: CGSize) -> CGFloat {
        let area = bounds
        return max(0.001,min((size.width-90)/area.width,(size.height-62)/area.height,0.14))
    }

    // Gesture translation is cumulative. Always measure it against the layout
    // at mouse-down, even when the preview has changed shape and scale.
    func dragging(_ key: String, translation: CGSize, in size: CGSize) -> DisplayPlan {
        let factor = scale(in:size)
        let delta = CGSize(width:translation.width/factor,height:translation.height/factor)
        return moving(key,by:delta,snap:8/factor)
    }

    func tiles(in size: CGSize, pixels: CGFloat) -> [String:CGRect] {
        let area = bounds
        let factor = scale(in:size)
        // Round shared edges together so adjacent tiles never share a pixel.
        func x(_ value: CGFloat) -> CGFloat {
            ((size.width/2 + (value-area.midX)*factor)*pixels).rounded()/pixels
        }
        func y(_ value: CGFloat) -> CGFloat {
            ((size.height/2 + (value-area.midY)*factor)*pixels).rounded()/pixels
        }
        return frames.mapValues { r in
            let left = x(r.minX), top = y(r.minY)
            return CGRect(x:left,y:top,width:x(r.maxX)-left,height:y(r.maxY)-top)
        }
    }

    var origins: [String:CGPoint] {
        let main = frames[primary]!
        return frames.mapValues { CGPoint(x:$0.minX-main.minX,y:$0.minY-main.minY) }
    }
}

private struct DisplayGroup: Equatable {
    static let profiles = FileManager.default.homeDirectoryForCurrentUser
        .appendingPathComponent("Library/Application Support/CubeRoot Devices/arrangements.json")
    typealias Profiles = [String:[String:CGPoint]]
    let ids: [String:CGDirectDisplayID]
    let original: DisplayPlan
    let independent: Bool
    let extended: Bool
    let savedProfile: [String:CGPoint]?
    let profileKey: String
    let windowsKey: String?
    let names: [String:String]
    let panels: [String:DesktopScreen]

    private static func read() throws -> Profiles {
        guard FileManager.default.fileExists(atPath:profiles.path) else { return [:] }
        return try JSONDecoder().decode(Profiles.self,from:Data(contentsOf:profiles))
    }

    init?(independent: Bool) {
        let ids = SceneLayout.screens()
        guard let main = ids.first(where: { $0.value == CGMainDisplayID() })?.key else { return nil }
        self.ids = ids
        var frames = ids.mapValues { CGDisplayBounds($0) }
        var names = [String:String]()
        var panels = [String:DesktopScreen]()
        var windows: String?
        for (key,id) in ids {
            let screen = NSScreen.screens.first { $0.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? UInt32 == id }
            // Both outputs show the same panel. Only the Pro bridge uses CROSS profiles.
            switch (CGDisplayVendorNumber(id), CGDisplayModelNumber(id), CGDisplaySerialNumber(id)) {
            case (0x4567, 877, 121207):
                windows = key
                panels[key] = .windows
            case (0x4567, 878, 121208): // MiniOutputWindows in mini-desktop/Bridge.h
                panels[key] = .windows
                names[key] = DesktopComputer.windows.routeName
                continue
            default:
                if CGDisplayIsBuiltin(id) != 0 { panels[key] = .builtIn }
                else if screen == WindowsProjection.studioDisplay { panels[key] = .studio }
            }
            names[key] = panels[key]?.name ?? screen?.localizedName ?? key
        }
        extended = windows != nil
        self.independent = independent
        // The bridge uses the same CROSS key for a virtual display and a pointer edge.
        windowsKey = windows
        var keys = ids.keys.map { $0 == windows ? Self.crossKey(frames[$0]!) : $0 }
        if independent { keys.append(DisplayPlan.cross) }
        profileKey = keys.sorted().joined(separator:"|")
        savedProfile = (independent || extended) ? (try? Self.read())?[profileKey] : nil
        if independent {
            guard !extended else { return nil }
            let cross = DisplayPlan.cross
            let saved = savedProfile
            var start = CGPoint(x:frames.values.map(\.minX).min()! - 1920,y:0)
            if let saved, let win = saved[cross], let primary = saved[main] {
                start = CGPoint(x:win.x-primary.x,y:win.y-primary.y)
            }
            frames[cross] = CGRect(origin:start,size:CGSize(width:1920,height:1080))
            names[cross] = DesktopScreen.windows.name
            panels[cross] = .windows
        }
        guard frames.count > 1 else { return nil }
        let plan = DisplayPlan(frames:frames,primary:main)
        original = independent ? plan.moving(DisplayPlan.cross,by:.zero,snap:0) : plan
        self.names = names
        self.panels = panels
    }

    func matches(_ plan: DisplayPlan) -> Bool {
        guard let current = DisplayGroup(independent:independent) else { return false }
        return ids == current.ids && original.primary == current.original.primary &&
            current.original.origins == plan.origins
    }

    private func local(_ plan: DisplayPlan) -> SceneLayout {
        SceneLayout(origins:plan.origins.filter { ids[$0.key] != nil })
    }

    private static func crossKey(_ rect: CGRect) -> String {
        "CROSS-\(Int(rect.width))x\(Int(rect.height))"
    }

    private func entry(_ plan: DisplayPlan) -> [String:CGPoint] {
        var positions = plan.origins
        if let key = windowsKey, let rect = plan.frames[key] {
            positions[Self.crossKey(rect)] = positions.removeValue(forKey:key)
        }
        return positions
    }

    func writeProfile(_ plan: DisplayPlan, replacing previous: DisplayPlan) throws {
        var profiles = try Self.read()
        let reverting = plan.origins == original.origins
        if reverting && profiles[profileKey] != entry(previous) && independent { return }
        let value = reverting ? savedProfile : entry(plan)
        guard profiles[profileKey] != value else { return }
        profiles[profileKey] = value
        try JSONEncoder().encode(profiles).write(to:Self.profiles,options:.atomic)
    }

    func apply(_ next: DisplayPlan, from previous: DisplayPlan, saving: Bool = false) -> Bool {
        guard next.frames.keys == original.frames.keys, next.primary == original.primary,
              matches(previous) else { return false }
        let persist = saving && !extended && local(next) != local(original)
        guard local(next).restore(scope:persist ? .permanently : .forSession) else { return false }
        // Pointer watches the profile while Windows is independent. In extended
        // mode DisplayLayout learns settled previews, so also restore its entry
        // immediately on undo/cancel, even if the user disconnects right away.
        do {
            if independent || (extended && (saving || next.origins == original.origins)) {
                try writeProfile(next,replacing:previous)
            }
            return true
        } catch {
            _ = local(previous).restore()
            return false
        }
    }

}

struct DisplayArrangement: View {
    let independentWindows: Bool
    let blocked: Bool
    @Environment(\.dismiss) private var dismiss
    @Environment(\.displayScale) private var displayScale
    @State private var group: DisplayGroup?
    @State private var plan: DisplayPlan?
    @State private var history = [DisplayPlan]()
    @FocusState private var selected: String?
    @State private var notice = ""
    @GestureState private var drag: Drag?
    @State private var applied: DisplayPlan?

    private struct Drag {
        let key: String
        let preview: DisplayPlan
    }

    private func reload() {
        group = DisplayGroup(independent:independentWindows)
        plan = group?.original
        applied = plan
        selected = plan?.primary
        history = []
        notice = ""
    }

    @discardableResult
    private func showPreview(_ next: DisplayPlan) -> Bool {
        guard !blocked, let group, group.independent == independentWindows, let applied else { return false }
        if next.origins != applied.origins {
            guard group.apply(next,from:applied) else {
                notice = localized("无法预览这个排列。", "Couldn’t preview this arrangement.")
                return false
            }
            self.applied = next
        }
        notice = ""
        return true
    }

    private func commit(_ key: String, _ next: DisplayPlan) {
        guard let plan, showPreview(next) else { return }
        selected = key
        if next.origins != plan.origins {
            history.append(plan)
            self.plan = next
        }
    }

    private func undo() {
        guard let previous = history.last, showPreview(previous) else { return }
        plan = history.removeLast()
    }

    private func finish() {
        guard !blocked else { return }
        if let plan, let group, let applied, plan.origins != group.original.origins || plan.origins != applied.origins {
            guard group.independent == independentWindows, group.apply(plan,from:applied,saving:true) else {
                notice = localized("无法保存这个排列。", "Couldn’t save this arrangement.")
                return
            }
        }
        applied = nil
        dismiss()
    }

    @discardableResult
    private func discard() -> Bool {
        if let group, let applied, applied.origins != group.original.origins,
           !group.apply(group.original,from:applied) {
            notice = localized("无法恢复原排列。", "Couldn’t restore the original layout.")
            return false
        }
        applied = nil
        return true
    }

    var body: some View {
        VStack(alignment:.leading,spacing:14) {
            Text(localized("排列显示器","Arrange Displays")).font(.title2.bold())
            Text(independentWindows
                 ? localized("拖动屏幕调整位置。Windows 使用独立桌面，排列决定鼠标从哪一侧跨屏。",
                             "Drag displays to arrange them. Windows has its own desktop. Its position sets the pointer crossing edge.")
                 : localized("按桌面上的实际位置拖动显示器。相邻的边缘会自动对齐。",
                             "Drag the displays to match your desk. Adjacent edges snap together."))
                .foregroundStyle(.secondary).fixedSize(horizontal:false,vertical:true)
            ZStack {
                RoundedRectangle(cornerRadius:16).fill(.quaternary.opacity(0.55))
                if let plan, let group {
                    canvas(plan,group)
                } else {
                    Text(localized("请连接至少两块可独立排列的屏幕，并关闭镜像。","Connect at least two displays and turn off mirroring."))
                        .foregroundStyle(.secondary)
                }
            }.frame(height:306).clipShape(RoundedRectangle(cornerRadius:16))
            HStack(spacing:12) {
                Button(action:undo) {
                    Label(localized("撤销","Undo"),systemImage:"arrow.uturn.backward")
                }.disabled(blocked || history.isEmpty || drag != nil).keyboardShortcut("z",modifiers:.command)
                if !notice.isEmpty {
                    Text(notice).foregroundStyle(.secondary).font(.callout)
                } else if let key = drag?.key ?? selected ?? plan?.primary, let group, let rect = plan?.frames[key] {
                    Text(group.names[key] ?? "").fontWeight(.medium).lineLimit(1)
                    Text(verbatim:"\(Int(rect.width)) × \(Int(rect.height))").monospacedDigit().foregroundStyle(.secondary)
                    if key == plan?.primary { Text(localized("主显示器","Main display")).foregroundStyle(.secondary) }
                }
                Spacer()
                Button(localized("取消","Cancel"),role:.cancel) { if discard() { dismiss() } }.keyboardShortcut(.cancelAction)
                Button(localized("完成","Done"),action:finish).keyboardShortcut(.defaultAction)
                    .buttonStyle(.borderedProminent).disabled(blocked || drag != nil)
            }.buttonBorderShape(.capsule)
        }.padding(24).frame(width:700)
        .onAppear(perform:reload)
        .onDisappear { discard() }
        .onReceive(NotificationCenter.default.publisher(for:NSApplication.willTerminateNotification)) { _ in discard() }
        .onChange(of:independentWindows) { discard(); reload() }
        .task(id:drag?.preview) {
            // Coalesce rapid motion. Mouse-up applies synchronously in commit.
            if let candidate = drag?.preview {
                do { try await Task.sleep(nanoseconds:140_000_000) } catch { return }
                guard !Task.isCancelled, candidate == drag?.preview else { return }
                showPreview(candidate)
            } else if let plan, plan.origins != applied?.origins {
                // A cancelled gesture resets GestureState without onEnded.
                showPreview(plan)
            }
        }
        .onReceive(NotificationCenter.default.publisher(for:NSApplication.didChangeScreenParametersNotification)
            .receive(on:RunLoop.main)) { _ in
            if let group, let applied {
                guard !group.matches(applied) else { return }
                // Never replay old coordinates onto newly connected displays.
                if group.independent && applied.origins != group.original.origins {
                    try? group.writeProfile(group.original,replacing:applied)
                }
            } else if group != nil || DisplayGroup(independent:independentWindows) == nil { return }
            reload()
            notice = localized("屏幕已变化，已刷新排列。","Displays changed. Layout refreshed.")
        }
    }

    private func canvas(_ plan: DisplayPlan, _ group: DisplayGroup) -> some View {
        let bounds = plan.bounds
        return GeometryReader { box in
            let preview = drag.flatMap { $0.preview.frames.keys == plan.frames.keys ? $0.preview : nil }
            let tiles = (preview ?? plan).tiles(in:box.size,pixels:displayScale)
            let keys = plan.frames.keys.sorted()
            let active = drag?.key ?? selected
            ZStack {
                ForEach(keys,id:\.self) { key in
                    let rect = plan.frames[key]!
                    let frame = tiles[key]!
                    let title = group.names[key] ?? key
                    tile(title,group.panels[key],frame.size,key == plan.primary,key == active)
                        .contentShape(Rectangle())
                        .onTapGesture { selected = key }
                        .gesture(DragGesture(minimumDistance:3,coordinateSpace:.named("displayBoard"))
                            .updating($drag) { value,state,transaction in
                                transaction.disablesAnimations = true
                                state = Drag(key:key,preview:plan.dragging(key,translation:value.translation,in:box.size))
                            }
                            .onEnded { value in
                                commit(key,plan.dragging(key,translation:value.translation,in:box.size))
                            })
                        .accessibilityElement(children:.ignore)
                        .accessibilityLabel(title)
                        .accessibilityAddTraits(.isButton)
                        .focusable()
                        .focused($selected,equals:key)
                        .focusEffectDisabled()
                        .onMoveCommand { direction in
                            guard drag == nil else { return }
                            let delta: CGSize
                            switch direction {
                            case .left: delta = CGSize(width:bounds.minX-rect.maxX,height:0)
                            case .right: delta = CGSize(width:bounds.maxX-rect.minX,height:0)
                            case .up: delta = CGSize(width:0,height:bounds.minY-rect.maxY)
                            case .down: delta = CGSize(width:0,height:bounds.maxY-rect.minY)
                            default: return
                            }
                            commit(key,plan.moving(key,by:delta,snap:0))
                        }
                        .position(x:frame.midX,y:frame.midY)
                        .zIndex(key == active ? 1 : 0)
                }
            }.frame(width:box.size.width,height:box.size.height).coordinateSpace(name:"displayBoard")
                .transaction { $0.animation = nil }
        }
    }

    private func tile(_ title:String, _ panel:DesktopScreen?, _ size:CGSize, _ main:Bool, _ active:Bool) -> some View {
        let shape = RoundedRectangle(cornerRadius:8,style:.continuous)
        return ZStack(alignment:.top) {
            if let panel {
                PanelPhoto(screen:panel).image.resizable().interpolation(.high)
                    // The Studio product photo includes its stand below the glass.
                    .frame(width:size.width,height:size.height)
                    .scaleEffect(x:1.12,y:panel == .studio ? 1.62 : 1.12,anchor:panel == .studio ? .top : .center)
                    .offset(y:panel == .studio ? -size.height*0.045 : 0)
            } else { Rectangle().fill(Color.accentColor.gradient) }
            LinearGradient(colors:[.clear,.black.opacity(0.78)],startPoint:.center,endPoint:.bottom)
            if main { Rectangle().fill(.white.opacity(0.92)).frame(height:6) }
            Text(title).font(.system(size:min(13,size.height*0.18),weight:.semibold))
                .foregroundStyle(.white).shadow(radius:2).lineLimit(1).minimumScaleFactor(0.65)
                .padding(.horizontal,5).padding(.bottom,min(9,size.height*0.1))
                .frame(width:size.width,height:size.height,alignment:.bottom)
        }
        .frame(width:size.width,height:size.height)
        .clipShape(shape)
        .overlay(shape.strokeBorder(active ? Color.accentColor : .primary.opacity(0.18),lineWidth:active ? 3 : 1))
    }
}
