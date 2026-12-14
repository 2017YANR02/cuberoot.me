import AppKit

// Keep native dragging for tabs, controls, selections and other app content.
// WindowServer may ignore synthetic drags even when the app gets the events.
// Only assist a still-stationary, identified standard window under the press.
final class MiniWindowDrag {
    private let window: AXUIElement
    private let start: CGPoint
    private let frame: CGRect
    private let edge: Edge
    private var firstMotion: TimeInterval?
    private var lastAdjustment: TimeInterval = 0
    private var assisting = false
    private var finished = false
    private let pid: pid_t
    private var previous: CGRect
    private var localRoot: AXUIElement?

    struct Edge: OptionSet {
        let rawValue: Int
        static let left = Edge(rawValue: 1), right = Edge(rawValue: 2)
        static let top = Edge(rawValue: 4), bottom = Edge(rawValue: 8)
        static func at(_ point: CGPoint, in rect: CGRect) -> Edge {
            guard rect.insetBy(dx: -4, dy: -4).contains(point) else { return [] }
            var result: Edge = []
            if abs(point.x - rect.minX) <= 4 { result.insert(.left) }
            if abs(point.x - rect.maxX) <= 4 { result.insert(.right) }
            if abs(point.y - rect.minY) <= 4 { result.insert(.top) }
            if abs(point.y - rect.maxY) <= 4 { result.insert(.bottom) }
            return result
        }
        var cursor: NSCursor? {
            guard !isEmpty else { return nil }
            if #available(macOS 15, *) {
                let position: NSCursor.FrameResizePosition
                switch self {
                case [.top,.left]: position = .topLeft
                case [.top,.right]: position = .topRight
                case [.bottom,.left]: position = .bottomLeft
                case [.bottom,.right]: position = .bottomRight
                case .left: position = .left
                case .right: position = .right
                case .top: position = .top
                default: position = .bottom
                }
                return .frameResize(position: position, directions: .all)
            }
            return isDisjoint(with: [.left,.right]) ? .resizeUpDown : .resizeLeftRight
        }
    }

    private static func read(_ item: AXUIElement, _ name: String) -> CFTypeRef? {
        var value: CFTypeRef?
        guard AXUIElementCopyAttributeValue(item,name as CFString,&value) == .success else { return nil }
        return value
    }
    private static func writable(_ window: AXUIElement, _ name: String) -> Bool {
        var value = DarwinBoolean(false)
        return AXUIElementIsAttributeSettable(window,name as CFString,&value) == .success && value.boolValue
    }
    private static func bounds(_ window: AXUIElement) -> CGRect? {
        var rect = CGRect.zero
        guard let origin = read(window,kAXPositionAttribute), CFGetTypeID(origin) == AXValueGetTypeID(),
              let size = read(window,kAXSizeAttribute), CFGetTypeID(size) == AXValueGetTypeID(),
              AXValueGetValue(origin as! AXValue,.cgPoint,&rect.origin),
              AXValueGetValue(size as! AXValue,.cgSize,&rect.size) else { return nil }
        return rect
    }
    private static func focusedWindow(in app: NSRunningApplication) -> (AXUIElement, AXUIElement)? {
        let root = AXUIElementCreateApplication(app.processIdentifier)
        AXUIElementSetMessagingTimeout(root,0.04)
        guard let raw = read(root,kAXFocusedWindowAttribute), CFGetTypeID(raw) == AXUIElementGetTypeID() else { return nil }
        let window = raw as! AXUIElement
        AXUIElementSetMessagingTimeout(window,0.04)
        return (root, window)
    }

    static func focusedWindowIsOn(_ display: CGRect) -> Bool {
        guard let app = NSWorkspace.shared.frontmostApplication, let (_, window) = focusedWindow(in: app),
              let rect = bounds(window), !rect.isEmpty else { return false }
        return display.contains(CGPoint(x: rect.midX, y: rect.midY))
    }

    // Consider only the frontmost window, never probe behind a dialog.
    static func candidate(_ point: CGPoint, edgeOnly: Bool = false, localTitleOnly: Bool = false) -> MiniWindowDrag? {
        guard let app = NSWorkspace.shared.frontmostApplication, let (root, window) = focusedWindow(in: app),
              let rect = bounds(window), rect.width > 120, rect.height > 60 else { return nil }
        let edge = Edge.at(point, in:rect)
        let title = edge.isEmpty && !edgeOnly && rect.contains(point) &&
            point.y < rect.minY + 37 && point.x > rect.minX + 82 && point.x < rect.maxX - 45
        if localTitleOnly {
            guard title, point.y >= rect.minY + 6,
                  read(window,kAXModalAttribute) as? Bool != true else { return nil }
        }
        guard !edge.isEmpty || title,
              read(window,kAXSubroleAttribute) as? String == kAXStandardWindowSubrole,
              read(window,"AXFullScreen") as? Bool != true,
              (read(window,"AXSheets") as? [AXUIElement] ?? []).isEmpty,
              writable(window,kAXPositionAttribute), edge.isEmpty || writable(window,kAXSizeAttribute) else { return nil }
        var hit: AXUIElement?
        let system = AXUIElementCreateSystemWide()
        AXUIElementSetMessagingTimeout(system,0.04)
        let p = CGPoint(x: min(max(point.x,rect.minX+1),rect.maxX-1),
                        y: min(max(point.y,rect.minY+1),rect.maxY-1))
        guard AXUIElementCopyElementAtPosition(system,Float(p.x),Float(p.y),&hit) == .success,
              let item = hit else { return nil }
        AXUIElementSetMessagingTimeout(item,0.04)
        guard CFEqual(window,item) || read(item,kAXWindowAttribute).map({CFEqual(window,$0)}) == true else { return nil }
        if title {
            let role = read(item,kAXRoleAttribute) as? String ?? ""
            let chrome = app.bundleIdentifier == "com.google.Chrome"
            if localTitleOnly {
                guard role == kAXWindowRole || role == "AXTitleBar" || role == "AXToolbar" ||
                      (chrome && role == "AXGroup" && read(item,kAXSubroleAttribute) as? String != "AXApplicationGroup") else { return nil }
            } else {
                guard role == kAXWindowRole || role == "AXTitleBar" ||
                      (chrome && ["AXGroup","AXTabGroup","AXToolbar"].contains(role)) else { return nil }
            }
        }
        let drag = MiniWindowDrag(window,app.processIdentifier,rect,point,edge)
        if localTitleOnly { drag.localRoot = root }
        return drag
    }

    private init(_ window: AXUIElement, _ pid: pid_t, _ frame: CGRect, _ point: CGPoint, _ edge: Edge) {
        self.window = window
        self.pid = pid
        self.frame = frame
        previous = frame
        start = point
        self.edge = edge
    }
    var cursor: NSCursor? { edge.cursor ?? (assisting ? .closedHand : nil) }

    func update(_ point: CGPoint, ending: Bool) {
        guard !finished else { return }
        let dx = (point.x - start.x).rounded(), dy = (point.y - start.y).rounded()
        let now = ProcessInfo.processInfo.systemUptime
        if !assisting {
            guard max(abs(dx),abs(dy)) >= 4 else { return }
            if firstMotion == nil { firstMotion = now }
            // Allow one display tick for a native drag. Never hold up the
            // first movement while waiting for a slow AX application.
            if localRoot != nil {
                guard !ending, now - (firstMotion ?? now) >= 0.045 else { return }
            } else if !ending && now - (firstMotion ?? now) < 1.0/60 { return }
        }
        guard ending || now - lastAdjustment >= 1.0/120 else { return }
        lastAdjustment = now
        // Native movement, focus changes or a concurrent local drag win.
        guard NSWorkspace.shared.frontmostApplication?.processIdentifier == pid,
              let actual = Self.bounds(window), actual == previous else { finished = true; return }
        var target = frame
        if edge.isEmpty {
            target = frame.offsetBy(dx: dx, dy: dy)
            if let localRoot {
                guard Self.read(localRoot, kAXFocusedWindowAttribute).map({ CFEqual($0, window) }) == true,
                      Self.read(window, "AXFullScreen") as? Bool != true else { finished = true; return }
                guard NSScreen.screens.contains(where: { screen in
                    guard let id = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? UInt32 else { return false }
                    let bounds = CGDisplayBounds(id)
                    return bounds.contains(point) && target.minY + 35 > bounds.minY && target.minY < bounds.maxY - 12
                }) else { return }
            }
        } else {
            if edge.contains(.left) { target.size.width -= dx }
            if edge.contains(.right) { target.size.width += dx }
            if edge.contains(.top) { target.size.height -= dy }
            if edge.contains(.bottom) { target.size.height += dy }
            target.size.width = max(120,target.width)
            target.size.height = max(60,target.height)
            guard let size = AXValueCreate(.cgSize,&target.size),
                  AXUIElementSetAttributeValue(window,kAXSizeAttribute as CFString,size) == .success,
                  let applied = Self.bounds(window) else { finished = true; return }
            if edge.contains(.left) { target.origin.x = frame.maxX - applied.width }
            if edge.contains(.top) { target.origin.y = frame.maxY - applied.height }
        }
        if target.origin != actual.origin, let origin = AXValueCreate(.cgPoint,&target.origin) {
            guard AXUIElementSetAttributeValue(window,kAXPositionAttribute as CFString,origin) == .success else { finished = true; return }
        }
        guard let applied = Self.bounds(window) else { finished = true; return }
        previous = applied
        assisting = true
    }
}
