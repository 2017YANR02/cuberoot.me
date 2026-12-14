import AppKit
import CoreImage
import SwiftUI

enum DesktopComputer: CaseIterable {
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

    private static func photo(_ name: String, fallback: String) -> Image {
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
    case windows, studio, builtIn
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
private struct PanelPhoto: View {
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

    var body: some View {
        Group {
            switch screen {
            case .windows: Self.alienware.resizable().interpolation(.high).frame(width: 60, height: 37)
            case .studio: Self.studio.resizable().interpolation(.high).frame(width: 58, height: 50)
            case .builtIn: Self.macBook.resizable().interpolation(.high).frame(width: 60, height: 40)
            }
        }
        .frame(width: 64, height: 52)
        .accessibilityHidden(true).allowsHitTesting(false)
    }
}

struct DisplayRoute: Equatable {
    let source: DesktopComputer
    let screen: DesktopScreen
}

struct DesktopDeviceMap: View {
    private enum Node: Hashable {
        case computer(DesktopComputer)
        case screen(DesktopScreen)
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
            case .screen(let screen): return screen.name
            }
        }
        func pair(_ other: Node) -> DisplayRoute? {
            switch (self, other) {
            case (.computer(let source), .screen(let target)), (.screen(let target), .computer(let source)):
                return DisplayRoute(source: source, screen: target)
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
    private static let computers: [DesktopComputer] = [.windows, .mini, .book]
    private let columnGap: CGFloat = 12
    private let rowHeight: CGFloat = 106
    private let heading: CGFloat = 28
    private let bend: CGFloat = 0.52
    private let cableHeight: CGFloat = 104
    private var computerTop: CGFloat { heading + rowHeight + cableHeight }
    private var footerTop: CGFloat { computerTop + rowHeight + 12 }
    private var surface: Color { Color(nsColor: .windowBackgroundColor) }

    private func rect(_ node: Node, _ width: CGFloat) -> CGRect {
        let index: Int
        switch node {
        case .computer(let pc): index = Self.computers.firstIndex(of: pc) ?? 0
        case .screen(let screen): index = DesktopScreen.allCases.firstIndex(of: screen) ?? 0
        }
        let columnWidth = max(0, (width - 2 * columnGap) / 3)
        return CGRect(x: CGFloat(index) * (columnWidth + columnGap),
                      y: node.source ? computerTop : heading,
                      width: columnWidth, height: rowHeight)
    }

    private func port(_ node: Node, _ width: CGFloat) -> CGPoint {
        let box = rect(node, width)
        return CGPoint(x: box.midX, y: node.source ? box.minY : box.maxY)
    }

    private func hit(_ from: Node, _ point: CGPoint, _ width: CGFloat) -> Node? {
        let targets = from.source ? DesktopScreen.allCases.map(Node.screen) : Self.computers.map(Node.computer)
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
        if note.isEmpty { connect(link) }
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

    private func cable(_ a: CGPoint, _ b: CGPoint, _ color: Color, preview: Bool = false) -> some View {
        let path = cablePath(a, b)
        return ZStack {
            path.stroke(surface, lineWidth: 7)
            path.stroke(color, style: StrokeStyle(lineWidth: 3, lineCap: .round, dash: preview ? [5,6] : []))
        }.allowsHitTesting(false).accessibilityHidden(true)
    }

    // Keep the control close to its screen, before two paths can cross.
    // The anchor follows the same cubic Bézier as the cable, measured from the top.
    private func cableAnchor(_ route: DisplayRoute, _ width: CGFloat) -> CGPoint {
        let top = port(.screen(route.screen), width)
        let bottom = port(.computer(route.source), width)
        let t: CGFloat = 0.25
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
        if let hover {
            let center = cableAnchor(hover, width)
            let distance = hypot(point.x - center.x, point.y - center.y)
            if distance <= 19 {
                if overClose != (distance <= 16) { overClose = distance <= 16 }
                return
            }
        }
        if overClose { overClose = false }
        for screen in DesktopScreen.allCases.reversed() {
            guard let source = sources[screen] else { continue }
            let route = DisplayRoute(source: source, screen: screen)
            let path = cablePath(port(.computer(source), width), port(.screen(screen), width))
            guard path.strokedPath(.init(lineWidth: 24)).contains(point), disconnect(route) != nil else { continue }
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
        let color: Color = overClose ? .red : route.source.routeColor
        return Button {
            selection = nil
            hover = nil
            overClose = false
            note = action.perform() ?? ""
        } label: {
            Image(systemName: "xmark")
                .font(.system(size: 11, weight: .bold))
                .foregroundStyle(overClose ? Color.white : Color.primary)
                .frame(width: 24, height: 24)
                .background(Circle().fill(overClose ? color : surface))
                .overlay(Circle().strokeBorder(color, lineWidth: 2))
                .frame(width: 32, height: 32)
                .contentShape(Circle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(blocked(action.fallback) ?? action.label)
        .position(cableAnchor(route, width))
    }

    private func changeBadge(_ route: DisplayRoute, adding: Bool, width: CGFloat) -> some View {
        Image(systemName: adding ? "plus" : "minus")
            .font(.system(size: 11, weight: .bold))
            .foregroundStyle(adding ? route.source.routeColor : Color.red)
            .frame(width: 20, height: 20)
            .background(Circle().fill(surface))
            .overlay(Circle().strokeBorder(adding ? route.source.routeColor : .red, lineWidth: 1.5))
            .position(cableAnchor(route, width))
            .allowsHitTesting(false).accessibilityHidden(true)
    }

    private func tile(_ node: Node, _ width: CGFloat, preview: DisplayRoute?) -> some View {
        let frame = rect(node, width)
        let origin = dragging ?? selection
        let candidate = origin?.pair(node)
        let reason = candidate.flatMap(blocked)
        let highlighted: Bool
        if let preview {
            highlighted = node == .screen(preview.screen) || node == .computer(preview.source)
        } else {
            highlighted = node == origin
        }
        let outline = preview?.source.routeColor ?? origin?.computerColor ?? Color.accentColor
        let dimmed = preview == nil && (reason != nil || (origin != nil && node != origin && origin?.source == node.source))
        let tint: Color
        let caption: String
        let connected: Bool
        switch node {
        case .computer(let pc):
            let count = sources.values.filter { $0 == pc }.count
            connected = preview?.source == pc || sources.contains { $0.key != preview?.screen && $0.value == pc }
            caption = count > 0 ? localized("使用 \(count) 块屏幕", count == 1 ? "1 display" : "\(count) displays") : localized("未使用屏幕", "No displays")
            tint = pc.routeColor
        case .screen(let screen):
            let source = preview?.screen == screen ? preview?.source : sources[screen]
            connected = source != nil
            caption = detail(screen)
            tint = source?.routeColor ?? .secondary
        }
        let shape = RoundedRectangle(cornerRadius: 13, style: .continuous)
        return Button { choose(node) } label: {
            VStack(spacing: 6) {
                Group {
                    switch node {
                    case .computer(let pc):
                        ComputerPhoto(computer: pc).frame(width: 94, height: 62)
                    case .screen(let screen):
                        PanelPhoto(screen: screen).scaleEffect(1.12)
                    }
                }.frame(height: 60)
                Text(node.label).font(.headline).lineLimit(1).minimumScaleFactor(0.8)
            }
            .padding(.horizontal, 8)
            .frame(width: frame.width, height: frame.height)
            .background(shape.fill(Color.primary.opacity(scheme == .dark ? 0.055 : 0.035)))
            .overlay(shape.strokeBorder(highlighted ? outline : Color.primary.opacity(0.1), lineWidth: highlighted ? 2 : 1))
            .overlay(alignment: node.source ? .top : .bottom) {
                Circle().fill(connected ? tint : surface).frame(width: 11, height: 11)
                    .overlay(Circle().strokeBorder(tint, lineWidth: 2))
                    .background(Circle().fill(surface).padding(-3))
                    .offset(y: node.source ? -5.5 : 5.5)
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
        .help(reason ?? (highlighted ? "" : caption))
        .accessibilityLabel(node.label + ", " + caption)
        .accessibilityAddTraits(highlighted ? .isSelected : [])
        .position(x: frame.midX, y: frame.midY)
    }

    private func hint(_ candidate: DisplayRoute?) -> String {
        if let route = candidate {
            if let reason = blocked(route) { return reason }
            if sources[route.screen] == route.source {
                return localized("\(route.screen.name) 已连接 \(route.source.routeName)", "\(route.screen.name) already shows \(route.source.routeName)")
            }
            return ""
        }
        if let start = dragging ?? selection {
            return start.source ? localized("选择屏幕", "Choose a display") : localized("选择电脑", "Choose a computer")
        }
        return note.isEmpty ? summary : note
    }

    var body: some View {
        GeometryReader { box in
            let width = box.size.width
            let connecting = candidate(width)
            let close = dragging == nil && connecting == nil ? hover.flatMap(disconnect) : nil
            let target = overClose ? close?.fallback ?? connecting : connecting
            let preview = target.flatMap { blocked($0) == nil ? $0 : nil }
            ZStack(alignment: .topLeading) {
                Text(localized("屏幕", "Displays")).offset(x: 3)
                Text(localized("电脑", "Computers")).offset(x: 3, y: computerTop - heading)
                ForEach(DesktopScreen.allCases, id: \.self) { screen in
                    if let source = sources[screen] {
                        let replaced = preview?.screen == screen && preview?.source != source
                        cable(port(.computer(source),width), port(.screen(screen),width), source.routeColor)
                            .opacity(replaced ? 0.3 : 1)
                    }
                }
                if let route = preview, sources[route.screen] != route.source {
                    cable(port(.computer(route.source), width), port(.screen(route.screen), width),
                          route.source.routeColor, preview: true)
                    // The close control already marks the outgoing cable.
                    if close == nil, let old = sources[route.screen] {
                        changeBadge(DisplayRoute(source: old, screen: route.screen), adding: false, width: width)
                    }
                    changeBadge(route, adding: true, width: width)
                } else if let dragging, target == nil {
                    cable(port(dragging, width), location, dragging.computerColor ?? .accentColor, preview: true)
                }
                // Keep the button mounted and clickable above its own preview.
                if let hover, let close {
                    closeButton(hover, close, width)
                }
                ForEach(DesktopScreen.allCases, id: \.self) { tile(.screen($0), width, preview: preview) }
                ForEach(Self.computers, id: \.self) { tile(.computer($0), width, preview: preview) }
                HStack {
                    Text(hint(target)).foregroundStyle(.secondary).lineLimit(2).minimumScaleFactor(0.85)
                    Spacer(minLength: 6)
                    if selection != nil || !note.isEmpty {
                        Button(localized("取消", "Cancel")) { selection = nil; note = "" }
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
            .onContinuousHover(coordinateSpace: .local) { trackCable($0, width) }
            .onChange(of: inDrag) { _, active in
                if !active { dragging = nil; ignoreClick = false }
            }
            .onChange(of: sources) { _, _ in hover = nil; overClose = false; note = "" }
        }.frame(height: footerTop + 36)
    }
}
