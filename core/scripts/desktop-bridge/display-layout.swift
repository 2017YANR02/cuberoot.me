// Started alongside one CROSS streaming session. No screen capture or input access.
import AppKit
import CoreGraphics

private let root = FileManager.default.homeDirectoryForCurrentUser
    .appendingPathComponent("Library/Application Support/CubeRoot Devices")
private let store = root.appendingPathComponent("arrangements.json")
private typealias Positions = [String: CGPoint]
private typealias Profiles = [String: Positions]

private struct Layout {
    let ids: [String: CGDirectDisplayID]
    let positions: Positions
    let profile: String

    init?() {
        var list = [CGDirectDisplayID](repeating: 0, count: 32)
        var count: UInt32 = 0
        guard CGGetActiveDisplayList(UInt32(list.count), &list, &count) == .success,
              count >= 2, count < list.count else { return nil }
        var screens = [String: CGDirectDisplayID]()
        var origins = Positions()
        for id in list.prefix(Int(count)) {
            guard CGDisplayIsInMirrorSet(id) == 0, CGDisplayIsAsleep(id) == 0 else { return nil }
            let vendor = CGDisplayVendorNumber(id), model = CGDisplayModelNumber(id)
            let serial = CGDisplaySerialNumber(id), rect = CGDisplayBounds(id)
            guard !rect.isEmpty else { return nil }
            let cross = vendor == 0x4567 && model == 877 && serial == 121207
            let name = cross ? "CROSS" : "\(vendor)-\(model)-\(serial)"
            let key = "\(name)-\(Int(rect.width))x\(Int(rect.height))"
            guard screens[key] == nil else { return nil }
            screens[key] = id
            origins[key] = rect.origin
        }
        guard screens.keys.contains(where: { $0.hasPrefix("CROSS-") }) else { return nil }
        ids = screens
        positions = origins
        profile = screens.keys.sorted().joined(separator: "|")
    }

    func apply(_ saved: Positions) -> Bool {
        guard Set(saved.keys) == Set(ids.keys), saved.values.filter({ $0 == .zero }).count == 1,
              saved.values.allSatisfy({ abs($0.x) < 100000 && abs($0.y) < 100000 }),
              Layout()?.ids == ids else { return false }
        var config: CGDisplayConfigRef?
        guard CGBeginDisplayConfiguration(&config) == .success else { return false }
        for (key, id) in ids {
            guard let p = saved[key],
                  CGConfigureDisplayOrigin(config, id, Int32(p.x), Int32(p.y)) == .success else {
                CGCancelDisplayConfiguration(config)
                return false
            }
        }
        return CGCompleteDisplayConfiguration(config, .forSession) == .success
    }

    func save() throws {
        var all = try profiles()
        guard all[profile] != positions else { return }
        all[profile] = positions
        try JSONEncoder().encode(all).write(to: store, options: .atomic)
        NSLog("CROSS layout saved")
    }
}

private func profiles() throws -> Profiles {
    guard FileManager.default.fileExists(atPath: store.path) else { return [:] }
    return try JSONDecoder().decode(Profiles.self, from: Data(contentsOf: store))
}

if CommandLine.arguments.contains("--remember") {
    guard let current = Layout() else { exit(1) }
    try current.save()
    exit(0)
}

// Settle the whole display group before restoring once. Later moves are user edits.
// Never learn a temporary macOS default while waiting for a restore to succeed.
private final class Monitor {
    var last: Layout?
    var since = Date()
    var restoring = true
    var attempts = 0
    var settled = false
    func reset() {
        last = nil
        attempts = 0
        restoring = true
        settled = false
    }
    func tick() {
        guard let current = Layout() else { reset(); return }
        if last?.ids != current.ids { reset() }
        if last?.positions != current.positions {
            last = current
            since = Date()
            settled = false
            return
        }
        guard !settled, Date().timeIntervalSince(since) >= 1 else { return }
        do {
            if restoring, let saved = try profiles()[current.profile], saved != current.positions {
                if attempts >= 4 {
                    NSLog("CROSS layout not restored; keeping previous arrangement")
                    settled = true
                    restoring = false
                    return
                }
                attempts += 1
                let applied = current.apply(saved)
                NSLog("CROSS layout restore attempt %d: %@", attempts, applied ? "applied" : "deferred")
                since = Date()
                return
            }
            if attempts > 0 { NSLog("CROSS layout verified") }
            try current.save()
            restoring = false
            settled = true
        } catch {
            NSLog("CROSS layout storage: %@", error.localizedDescription)
            settled = true
        }
    }
}
private let monitor = Monitor()
private let wake = NSWorkspace.shared.notificationCenter.addObserver(
    forName: NSWorkspace.didWakeNotification, object: nil, queue: .main
) { _ in monitor.reset() }
private let parent = getppid()
Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { _ in
    if getppid() != parent || parent == 1 { exit(0) }
    monitor.tick()
}
RunLoop.main.run()
