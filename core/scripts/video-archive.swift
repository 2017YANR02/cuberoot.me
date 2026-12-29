import AppKit
import SwiftUI

private struct ArchiveEvent: Decodable {
    let stage: String?
    let processed, total, moved, review: Int?
    let eta: Double?
    let report, error: String?
    let finished: Bool?
}

// Owned by the app delegate so navigating away never disconnects the log reader.
@MainActor
final class VideoArchive: ObservableObject {
    enum Details { case competition, competitor }
    @Published var details: Details?
    @Published private(set) var running = false
    @Published fileprivate var stopping = false
    @Published fileprivate var folder: URL?
    @Published fileprivate var report: URL?
    @Published fileprivate var stage = ""
    @Published fileprivate var error = ""
    @Published fileprivate var processed = 0
    @Published fileprivate var total = 0
    @Published fileprivate var moved = 0
    @Published fileprivate var review = 0
    @Published fileprivate var eta: Double?
    private var process: Process?
    private var finished = false

    init() {
        guard let root = launcherEnvironment()["CUBEROOT_REPO"] else { return }
        let archive = URL(fileURLWithPath: root).appendingPathComponent(".local-data/video-by-face/archive")
        let overview = archive.appendingPathComponent("整理进度.html")
        let last = archive.appendingPathComponent("latest.json")
        var choices = [overview]
        if let data = try? Data(contentsOf: last),
           let event = try? JSONDecoder().decode(ArchiveEvent.self, from: data),
           let file = event.report {
            let url = URL(fileURLWithPath: file).resolvingSymlinksInPath()
            if url.path.hasPrefix(archive.resolvingSymlinksInPath().appendingPathComponent("runs").path + "/"),
               url.lastPathComponent == "index.html" { choices.append(url) }
        }
        self.report = choices.filter { FileManager.default.fileExists(atPath: $0.path) }.max {
            ((try? $0.resourceValues(forKeys: [.contentModificationDateKey]))?.contentModificationDate ?? .distantPast)
            < ((try? $1.resourceValues(forKeys: [.contentModificationDateKey]))?.contentModificationDate ?? .distantPast)
        }
    }

    fileprivate func choose(_ sort: VideoSort) {
        guard !running else { return }
        let picker = NSOpenPanel()
        picker.canChooseFiles = false
        picker.canChooseDirectories = true
        picker.allowsMultipleSelection = false
        picker.directoryURL = (folder ?? sort.source)?.deletingLastPathComponent()
        picker.message = localized("请选择一场已传完的比赛，例如 261206 Lishui Open 2026。",
                                   "Choose a fully transferred competition folder, e.g. 261206 Lishui Open 2026.")
        guard picker.runModal() == .OK, let url = picker.url else { return }
        let name = url.lastPathComponent
        let prefix = String(name.prefix(6))
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US_POSIX")
        format.dateFormat = "yyMMdd"
        guard name.range(of: #"^[0-9]{6} +\S"#, options: .regularExpression) != nil,
              let date = format.date(from: prefix), format.string(from: date) == prefix else {
            error = localized("目录名请使用六位日期、空格和比赛名，例如 261206 Lishui Open 2026。",
                              "Use a six-digit date, a space and the competition name, e.g. 261206 Lishui Open 2026.")
            return
        }
        let alert = NSAlert()
        alert.messageText = localized("确认整场比赛已传输完成？", "Has the entire competition finished transferring?")
        alert.informativeText = url.path + "\n\n" + localized(
            "将按选手、项目、轮次和成绩移动并重命名原片，不复制、不删除视频。仍有文件传输或排队时请取消。",
            "Move and rename originals by competitor, event, round and result. No videos are copied or deleted. Cancel if transfers are still active or queued.")
        alert.addButton(withTitle: localized("已传完，移动整理", "Transfer Complete, Move Videos"))
        alert.addButton(withTitle: localized("取消", "Cancel"))
        guard alert.runModal() == .alertFirstButtonReturn else { return }
        sort.refresh()
        guard !running, !sort.running, sort.timer == nil, sort.review == nil else { return }
        start(url)
    }

    private func start(_ url: URL) {
        let env = launcherEnvironment()
        guard let root = env["CUBEROOT_REPO"] else {
            error = localized("找不到项目目录。", "Project folder unavailable.")
            return
        }
        let task = Process()
        let output = Pipe()
        task.executableURL = URL(fileURLWithPath: "/usr/bin/env")
        task.currentDirectoryURL = URL(fileURLWithPath: root).appendingPathComponent("scripts/video-by-face")
        task.arguments = ["uv", "run", "--quiet", "--locked", "python", "-X", "utf8",
                          "competition_archive.py", url.path, "--apply", "--confirmed-complete"]
        task.environment = env.merging(["PYTHONUNBUFFERED": "1"]) { _, new in new }
        task.standardOutput = output
        task.standardError = output
        task.standardInput = FileHandle.nullDevice
        do { try task.run() } catch { self.error = error.localizedDescription; return }
        process = task
        folder = url
        running = true
        finished = false
        error = ""
        report = nil
        processed = 0
        total = 0
        moved = 0
        review = 0
        eta = nil
        stage = localized("正在检查视频", "Checking videos")
        Task.detached(priority: .utility) {
            var diagnostic = ""
            let decoder = JSONDecoder()
            do {
                for try await line in output.fileHandleForReading.bytes.lines {
                    if let event = try? decoder.decode(ArchiveEvent.self, from: Data(line.utf8)) {
                        await self.receive(event)
                    } else if !line.isEmpty {
                        diagnostic = String(line.prefix(400))
                    }
                }
            } catch {
                diagnostic = error.localizedDescription
                if task.isRunning { task.interrupt() }
            }
            task.waitUntilExit()
            await self.complete(task.terminationStatus, diagnostic)
        }
    }

    private func receive(_ event: ArchiveEvent) {
        if let text = event.stage { stage = text }
        if let count = event.total { total = count }
        if let count = event.processed { processed = count }
        if let count = event.moved { moved = count }
        if let count = event.review { review = count }
        eta = event.eta
        if let path = event.report, path.hasPrefix("/"), path.lowercased().hasSuffix(".html") {
            report = URL(fileURLWithPath: path)
        }
        if let text = event.error, !text.isEmpty { error = text }
        if event.finished == true { finished = true }
    }

    private func complete(_ code: Int32, _ diagnostic: String) {
        if stopping {
            stage = localized("已停止", "Stopped")
        } else if code == 0 && finished && error.isEmpty {
            stage = localized("整理完成", "Finished")
        } else {
            stage = localized("整理未完成", "Incomplete")
            if error.isEmpty { error = diagnostic.isEmpty ? localized("请检查素材和日志。", "Check the files and logs.") : diagnostic }
        }
        stopping = false
        process = nil
        running = false
    }

    func stop() {
        guard !stopping, let process, process.isRunning else { return }
        stopping = true
        process.interrupt()
    }

    fileprivate func openReport() {
        if let report, !NSWorkspace.shared.open(report) {
            error = localized("暂时无法打开整理报告。", "Could not open the report.")
        }
    }
}

struct VideoArchivePanel: View {
    @ObservedObject var archive: VideoArchive
    @ObservedObject var sort: VideoSort
    let uploading: Bool
    @State private var confirmStop = false

    private var visibleDetails: VideoArchive.Details? {
        if archive.running { return .competition }
        if sort.running || sort.review != nil { return .competitor }
        return archive.details
    }

    private var organizer: some View {
        Menu {
            Button {
                archive.choose(sort)
                if archive.running || archive.report != nil || !archive.error.isEmpty {
                    archive.details = .competition
                }
            } label: {
                Label(localized("一键整理比赛", "Organize Competition"), systemImage: "folder.badge.gearshape")
            }
            .disabled(uploading || sort.timer != nil || sort.review != nil)
            Button {
                if sort.review != nil { sort.openReview() } else { sort.choose() }
                if sort.source != nil { archive.details = .competitor }
            } label: {
                Label(localized("按选手分类", "Sort by Competitor"), systemImage: "person.crop.rectangle.stack")
            }
            .disabled(sort.timer != nil)
            Button {
                sort.openTimer()
                if sort.timer != nil { archive.details = nil }
            } label: {
                Label(localized("按成绩改名", "Rename by Time"), systemImage: "stopwatch")
            }
            .disabled(sort.review != nil)
        } label: {
            Label(localized("一键整理比赛", "Organize Competition"), systemImage: "folder.badge.gearshape")
        }
        .menuStyle(.button)
        .menuIndicator(.visible)
        .buttonStyle(.borderedProminent)
        .controlSize(.large)
        .fixedSize()
        .disabled(archive.running || sort.running)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 12) {
                organizer
                Spacer()
                if visibleDetails == .competition, archive.report != nil {
                    Button(localized("查看报告", "View Report")) { archive.openReport() }
                }
                if archive.running {
                    Button(archive.stopping ? localized("正在停止", "Stopping") : localized("停止", "Stop"),
                           role: .destructive) { confirmStop = true }
                        .buttonStyle(.link).foregroundStyle(.red).disabled(archive.stopping)
                        .confirmationDialog(localized("停止整理并保留已移动的视频？", "Stop and keep videos already moved?"),
                                            isPresented: $confirmStop, titleVisibility: .visible) {
                            Button(localized("停止整理", "Stop Organizing"), role: .destructive) { archive.stop() }
                        }
                } else if visibleDetails != nil, !sort.running, sort.review == nil {
                    Button { archive.details = nil } label: {
                        Label(localized("收起详情", "Hide Details"), systemImage: "chevron.up")
                            .labelStyle(.iconOnly)
                    }
                    .buttonStyle(.plain)
                    .help(localized("收起详情", "Hide Details"))
                }
            }
            switch visibleDetails {
            case .competition: competitionDetails
            case .competitor: VideoSortPanel(sort: sort)
            case nil: EmptyView()
            }
        }
        .task {
            // 分类进程可独立运行，详情收起时也要检测并恢复进度。
            while !Task.isCancelled {
                sort.refresh()
                try? await Task.sleep(nanoseconds: 1_000_000_000)
            }
        }
    }

    @ViewBuilder private var competitionDetails: some View {
        if let folder = archive.folder {
            Text(folder.path).lineLimit(1).truncationMode(.middle).textSelection(.enabled)
            HStack {
                Text(archive.stage).lineLimit(1).help(archive.stage)
                Spacer()
                if archive.total > 0 {
                    Text("\(archive.processed) / \(archive.total)")
                } else if archive.running {
                    ProgressView().controlSize(.small)
                }
                if archive.running, !archive.stopping, let eta = archive.eta, eta > 0 {
                    let seconds = Int(min(eta.rounded(.up), 86_400_000))
                    Text(localized("预计剩余", "Remaining") + String(format: " %d:%02d", seconds / 60, seconds % 60))
                }
            }.monospacedDigit()
            if archive.total > 0 {
                ProgressView(value: Double(max(0, min(archive.processed, archive.total))), total: Double(archive.total))
                HStack(spacing: 16) {
                    Text(localized("已移动", "Moved") + " \(archive.moved)")
                    Text(localized("待复核", "To review") + " \(archive.review)")
                }.foregroundStyle(.secondary).monospacedDigit()
            }
        }
        if !archive.error.isEmpty {
            Text(archive.error).font(.callout).foregroundStyle(.red).textSelection(.enabled)
        }
    }
}
