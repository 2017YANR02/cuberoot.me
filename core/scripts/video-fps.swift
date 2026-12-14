import Foundation

// The active LaunchAgent is the source of truth, including for the original Python watcher.
struct VideoFPSSettings {
    static let label = "me.cuberoot.video-fps"
    static let home = FileManager.default.homeDirectoryForCurrentUser
    static let root = home.appendingPathComponent("Library/Application Support/CubeRoot/Video FPS")
    static let agent = home.appendingPathComponent("Library/LaunchAgents/\(label).plist")
    static var helper: URL { Bundle.main.executableURL!.deletingLastPathComponent().appendingPathComponent("VideoFPS") }

    var fps = false
    var videoSize = false
    var imageSize = false
    var enabled: Bool { fps || videoSize || imageSize }

    static let all = Self(fps: true, videoSize: true, imageSize: true)
    var flags: [String] {
        [(fps, "--fps"), (videoSize, "--video-size"), (imageSize, "--image-size")].compactMap { $0 ? $1 : nil }
    }

    static func parse(_ flags: [String]) throws -> Self {
        guard Set(flags).isSubset(of: all.flags) else { throw POSIXError(.EINVAL) }
        return Self(fps: flags.contains("--fps"), videoSize: flags.contains("--video-size"),
                    imageSize: flags.contains("--image-size"))
    }

    static func load() throws -> Self {
        if FileManager.default.fileExists(atPath: agent.path) {
            let data = try Data(contentsOf: agent)
            guard let job = try PropertyListSerialization.propertyList(from: data, format: nil) as? [String: Any],
                  job["Label"] as? String == label,
                  let args = job["ProgramArguments"] as? [String],
                  args.first == helper.path || args == ["/usr/bin/python3", root.appendingPathComponent("tag.py").path] + (job["WatchPaths"] as? [String] ?? [])
            else { throw CocoaError(.fileReadCorruptFile) }
            // Existing active installations have no per-tag arguments.
            if args.first != helper.path || args == [helper.path, "--visible"] { return .all }
            guard args.dropFirst().first == "--visible" else { throw CocoaError(.fileReadCorruptFile) }
            return try parse(Array(args.dropFirst(2)))
        }
        return Self()
    }

}

#if FPS_HELPER
import AVFoundation
import ImageIO
import Darwin

private typealias Settings = VideoFPSSettings
private let fm = FileManager.default

private func execute(_ args: [String], tool: String = "/bin/launchctl") throws -> Bool {
    let proc = Process()
    proc.executableURL = URL(fileURLWithPath: tool)
    proc.arguments = args
    proc.standardOutput = FileHandle.nullDevice
    proc.standardError = FileHandle.nullDevice
    try proc.run()
    proc.waitUntilExit()
    return proc.terminationStatus == 0
}

private func configure(_ settings: Settings, updateExtension: Bool = true) throws {
    let plist = Settings.agent
    let domain = "gui/\(getuid())"
    let target = domain + "/" + Settings.label
    let previous = try Settings.load()
    let old = previous.enabled ? try Data(contentsOf: plist) : nil
    let running = try execute(["print", target])
    if running {
        guard old != nil, try execute(["bootout", domain, plist.path]) else { throw CocoaError(.executableLoad) }
    }
    do {
        if settings.enabled {
            let job: [String: Any] = [
                "Label": Settings.label, "ProcessType": "Background",
                "ProgramArguments": [Settings.helper.path, "--visible"] + settings.flags,
                "RunAtLoad": true,
                "MachServices": [FPSBridge.service: true],
                "StandardErrorPath": Settings.root.appendingPathComponent("errors.log").path
            ]
            try fm.createDirectory(at: plist.deletingLastPathComponent(), withIntermediateDirectories: true)
            try PropertyListSerialization.data(fromPropertyList: job, format: .xml, options: 0).write(to: plist, options: .atomic)
            guard try execute(["bootstrap", domain, plist.path]) else { throw CocoaError(.executableLoad) }
        } else if old != nil {
            try fm.removeItem(at: plist)
        }
    } catch {
        if let old {
            try old.write(to: plist, options: .atomic)
            if running { _ = try execute(["bootstrap", domain, plist.path]) }
        } else if settings.enabled {
            try? fm.removeItem(at: plist)
        }
        throw error
    }
    guard updateExtension, previous.enabled != settings.enabled else { return }
    let election = settings.enabled ? "use" : "ignore"
    guard try execute(["-e", election, "-i", FPSBridge.extensionID], tool: "/usr/bin/pluginkit") else {
        throw CocoaError(.executableLoad)
    }
}

// Foundation's tagNames setter strips custom colors from unrelated tags. Keep the raw
// Finder strings and edit only the exact uncolored value we added to this file.
private let tagKey = "com.apple.metadata:_kMDItemUserTags"
private func readTags(_ path: String) throws -> [String] {
    let size = getxattr(path, tagKey, nil, 0, 0, XATTR_NOFOLLOW)
    if size == -1 && errno == ENOATTR { return [] }
    guard size > 0 else { throw CocoaError(.fileReadUnknown) }
    var data = Data(count: size)
    let count = data.withUnsafeMutableBytes { getxattr(path, tagKey, $0.baseAddress, size, 0, XATTR_NOFOLLOW) }
    guard count == size, let tags = try PropertyListSerialization.propertyList(from: data, format: nil) as? [String]
    else { throw CocoaError(.fileReadCorruptFile) }
    return tags
}

private func writeTags(_ tags: [String], to path: String) throws {
    let data = try PropertyListSerialization.data(fromPropertyList: tags, format: .binary, options: 0)
    let result = data.withUnsafeBytes { setxattr(path, tagKey, $0.baseAddress, data.count, 0, XATTR_NOFOLLOW) }
    guard result == 0 else { throw POSIXError(POSIXErrorCode(rawValue: errno) ?? .EIO) }
}

private struct VideoInfo {
    let rate: Double?
    let resolution: String?

    init(rate: Double?, size: CGSize?) {
        self.rate = rate
        if let size, let width = Int(exactly: abs(size.width).rounded()),
           let height = Int(exactly: abs(size.height).rounded()), width > 0, height > 0 {
            resolution = "\(width)×\(height)"
        } else {
            resolution = nil
        }
    }

    var fps: String? {
        guard let rate else { return nil }
        return rate.formatted(.number.locale(Locale(identifier: "en_US_POSIX")).grouping(.never).precision(.fractionLength(0...3))) + " fps"
    }
}

private func nativeInfo(_ url: URL, readFPS: Bool) async throws -> VideoInfo {
    let asset = AVURLAsset(url: url, options: [AVURLAssetPreferPreciseDurationAndTimingKey: true])
    guard let track = try await asset.loadTracks(withMediaType: .video).first else { throw CocoaError(.fileReadCorruptFile) }
    // Phone videos often store landscape pixels with a portrait display transform.
    let size = try? await track.load(.naturalSize)
    let transform = (try? await track.load(.preferredTransform)) ?? .identity
    let displaySize = size?.applying(transform)
    guard readFPS else { return VideoInfo(rate: nil, size: displaySize) }
    var rate = Double(try await track.load(.nominalFrameRate))
    // Count compressed samples without decoding pixels. The container duration can
    // be rounded to milliseconds, e.g. 523 frames at 30 fps becomes 17.434 s.
    if let cursor = track.makeSampleCursorAtFirstSampleInDecodeOrder() {
        let start = cursor.decodeTimeStamp
        let count = cursor.stepInDecodeOrder(byCount: Int64(Int32.max)) + 1
        let duration = (cursor.decodeTimeStamp + cursor.currentSampleDuration - start).seconds
        if count > 1 && duration.isFinite && duration > 0 && cursor.currentSampleDuration.seconds > 0 {
            rate = Double(count) / duration
        }
    }
    guard rate.isFinite, rate > 0 else { throw CocoaError(.fileReadCorruptFile) }
    return VideoInfo(rate: rate, size: displaySize)
}

// Some containers (notably Matroska) need an optional local reader. Never open
// playlists, network protocols or external media references through ffprobe.
private func videoInfo(_ url: URL, readFPS: Bool, readSize: Bool) async throws -> VideoInfo {
    let native = try? await nativeInfo(url, readFPS: readFPS)
    if let native, !readSize || native.resolution != nil { return native }
    do {
        let error = CocoaError(.fileReadCorruptFile)
        guard let tool = ["/opt/homebrew/bin/ffprobe", "/usr/local/bin/ffprobe"].first(where: fm.isExecutableFile) else { throw error }
        let probe = Process()
        probe.executableURL = URL(fileURLWithPath: tool)
        probe.arguments = ["-v","error","-protocol_whitelist","file","-format_whitelist",
                           "matroska,webm,mov,mp4,m4a,3gp,3g2,mj2,avi,mpegts,mpeg,asf,flv,mxf,ogg",
                           "-select_streams","V:0","-show_entries","stream=width,height,avg_frame_rate:stream_side_data=rotation",
                           "-of","json",url.path]
        let pipe = Pipe()
        probe.standardOutput = pipe
        probe.standardError = FileHandle.nullDevice
        try probe.run()
        let timeout = DispatchWorkItem { if probe.isRunning { probe.terminate() } }
        DispatchQueue.global().asyncAfter(deadline: .now() + 10, execute: timeout)
        let data = pipe.fileHandleForReading.readDataToEndOfFile()
        probe.waitUntilExit()
        timeout.cancel()
        guard probe.terminationStatus == 0,
              let result = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let stream = (result["streams"] as? [[String: Any]])?.first else { throw error }
        var rate = native?.rate
        if readFPS, rate == nil, let fraction = stream["avg_frame_rate"] as? String {
            let terms = fraction.split(separator: "/")
            if terms.count == 2, let n = Double(terms[0]), let d = Double(terms[1]),
               n > 0, d > 0, (n/d).isFinite { rate = n / d }
        }
        let sideData = stream["side_data_list"] as? [[String: Any]] ?? []
        let rotation = sideData.compactMap { $0["rotation"] as? Int }.first ?? 0
        var size: CGSize?
        if let w = stream["width"] as? Int, let h = stream["height"] as? Int, w > 0, h > 0 {
            size = rotation % 180 == 0 ? CGSize(width: w, height: h) : CGSize(width: h, height: w)
        }
        guard rate != nil || size != nil else { throw error }
        return VideoInfo(rate: rate, size: size)
    } catch {
        if let native { return native }
        throw error
    }
}

private func imageResolution(_ url: URL) throws -> String {
    // Read the header, never decompress a full-size image or use its thumbnail.
    let options = [kCGImageSourceShouldCache: false] as CFDictionary
    guard let source = CGImageSourceCreateWithURL(url as CFURL, options),
          let props = CGImageSourceCopyPropertiesAtIndex(source, CGImageSourceGetPrimaryImageIndex(source), options) as? [CFString: Any],
          let width = props[kCGImagePropertyPixelWidth] as? Int, let height = props[kCGImagePropertyPixelHeight] as? Int,
          width > 0, height > 0 else { throw CocoaError(.fileReadCorruptFile) }
    let orientation = props[kCGImagePropertyOrientation] as? Int ?? 1
    return (5...8).contains(orientation) ? "\(height)×\(width)" : "\(width)×\(height)"
}

private struct Record: Codable {
    var stamp: [Int64]
    var added: String?
    var addedResolution: String?
    // A file can change while one tag is paused. Its old value remains ours
    // but is not necessarily current when that option is enabled again.
    var checkedFPS: Bool?
    var checkedSize: Bool?
}

private struct Identity: Equatable {
    let key: String
    let legacyKey: String
    let stamp: [Int64]
    init(_ path: String) throws {
        var info = stat()
        guard lstat(path, &info) == 0, info.st_mode & S_IFMT == S_IFREG else { throw CocoaError(.fileReadUnknown) }
        let birth = info.st_birthtimespec
        // Compatible with the original tag.py ledger.
        key = "\(info.st_dev):\(info.st_ino):\(birth.tv_sec):\(birth.tv_nsec)"
        legacyKey = "\(info.st_ino):\(Double(birth.tv_sec) + Double(birth.tv_nsec) / 1e9)"
        stamp = [info.st_size, Int64(info.st_mtimespec.tv_sec) * 1_000_000_000 + Int64(info.st_mtimespec.tv_nsec)]
    }
}

private enum MediaFiles {
    private static let packages = ["app","bundle","framework","plugin","appex","appbundle","photoslibrary",
                                   "imovielibrary","fcpbundle","photolibrary","backupbundle","sparsebundle"]
    private static let excluded = ["node_modules","Backups.backupdb","DerivedData","Pods"]
    private static let home = Settings.home.path
    private static let cloud = [home + "/Library/Mobile Documents", home + "/Library/CloudStorage"]

    static func localFolder(_ path: String) -> Bool {
        guard path.hasPrefix("/"), !path.contains("/../"), !path.hasPrefix("/System/"), !path.hasPrefix("/Applications/"),
              !path.hasPrefix("/private/"), !path.hasPrefix("/Library/"), !path.hasPrefix("/usr/"),
              !path.hasPrefix("/opt/"), !path.hasPrefix("/Volumes/Recovery/") else { return false }
        if path.hasPrefix(home + "/Applications/") { return false }
        if path.hasPrefix(home + "/Library/") && !cloud.contains(where: { path.hasPrefix($0 + "/") }) { return false }
        if path.hasPrefix("/Users/") && path != home && !path.hasPrefix(home + "/") &&
            path != "/Users/Shared" && !path.hasPrefix("/Users/Shared/") { return false }
        let components = path.split(separator: "/")
        guard !components.contains(where: { excluded.contains(String($0)) || packages.contains(($0 as NSString).pathExtension.lowercased()) })
        else { return false }
        var volume = statfs()
        return statfs(path, &volume) == 0 && volume.f_flags & UInt32(MNT_LOCAL) != 0 &&
            volume.f_flags & UInt32(MNT_RDONLY) == 0
    }

    static func available(_ path: String) -> Bool {
        guard FPSBridge.formats.contains((path as NSString).pathExtension.lowercased()),
              !(path as NSString).lastPathComponent.hasPrefix("."),
              localFolder((path as NSString).deletingLastPathComponent) else { return false }
        var info = stat()
        guard lstat(path, &info) == 0, info.st_mode & S_IFMT == S_IFREG, info.st_size > 0,
              info.st_flags & UInt32(SF_DATALESS) == 0, access(path, R_OK | W_OK) == 0 else { return false }
        return true
    }
}

private actor Tagger {
    private let settings: Settings
    init(settings: Settings) { self.settings = settings }

    private let cache = Settings.root.appendingPathComponent("files.json")
    private var records: [String: Record] = [:]

    private var dirty = false

    private var pending: [String: Set<UUID>] = [:]
    private var active = false
    private var loaded = false

    private var folders: [String: Set<UUID>] = [:]
    private var observers: [String: DispatchSourceFileSystemObject] = [:]
    private var updates: [String: Task<Void, Never>] = [:]

    func openFolder(_ path: String, client: UUID) {
        guard MediaFiles.localFolder(path) else { return }
        folders[path, default: []].insert(client)
        if observers[path] == nil {
            let fd = open(path, O_EVTONLY | O_DIRECTORY | O_NOFOLLOW | O_CLOEXEC)
            guard fd >= 0 else { return }
            let source = DispatchSource.makeFileSystemObjectSource(fileDescriptor: fd, eventMask: [.write, .rename, .delete], queue: .global(qos: .utility))
            source.setCancelHandler { Darwin.close(fd) }
            source.setEventHandler { [weak self] in Task { await self?.schedule(path) } }
            observers[path] = source
            source.resume()
        }
        schedule(path)
    }

    private func schedule(_ path: String) {
        guard folders[path] != nil else { return }
        updates[path]?.cancel()
        updates[path] = Task {
            do { try await Task.sleep(for: .milliseconds(250)) } catch { return }
            await update(path)
        }
    }

    // Some Finder views only report directories. Limit the fallback to one
    // level and never enumerate a directory until Finder presents it.
    private func update(_ path: String) async {
        updates[path] = nil
        guard let clients = folders[path], let files = try? fm.contentsOfDirectory(atPath: path) else { return }
        for name in files where !name.hasPrefix(".") && FPSBridge.formats.contains((name as NSString).pathExtension.lowercased()) {
            let file = (path as NSString).appendingPathComponent(name)
            pending[file, default: []].formUnion(clients)
        }
        await drain()
    }

    func recent(_ paths: [String], client: UUID) async {
        for path in paths { pending[path, default: []].insert(client) }
        await drain()
    }

    func visible(_ path: String, client: UUID) async {
        pending[path, default: []].insert(client)
        await drain()
    }

    private func drain() async {
        guard !active, !pending.isEmpty else { return }
        active = true
        defer { active = false }
        // Ignore transient rows while the user moves through folders.
        try? await Task.sleep(for: .milliseconds(100))
        do {
            if !loaded {
                if fm.fileExists(atPath: cache.path) {
                    records = try JSONDecoder().decode([String:Record].self, from: Data(contentsOf: cache))
                }
                loaded = true
            }
            var changed = 0
            while let path = pending.keys.first {
                if MediaFiles.available(path) {
                    do {
                        try await process(URL(fileURLWithPath: path, isDirectory: false))
                    } catch {
                        // A file may be incomplete or no longer accessible. Retry on next display.
                    }
                }
                pending[path] = nil
                if dirty {
                    changed += 1
                    if changed >= 32 { try save(); changed = 0 }
                }
                await Task.yield()
            }
            if dirty { try save() }
        } catch {
            pending.removeAll()
            FileHandle.standardError.write(Data(("VideoFPS cache: " + error.localizedDescription + "\n").utf8))
        }
    }

    func close(_ directory: String?, client: UUID) {
        for path in folders.keys where directory == nil || directory == path {
            folders[path]?.remove(client)
            if folders[path]?.isEmpty == true {
                folders[path] = nil
                updates.removeValue(forKey: path)?.cancel()
                observers.removeValue(forKey: path)?.cancel()
            }
        }
        for path in pending.keys where directory == nil || (path as NSString).deletingLastPathComponent == directory {
            pending[path]?.remove(client)
            if pending[path]?.isEmpty == true { pending[path] = nil }
        }
    }

    private func process(_ url: URL) async throws {
        let path = url.path
        let image = FPSBridge.images.contains(url.pathExtension.lowercased())
        let wantsFPS = !image && settings.fps
        let wantsSize = image ? settings.imageSize : settings.videoSize
        guard wantsFPS || wantsSize else { return }
        let file = try Identity(path)
        if records[file.key] == nil, let legacy = records[file.legacyKey], legacy.stamp == file.stamp {
            records[file.key] = records.removeValue(forKey: file.legacyKey)
            dirty = true
        }
        let old = records[file.key]
        let original = try readTags(path)
        // A disabled option pauses new writes and leaves previous tags in place.
        let oldFPS = old?.added.flatMap { original.contains($0) ? $0 : nil }
        let oldSize = old?.addedResolution.flatMap { original.contains($0) ? $0 : nil }
        let current = old?.stamp == file.stamp
        let fpsCurrent = current && oldFPS != nil && old?.checkedFPS != false
        let sizeCurrent = current && oldSize != nil && old?.checkedSize != false
        if (!wantsFPS || fpsCurrent) && (!wantsSize || sizeCurrent) { return }

        let fps: String?
        let resolution: String?
        if image {
            fps = nil
            resolution = try imageResolution(url)
        } else {
            let info = try await videoInfo(url, readFPS: wantsFPS, readSize: wantsSize)
            fps = wantsFPS ? info.fps : nil
            resolution = wantsSize ? info.resolution : nil
        }
        guard pending[path] != nil else { return }
        var tags = original
        func update(_ previous: String?, to label: String?) -> String? {
            guard let label, label != previous else { return previous }
            if let previous { tags.removeAll { $0 == previous } }
            guard !tags.contains(where: { $0.components(separatedBy: "\n").first == label }) else { return nil }
            tags.append(label)
            return label
        }
        let added = update(oldFPS, to: fps)
        let addedResolution = update(oldSize, to: resolution)
        guard try Identity(path) == file, try readTags(path) == original else { throw CocoaError(.fileWriteUnknown) }
        if tags != original {
            try writeTags(tags, to: path)
        }
        if added != nil || addedResolution != nil {
            records[file.key] = Record(stamp: file.stamp, added: added, addedResolution: addedResolution,
                                       checkedFPS: fps != nil || fpsCurrent, checkedSize: resolution != nil || sizeCurrent)
            dirty = true
        } else if records.removeValue(forKey: file.key) != nil {
            dirty = true
        }
    }

    private func save() throws {
        try JSONEncoder().encode(records).write(to: cache, options: .atomic)
        dirty = false
    }

}

// Each Finder or file dialog instance has its own observation lifetime.
private final class Client: NSObject, VideoFPSRequests {
    let id = UUID()
    let tagger: Tagger
    init(_ tagger: Tagger) { self.tagger = tagger }
    func opened(_ directory: String) { Task { await tagger.openFolder(directory, client: id) } }
    func visible(_ path: String) { Task { await tagger.visible(path, client: id) } }
    func closed(_ directory: String) { Task { await tagger.close(directory, client: id) } }
    func disconnect() { Task { await tagger.close(nil, client: id) } }
}

private final class Service: NSObject, NSXPCListenerDelegate {
    private let tagger: Tagger
    init(tagger: Tagger) { self.tagger = tagger }
    func listener(_ listener: NSXPCListener, shouldAcceptNewConnection connection: NSXPCConnection) -> Bool {
        guard connection.effectiveUserIdentifier == getuid() else { return false }
        let client = Client(tagger)
        connection.exportedInterface = NSXPCInterface(with: VideoFPSRequests.self)
        connection.exportedObject = client
        connection.invalidationHandler = { client.disconnect() }
        connection.resume()
        return true
    }
}

// Recents is a virtual Finder view. Observe only indexed, previously opened
// media in this user's home, using the same local-file safeguards as Finder.
private final class RecentMedia: NSObject {
    private let query = NSMetadataQuery()
    private let client = UUID()
    private let tagger: Tagger

    init(tagger: Tagger, settings: Settings) {
        self.tagger = tagger
        super.init()
        var types: [NSPredicate] = []
        if settings.fps || settings.videoSize {
            types.append(NSPredicate(format: "ANY kMDItemContentTypeTree == 'public.movie'"))
        }
        if settings.imageSize {
            types.append(NSPredicate(format: "ANY kMDItemContentTypeTree == 'public.image'"))
        }
        query.searchScopes = [Settings.home]
        query.predicate = NSCompoundPredicate(andPredicateWithSubpredicates: [
            NSPredicate(format: "kMDItemLastUsedDate >= %@", Date(timeIntervalSince1970: 0) as NSDate),
            NSCompoundPredicate(orPredicateWithSubpredicates: types)
        ])
        for name in [Notification.Name.NSMetadataQueryDidFinishGathering, .NSMetadataQueryDidUpdate] {
            NotificationCenter.default.addObserver(self, selector: #selector(receive(_:)), name: name, object: query)
        }
        query.start()
    }

    @objc private func receive(_ note: Notification) {
        query.disableUpdates()
        defer { query.enableUpdates() }
        let items: [NSMetadataItem]
        if note.name == .NSMetadataQueryDidFinishGathering {
            items = query.results.compactMap { $0 as? NSMetadataItem }
        } else {
            items = [NSMetadataQueryUpdateAddedItemsKey, NSMetadataQueryUpdateChangedItemsKey].flatMap {
                note.userInfo?[$0] as? [NSMetadataItem] ?? []
            }
        }
        let paths = items.compactMap { $0.value(forAttribute: NSMetadataItemPathKey) as? String }
        if !paths.isEmpty { Task(priority: .utility) { await tagger.recent(paths, client: client) } }
    }
}

@main private enum VideoFPS {
    static func main() {
        do {
            try fm.createDirectory(at: Settings.root, withIntermediateDirectories: true)
            let args = Array(CommandLine.arguments.dropFirst())
            switch args {
            case _ where args.first == "--visible":
                let settings = try Settings.load()
                guard settings.enabled else { return }
                let plugin = Settings.helper.deletingLastPathComponent().deletingLastPathComponent()
                    .appendingPathComponent("PlugIns/VideoFPSFinder.appex")
                guard let requirement = FPSBridge.requirement(plugin) else { throw CocoaError(.executableLoad) }
                let tagger = Tagger(settings: settings)
                let service = Service(tagger: tagger)
                let listener = NSXPCListener(machServiceName: FPSBridge.service)
                listener.setConnectionCodeSigningRequirement(requirement)
                listener.delegate = service
                listener.resume()
                let recent = RecentMedia(tagger: tagger, settings: settings)
                withExtendedLifetime((service, listener, recent)) { RunLoop.main.run() }
            case _ where args.first == "--configure":
                try configure(Settings.parse(Array(args.dropFirst())))
            case ["--enable"], ["--disable"]:
                try configure(args[0] == "--enable" ? .all : Settings())
            case ["--refresh-service"]:
                let settings = try Settings.load()
                if settings.enabled { try configure(settings, updateExtension: false) }
            default: throw POSIXError(.EINVAL)
            }
        } catch {
            FileHandle.standardError.write(Data((error.localizedDescription + "\n").utf8))
            exit(1)
        }
    }
}
#endif
