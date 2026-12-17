import Foundation
import CoreGraphics

enum RoutingSlot: String, Codable, CaseIterable, Identifiable {
    case magicKeys, magicMouse, magicPad, bookKeys, bookPad, mxMouse, winKeys, winPad, phone
    case bookAudio, miniAudio, winAudio
    var id: String { rawValue }
    var keyboard: Bool { self == .magicKeys || self == .bookKeys || self == .winKeys }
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
        case .bookKeys, .winKeys: return localized("内置键盘", "Keyboard")
        case .bookPad, .winPad: return localized("触控板", "Trackpad")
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
    var viewer = false
    var studio = false
    var automatic = false
    var paused = false
    var allowWithBook = false
    var mirror = false
    var windowsInput = false
    var miniPhase = ""
}

struct RouteSelection: Codable, Equatable {
    var slot: RoutingSlot
    var source: DesktopComputer
    var target: DesktopComputer
    var speaker: String = "-"
}

struct RouteSession: Codable, Equatable {
    var choice: RouteSelection
    var token: String
    var ready = false
    var command: String {
        "open \(token) \(choice.slot.rawValue) \(choice.source.rawValue) \(choice.target.rawValue) \(choice.speaker)"
    }
}

struct RoutingGraph: Codable, Equatable {
    var nodes: [String: RouteInventory] = [:]
    var sessions: [String: RouteSession] = [:]
    subscript(_ node: DesktopComputer) -> RouteInventory? {
        get { nodes[node.rawValue] }
        set { nodes[node.rawValue] = newValue }
    }
    subscript(_ slot: RoutingSlot) -> RouteSession? {
        get { sessions[slot.rawValue] }
        set { sessions[slot.rawValue] = newValue }
    }
    func source(_ slot: RoutingSlot) -> DesktopComputer? {
        let hosts = DesktopComputer.allCases.filter { self[$0]?.inputs.contains(slot) == true }
        return hosts.count == 1 ? hosts.first : nil
    }
    func target(_ slot: RoutingSlot) -> DesktopComputer? {
        self[slot]?.choice.target ?? source(slot)
    }
    func problem(_ choice: RouteSelection) -> String? {
        guard source(choice.slot) == choice.source, let from = self[choice.source],
              let to = self[choice.target] else { return "offline" }
        if choice.target == choice.source && !choice.slot.audio { return nil }
        guard from.unlocked && to.unlocked else { return "locked" }
        if choice.slot.audio {
            guard !to.speakers.isEmpty, choice.speaker == "-" || to.speakers.contains(where: { $0.id == choice.speaker }) else { return "speaker" }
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
        case "loop": return localized("为避免回声，请先断开反向的 Windows 音频。", "Disconnect the reverse Windows audio route to prevent feedback.")
        case "viewer": return localized("请先把 Windows 屏幕切回 Alienware。", "Switch the Windows screen back to Alienware first.")
        case "focus": return localized("Windows 控制窗口已退出前台，已恢复本机。", "Windows control lost focus. Local input restored.")
        case "capture": return localized("无法采集系统声音，请检查来源电脑上的录音权限。", "Check system audio recording permission on the source computer.")
        case "input": return localized("键鼠通道不可用，已恢复本机控制。", "Input unavailable. Local control restored.")
        case "timeout": return localized("设备未响应，连接已取消。", "Device did not respond. Connection cancelled.")
        default: return localized("连接中断，已恢复本机。", "Connection lost. Returned to local operation.")
        }
    }
}
