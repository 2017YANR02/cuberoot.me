import AppKit
import WebKit

private func localized(_ zh: String, _ en: String) -> String {
    guard Locale.preferredLanguages.first?.hasPrefix("en") == true else { return zh }
    return en
}

private let home = URL(string: "http://127.0.0.1:4276/")!

private func externalLink(_ url: URL) -> Bool {
    if url.absoluteString == "https://developers.openai.com/codex/app-server/" { return true }
    guard let id = UUID(uuidString: url.lastPathComponent) else { return false }
    return url.absoluteString.lowercased() == "codex://threads/\(id.uuidString.lowercased())"
}

@main
@MainActor
final class OfficeApp: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate {
    private let name = localized("AI 办公室", "AI Office")
    private var window: NSWindow!
    private let page = WKWebView()
    private let spinner = NSProgressIndicator()
    private let status = NSTextField(labelWithString: "")
    private lazy var retry = NSButton(title: localized("重试", "Retry"), target: self, action: #selector(reload))
    private var launcher: Process?
    private var control: FileHandle?
    private var quitting = false

    static func main() {
        let app = NSApplication.shared
        let delegate = OfficeApp()
        app.delegate = delegate
        withExtendedLifetime(delegate) { app.run() }
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        installMenu()
        let display = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1440, height: 960)
        let frame = NSRect(x: 0, y: 0, width: min(1480, display.width * 0.93), height: min(930, display.height * 0.9))
        window = NSWindow(contentRect: frame, styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = name
        window.contentMinSize = NSSize(width: 720, height: 500)
        window.center()
        window.setFrameAutosaveName("Office")
        window.delegate = self
        let content = window.contentView!
        spinner.style = .spinning
        let message = NSStackView(views: [spinner, status, retry])
        message.orientation = .vertical
        message.spacing = 12
        message.translatesAutoresizingMaskIntoConstraints = false
        content.addSubview(message)
        NSLayoutConstraint.activate([message.centerXAnchor.constraint(equalTo: content.centerXAnchor),
                                     message.centerYAnchor.constraint(equalTo: content.centerYAnchor)])
        page.navigationDelegate = self
        page.allowsLinkPreview = false
        page.configuration.preferences.javaScriptCanOpenWindowsAutomatically = false
        page.frame = content.bounds
        page.autoresizingMask = [.width, .height]
        content.addSubview(page)
        window.makeKeyAndOrderFront(nil)
        reload()
    }

    private func installMenu() {
        let bar = NSMenu()
        func menu(_ title: String) -> NSMenu {
            let item = bar.addItem(withTitle: title, action: nil, keyEquivalent: "")
            let submenu = NSMenu(title: title)
            item.submenu = submenu
            return submenu
        }
        let app = menu(name)
        app.addItem(withTitle: localized("隐藏\(name)", "Hide \(name)"), action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        app.addItem(withTitle: localized("退出\(name)", "Quit \(name)"), action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let edit = menu(localized("编辑", "Edit"))
        edit.addItem(withTitle: localized("撤销", "Undo"), action: Selector(("undo:")), keyEquivalent: "z")
        edit.addItem(withTitle: localized("重做", "Redo"), action: Selector(("redo:")), keyEquivalent: "Z")
        edit.addItem(.separator())
        edit.addItem(withTitle: localized("剪切", "Cut"), action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: localized("拷贝", "Copy"), action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: localized("粘贴", "Paste"), action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: localized("全选", "Select All"), action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        let view = menu(localized("窗口", "Window"))
        view.addItem(withTitle: localized("刷新", "Reload"), action: #selector(reload), keyEquivalent: "r").target = self
        view.addItem(withTitle: localized("最小化", "Minimize"), action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        view.addItem(withTitle: localized("关闭", "Close"), action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        NSApp.mainMenu = bar
    }

    @objc private func reload() {
        guard !quitting else { return }
        if control != nil { loadOffice(); return }
        guard launcher == nil else { return }
        page.isHidden = true
        retry.isHidden = true
        spinner.startAnimation(nil)
        status.stringValue = localized("正在连接本机办公室…", "Connecting to the local office…")
        guard let core = Bundle.main.object(forInfoDictionaryKey: "OfficeCore") as? String,
              let node = Bundle.main.object(forInfoDictionaryKey: "OfficeNode") as? String else {
            unavailable()
            return
        }

        // LaunchServices does not read the interactive shell profile.
        let process = Process()
        let input = Pipe(), output = Pipe()
        let localBin = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".local/bin").path
        var env = ProcessInfo.processInfo.environment
        env["PATH"] = [localBin, (node as NSString).deletingLastPathComponent, "/opt/homebrew/bin", "/usr/local/bin",
                       "/usr/bin", "/bin", "/usr/sbin", "/sbin", env["PATH"] ?? ""].filter { !$0.isEmpty }.joined(separator: ":")
        env["CUBEROOT_OFFICE_PARENT"] = "1"
        process.environment = env
        process.executableURL = URL(fileURLWithPath: node)
        process.currentDirectoryURL = URL(fileURLWithPath: core, isDirectory: true)
        process.arguments = [core + "/scripts/dev-workbench/office/launch.mts", "--reuse", "--no-open"]
        process.standardInput = input
        process.standardOutput = output
        process.standardError = FileHandle.nullDevice
        do { try process.run() } catch { unavailable(); return }
        launcher = process
        Task {
            var reused = false
            do {
                for try await line in output.fileHandleForReading.bytes.lines {
                    switch line {
                    case "STARTED":
                        control = input.fileHandleForWriting
                        loadOffice()
                    case "REUSED":
                        reused = true
                        loadOffice()
                    case "BUSY" where quitting: confirmQuit()
                    default: break
                    }
                }
            } catch { /* Closing the input also notifies an orphaned launcher. */ }
            try? input.fileHandleForWriting.close()
            launcher = nil
            control = nil
            if quitting { NSApp.reply(toApplicationShouldTerminate: true) }
            else if !reused { unavailable() }
        }
    }

    private func unavailable() {
        spinner.stopAnimation(nil)
        page.isHidden = true
        retry.isHidden = false
        status.stringValue = localized("无法连接本机办公室。可运行 ai-office --reuse 查看原因。",
                                       "Could not connect. Run ai-office --reuse for details.")
    }

    private func loadOffice() {
        page.load(URLRequest(url: home, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 15))
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if url == home && action.targetFrame?.isMainFrame == true && action.request.httpMethod == "GET" {
            decisionHandler(.allow)
            return
        }
        decisionHandler(.cancel)
        if action.navigationType == .linkActivated && action.sourceFrame.isMainFrame &&
            action.sourceFrame.request.url == home && externalLink(url) {
            NSWorkspace.shared.open(url)
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        guard response.isForMainFrame, response.response.url == home, response.response.mimeType == "text/html",
              (response.response as? HTTPURLResponse)?.statusCode == 200 else {
            decisionHandler(.cancel)
            unavailable()
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        spinner.stopAnimation(nil)
        page.isHidden = false
        window.makeFirstResponder(page)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { unavailable() }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { unavailable() }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { unavailable() }

    func windowShouldClose(_ sender: NSWindow) -> Bool {
        NSApp.terminate(nil)
        return false
    }

    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        guard let control else { return .terminateNow }
        if quitting { return .terminateLater }
        quitting = true
        do { try control.write(contentsOf: Data("quit\n".utf8)) }
        catch { return .terminateNow }
        return .terminateLater
    }

    private func confirmQuit() {
        let alert = NSAlert()
        alert.messageText = localized("办公室还有任务在运行", "Office tasks are still running")
        alert.informativeText = localized("退出会停止本地服务，可能中断已分配的任务。",
                                          "Quitting stops the local service and may interrupt assigned tasks.")
        alert.addButton(withTitle: localized("继续运行", "Keep Running"))
        alert.addButton(withTitle: localized("停止并退出", "Stop and Quit")).hasDestructiveAction = true
        if alert.runModal() == .alertSecondButtonReturn {
            do { try control?.write(contentsOf: Data("confirm\n".utf8)) }
            catch { NSApp.reply(toApplicationShouldTerminate: true) }
        } else {
            quitting = false
            NSApp.reply(toApplicationShouldTerminate: false)
        }
    }
}
