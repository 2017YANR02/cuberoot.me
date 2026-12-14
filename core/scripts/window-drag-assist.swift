import AppKit
import Combine

// In-process and opt-in. A single monitor follows Dev's lifetime, even if
// SwiftUI recreates the sidebar or switches to another page.
final class WindowDragAssist: ObservableObject {
    static let shared = WindowDragAssist()
    enum State { case off, awaitingAccess, on }
    @Published private(set) var state: State = .off
    private var monitor: Any?
    private var timer: Timer?
    private var start: CGPoint?
    private var drag: MiniWindowDrag?

    private init() {}

    func toggle() {
        guard state == .off else { stop(); return }
        if !AXIsProcessTrusted() {
            state = .awaitingAccess
            _ = AXIsProcessTrustedWithOptions(["AXTrustedCheckOptionPrompt": true] as CFDictionary)
            if let url = URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility") {
                NSWorkspace.shared.open(url)
            }
        }
        timer = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in
            self?.refresh()
        }
        refresh()
    }

    private func stop() {
        timer?.invalidate()
        timer = nil
        if let monitor { NSEvent.removeMonitor(monitor) }
        monitor = nil
        reset()
        state = .off
    }

    private func refresh() {
        guard AXIsProcessTrusted() else {
            if state == .on { stop() }
            return
        }
        guard monitor == nil else { return }
        monitor = NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDown, .leftMouseDragged, .leftMouseUp]) {
            [weak self] event in self?.receive(event)
        }
        if monitor != nil { state = .on } else { stop() }
    }

    private func reset() { start = nil; drag = nil }

    private func receive(_ event: NSEvent) {
        let ending = event.type == .leftMouseUp
        defer { if ending { reset() } }
        guard let p = event.cgEvent?.location,
              event.modifierFlags.intersection([.command, .shift, .control, .option]).isEmpty else {
            reset()
            return
        }
        if event.type == .leftMouseDown {
            reset()
            if event.clickCount == 1 { start = p }
            return
        }
        if let origin = start, !ending, max(abs(origin.x-p.x), abs(origin.y-p.y)) >= 4 {
            start = nil
            drag = MiniWindowDrag.candidate(origin, localTitleOnly: true)
        }
        drag?.update(p, ending: ending)
    }
}
