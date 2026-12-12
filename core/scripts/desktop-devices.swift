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
    @StateObject private var projection = WindowsProjection()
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
        if projection.active || phase == "projecting" { return localized("Windows 投到 Studio Display", "Windows on Studio Display") }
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
    private var display: some View {
        VStack(alignment: .leading, spacing: 15) {
            Label("Alienware M17 R4", systemImage: "display").font(.title3.bold())
            HStack {
                Text(localized("当前模式", "Current mode"))
                Spacer()
                Text(status).fontWeight(.semibold)
                    .foregroundStyle(["live", "off", "projecting"].contains(phase) || projection.active ? Color.accentColor : Color.secondary)
            }.accessibilityElement(children: .combine)
            if !projection.active && phase != "projecting" {
                HStack {
                    Text(localized("连接偏好", "Connection preference"))
                    Spacer()
                    Picker(localized("连接偏好", "Connection preference"), selection: Binding(get: { mode }, set: { set("mode", $0) })) {
                        Text(localized("自动连接", "Automatic")).tag("auto")
                        Text(localized("第三屏", "Extend")).tag("on")
                        Text(localized("独立 Windows", "Windows only")).tag("off")
                    }.pickerStyle(.segmented).labelsHidden().fixedSize()
                }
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
                        line(localized("画面", "Picture"), "1920 × 1080   ·   60 Hz")
                        line(localized("上秒画面更新", "Updates last second"), localized("\(fps) 帧（静止时降低）", "\(fps) frames (fewer when idle)"))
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
                    HStack {
                        Button(localized("显示器排列…", "Arrange Displays…")) { settings("com.apple.Displays-Settings.extension") }
                        if FileManager.default.fileExists(atPath: displayRoot.appendingPathComponent("arrangements.json").path) {
                            Text(localized("重连时自动恢复上次排列", "Restore the last arrangement on reconnect")).font(.callout).foregroundStyle(.secondary)
                        }
                    }
                }
                Text(localized("在 Windows 上按 Ctrl + Alt + F12 切换模式。", "Press Ctrl + Alt + F12 on Windows to switch modes."))
                    .font(.callout).foregroundStyle(.secondary)
            }
            HStack {
                Text(localized("Windows 桌面", "Windows desktop"))
                Spacer()
                Button {
                    if projection.active { projection.stop() } else { projection.start(in: displayRoot) }
                } label: {
                    Label(projection.active ? localized("停止投屏", "Stop projection") : localized("投到 Studio Display", "Show on Studio Display"),
                          systemImage: projection.active ? "stop.circle" : "rectangle.on.rectangle")
                }
            }
            if !projection.message.isEmpty {
                Text(projection.message).font(.callout).foregroundStyle(.secondary)
            }
        }
    }
    private var sound: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Label(localized("音频", "Audio"), systemImage: "waveform").font(.title3.bold())
                Spacer()
                Picker("Mac", selection: $remote) {
                    Text("MacBook Pro").tag(false)
                    Text("Mac mini").tag(true)
                }.labelsHidden().pickerStyle(.segmented).frame(maxWidth: 240)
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
        }
        .onChange(of: remote) { _, selected in if selected { remoteAudio() } }
    }
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                Text(localized("桌面联动", "Desktop Devices")).font(.largeTitle.bold())
                FileTransfersView()
                Divider()
                ClipboardSettings()
                if Self.hasDisplay {
                    Divider()
                    display
                    Divider()
                    sound
                }
                if !failure.isEmpty { Text(failure).foregroundStyle(.secondary) }
            }.toggleStyle(DeviceSwitchStyle()).frame(maxWidth: 660).padding(28).frame(maxWidth: .infinity)
        }.onAppear { update() }.onReceive(timer) { _ in update() }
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
            Label("OBS Studio", systemImage:"record.circle").font(.title3.bold())
            OBSHotkeyAccess()
            Toggle(localized("录制结束后复制视频文件", "Copy video file after recording"),
                   isOn: Binding(get:{enabled},set:change))
            Text(message).font(.callout).foregroundStyle(.secondary)
        }
        .onAppear { enabled = FileManager.default.fileExists(atPath: plist.path) }
        .onReceive(Timer.publish(every: 1, on: .main, in: .common).autoconnect()) { _ in
            if enabled { state = (try? String(contentsOf:root.appendingPathComponent("status"),encoding:.utf8)) ?? "" }
        }
    }
}
