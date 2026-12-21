// Finder and other NSProgress publishers remain the only owners of the copy.
// No clipboard, event taps, file contents or additional copies are involved.
import AppKit
import CoreServices
import ServiceManagement
import SwiftUI

enum FinderTransferService {
    static let reveal = Notification.Name("me.cuberoot.dev.show-finder-transfers")
    static func enable() throws {
        if service.status != .enabled && service.status != .requiresApproval { try service.register() }
    }
    // Service labels are per-user, so both editions must have their own.
#if SHARE
    static let service = SMAppService.agent(plistName: "me.cuberoot.dev.transfers.finder-transfers.plist")
#else
    static let service: SMAppService = {
        // Preserve an existing opt-in without interrupting long-running copies.
        let previous = SMAppService.agent(plistName: "me.cuberoot.dev.finder-transfers.plist")
        if previous.status == .enabled || previous.status == .requiresApproval { return previous }
        return SMAppService.agent(plistName: "me.cuberoot.mobile-live-launcher.finder-transfers.plist")
    }()
#endif
}

#if !TRANSFER_PANEL
struct FinderTransferToggle: View {
    private let service = FinderTransferService.service
    @State private var status = FinderTransferService.service.status
    @State private var issue = ""

    private var enabled: Bool { status == .enabled || status == .requiresApproval }

    private func setEnabled(_ on: Bool) {
        issue = ""
        do {
            if on { try FinderTransferService.enable() }
            else { try service.unregister() }
        } catch { issue = error.localizedDescription }
        status = service.status
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            HStack {
                Label(tr("访达传输浮窗", "Finder transfer overlay"), systemImage: "arrow.up.arrow.down")
                    .fontWeight(.medium)
                Spacer()
                if status == .enabled {
                    Button(tr("显示当前传输", "Show transfers")) {
                        DistributedNotificationCenter.default().postNotificationName(
                            FinderTransferService.reveal, object: nil, userInfo: nil, deliverImmediately: true)
                    }.controlSize(.small)
                }
                Toggle(tr("访达传输浮窗", "Finder transfer overlay"),
                       isOn: Binding(get: { enabled }, set: setEnabled))
                    .labelsHidden().toggleStyle(.switch)
            }
            Text(tr("复制或移动文件时显示速度和剩余时间。开启后随登录启动，退出 Dev 后仍可用。",
                    "Show speed and time left when copying or moving files. Starts at login and works after you quit Dev."))
                .font(.callout).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
            if status == .requiresApproval {
                Button(tr("在「登录项与扩展」中允许后台运行", "Allow in Login Items & Extensions")) {
                    SMAppService.openSystemSettingsLoginItems()
                }.buttonStyle(.link)
            }
            if !issue.isEmpty {
                Text(issue).foregroundStyle(.orange).font(.callout).textSelection(.enabled)
            }
        }
        .onAppear { status = service.status }
        .onReceive(NotificationCenter.default.publisher(for: NSApplication.didBecomeActiveNotification)) { _ in
            status = service.status
        }
    }
}
#else

// Finder publishes the destination, not a global list of jobs. Subscribe to
// mounted roots and likely destinations, then use coalesced directory changes
// as short-lived discovery hints. A late subscription receives current jobs.
final class FinderTransferMonitor {
    // The installer probes this lock without starting AppKit. A crashed
    // monitor releases it automatically, even if the file remains on disk.
    static func updateLock() throws -> Int32 {
        try FileManager.default.createDirectory(at: transferRoot, withIntermediateDirectories: true,
                                                attributes: [.posixPermissions: 0o700])
        return open(transferRoot.appendingPathComponent("finder.lock").path,
                    O_CREAT | O_RDWR | O_CLOEXEC | O_NOFOLLOW, 0o600)
    }
    private let activity = (try? FinderTransferMonitor.updateLock()) ?? -1
    private struct Subscription {
        let token: Any
        var expires: TimeInterval
    }

    // One Finder paste may publish a separate Progress per top-level item.
    // Treat simultaneous writes to the same directory as a single queue.
    private struct Job {
        let progress: Progress
        let directory: String
        let parent: String
        let name: String
        let id = UUID()
    }

    private struct Counts {
        var bytes: Int64 = 0
        var total: Int64 = 0
        var items: Int64 = 0
        var count: Int64 = 0
        var unknown = false

        mutating func add(_ progress: Progress, ended: Bool = false) {
            let info = progress.userInfo
            func number(_ key: String) -> Int64 {
                (info[ProgressUserInfoKey(key)] as? NSNumber)?.int64Value ?? -1
            }
            // Never interpret Progress.totalUnitCount as bytes: Finder uses 1000 units.
            let size = number("NSProgressByteTotalCountKey")
            let done = number("NSProgressByteCompletedCountKey")
            let files = number("FileSystemItemsTotal")
            if size < 0 || done < 0 { unknown = true; return }
            total += size
            bytes += ended ? size : min(size, done)
            count += max(1, files)
            items += ended ? max(1, files) : max(0, number("FileSystemItemsCompleted"))
        }
    }

    private struct QueueSample {
        let id = UUID().uuidString
        var completed = Counts()
        var multiple = false
        var lastBytes: Int64?
        var lastTime = 0.0
        var rate: Int64 = 0

        mutating func sample(parent: String, jobs: [Job], now: TimeInterval) -> TransferItem {
            var counts = completed
            for job in jobs { counts.add(job.progress) }
            multiple = multiple || jobs.count > 1
            let folder = URL(fileURLWithPath: parent, isDirectory: true).lastPathComponent
            let name = multiple ? tr("传到 ", "To ") + folder : jobs[0].name
            var row = TransferItem(id: id, action: "finder", name: name, path: "", peer: "Finder")
            row.updated = Date().timeIntervalSince1970
            guard counts.total > 0 else {
                row.status = "listing"
                return row
            }
            row.total = counts.total
            row.done = counts.bytes
            if counts.count > 1 {
                row.itemSummary = tr("\(counts.items) / \(counts.count) 项", "\(counts.items) / \(counts.count) items")
            }
            row.status = jobs.allSatisfy { $0.progress.isPaused } ? "paused" :
                (row.done >= row.total ? "saving" : "running")
            if let previous = lastBytes, row.done > previous, now - lastTime >= 0.25 {
                let measured = Double(row.done - previous) / (now - lastTime)
                rate = Int64(rate > 0 ? measured * 0.4 + Double(rate) * 0.6 : measured)
                lastBytes = row.done
                lastTime = now
            } else if lastBytes == nil || row.done < (lastBytes ?? 0) || row.status == "paused" {
                lastBytes = row.done
                lastTime = now
                rate = 0
            } else if now - lastTime >= 4 {
                rate = 0
            }
            row.speed = rate
            row.estimatingTotal = counts.unknown
            return row
        }
    }

    deinit {
        if activity >= 0 { close(activity) }
        if let stream {
            FSEventStreamStop(stream)
            FSEventStreamInvalidate(stream)
            FSEventStreamRelease(stream)
        }
        redraw?.invalidate()
        cleanup?.invalidate()
        for item in subscriptions.values { Progress.removeSubscriber(item.token) }
    }

    private var groups: [String: QueueSample] = [:]
    private var subscriptions: [String: Subscription] = [:]
    private var jobs: [String: Job] = [:]
    private var roots = Set<String>()
    private var stream: FSEventStreamRef?
    private var redraw: Timer?
    private var cleanup: Timer?
    private let render: ([TransferItem]) -> Void
    private var uptime: TimeInterval { ProcessInfo.processInfo.systemUptime }

    init(render: @escaping ([TransferItem]) -> Void) { self.render = render }

    func start() {
        updateRoots()
        let center = NSWorkspace.shared.notificationCenter
        for name in [NSWorkspace.didMountNotification, NSWorkspace.didUnmountNotification, NSWorkspace.didWakeNotification] {
            center.addObserver(self, selector: #selector(updateRoots), name: name, object: nil)
        }
        var context = FSEventStreamContext(version: 0, info: Unmanaged.passUnretained(self).toOpaque(),
                                           retain: nil, release: nil, copyDescription: nil)
        let options = FSEventStreamCreateFlags(kFSEventStreamCreateFlagUseCFTypes | kFSEventStreamCreateFlagIgnoreSelf)
        // Replay a small, bounded tail to find transfers that started before login/activation.
        let current = FSEventsGetCurrentEventId()
        let since = current > 1024 ? current - 1024 : FSEventStreamEventId(kFSEventStreamEventIdSinceNow)
        stream = FSEventStreamCreate(nil, { _, info, _, paths, _, _ in
            guard let info else { return }
            let monitor = Unmanaged<FinderTransferMonitor>.fromOpaque(info).takeUnretainedValue()
            let batch = unsafeBitCast(paths, to: NSArray.self)
            monitor.changed(batch.suffix(160).compactMap { $0 as? String })
        }, &context, ["/"] as CFArray, since, 0.45, options)
        if let stream {
            FSEventStreamSetDispatchQueue(stream, .main)
            FSEventStreamStart(stream)
        }
        cleanup = Timer.scheduledTimer(withTimeInterval: 10, repeats: true) { [weak self] _ in self?.prune() }
        cleanup?.tolerance = 2
    }

    @objc private func updateRoots() {
        let home = FileManager.default.homeDirectoryForCurrentUser
        let common = ["Desktop", "Documents", "Downloads", "Movies", "Pictures", "Music"].map {
            home.appendingPathComponent($0, isDirectory: true)
        }
        let volumes = FileManager.default.mountedVolumeURLs(includingResourceValuesForKeys: nil,
                                                            options: [.skipHiddenVolumes]) ?? []
        roots = Set(([home] + common + volumes).map(\.path))
        for path in roots { subscribe(path) }
    }

    private func changed(_ paths: [String]) {
        let home = FileManager.default.homeDirectoryForCurrentUser.path
        var hints = Set<String>()
        var ordered: [String] = []
        for path in paths {
            // Skip cache & system churn. Never enumerate the directory or open a file.
            guard !path.hasPrefix("/System/"), !path.hasPrefix("/private/var/"),
                  !path.hasPrefix(home + "/Library/Caches/"), !path.contains("/.git/"),
                  !path.contains("/node_modules/") else { continue }
            var directory = URL(fileURLWithPath: path, isDirectory: true)
            while directory.path != "/" {
                let key = directory.path
                if roots.contains(key) || !hints.insert(key).inserted { break }
                ordered.append(key)
                directory.deleteLastPathComponent()
            }
        }
        for path in ordered.prefix(128) { subscribe(path) }
        if subscriptions.count > 180 { prune() }
    }

    private func subscribe(_ path: String) {
        if subscriptions[path] != nil { subscriptions[path]?.expires = uptime + 18; return }
        let url = URL(fileURLWithPath: path, isDirectory: true)
        let token = Progress.addSubscriber(forFileURL: url) { [weak self] progress in
            // Cross-process proxies populate their typed properties lazily.
            guard let self, progress.kind == .file,
                  let destination = progress.userInfo[.fileURLKey] as? URL, destination.isFileURL,
                  progress.fileOperationKind == .copying else { return nil }
            let key = destination.path
            // Parent and exact URL can report the same transfer.
            guard self.jobs[key] == nil else { return nil }
            let parent = destination.deletingLastPathComponent().path
            let job = Job(progress: progress, directory: path, parent: parent, name: destination.lastPathComponent)
            self.jobs[key] = job
            if self.jobs.count == 1 && self.activity >= 0 { flock(self.activity, LOCK_SH | LOCK_NB) }
            self.arm()
            let id = job.id
            return { [weak self] in
                guard let self, let removed = self.jobs[key], removed.id == id else { return }
                self.jobs[key] = nil
                if self.jobs.isEmpty && self.activity >= 0 { flock(self.activity, LOCK_UN) }
                if removed.progress.isFinished && !removed.progress.isCancelled {
                    self.groups[parent]?.completed.add(removed.progress, ended: true)
                }
            }
        }
        subscriptions[path] = Subscription(token: token, expires: uptime + 18)
    }

    private func prune() {
        let pinned = roots.union(jobs.values.map(\.directory))
        let transient = subscriptions.filter { !pinned.contains($0.key) }.sorted { $0.value.expires > $1.value.expires }
        let now = uptime
        for (index, item) in transient.enumerated() where index >= 128 || item.value.expires < now {
            subscriptions[item.key] = nil
            Progress.removeSubscriber(item.value.token)
        }
    }

    private func arm() {
        guard redraw == nil else { return }
        let timer = Timer(timeInterval: 0.65, repeats: true) { [weak self] _ in self?.tick() }
        RunLoop.main.add(timer, forMode: .common)
        redraw = timer
    }

    private func tick() {
        let now = uptime
        let current = Dictionary(grouping: jobs.values, by: \.parent)
        groups = groups.filter { current[$0.key] != nil }
        let rows = current.keys.sorted().map { parent in
            groups[parent, default: QueueSample()].sample(parent: parent, jobs: current[parent]!, now: now)
        }
        if rows.isEmpty { redraw?.invalidate(); redraw = nil }
        render(rows)
    }
}
#endif
