import Combine
import AppKit
import SwiftUI

private let supportRoot = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support")
private let displayRoot = supportRoot.appendingPathComponent("CubeRoot Devices")
private let soundRoot = supportRoot.appendingPathComponent("DJIMicRoute")

private struct DisplayReport: Decodable {
    let phase: String
    let pointer: String?
    let fps: Int
    let time: Double
}
private struct AudioReport: Decodable {
    let input: String
    let output: String
    var rules: [String: Bool]
}

private struct DeviceSwitchStyle: ToggleStyle {
    func makeBody(configuration: Configuration) -> some View {
        Toggle(isOn: configuration.$isOn) {
            configuration.label.frame(maxWidth: .infinity, alignment: .leading)
        }
        .toggleStyle(.switch)
    }
}

// This local-only panel talks to the signed-in user's agents. No WebKit message can run commands.
struct DesktopDevices: View {
    static var hasDisplay: Bool {
        FileManager.default.fileExists(atPath: displayRoot.appendingPathComponent("agent.py").path)
    }
    @ObservedObject private var miniDesktop = MiniDesktop.shared
    @ObservedObject private var miniCast = MiniWindowsCast.shared
    @AppStorage("miniDesktopQuality") private var quality = "native"
    @StateObject private var projection = WindowsProjection()
    private enum Section { case screens, files, audio, recording }
    @State private var section: Section = .screens
    @State private var moreSettings = false
    @State private var builtIn = false
    @State private var lastChange: Change?
    @State private var studio = false
    @State private var remoteStudio = false
    @State private var checkingStudio = false
    @State private var checkedStudio = Date.distantPast
    private var directStudio: Bool {
        !studio && (miniCast.directStudio ?? remoteStudio)
    }
    @State private var mode = "auto"
    @State private var keys = true
    @State private var capture = false
    @State private var accessible = false
    @State private var phase = ""
    @State private var pointer = ""
    @State private var transfer = ""
    @State private var sharing = true
    @State private var fps = 0
    @State private var audio: AudioReport?
    @State private var mini: AudioReport?
    @State private var remote = false
    @State private var busy = false
    @State private var failure = ""
    private let timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    private func value(_ key: String) -> String? {
        try? String(contentsOf: displayRoot.appendingPathComponent(key), encoding: .utf8)
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }
    private func update() {
        studio = WindowsProjection.studioDisplay != nil
        builtIn = NSScreen.screens.contains { screen in
            guard let id = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? UInt32 else { return false }
            return CGDisplayIsBuiltin(id) != 0
        }
        if studio {
            remoteStudio = false
            checkedStudio = .distantPast
        } else if let direct = miniCast.directStudio {
            remoteStudio = direct
            checkedStudio = .distantPast
        } else if builtIn && section == .screens && !checkingStudio && Date().timeIntervalSince(checkedStudio) > 5 {
            checkingStudio = true
            DispatchQueue.global(qos: .utility).async {
                let attached = MiniLink.studioAttached()
                DispatchQueue.main.async {
                    checkingStudio = false
                    guard !studio && miniCast.directStudio == nil else { return }
                    checkedStudio = Date()
                    remoteStudio = attached
                }
            }
        }
        mode = value("mode") ?? "auto"
        let drag = (value("drop-state") ?? "").split(separator: " ")
        if drag.count == 2, let time = Double(drag[0]), Date().timeIntervalSince1970 - time < 30 {
            transfer = String(drag[1])
        } else { transfer = "" }
        sharing = value("share-pointer") != "0"
        keys = value("input") != "0"
        let flags = value("permissions")?.split(separator: " ")
        capture = flags?.first == "1"
        accessible = flags?.last == "1"
        if let json = value("status.json"), let report = try? JSONDecoder().decode(DisplayReport.self, from: Data(json.utf8)),
           Date().timeIntervalSince1970 - report.time < 10 {
            pointer = report.pointer ?? ""
            phase = report.phase
            fps = report.fps
        } else { phase = "" }
        if let data = try? Data(contentsOf: soundRoot.appendingPathComponent("status.json")),
           var report = try? JSONDecoder().decode(AudioReport.self, from: data) {
            if let data = try? Data(contentsOf: soundRoot.appendingPathComponent("rules.json")),
               let saved = try? JSONDecoder().decode([String: Bool].self, from: data) { report.rules = saved }
            audio = report
        }
    }
    private func set(_ key: String, _ value: String) {
        do {
            try value.write(to: displayRoot.appendingPathComponent(key), atomically: true, encoding: .utf8)
            failure = ""
            update()
        } catch { failure = error.localizedDescription }
    }
    private func remoteAudio(_ rules: [String: Bool]? = nil) {
        guard !busy else { return }
        busy = true
        failure = ""
        DispatchQueue.global(qos: .utility).async {
            let p = Process()
            let output = Pipe()
            let input = Pipe()
            p.executableURL = URL(fileURLWithPath: "/usr/bin/ssh")
            let dir = #"cd "$HOME/Library/Application Support/DJIMicRoute" && "#
            let read = "cat status.json"
            let write = "umask 077; cat > rules.tmp && mv rules.tmp rules.json && sleep 1.3 && cat status.json"
            p.arguments = ["-T", "-oBatchMode=yes", "-oConnectTimeout=4", "-oServerAliveInterval=3",
                           "-oServerAliveCountMax=1", "mini", dir + (rules == nil ? read : "( " + write + " )")]
            p.standardOutput = output
            p.standardInput = input
            p.standardError = FileHandle.nullDevice
            do {
                try p.run()
                if let rules { try input.fileHandleForWriting.write(contentsOf: JSONEncoder().encode(rules)) }
                try input.fileHandleForWriting.close()
                let data = output.fileHandleForReading.readDataToEndOfFile()
                p.waitUntilExit()
                let report = try JSONDecoder().decode(AudioReport.self, from: data)
                DispatchQueue.main.async { mini = report; busy = false }
            } catch {
                DispatchQueue.main.async {
                    busy = false
                    mini = nil
                    failure = localized("无法读取 Mac mini 的音频服务，请检查连接。", "Check the Mac mini connection and audio service.")
                }
            }
        }
    }
    private func rule(_ name: String) -> Binding<Bool> {
        Binding(get: { (remote ? mini : audio)?.rules[name] ?? true }, set: { enabled in
            guard var settings = (remote ? mini : audio)?.rules else { return }
            settings[name] = enabled
            if remote { remoteAudio(settings); return }
            do {
                try JSONEncoder().encode(settings).write(to: soundRoot.appendingPathComponent("rules.json"), options: .atomic)
                audio?.rules = settings
                failure = ""
            } catch { failure = error.localizedDescription }
        })
    }
    private var status: String {
        if miniCast.phase == .returning { return localized("正在恢复第三屏", "Restoring extension") }
        if miniCast.phase == .standby && phase == "projecting" { return localized("第三屏", "Mac extended display") }
        if miniCast.active {
            if miniCast.phase == .live { return localized("正在显示 Mac mini", "Showing Mac mini") }
            return miniCast.phase == .stopping ? localized("正在恢复", "Restoring") : localized("正在连接 Mac mini", "Connecting to Mac mini")
        }
        if projection.active { return localized("Windows 投到 Studio Display", "Windows on Studio Display") }
        // The agent can still report the previous lease for one refresh after it closes.
        if phase == "projecting" { return localized("正在恢复原模式", "Restoring previous mode") }
        switch phase {
        case "live": return localized("第三屏", "Mac extended display")
        case "off": return localized("独立 Windows", "Windows only")
        case "permission": return localized("等待录屏权限", "Screen capture permission needed")
        case "starting", "connecting": return localized("正在连接", "Connecting")
        case "waiting": return localized("未连接", "Disconnected")
        default: return localized("后台服务未响应", "Service unavailable")
        }
    }
    private func settings(_ pane: String) {
        if let url = URL(string: "x-apple.systempreferences:" + pane) { NSWorkspace.shared.open(url) }
    }
    private func line(_ label: String, _ value: String) -> some View {
        HStack { Text(label); Spacer(); Text(value).foregroundStyle(.secondary).multilineTextAlignment(.trailing) }
    }
    private var pointerHint: String {
        switch pointer {
        case "left": return localized("从 Mac 屏幕左侧滑入 Windows，向右滑回。按 Control 随时返回 Mac。", "Slide left into Windows and right to return. Press Control to return anytime.")
        case "right": return localized("从 Mac 屏幕右侧滑入 Windows，向左滑回。按 Control 随时返回 Mac。", "Slide right into Windows and left to return. Press Control to return anytime.")
        case "top": return localized("从 Mac 屏幕上方滑入 Windows，向下滑回。按 Control 随时返回 Mac。", "Slide up into Windows and down to return. Press Control to return anytime.")
        case "bottom": return localized("从 Mac 屏幕下方滑入 Windows，向上滑回。按 Control 随时返回 Mac。", "Slide down into Windows and up to return. Press Control to return anytime.")
        case "remote": return localized("鼠标在 Windows 上。按 Control 返回 Mac。", "Pointer on Windows. Press Control to return to Mac.")
        case "unavailable": return localized("跨屏鼠标不可用，请检查设备控制权限和有线连接。", "Pointer unavailable. Check Accessibility and the wired connection.")
        default: return localized("正在准备跨屏鼠标…", "Connecting the shared pointer…")
        }
    }
    private var transferHint: String {
        switch transfer {
        case "toMac": return localized("拖到 Mac 桌面或 Finder 窗口后松手", "Release on the Mac desktop or in Finder")
        case "toPC": return localized("拖到 Windows 桌面或打开的文件夹后松手", "Release on the Windows desktop or in an open folder")
        case "pending": return localized("等待接收端确认", "Waiting for destination")
        case "copy": return localized("正在复制，请保持有线连接", "Copying over the wired connection")
        case "sent": return localized("已传到 Windows，请查看接收端提示", "Transferred to Windows. Check the receiver for completion.")
        case "saved": return localized("已复制到 Mac", "Copied to Mac")
        case "failed": return localized("复制失败，请检查目标位置和连接", "Copy failed. Check the destination and connection.")
        case "cancel": return localized("已取消拖放", "Drag cancelled")
        default: return localized("拖动文件跨过屏幕边缘即可复制", "Drag files across the screen edge to copy")
        }
    }
    private var miniViewer: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Label(localized("在本机查看 Mac mini", "View Mac mini on this Mac"), systemImage: "macmini").font(.headline)
                Spacer()
                if miniDesktop.active {
                    if miniDesktop.visible {
                        Button(localized("显示窗口", "Show window")) { miniDesktop.show() }
                    }
                    Button(localized("断开", "Disconnect")) { miniDesktop.disconnect() }
                } else {
                    Button(localized("连接桌面", "Connect to desktop")) { miniDesktop.connect(quality) }
                        .disabled(projection.active || (phase == "projecting" && !miniCast.active))
                }
            }
            if !miniDesktop.active {
                HStack {
                    Text(localized("雷雳直连", "Thunderbolt"))
                    Spacer()
                    Picker(localized("分辨率", "Resolution"), selection: $quality) {
                        Text(localized("原生", "Native")).tag("native")
                        Text("4K").tag("4k")
                        Text("1080p").tag("1080")
                    }.labelsHidden().pickerStyle(.segmented).fixedSize()
                }
            }
            Toggle(localized("在本机播放 Mac mini 的声音", "Play Mac mini audio on this Mac"), isOn: $miniDesktop.playSound)
                .help(localized("通过本机当前的音频输出播放 Mini 的系统声音，不采集麦克风。", "Play system audio through this Mac’s current output. The microphone is not captured."))
            if !miniDesktop.soundWarning.isEmpty {
                Text(miniDesktop.soundWarning).font(.callout).foregroundStyle(.secondary)
            }
            if !miniDesktop.message.isEmpty {
                Text(miniDesktop.message).font(.callout).foregroundStyle(.secondary)
            }
            if projection.active {
                Text(localized("先停止 Windows 投屏，再连接 Mac mini。", "Stop Windows projection to connect to Mac mini."))
                    .font(.callout).foregroundStyle(.secondary)
            }
        }
    }

    private var miniPointerControls: some View {
        VStack(alignment: .leading, spacing: 5) {
            Toggle(localized("MacBook Pro 键盘跟随鼠标跨屏", "Move MacBook Pro keyboard and pointer together"), isOn: $miniCast.sharePointer)
                .toggleStyle(DeviceSwitchStyle())
                .help(miniCast.pointerHelp)
            Toggle(localized("使用 Alienware 键盘和触控板", "Use Alienware keyboard and trackpad"), isOn: $miniCast.receiverInput)
                .toggleStyle(DeviceSwitchStyle())
        }
    }
    private var castControlsDisabled: Bool {
        if miniCast.running { return miniCast.phase == .stopping || miniCast.phase == .returning }
        return projection.active || phase == "projecting" || ["toMac", "toPC", "pending", "copy"].contains(transfer)
    }

    private var windowsModePicker: some View {
        // Mirroring is a temporary session. Never persist "mini" in the
        // third-screen agent's three-value preference file.
        let selection = Binding<String>(
            get: { miniCast.active && miniCast.phase != .stopping ? "mini" : mode },
            set: { choice in
                lastChange = nil
                chooseWindows(choice)
            }
        )
        return Picker(localized("连接偏好", "Connection preference"), selection: selection) {
            Text(localized("自动连接", "Automatic")).tag("auto")
            Text("Alienware").tag("off")
            Text("MacBook Pro").tag("on")
            Text("Mac Mini").tag("mini")
        }.labelsHidden().disabled(castControlsDisabled)
    }

    private var windowsModes: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Label(localized("Windows 屏幕", "Windows screen"), systemImage: "display").font(.headline).fixedSize()
                Spacer()
                ViewThatFits(in: .horizontal) {
                    windowsModePicker.pickerStyle(.segmented).fixedSize()
                    windowsModePicker.pickerStyle(.menu).fixedSize()
                }
            }
            VStack(alignment: .leading, spacing: 5) {
                Toggle(localized("快速切换", "Fast switching"), isOn: Binding(
                    get: { miniCast.fast },
                    set: { miniCast.setFast($0, extend: mode == "on" && phase == "live") }
                )).toggleStyle(DeviceSwitchStyle())
                    .disabled(miniCast.phase == .stopping || miniCast.phase == .returning)
                Text(miniCast.fastHint).font(.callout).foregroundStyle(.secondary)
            }
            if directStudio {
                Toggle(localized("镜像 Studio Display", "Mirror Studio Display"), isOn: Binding(
                    get: { miniCast.mirrorStudio }, set: { miniCast.setMirror($0) }
                )).toggleStyle(DeviceSwitchStyle())
                    .disabled(miniCast.running && miniCast.phase != .live && miniCast.phase != .standby)
            }
            if miniCast.active {
                HStack {
                    Text(miniCast.message).foregroundStyle(.secondary)
                    Spacer()
                    Button(localized("停止投屏", "Stop casting")) { miniCast.stop() }
                        .disabled(miniCast.phase == .stopping)
                }
                if miniCast.phase == .live { miniPointerControls }
                Text(localized("停止投屏会恢复原模式。在 Windows 上按 Ctrl + Alt + F12 可切回独立 Windows。", "Stop to restore the previous mode. Press Ctrl + Alt + F12 on Windows to work locally."))
                    .font(.callout).foregroundStyle(.secondary)
            } else if !miniCast.message.isEmpty {
                Text(miniCast.message).font(.callout).foregroundStyle(.secondary)
            }
        }
    }

    private var display: some View {
        VStack(alignment: .leading, spacing: 15) {
            if !projection.active { windowsModes }
            if !miniCast.active && !projection.active && phase != "projecting" {
                if phase == "off" || (mode == "off" && phase != "live") {
                    Toggle(localized("允许 Mac 鼠标跨屏", "Share Mac pointer"), isOn: Binding(get: { sharing }, set: { set("share-pointer", $0 ? "1" : "0") }))
                    if sharing {
                        if phase == "off" {
                            line(localized("跨屏文件", "File transfer"), transferHint)
                        }
                        Text(phase == "off" ? pointerHint : localized("等待有线连接和接收端。", "Waiting for the wired connection and receiver.")).font(.callout).foregroundStyle(.secondary)
                    }
                } else {
                    if mode == "auto" {
                        Text(localized("雷雳、网线和接收端就绪后自动扩展为第三屏。", "Extends your Mac when Thunderbolt, Ethernet and the receiver are ready."))
                            .font(.callout).foregroundStyle(.secondary)
                    }
                    if phase == "live" {
                        line("1920 × 1080  ·  60 Hz", localized("上秒更新 \(fps) 帧（静止时降低）", "\(fps) updates last second (fewer when idle)"))
                            .monospacedDigit().foregroundStyle(.secondary)
                    }
                    Toggle(localized("使用 Windows 键盘和触控板", "Use Windows keyboard and trackpad"), isOn: Binding(get: { keys }, set: { set("input", $0 ? "1" : "0") }))
                    if !capture || (keys && !accessible) {
                        Text(localized("请在系统设置中允许 CubeRoot Display。", "Allow CubeRoot Display in System Settings.")).foregroundStyle(.secondary)
                        HStack {
                            if !capture { Button(localized("屏幕录制", "Screen Recording")) { settings("com.apple.preference.security?Privacy_ScreenCapture") } }
                            if !accessible { Button(localized("辅助功能", "Accessibility")) { settings("com.apple.preference.security?Privacy_Accessibility") } }
                            Button(localized("显示组件", "Reveal helper")) {
                                NSWorkspace.shared.activateFileViewerSelecting([displayRoot.appendingPathComponent("CubeRoot Display.app")])
                            }
                        }
                    }
                }
                Text(localized("在 Windows 上按 Ctrl + Alt + F12 切换模式。", "Press Ctrl + Alt + F12 on Windows to switch modes."))
                    .font(.callout).foregroundStyle(.secondary)
            }
            if !projection.active { Divider() }
            windowsToStudio
        }
    }

    private var arrangement: some View {
        HStack {
            Button(localized("显示器排列…", "Arrange Displays…")) { settings("com.apple.Displays-Settings.extension") }
            if FileManager.default.fileExists(atPath: displayRoot.appendingPathComponent("arrangements.json").path) {
                Text(localized("重连时自动恢复上次排列", "Restore the last arrangement on reconnect")).font(.callout).foregroundStyle(.secondary)
            }
        }
    }

    private var windowsToStudio: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Label(localized("Windows 桌面", "Windows desktop"), systemImage: "pc").font(.headline)
                Spacer()
                Button {
                    lastChange = nil; showStudio(projection.active ? .book : .windows)
                } label: {
                    Label(projection.active ? localized("停止投屏", "Stop projection") : localized("投到 Studio Display", "Show on Studio Display"),
                          systemImage: projection.active ? "stop.circle" : "rectangle.on.rectangle")
                }.disabled(!projection.active && (miniCast.active || miniDesktop.active || phase == "projecting" || transferring))
            }
            if !projection.active && miniCast.active {
                Text(localized("先停止 Mac mini 投屏，再将 Windows 投到 Studio Display。", "Stop Mac mini mirroring to show Windows on Studio Display."))
                    .font(.callout).foregroundStyle(.secondary)
            } else if !projection.active && miniDesktop.active {
                Text(localized("先断开本机的 Mac mini 桌面，再投 Windows。", "Disconnect the Mac mini desktop on this Mac to project Windows."))
                    .font(.callout).foregroundStyle(.secondary)
            } else if !projection.message.isEmpty {
                Text(projection.message).font(.callout).foregroundStyle(.secondary)
            }
        }
    }
    private var sound: some View {
        VStack(alignment: .leading, spacing: 14) {
            if Self.hasDisplay {
                HStack(spacing: 16) {
                    ForEach([DesktopComputer.book, .mini], id: \.self) { item in
                        let isRemote = item == .mini
                        Button { remote = isRemote } label: {
                            VStack(spacing: 6) {
                                ComputerPhoto(computer: item).frame(height: 90)
                                Text(item.name).font(.headline)
                            }.frame(maxWidth: .infinity).padding(.vertical, 12)
                        }.buttonStyle(ComputerButtonStyle(selected: remote == isRemote))
                         .accessibilityAddTraits(remote == isRemote ? .isSelected : [])
                    }
                }
                Divider()
            }
            HStack {
                Label(localized("音频设备", "Audio devices"), systemImage: "waveform").font(.headline)
                Spacer()
                if remote {
                    Button { remoteAudio() } label: { Image(systemName: "arrow.clockwise") }
                        .disabled(busy).help(localized("刷新", "Refresh"))
                }
            }
            if let current = remote ? mini : audio {
                line(localized("输入", "Input"), current.input)
                line(localized("输出", "Output"), current.output)
                Group {
                    Toggle(localized("连接 DJI Mic 时切换输入", "Use DJI Mic when connected"), isOn: rule("mic"))
                    Toggle(localized("声音输出跳过 DJI Mic", "Skip DJI Mic for audio output"), isOn: rule("skip"))
                    Toggle(localized("接入 Studio Display XDR 时优先使用其扬声器", "Prefer Studio Display XDR speakers on connection"), isOn: rule("studio"))
                }.disabled(remote && busy)
            } else if busy { ProgressView().controlSize(.small) }
            else if !remote { Text(localized("本机音频服务未连接。", "The local audio service is unavailable.")).foregroundStyle(.secondary) }
        }
        .onChange(of: remote, initial: true) { _, selected in if selected { remoteAudio() } }
    }
    // Derive all lines from the actual presenters and receiver reports. A
    // connection preference alone does not tell us what is currently visible.
    private var windowsSource: DesktopComputer? {
        if projection.active { return projection.presenting ? .windows : nil }
        if miniCast.phase == .live { return .mini }
        if miniCast.active || miniCast.phase == .returning { return nil }
        if phase == "off" { return .windows }
        if phase == "live" { return .book }
        return nil
    }
    private var sources: [DesktopScreen:DesktopComputer] {
        var result = [DesktopScreen:DesktopComputer]()
        if builtIn { result[.builtIn] = .book }
        result[.windows] = windowsSource
        if directStudio { result[.studio] = .mini }
        if studio {
            if projection.active {
                if projection.presenting { result[.studio] = .windows }
            } else if miniDesktop.visible && miniDesktop.onStudio { result[.studio] = .mini }
            else if !miniDesktop.active || miniDesktop.visible { result[.studio] = .book }
        }
        return result
    }
    private func routeDetail(_ screen: DesktopScreen) -> String {
        guard let pc = sources[screen] else {
            if screen == .windows { return status }
            if screen == .studio && studio { return localized("正在连接…", "Connecting…") }
            return localized("未连接", "Disconnected")
        }
        let kind: String
        switch (screen,pc) {
        case (.windows,.windows), (.builtIn,_): kind = localized("本机", "Local")
        case (.windows,.mini): kind = miniCast.extendedDesktop ? localized("扩展", "Extend") : localized("镜像", "Mirror")
        case (.studio,.mini): kind = directStudio ? localized("直连", "Direct") : localized("远程窗口", "Remote window")
        case (.studio,.windows): kind = localized("投屏", "Mirror")
        default: kind = localized("扩展", "Extend")
        }
        return pc.routeName + " · " + kind
    }

    private var transferring: Bool { ["toMac","toPC","pending","copy"].contains(transfer) }
    private func blocked(_ link: DisplayRoute) -> String? {
        switch link.screen {
        case .builtIn:
            return localized("内屏由 MacBook Pro 使用。可将远程桌面窗口拖到内屏。", "The built-in display belongs to this Mac. You can move the remote window there.")
        case .windows:
            if projection.active { return localized("先停止 Windows 投到 Studio Display。", "Stop Windows projection to Studio Display first.") }
            if transferring { return localized("文件正在传输，请稍后切换。", "Wait for the file transfer to finish.") }
            if castControlsDisabled || (miniCast.active && miniCast.phase != .live) {
                return localized("请等待当前切换完成。", "Wait for the current switch to finish.")
            }
        case .studio:
            if directStudio {
                return link.source == .mini ? nil : localized("Studio Display 已直连 Mac Mini。请先把线接回 MacBook Pro。", "Studio Display is connected to Mac Mini. Move its cable back to MacBook Pro first.")
            }
            if !studio { return localized("请接入 Studio Display 并关闭屏幕镜像。", "Connect Studio Display and turn off display mirroring.") }
            if link.source == .book { return nil }
            if link.source == .windows {
                if windowsSource == .book {
                    return localized("先把 Windows 屏幕接回 Alienware，再投到 Studio Display。", "Reconnect the Windows display to Alienware first.")
                }
                if transferring { return localized("文件正在传输，请稍后切换。", "Wait for the file transfer to finish.") }
                if miniCast.active { return localized("先停止 Mac Mini 投到 Windows。", "Stop the Mac Mini cast to Windows first.") }
                if miniDesktop.active { return localized("先断开 Mac Mini 远程窗口。", "Disconnect the Mac Mini viewer first.") }
            }
            if link.source == .mini && projection.active {
                return localized("先停止 Windows 投到 Studio Display。", "Stop Windows projection to Studio Display first.")
            }
            if !projection.active && phase == "projecting" && !miniCast.active {
                return localized("正在恢复原模式，请稍候。", "Wait for the previous mode to return.")
            }
        }
        return nil
    }

    private func chooseWindows(_ choice: String) {
        guard !castControlsDisabled, !transferring else { return }
        if choice == "mini" { miniCast.start(); return }
        guard ["auto", "on", "off"].contains(choice) else { return }
        if choice != mode { set("mode", choice) }
        guard mode == choice else { return }
        if choice == "on" { miniCast.extend() }
        else { miniCast.stop() }
    }

    private struct Change {
        let link: DisplayRoute
        let previous: DesktopComputer
        let preference: String
        var automaticReturn = false
    }

    private func applyRoute(_ route: DisplayRoute) {
        guard blocked(route) == nil else { return }
        if sources[route.screen] == route.source {
            if route.screen == .studio && route.source == .mini && !directStudio { miniDesktop.show() }
            return
        }
        if let previous = sources[route.screen] {
            lastChange = Change(link: route, previous: previous, preference: mode)
        } else { lastChange = nil }
        switch route.screen {
        case .windows:
            chooseWindows(route.source == .windows ? "off" : route.source == .book ? "on" : "mini")
        case .studio: showStudio(route.source)
        case .builtIn: break
        }
    }
    private func showStudio(_ source: DesktopComputer) {
        switch source {
        case .book:
            if projection.active { projection.stop() }
            if miniDesktop.active && (!miniDesktop.visible || miniDesktop.onStudio) { miniDesktop.disconnect() }
        case .windows:
            miniCast.stop()
            projection.start(in: displayRoot)
        case .mini:
            if miniDesktop.visible { miniDesktop.showOnStudio() }
            else { miniDesktop.connect(quality) }
        }
    }
    // Disconnect the session on just this screen. Local and physical display
    // links are status indicators, not sessions that can be dismissed.
    private func disconnectAction(_ route: DisplayRoute) -> DesktopDeviceMap.Disconnect? {
        if route.screen == .studio && directStudio { return nil }
        let target: DesktopComputer
        let resumeCastPreference = route.screen == .windows && route.source == .mini
        switch (route.screen, route.source) {
        case (.windows, .mini):
            // The display agent resumes extension in both On and Auto when capture is available.
            let canExtend = capture && !FileManager.default.fileExists(atPath: displayRoot.appendingPathComponent("hold").path)
            target = (mode == "on" || mode == "auto") && canExtend ? .book : .windows
        case (.windows, .book): target = .windows
        case (.studio, .mini), (.studio, .windows): target = .book
        default: return nil
        }
        let fallback = DisplayRoute(source: target, screen: route.screen)
        let automatic = resumeCastPreference && mode == "auto"
        let name = automatic ? localized("自动连接", "Automatic") : target.routeName
        let hint = localized("断开 \(route.source.routeName) → \(route.screen.name)，切回\(name)",
                             "Disconnect \(route.source.routeName) from \(route.screen.name) and return to \(name)")
        return DesktopDeviceMap.Disconnect(fallback: fallback, label: hint) {
            guard sources[route.screen] == route.source else { return nil }
            if let reason = blocked(fallback) { return reason }
            if resumeCastPreference {
                lastChange = Change(link: fallback, previous: .mini, preference: mode, automaticReturn: automatic)
                miniCast.stop()
            } else {
                applyRoute(fallback)
            }
            return nil
        }
    }

    private var undoRoute: (() -> Void)? {
        guard let change = lastChange, let current = sources[change.link.screen],
              (change.automaticReturn ? mode == "auto" && current != .mini : current == change.link.source),
              blocked(DisplayRoute(source: change.previous, screen: change.link.screen)) == nil else { return nil }
        return {
            lastChange = nil
            if change.link.screen == .studio { showStudio(change.previous) }
            else if change.previous == .mini {
                if mode != change.preference { set("mode", change.preference) }
                if mode == change.preference { chooseWindows("mini") }
            } else { chooseWindows(change.preference) }
        }
    }
    private var routeSummary: String {
        if projection.active { return projection.message }
        if miniCast.active { return miniCast.phase == .live ? miniCast.pointerNotice : miniCast.message }
        if miniDesktop.active && !miniDesktop.visible { return miniDesktop.message }
        if !projection.message.isEmpty { return projection.message }
        if !miniCast.message.isEmpty && !miniCast.background { return miniCast.message }
        if !miniDesktop.active && !miniDesktop.message.isEmpty { return miniDesktop.message }
        if transferring { return transferHint }
        return ""
    }
    private var screens: some View {
        let displayed = sources
        return VStack(alignment: .leading, spacing: 14) {
            DesktopDeviceMap(disconnect: disconnectAction, sources: displayed, detail: routeDetail, blocked: blocked,
                             connect: applyRoute, undo: undoRoute, summary: routeSummary)
            // Keep an exit while connecting or when a viewer has moved off the map.
            if projection.active && displayed[.studio] != .windows {
                Button(localized("停止 Windows 投屏", "Stop Windows projection")) { projection.stop() }
            }
            if miniCast.active && displayed[.windows] != .mini && miniCast.phase != .stopping {
                Button(localized("停止投屏", "Stop casting")) { miniCast.stop() }
            }
            if miniDesktop.active && (directStudio || displayed[.studio] != .mini) {
                HStack {
                    Label(localized("Mac Mini 远程桌面", "Mac Mini remote desktop"), systemImage: "macmini")
                    Spacer()
                    if miniDesktop.visible { Button(localized("显示窗口", "Show window")) { miniDesktop.show() } }
                    Button(localized("断开", "Disconnect")) { miniDesktop.disconnect() }
                }
            }
            Divider()
            DisclosureGroup(isExpanded: $moreSettings) {
                VStack(alignment: .leading, spacing: 18) {
                    display
                    Divider()
                    miniViewer
                    if !miniCast.active {
                        HStack {
                            Label(localized("在 Windows 查看 Mac Mini", "View Mac Mini on Windows"), systemImage: "display").font(.headline)
                            Spacer()
                            Button(localized("投到 Windows", "Cast to Windows")) {
                                applyRoute(DisplayRoute(source: .mini, screen: .windows))
                            }.disabled(castControlsDisabled || transferring)
                        }
                        Text(localized("网线直投 Mini 主屏，可从本机滑入控制 Mini。通过「连接桌面」可在本机播放声音。", "Mirror over Ethernet and move your pointer onto the Mini. Connect to its desktop for audio."))
                            .font(.callout).foregroundStyle(.secondary)
                    }
                    Divider()
                    arrangement
                    if MiniStudioPanel.installed {
                        Divider()
                        MiniStudioPanel()
                    }
                }.padding(.top, 15)
            } label: {
                HStack {
                    Text(localized("更多设置", "More settings")).font(.headline)
                    Spacer()
                    if !miniCast.active && !projection.active && phase == "off" && sharing && !pointer.isEmpty && pointer != "unavailable" {
                        Label(localized("跨屏鼠标", "Shared pointer"), systemImage: "computermouse")
                    }
                    if mode == "auto" { Text(localized("自动连接", "Automatic")) }
                    if miniCast.fast { Text(localized("快速切换", "Fast switching")) }
                }.font(.callout).foregroundStyle(.secondary)
            }
        }
    }

    private var tasks: some View {
        Picker(localized("屏幕共享", "Screen Sharing"), selection: $section) {
            Text(localized("屏幕", "Screens")).tag(Section.screens)
            Text(localized("文件传输", "Files")).tag(Section.files)
            Text(localized("音频", "Audio")).tag(Section.audio)
            Text(localized("OBS 录屏", "OBS")).tag(Section.recording)
        }.labelsHidden().pickerStyle(.segmented).fixedSize()
    }

    private var title: some View {
        Text(localized("屏幕共享", "Screen Sharing")).font(.largeTitle.bold()).fixedSize()
    }

    var body: some View {
        // The Mini runs its own casting supervisor, without the MacBook display agent.
        let book = Self.hasDisplay
        let hasScreens = book || MiniStudioPanel.installed
        VStack(alignment: .leading, spacing: 0) {
            if hasScreens {
                ViewThatFits(in: .horizontal) {
                    HStack { title; Spacer(minLength: 24); tasks }
                    VStack(alignment: .leading, spacing: 14) { title; tasks }
                }.padding(.bottom, 20)
            } else {
                title.padding(.bottom, 20)
            }
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    if hasScreens {
                        switch section {
                        case .screens:
                            if book { screens }
                            else { MiniStudioPanel(showsMap: true, studio: studio) }
                        case .files: FileTransfersView()
                        case .audio: sound
                        case .recording: ClipboardSettings()
                        }
                    } else {
                        FileTransfersView()
                        Divider()
                        ClipboardSettings()
                    }
                    if !failure.isEmpty { Text(failure).foregroundStyle(.secondary) }
                }
                .toggleStyle(DeviceSwitchStyle())
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 6).padding(.vertical, 4)
            }
            .modifier(WorkbenchScrollIndicator())
            .id(section)
        }
        .frame(maxWidth: 736, maxHeight: .infinity, alignment: .topLeading)
        .padding(28).frame(maxWidth: .infinity)
        .onAppear {
            update()
            if !projection.active && mode == "on" && phase == "live" { miniCast.prepare() }
        }.onReceive(timer) { _ in
            update()
            if mode != "on" && miniCast.background { miniCast.stop() }
        }
    }
}

// OBS reports its own permission at launch. Checking this app's TCC status would
// report CubeRoot Dev's permissions instead. Never read TCC or request keystrokes.
private struct OBSHotkeyAccess: View {
    private enum Access { case stopped, pending, granted, denied, unknown }
    private let bundle = "com.obsproject.obs-studio"
    @State private var access = Access.stopped
    @State private var launched: Date?
    @State private var installed: URL?

    private func refresh() {
        guard let app = NSRunningApplication.runningApplications(withBundleIdentifier: bundle).first,
              let start = app.launchDate else {
            if launched != nil || installed == nil { installed = NSWorkspace.shared.urlForApplication(withBundleIdentifier: bundle) }
            launched = nil
            access = .stopped
            return
        }
        if start == launched && (access == .granted || access == .denied) { return }
        installed = app.bundleURL
        launched = start
        access = Date().timeIntervalSince(start) < 8 ? .pending : .unknown
        let dir = supportRoot.appendingPathComponent("obs-studio/logs")
        guard let files = try? FileManager.default.contentsOfDirectory(at: dir, includingPropertiesForKeys: [.creationDateKey]),
              let url = files.filter({ $0.pathExtension == "txt" }).max(by: { $0.lastPathComponent < $1.lastPathComponent }),
              let info = try? url.resourceValues(forKeys: [.creationDateKey, .isRegularFileKey, .isSymbolicLinkKey]),
              info.isRegularFile == true, info.isSymbolicLink == false,
              let created = info.creationDate, created.timeIntervalSince(start) >= -1,
              let file = try? FileHandle(forReadingFrom: url) else { return }
        defer { try? file.close() }
        guard let data = try? file.read(upToCount: 16384) else { return }
        let log = String(decoding: data, as: UTF8.self)
        if log.contains("could not add global hotkeys") || log.contains("Permission for input monitoring denied") {
            access = .denied
        } else if log.contains("Permission for input monitoring granted") && log.contains("hotkeys-cocoa: Using keyboard layout") {
            access = .granted
        }
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(localized("后台快捷键", "Background hotkeys"))
                Spacer()
                switch access {
                case .stopped:
                    if let url = installed {
                        Button(localized("打开 OBS 并检查权限", "Open OBS to check access")) { NSWorkspace.shared.open(url) }
                    } else {
                        Link(localized("下载 OBS Studio", "Download OBS Studio"), destination: URL(string:"https://obsproject.com/download")!)
                    }
                case .pending: ProgressView().controlSize(.small)
                case .granted:
                    Label(localized("输入监控已授权", "Input Monitoring granted"), systemImage: "checkmark.circle")
                        .foregroundStyle(.secondary)
                case .denied, .unknown:
                    Button(localized("打开输入监控…", "Open Input Monitoring…")) {
                        NSWorkspace.shared.open(URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent")!)
                    }
                }
            }
            if access == .denied || access == .unknown {
                Text(access == .denied
                    ? localized("OBS 未获得后台按键权限。", "OBS cannot access background keystrokes.")
                    : localized("未能确认本次 OBS 的授权状态。", "Could not verify this OBS session."))
                Text(localized("在「隐私与安全 → 输入监控」中允许 OBS。若未列出，点「+」选择 OBS.app。停录后退出并重新打开 OBS，这里会自动复查。",
                    "Allow OBS in Privacy & Security → Input Monitoring. If missing, add OBS.app with +. After recording, quit and reopen OBS to recheck automatically."))
                    .font(.callout).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
            }
        }
        .help(localized("在 OBS 设置的「快捷键」中指定开始和停止录制的按键。", "Assign Start and Stop Recording under OBS Settings → Hotkeys."))
        .onAppear { refresh() }
        .onReceive(Timer.publish(every: 2, on: .main, in: .common).autoconnect()) { _ in refresh() }
    }
}

private struct ClipboardSettings: View {
    private static let name = "me.cuberoot.obs-clipboard"
    private let root = supportRoot.appendingPathComponent("CubeRoot/OBS Clipboard")
    private let plist = FileManager.default.homeDirectoryForCurrentUser
        .appendingPathComponent("Library/LaunchAgents/" + Self.name + ".plist")
    @State private var enabled = false
    @State private var state = ""
    @State private var errorText = ""
    private func agent(_ verb: String) throws -> Bool {
        let process = Process()
        process.executableURL = URL(fileURLWithPath: "/bin/launchctl")
        process.arguments = [verb, "gui/\(getuid())", plist.path]
        process.standardError = FileHandle.nullDevice
        try process.run()
        process.waitUntilExit()
        return process.terminationStatus == 0
    }
    private func change(_ on: Bool) {
        let fm = FileManager.default
        do {
            let file = root.appendingPathComponent("OBSClipboard")
            if on {
                guard let source = Bundle.main.executableURL?.deletingLastPathComponent().appendingPathComponent("OBSClipboard"),
                      fm.isExecutableFile(atPath: source.path) else { throw CocoaError(.fileNoSuchFile) }
                try fm.createDirectory(at: root, withIntermediateDirectories:true)
                try fm.createDirectory(at: plist.deletingLastPathComponent(), withIntermediateDirectories:true)
                try Data(contentsOf: source).write(to: file, options:.atomic)
                try fm.setAttributes([.posixPermissions:0o700], ofItemAtPath:file.path)
                let config: [String: Any] = ["Label": Self.name, "ProgramArguments":[file.path],
                    "KeepAlive":true, "RunAtLoad":true, "ProcessType":"Background", "LimitLoadToSessionType":"Aqua"]
                let data = try PropertyListSerialization.data(fromPropertyList:config,format:.xml,options:0)
                try data.write(to:plist, options:.atomic)
                guard try agent("bootstrap") else {
                    try? fm.removeItem(at: plist)
                    throw CocoaError(.executableLoad)
                }
            } else {
                guard try agent("bootout") else { throw CocoaError(.executableLoad) }
                try fm.removeItem(at: plist)
            }
            enabled = on
            state = ""
            errorText = ""
        } catch { errorText = error.localizedDescription }
    }
    private var message: String {
        if !errorText.isEmpty { return errorText }
        if enabled {
            switch state {
            case "copied": return localized("已复制上一次录屏，可用 ⌘V 粘贴。", "Last recording copied. Paste with ⌘V.")
            case "recording": return localized("正在录制，停录后自动复制。", "Recording. Will copy when stopped.")
            case "finalizing": return localized("等待视频写入完成…", "Waiting for the recording to finish…")
            case "error": return localized("未能确认录制文件，请检查 OBS 输出。", "Could not verify the recording. Check OBS output.")
            default: break
            }
        }
        return localized("停录后复制视频文件，替换剪贴板内容。不会自动发送。", "Copy the finished video file to the clipboard. Nothing is sent automatically.")
    }
    var body: some View {
        VStack(alignment:.leading, spacing:10) {
            HStack(spacing: 12) {
                if let url = NSWorkspace.shared.urlForApplication(withBundleIdentifier: "com.obsproject.obs-studio") {
                    Image(nsImage: NSWorkspace.shared.icon(forFile: url.path))
                        .resizable().frame(width: 54, height: 54).accessibilityHidden(true)
                }
                VStack(alignment: .leading, spacing: 5) {
                    Text("OBS Studio").font(.title3.bold())
                    if FileManager.default.isExecutableFile(atPath: supportRoot
                        .appendingPathComponent("obs-studio/plugins/cuberoot-region.plugin/Contents/MacOS/cuberoot-region").path) {
                        Label(localized("框选区域开始录制，再按一次框选快捷键停止。", "Select an area to start. Press the region shortcut again to stop."), systemImage: "rectangle.dashed")
                            .foregroundStyle(.secondary)
                    }
                }
            }
            Divider().padding(.vertical, 7)
            OBSHotkeyAccess()
            Divider().padding(.vertical, 7)
            Toggle(localized("录制结束后复制视频文件", "Copy video file after recording"),
                   isOn: Binding(get:{enabled},set:change))
            Label(message, systemImage: state == "recording" && enabled ? "record.circle" : "doc.on.clipboard")
                .font(.callout).foregroundStyle(.secondary)
        }
        .onAppear { enabled = FileManager.default.fileExists(atPath: plist.path) }
        .onReceive(Timer.publish(every: 1, on: .main, in: .common).autoconnect()) { _ in
            if enabled { state = (try? String(contentsOf:root.appendingPathComponent("status"),encoding:.utf8)) ?? "" }
        }
    }
}

// The Pro holds the same exclusive lease as Windows → Studio Display. The
// existing agent parks both third-screen capture and cross-device input while
// this descriptor is held. No video is routed through the control connection.
final class MiniWindowsCast: ObservableObject {
    static let shared = MiniWindowsCast()
    enum Phase { case idle, connecting, parking, waiting, standby, live, returning, stopping }
    @Published private(set) var phase = Phase.idle
    @Published private(set) var message = ""
    var running: Bool { phase != .idle }
    @Published private(set) var background = false
    @Published private(set) var fast = UserDefaults.standard.bool(forKey: "fastWindowsSwitch")
    var active: Bool { running && !background }
    @Published private(set) var directStudio: Bool?
    @Published private(set) var extendedDesktop = false
    @Published private(set) var mirrorStudio = UserDefaults.standard.bool(forKey: "miniMirrorStudio")
    private var restartForLayout = false
    func setMirror(_ mirror: Bool) {
        guard mirrorStudio != mirror else { return }
        mirrorStudio = mirror
        UserDefaults.standard.set(mirror, forKey: "miniMirrorStudio")
        if phase == .live {
            restartForLayout = true
            stop()
        } else if phase == .standby {
            prepareAfterStop = true
            stop()
        }
    }
    private var warm = false
    private var warmLease: Int32 = -1
    private var prepareAfterStop = false
    private var parked = false
    private var started = Date.distantPast
    private var returnTime = Date.distantPast
    private var lastPing: TimeInterval = 0
    private var lastPointer = false
    private var extended: Bool {
        (try? String(contentsOf: displayRoot.appendingPathComponent("mode"), encoding: .utf8)
            .trimmingCharacters(in: .whitespacesAndNewlines)) == "on"
    }
    var fastHint: String {
        if !fast {
            return warm && active ? localized("下次切换时结束待命。", "Standby ends on the next switch.") :
                localized("按需连接，只运行当前画面。", "Connect on demand. Only the current screen runs.")
        }
        if phase == .standby { return localized("Mac mini 已待命 · 仅在切换后传送画面。", "Mac mini ready. Video starts when selected.") }
        if phase == .returning { return localized("正在恢复第三屏…", "Restoring the third screen…") }
        if background { return localized("正在准备 Mac mini…", "Preparing Mac mini…") }
        if !warm && active { return localized("切回第三屏后开始待命。", "Standby starts when you return to Extend.") }
        if warm && phase == .live { return localized("第三屏连接已保留 · 虚拟屏已暂停。", "Extension link ready. Virtual display paused.") }
        return localized("选择第三屏后，Mac mini 会在后台采集画面待命，额外占用内存。", "On Extend, Mac mini captures in standby and uses extra memory.")
    }
    func setFast(_ enabled: Bool, extend: Bool) {
        fast = enabled
        UserDefaults.standard.set(enabled, forKey: "fastWindowsSwitch")
        if enabled && extend { prepare() }
        if !enabled && background { stop() }
    }
    func prepare() {
        guard fast && !running && extended else { return }
        launch(standby: true)
    }
    func extend() {
        if active && phase != .stopping && !(warm && fast && phase == .live) {
            let start = Date()
            watchDemandReturn(start)
        }
        if warm && fast && phase == .live {
            pointer.close()
            link?.send(MiniInput(action: .reset))
            link?.send(MiniInput(action: .ping))
            background = true
            phase = .returning
            message = ""
            deadline = now + 7
            returnTime = Date()
            unlock()
            checkReturn()
        } else if active {
            prepareAfterStop = fast
            stop()
        } else { prepare() }
    }
    private func watchDemandReturn(_ start: Date) {
        guard Date().timeIntervalSince(start) < 9 && extended else { return }
        if let text = try? String(contentsOf: displayRoot.appendingPathComponent("first-paint"), encoding:.utf8),
           let t = Double(text), t >= start.timeIntervalSince1970 {
            record("third", since: start, end: t, sourceWarm: false)
        } else {
            DispatchQueue.main.asyncAfter(deadline: .now()+0.1) { [weak self] in self?.watchDemandReturn(start) }
        }
    }
    private func checkReturn() {
        guard phase == .returning else { return }
        if let text = try? String(contentsOf: displayRoot.appendingPathComponent("first-paint"), encoding:.utf8),
           let t = Double(text), t >= returnTime.timeIntervalSince1970 {
            record("third", since: returnTime, end: t)
            phase = .standby
            deadline = now + 5
        } else {
            DispatchQueue.main.asyncAfter(deadline: .now()+0.025) { [weak self] in self?.checkReturn() }
        }
    }
    // Store only the last timing per direction. No screenshots or input logs.
    private func record(_ event: String, since start: Date, end: Double = Date().timeIntervalSince1970, sourceWarm: Bool? = nil) {
        let seconds = end - start.timeIntervalSince1970
        guard seconds >= 0, seconds < 30 else { return }
        let line = "\((sourceWarm ?? warm) ? "warm" : "demand") \(Int((seconds*1000).rounded())) ms"
        try? line.write(to: displayRoot.appendingPathComponent("last-" + event), atomically: true, encoding: .utf8)
    }
    @Published var receiverInput = !UserDefaults.standard.bool(forKey: "disableMiniReceiverInput") {
        didSet {
            UserDefaults.standard.set(!receiverInput, forKey: "disableMiniReceiverInput")
            if phase == .live { sendInputLease() }
        }
    }
    private func sendInputLease() {
        let ready = phase == .live && parked
        let pulse = ready && sharePointer ? pointer.heartbeat() : nil
        link?.send(MiniInput(action: .ping, pointerPulse: pulse, receiverInput: ready && receiverInput,
                             studioFocus: ready ? MiniDesktop.shared.studioFocus : nil))
    }
    @Published var sharePointer = !UserDefaults.standard.bool(forKey: "disableMiniPointer") {
        didSet {
            UserDefaults.standard.set(!sharePointer, forKey: "disableMiniPointer")
            if !sharePointer {
                pointer.close()
                if phase == .live { sendInputLease() }
            }
        }
    }
    @Published private var pointerState = ""
    private lazy var pointer = MiniSharedPointer(root: displayRoot, post: { [weak self] event in
        self?.link?.send(event)
    }, update: { [weak self] state in
        if self?.pointerState != state { self?.pointerState = state }
        if let self, !self.lastPointer, ["left","right","top","bottom"].contains(state) {
            self.lastPointer = true
            self.record("pointer", since: self.started)
        }
    })
    var pointerHelp: String {
        let edge: String
        switch pointerState {
        case "left": edge = localized("左", "left")
        case "right": edge = localized("右", "right")
        case "top": edge = localized("上", "top")
        case "bottom": edge = localized("下", "bottom")
        default: return localized("开启后，键盘会跟随鼠标控制 Mac Mini。按 Control 回到 MacBook Pro。", "When enabled, the keyboard follows the pointer to Mac Mini. Press Control to return to MacBook Pro.")
        }
        return localized("把鼠标移出屏幕\(edge)边缘，即可控制 Mac Mini。按 Control 回到 MacBook Pro。",
                         "Move the pointer past the \(edge) edge of the screen to control Mac Mini. Press Control to return to MacBook Pro.")
    }
    var pointerNotice: String {
        guard sharePointer else { return "" }
        switch pointerState {
        case "left", "right", "top", "bottom": return ""
        case "remote": return localized("键鼠正在控制 Mac Mini，按 Control 返回本机。", "Controlling Mac mini. Press Control to return.")
        case "keyboard": return localized("跨屏键盘不可用，键鼠已返回本机。请检查 CubeRoot Display 的设备控制权限。", "Keyboard unavailable. Input returned to this Mac. Check CubeRoot Display’s Accessibility access.")
        case "unavailable": return localized("鼠标留在本机，请检查 CubeRoot Display 的设备控制权限。", "Pointer stays here. Check CubeRoot Display’s Accessibility access.")
        case "mini": return localized("暂时只能看画面，请检查 Mini 的连接和 CubeRoot Mini 的设备控制权限。", "View only. Check the connection and CubeRoot Mini’s Accessibility access.")
        default: return localized("正在确认 Mini 的跨屏鼠标连接…", "Checking the Mini pointer connection…")
        }
    }
    private var link: MiniLink?
    private var lease: Int32 = -1
    private var acquired = Date.distantPast
    private var deadline: TimeInterval = 0
    private var timer: Timer?
    private var observer: NSObjectProtocol?
    private var now: TimeInterval { ProcessInfo.processInfo.systemUptime }

    private init() {
        observer = NotificationCenter.default.addObserver(forName: NSApplication.willTerminateNotification,
            object: nil, queue: .main) { [weak self] _ in self?.stop() }
    }

    func start() {
        guard !active && phase != .returning && phase != .stopping else { return }
        started = Date()
        lastPointer = false
        if background {
            background = false
            if phase == .standby { park() }
            else { message = localized("正在准备 Mac mini…", "Preparing Mac mini…") }
            return
        }
        launch(standby: false)
    }
    private func launch(standby: Bool) {
        warm = fast && extended
        let client = MiniLink()
        do { try client.run((warm ? "warm" : "windows") + (mirrorStudio ? "-mirror" : "")) }
        catch { message = error.localizedDescription; return }
        link = client
        background = standby
        phase = .connecting
        message = standby ? "" : localized("正在连接 Mac mini…", "Connecting to Mac mini…")
        deadline = now + 12
        client.configure(stream: true, cursor: false)
        let beat = Timer(timeInterval: 0.4, repeats: true) { [weak self] _ in self?.tick() }
        timer = beat
        RunLoop.main.add(beat, forMode: .common)
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            var data = Data()
            do {
                while let bytes = try MiniWire.readChunk(client.output, size: 1024) {
                    data.append(bytes)
                    while let packet = try MiniWire.take(&data, limit: 128) {
                        let status = String(decoding: packet, as: UTF8.self)
                        DispatchQueue.main.async { [weak self] in
                            guard let self, self.link === client else { return }
                            self.receive(status)
                        }
                    }
                }
            } catch {}
            DispatchQueue.main.async { [weak self] in
                guard let self, self.link === client else { return }
                if self.phase == .connecting {
                    self.message = localized("无法连接 Mini，请检查雷雳连接和 CubeRoot Mini 版本。", "Check Thunderbolt and the CubeRoot Mini version.")
                } else if self.phase != .stopping {
                    self.message = localized("Mac mini 投屏已断开。", "Mac mini casting disconnected.")
                }
                self.release()
            }
        }
    }

    private func receive(_ status: String) {
        guard phase != .stopping else { return }
        switch status {
        case "studio-extended", "studio-mirror":
            directStudio = true
            extendedDesktop = status == "studio-extended"
        case "extension-error":
            stop(localized("无法准备扩展屏，请检查 Mini 的显示器排列，或选择镜像。", "Check Mini display arrangement or choose mirroring."))
        case "armed" where phase == .connecting:
            if directStudio == nil { directStudio = false }
            if warm {
                phase = .waiting
                link?.send(MiniInput(action: .ping, startWindows: true))
            } else { park() }
        case "standby" where warm:
            if phase == .returning || phase == .standby { return }
            guard phase == .waiting && lease < 0 else {
                stop(localized("快速连接已中断。", "Fast connection interrupted."))
                return
            }
            if background {
                phase = .standby
                deadline = now + 5
                message = ""
            } else { park() }
        case let previous where warm && background && previous.hasPrefix("fps "):
            // A final update from the previous source can cross a return request.
            return
        case "keepalive" where warm:
            if phase == .standby { deadline = now + 5 }
        case "live" where phase == .waiting || (warm && phase == .parking):
            record("mini", since: started)
            lastPing = 0
            phase = .live
            deadline = now + 5
            message = "1920 × 1080"
            if parked { tick() }
        case let reply where reply.hasPrefix("pointer "):
            guard phase == .live && parked && sharePointer else { return }
            if let pulse = Int(reply.dropFirst(8)) { pointer.renew(pulse) }
            else { pointer.close("mini") }
        case "busy":
            stop(localized("Mini 已有 Windows 投屏会话。", "Mac mini is already casting to Windows."))
        case "screen":
            stop(localized("请检查 CubeRoot Mini 的录屏权限。", "Check CubeRoot Mini screen recording access."))
        case "reverse":
            stop(localized("请先关闭 Mini 上的反向屏幕共享窗口。", "Close the reverse Screen Sharing window on the Mini."))
        case "windows-error capture", "windows-error stream", "windows-error jpeg", "windows-error encode", "windows-error format", "display":
            stop(localized("Mini 无法生成投屏画面，请检查主屏和录屏权限。", "Check the Mini display and screen recording access."))
        case "windows-error ack", "windows-error heartbeat":
            stop(localized("Windows 已停止响应，请检查网线和接收程序。", "Windows stopped responding. Check the cable and receiver."))
        case let error where error.hasPrefix("windows-error"):
            stop(localized("无法连接 Windows，请检查网线和接收程序。", "Could not connect to Windows. Check the cable and receiver."))
        default:
            if phase == .live, status.hasPrefix("fps "), let fps = Int(status.dropFirst(4)), (0...120).contains(fps) {
                deadline = now + 5
                message = "1920 × 1080  ·  " + (fps == 0 ? localized("画面静止", "Static") : localized("\(fps) 帧/秒", "\(fps) fps"))
            } else if (phase == .live || phase == .waiting), ["mode off", "mode on", "mode auto"].contains(status) {
                // Only an explicit mode choice on the Windows tray/hotkey changes the preference.
                do {
                    try String(status.dropFirst(5)).write(to: displayRoot.appendingPathComponent("mode"), atomically: true, encoding: .utf8)
                    stop()
                } catch { stop(error.localizedDescription) }
            } else {
                stop(localized("无法投屏，请检查两端版本与显示器。", "Check the app versions and the Mini display."))
            }
        }
    }

    private func tick() {
        if now > deadline {
            if phase == .stopping { release() }
            else { stop(localized("投屏超时，请检查有线连接和 Windows 接收程序。", "Timed out. Check the wired connection and Windows receiver.")) }
            return
        }
        guard phase != .stopping else { return }
        if background && !extended { stop(); return }
        if now-lastPing >= 0.25 {
            lastPing = now
            sendInputLease()
        }
    }

    private func take(_ name: String) -> Int32 {
        let fd = open(displayRoot.appendingPathComponent(name).path, O_CREAT | O_RDWR | O_CLOEXEC | O_NOFOLLOW, 0o600)
        guard fd >= 0 else { return -1 }
        guard flock(fd, LOCK_EX | LOCK_NB) == 0 else { close(fd); return -1 }
        return fd
    }
    private func park() {
        if warm { warmLease = take("standby.lock") }
        guard !warm || warmLease >= 0 else { stop(localized("Windows 正忙，请稍后重试。", "Windows is busy. Try again shortly.")); return }
        lease = take("project.lock")
        guard lease >= 0 else {
            stop(localized("Windows 正在投屏，请先停止。", "Stop the current Windows projection first."))
            return
        }
        acquired = Date()
        parked = false
        phase = .parking
        deadline = now + 9
        message = localized("正在切换到 Mac mini…", "Switching to Mac mini…")
        checkParked()
    }
    private func checkParked() {
        guard lease >= 0 && !parked && (phase == .parking || phase == .live) else { return }
        guard Date().timeIntervalSince(acquired) < 8 else {
            stop(localized("第三屏未能安全暂停。", "The third screen could not be paused safely."))
            return
        }
        guard hasParked() else {
            DispatchQueue.main.asyncAfter(deadline: .now()+0.02) { [weak self] in self?.checkParked() }
            return
        }
        parked = true
        if phase == .live { lastPing = 0; tick(); return }
        phase = .waiting
        deadline = now + 12
        message = localized("等待 Windows 显示首帧…", "Waiting for the first frame…")
        if !warm { link?.send(MiniInput(action: .ping, startWindows: true)) }
    }
    private func hasParked() -> Bool {
        guard let bytes = try? Data(contentsOf: displayRoot.appendingPathComponent("status.json")),
              let report = try? JSONDecoder().decode(DisplayReport.self, from: bytes),
              report.phase == "projecting", report.time >= acquired.timeIntervalSince1970 else { return false }
        var ids = [CGDirectDisplayID](repeating: 0, count: 32)
        var count: UInt32 = 0
        guard CGGetOnlineDisplayList(32, &ids, &count) == .success, count > 0, count < 32,
              !ids.prefix(Int(count)).contains(where: {
                  CGDisplayVendorNumber($0) == 0x4567 && CGDisplayModelNumber($0) == 877 && CGDisplaySerialNumber($0) == 121207
              }) else { return false }
        return true
    }

    func stop(_ reason: String = "") {
        guard running, phase != .stopping else { return }
        pointer.close()
        phase = .stopping
        message = reason
        deadline = now + 3
        link?.close()
    }

    private func release() {
        pointer.close()
        timer?.invalidate()
        timer = nil
        link = nil
        unlock()
        phase = .idle
        background = false
        warm = false
        directStudio = nil
        extendedDesktop = false
        if restartForLayout {
            restartForLayout = false
            start()
        } else if prepareAfterStop {
            prepareAfterStop = false
            prepare()
        }
    }
    private func unlock() {
        parked = false
        if lease >= 0 { close(lease); lease = -1 }
        if warmLease >= 0 { close(warmLease); warmLease = -1 }
    }
}
