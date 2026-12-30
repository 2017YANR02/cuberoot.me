import AppKit
import SwiftUI

private struct CleanupReport: Decodable {
    struct Entry: Decodable {
        let name, src, dst: String
        let date: Double
    }
    let enabled: Bool
    let date: Double
    let rows: [String: String]
    let history: [Entry]
}

struct UpdateCleanupPanel: View {
    @State private var report: CleanupReport?
    @State private var running = false
    @State private var failed = false
    private let root = FileManager.default.homeDirectoryForCurrentUser
        .appendingPathComponent("Library/Application Support/CubeRoot/UpdateCleanup")

    private func run(_ action: String) {
        guard !running else { return }
        running = true
        failed = false
        DispatchQueue.global(qos: .utility).async {
            let result: CleanupReport? = try? {
                guard let script = Bundle.main.path(forResource: "update-cleanup", ofType: "py") else {
                    throw CocoaError(.fileNoSuchFile)
                }
                let task = Process()
                let pipe = Pipe()
                task.executableURL = URL(fileURLWithPath: "/usr/bin/python3")
                task.arguments = ["-I", script, action]
                task.standardOutput = pipe
                try task.run()
                let data = pipe.fileHandleForReading.readDataToEndOfFile()
                task.waitUntilExit()
                guard task.terminationStatus == 0 else { throw CocoaError(.fileReadUnknown) }
                return try JSONDecoder().decode(CleanupReport.self, from: data)
            }()
            DispatchQueue.main.async {
                report = result ?? report
                running = false
                failed = result == nil
            }
        }
    }

    private func status(_ code: String) -> String {
        switch code {
        case "clear": localized("没有残留", "Nothing to remove")
        case "held": localized("尚未确认更新完成，已保留", "Update unconfirmed, kept")
        case "denied": localized("无访问权限，已保留", "Access denied, kept")
        case "busy": localized("正在使用，已保留", "In use, kept")
        case "waiting": localized("更新未满一小时，已保留", "Less than an hour old, kept")
        case "moved": localized("已移到废纸篓", "Moved to Trash")
        default: localized("检查未完成，请查看访问权限或签名", "Check incomplete. Review permissions or signature.")
        }
    }

    private func timestamp(_ time: Double) -> String {
        Date(timeIntervalSince1970: time).formatted(date: .abbreviated, time: .shortened)
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 22) {
                Text(localized("更新清理", "Update Cleanup")).font(.largeTitle.bold())
                Toggle(localized("自动清理更新残留", "Automatically clean up after updates"),
                       isOn: Binding(get: { report?.enabled ?? false },
                                     set: { run($0 ? "enable" : "disable") }))
                    .toggleStyle(.switch).disabled(running || report == nil)
                Text(localized("登录时和每小时检查下列应用。只将确认已替换的副本移到废纸篓。退出 CubeRoot Dev 后仍会检查。",
                               "Checks the apps below at login and hourly, even when CubeRoot Dev is closed. Only verified, superseded copies go to Trash."))
                    .foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
                ForEach(["Quark", "Copilot", "Discord"], id: \.self) { name in
                    HStack {
                        Text(name == "Quark" ? localized("夸克", "Quark") : name == "Copilot" ? "Copilot Computer Use" : name)
                            .font(.headline)
                        Spacer()
                        Text(report?.rows[name].map(status) ?? localized("尚未检查", "Not checked"))
                            .foregroundStyle(.secondary)
                    }
                }
                HStack {
                    Button(localized("立即检查并清理", "Check and Clean Now")) { run("clean") }
                        .buttonStyle(.borderedProminent).buttonBorderShape(.capsule).disabled(running)
                    if running { ProgressView().controlSize(.small) }
                    if let date = report?.date, date > 0 {
                        Text(timestamp(date)).foregroundStyle(.secondary)
                    }
                }
                if failed {
                    Text(localized("操作失败，请重试或检查后台项目权限。", "Operation failed. Retry or check background item permissions."))
                }
                Divider()
                HStack {
                    Text(localized("清理记录", "Cleanup History")).font(.title2.bold())
                    Spacer()
                    Button(localized("打开记录目录", "Show Records")) { NSWorkspace.shared.open(root) }
                        .buttonStyle(.borderless)
                }
                if let history = report?.history, history.isEmpty {
                    Text(localized("暂无清理记录", "No items moved yet")).foregroundStyle(.secondary)
                }
                ForEach(report?.history ?? [], id: \.dst) { item in
                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Text(item.name).font(.headline)
                            Text(timestamp(item.date)).foregroundStyle(.secondary)
                            Spacer()
                            if FileManager.default.fileExists(atPath: item.dst) {
                                Button(localized("在废纸篓中显示", "Show in Trash")) {
                                    NSWorkspace.shared.activateFileViewerSelecting([URL(fileURLWithPath: item.dst)])
                                }.buttonStyle(.borderless)
                            }
                        }
                        Text(item.src).font(.caption).foregroundStyle(.secondary).textSelection(.enabled)
                    }
                }
            }
            .frame(maxWidth: 680, alignment: .leading)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(24)
        }
        .modifier(WorkbenchScrollIndicator())
        .onAppear { run("status") }
        .onReceive(NotificationCenter.default.publisher(for: NSApplication.didBecomeActiveNotification)) { _ in run("status") }
    }
}
