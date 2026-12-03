import WebKit
import AppKit
import Foundation

func launcherEnvironment() -> [String: String] {
    var environment = ProcessInfo.processInfo.environment
    if environment["CUBEROOT_REPO"] == nil,
       let checkout = Bundle.main.object(forInfoDictionaryKey: "CubeRootCheckout") as? String {
        environment["CUBEROOT_REPO"] = checkout
    }
    if let tools = Bundle.main.object(forInfoDictionaryKey: "CubeRootToolPath") as? String {
        environment["PATH"] = tools + ":" + (environment["PATH"] ?? "/usr/bin:/bin")
    }
    return environment
}

// The installer owns the list of build inputs and reports "updated" only after a signed swap.
func refreshLauncher() throws {
    let environment = launcherEnvironment()
    guard let checkout = environment["CUBEROOT_REPO"],
          let executable = Bundle.main.executableURL else {
        throw CommandError(message: "找不到启动器的仓库位置，请重新运行安装器。")
    }
    let installer = URL(fileURLWithPath: checkout).appendingPathComponent("core/scripts/安装 CubeRoot Dev.command")
    let process = Process()
    process.executableURL = URL(fileURLWithPath: "/bin/zsh")
    process.arguments = [installer.path, Bundle.main.bundleURL.deletingLastPathComponent().path, "--if-needed"]
    process.environment = environment
    let output = Pipe()
    process.standardOutput = output
    process.standardError = output
    try process.run()
    let data = output.fileHandleForReading.readDataToEndOfFile()
    process.waitUntilExit()
    let lines = String(decoding: data, as: UTF8.self).split(separator: "\n")
    guard process.terminationStatus == 0 else {
        throw CommandError(message: lines.suffix(6).joined(separator: "\n"))
    }
    if lines.last == "updated" {
        // Keep this Finder launch (and its PID), but run the replacement executable.
        execv(executable.path, CommandLine.unsafeArgv)
        throw CommandError(message: String(cString: strerror(errno)))
    }
}

final class Workbench: NSObject, NSApplicationDelegate, WKNavigationDelegate {
    private var window: NSWindow?
    private let control = Pipe()
    private let host = Process()
    private var origin: URL?

    func applicationDidFinishLaunching(_ notification: Notification) {
        do {
            let environment = launcherEnvironment()
            guard let checkout = environment["CUBEROOT_REPO"] else {
                throw CommandError(message: "请重新安装 CubeRoot Dev，以关联项目目录。")
            }
            let script = URL(fileURLWithPath: checkout).appendingPathComponent("core/scripts/dev-workbench/serve.mjs")
            let endpoint = Pipe()
            host.executableURL = URL(fileURLWithPath: "/usr/bin/env")
            host.arguments = ["node", script.path]
            host.environment = environment
            host.standardInput = control
            host.standardOutput = endpoint
            let logs = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Logs/CubeRoot")
            try FileManager.default.createDirectory(at: logs, withIntermediateDirectories: true)
            let logURL = logs.appendingPathComponent("workbench.log")
            if !FileManager.default.fileExists(atPath: logURL.path) {
                FileManager.default.createFile(atPath: logURL.path, contents: nil, attributes: [.posixPermissions: 0o600])
            }
            let log = try FileHandle(forWritingTo: logURL)
            try log.seekToEnd()
            host.standardError = log
            try host.run()
            try? log.close()
            let address = String(decoding: endpoint.fileHandleForReading.availableData, as: UTF8.self)
                .trimmingCharacters(in: .whitespacesAndNewlines)
            guard let url = URL(string: address), url.scheme == "http", url.host == "localhost", url.port != nil else {
                throw CommandError(message: "工作台未能启动。请查看 " + logURL.path)
            }
            origin = url
            let view = WKWebView()
            view.navigationDelegate = self
            let panel = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1120, height: 780),
                                 styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
            panel.title = "CubeRoot Dev"
            panel.minSize = NSSize(width: 540, height: 420)
            panel.contentView = view
            panel.center()
            panel.setFrameAutosaveName("CubeRootDevWorkspace")
            panel.isReleasedWhenClosed = false
            window = panel
            panel.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            view.load(URLRequest(url: url))
        } catch {
            NSAlert(error: error).runModal()
            NSApp.terminate(nil)
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url, let base = origin else { decisionHandler(.cancel); return }
        // The isolated child frame owns site login and admin APIs; the main document stays local.
        if action.targetFrame?.isMainFrame == false {
            let trusted = (url.scheme == "https" && url.host == "cuberoot.me") ||
                (url.scheme == "http" && url.host == "localhost" && url.port == 3000) || url.absoluteString == "about:blank"
            decisionHandler(trusted ? .allow : .cancel)
            return
        }
        if url.scheme == base.scheme && url.host == base.host && url.port == base.port {
            decisionHandler(.allow)
        } else {
            if action.navigationType == .linkActivated && url.scheme == "https" {
                if url.host == "cuberoot.me" || (url.host == "github.com" && url.path.lowercased().hasPrefix("/2017yanr02/cuberoot.me/")) {
                    NSWorkspace.shared.open(url)
                }
            }
            decisionHandler(.cancel)
        }
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows: Bool) -> Bool {
        if window?.isVisible != true { window?.makeKeyAndOrderFront(nil) }
        return true
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func applicationWillTerminate(_ notification: Notification) { try? control.fileHandleForWriting.close() }
}

do {
    try refreshLauncher()
    let app = NSApplication.shared
    app.setActivationPolicy(.regular)
    let workbench = Workbench()
    app.delegate = workbench
    withExtendedLifetime(workbench) { app.run() }
} catch {
    NSApplication.shared.activate(ignoringOtherApps: true)
    NSAlert(error: error).runModal()
}
