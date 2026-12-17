import AppKit
import Carbon.HIToolbox
import IOKit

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
    static func convert(_ payload: String) -> String? {
        guard payload.hasPrefix("key ") else { return payload == "r" ? payload : nil }
        let parts = RouteWire.fields(payload)
        guard parts.count == 5, let k = Int(parts[1]), let f = UInt64(parts[3]) else { return nil }
        let flags = CGEventFlags(rawValue:f)
        let code: Int, down: Bool
        switch k {
        case 55,54: code = 17; down = flags.contains(.maskCommand)
        case 56,60: code = 16; down = flags.contains(.maskShift)
        case 58,61: code = 18; down = flags.contains(.maskAlternate)
        case 59,62: code = 91; down = flags.contains(.maskControl)
        default:
            guard let mapped = inverse[k], parts[2] != "2" else { return nil }
            code = mapped; down = parts[2] == "1"
        }
        return "k \(code) \(down ? 1 : 0)"
    }
}

// Identify the physical sender, never assume "last used mouse". Unknown events
// stay on this Mac, including injected and unidentifiable keyboard events.
struct RouteHardware {
    private var devices: [UInt64: RoutingSlot] = [:]
    private var internalIDs = Set<UInt64>()
    var available: [RoutingSlot] {
        RoutingSlot.allCases.filter { devices.values.contains($0) || (!internalIDs.isEmpty && ($0 == .bookPad || $0 == .bookKeys)) }
    }
    init() {
        for kind in ["IOHIDEventService", "IOHIDDevice"] {
            var iterator: io_iterator_t = 0
            guard IOServiceGetMatchingServices(kIOMainPortDefault, IOServiceMatching(kind), &iterator) == KERN_SUCCESS else { continue }
            defer { IOObjectRelease(iterator) }
            while true {
                let entry = IOIteratorNext(iterator)
                if entry == 0 { break }
                defer { IOObjectRelease(entry) }
                var id: UInt64 = 0
                guard IORegistryEntryGetRegistryEntryID(entry, &id) == KERN_SUCCESS,
                      let name = IORegistryEntryCreateCFProperty(entry, "Product" as CFString, kCFAllocatorDefault, 0)?.takeRetainedValue() as? String else { continue }
                let vendor = IORegistryEntryCreateCFProperty(entry, "VendorID" as CFString, kCFAllocatorDefault, 0)?.takeRetainedValue() as? Int
                if name == "Apple Internal Keyboard / Trackpad" { internalIDs.insert(id) }
                if name == "MX Master 4", vendor == 0x46D { devices[id] = .mxMouse }
                guard vendor == 0x4C || vendor == 0x5AC else { continue }
                if name.contains("Magic Keyboard") { devices[id] = .magicKeys }
                if name.contains("Magic Trackpad") { devices[id] = .magicPad }
                if name.contains("Magic Mouse") { devices[id] = .magicMouse }
            }
        }
    }

    // Field 87 and the underlying HID event are optional on some macOS builds.
    // Do not use a device-class fallback: two pointing devices may have different destinations.
    private typealias CopyHID = @convention(c) (CGEvent) -> Unmanaged<CFTypeRef>?
    private typealias Sender = @convention(c) (CFTypeRef) -> UInt64
    private static let copyHID = dlsym(UnsafeMutableRawPointer(bitPattern: -2), "CGEventCopyIOHIDEvent").map { unsafeBitCast($0, to: CopyHID.self) }
    private static let sender = dlsym(UnsafeMutableRawPointer(bitPattern: -2), "IOHIDEventGetSenderID").map { unsafeBitCast($0, to: Sender.self) }
    func slot(_ event: CGEvent, keyboard: Bool) -> RoutingSlot? {
        func find(_ id: UInt64) -> RoutingSlot? {
            if internalIDs.contains(id) { return keyboard ? .bookKeys : .bookPad }
            if let slot = devices[id], slot.keyboard == keyboard { return slot }
            return nil
        }
        if let field = CGEventField(rawValue: 87), let slot = find(UInt64(bitPattern: event.getIntegerValueField(field))) { return slot }
        if let hid = Self.copyHID?(event)?.takeRetainedValue(), let id = Self.sender?(hid) { return find(id) }
        return nil
    }
}

final class RouteInputSource {
    var hardware = RouteHardware()
    var send: ((RoutingSlot, String) -> Void)?
    var release: (() -> Void)?
    private var tap: CFMachPort?
    private var runSource: CFRunLoopSource?
    private var active = Set<RoutingSlot>()
    private var held: [RoutingSlot: Set<Int64>] = [:]
    private var buttons: [RoutingSlot: Set<Int64>] = [:]

    func begin(_ slot: RoutingSlot) -> Bool {
        guard AXIsProcessTrusted(), hardware.available.contains(slot) else { return false }
        if tap == nil {
            let events: [CGEventType] = [.keyDown, .keyUp, .flagsChanged, .mouseMoved, .leftMouseDragged, .rightMouseDragged,
                                         .otherMouseDragged, .scrollWheel, .leftMouseDown, .leftMouseUp,
                                         .rightMouseDown, .rightMouseUp, .otherMouseDown, .otherMouseUp]
            let mask = events.reduce(CGEventMask(0)) { $0 | (1 << $1.rawValue) }
            guard let port = CGEvent.tapCreate(tap: .cghidEventTap, place: .headInsertEventTap, options: .defaultTap,
                eventsOfInterest: mask, callback: { _, type, event, info in
                    let me = Unmanaged<RouteInputSource>.fromOpaque(info!).takeUnretainedValue()
                    return me.route(type, event) ? nil : Unmanaged.passUnretained(event)
                }, userInfo: Unmanaged.passUnretained(self).toOpaque()),
                let source = CFMachPortCreateRunLoopSource(nil, port, 0) else { return false }
            tap = port
            runSource = source
            CFRunLoopAddSource(CFRunLoopGetMain(), source, .commonModes)
            CGEvent.tapEnable(tap: port, enable: true)
        }
        active.insert(slot)
        return true
    }

    func end(_ slot: RoutingSlot) {
        active.remove(slot)
        held[slot] = nil
        buttons[slot] = nil
        guard active.isEmpty else { return }
        if let tap { CFMachPortInvalidate(tap); self.tap = nil }
        if let runSource { CFRunLoopRemoveSource(CFRunLoopGetMain(), runSource, .commonModes); self.runSource = nil }
    }

    private func bailOut() {
        active.removeAll()
        DispatchQueue.main.async { [weak self] in self?.release?() }
    }

    private func route(_ type: CGEventType, _ event: CGEvent) -> Bool {
        if type == .tapDisabledByTimeout || type == .tapDisabledByUserInput { bailOut(); return false }
        guard !active.isEmpty, event.getIntegerValueField(.eventSourceUnixProcessID) == 0 else { return false }
        if type == .keyDown && event.getIntegerValueField(.keyboardEventKeycode) == 53 && event.flags.contains(.maskControl) {
            bailOut()
            return true
        }
        let key = type == .keyDown || type == .keyUp || type == .flagsChanged
        guard let slot = hardware.slot(event, keyboard: key), active.contains(slot) else { return false }
        if IsSecureEventInputEnabled() { bailOut(); return false }
        if key {
            let k = event.getIntegerValueField(.keyboardEventKeycode)
            guard (0..<128).contains(k) else { return false }
            let repeatKey = event.getIntegerValueField(.keyboardEventAutorepeat) != 0
            if type == .keyUp {
                guard held[slot]?.remove(k) != nil else { return false }
            } else if type == .flagsChanged && held[slot]?.contains(k) == true {
                held[slot]?.remove(k)
            } else {
                if repeatKey && held[slot]?.contains(k) != true { return false }
                held[slot, default: []].insert(k)
            }
            let phase = type == .keyUp ? 0 : type == .flagsChanged ? 2 : 1
            send?(slot, "key \(k) \(phase) \(event.flags.rawValue) \(repeatKey ? 1 : 0)")
        } else if type == .scrollWheel {
            send?(slot, "w \(event.getIntegerValueField(.scrollWheelEventPointDeltaAxis2)) \(event.getIntegerValueField(.scrollWheelEventPointDeltaAxis1))")
        } else if [.mouseMoved, .leftMouseDragged, .rightMouseDragged, .otherMouseDragged].contains(type) {
            if type != .mouseMoved && buttons[slot]?.isEmpty != false { return false }
            let x = event.getIntegerValueField(.mouseEventDeltaX), y = event.getIntegerValueField(.mouseEventDeltaY)
            if x != 0 || y != 0 { send?(slot, "m \(x) \(y)") }
        } else {
            let button = event.getIntegerValueField(.mouseEventButtonNumber)
            guard (0...2).contains(button) else { return false }
            let down = type == .leftMouseDown || type == .rightMouseDown || type == .otherMouseDown
            if down { buttons[slot, default: []].insert(button) }
            else if buttons[slot]?.remove(button) == nil { return false }
            send?(slot, "b \(button) \(down ? 1 : 0) \(max(1, min(3, event.getIntegerValueField(.mouseEventClickState))))")
        }
        return true
    }
}

// Relative motion can cross any of the target's physical or virtual displays.
// Reuse the viewer's native drag, keyboard mapping, and paired button release.
final class RouteInputSink {
    private var windows = MiniReceiverEvents()
    private let sink = MiniInputSink(.zero)
    private var lastPoint: CGPoint?
    private var lastMotion: TimeInterval = 0
    private var held = Set<Int>()
    private(set) var flags: UInt64 = 0
    func clear() {
        sink.clear()
        windows = MiniReceiverEvents()
        lastPoint = nil
        held.removeAll()
        flags = 0
    }

    func consume(_ slot: RoutingSlot, _ text: String, flags otherFlags: UInt64) {
        guard AXIsProcessTrusted() else { clear(); return }
        if text == "r" { clear(); return }
        let fields = RouteWire.fields(text)
        guard fields.count >= 3, fields.count <= 5 else { return }
        if slot.keyboard {
            if slot == .winKeys {
                if fields[0] == "k", let message = windows.decode(text) {
                    flags = message.flags
                    sink.accept(message)
                }
            } else if fields.count == 5, fields[0] == "key", let code = UInt16(fields[1]), code < 128,
                      let phase = Int(fields[2]), (0...2).contains(phase), let mods = UInt64(fields[3]) {
                flags = mods
                sink.accept(MiniInput(action: phase == 2 ? .flags : (phase == 1 ? .press : .release),
                                      key: code, flags: mods, repeated: fields[4] == "1"))
            }
            return
        }
        guard !slot.audio, let a = Int32(fields[1]), let b = Int32(fields[2]),
              (-16384...16384).contains(a), (-16384...16384).contains(b) else { return }
        let frames = NSScreen.screens.compactMap { screen -> CGRect? in
            guard let n = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? UInt32 else { return nil }
            return CGDisplayBounds(n)
        }
        guard let area = frames.reduce(CGRect.null, { $0.union($1) }).nonEmpty else { return }
        sink.remap(to: area)
        let now = ProcessInfo.processInfo.systemUptime
        var point = (now - lastMotion < 0.08 || !held.isEmpty ? lastPoint : nil) ?? CGEvent(source: nil)?.location ?? area.origin
        var input = MiniInput(action: .move, flags: otherFlags)
        switch fields[0] {
        case "m":
            point.x += CGFloat(a)
            point.y += CGFloat(b)
            if !frames.contains(where: { $0.contains(point) }) {
                let candidates = frames.map { CGPoint(x: min(max(point.x,$0.minX),$0.maxX-1), y: min(max(point.y,$0.minY),$0.maxY-1)) }
                point = candidates.min { hypot($0.x - point.x,$0.y - point.y) < hypot($1.x - point.x,$1.y - point.y) } ?? point
            }
            input.button = held.min() ?? 0
        case "w": input.action = .scroll; input.dx = Double(a); input.dy = Double(b)
        case "b":
            guard fields.count == 4, (0...2).contains(a), b == 0 || b == 1,
                  let count = Int(fields[3]), (1...3).contains(count) else { return }
            input.action = b == 1 ? .down : .up
            input.button = Int(a)
            input.clicks = count
            if b == 1 { held.insert(Int(a)) } else { held.remove(Int(a)) }
        default: return
        }
        lastPoint = point
        lastMotion = now
        input.x = (point.x-area.minX) / max(1,area.width-1)
        input.y = (point.y-area.minY) / max(1,area.height-1)
        sink.accept(input)
    }
}

private extension CGRect {
    var nonEmpty: CGRect? { isEmpty ? nil : self }
}
