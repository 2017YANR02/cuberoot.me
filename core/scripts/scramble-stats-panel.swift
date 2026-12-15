import SwiftUI

struct ScrambleStatsPanel: View {
    private static let launcher = FileManager.default.homeDirectoryForCurrentUser
        .appendingPathComponent(".local/bin/跑打乱统计.command")
    static var available: Bool { FileManager.default.isExecutableFile(atPath: launcher.path) }

    private struct Status: Decodable {
        let state: String
        let progress: String
        let lines: String
        let log: String?

        var title: String {
            switch state {
            case "running": localized("运行中", "Running")
            case "complete": localized("上次运行已完成", "Last run completed")
            case "failed": localized("上次运行失败", "Last run failed")
            case "ended": localized("上次运行已结束", "Last run ended")
            default: localized("就绪", "Ready")
            }
        }
    }

    @ObservedObject var session: WorkbenchTerminal
    let origin: URL
    @State private var status: Status?
    @State private var statusError = ""
    @State private var confirmStop = false

    // Use the same activity check and log selection as the dashboard.
    private func refresh() async {
        var request = URLRequest(url: origin.appendingPathComponent("scramble-stats"))
        request.setValue("1", forHTTPHeaderField: "X-CubeRoot-Device-Preview")
        do {
            let (data, _) = try await URLSession.shared.data(for: request)
            status = try JSONDecoder().decode(Status.self, from: data)
            statusError = ""
        } catch {
            if !Task.isCancelled { statusError = error.localizedDescription }
        }
    }

    private func openLog() {
        guard let name = status?.log, !name.contains("/"), name.hasSuffix(".log") else { return }
        let folder = FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent(".local/state/cuberoot/scramble-stats")
        NSWorkspace.shared.open(folder.appendingPathComponent(name))
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text(localized("打乱统计", "Scramble Statistics")).font(.largeTitle.bold())
            HStack {
                if session.running {
                    Button(localized("停止", "Stop")) { confirmStop = true }
                        .confirmationDialog(localized("停止当前统计任务？", "Stop the current statistics job?"),
                                            isPresented: $confirmStop, titleVisibility: .visible) {
                            Button(localized("停止", "Stop"), role: .destructive) { session.stop() }
                        }
                } else {
                    Button(localized("运行并发布", "Run and Publish")) { session.run([Self.launcher.path]) }
                        .buttonStyle(.borderedProminent)
                        .disabled(status == nil || status?.state == "running" || !statusError.isEmpty)
                    Button(localized("查看计划", "View Plan")) { session.run([Self.launcher.path, "--plan"]) }
                        .help(localized("只查看计划，不计算或发布。", "Show the plan without computing or publishing."))
                }
                Spacer()
                Button(localized("打开完整日志", "Open Full Log"), action: openLog)
                    .disabled(status?.log == nil)
            }
            if !statusError.isEmpty { Text(statusError).textSelection(.enabled) }
            if !session.error.isEmpty { Text(session.error).textSelection(.enabled) }
            if let terminal = session.terminal {
                WorkbenchTerminalView(view: terminal)
                    .id(ObjectIdentifier(terminal))
                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
            } else if let status {
                Text(status.title).font(.headline)
                if !status.progress.isEmpty { Text(status.progress).foregroundStyle(.secondary) }
                ScrollView {
                    Text(status.lines).font(.system(.callout, design: .monospaced))
                        .textSelection(.enabled).frame(maxWidth: .infinity, alignment: .leading)
                }
            } else if statusError.isEmpty { ProgressView() }
        }
        .padding(24)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .task(id: session.running) {
            repeat {
                await refresh()
                try? await Task.sleep(for: .seconds(3))
            } while !Task.isCancelled
        }
    }
}
