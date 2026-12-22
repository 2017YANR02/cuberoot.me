import AppKit
import SwiftUI

private struct VideoSortProgress: Decodable {
    let source: String
    let output: String
    let mode: String?
    let state: String
    let total: Int
    let matched: Int
    let unknown: Int
    let trashed: Int?
    let failed: Int
    let started: Double
    let pid: Int32
    let groups: [String: Int]
    var processed: Int { matched + unknown + failed + (trashed ?? 0) }
    var active: Bool { state == "running" && pid > 0 && kill(pid, 0) == 0 }
}

@MainActor
final class VideoSort: ObservableObject {
    @Published fileprivate var progress: VideoSortProgress?
    @Published var source: URL?
    @Published var error = ""
    @Published var launching = false
    @Published var stopping = false
    @Published private(set) var review: VideoReview?
    @Published private(set) var timer: VideoTimerReview?
    private let environment = launcherEnvironment()
    private var root: URL? { environment["CUBEROOT_REPO"].map { URL(fileURLWithPath: $0) } }
    private var data: URL? { root?.appendingPathComponent(".local-data/video-by-face") }
    private var status: URL? { data?.appendingPathComponent("latest.json") }
    var running: Bool { launching || progress?.active == true }
    var references: URL? { data?.appendingPathComponent("person") }

    func openTimer() {
        if let timer { timer.show(); return }
        refresh()
        guard !running, review == nil, let root else { return }
        let picker = NSOpenPanel()
        picker.canChooseDirectories = true
        picker.canChooseFiles = false
        picker.prompt = localized("识别成绩", "Read Times")
        picker.message = localized("只识别所选文件夹中的视频，不包含子文件夹。", "Read videos directly in this folder only.")
        picker.directoryURL = progress.map { URL(fileURLWithPath: $0.output) }.flatMap {
            FileManager.default.fileExists(atPath: $0.path) ? $0 : nil
        } ?? source
        guard picker.runModal() == .OK, let folder = picker.url else { return }
        timer = VideoTimerReview(root: root, folder: folder, environment: environment) { [weak self] in
            self?.timer = nil
        }
        timer?.show()
    }

    func openReview() {
        if let review { review.show(); return }
        refresh()
        guard !running, timer == nil, let root, let progress, progress.unknown > 0 else { return }
        let panel = VideoReview(root: root, output: URL(fileURLWithPath: progress.output),
                                environment: environment, refresh: { [weak self] in self?.refresh() },
                                onClose: { [weak self] in self?.review = nil })
        review = panel
        panel.show()
    }

    func refresh() {
        guard let status, let bytes = try? Data(contentsOf: status),
              let value = try? JSONDecoder().decode(VideoSortProgress.self, from: bytes) else { return }
        progress = value
        if source == nil || value.active { source = URL(fileURLWithPath: value.source) }
        if !value.active { stopping = false }
    }

    func select(_ url: URL) {
        guard !running else { return }
        error = ""
        source = url
    }

    func choose() {
        let picker = NSOpenPanel()
        picker.canChooseFiles = false
        picker.canChooseDirectories = true
        picker.allowsMultipleSelection = false
        picker.prompt = localized("选择视频文件夹", "Select Video Folder")
        picker.directoryURL = source?.deletingLastPathComponent()
        if picker.runModal() == .OK, let url = picker.url { select(url) }
    }

    func openReferences() {
        guard let references else { return }
        do {
            try FileManager.default.createDirectory(at: references, withIntermediateDirectories: true)
            NSWorkspace.shared.open(references)
        } catch { self.error = error.localizedDescription }
    }

    func stop() {
        guard let status, let progress, progress.active else { return }
        do {
            try Data(String(progress.pid).utf8).write(to: status.appendingPathExtension("stop"), options: .atomic)
            stopping = true
        } catch { self.error = error.localizedDescription }
    }

    func start() {
        refresh()
        guard !running, review == nil, timer == nil, let source, let root, let data, let status else { return }
        let fm = FileManager.default
        var output = source.path + " 按选手分类"
        var index = 2
        while fm.fileExists(atPath: output) {
            output = source.path + " 按选手分类 " + String(index)
            index += 1
        }
        let task = Process()
        let log = data.appendingPathComponent("last-run.log")
        do {
            try fm.createDirectory(at: data, withIntermediateDirectories: true)
            try Data().write(to: log, options: .atomic)
            let handle = try FileHandle(forWritingTo: log)
            defer { try? handle.close() }
            task.executableURL = URL(fileURLWithPath: "/usr/bin/env")
            task.currentDirectoryURL = root
            task.arguments = ["node", "scripts/video-by-face/process-videos.mts", source.path,
                              "--apply", "--move", "--workers", "3", "--output", output]
            task.environment = environment.merging(["VIDEO_SORT_PROGRESS": status.path, "PYTHONUNBUFFERED": "1"]) { _, new in new }
            task.standardOutput = handle
            task.standardError = handle
            task.terminationHandler = { [weak self] proc in
                let code = proc.terminationStatus
                DispatchQueue.main.async {
                    guard let self else { return }
                    self.launching = false
                    self.refresh()
                    self.stopping = false
                    if code != 0 {
                        let text = (try? String(contentsOf: log, encoding: .utf8)) ?? ""
                        self.error = String(text.suffix(500))
                        if self.error.isEmpty { self.error = localized("分类失败，请检查素材和照片库。", "Check your videos and reference photos.") }
                    }
                }
            }
            try task.run()
            error = ""
            launching = true
        } catch { self.error = error.localizedDescription }
    }
}

struct VideoSortPanel: View {
    @ObservedObject var sort: VideoSort
    @State private var confirmStop = false

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Label(localized("按选手分类", "Sort by Competitor"), systemImage: "person.crop.rectangle.stack").font(.headline)
                Spacer()
                Button(localized("选手照片库", "Reference Photos")) { sort.openReferences() }
                    .buttonStyle(.link)
            }
            if let source = sort.source {
                Text(source.path).lineLimit(1).truncationMode(.middle).textSelection(.enabled)
            }
            HStack(spacing: 12) {
                Button(localized("选择文件夹…", "Choose Folder…")) { sort.choose() }.disabled(sort.running)
                if sort.running {
                    if sort.progress?.active == true {
                        Button(sort.stopping ? localized("正在停止", "Stopping") : localized("停止", "Stop"), role: .destructive) {
                            confirmStop = true
                        }.disabled(sort.stopping)
                        .confirmationDialog(localized("停止分类并保留已整理的视频？", "Stop sorting and keep the videos already sorted?"),
                                            isPresented: $confirmStop, titleVisibility: .visible) {
                            Button(localized("停止分类", "Stop Sorting"), role: .destructive) { sort.stop() }
                        }
                    } else {
                        ProgressView().controlSize(.small)
                        Text(localized("正在准备分类", "Preparing to sort"))
                    }
                } else if sort.source != nil {
                    Button(localized("移动分类", "Move and Sort")) { sort.start() }.buttonStyle(.borderedProminent)
                        .disabled(sort.review != nil || sort.timer != nil)
                        .help(localized("将原片直接移到旁边的分类目录，保留文件名，不创建副本。",
                                        "Move originals to a sibling folder. Keep file names and create no copies."))
                }
                Spacer()
                if let p = sort.progress, sort.source?.path == p.source, p.matched + p.unknown > 0, !sort.launching || p.active {
                    Button(localized("查看结果", "Show Results")) {
                        if !NSWorkspace.shared.open(URL(fileURLWithPath: p.output)) {
                            sort.error = localized("无法打开结果目录，请检查磁盘连接。", "Check the drive connection.")
                        }
                    }
                }
            }
            if let p = sort.progress, sort.source?.path == p.source, p.total > 0, !sort.launching || p.active {
                progressView(p)
            } else if !sort.running {
                Text(localized("也可拖入视频文件夹。原片直接移到旁边的分类目录，保留文件名，不创建副本。",
                               "Drop a video folder here. Originals move to a sibling folder with their names unchanged."))
                    .foregroundStyle(.secondary)
            }
            if !sort.error.isEmpty {
                Text(sort.error).font(.callout).foregroundStyle(.red).textSelection(.enabled)
            }
        }
        .task {
            while !Task.isCancelled {
                sort.refresh()
                try? await Task.sleep(nanoseconds: 1_000_000_000)
            }
        }
    }

    private func progressView(_ p: VideoSortProgress) -> some View {
        let elapsed = Date().timeIntervalSince1970 - p.started
        let remaining = max(0, Int(elapsed * Double(p.total - p.processed) / Double(max(1, p.processed))))
        let percent = Double(p.processed) / Double(p.total)
        return VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("\(p.processed) / \(p.total)   \(percent.formatted(.percent.precision(.fractionLength(0...1))))").monospacedDigit()
                Spacer()
                if p.active && p.processed > 0 {
                    Text(localized("预计剩余", "Remaining") + " " + String(format: "%d:%02d", remaining / 60, remaining % 60)).monospacedDigit()
                } else if !p.active {
                    Text(p.state == "done" ? localized("分类完成", "Finished") : localized("已停止", "Stopped"))
                }
            }
            ProgressView(value: percent)
            HStack(spacing: 16) {
                Text(localized("已匹配", "Matched") + " \(p.matched)")
                if !sort.running && p.unknown > 0 {
                    Button { sort.openReview() } label: {
                        Label(localized("复核未识别", "Review Unmatched") + " \(p.unknown)", systemImage: "person.text.rectangle")
                    }.buttonStyle(.link).fixedSize().disabled(sort.timer != nil)
                } else {
                    Text(localized("未识别", "Unknown") + " \(p.unknown)")
                }
                if let count = p.trashed, count > 0 {
                    Text(localized("已移到废纸篓", "Trashed") + " \(count)")
                }
                if p.failed > 0 { Text(localized("失败", "Failed") + " \(p.failed)").foregroundStyle(.red) }
                Spacer()
                if !p.groups.isEmpty {
                    Menu(localized("选手", "Competitors") + " \(p.groups.count)") {
                        ForEach(p.groups.keys.sorted(), id: \.self) { name in
                            Button("\(name)  \(p.groups[name] ?? 0)") {
                                NSWorkspace.shared.open(URL(fileURLWithPath: p.output).appendingPathComponent(name))
                            }
                        }
                    }.fixedSize()
                }
            }.foregroundStyle(.secondary)
        }
    }
}
