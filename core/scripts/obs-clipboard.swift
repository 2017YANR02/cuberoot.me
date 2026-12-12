// Watch only OBS recording output, never scan Movies or copy an old recording on login.
import AppKit
import AVFoundation
import Foundation

private let home = FileManager.default.homeDirectoryForCurrentUser
private let root = home.appendingPathComponent("Library/Application Support/CubeRoot/OBS Clipboard")
private let logs = home.appendingPathComponent("Library/Application Support/obs-studio/logs")
private let fm = FileManager.default

private final class Recorder {
    private var current: URL?
    private var offset: UInt64 = 0
    private var remainder = Data()
    private var candidate: URL?
    private var pending: URL?
    private var failed = false
    private var finished = false
    private var size = 0
    private var attempts = 0
    private let test: Bool
    private let pasteboard: NSPasteboard
    private let output = try! NSRegularExpression(
        pattern: #"(?:Writing (?:Hybrid MP4/MOV )?file|Output of file) '(/.+)'(?:\.\.\.| stopped|$)"#)
    init(test: Bool = false) {
        self.test = test
        pasteboard = test ? NSPasteboard.withUniqueName() : .general
    }
    private func state(_ message: String) {
        if !test { try? message.write(to: root.appendingPathComponent("status"), atomically: true, encoding: .utf8) }
    }
    func follow(_ url: URL, skipHistory: Bool) {
        current = url
        offset = skipHistory ? UInt64((try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize) ?? 0) : 0
        remainder.removeAll()
        candidate = nil
        failed = false
        finished = false
    }
    func poll() {
        if let url = current, let f = try? FileHandle(forReadingFrom: url) {
            defer { try? f.close() }
            if let end = try? f.seekToEnd(), end > offset {
                try? f.seek(toOffset: offset)
                if let bytes = try? f.read(upToCount: 1024 * 1024) {
                    offset += UInt64(bytes.count)
                    remainder.append(bytes)
                    while let end = remainder.firstIndex(of: 10) {
                        let line = String(decoding: remainder[..<end], as: UTF8.self).trimmingCharacters(in: .newlines)
                        remainder.removeSubrange(...end)
                        parse(line)
                    }
                    if remainder.count > 65536 { remainder.removeAll() }
                }
            }
        }
        if let url = pending {
            attempts += 1
            if attempts > 30 { pending = nil; state("error"); return }
            guard let attr = try? url.resourceValues(forKeys: [.isRegularFileKey,.isSymbolicLinkKey,.fileSizeKey,.contentModificationDateKey]),
                  attr.isRegularFile == true, attr.isSymbolicLink == false, let length = attr.fileSize, length > 0,
                  test || abs(attr.contentModificationDate?.timeIntervalSinceNow ?? 1000) < 90 else { return }
            if length != size { size = length; return }
            guard let video = try? RecordingMetadata.videoTrack(url), video else { return }
            pending = nil
            pasteboard.clearContents()
            state(pasteboard.writeObjects([url as NSURL]) ? "copied" : "error")
        }
    }
    private func parse(_ line: String) {
        if line.contains("==== Recording Start") {
            failed = false
            finished = false
            state("recording")
        }
        if line.contains("file_output") || line.contains("adv_file_output") || line.contains("ffmpeg output") {
            if let m = output.firstMatch(in: line,range:NSRange(line.startIndex..., in: line)),
               let range = Range(m.range(at: 1),in:line) {
                let url = URL(fileURLWithPath:String(line[range]))
                if ["mov","mp4","mkv","flv","ts","m4v","webm"].contains(url.pathExtension.lowercased()) {
                    candidate = url
                    finished = !line.contains("Writing Hybrid")
                }
            }
            if line.contains("File output complete.") { finished = true }
            if line.localizedCaseInsensitiveContains("failed to write") || line.contains("No space left") { failed = true }
        }
        if line.contains("==== Recording Stop") {
            if let url = candidate, !failed, finished {
                pending = url
                size = 0
                attempts = 0
                state("finalizing")
            } else { state("error") }
            candidate = nil
            finished = false
        }
    }
    func check(_ path: String) -> Bool {
        defer { pasteboard.releaseGlobally() }
        let urls = pasteboard.readObjects(forClasses:[NSURL.self],options:[.urlReadingFileURLsOnly:true]) as? [URL]
        return urls?.count == 1 && urls?.first?.path == path
    }
    func discover(_ initial: Bool) {
        guard let files = try? fm.contentsOfDirectory(at: logs, includingPropertiesForKeys:[.contentModificationDateKey]),
              let newest = files.filter({$0.pathExtension=="txt"}).max(by:{$0.lastPathComponent < $1.lastPathComponent}),
              newest != current else { return }
        follow(newest, skipHistory: initial)
    }
}

private enum RecordingMetadata {
    static func videoTrack(_ url: URL) throws -> Bool {
        // The final hybrid MOV/MP4 must have a readable movie header. Other containers
        // are validated by OBS's output-close message and stable size.
        if !["mov","mp4","m4v"].contains(url.pathExtension.lowercased()) { return true }
        let asset = AVURLAsset(url: url)
        let done = DispatchSemaphore(value: 0)
        var valid = false
        Task.detached {
            valid = (try? await asset.loadTracks(withMediaType: .video).isEmpty) == false
            done.signal()
        }
        return done.wait(timeout:.now()+2) == .success && valid
    }
}

if CommandLine.arguments.count == 4 && CommandLine.arguments[1] == "--check-log" {
    let checker = Recorder(test:true)
    checker.follow(URL(fileURLWithPath:CommandLine.arguments[2]),skipHistory:false)
    checker.poll()
    checker.poll()
    exit(checker.check(CommandLine.arguments[3]) ? 0 : 1)
}
private let recorder = Recorder()
recorder.discover(true)
try? "waiting".write(to: root.appendingPathComponent("status"), atomically:true,encoding:.utf8)
private var tick = 0
Timer.scheduledTimer(withTimeInterval:0.35,repeats:true) { _ in
    autoreleasepool {
        if tick % 4 == 0 { recorder.discover(false) }
        recorder.poll()
        tick += 1
    }
}
RunLoop.main.run()
