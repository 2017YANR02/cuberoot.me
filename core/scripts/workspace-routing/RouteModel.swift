import Foundation
import CoreGraphics

enum RoutingSlot: String, Codable, CaseIterable, Identifiable {
    case magicKeys, magicMouse, magicPad, bookKeys, bookPad, mxMouse, winKeys, winPad, phone
    case bookAudio, miniAudio, winAudio
    var id: String { rawValue }
    var keyboard: Bool { self == .magicKeys || self == .bookKeys || self == .winKeys }
    var canRoam: Bool { [.mxMouse,.magicMouse,.magicPad,.bookPad].contains(self) }
    var builtIn: Bool { self == .bookKeys || self == .bookPad }
    var canShare: Bool { canRoam || builtIn }
    var pair: [Self]? {
        switch self {
        case .bookKeys,.bookPad: return [.bookPad,.bookKeys]
        case .winKeys,.winPad: return [.winPad,.winKeys]
        default: return nil
        }
    }
    static let wireless: [Self] = [.magicPad,.magicMouse,.magicKeys]
    func pinned(to host: DesktopComputer) -> Bool { pair != nil && host == computer }
    var audio: Bool { self == .bookAudio || self == .miniAudio || self == .winAudio }
    var computer: DesktopComputer {
        switch self {
        case .bookAudio, .bookKeys, .bookPad, .mxMouse, .phone: return .book
        case .miniAudio, .magicKeys, .magicMouse, .magicPad: return .mini
        case .winAudio, .winKeys, .winPad: return .windows
        }
    }
    static func sound(_ computer: DesktopComputer) -> RoutingSlot {
        switch computer {
        case .book: return .bookAudio
        case .mini: return .miniAudio
        case .windows: return .winAudio
        }
    }
    var name: String {
        switch self {
        case .magicKeys: return localized("妙控键盘", "Magic Keyboard")
        case .magicMouse: return localized("妙控鼠标", "Magic Mouse")
        case .magicPad: return localized("妙控板", "Magic Trackpad")
        case .winKeys: return localized("Windows 键盘", "Windows Keyboard")
        case .bookKeys: return localized("MacBook Pro 键盘", "MacBook Pro Keyboard")
        case .winPad: return localized("Windows 触控板", "Windows Touchpad")
        case .bookPad: return localized("MacBook Pro 触控板", "MacBook Pro Trackpad")
        case .mxMouse: return "MX Master 4"
        case .phone: return "iPhone / iPad"
        default: return computer.routeName
        }
    }
}

struct RouteSpeaker: Codable, Equatable, Identifiable {
    var id: String
    var name: String
}

struct RouteInventory: Codable, Equatable {
    var inputs: [RoutingSlot]
    var speakers: [RouteSpeaker]
    var standard: String
    var unlocked: Bool
    var accessible: Bool
    var miniSurface: Bool?
    var windowsSurface: Bool?
    var viewer = false
    // The foreground viewer can already forward local input without a manual route.
    var viewerInput: DesktopComputer?
    var studio = false
    var automatic = false
    var paused = false
    var allowWithBook = false
    var mirror = false
    var windowsInput = false
    var miniPhase = ""
}

struct DesktopPointerStatus: Decodable {
    let phase: String
    let pointer: String
    let time: Double
    private static let url = FileManager.default.homeDirectoryForCurrentUser
        .appendingPathComponent("Library/Application Support/CubeRoot Devices/status.json")
    static var current: Self? {
        guard let data = try? Data(contentsOf:url) else { return nil }
        return try? JSONDecoder().decode(Self.self,from:data)
    }
    var available: Bool {
        phase == "off" && abs(Date().timeIntervalSince1970-time)<3 &&
            ["left","right","top","bottom","remote"].contains(pointer)
    }
    func ownsKeyboard(at now: Double) -> Bool {
        phase == "off" && pointer == "remote" && (0..<1.15).contains(now-time)
    }
}

struct RouteSelection: Codable, Equatable {
    var slot: RoutingSlot
    var source: DesktopComputer
    var target: DesktopComputer
    var speaker: String = "-"
    // The Pro hosts the shared desktop, including the Mini viewer and CROSS.
    // A single input stream reaches that desktop, never a copy per screen.
    var screens: Set<DesktopComputer>?
    var destinations: Set<DesktopComputer> {
        let hosts = screens ?? [target]
        return slot.builtIn ? hosts.union([.book]) : hosts
    }
    // Old scenes could pin the built-in devices exclusively to a remote.
    // Keep the existing Windows key channel, gated by pointer ownership.
    // Mini receives keys through its focused desktop window.
    var preservingBook: Self {
        guard slot.builtIn, source == .book else { return self }
        let hosts = destinations
        let endpoint: DesktopComputer = slot == .bookKeys && hosts.contains(.windows) ? .windows : .book
        return Self(slot:slot,source:.book,target:endpoint,screens:hosts.count > 1 ? hosts : nil)
    }
}

struct RouteSession: Codable, Equatable {
    var choice: RouteSelection
    var token: String
    var ready = false
    var batch: String?
    var command: String {
        "open \(token) \(choice.slot.rawValue) \(choice.source.rawValue) \(choice.target.rawValue) \(choice.speaker)"
    }
}

struct RoutingGraph: Codable, Equatable {
    var nodes: [String: RouteInventory] = [:]
    var sessions: [String: RouteSession] = [:]
    // A follow link is live only for the explicitly selected pointer session.
    var followPointer: RoutingSlot?
    func canFollow(_ slot: RoutingSlot) -> Bool {
        guard [.mxMouse,.magicMouse,.magicPad].contains(slot), source(.magicKeys) == .mini,
              self[.mini]?.unlocked == true, self[.mini]?.accessible == true,
              let pointer=self[slot],pointer.ready,pointer.choice.screens != nil else {return false}
        return pointer.choice.target == .book
    }
    func followChoice(token:String, host:DesktopComputer) -> RouteSelection? {
        guard let slot=followPointer, canFollow(slot), let pointer=self[slot],pointer.token==token,
              pointer.choice.destinations.contains(host), target(.magicKeys) != host,
              let choice=inputChoice(.magicKeys,to:host), problem(choice)==nil else {return nil}
        return choice
    }
    // Built-in devices always change together, including requests from an older workbench.
    func linked(_ requested: RouteSelection) -> [RouteSelection] {
        guard let pair=requested.slot.pair else { return [requested] }
        return pair.map { slot in
            var choice=requested
            choice.slot=slot
            return choice.preservingBook
        }
    }
    func plan(_ requests:[RouteSelection]) -> [RouteSelection] {
        var seen=Set<RoutingSlot>()
        return requests.flatMap(linked).filter {seen.insert($0.slot).inserted}
    }
    // Before grouping, a scene could store two unrelated destinations.
    func scenePair(_ slot:RoutingSlot, records:[RouteSelection]) -> [RouteSelection] {
        guard let pair=slot.pair else {return []}
        let saved=records.filter {pair.contains($0.slot) && $0.source == slot.computer}
        guard !saved.isEmpty else {return []}
        let hosts=Set(saved.flatMap(\.destinations)).subtracting([slot.computer])
        let choice=slot.builtIn ? sharedChoice(slot,screens:hosts.union([.book])) :
            inputChoice(slot,to:hosts.count == 1 ? hosts.first! : .windows)
        return choice.map(linked) ?? []
    }
    func groupProblem(_ choices:[RouteSelection]) -> String? {
        var next=self
        for choice in choices {next[choice.slot]=nil}
        for choice in choices {
            if let reason=next.problem(choice) {return reason}
            if choice.source != choice.target || choice.screens != nil {
                next[choice.slot]=RouteSession(choice:choice,token:"preview")
            }
        }
        return nil
    }
    func snapshot(_ slot:RoutingSlot) -> RouteSelection? {
        if let choice=self[slot]?.choice {return choice}
        guard let source=source(slot) else {return nil}
        return RouteSelection(slot:slot,source:source,target:source)
    }
    // An entire wireless set can move to one host. Individual pointers can
    // additionally roam across several hosts using the existing desktop.
    func edit(_ slots:[RoutingSlot], host:DesktopComputer) -> [RouteSelection]? {
        guard let slot=slots.first, source(slot) != nil else {return nil}
        if slots == RoutingSlot.wireless {
            let choices=slots.compactMap {inputChoice($0,to:host)}
            return choices.count == slots.count ? choices : nil
        }
        let next:RouteSelection?
        if slot.pinned(to:host) || (!slot.canShare && target(slot)==host) {
            next=inputChoice(slot,to:slot.computer)
        } else if slot.canShare && destinations(slot).contains(host) {
            next=removing(slot,from:host)
        } else {
            next=adding(slot,to:host)
        }
        guard let next else {return nil}
        return linked(next)
    }
    subscript(_ node: DesktopComputer) -> RouteInventory? {
        get { nodes[node.rawValue] }
        set { nodes[node.rawValue] = newValue }
    }
    subscript(_ slot: RoutingSlot) -> RouteSession? {
        get { sessions[slot.rawValue] }
        set { sessions[slot.rawValue] = newValue }
    }
    func source(_ slot: RoutingSlot) -> DesktopComputer? {
        if slot.builtIn { return self[.book]?.inputs.contains(slot) == true ? .book : nil }
        let hosts = DesktopComputer.allCases.filter { self[$0]?.inputs.contains(slot) == true }
        return hosts.count == 1 ? hosts.first : nil
    }
    func fallback(_ slot: RoutingSlot) -> DesktopComputer? {
        guard let host = source(slot) else { return nil }
        if (slot == .winKeys || slot == .winPad), let viewer = self[host]?.viewerInput { return viewer }
        return host
    }
    func target(_ slot: RoutingSlot) -> DesktopComputer? {
        self[slot]?.choice.target ?? fallback(slot)
    }
    var usesMiniSurface: Bool {
        sessions.values.contains { $0.ready && $0.choice.screens?.contains(.mini) == true }
    }
    var hasMiniPointer: Bool {
        sessions.values.contains { $0.ready && $0.choice.slot.canRoam && $0.choice.screens?.contains(.mini) == true }
    }
    func waiting(_ slot: RoutingSlot,on host:DesktopComputer) -> Bool {
        if slot.pinned(to:host) { return false }
        guard let session=self[slot] else {return false}
        if !session.ready {return true}
        guard session.choice.screens != nil else {return false}
        if host == .mini {return self[.book]?.miniSurface != true}
        if host == .windows {return self[.book]?.windowsSurface != true}
        return false
    }
    func destinations(_ slot: RoutingSlot) -> Set<DesktopComputer> {
        if let choice=self[slot]?.choice { return choice.destinations }
        if slot.builtIn { return [.book] }
        return Set(fallback(slot).map { [$0] } ?? [])
    }
    func sharedChoice(_ slot: RoutingSlot, screens: Set<DesktopComputer>) -> RouteSelection? {
        guard slot.canShare, let host=source(slot), !screens.isEmpty else { return nil }
        if slot.builtIn {
            return RouteSelection(slot:slot,source:host,target:.book,screens:screens).preservingBook
        }
        if screens.count==1 { return RouteSelection(slot:slot,source:host,target:screens.first!) }
        // Both remote surfaces are reached through the Pro desktop.
        return RouteSelection(slot:slot,source:host,target:.book,screens:screens.union([.book]))
    }
    func adding(_ slot: RoutingSlot, to host: DesktopComputer) -> RouteSelection? {
        if !slot.canShare { return inputChoice(slot,to:host) }
        return sharedChoice(slot,screens:destinations(slot).union([host]))
    }
    func removing(_ slot: RoutingSlot, from host: DesktopComputer) -> RouteSelection? {
        let existing=destinations(slot)
        guard !slot.pinned(to:host), existing.contains(host),
              let next=sharedChoice(slot,screens:existing.subtracting([host])),
              next.destinations != existing else {return nil}
        return next
    }
    // Selecting the display's own input path releases an override, rather than
    // sending the same device twice. Keep the protocol's local reset explicit.
    func inputChoice(_ slot: RoutingSlot, to target: DesktopComputer) -> RouteSelection? {
        guard !slot.audio, let host = source(slot) else { return nil }
        return RouteSelection(slot:slot,source:host,target:target == fallback(slot) ? host : target).preservingBook
    }
    func inputProblem(_ slot: RoutingSlot, to target: DesktopComputer) -> String? {
        guard let choice = inputChoice(slot,to:target) else { return "offline" }
        if target == choice.source && target != fallback(slot) { return "viewer" }
        return problem(choice)
    }
    func problem(_ choice: RouteSelection) -> String? {
        guard choice == choice.preservingBook else { return "input" }
        guard source(choice.slot) == choice.source, let from = self[choice.source],
              let to = self[choice.target] else { return "offline" }
        if let screens=choice.screens {
            guard choice.slot.canShare, screens.count>=2, screens.contains(.book),
                  choice.target == .book || choice.slot == .bookKeys,
                  choice.source != .windows else {return "input"}
            for host in screens.union([choice.source]) {
                guard let info=self[host] else {return "offline"}
                if !info.unlocked {return "locked"}
                if !info.accessible {return "access-" + host.rawValue}
            }
            if screens.contains(.windows) {
                if self[.windows]?.viewer == true {return "viewer"}
                if sessions.values.contains(where: { !$0.choice.slot.audio && $0.choice.source == .windows }) {return "input-loop"}
            }
            return nil
        }
        if choice.target == choice.source && !choice.slot.audio { return nil }
        guard from.unlocked && to.unlocked else { return "locked" }
        if choice.slot.audio {
            guard !to.speakers.isEmpty, choice.speaker == "-" || to.speakers.contains(where: { $0.id == choice.speaker }) else { return "speaker" }
            if choice.source == .windows && choice.target == .windows && choice.speaker != "-" { return "windows-output" }
            // WASAPI loopback captures every application, including this player.
            if choice.target != choice.source && sessions.values.contains(where: {
                let other = $0.choice
                return other.slot != choice.slot && other.slot.audio &&
                    ((choice.source == .windows && other.target == .windows) ||
                     (choice.target == .windows && other.source == .windows))
            }) { return "loop" }
        } else {
            if !from.accessible && choice.slot != .phone { return "access-" + choice.source.rawValue }
            if !to.accessible { return "access-" + choice.target.rawValue }
            if choice.target == .windows && to.viewer { return "viewer" }
            // Windows sends only from its foreground control window. Injecting
            // into that same window would feed input straight back to a Mac.
            if sessions.values.contains(where: {
                let other = $0.choice
                return !other.slot.audio && other.slot != choice.slot &&
                    ((choice.source == .windows && other.destinations.contains(.windows)) ||
                     (choice.target == .windows && other.source == .windows))
            }) { return "input-loop" }
        }
        return nil
    }
}

extension Encodable {
    fileprivate func encodedLine() -> String {
        (try? JSONEncoder().encode(self).base64EncodedString()) ?? ""
    }
}
enum RouteWire {
    static func encode(_ item: some Encodable) -> String { item.encodedLine() }
    static func decode<T: Decodable>(_ text: String) -> T? {
        guard let data = Data(base64Encoded: text) else { return nil }
        return try? JSONDecoder().decode(T.self, from: data)
    }
    static func fields(_ line: String) -> [String] { line.split(separator: " ").map(String.init) }
    static func error(_ code: String) -> String {
        if code.hasPrefix("access-"), let host = DesktopComputer(rawValue: String(code.dropFirst(7))) {
            return localized("在 \(host.routeName) 的辅助功能中允许 CubeRoot Dev 控制设备。",
                             "Allow CubeRoot Dev in Accessibility on \(host.routeName).")
        }
        switch code {
        case "offline": return localized("设备未连接，请检查配对和两端的工作台。", "Check pairing and open both workbenches.")
        case "locked": return localized("请先解锁两台电脑。", "Unlock both computers first.")
        case "speaker": return localized("所选扬声器不可用。", "The selected speaker is unavailable.")
        case "windows-output": return localized("请在 Windows 系统设置中切换本机扬声器。","Choose the local speaker in Windows settings.")
        case "loop": return localized("为避免回声，请先断开反向的 Windows 音频。", "Disconnect the reverse Windows audio route to prevent feedback.")
        case "input-loop": return localized("请先断开反方向的 Windows 键鼠连线。", "Disconnect the Windows input routes in the opposite direction first.")
        case "viewer": return localized("请先把 Windows 屏幕切回 Alienware。", "Switch the Windows screen back to Alienware first.")
        case "focus": return localized("Windows 控制窗口已退出前台，已恢复本机。", "Windows control lost focus. Local input restored.")
        case "capture": return localized("无法采集系统声音，请检查来源电脑上的录音权限。", "Check system audio recording permission on the source computer.")
        case "input": return localized("键鼠通道不可用，已恢复本机控制。", "Input unavailable. Local control restored.")
        case "timeout": return localized("设备未响应，连接已取消。", "Device did not respond. Connection cancelled.")
        default: return localized("连接中断，已恢复本机。", "Connection lost. Returned to local operation.")
        }
    }
}
