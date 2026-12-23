import AppKit
import CoreImage
import SwiftUI

enum DesktopComputer: String, CaseIterable, Codable {
    case windows, book, mini

    var name: String {
        switch self {
        case .windows: return "Alienware M17 R4"
        case .book: return "MacBook Pro"
        case .mini: return "Mac mini"
        }
    }
}

// The workbench uses the same transparent product photos as the hardware page.
struct ComputerPhoto: View {
    let computer: DesktopComputer

    static func photo(_ name: String, fallback: String) -> Image {
        if let url = Bundle.main.url(forResource: name, withExtension: nil),
           let image = NSImage(contentsOf: url) { return Image(nsImage: image) }
        return Image(systemName: fallback)
    }
    private static let book = photo("macbook-pro-16-proled-xdr-m5-max-space-black.png", fallback: "laptopcomputer")
    private static let mini = photo("mac-mini-m5-pro.webp", fallback: "macmini")
    private static let windows = photo("alienware-m17-r4.webp", fallback: "laptopcomputer")

    private func picture(_ image: Image, _ width: CGFloat, x: CGFloat = 0, y: CGFloat = 0) -> some View {
        image.resizable().interpolation(.high).scaledToFit().frame(width: width).offset(x: x, y: y)
    }

    var body: some View {
        GeometryReader { box in
            // Account for the transparent margins in each photograph.
            ZStack {
                switch computer {
                case .windows: picture(Self.windows, 130, y: -4)
                case .book: picture(Self.book, 238)
                case .mini: picture(Self.mini, 176, y: 9)
                }
            }
            .frame(width: 172, height: 118)
            .scaleEffect(min(1, box.size.width / 172, box.size.height / 118))
            .position(x: box.size.width / 2, y: box.size.height / 2)
        }
        .accessibilityHidden(true).allowsHitTesting(false)
    }
}

struct ComputerButtonStyle: ButtonStyle {
    let selected: Bool
    @State private var hover = false
    func makeBody(configuration: Configuration) -> some View {
        let outline = RoundedRectangle(cornerRadius: 16, style: .continuous)
        configuration.label
            .background(outline.fill(selected ? Color.accentColor.opacity(configuration.isPressed ? 0.18 : 0.09)
                                        : Color.primary.opacity(configuration.isPressed ? 0.09 : hover ? 0.05 : 0)))
            .overlay(outline.strokeBorder(selected ? Color.accentColor : .clear, lineWidth: 2))
            .contentShape(outline)
            .onHover { hover = $0 }
    }
}

extension DesktopComputer {
    var routeName: String {
        switch self {
        case .windows: return "Alienware"
        case .mini: return "Mac Mini"
        case .book: return "MacBook Pro"
        }
    }

    var routeColor: Color {
        switch self {
        case .windows: return Color(nsColor: NSColor(name: nil) { appearance in
            appearance.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua
                ? NSColor(srgbRed: 0.22, green: 0.78, blue: 0.66, alpha: 1)
                : NSColor(srgbRed: 0.03, green: 0.50, blue: 0.41, alpha: 1)
        })
        case .mini: return .purple
        case .book: return .blue
        }
    }
}

enum DesktopScreen: CaseIterable {
    case windows, builtIn, studio
    var name: String {
        switch self {
        case .windows: return localized("Windows 屏幕", "Windows display")
        case .studio: return "Studio Display"
        case .builtIn: return localized("MacBook Pro 内屏", "MacBook Pro display")
        }
    }
}

// Render the physical panel independently of the computer sending video.
// These are the panel corners in the bundled hardware photos, in top-left
// coordinates. Only the wallpaper and bezel belong on the receiving side.
struct PanelPhoto: View {
    let screen: DesktopScreen

    private static func panel(_ file: String, size: CGSize, corners: [CGPoint]) -> Image {
        guard let url = Bundle.main.url(forResource: file, withExtension: nil),
              let photo = NSImage(contentsOf: url),
              let bitmap = photo.cgImage(forProposedRect: nil, context: nil, hints: nil)
        else { return Image(systemName: "display") }
        let input = CIImage(cgImage: bitmap)
        let points = corners.map {
            CIVector(x: $0.x / size.width * input.extent.width,
                     y: (1 - $0.y / size.height) * input.extent.height)
        }
        let panel = input.applyingFilter("CIPerspectiveCorrection", parameters: [
            "inputTopLeft": points[0], "inputTopRight": points[1],
            "inputBottomRight": points[2], "inputBottomLeft": points[3]
        ])
        guard let result = CIContext().createCGImage(panel, from: panel.extent) else {
            return Image(systemName: "display")
        }
        return Image(decorative: result, scale: 1)
    }

    // Compute each view only once. The original photos remain unchanged.
    private static let alienware = panel("alienware-m17-r4.webp", size: CGSize(width: 1254, height: 1254),
        corners: [CGPoint(x: 584, y: 149), CGPoint(x: 1231, y: 150),
                  CGPoint(x: 1110, y: 853), CGPoint(x: 514, y: 611)])
    private static let macBook = panel("macbook-pro-16-proled-xdr-m5-max-space-black.png", size: CGSize(width: 1568, height: 1003),
        corners: [CGPoint(x: 356, y: 210), CGPoint(x: 1212, y: 210),
                  CGPoint(x: 1212, y: 776), CGPoint(x: 356, y: 776)])
    private static let studio = panel("studio-display-xdr-height-stand.webp", size: CGSize(width: 720, height: 852),
        corners: [CGPoint(x: 60, y: 168), CGPoint(x: 660, y: 168),
                  CGPoint(x: 660, y: 686), CGPoint(x: 60, y: 686)])

    var image: Image {
        switch screen {
        case .windows: return Self.alienware
        case .studio: return Self.studio
        case .builtIn: return Self.macBook
        }
    }

    var body: some View {
        image.resizable().interpolation(.high)
            .frame(width:screen == .studio ? 58 : 60,
                   height:screen == .studio ? 50 : screen == .windows ? 37 : 40)
            .frame(width: 64, height: 52)
            .accessibilityHidden(true).allowsHitTesting(false)
    }
}

private struct AudioOutputLabel: View {
    let output: OutputPort
    let patch: DevicePatch
    let title: String
    private var name: String { patch.speaker(output)?.name.lowercased() ?? "" }
    private var studio: Bool { name.contains("studio display") }
    private var virtual: Bool {
        ["mirror audio driver","blackhole","loopback","virtual","虚拟"].contains { name.contains($0) }
    }
    private var symbol: String {
        if name.isEmpty { return "speaker.slash.fill" }
        if virtual { return "waveform" }
        if name.contains("airpods") { return "airpodspro" }
        if name.contains("headphone") || name.contains("headset") || name.contains("耳机") { return "headphones" }
        return "speaker.wave.2.fill"
    }
    private var heading: String {
        if output.speaker == "-", output.screen.workstation == .windows { return "Windows" }
        if name.contains("realtek(r) audio") { return "Realtek" }
        if name.contains("uu远程") { return localized("UU 远程","UU Remote") }
        if name == "mirror audio driver" { return "Mirror Audio" }
        return title.replacingOccurrences(of:" 扬声器",with:"").replacingOccurrences(of:" Speakers",with:"")
    }
    private var detail: String {
        if !patch.available(output) { return localized("未连接","Offline") }
        if output.speaker == "-" { return localized("默认输出","Default") }
        if virtual { return localized("虚拟输出","Virtual") }
        if studio || heading != title { return localized("扬声器","Speakers") }
        return output.screen.workstation.routeName
    }
    var body: some View {
        VStack(spacing:3) {
            Group {
                if studio {
                    PanelPhoto(screen:.studio)
                        .overlay(alignment:.bottomTrailing) {
                            Image(systemName:"speaker.wave.2.fill").font(.caption.bold())
                                .frame(width:21,height:21).background(.regularMaterial,in:Circle())
                        }
                } else {
                    Image(systemName:symbol).font(.system(size:32,weight:.medium)).foregroundStyle(.secondary)
                }
            }.frame(height:42).accessibilityHidden(true)
            Text(heading).font(.callout.weight(.semibold)).lineLimit(2).minimumScaleFactor(0.82)
                .multilineTextAlignment(.center)
            Text(detail).font(.caption).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.85)
        }.padding(.vertical,7)
    }
}

// Screens and control targets have one port per column. Audio addresses
// a playback device within the column, including the Windows default ("-").
struct OutputPort: Hashable {
    let screen: DesktopScreen
    let speaker: String?
    init(_ screen: DesktopScreen, speaker: String? = nil) {
        self.screen = screen
        self.speaker = speaker
    }
    static let columns = DesktopScreen.allCases.map { OutputPort($0) }
}

struct DisplayRoute: Hashable {
    let source: DesktopComputer
    let output: OutputPort
    var screen: DesktopScreen { output.screen }
    init(source: DesktopComputer, output: OutputPort) {
        self.source = source
        self.output = output
    }
    init(source: DesktopComputer, screen: DesktopScreen) {
        self.init(source:source, output:OutputPort(screen))
    }
}

// Ask the interactive receiver, not the SSH desktop. Only the receiver can
// confirm whether its window is sharing the panel with the local desktop.
@MainActor final class WindowsPresentation: ObservableObject {
    static let shared = WindowsPresentation()
    @Published private(set) var windowed = false
    @Published private(set) var changing = false
    @Published var error = ""
    private let queue = DispatchQueue(label: "me.cuberoot.dev.windows-view")
    private var generation = 0

    func request(_ value: Bool? = nil, completion: (() -> Void)? = nil) {
        guard !changing else { return }
        generation += 1
        let id = generation
        changing = value != nil
        error = ""
        let command = value.map { $0 ? "window" : "full" } ?? "status"
        queue.async {
            let p = Process(), out = Pipe()
            p.executableURL = URL(fileURLWithPath:"/usr/bin/ssh")
            p.arguments = ["-T","-oBatchMode=yes","-oConnectTimeout=3","-oServerAliveInterval=3",
                           "-oServerAliveCountMax=1","win",#"%LOCALAPPDATA%\CubeRootCross\CubeRootCross.exe view "# + command]
            p.standardInput = FileHandle.nullDevice
            p.standardError = FileHandle.nullDevice
            p.standardOutput = out
            var response = ""
            if (try? p.run()) != nil {
                let bytes = out.fileHandleForReading.readDataToEndOfFile()
                p.waitUntilExit()
                if p.terminationStatus == 0 { response = String(decoding:bytes,as:UTF8.self).trimmingCharacters(in:.whitespacesAndNewlines) }
            }
            let result = response
            DispatchQueue.main.async {
                guard self.generation == id else { return }
                self.changing = false
                guard ["window","full"].contains(result), value == nil || result == command else {
                    if value != nil { self.error = localized("Windows 未确认窗口模式，请检查接收器。","Windows did not confirm the display mode. Check the receiver.") }
                    return
                }
                self.windowed = result == "window"
                completion?()
            }
        }
    }
}

// A remote window changes the foreground source without replacing the cable.
// Derive current and proposed connections the same way for both gestures and ×.
struct DisplayWiring {
    let sources: [DesktopScreen: DesktopComputer]
    let studioOnBook: Bool
    var windowsLocal = false
    var destinations: [DesktopComputer:OutputPort]?
    var roaming: [DesktopComputer:[OutputPort]] = [:]

    func routes(preview: DisplayRoute? = nil, removing: DisplayRoute? = nil) -> [DisplayRoute] {
        if var destinations {
            if let preview { destinations[preview.source] = preview.output }
            return DesktopComputer.allCases.flatMap { source -> [DisplayRoute] in
                var ports=roaming[source] ?? destinations[source].map {[$0]} ?? []
                if let preview, preview.source==source, !ports.contains(preview.output) {ports.append(preview.output)}
                return ports.map { DisplayRoute(source:source, output:$0) }
            }
        }
        var result = [DisplayRoute]()
        for screen in DesktopScreen.allCases {
            var source = preview?.screen == screen ? preview?.source : sources[screen]
            if screen == .windows {
                // Dragging adds the local desktop in either order. Only × removes it.
                let adding = preview?.screen == .windows && removing == nil
                if adding && source == .windows, let current = sources[screen] { source = current }
                let keepLocal = windowsLocal && removing != DisplayRoute(source:.windows,screen:.windows)
                if let source, source != .windows, keepLocal ||
                    (adding && (preview?.source == .windows || sources[screen] == .windows)) {
                    result.append(DisplayRoute(source:.windows,screen:.windows))
                }
            }
            if studioOnBook && screen == .studio && source != .book {
                result.append(DisplayRoute(source: .book, screen: .studio))
            }
            if let source { result.append(DisplayRoute(source: source, screen: screen)) }
        }
        return result
    }
}

// Only the unconfirmed path needs a clock. Its origin is always the input,
// independent of which end the user dragged.
private struct ConnectingCable: View {
    let path: Path
    let color: Color
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 30, paused: reduceMotion)) { tick in
            let cycle = tick.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 0.5)
            path.stroke(color, style: StrokeStyle(lineWidth: 3, lineCap: .round,
                                                  dash: [7, 6], dashPhase: reduceMotion ? 0 : -26 * cycle))
        }
    }
}

struct DesktopDeviceMap: View {
    private enum Node: Hashable {
        case computer(DesktopComputer)
        case screen(OutputPort)
        var source: Bool {
            if case .computer = self { return true }
            return false
        }
        var computerColor: Color? {
            if case .computer(let pc) = self { return pc.routeColor }
            return nil
        }
        var label: String {
            switch self {
            case .computer(let pc): return pc.routeName
            case .screen(let port): return port.screen.name
            }
        }
        func touches(_ route: DisplayRoute) -> Bool {
            self == .computer(route.source) || self == .screen(route.output)
        }
        func pair(_ other: Node) -> DisplayRoute? {
            switch (self, other) {
            case (.computer(let source), .screen(let target)), (.screen(let target), .computer(let source)):
                return DisplayRoute(source: source, output: target)
            default: return nil
            }
        }
    }

    struct Disconnect {
        let fallback: DisplayRoute
        let label: String
        let perform: () -> String?
    }
    let disconnect: (DisplayRoute) -> Disconnect?
    let sources: [DesktopScreen:DesktopComputer]
    let detail: (DesktopScreen) -> String
    let blocked: (DisplayRoute) -> String?
    let connect: (DisplayRoute) -> Void
    let undo: (() -> Void)?
    let summary: String
    var studioOnBook = false
    @ObservedObject private var presentation = WindowsPresentation.shared
    @State private var undoPresentation: DesktopComputer?
    private var sharedWindows: Bool {
        devices == nil && presentation.windowed && sources[.windows].map { $0 != .windows } == true
    }
    private func actionForCable(_ route: DisplayRoute) -> Disconnect? {
        if route.screen == .windows && devices == nil {
            if presentation.changing { return nil }
            if route.source == .windows, sharedWindows, let remote = sources[.windows], pending[.windows] == nil {
                let fallback = DisplayRoute(source:remote,screen:.windows)
                return Disconnect(fallback:fallback,label:localized("全屏显示 \(remote.routeName)","Show \(remote.routeName) full screen")) {
                    if let reason = blocked(fallback) { return reason }
                    presentation.request(false) { undoPresentation = remote }
                    return nil
                }
            }
        }
        return disconnect(route)
    }
    var pending: [DesktopScreen: DesktopComputer] = [:]
    struct DisplayMode {
        let mirror: Bool
        let enabled: Bool
        let select: (Bool) -> Void
    }
    var displayMode: ((DisplayRoute) -> DisplayMode?)?
    var devices: DevicePatch?
    var outputs: [OutputPort] = OutputPort.columns
    private var wiring: DisplayWiring {
        DisplayWiring(sources: sources.merging(pending) { _, requested in requested }, studioOnBook: studioOnBook,
                      windowsLocal: sharedWindows || (devices == nil && presentation.windowed && pending[.windows] != nil),
                      destinations: devices?.destinations, roaming:devices?.roaming ?? [:])
    }
    private func waiting(_ route: DisplayRoute) -> Bool {
        devices?.waiting(route) ?? (pending[route.screen] == route.source)
    }
    @State private var hover: DisplayRoute?
    @State private var overClose = false
    @State private var selection: Node?
    @State private var hoveredNode: Node?
    @State private var note = ""
    @State private var dragging: Node?
    @State private var location = CGPoint.zero
    @State private var ignoreClick = false
    @GestureState private var inDrag = false
    @Namespace private var board
    @Environment(\.colorScheme) private var scheme
    private static let computers = DesktopComputer.allCases
    private let columnGap: CGFloat = 12
    private let rowHeight: CGFloat = 106
    private let heading: CGFloat = 28
    private let bend: CGFloat = 0.52
    private let cableHeight: CGFloat = 104
    private var computerTop: CGFloat { heading + rowHeight + cableHeight }
    private var footerTop: CGFloat { computerTop + rowHeight + 12 }
    private var surface: Color { Color(nsColor: .windowBackgroundColor) }

    private var destinationTitle: String {
        guard let devices else { return localized("显示器","Displays") }
        return devices.audio ? localized("声音从哪里播放","Play through") : localized("受控电脑","Controlled computers")
    }
    private var sourceTitle: String {
        guard let devices else { return localized("画面来源","Video sources") }
        return devices.audio ? localized("声音来自哪里","Sound from") : localized("控制设备","Input devices")
    }
    private var inputSymbol: String {
        guard let devices else { return "video" }
        if devices.audio { return "waveform" }
        if devices.slots.values.contains(.mxMouse) { return "computermouse" }
        return devices.slots.values.contains(.bookPad) ? "hand.tap" : "keyboard"
    }

    private func rect(_ node: Node, _ width: CGFloat) -> CGRect {
        let index: Int
        switch node {
        case .computer(let pc): index = Self.computers.firstIndex(of: pc) ?? 0
        case .screen(let port): index = outputs.firstIndex(of: port) ?? 0
        }
        let count = CGFloat(node.source ? Self.computers.count : outputs.count)
        let gap: CGFloat = !node.source && count > 4 ? 6 : columnGap
        let columnWidth = max(0, (width + gap) / count - gap)
        return CGRect(x: CGFloat(index) * (columnWidth + gap),
                      y: node.source ? computerTop : heading,
                      width: columnWidth, height: rowHeight)
    }

    private func port(_ node: Node, _ width: CGFloat) -> CGPoint {
        let box = rect(node, width)
        return CGPoint(x: box.midX, y: node.source ? box.minY : box.maxY)
    }

    // Give the physical cable its own blue socket while a second source is
    // present. Keep the socket in place until a disconnect actually commits.
    private func splitStudio(_ preview: DisplayRoute?) -> Bool {
        studioOnBook && (wiring.sources[.studio].map { $0 != .book } == true ||
                         (preview?.screen == .studio && preview?.source != .book))
    }
    private let socketGap: CGFloat = 30
    // Keep the physical cable centered on the Studio Display card.
    private func studioOffset(_ source: DesktopComputer) -> CGFloat {
        switch source {
        case .windows: return -socketGap
        case .book: return 0
        case .mini: return socketGap
        }
    }
    private func screenPort(_ route: DisplayRoute, _ width: CGFloat, preview: DisplayRoute? = nil) -> CGPoint {
        var point = port(.screen(route.output), width)
        if devices != nil || route.screen == .windows {
            let ports = sharedPorts(route.output, preview)
            if let index = ports.firstIndex(of:route.source) {
                let gap = min(socketGap, (rect(.screen(route.output),width).width - 20) / CGFloat(max(1,ports.count - 1)))
                point.x += (CGFloat(index) - CGFloat(ports.count - 1) / 2) * gap
            }
        }
        if route.screen == .studio && splitStudio(preview) {
            point.x += studioOffset(route.source)
        }
        return point
    }
    private func sharedPorts(_ output: OutputPort,_ preview: DisplayRoute?) -> [DesktopComputer] {
        Self.computers.filter { column in
            wiring.routes().contains(DisplayRoute(source:column,output:output)) || (preview?.source == column && preview?.output == output)
        }
    }

    private func hit(_ from: Node, _ point: CGPoint, _ width: CGFloat) -> Node? {
        let targets = from.source ? outputs.map(Node.screen) : Self.computers.map(Node.computer)
        return targets.first { rect($0, width).insetBy(dx: -columnGap / 2, dy: -10).contains(point) }
    }

    // Both gestures preview the same one-screen change. Only finish commits it.
    private func candidate(_ width: CGFloat) -> DisplayRoute? {
        if let dragging { return hit(dragging, location, width).flatMap(dragging.pair) }
        guard let selection, let hoveredNode else { return nil }
        return selection.pair(hoveredNode)
    }

    private func finish(_ link: DisplayRoute) {
        selection = nil
        note = blocked(link) ?? ""
        guard note.isEmpty, devices != nil || !presentation.changing else { return }
        undoPresentation = nil
        guard devices == nil, link.screen == .windows, pending[.windows] == nil,
              let before = sources[.windows], before != link.source,
              before == .windows || link.source == .windows else { connect(link); return }
        if link.source == .windows && sharedWindows { return }
        presentation.request(true) {
            if link.source == .windows { undoPresentation = before }
            else { connect(link) }
        }
    }
    private func choose(_ node: Node) {
        guard !ignoreClick, dragging == nil else { return }
        note = ""
        if let route = selection?.pair(node) { finish(route) }
        else { selection = selection == node ? nil : node }
    }
    private func drag(_ node: Node, _ width: CGFloat) -> some Gesture {
        DragGesture(minimumDistance: 4, coordinateSpace: .named(board))
            .updating($inDrag) { _, active, _ in active = true }
            .onChanged { value in
                if dragging == nil { selection = nil; hover = nil; overClose = false; note = "" }
                dragging = node
                location = value.location
                ignoreClick = true
            }
            .onEnded { value in
                if dragging == node, let target = hit(node, value.location, width),
                   let route = node.pair(target) { finish(route) }
                dragging = nil
                DispatchQueue.main.async { ignoreClick = false }
            }
    }

    private func cablePath(_ a: CGPoint, _ b: CGPoint) -> Path {
        let dy = (b.y - a.y) * bend
        return Path { p in
            p.move(to: a)
            p.addCurve(to: b, control1: CGPoint(x: a.x, y: a.y + dy), control2: CGPoint(x: b.x, y: b.y - dy))
        }
    }

    private func cable(_ a: CGPoint, _ b: CGPoint, _ color: Color, preview: Bool = false, connecting: Bool = false) -> some View {
        let path = cablePath(a, b)
        return ZStack {
            path.stroke(surface, lineWidth: 7)
            if connecting {
                ConnectingCable(path: path, color: color)
            } else {
                path.stroke(color, style: StrokeStyle(lineWidth: 3, lineCap: .round, dash: preview ? [5,6] : []))
            }
        }.allowsHitTesting(false).accessibilityHidden(true)
    }

    // Keep the control close to its screen, before two paths can cross.
    // The anchor follows the same cubic Bézier as the cable, measured from the top.
    private func cableAnchor(_ route: DisplayRoute, _ width: CGFloat, fixed: Bool = false,
                             preview: DisplayRoute? = nil) -> CGPoint {
        let top = screenPort(route, width, preview:preview)
        let bottom = port(.computer(route.source), width)
        let t: CGFloat = fixed ? 0.36 : devices == nil ? 0.25 : 0.75
        let u = 1 - t
        let x = t * t * (3 - 2 * t)
        let y = x + 3 * bend * t * u * (u - t)
        return CGPoint(x: top.x + x * (bottom.x - top.x), y: top.y + y * (bottom.y - top.y))
    }

    // Track the cable and its button together so showing the button does not
    // trigger a mouse exit on the path below it.
    private func trackCable(_ phase: HoverPhase, _ width: CGFloat) {
        guard case .active(let point) = phase, dragging == nil,
              point.y >= heading + rowHeight, point.y <= computerTop else {
            if hover != nil { hover = nil; overClose = false }
            return
        }
        // Pending controls are already visible. Hit-test the whole button,
        // including the area outside the cable's narrower hover stroke.
        for route in wiring.routes() where waiting(route) && actionForCable(route) != nil {
            let center = cableAnchor(route, width)
            if hypot(point.x - center.x, point.y - center.y) <= 16 {
                if hover != route { hover = route }
                if !overClose { overClose = true }
                return
            }
        }
        if let hover {
            let center = cableAnchor(hover, width)
            let distance = hypot(point.x - center.x, point.y - center.y)
            if distance <= 19 {
                if overClose != (distance <= 16) { overClose = distance <= 16 }
                return
            }
        }
        if overClose { overClose = false }
        for route in wiring.routes().reversed() {
            let path = cablePath(port(.computer(route.source), width), screenPort(route, width))
            guard path.strokedPath(.init(lineWidth: 24)).contains(point), actionForCable(route) != nil else { continue }
            if hover != route {
                hover = route
                let center = cableAnchor(route, width)
                overClose = hypot(point.x - center.x, point.y - center.y) <= 16
            }
            return
        }
        if hover != nil { hover = nil }
    }

    private func closeButton(_ route: DisplayRoute, _ action: Disconnect, _ width: CGFloat) -> some View {
        let highlighted = hover == route && overClose
        let color: Color = highlighted ? .red : route.source.routeColor
        return Button {
            selection = nil
            hover = nil
            overClose = false
            undoPresentation = nil
            note = action.perform() ?? ""
        } label: {
            Image(systemName: "xmark")
                .font(.system(size: 11, weight: .bold))
                .foregroundStyle(highlighted ? Color.white : Color.primary)
                .frame(width: 24, height: 24)
                .background(Circle().fill(highlighted ? color : surface))
                .overlay(Circle().strokeBorder(color, lineWidth: 2))
                .frame(width: 32, height: 32)
                .contentShape(Circle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(waiting(route) ? localized("取消连接", "Cancel connection") : blocked(action.fallback) ?? action.label)
        .position(cableAnchor(route, width))
    }

    private func modeMenu(_ mode: DisplayMode) -> some View {
        let targetMirror = !mode.mirror
        let title = targetMirror ? localized("镜像模式", "Mirror") : localized("扩展桌面", "Extend Desktop")
        return Button(title) { mode.select(targetMirror) }
            .disabled(!mode.enabled)
    }

    private func changeBadge(_ route: DisplayRoute, adding: Bool, width: CGFloat, preview: DisplayRoute?) -> some View {
        Image(systemName: adding ? "plus" : "minus")
            .font(.system(size: 11, weight: .bold))
            .foregroundStyle(adding ? route.source.routeColor : Color.red)
            .frame(width: 20, height: 20)
            .background(Circle().fill(surface))
            .overlay(Circle().strokeBorder(adding ? route.source.routeColor : .red, lineWidth: 1.5))
            .position(cableAnchor(route, width, preview:preview))
            .allowsHitTesting(false).accessibilityHidden(true)
    }

    private func socket(_ tint: Color, connected: Bool) -> some View {
        Circle().fill(connected ? tint : surface).frame(width: 11, height: 11)
            .overlay(Circle().strokeBorder(tint, lineWidth: 2))
            .background(Circle().fill(surface).padding(-3))
    }

    private func tile(_ node: Node, _ width: CGFloat, preview: DisplayRoute?) -> some View {
        let frame = rect(node, width)
        let origin = dragging ?? selection
        let candidate = origin?.pair(node)
        let reason = candidate.flatMap(blocked)
        let highlighted: Bool
        let linked = origin?.pair(node).map { wiring.routes().contains($0) } == true
        if let preview {
            highlighted = node == .screen(preview.output) || node == .computer(preview.source)
        } else {
            highlighted = node == origin || linked
        }
        let outline = preview?.source.routeColor ?? origin?.computerColor ?? node.computerColor ?? Color.accentColor
        let offline: Bool
        let title: String
        switch node {
        case .computer(let pc):
            offline = devices?.online(pc) == false
            title = devices?.slots[pc]?.name ?? node.label
        case .screen(let output):
            offline = devices?.available(output) == false
            title = devices?.label(output) ?? node.label
        }
        let dimmed = offline || (!highlighted && preview == nil && (reason != nil || (origin != nil && node != origin && origin?.source == node.source)))
        let tint: Color
        let caption: String
        let connected: Bool
        switch node {
        case .computer(let pc):
            let count = DisplayWiring(sources: sources, studioOnBook: studioOnBook, windowsLocal:sharedWindows).routes().filter { $0.source == pc }.count
            connected = wiring.routes(preview: preview).contains { $0.source == pc && !waiting($0) }
            caption = devices?.caption(pc) ?? (count > 0 ? localized("使用 \(count) 块屏幕", count == 1 ? "1 display" : "\(count) displays") : localized("未使用屏幕", "No displays"))
            tint = pc.routeColor
        case .screen(let output):
            let screen = output.screen
            let source = preview?.output == output ? preview?.source : wiring.sources[screen]
            connected = source != nil && pending[screen] == nil
            if let devices {
                caption = offline ? localized("未连接","Offline") : devices.outputHelp(output)
            } else {
                caption = screen == .windows && sharedWindows && pending[screen] == nil
                    ? "Alienware + " + (sources[screen]?.routeName ?? "")
                    : pending[screen].map { localized("正在连接 \($0.routeName)", "Connecting to \($0.routeName)") } ?? detail(screen)
            }
            tint = source?.routeColor ?? .secondary
        }
        let shape = RoundedRectangle(cornerRadius: 13, style: .continuous)
        let display = devices == nil && !node.source
        return Button { choose(node) } label: {
            VStack(spacing: display ? 2 : 6) {
                if let devices, devices.audio, case .screen(let output) = node {
                    AudioOutputLabel(output:output,patch:devices,title:title)
                } else {
                    Group {
                        switch node {
                        case .computer(let pc):
                            if let slot = devices?.slots[pc] { DevicePatchPhoto(slot:slot) }
                            else { ComputerPhoto(computer: pc).frame(width:110,height:68) }
                        case .screen(let output):
                            if devices != nil { ComputerPhoto(computer:output.screen.workstation).frame(width:110,height:68) }
                            else { PanelPhoto(screen:output.screen) }
                        }
                    }.frame(height: display ? 52 : 60)
                    Text(title).font(.headline).lineLimit(1).minimumScaleFactor(0.8)
                    if display {
                        Text(caption).font(.caption).foregroundStyle(.secondary)
                            .lineLimit(1).minimumScaleFactor(0.8)
                    }
                }
            }
            .padding(.horizontal, node.source || devices?.audio != true ? 8 : 3)
            .frame(width: frame.width, height: frame.height)
            .background(shape.fill(Color.primary.opacity(scheme == .dark ? 0.055 : 0.035)))
            .overlay(shape.strokeBorder(highlighted ? outline : Color.primary.opacity(0.1), lineWidth: highlighted ? 2 : 1))
            .overlay(alignment: .topTrailing) {
                if devices == nil && presentation.changing && node == .screen(OutputPort(.windows)) {
                    ProgressView().controlSize(.small).padding(8)
                }
            }
            .overlay(alignment: node.source ? .top : .bottom) {
                if case .screen(let output) = node, devices != nil || output.screen == .windows {
                    let ports = sharedPorts(output,preview)
                    if ports.isEmpty { socket(.secondary, connected:false).offset(y:5.5) }
                    ForEach(ports,id:\.self) { pc in
                        let route = DisplayRoute(source:pc,output:output)
                        socket(pc.routeColor, connected: !waiting(route) && (devices != nil || wiring.routes().contains(route)))
                            .opacity(wiring.routes(preview:preview).contains(route) ? 1 : 0.3)
                            .offset(x:screenPort(route,width,preview:preview).x - frame.midX,y:5.5)
                    }
                } else if node == .screen(OutputPort(.studio)) && splitStudio(preview) {
                    let proposed = preview?.screen == .studio ? preview?.source : nil
                    let remote = proposed == .book ? wiring.sources[.studio] : proposed ?? wiring.sources[.studio]
                    if let remote, remote != .book {
                        socket(remote.routeColor, connected: connected)
                            .opacity(proposed == .book ? 0.3 : 1).offset(x: studioOffset(remote), y: 5.5)
                    }
                    socket(DesktopComputer.book.routeColor, connected: true).offset(y: 5.5)
                } else {
                    socket(tint, connected: connected).offset(y: node.source ? -5.5 : 5.5)
                }
            }
            .opacity(dimmed ? 0.42 : 1)
            .padding(.vertical, 10) // Include the entire port in the drag target.
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .simultaneousGesture(drag(node, width))
        .onHover { inside in
            if inside { hoveredNode = node }
            else if hoveredNode == node { hoveredNode = nil }
        }
        .help(reason ?? (highlighted ? "" : helpText(node, caption)))
        .accessibilityLabel((node.source ? sourceTitle : destinationTitle) + ", " + title + (title == caption ? "" : ", " + caption))
        .accessibilityAddTraits(highlighted ? .isSelected : [])
        .position(x: frame.midX, y: frame.midY)
    }

    private func helpText(_ node: Node, _ caption: String) -> String {
        if case .screen(let output) = node, pending[output.screen] != nil { return "" }
        return caption
    }

    private func hint(_ candidate: DisplayRoute?) -> String {
        if let route = candidate {
            if let reason = blocked(route) { return reason }
            if devices != nil { return "" }
            if wiring.routes().contains(route) {
                return localized("\(route.screen.name) 已连接 \(route.source.routeName)", "\(route.screen.name) already shows \(route.source.routeName)")
            }
            return ""
        }
        if let start = dragging ?? selection {
            if let devices {
                if devices.audio { return start.source ? localized("选择音频输出","Choose an audio output") : localized("选择声音来源","Choose an audio source") }
                return start.source ? localized("选择要控制的电脑","Choose a computer to control") : localized("选择控制设备","Choose an input device")
            }
            return start.source ? localized("选择显示器","Choose a display") : localized("选择画面来源","Choose a video source")
        }
        if devices == nil && !presentation.error.isEmpty { return presentation.error }
        return note.isEmpty ? summary : note
    }

    var body: some View {
        GeometryReader { box in
            let width = box.size.width
            let connecting = candidate(width)
            let close = dragging == nil && connecting == nil ? hover.flatMap(actionForCable) : nil
            let target = overClose ? close?.fallback ?? connecting : connecting
            let cancelling = overClose && hover.map(waiting) == true
            let preview = target.flatMap { cancelling || blocked($0) == nil ? $0 : nil }
            ZStack(alignment: .topLeading) {
                Label(destinationTitle,systemImage:devices == nil ? "display" : devices?.audio == true ? "speaker.wave.2" : "laptopcomputer")
                    .font(.headline).offset(x:3)
                Label(sourceTitle,systemImage:inputSymbol).font(.headline).offset(x:3,y:computerTop-heading)
                let current = wiring.routes()
                let proposed = wiring.routes(preview: preview, removing: overClose && close != nil ? hover : nil)
                ForEach(current, id: \.self) { route in
                    let removed = !proposed.contains(route) || (overClose && hover == route && close != nil)
                    cable(port(.computer(route.source), width), screenPort(route, width, preview: preview),
                          route.source.routeColor, connecting: waiting(route))
                        .opacity(removed || (selection?.touches(route) == false && preview == nil) ? 0.3 : 1)
                    if !waiting(route), let mode = displayMode?(route), dragging == nil {
                        let path = cablePath(port(.computer(route.source), width),screenPort(route,width))
                        Color.clear
                            .frame(width:width,height:box.size.height)
                            .contentShape(path.strokedPath(.init(lineWidth:22)))
                            .contextMenu { modeMenu(mode) }
                            .accessibilityLabel(route.source.routeName + " → " + route.screen.name)
                    }
                    if removed && close == nil && !waiting(route) {
                        changeBadge(route, adding: false, width: width, preview:preview)
                    }
                }
                if let route = preview, !current.contains(route) {
                    cable(port(.computer(route.source), width), screenPort(route, width, preview: preview),
                          route.source.routeColor, preview: true)
                    changeBadge(route, adding: true, width: width, preview:preview)
                } else if let dragging, target == nil {
                    cable(port(dragging, width), location, dragging.computerColor ?? .accentColor, preview: true)
                }
                // The fixed connection belongs to this cable, not the whole output.
                // Other inputs may still be connected to the same computer.
                ForEach(current, id: \.self) { route in
                    if let slot = devices?.slots[route.source], slot.pinned(to:route.screen.workstation) {
                        let label = localized("\(slot.name)与 MacBook Pro 固定连接，不能断开",
                                              "\(slot.name) is permanently connected to MacBook Pro")
                        Image(systemName:"lock.fill")
                            .font(.system(size:13,weight:.semibold))
                            .foregroundStyle(route.source.routeColor)
                            .frame(width:24,height:24)
                            .background(Circle().fill(surface))
                            .overlay(Circle().strokeBorder(route.source.routeColor,lineWidth:1.5))
                            .help(label)
                            .accessibilityLabel(label)
                            .allowsHitTesting(displayMode?(route) == nil)
                            .position(cableAnchor(route,width,fixed:true,preview:preview))
                    }
                }
                // A request can outlive selection, hover and even the open page.
                // Only actual sessions have a cancel action, never drag previews.
                if let hover, let close, !waiting(hover) {
                    if let mode = displayMode?(hover) {
                        closeButton(hover,close,width).contextMenu { modeMenu(mode) }
                    } else { closeButton(hover,close,width) }
                }
                ForEach(current.filter(waiting), id: \.self) { route in
                    if let cancel = actionForCable(route) {
                        closeButton(route,cancel,width)
                    }
                }
                ForEach(outputs, id: \.self) { tile(.screen($0), width, preview: preview) }
                ForEach(Self.computers, id: \.self) { tile(.computer($0), width, preview: preview) }
                HStack {
                    Text(cancelling ? "" : hint(target)).foregroundStyle(.secondary).lineLimit(2).minimumScaleFactor(0.85)
                    Spacer(minLength: 6)
                    if selection != nil || !note.isEmpty {
                        Button(localized("取消", "Cancel")) { selection = nil; note = "" }
                    } else if let remote = undoPresentation, sources[.windows] == remote, devices == nil {
                        Button { undoPresentation = nil; presentation.request(!sharedWindows) } label: {
                            Image(systemName:"arrow.uturn.backward")
                        }.disabled(presentation.changing).help(localized("撤销","Undo"))
                    } else if let undo {
                        Button(action: undo) { Label(localized("撤销", "Undo"), systemImage: "arrow.uturn.backward") }
                            .labelStyle(.iconOnly)
                            .help(localized("撤销", "Undo"))
                    }
                }.frame(width: width, height: 36).offset(y: footerTop)
            }
            .font(.callout)
            .frame(width: width, height: box.size.height, alignment: .topLeading)
            .coordinateSpace(name: board)
            .allowsHitTesting(devices != nil || !presentation.changing)
            .onContinuousHover(coordinateSpace: .local) { trackCable($0, width) }
            .onChange(of: inDrag) { _, active in
                if !active { dragging = nil; ignoreClick = false }
            }
            .onChange(of: outputs) { _, visible in
                if case .screen(let port) = selection, !visible.contains(port) { selection = nil }
                if case .screen(let port) = dragging, !visible.contains(port) { dragging = nil }
                hoveredNode = nil
                hover = nil
                overClose = false
            }
            .onChange(of: sources[.windows], initial:true) { _, source in
                undoPresentation = nil
                guard devices == nil else { return }
                presentation.error = ""
                if let source, source != .windows { presentation.request() }
            }
            .onChange(of: wiring.routes()) { _, _ in hover = nil; overClose = false; note = "" }
        }.frame(height: footerTop + 36)
    }
}
