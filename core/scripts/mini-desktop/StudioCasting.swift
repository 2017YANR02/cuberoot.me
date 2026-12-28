import SwiftUI
import Combine

/// Local controls for the signed Mini helper. No remote addresses or commands
/// are accepted from the UI. The supervisor owns discovery and the video link.
struct MiniStudioPanel: View {
    var showsMap = false
    var studio = false
    @ObservedObject var projection = WindowsProjection()
    var transferring = false
    @State private var expanded = false
    @State private var previous: (enabled: Bool, paused: Bool)?
    private static let folder = FileManager.default.homeDirectoryForCurrentUser
        .appendingPathComponent("Library/Application Support/CubeRoot Mini/Studio")
    static var installed: Bool { exists("display.json") }
    private static func exists(_ file: String) -> Bool {
        FileManager.default.fileExists(atPath: folder.appendingPathComponent(file).path)
    }
    private struct Report: Decodable {
        let phase: String
        let time: Double
        let fps: Int?
        let inputDenied: Bool?
    }
    @State private var headless5K = !Self.exists("disable-headless-5k")
    @State private var enabled = !Self.exists("disabled")
    @State private var paused = Self.exists("paused")
    @State private var allowWithBook = Self.exists("allow-with-book")
    @State private var windowsInput = Self.exists("windows-input")
    @State private var mirror = Self.exists("mirror")
    @State private var report: Report?
    @State private var failure = ""
    private let refresh = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    private func update() {
        headless5K = !Self.exists("disable-headless-5k")
        enabled = !Self.exists("disabled")
        paused = Self.exists("paused")
        allowWithBook = Self.exists("allow-with-book")
        windowsInput = Self.exists("windows-input")
        mirror = Self.exists("mirror")
        guard let data = try? Data(contentsOf: Self.folder.appendingPathComponent("status.json")),
              let current = try? JSONDecoder().decode(Report.self, from: data),
              Date().timeIntervalSince1970 - current.time < 20 else { report = nil; return }
        if current.phase == "book" || current.phase == "display" { previous = nil }
        report = current
    }

    private func mark(_ name: String, _ value: Bool) {
        let flag = Self.folder.appendingPathComponent(name)
        do {
            if value { try Data().write(to: flag, options: .atomic) }
            else if Self.exists(name) { try FileManager.default.removeItem(at: flag) }
            failure = ""
        } catch { failure = error.localizedDescription }
        update()
    }

    private var status: String {
        if projection.active { return projection.message }
        if report?.phase == "projecting" { return localized("正在恢复原模式", "Restoring previous mode") }
        guard enabled else { return localized("已关闭", "Off") }
        if paused { return localized("本次已停止", "Paused for this connection") }
        switch report?.phase {
        case "live": return mirror ? localized("正在镜像", "Mirroring") : localized("正在扩展", "Extending")
        case "display": return localized("等待 Studio Display 接入 Mini", "Connect Studio Display to the Mini")
        case "book": return allowWithBook ? localized("正在连接…", "Connecting…")
            : localized("MacBook 已连接，可在「更多设置」中允许投屏", "Allow casting while MacBook is connected")
        case "occupied": return localized("Windows 正被占用，请先在 MacBook 上切回 Alienware", "Windows is busy. Select Alienware on MacBook first.")
        case "unreachable": return localized("无法与 MacBook 协调投屏，正在重试", "Cannot reach MacBook. Retrying…")
        case "cable": return localized("等待 Windows 网线连接", "Waiting for Ethernet")
        case "ready", "connecting": return localized("正在连接…", "Connecting…")
        case "reverse": return localized("请关闭反向屏幕共享窗口", "Close reverse Screen Sharing")
        case "screen": return localized("请检查 CubeRoot Mini 录屏权限", "Check CubeRoot Mini screen recording access")
        case "retry": return localized("等待 Windows 接收程序，稍后重试", "Waiting for the Windows receiver")
        case "busy": return localized("已有其他投屏", "Another cast is active")
        case nil: return localized("投屏服务未响应", "Casting service unavailable")
        default: return localized("等待设备就绪", "Waiting for devices")
        }
    }

    // Only the local supervisor can confirm a live Windows stream. The physical
    // Studio cable remains visible even when casting is paused or unavailable.
    private var sources: [DesktopScreen: DesktopComputer] {
        var result: [DesktopScreen: DesktopComputer] = [:]
        if studio { result[.studio] = .mini }
        if projection.active {
            if projection.presenting { result[.studio] = .windows }
            result[.windows] = .windows
            return result
        }
        switch report?.phase {
        case "live": result[.windows] = .mini
        case "paused", "disabled": result[.windows] = .windows
        default: break
        }
        return result
    }

    private func detail(_ screen: DesktopScreen) -> String {
        switch screen {
        case .studio:
            if projection.presenting {
                return projection.mirroring ? localized("Alienware 镜像", "Alienware mirror") : localized("Alienware 扩展桌面", "Alienware extended desktop")
            }
            return studio ? localized("Mac Mini 直连", "Mac Mini direct") : status
        case .windows: return sources[.windows] == .windows ? "Alienware" : status
        case .builtIn: return localized("在 MacBook Pro 上管理", "Managed on MacBook Pro")
        }
    }

    private func blocked(_ route: DisplayRoute) -> String? {
        if route.screen == .builtIn || route.source == .book {
            return detail(.builtIn)
        }
        if route.screen == .studio {
            guard studio else { return localized("请先连接 Studio Display", "Connect Studio Display first") }
            if route.source == .mini { return nil }
            if transferring { return localized("文件正在传输，请稍后切换。", "Wait for the file transfer to finish.") }
            if ["book", "occupied", "unreachable", "cable"].contains(report?.phase ?? "") { return status }
            return nil
        }
        if projection.active { return localized("先停止 Windows 投到 Studio Display。", "Stop Windows projection to Studio Display first.") }
        if route.source == .windows && connecting { return nil }
        if sources[.windows] == route.source { return nil }
        guard studio else { return localized("请先连接 Studio Display", "Connect Studio Display first") }
        guard let phase = report?.phase, ["live", "disabled", "paused", "ready", "connecting", "retry"].contains(phase) else { return status }
        return nil
    }

    private func request(_ route: DisplayRoute) {
        guard blocked(route) == nil else { return }
        if route.screen == .studio {
            previous = nil
            if route.source == .windows { projection.startOnMini() }
            else { projection.stop() }
            return
        }
        guard route.screen == .windows,
              (connecting ? .mini : sources[.windows]) != route.source else { return }
        previous = (enabled, paused)
        if route.source == .mini {
            mark("paused", false)
            if !enabled && failure.isEmpty { mark("disabled", false) }
        } else {
            mark("paused", true)
        }
    }

    private func disconnect(_ route: DisplayRoute) -> DesktopDeviceMap.Disconnect? {
        if route.screen == .studio && route.source == .windows && projection.active {
            return .init(fallback: .init(source: .mini, screen: .studio),
                         label: localized("停止投屏", "Stop projection")) {
                projection.stop()
                return nil
            }
        }
        guard route.screen == .windows, route.source == .mini, enabled, !paused else { return nil }
        let target = DisplayRoute(source: .windows, screen: .windows)
        return .init(fallback: target, label: localized("切回 Alienware", "Return to Alienware")) {
            request(target)
            return nil
        }
    }

    private var undo: (() -> Void)? {
        if projection.active { return { projection.stop() } }
        guard let saved = previous, studio, report != nil, report?.phase != "book" else { return nil }
        return {
            previous = nil
            if enabled != saved.enabled { mark("disabled", !saved.enabled) }
            if failure.isEmpty && paused != saved.paused { mark("paused", saved.paused) }
        }
    }

    private func setting(_ title: String, value: Bool, set: @escaping (Bool) -> Void) -> some View {
        HStack {
            Text(title)
            Spacer()
            Toggle(title, isOn: Binding(get: { value }, set: set)).labelsHidden().toggleStyle(.switch)
        }
    }

    private var connecting: Bool {
        !projection.active && enabled && !paused && studio &&
            (["ready", "connecting", "retry", "disabled", "paused"].contains(report?.phase ?? "") ||
             (report?.phase == "book" && allowWithBook))
    }

    private var pending: [DesktopScreen: DesktopComputer] {
        if projection.active && !projection.presenting { return [.studio: .windows] }
        return connecting ? [.windows: .mini] : [:]
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            if showsMap {
                DesktopDeviceMap(disconnect: disconnect, sources: sources, detail: detail, blocked: blocked,
                                 connect: request, undo: undo,
                                 summary: projection.active ? projection.message : !expanded && !connecting && sources[.windows] == nil ? status : "",
                                 studioCable: studio ? .mini : nil, pending: pending,
                                 displayMode: { route in
                    if route.source == .windows, route.screen == .studio, projection.presenting {
                        return .init(mirror: projection.mirroring, enabled: !transferring) { choice in
                            projection.stop()
                            projection.startOnMini(mirror: choice)
                        }
                    }
                    guard route.source == .mini, route.screen == .windows,
                          report?.phase == "live", enabled, !paused else { return nil }
                    return .init(mirror: mirror, enabled: true) { choice in
                        mark("mirror", choice)
                    }
                })
                    .id(allowWithBook)
                if !projection.active && !projection.message.isEmpty {
                    Text(projection.message).foregroundStyle(.secondary)
                }
                Divider()
                DisclosureGroup(isExpanded: $expanded) {
                    controls.disabled(projection.active).padding(.top, 14)
                } label: {
                    Text(localized("更多设置", "More settings")).font(.headline)
                }
            } else { controls }
            if !failure.isEmpty { Text(failure).foregroundStyle(.secondary) }
        }
        .onAppear {
            update()
            if report?.phase == "book" { expanded = true }
        }
        .onReceive(refresh) { _ in update() }
        .onChange(of: studio) { _, _ in previous = nil }
    }

    private var controls: some View {
        VStack(alignment: .leading, spacing: 14) {
            if !showsMap {
                Label("Mac Mini → Alienware", systemImage: "rectangle.on.rectangle").font(.title3.bold())
            }
            setting(localized("未接显示器时使用 5K 主桌面", "Use a 5K desktop without a monitor"), value: headless5K) {
                mark("disable-headless-5k", !$0)
            }
            .help(localized("断开投屏后仍保留桌面。切换此设置可能中断当前画面。", "Keeps the desktop after disconnecting. Changing this may interrupt the current session."))
            setting(localized("自动使用 Windows 屏幕", "Use the Windows display automatically"), value: enabled) { on in
                previous = nil
                if on { mark("paused", false) }
                mark("disabled", !on)
            }
            setting(localized("MacBook 已连接时允许投屏", "Allow casting while MacBook is connected"), value: allowWithBook) { on in
                previous = nil
                mark("allow-with-book", on)
            }
            .help(localized("投屏期间暂停 MacBook 与 Windows 之间的跨屏鼠标。", "Pauses pointer sharing between MacBook and Windows while casting."))
            if enabled {
                setting(localized("使用 Alienware 键盘和触控板", "Use Alienware keyboard and trackpad"), value: windowsInput) {
                    mark("windows-input", $0)
                }
                .help(localized("扩展模式下，请先点击 Windows 屏幕上的输入框。", "In extended mode, click a text field on the Windows display first."))
                if windowsInput && report?.inputDenied == true {
                    Text(localized("请检查 CubeRoot Mini 的设备控制权限。", "Check Accessibility access for CubeRoot Mini."))
                        .foregroundStyle(.secondary)
                }
                setting(localized("镜像 Studio Display", "Mirror Studio Display"), value: mirror) { mark("mirror", $0) }
            }
            HStack {
                Text(localized("当前状态", "Status"))
                Spacer()
                Text(report?.phase == "book" && !allowWithBook && enabled ? localized("已为 MacBook 暂停投屏", "Paused for MacBook") : status).foregroundStyle(report?.phase == "live" && enabled && !paused ? Color.accentColor : Color.secondary)
            }
            if enabled && (paused || ["ready", "connecting", "live", "retry", "occupied", "unreachable"].contains(report?.phase ?? "")) {
                HStack {
                    if !paused, report?.phase == "live", let fps = report?.fps {
                        Text("1920 × 1080  " + (fps == 0 ? localized("画面静止", "Static") : localized("\(fps) 帧/秒", "\(fps) fps")))
                            .foregroundStyle(.secondary)
                    }
                    Spacer()
                    if !showsMap || paused || report?.phase != "live" {
                        Button(paused ? localized("恢复投屏", "Resume casting") : localized("停止投屏", "Stop casting")) {
                            previous = nil
                            mark("paused", !paused)
                        }
                    }
                }
            }
            Text(paused && enabled
                 ? localized("本次连接保持停止。重新接入显示器或断开 MacBook 后可再次自动投屏。", "Paused until the next display or MacBook connection change.")
                 : localized("Windows 默认作为左侧扩展屏。按 Ctrl + Alt + F12 可停止本次投屏。", "Windows extends the desktop on the left by default. Press Ctrl + Alt + F12 to stop this session."))
                .font(.callout).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
        }
    }
}

// The Mini checkout also builds this page on its own, without the MacBook's
// third-screen, Windows input or recording components.
struct LocalStudioSettings: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                Text(localized("屏幕共享", "Screen Sharing")).font(.largeTitle.bold())
                if MiniStudioPanel.installed {
                    MiniStudioPanel()
                } else {
                    Text(localized("尚未配对 Studio Display。", "Studio Display is not paired."))
                }
            }.frame(maxWidth: 660, alignment: .leading).padding(28).frame(maxWidth: .infinity)
        }
    }
}
