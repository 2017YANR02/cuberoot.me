import AppKit

// LaunchServices starts this on demand, including when the local website is stopped.
@main
final class DeskPetServer: NSObject, NSApplicationDelegate {
    static func main() {
        let app = NSApplication.shared
        let delegate = DeskPetServer()
        app.delegate = delegate
        withExtendedLifetime(delegate) { app.run() }
    }

    func application(_ application: NSApplication, open urls: [URL]) {
        defer { application.terminate(nil) }
        let switchPage = urls.contains { $0.absoluteString == "cuberoot-dev://switch-to-local" }
        guard switchPage || urls.contains(where: { $0.absoluteString == "cuberoot-dev://start-server" }) else { return }
        do {
            try startLocalServer(forPageSwitch: switchPage)
        } catch {
            application.activate(ignoringOtherApps: true)
            NSAlert(error: error).runModal()
        }
    }

    func applicationOpenUntitledFile(_ application: NSApplication) -> Bool {
        application.terminate(nil)
        return false
    }
}
