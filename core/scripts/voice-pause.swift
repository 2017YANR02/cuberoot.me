// Runs as a per-user agent. Observe only WeType's input state, never keys or audio samples.
import CoreAudio
import Foundation

#if VOICE_PAUSE_LAUNCHER
// Run the bundled source with the Mac's Swift tools. On recent macOS the
// compiled helper can send commands but gets empty Now Playing responses.
let script = Bundle.main.executableURL!.deletingLastPathComponent().deletingLastPathComponent()
    .appendingPathComponent("Resources/voice-pause.swift")
let swift = "/usr/bin/swift"
var args = [strdup(swift), strdup(script.path), nil]
execv(swift, &args)
exit(1)
#else
private enum Media {
    typealias Send = @convention(c) (UInt32, CFDictionary?) -> Bool
    typealias GetPID = @convention(c) (DispatchQueue, @escaping @convention(block) (Int32) -> Void) -> Void
    typealias GetInfo = @convention(c) (DispatchQueue, @escaping @convention(block) (CFDictionary?) -> Void) -> Void
    typealias GetPlaying = @convention(c) (DispatchQueue, @escaping @convention(block) (Bool) -> Void) -> Void

    private static let library = dlopen("/System/Library/PrivateFrameworks/MediaRemote.framework/MediaRemote", RTLD_LAZY)
    private static func load<T>(_ name: String, _: T.Type) -> T? {
        guard let library, let symbol = dlsym(library, "MRMediaRemote" + name) else { return nil }
        return unsafeBitCast(symbol, to: T.self)
    }
    private static let send = load("SendCommand", Send.self)
    private static let getPID = load("GetNowPlayingApplicationPID", GetPID.self)
    private static let getInfo = load("GetNowPlayingInfo", GetInfo.self)
    private static let getPlaying = load("GetNowPlayingApplicationIsPlaying", GetPlaying.self)

    // Compare the same player and item across the pause. Chrome replaces
    // its content identifier when the playback rate changes.
    struct Item: Equatable {
        let pid: Int32
        let title, artist, album: String
        let duration: Double?
    }
    struct Snapshot: Equatable {
        let item: Item
        let playing: Bool
        let identifier: String?
        let position: Double?
    }

    @MainActor static func snapshot() async -> Snapshot? {
        guard let getPID, let getInfo, let getPlaying else { return nil }
        let pid = await withCheckedContinuation { reply in getPID(.main) { reply.resume(returning: $0) } }
        guard pid > 0 else { return nil }
        let playing = await withCheckedContinuation { reply in getPlaying(.main) { reply.resume(returning: $0) } }
        let snapshot: Snapshot? = await withCheckedContinuation { reply in
            getInfo(.main) { raw in
                let info = raw as? [String: Any]
                func field(_ key: String) -> Any? { info?["kMRMediaRemoteNowPlayingInfo" + key] }
                guard let title = field("Title") as? String, !title.isEmpty,
                      let rate = field("PlaybackRate") as? Double, playing ? rate > 0 : rate == 0 else {
                    reply.resume(returning: nil)
                    return
                }
                let item = Item(pid: pid, title: title, artist: field("Artist") as? String ?? "",
                                album: field("Album") as? String ?? "", duration: field("Duration") as? Double)
                reply.resume(returning: Snapshot(item: item, playing: playing,
                    identifier: field("ContentItemIdentifier") as? String, position: field("ElapsedTime") as? Double))
            }
        }
        let current = await withCheckedContinuation { reply in getPID(.main) { reply.resume(returning: $0) } }
        return current == pid ? snapshot : nil
    }

    // Explicit commands only. Never toggle or infer playback from open audio streams.
    static func pause() -> Bool { send?(1, nil) == true }
    static func play() { _ = send?(0, nil) }
}

@MainActor
private final class Interruption {
    private var start: Task<Media.Snapshot?, Never>?
    private var end: Task<Void, Never>?

    func begin() {
        end?.cancel()
        end = nil
        guard start == nil else { return }
        start = Task {
            let before = await Media.snapshot()
            // If state is unavailable, preserve pause-only behavior. Never grant a resume.
            guard before?.playing != false, Media.pause(), let before else { return nil }
            // Only a confirmed transition to paused grants permission to resume.
            for delay in [100, 180, 300] {
                do { try await Task.sleep(for: .milliseconds(delay)) } catch { return nil }
                guard let after = await Media.snapshot() else { continue }
                guard after.item == before.item else { return nil }
                if !after.playing { return after }
            }
            return nil
        }
    }

    func finish() {
        guard let start else { return }
        end = Task {
            // Ignore brief microphone dropouts and back-to-back dictations.
            do { try await Task.sleep(for: .milliseconds(300)) } catch { return }
            guard !Task.isCancelled else { return }
            if let paused = await start.value, !Task.isCancelled,
               let current = await Media.snapshot(), !Task.isCancelled, current == paused {
                Media.play()
            }
            if !Task.isCancelled { self.start = nil; self.end = nil }
        }
    }
}

@available(macOS 14.2, *)
@MainActor
private final class VoicePause {
    private let system = AudioObjectID(kAudioObjectSystemObject)
    private var watched = Set<AudioObjectID>()
    private var recording = false
    private let interruption = Interruption()
    private var timer: Timer?

    private func property(_ key: AudioObjectPropertySelector) -> AudioObjectPropertyAddress {
        .init(mSelector: key, mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
    }

    private func isWeType(_ id: AudioObjectID) -> Bool {
        var address = property(kAudioProcessPropertyBundleID)
        var value: Unmanaged<CFString>?, size = UInt32(MemoryLayout.size(ofValue: value))
        guard AudioObjectGetPropertyData(id, &address, 0, nil, &size, &value) == noErr,
              let value else { return false }
        return value.takeRetainedValue() as String == "com.tencent.inputmethod.wetype"
    }

    private func update() {
        let active = watched.contains { id in
            var address = property(kAudioProcessPropertyIsRunningInput)
            var input: UInt32 = 0, size: UInt32 = 4
            return AudioObjectGetPropertyData(id, &address, 0, nil, &size, &input) == noErr && input != 0
        }
        guard active != recording else { return }
        if active { interruption.begin() } else { interruption.finish() }
        recording = active
    }

    // Core Audio can publish the process before its first stream starts, and
    // the running-input flag does not reliably send property notifications.
    // Only sample that flag for WeType while it has an audio process.
    private func refresh() {
        var list = property(kAudioHardwarePropertyProcessObjectList)
        var size: UInt32 = 0
        guard AudioObjectGetPropertyDataSize(system, &list, 0, nil, &size) == noErr else { return }
        var ids = [AudioObjectID](repeating: 0, count: Int(size) / MemoryLayout<AudioObjectID>.stride)
        if size > 0 {
            guard AudioObjectGetPropertyData(system, &list, 0, nil, &size, &ids) == noErr else { return }
        }
        watched = Set(ids.filter(isWeType))
        if watched.isEmpty {
            timer?.invalidate()
            timer = nil
        } else if timer == nil {
            timer = Timer.scheduledTimer(withTimeInterval: 0.1, repeats: true) { [weak self] _ in
                MainActor.assumeIsolated { self?.update() }
            }
            timer?.tolerance = 0.02
        }
        update()
    }

    func run() {
        var list = property(kAudioHardwarePropertyProcessObjectList)
        guard AudioObjectAddPropertyListenerBlock(system, &list, .main, { [weak self] _, _ in MainActor.assumeIsolated { self?.refresh() } }) == noErr
        else { exit(1) }
        refresh()
        withExtendedLifetime(self) { RunLoop.main.run() }
    }
}

if #available(macOS 14.2, *) { MainActor.assumeIsolated { VoicePause().run() } }
#endif
