import Darwin
import SwiftUI
import WebKit

// The workbench keeps this session alive when it replaces the sidebar's detail view.
@MainActor
class WorkbenchTerminal: NSObject, ObservableObject, WKScriptMessageHandler, WKNavigationDelegate {
    @Published private(set) var terminal: WKWebView?
    @Published private(set) var running = false
    @Published var error = ""
    private var child: pid_t = 0
    private var master: FileHandle?
    private var command = [String]()
    private let writes = DispatchQueue(label: "me.cuberoot.terminal.input")
    private var page: URL? {
        Bundle.main.url(forResource: "workbench-terminal", withExtension: "html", subdirectory: "Terminal")
    }

    func openMetadata(_ link: String) {}

    func run(_ command: [String]) {
        guard !running else { return }
        error = ""
        guard let page else {
            error = localized("请重新安装 CubeRoot Dev。", "Please reinstall CubeRoot Dev.")
            return
        }
        terminal?.configuration.userContentController.removeScriptMessageHandler(forName: "terminal")
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self, name: "terminal")
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = self
        self.command = command
        terminal = view
        running = true
        view.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url == page && action.targetFrame?.isMainFrame == true ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        guard webView === terminal else { return }
        stop()
        self.error = error.localizedDescription
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        guard webView === terminal else { return }
        stop()
        error = localized("终端意外退出。请核对任务状态再重试。", "Terminal closed unexpectedly. Check task status before retrying.")
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.webView === terminal, message.frameInfo.isMainFrame,
              let data = message.body as? [String: Any] else { return }
        if data["failed"] as? Bool == true, master == nil {
            stop()
            error = localized("终端加载失败，请重新安装 CubeRoot Dev。", "Terminal failed to load. Reinstall CubeRoot Dev.")
        } else if let link = data["edit"] as? String {
            openMetadata(link)
        } else if let input = data["input"] as? String, let master {
            writes.async { try? master.write(contentsOf: Data(input.utf8)) }
        } else if let cols = data["cols"] as? UInt16, let rows = data["rows"] as? UInt16 {
            var size = winsize(ws_row: rows, ws_col: cols, ws_xpixel: 0, ws_ypixel: 0)
            if let master {
                _ = ioctl(master.fileDescriptor, TIOCSWINSZ, &size)
            } else if running && data["ready"] as? Bool == true {
                launch(size: &size)
            }
        }
    }

    private func launch(size: inout winsize) {
        var environment = launcherEnvironment()
        let home = FileManager.default.homeDirectoryForCurrentUser.path
        environment["PATH"] = "\(home)/.local/bin:/opt/homebrew/bin:/usr/local/bin:" + (environment["PATH"] ?? "/usr/bin:/bin")
        environment["PATH"] = (environment["PATH"] ?? "") + ":\(home)/.cargo/bin"
        environment["TERM"] = "xterm-256color"
        environment["LANG"] = "en_US.UTF-8"
        // Prepare all storage before fork. The child must go straight to exec without
        // using Foundation or locks from the multithreaded GUI process.
        var args = command.map { strdup($0) } + [nil]
        var vars = environment.map { strdup("\($0.key)=\($0.value)") } + [nil]
        defer { args.forEach { free($0) }; vars.forEach { free($0) } }
        var fd: Int32 = -1
        child = args.withUnsafeMutableBufferPointer { argv in
            vars.withUnsafeMutableBufferPointer { envp in
                let executable = argv[0]!
                let arguments = argv.baseAddress!
                let variables = envp.baseAddress!
                let pid = forkpty(&fd, nil, nil, &size)
                if pid == 0 {
                    execve(executable, arguments, variables)
                    _exit(127)
                }
                return pid
            }
        }
        guard child > 0 else {
            error = String(cString: strerror(errno))
            running = false
            return
        }
        let handle = FileHandle(fileDescriptor: fd, closeOnDealloc: true)
        master = handle
        DispatchQueue.global(qos: .userInitiated).async { [weak self, child] in
            var buffer = [UInt8](repeating: 0, count: 16384)
            while true {
                let count = read(handle.fileDescriptor, &buffer, buffer.count)
                if count == -1 && errno == EINTR { continue }
                guard count > 0 else { break }
                // xterm's streaming decoder handles UTF-8 split across PTY reads.
                let bytes = Data(buffer.prefix(count)).base64EncodedString()
                DispatchQueue.main.async { [weak self] in
                    self?.terminal?.callAsyncJavaScript("output(data)", arguments: ["data": bytes],
                                                       in: nil, in: .page, completionHandler: nil)
                }
            }
            var status: Int32 = 0
            while waitpid(child, &status, 0) == -1 && errno == EINTR {}
            let failed = status != 0
            DispatchQueue.main.async { [weak self] in
                guard let self else { return }
                if failed && self.child > 0 && self.error.isEmpty {
                    self.error = localized("命令未正常完成", "Command did not finish successfully")
                }
                self.child = 0
                self.master = nil
                self.running = false
            }
        }
    }

    func stop() {
        if child > 0 { killpg(child, SIGTERM) }
        child = 0
        if master == nil { running = false }
    }
}

struct WorkbenchTerminalView: NSViewRepresentable {
    let view: WKWebView
    func makeNSView(context: Context) -> WKWebView {
        DispatchQueue.main.async {
            view.window?.makeFirstResponder(view)
            view.evaluateJavaScript("window.focusTerminal?.()")
        }
        return view
    }
    func updateNSView(_ nsView: WKWebView, context: Context) {}
}
