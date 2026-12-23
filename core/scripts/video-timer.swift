import AppKit
import SwiftUI

private struct TimerClip: Codable, Identifiable {
    let number: Int
    let file: String
    let stamp: String
    let point: Double?
    var time: String
    var id: Int { number }
    var valid: Bool {
        time != "0.000" && time != "0.00" && time.range(of: #"^(?:[1-9][0-9]?_[0-5][0-9]|[1-5]?[0-9])\.[0-9]{2,3}$"#, options: .regularExpression) != nil
    }
    var target: String {
        "\(number) \(time).\((file as NSString).pathExtension)"
    }
    var changed: Bool { valid && target != file }
}

private struct TimerEvent: Decodable {
    let total: Int?
    let clip: TimerClip?
    let renamed: Int?
    let error: String?
}

@MainActor
final class VideoTimerReview: NSObject, ObservableObject, NSWindowDelegate {
    let folder: URL
    private let root: URL
    private let environment: [String: String]
    private let onClose: () -> Void
    private var window: NSWindow?
    private var process: Process?
    @Published fileprivate var clips: [TimerClip] = []
    @Published fileprivate var total = 0
    @Published fileprivate var scanning = false
    @Published fileprivate var applying = false
    @Published fileprivate var renamed: Int?
    @Published fileprivate var error = ""
    private(set) var started = Date()

    init(root: URL, folder: URL, environment: [String: String], onClose: @escaping () -> Void) {
        self.root = root
        self.folder = folder
        self.environment = environment
        self.onClose = onClose
    }

    func show() {
        if let window { window.makeKeyAndOrderFront(nil); return }
        let panel = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 820, height: 720),
                             styleMask: [.titled, .closable, .miniaturizable, .resizable],
                             backing: .buffered, defer: false)
        panel.title = localized("按成绩改名", "Rename by Time")
        panel.subtitle = folder.lastPathComponent
        panel.contentViewController = NSHostingController(rootView: TimerReviewPanel(model: self))
        panel.minSize = NSSize(width: 650, height: 440)
        panel.setContentSize(NSSize(width: 820, height: 720))
        panel.center()
        panel.isReleasedWhenClosed = false
        panel.delegate = self
        window = panel
        panel.makeKeyAndOrderFront(nil)
        run(apply: false)
    }

    func windowShouldClose(_ sender: NSWindow) -> Bool { !applying }

    func windowWillClose(_ notification: Notification) {
        if scanning, let process, process.isRunning { process.terminate() }
        window = nil
        onClose()
    }

    fileprivate func run(apply: Bool) {
        guard process == nil else { return }
        let task = Process()
        let output = Pipe()
        let input = Pipe()
        task.currentDirectoryURL = root.appendingPathComponent("scripts/video-by-face")
        task.executableURL = URL(fileURLWithPath: "/usr/bin/env")
        task.arguments = ["uv", "run", "--quiet", "--locked", "python", "-X", "utf8",
                          "timer_review.py", apply ? "apply" : "scan", folder.path]
        task.environment = environment
        task.standardOutput = output
        task.standardError = output
        task.standardInput = input
        let payload: Data
        do {
            payload = apply ? try JSONEncoder().encode(Dictionary(uniqueKeysWithValues:
                clips.filter(\.changed).map { ($0.file, $0) })) : Data()
            try task.run()
        } catch { self.error = error.localizedDescription; return }
        process = task
        scanning = !apply
        applying = apply
        started = Date()
        error = ""
        Task {
            do {
                let status = try await Task.detached(priority: .userInitiated) {
                    try input.fileHandleForWriting.write(contentsOf: payload)
                    try input.fileHandleForWriting.close()
                    var diagnostic = ""
                    for try await line in output.fileHandleForReading.bytes.lines {
                        if let event = try? JSONDecoder().decode(TimerEvent.self, from: Data(line.utf8)) {
                            await self.receive(event)
                        } else {
                            diagnostic = String(line.prefix(350))
                        }
                    }
                    task.waitUntilExit()
                    return (task.terminationStatus, diagnostic)
                }.value
                if error.isEmpty && (status.0 != 0 || (apply ? renamed == nil : clips.count != total)) {
                    error = status.1.isEmpty ? localized("处理未完成，请重新选择文件夹。", "Processing interrupted. Reopen the folder.") : status.1
                }
            } catch {
                self.error = error.localizedDescription
                if task.isRunning { task.terminate() }
            }
            process = nil
            scanning = false
            applying = false
        }
    }

    private func receive(_ event: TimerEvent) {
        if let message = event.error { error = message }
        if let total = event.total { self.total = total }
        if let clip = event.clip { clips.append(clip) }
        if let renamed = event.renamed { self.renamed = renamed }
    }
}

private struct TimerReviewPanel: View {
    @ObservedObject var model: VideoTimerReview
    @FocusState private var focus: Int?

    var body: some View {
        let changes = model.clips.filter(\.changed).count
        let invalid = model.clips.contains { !$0.time.isEmpty && !$0.valid }
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                if let count = model.renamed {
                    Text(localized("已改名", "Renamed") + " \(count)").font(.headline)
                } else if model.scanning {
                    Text(localized("正在识别", "Reading times") + "  \(model.clips.count) / \(model.total)").monospacedDigit()
                    if !model.clips.isEmpty {
                        TimelineView(.periodic(from: model.started, by: 1)) { context in
                            let elapsed = max(0, context.date.timeIntervalSince(model.started))
                            let left = Int(elapsed * Double(model.total - model.clips.count) / Double(model.clips.count))
                            Text(localized("预计剩余", "Remaining") + String(format: " %d:%02d", left / 60, left % 60))
                                .foregroundStyle(.secondary).monospacedDigit()
                        }
                    }
                } else if model.total == 0 && model.error.isEmpty {
                    Text(localized("当前文件夹里没有视频。", "No videos in this folder."))
                } else {
                    Text(localized("共", "Videos") + " \(model.total)   " + localized("留空", "Skipped") + " \(model.clips.filter { $0.time.isEmpty }.count)")
                        .monospacedDigit()
                }
                Spacer()
                Button(localized("在访达中查看", "Show in Finder")) { NSWorkspace.shared.open(model.folder) }
                if model.renamed == nil {
                    Button(model.applying ? localized("正在改名", "Renaming") : localized("改名", "Rename") + " \(changes)") {
                        model.run(apply: true)
                    }.buttonStyle(.borderedProminent)
                        .disabled(model.scanning || model.applying || changes == 0 || invalid || model.clips.count != model.total)
                }
            }
            if model.scanning {
                ProgressView(value: Double(model.clips.count), total: Double(max(model.total, 1)))
            }
            if !model.error.isEmpty {
                Text(model.error).foregroundStyle(.red).textSelection(.enabled)
            }
            if model.renamed == nil {
                Text(localized("点画面核对大显，留空跳过。成绩格式为 6.578 或 1_06.578。只改文件名，不创建副本。",
                               "Click to check the display. Leave blank to skip. Use 6.578 or 1_06.578. Files are renamed in place."))
                    .font(.callout).foregroundStyle(.secondary)
            }
            Divider()
            ScrollViewReader { proxy in
                ScrollView {
                    LazyVStack(spacing: 10) {
                        ForEach($model.clips) { $clip in
                            row($clip).id(clip.id)
                            Divider()
                        }
                    }
                }
                .onChange(of: focus) { id in
                    if let id { proxy.scrollTo(id, anchor: .center) }
                }
            }
        }
        .padding(18)
    }

    private func row(_ binding: Binding<TimerClip>) -> some View {
        let clip = binding.wrappedValue
        let file = model.renamed != nil && clip.changed ? clip.target : clip.file
        return HStack(spacing: 16) {
            ReviewClipButton(url: model.folder.appendingPathComponent(file), title: file, time: clip.point, exact: true)
            VStack(alignment: .leading, spacing: 8) {
                Text(file).lineLimit(1).truncationMode(.middle).help(file)
                if model.renamed == nil {
                    if clip.time.isEmpty {
                        Text(localized("跳过", "Skip")).foregroundStyle(.secondary)
                    } else if !clip.valid {
                        Text(localized("请检查成绩格式", "Check the time format")).foregroundStyle(.red)
                    } else if clip.changed {
                        Text(clip.target).font(.headline).monospacedDigit().foregroundStyle(.tint)
                    } else {
                        Text(localized("文件名已匹配", "Already named")).foregroundStyle(.secondary)
                    }
                }
            }.frame(maxWidth: .infinity, alignment: .leading)
            if model.renamed == nil {
                Text("\(clip.number)").monospacedDigit().foregroundStyle(.secondary)
                TextField(localized("成绩", "Time"), text: binding.time)
                    .textFieldStyle(.roundedBorder).monospacedDigit().frame(width: 115)
                    .accessibilityLabel(localized("成绩", "Time") + " \(clip.number)")
                    .focused($focus, equals: clip.number)
                    .disabled(model.applying)
                    .onSubmit { focus = clip.number < model.clips.count ? clip.number + 1 : nil }
            }
        }
    }
}
