import AppKit
import AVKit
import SwiftUI

private struct ReviewList: Decodable {
    struct Choice: Decodable {
        let folder: String
        let name: String
    }
    struct Hint: Decodable {
        let name: String?
        let time: Double
        let kind: String
    }
    struct Clip: Decodable, Identifiable {
        let id: String
        let file: String
        let hint: Hint?
        var title: String {
            let stem = (file as NSString).deletingPathExtension
            if let range = stem.range(of: #"(?<=\d)C\d{3,}(?=A\d{6}_)"#, options: .regularExpression) {
                return String(stem[range])
            }
            return stem
        }
    }
    var clips: [Clip]
    let choices: [Choice]
    let drafts: String
    let mode: String
    var moving: Bool { mode == "move" }
    var customNames: URL {
        URL(fileURLWithPath: drafts).deletingLastPathComponent().appendingPathComponent("custom-names.json")
    }
}

private struct ReviewRoster {
    struct Person: Identifiable {
        let id: String
        let label: String
        let full: Set<String>
        let words: Set<String>
        let initials: String
    }

    struct Match {
        let person: Person?
        let options: [Person]
    }

    private(set) var people: [Person] = []

    private static func key(_ value: String) -> String {
        value.folding(options: [.caseInsensitive, .widthInsensitive, .diacriticInsensitive],
                      locale: Locale(identifier: "en_US_POSIX"))
            .replacingOccurrences(of: "đ", with: "d")
            .split(whereSeparator: \.isWhitespace).joined(separator: " ")
    }

    init(_ choices: [ReviewList.Choice] = []) {
        let grouped = Dictionary(grouping: choices, by: \.name)
        for option in choices {
            let name = Self.key(option.name)
            let romanized = Self.key(option.name.applyingTransform(.toLatin, reverse: false) ?? option.name)
            let parts = romanized.split(separator: " ")
            let full: Set<String> = [name, Self.key(option.folder), romanized, parts.joined()]
            people.append(Person(id: option.folder, label: grouped[option.name]?.count == 1 ? option.name : option.folder,
                                 full: full, words: Set(name.split(separator: " ").map(String.init)),
                                 initials: String(parts.compactMap(\.first))))
        }
    }

    func match(_ text: String) -> Match {
        let query = Self.key(text)
        guard !query.isEmpty else { return Match(person: nil, options: []) }
        if let exact = people.first(where: { $0.id == text }) {
            return Match(person: exact, options: [exact])
        }
        let full = people.filter { $0.full.contains(query) }
        if !full.isEmpty { return Match(person: full.count == 1 ? full.first : nil, options: full) }
        let word = people.filter { query.count > 1 && $0.words.contains(query) }
        if !word.isEmpty { return Match(person: word.count == 1 ? word.first : nil, options: word) }
        // 片段和首字母只提示，不直接写入归档清单。
        var leading = [Person]()
        var other = [Person]()
        for person in people {
            if person.initials.hasPrefix(query) || person.full.contains(where: { $0.hasPrefix(query) }) {
                leading.append(person)
            } else if person.full.contains(where: { $0.contains(query) }) {
                other.append(person)
            }
        }
        return Match(person: nil, options: leading + other)
    }

    static func canAdd(_ text: String) -> Bool {
        let name = text.trimmingCharacters(in: .whitespacesAndNewlines)
        return !name.isEmpty && name.lowercased() != "unknown" && !name.hasPrefix(".")
            && name.utf8.count <= 255 && name.contains(where: \.isLetter)
            && name.allSatisfy { $0.isLetter || " '-.’".contains($0) }
    }
}


private struct ReviewRequest: Sendable {
    enum Action: String, Sendable {
        case list, apply
        case trashCopy = "trash-copy"
        case trashBoth = "trash-both"
        case trashOriginal = "trash-original"
    }

    let root: URL
    let output: URL
    let environment: [String: String]

    func run(_ action: Action = .list, payload: [String: String]? = nil,
             onCompare: @Sendable (Int) -> Void = { _ in }) throws -> Data {
        let process = Process()
        let response = Pipe()
        let input = Pipe()
        process.executableURL = URL(fileURLWithPath: "/usr/bin/env")
        process.currentDirectoryURL = root.appendingPathComponent("scripts/video-by-face")
        process.environment = environment
        if action == .trashBoth { process.environment?["VIDEO_REVIEW_PROGRESS"] = "1" }
        process.arguments = ["uv", "run", "--quiet", "--locked", "python", "-X", "utf8",
                             "classify.py", output.path, "--review", action.rawValue]
        process.standardInput = input
        process.standardOutput = response
        process.standardError = response
        try process.run()
        if let payload { try input.fileHandleForWriting.write(contentsOf: JSONEncoder().encode(payload)) }
        try input.fileHandleForWriting.close()
        let reader = response.fileHandleForReading
        var bytes = Data()
        if action == .trashBoth {
            // 一次读取可能只拿到半行，或拿到多次进度和最终响应。
            var pending = Data()
            while true {
                let chunk = reader.availableData
                if chunk.isEmpty { bytes.append(pending); break }
                pending.append(chunk)
                while let newline = pending.firstIndex(of: 10) {
                    let line = String(decoding: pending[..<newline], as: UTF8.self)
                    if line.hasPrefix("compare "), let percent = Int(line.dropFirst(8)) {
                        onCompare(percent)
                    } else {
                        bytes.append(pending[...newline])
                    }
                    pending.removeSubrange(...newline)
                }
            }
        } else {
            bytes = reader.readDataToEndOfFile()
        }
        process.waitUntilExit()
        if process.terminationStatus != 0 {
            throw CommandError(message: String(decoding: bytes.suffix(600), as: UTF8.self))
        }
        return bytes
    }
}

@MainActor
final class VideoReview: NSObject, ObservableObject, NSWindowDelegate {
    private let request: ReviewRequest
    private var window: NSWindow?
    private let onClose: () -> Void
    private let refresh: () -> Void
    @Published fileprivate var batch: ReviewList?
    @Published fileprivate var roster = ReviewRoster()
    private var custom = Set<String>()
    @Published fileprivate var names: [String: String] = [:]
    @Published fileprivate var busy = false
    @Published fileprivate var inFlight = Set<String>()
    @Published fileprivate var error = ""
    @Published fileprivate var notice = ""

    init(root: URL, output: URL, environment: [String: String], refresh: @escaping () -> Void,
         onClose: @escaping () -> Void) {
        self.request = ReviewRequest(root: root, output: output, environment: environment)
        self.refresh = refresh
        self.onClose = onClose
    }

    func show() {
        if let window { window.makeKeyAndOrderFront(nil); return }
        let panel = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 840, height: 740),
                             styleMask: [.titled, .closable, .miniaturizable, .resizable],
                             backing: .buffered, defer: false)
        panel.title = localized("复核未识别视频", "Review Unmatched Videos")
        panel.subtitle = request.output.lastPathComponent
        panel.contentViewController = NSHostingController(rootView: VideoReviewPanel(review: self))
        panel.minSize = NSSize(width: 640, height: 430)
        panel.setContentSize(NSSize(width: 840, height: 740))
        panel.center()
        panel.setFrameAutosaveName("CubeRootVideoReview")
        panel.isReleasedWhenClosed = false
        panel.delegate = self
        window = panel
        panel.makeKeyAndOrderFront(nil)
        load()
    }

    func windowShouldClose(_ sender: NSWindow) -> Bool { !busy || batch == nil }

    func windowWillClose(_ notification: Notification) {
        window = nil
        onClose()
    }

    fileprivate func url(_ clip: ReviewList.Clip) -> URL {
        request.output.appendingPathComponent("unknown").appendingPathComponent(clip.file)
    }

    fileprivate func load() {
        busy = true
        error = ""
        Task {
            defer { busy = false }
            do {
                let request = request
                let result = try await Task.detached { try request.run() }.value
                let list = try JSONDecoder().decode(ReviewList.self, from: result)
                let drafts = URL(fileURLWithPath: list.drafts)
                if FileManager.default.fileExists(atPath: drafts.path) {
                    names = try JSONDecoder().decode([String: String].self, from: Data(contentsOf: drafts))
                }
                if FileManager.default.fileExists(atPath: list.customNames.path) {
                    custom = try JSONDecoder().decode(Set<String>.self, from: Data(contentsOf: list.customNames))
                }
                roster = makeRoster(list)
                // 旧草稿只在显示时展开。未匹配的原文继续保留，不能直接作为文件夹名。
                for clip in list.clips {
                    if let raw = names[clip.id], let person = roster.match(raw).person {
                        names[clip.id] = person.label
                    }
                }
                batch = list
            } catch { self.error = error.localizedDescription }
        }
    }

    private func makeRoster(_ batch: ReviewList) -> ReviewRoster {
        let known = Set(batch.choices.flatMap { [$0.name, $0.folder] })
        let additions = custom.subtracting(known).sorted().map { ReviewList.Choice(folder: $0, name: $0) }
        return ReviewRoster(batch.choices + additions)
    }

    fileprivate func addName(_ raw: String, for id: String) {
        guard let batch, ReviewRoster.canAdd(raw) else { return }
        let value = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        let updated = custom.union([value])
        do {
            try JSONEncoder().encode(updated).write(to: batch.customNames, options: .atomic)
            custom = updated
            roster = makeRoster(batch)
            edit(id, value)
        } catch { self.error = error.localizedDescription }
    }

    fileprivate var filled: [String: String] {
        var result = [String: String]()
        for clip in batch?.clips ?? [] {
            if let raw = names[clip.id], let person = roster.match(raw).person {
                result[clip.id] = person.id
            }
        }
        return result
    }

    fileprivate func edit(_ id: String, _ name: String) {
        guard !inFlight.contains(id) else { return }
        names[id] = name.isEmpty ? nil : name
        if !busy { notice = "" }
        save()
    }

    private func save() {
        guard let batch else { return }
        do {
            try JSONEncoder().encode(names).write(to: URL(fileURLWithPath: batch.drafts), options: .atomic)
            error = ""
        } catch { self.error = localized("草稿保存失败，", "Draft not saved. ") + error.localizedDescription }
    }

    fileprivate func archive() {
        let entries = filled
        guard !entries.isEmpty else { return }
        submit(.apply, payload: entries, removing: Set(entries.keys),
               message: localized("已归档 \(entries.count) 段", "Filed \(entries.count) videos"))
    }

    fileprivate func confirmTrash(_ clip: ReviewList.Clip) {
        guard let window, !busy else { return }
        let alert = NSAlert()
        alert.alertStyle = .warning
        alert.messageText = localized("将 \(clip.title) 移到废纸篓？", "Move \(clip.title) to the Trash?")
        let moving = batch?.moving == true
        let detail = moving ? localized("这是分类后的原片。移到废纸篓后，这一行和姓名草稿也会移除。",
                                         "This is the original video. Moving it to the Trash also removes this row and its draft.") : localized(
            "仅移走分类副本会保留原片。两项操作都会移除这一行和它的姓名草稿。",
            "Moving only the sorted copy keeps the original. Both options remove this row and its name draft.")
        alert.informativeText = clip.file + "\n\n" + detail
        // 默认按钮是取消，连续录入姓名时按回车不会误删原片。
        alert.addButton(withTitle: localized("取消", "Cancel"))
        if moving {
            alert.addButton(withTitle: localized("将原片移到废纸篓", "Move Original to Trash")).hasDestructiveAction = true
        } else {
            alert.addButton(withTitle: localized("仅移走分类副本", "Move Copy Only")).hasDestructiveAction = true
            alert.addButton(withTitle: localized("移走原片和分类副本", "Move Original and Copy")).hasDestructiveAction = true
        }
        alert.beginSheetModal(for: window) { [weak self] response in
            let action: ReviewRequest.Action
            switch response {
            case .alertSecondButtonReturn: action = moving ? .trashOriginal : .trashCopy
            case .alertThirdButtonReturn where !moving: action = .trashBoth
            default: return
            }
            let message = moving ? localized("\(clip.title) 已移到废纸篓", "Moved \(clip.title) to Trash") : action == .trashCopy
                ? localized("\(clip.title) 已移走副本，原片保留", "\(clip.title) copy trashed, original kept")
                : localized("\(clip.title) 原片和副本已移到废纸篓", "\(clip.title) original and copy trashed")
            self?.submit(action, payload: ["id": clip.id], removing: [clip.id], message: message, title: clip.title)
        }
    }

    private func submit(_ action: ReviewRequest.Action, payload: [String: String],
                        removing ids: Set<String>, message: String, title: String = "") {
        guard !busy else { return }
        inFlight = ids
        busy = true
        error = ""
        let moving = localized("正在移走 \(title)…", "Moving \(title) to the Trash…")
        let comparing = localized("正在核对 \(title) 原片和副本", "Comparing \(title) and its copy")
        switch action {
        case .trashBoth: notice = comparing + "…"
        case .trashCopy, .trashOriginal: notice = moving
        default: notice = localized("正在归档…", "Filing videos…")
        }
        Task {
            defer { inFlight = []; busy = false }
            do {
                let request = request
                let report: @Sendable (Int) -> Void = { [weak self] percent in
                    Task { @MainActor in
                        guard let self, self.inFlight == ids else { return }
                        self.notice = percent < 100 ? "\(comparing)  \(percent)%" : moving
                    }
                }
                _ = try await Task.detached { try request.run(action, payload: payload, onCompare: report) }.value
                for id in ids { names[id] = nil }
                batch?.clips.removeAll { ids.contains($0.id) }
                save()
                refresh()
                notice = message
            } catch {
                notice = ""
                self.error = error.localizedDescription
            }
        }
    }
}

// 单次只读一段视频，避免列表滚动时并发争用外接盘。
private actor ReviewThumbnails {
    static let shared = ReviewThumbnails()
    private var pending: Task<CGImage?, Never>?

    func image(_ url: URL, time: Double?, exact: Bool) async -> CGImage? {
        guard !Task.isCancelled else { return nil }
        let previous = pending
        let task = Task<CGImage?, Never> {
            _ = await previous?.value
            guard !Task.isCancelled else { return nil }
            let asset = AVURLAsset(url: url)
            let generator = AVAssetImageGenerator(asset: asset)
            generator.appliesPreferredTrackTransform = true
            generator.maximumSize = exact ? CGSize(width: 640, height: 360) : CGSize(width: 352, height: 198)
            if exact {
                generator.requestedTimeToleranceBefore = .zero
                generator.requestedTimeToleranceAfter = .zero
            }
            let duration = try? await asset.load(.duration)
            let seconds = time ?? min(3, (duration?.seconds ?? 0) * 0.35)
            let point = CMTime(seconds: seconds.isFinite ? seconds : 0, preferredTimescale: 600)
            return try? await generator.image(at: point).image
        }
        pending = task
        return await withTaskCancellationHandler { await task.value } onCancel: { task.cancel() }
    }
}

// 直接使用 AVPlayerView，避免 SwiftUI VideoPlayer 在创建浮窗时初始化失败。
private struct ReviewPreview: NSViewRepresentable {
    let url: URL
    let start: Double?

    func makeNSView(context: Context) -> AVPlayerView {
        let view = AVPlayerView()
        view.controlsStyle = .inline
        let player = AVPlayer(url: url)
        view.player = player
        if let start {
            player.seek(to: CMTime(seconds: max(0, start - 1.5), preferredTimescale: 600))
        }
        player.play()
        return view
    }

    func updateNSView(_ view: AVPlayerView, context: Context) {}

    static func dismantleNSView(_ view: AVPlayerView, coordinator: ()) {
        view.player?.pause()
        view.player = nil
    }
}

struct ReviewClipButton: View {
    let url: URL
    let title: String
    let time: Double?
    var exact = false
    @State private var frame: CGImage?
    @State private var playing = false
    var body: some View {
        Button { playing = true } label: {
            ZStack {
                if let frame {
                    Image(decorative: frame, scale: 1).resizable().scaledToFill()
                } else {
                    Rectangle().fill(.quaternary)
                }
                Image(systemName: "play.fill").font(.body).frame(width: 28, height: 28)
                    .background(.regularMaterial, in: Circle())
            }
            .frame(width: exact ? 224 : 128, height: exact ? 126 : 72).clipped().clipShape(RoundedRectangle(cornerRadius: 7))
        }
        .buttonStyle(.plain)
        .accessibilityLabel(localized("播放", "Play") + " " + title)
        .help(url.lastPathComponent)
        .task(id: url) { frame = await ReviewThumbnails.shared.image(url, time: time, exact: exact) }
        .popover(isPresented: $playing) {
            ReviewPreview(url: url, start: time).frame(width: 568, height: 320)
        }
    }
}

private struct ReviewNameSuggestions: ViewModifier {
    let candidates: [ReviewRoster.Person]

    @ViewBuilder func body(content: Content) -> some View {
        if #available(macOS 15.0, *) {
            content.textInputSuggestions(candidates) { person in
                Text(person.label).textInputCompletion(person.label)
            }
        } else {
            content
        }
    }
}

private struct VideoReviewPanel: View {
    @ObservedObject var review: VideoReview
    @FocusState private var focus: String?
    @State private var confirming = false

    var body: some View {
        VStack(spacing: 0) {
            if let batch = review.batch {
                let count = review.filled.count
                let pending = batch.clips.count - count
                HStack {
                    Text(localized("可归档 \(count) / \(batch.clips.count)", "Ready \(count) of \(batch.clips.count)"))
                        .font(.headline).monospacedDigit()
                    if pending > 0 {
                        Text(localized("待处理 \(pending)", "\(pending) pending")).foregroundStyle(.secondary)
                    }
                    Spacer()
                    if review.busy { ProgressView().controlSize(.small) }
                    if !review.notice.isEmpty { Text(review.notice).foregroundStyle(.secondary) }
                    Button(localized("归档 \(count) 段", "File \(count) Videos")) { confirming = true }
                        .buttonStyle(.borderedProminent).disabled(count == 0 || review.busy)
                        .confirmationDialog(localized("按填写的人名归档 \(count) 段视频？", "File \(count) videos by name?"),
                                            isPresented: $confirming, titleVisibility: .visible) {
                            Button(localized("确认归档", "File Videos")) { review.archive() }
                        } message: {
                            Text(batch.moving ? localized("已匹配的原片将移到选手目录，不创建副本。其余 \(pending) 段和备注留在复核列表。",
                                                         "Move matched originals without copying. The other \(pending) videos and notes stay here.")
                                : localized("仅移动已匹配的分类副本，保留原片。其余 \(pending) 段和备注留在复核列表。",
                                           "Only matched copies will move. Originals stay in place. The other \(pending) videos and notes stay here."))
                        }
                }.padding(.horizontal, 20).padding(.vertical, 14)
                Divider()
                if batch.clips.isEmpty {
                    Label(localized("没有待复核的视频", "All videos reviewed"), systemImage: "checkmark.circle")
                        .font(.title3).frame(maxWidth: .infinity, maxHeight: .infinity)
                } else {
                    ScrollViewReader { scroll in
                        ScrollView {
                            LazyVStack(spacing: 0) {
                                ForEach(batch.clips) { clip in
                                    row(clip, batch: batch, scroll: scroll)
                                        .disabled(review.inFlight.contains(clip.id)).id(clip.id)
                                    Divider()
                                }
                            }.padding(.horizontal, 20)
                        }.disabled(review.busy && review.inFlight.isEmpty)
                    }
                    Divider()
                    Text(localized("输入姓名或拼音，点选候选人或用上下键选择、回车确认。备注自动保存，不参与归档。",
                                   "Type a name or pinyin. Click a suggestion or use the arrow keys and Return. Notes are saved separately."))
                        .foregroundStyle(.secondary).frame(maxWidth: .infinity, alignment: .leading).padding(16)
                }
            } else if review.busy {
                ProgressView(localized("正在读取未识别视频", "Loading videos"))
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            if !review.error.isEmpty {
                HStack {
                    Text(review.error).foregroundStyle(.red).textSelection(.enabled)
                    Spacer()
                    Button(localized("重新读取", "Reload")) { review.load() }.disabled(review.busy)
                }.padding(16)
            }
        }.frame(minWidth: 600, minHeight: 360)
    }

    @ViewBuilder
    private func suggestions(_ match: ReviewRoster.Match, clip: ReviewList.Clip, raw: String) -> some View {
        if let person = match.person, person.label == raw {
            Label(localized("已匹配", "Matched"), systemImage: "checkmark").foregroundStyle(.secondary)
        } else if match.options.count > 1 {
            Text(localized("匹配到 \(match.options.count) 人，请选择", "\(match.options.count) matches, choose one"))
                .foregroundStyle(.secondary)
        } else if let person = match.options.first {
            Button(person.label) { review.edit(clip.id, person.label) }
                .buttonStyle(.link).help(person.label)
        } else if ReviewRoster.canAdd(raw) {
            HStack {
                Text(localized("未匹配", "No match")).foregroundStyle(.secondary)
                Button(localized("设为新姓名", "Add New Name")) { review.addName(raw, for: clip.id) }
                    .buttonStyle(.link)
            }
        } else {
            Text(raw.contains("裁剪") ? localized("待裁剪，暂不归档", "Needs cropping, not filed")
                                  : localized("备注，暂不归档", "Note, not filed"))
                .foregroundStyle(.secondary).help(raw)
        }
    }

    private func row(_ clip: ReviewList.Clip, batch: ReviewList, scroll: ScrollViewProxy) -> some View {
        let name = review.names[clip.id] ?? ""
        let index = batch.clips.firstIndex(where: { $0.id == clip.id }) ?? 0
        let previous = index > 0 ? review.roster.match(review.names[batch.clips[index - 1].id] ?? "").person?.label ?? "" : ""
        let match = review.roster.match(name)
        let candidates = match.person?.label == name ? [] : match.options
        let options = candidates.isEmpty ? review.roster.people : candidates
        let url = review.url(clip)
        return HStack(spacing: 14) {
            ReviewClipButton(url: url, title: clip.title, time: clip.hint?.time)
            VStack(alignment: .leading, spacing: 5) {
                HStack {
                    Text(clip.title).font(.headline).lineLimit(1).truncationMode(.middle)
                    Button { NSWorkspace.shared.activateFileViewerSelecting([url]) } label: {
                        Image(systemName: "folder")
                    }.buttonStyle(.borderless).help(localized("在访达中显示", "Reveal in Finder"))
                }
                if let hint = clip.hint, let suggested = hint.name {
                    Button((hint.kind == "check" ? localized("待核实", "Check") : localized("建议", "Suggested")) + "  " + suggested) {
                        review.edit(clip.id, suggested)
                    }.buttonStyle(.link).lineLimit(1).help(localized("使用此姓名", "Use this name"))
                } else if clip.hint?.kind == "hidden" {
                    Text(localized("未拍到清晰人脸", "No clear face")).foregroundStyle(.secondary)
                } else if clip.hint?.kind == "multiple" {
                    Text(localized("画面中有多位选手", "Multiple competitors")).foregroundStyle(.secondary)
                } else {
                    Text(clip.file).font(.caption).foregroundStyle(.secondary).lineLimit(1).truncationMode(.middle)
                }
            }.frame(maxWidth: .infinity, alignment: .leading)
            VStack(alignment: .leading, spacing: 4) {
                TextField(localized("选手姓名", "Competitor"), text: Binding(
                    get: { review.names[clip.id] ?? "" }, set: { review.edit(clip.id, $0) }))
                    .textFieldStyle(.roundedBorder).controlSize(.large)
                    .modifier(ReviewNameSuggestions(candidates: candidates))
                    .focused($focus, equals: clip.id)
                    .accessibilityLabel(clip.title + " " + localized("选手姓名", "Competitor"))
                    .onSubmit {
                        let current = review.roster.match(review.names[clip.id] ?? "")
                        if current.options.count > 1 { return }
                        if let person = current.options.first { review.edit(clip.id, person.label) }
                        guard let next = batch.clips.dropFirst(index + 1).first(where: { !review.inFlight.contains($0.id) })?.id else {
                            focus = nil
                            return
                        }
                        scroll.scrollTo(next)
                        DispatchQueue.main.async { focus = next }
                    }
                    .onChange(of: focus) { old, new in
                        guard old == clip.id, new != old, let raw = review.names[clip.id],
                              let person = review.roster.match(raw).person, raw != person.label else { return }
                        review.edit(clip.id, person.label)
                    }
                if !name.isEmpty {
                    suggestions(match, clip: clip, raw: name).font(.callout).lineLimit(1)
                }
            }.frame(minWidth: 145, maxWidth: 242)
            Menu {
                if !name.isEmpty {
                    Button(localized("取消填写", "Remove Name")) { review.edit(clip.id, "") }
                    Divider()
                }
                ForEach(options) { person in
                    Button(person.label) { review.edit(clip.id, person.label) }
                }
            } label: {
                Image(systemName: "person.crop.circle.badge.plus")
            }.menuStyle(.borderlessButton).fixedSize().help(localized("从名单选择", "Choose a name"))
            Button(localized("同上", "Same")) { review.edit(clip.id, previous) }
                .buttonStyle(.link).fixedSize().disabled(previous.isEmpty || previous == name)
                .help(localized("使用上一段的人名", "Use the previous name"))
            Button(localized("删除", "Delete"), role: .destructive) { review.confirmTrash(clip) }
                .buttonStyle(.plain).foregroundStyle(.red).fixedSize()
                .disabled(review.busy)
                .accessibilityLabel(localized("删除 \(clip.title)", "Delete \(clip.title)"))
                .help(batch.moving ? localized("将原片移到废纸篓", "Move original to Trash")
                                   : localized("选择将分类副本或原片和副本移到废纸篓", "Move the sorted copy or both files to the Trash"))
        }.padding(.vertical, 9)
    }
}
