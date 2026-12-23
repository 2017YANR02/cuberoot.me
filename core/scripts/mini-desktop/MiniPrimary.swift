import AppKit

// Owned by the Mini login supervisor, never by a viewer or Windows session.
// The supervisor closes stdin on logout, upgrade, or when the option is off.
private var primary: CGVirtualDisplay?
private var retryAfter: TimeInterval = 0

private func reconcile() {
    var ids = [CGDirectDisplayID](repeating: 0, count: 32)
    var count: UInt32 = 0
    guard CGGetOnlineDisplayList(UInt32(ids.count), &ids, &count) == .success,
          count > 0, count < ids.count else { return }
    let online = ids.prefix(Int(count))
    if let owned = primary {
        // Only our other outputs may coexist. Yield to physical monitors and
        // third-party displays without reconfiguring them or choosing a new main.
        if !online.contains(owned.displayID) || online.contains(where: {
            $0 != owned.displayID && !MiniMatches($0, .windows) && !MiniMatches($0, .studio) && !MiniSystemDesktop($0)
        }) { primary = nil }
        return
    }
    let id = CGMainDisplayID()
    guard count == 1, ids[0] == id, MiniSystemDesktop(id), CGDisplayIsActive(id) != 0,
          CGDisplayIsInMirrorSet(id) == 0, ProcessInfo.processInfo.systemUptime >= retryAfter else { return }
    retryAfter = ProcessInfo.processInfo.systemUptime + 10
    primary = MiniCreateOutput(.primary)
}

// Reuse the existing supervisor's topology ticks. Even if it is killed, EOF
// releases the display. No new launch agent, network listener or screen capture.
FileHandle.standardInput.readabilityHandler = { input in
    let closed = input.availableData.isEmpty
    DispatchQueue.main.async {
        if closed { exit(0) }
        reconcile()
    }
}
RunLoop.main.run()
