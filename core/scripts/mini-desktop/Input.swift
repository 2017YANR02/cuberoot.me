import AppKit

// Keep the same Command ↔ Ctrl convention as the original Windows viewer.
enum WindowsKey {
    private static let inverse: [Int:Int] = {
        var keys = [Int:Int]()
        for vk in 1...254 {
            let code = Int(crossMacKeyCode(Int32(vk)))
            if code >= 0 && keys[code] == nil { keys[code] = vk }
        }
        return keys
    }()
    static func mapped(_ k: Int, phase: Int, flags: CGEventFlags) -> (code: Int, down: Bool)? {
        let code: Int, down: Bool
        switch k {
        case 55,54: code = 17; down = flags.contains(.maskCommand)
        case 56,60: code = 16; down = flags.contains(.maskShift)
        case 58,61: code = 18; down = flags.contains(.maskAlternate)
        case 59,62: code = 91; down = flags.contains(.maskControl)
        default:
            guard let mapped = inverse[k], phase != 2 else { return nil }
            code = mapped; down = phase == 1
        }
        return (code, down)
    }
}

// Per-device state so either keyboard can release its keys independently.
final class MiniInputSink {
    private let source = CGEventSource(stateID: .combinedSessionState)
    private var drag: MiniWindowDrag?
    private let inspection = DispatchQueue(label:"me.cuberoot.mini.window-hit",qos:.userInteractive)
    private var generation: UInt64 = 0
    private var motion: UInt64 = 0
    private var inspectingEdge = false
    private var sequence: Int64 = 0
    private var numbers = [Int:Int64]()
    private var clicks = [Int:Int64]()
    private var movedAt: TimeInterval?
    private var checkedEdge = false
    private var hover: NSCursor?
    private var previousCursor: Data?
    private var previousSpot: CGPoint?
    private var held = Set<CGKeyCode>()
    private var buttons = Set<Int>()
    private var last = CGPoint.zero
    private var scrollX = 0.0, scrollY = 0.0
    private let masks: CGEventFlags = [.maskShift, .maskControl, .maskAlternate, .maskCommand, .maskSecondaryFn, .maskAlphaShift]
    private(set) var bounds: CGRect
    var dragging: Bool { !buttons.isEmpty }

    func remap(to next: CGRect) {
        guard bounds != next else { return }
        // Keep held keyboard keys paired across a scale change. Discard
        // old edge hit tests and positions, which use the old point grid.
        generation &+= 1
        motion &+= 1
        drag = nil
        hover = nil
        previousCursor = nil
        previousSpot = nil
        movedAt = nil
        checkedEdge = false
        bounds = next
    }
    init(_ bounds: CGRect) { self.bounds = bounds }

    func clear() {
        generation &+= 1
        motion &+= 1
        drag = nil
        movedAt = nil
        hover = nil
        previousCursor = nil
        for button in buttons {
            let kind: CGEventType = button == 0 ? .leftMouseUp : button == 1 ? .rightMouseUp : .otherMouseUp
            let up = CGEvent(mouseEventSource: source, mouseType: kind, mouseCursorPosition: last,
                             mouseButton: CGMouseButton(rawValue: UInt32(button))!)
            up?.setIntegerValueField(.mouseEventNumber,value:numbers[button] ?? 0)
            up?.flags = []
            up?.post(tap: .cghidEventTap)
        }
        for key in held {
            let event = CGEvent(keyboardEventSource: source, virtualKey: key, keyDown: false)
            event?.flags = []
            event?.post(tap: .cghidEventTap)
        }
        numbers.removeAll()
        clicks.removeAll()
        buttons.removeAll()
        held.removeAll()
        scrollX = 0
        scrollY = 0
    }
    func accept(_ message: MiniInput, pointerTag:Int64? = nil, delta:CGPoint? = nil) {
        let flags = CGEventFlags(rawValue: message.flags).intersection(masks)
        let point = MiniWire.point(message, in: bounds)
        let event: CGEvent?
        switch message.action {
        case .move, .down, .up:
            let b = message.button
            guard (0...2).contains(b), let button = CGMouseButton(rawValue: UInt32(b)) else { return }
            let kind: CGEventType
            switch message.action {
            case .down:
                guard buttons.insert(b).inserted else { return }
                generation &+= 1
                drag = nil
                sequence = sequence % 32767 + 1
                numbers[b] = sequence
                clicks[b] = Int64(min(3,max(1,message.clicks)))
                if b == 0 && buttons.count == 1 && message.clicks == 1 &&
                    flags.intersection([.maskCommand,.maskControl,.maskShift,.maskAlternate]).isEmpty {
                    // Never wait for the other app to answer AX before posting
                    // the click. Late results cannot attach to a subsequent press.
                    let token = generation
                    let pid = NSWorkspace.shared.frontmostApplication?.processIdentifier
                    inspection.async { [weak self] in
                        guard let candidate = MiniWindowDrag.candidate(point) else { return }
                        DispatchQueue.main.async { [weak self] in
                            guard let self, self.generation == token, self.buttons == [0],
                                  NSWorkspace.shared.frontmostApplication?.processIdentifier == pid else { return }
                            self.drag = candidate
                        }
                    }
                }
                kind = [.leftMouseDown, .rightMouseDown, .otherMouseDown][b]
            case .up:
                guard buttons.remove(b) != nil else { return }
                kind = [.leftMouseUp, .rightMouseUp, .otherMouseUp][b]
            default:
                kind = buttons.contains(b) ? [.leftMouseDragged, .rightMouseDragged, .otherMouseDragged][b] : .mouseMoved
            }
            event = CGEvent(mouseEventSource: source, mouseType: kind, mouseCursorPosition: point, mouseButton: button)
            if let number = numbers[b] {
                event?.setIntegerValueField(.mouseEventNumber,value:number)
                event?.setIntegerValueField(.mouseEventClickState,value:clicks[b] ?? 1)
                event?.setDoubleValueField(.mouseEventPressure,value:message.action == .up ? 0 : 1)
            }
            if b == 0 && message.action == .up {
                drag?.update(point,ending:true)
            }
            if message.action == .up {
                generation &+= 1
                numbers[b] = nil
                clicks[b] = nil
                drag = nil
            }
            motion &+= 1
            movedAt = ProcessInfo.processInfo.systemUptime
            checkedEdge = false
            hover = nil
            if message.action == .move {
                event?.setIntegerValueField(.mouseEventDeltaX, value: Int64((delta?.x ?? (point.x-last.x)).rounded()))
                event?.setIntegerValueField(.mouseEventDeltaY, value: Int64((delta?.y ?? (point.y-last.y)).rounded()))
            }
            last = point
        case .scroll:
            scrollX += max(-4000, min(4000, message.dx))
            scrollY += max(-4000, min(4000, message.dy))
            let x = Int32(scrollX), y = Int32(scrollY)
            scrollX -= Double(x)
            scrollY -= Double(y)
            guard x != 0 || y != 0 else { return }
            event = CGEvent(scrollWheelEvent2Source: source, units: .pixel, wheelCount: 2, wheel1: y, wheel2: x, wheel3: 0)
            event?.location = point
        case .press, .release, .flags:
            guard message.key < 128 else { return }
            let down = message.action == .flags ? !held.contains(message.key) : message.action == .press
            if down { held.insert(message.key) }
            else if held.remove(message.key) == nil { return }
            event = CGEvent(keyboardEventSource: source, virtualKey: message.key, keyDown: down)
            if message.action == .flags { event?.type = .flagsChanged }
            if message.repeated { event?.setIntegerValueField(.keyboardEventAutorepeat, value: 1) }
        case .reset: clear(); return
        default: return
        }
        if let pointerTag { event?.setIntegerValueField(.eventSourceUserData,value:pointerTag) }
        event?.flags = flags
        event?.post(tap: .cghidEventTap)
        if message.action == .move && message.button == 0 {
            drag?.update(point,ending:false)
        }
    }

    // Main thread. Poll briefly after motion so AppKit has time to change
    // the cursor. Never block a continuous move on an accessibility query.
    func changedCursor() -> MiniCursor? {
        guard let movedAt else { return nil }
        let age = ProcessInfo.processInfo.systemUptime - movedAt
        guard age < 0.75 else { return nil }
        if !checkedEdge && !inspectingEdge && age > 0.045 && buttons.isEmpty {
            checkedEdge = true
            inspectingEdge = true
            let token = motion, point = last
            inspection.async { [weak self] in
                let candidate = MiniWindowDrag.candidate(point,edgeOnly:true)
                DispatchQueue.main.async { [weak self] in
                    guard let self else { return }
                    self.inspectingEdge = false
                    if self.motion == token { self.hover = candidate?.cursor }
                }
            }
        }
        // During a window gesture the shape is stable. Avoid serializing
        // AppKit cursor bitmaps on every main-runloop tick.
        if !buttons.isEmpty, drag != nil, previousCursor != nil, age < 0.035 { return nil }
        let cursor = drag?.cursor ?? hover ?? NSCursor.currentSystem ?? .arrow
        let image = cursor.image
        guard image.size.width > 0, image.size.height > 0, image.size.width <= 128, image.size.height <= 128,
              let bytes = image.tiffRepresentation, bytes != previousCursor || cursor.hotSpot != previousSpot,
              let bitmap = NSBitmapImageRep(data:bytes),
              let png = bitmap.representation(using:.png,properties:[:]), png.count < 90000 else { return nil }
        previousCursor = bytes
        previousSpot = cursor.hotSpot
        return MiniCursor(png:png,size:image.size,hotSpot:cursor.hotSpot)
    }
}


// Decode only foreground WinForms events from the paired receiver. The
// shortcut layout matches the third screen (Ctrl = Command, Alt = Option).
struct MiniReceiverEvents {
    private var keys = Set<UInt16>()
    private var button = 0
    private var x: Double?
    private var y = 0.0

    mutating func decode(_ line: String, includeModifiers: Bool = false) -> MiniInput? {
        if line == "r" { self = Self(); return MiniInput(action: .reset) }
        let fields = line.split(separator: " ")
        guard fields.count == 4 || fields.count == 6,
              let a = Int32(fields[1]), let b = Int32(fields[2]),
              let mods = Int(fields[fields.count == 6 ? 4 : 3]), (0...7).contains(mods) else { return nil }
        var flags = CGEventFlags()
        if mods & 1 != 0 { flags.insert(.maskShift) }
        if mods & 2 != 0 { flags.insert(.maskCommand) }
        if mods & 4 != 0 { flags.insert(.maskAlternate) }
        switch fields[0] {
        case "k" where fields.count == 4:
            guard (0...255).contains(a), b == 0 || b == 1 else { return nil }
            // The routed trackpad can be separate from this keyboard. Publish
            // modifier transitions even when there is no letter (e.g. Shift-click).
            if includeModifiers, (16...18).contains(a) {
                let code: UInt16 = [56,55,58][Int(a)-16] // Shift, Control → Command, Alt
                let down = (mods & (1 << (Int(a)-16))) != 0
                guard down != keys.contains(code) else { return nil }
                if down { keys.insert(code) } else { keys.remove(code) }
                return MiniInput(action:.flags,key:code,flags:flags.rawValue)
            }
            guard let code = UInt16(exactly: crossMacKeyCode(a)) else { return nil }
            if b == 0 && keys.remove(code) == nil { return nil }
            let repeated = b == 1 && !keys.insert(code).inserted
            return MiniInput(action: b == 1 ? .press : .release, key: code, flags: flags.rawValue, repeated: repeated)
        case "m" where fields.count == 6:
            guard (0..<1920).contains(a), (0..<1080).contains(b),
                  let type = Int(fields[3]), (0...4).contains(type),
                  let count = Int(fields[5]), (0...255).contains(count) else { return nil }
            let u = Double(a)/1919, v = Double(b)/1079
            x = u
            y = v
            if type != 0 { button = type >= 3 ? 1 : 0 }
            let action: MiniInput.Action = type == 0 ? .move : (type % 2 == 1 ? .down : .up)
            let event = MiniInput(action: action, x: u, y: v, button: button,
                                  clicks: min(3,max(1,count)), flags: flags.rawValue)
            if action == .up { button = 0 }
            return event
        case "w" where fields.count == 4:
            guard let x, (-32768...32768).contains(a), (-32768...32768).contains(b) else { return nil }
            return MiniInput(action: .scroll, x: x, y: y, dx: Double(b), dy: Double(a), flags: flags.rawValue)
        default: return nil
        }
    }
}
