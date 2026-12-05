import WebKit
import AppKit
import SwiftUI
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

private let prefersChinese = (Locale.preferredLanguages.first ?? "en").hasPrefix("zh")
private func localized(_ zh: String, _ en: String) -> String { prefersChinese ? zh : en }

private enum WorkbenchPage: String, CaseIterable, Identifiable {
    case dashboard, overview, ci
    var id: Self { self }
    var name: String {
        switch self {
        case .dashboard: localized("仪表盘", "Dashboard")
        case .overview: localized("设备预览", "Device Preview")
        case .ci: localized("持续集成", "Continuous Integration")
        }
    }
    var icon: String {
        switch self {
        case .dashboard: "rectangle.3.group"
        case .overview: "iphone"
        case .ci: "arrow.triangle.branch"
        }
    }
}

private final class SidebarSelection: ObservableObject {
    @Published var page: WorkbenchPage? = .dashboard
}

private struct WorkbenchSidebar: View {
    @ObservedObject var selection: SidebarSelection
    let open: (WorkbenchPage) -> Void

    var body: some View {
        List(selection: Binding(
            get: { selection.page },
            set: { page in
                guard let page, page != selection.page else { return }
                selection.page = page
                open(page)
            }
        )) {
            ForEach(WorkbenchPage.allCases) { page in
                Label(page.name, systemImage: page.icon).tag(page)
            }
        }
        .listStyle(.sidebar)
        .safeAreaInset(edge: .bottom, spacing: 0) {
            VStack(alignment: .leading, spacing: 0) {
                Text(localized("团队入口", "Team Resources"))
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
                    .accessibilityAddTraits(.isHeader)
                    .padding(.bottom, 5)
                resource("产品使用分析", "Product Analytics", "/admin/product-analytics")
                resource("版本发布", "Releases", "/admin/releases")
                resource("基础设施", "Infrastructure", "/dev/infrastructure")
                resource("仓库守卫", "Repository Checks", "/dev/guards")
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 16)
            .padding(.bottom, 12)
        }
    }

    private func resource(_ zh: String, _ en: String, _ path: String) -> some View {
        let prefix = prefersChinese ? "/zh" : ""
        return Link(destination: URL(string: "https://cuberoot.me" + prefix + path)!) {
            Label {
                Text(localized(zh, en))
            } icon: {
                Image(systemName: "arrow.up.right").foregroundStyle(Color.accentColor)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.vertical, 5)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}

final class Workbench: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    private var window: NSWindow?
    private let control = Pipe()
    private let host = Process()
    private var origin: URL?
    private var workbenchView: WKWebView?
    private var hoursView: WKWebView?
    private var hoursWindow: NSWindow?
    private var hoursURL: URL?
    private var hoursRequest: String?
    private let selection = SidebarSelection()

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
            let configuration = WKWebViewConfiguration()
            let bridge = configuration.userContentController
            bridge.add(self, name: "workbenchPage")
            bridge.add(self, name: "workbenchHoursRequest")
            bridge.addUserScript(WKUserScript(source: """
              document.documentElement.dataset.nativeSidebar = '';
              """, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
            let view = WKWebView(frame: NSRect(x: 0, y: 0, width: 920, height: 780), configuration: configuration)
            workbenchView = view
            view.navigationDelegate = self
            let split = NSSplitViewController()
            let sidebar = NSSplitViewItem(sidebarWithViewController: NSHostingController(rootView:
                WorkbenchSidebar(selection: selection) { [weak self] page in
                    self?.workbenchView?.callAsyncJavaScript("window.cubeRootOpenPage(page)",
                        arguments: ["page": page.rawValue], in: nil, in: .page, completionHandler: nil)
                }
            ))
            sidebar.minimumThickness = 160
            sidebar.maximumThickness = 260
            let content = NSViewController()
            let detail = NSView(frame: view.frame)
            view.autoresizingMask = [.width, .height]
            detail.addSubview(view)
            content.view = detail
            split.addSplitViewItem(sidebar)
            split.addSplitViewItem(NSSplitViewItem(viewController: content))
            let panel = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1120, height: 780),
                                 styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
            panel.title = "CubeRoot Dev"
            panel.minSize = NSSize(width: 540, height: 420)
            panel.contentViewController = split
            panel.setContentSize(NSSize(width: 1120, height: 780))
            panel.center()
            panel.setFrameAutosaveName("CubeRootDevSplitWorkspace")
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

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let url = message.frameInfo.request.url else { return }
        if message.webView === workbenchView, let origin, sameOrigin(url, origin) {
            if message.name == "workbenchPage", let raw = message.body as? String {
                selection.page = WorkbenchPage(rawValue: raw)
            } else if message.name == "workbenchHoursRequest",
                      let body = message.body as? [String: Any], let days = body["days"] as? Int,
                      [7, 30, 90].contains(days), let request = body["request"] as? String,
                      UUID(uuidString: request) != nil {
                loadHours(days: days, request: request, signIn: body["signIn"] as? Bool == true)
            }
        } else if message.webView === hoursView, message.name == "workbenchHours",
                  let hoursURL, sameOrigin(url, hoursURL), url.path == hoursURL.path,
                  let body = message.body as? [String: Any], body["request"] as? String == hoursRequest {
            if body["state"] as? String == "guest", hoursWindow?.isVisible == true {
                openHoursAccount()
                return
            }
            workbenchView?.callAsyncJavaScript("window.cubeRootWorkHours(data)", arguments: ["data": body],
                in: nil, in: .page, completionHandler: nil)
            closeHoursLogin()
        }
    }

    private func loadHours(days: Int, request: String, signIn: Bool) {
        guard let window, let workbenchView, let container = workbenchView.superview else { return }
        let prefix = prefersChinese ? "/zh" : ""
        var target = URLComponents(string: "http://localhost:3000" + prefix + "/admin")!
        target.queryItems = [URLQueryItem(name: "workbenchHours", value: String(days)),
                             URLQueryItem(name: "workbenchRequest", value: request)]
        guard let url = target.url else { return }
        closeHoursLogin()
        hoursURL = url
        hoursRequest = request
        let configuration = WKWebViewConfiguration()
        configuration.userContentController.add(self, name: "workbenchHours")
        let view = WKWebView(frame: container.bounds, configuration: configuration)
        view.setAccessibilityHidden(true)
        view.navigationDelegate = self
        hoursView = view
        if !signIn {
            // WebKit needs an on-window viewport for the site to hydrate and restore its session.
            view.autoresizingMask = [.width, .height]
            container.addSubview(view, positioned: .below, relativeTo: workbenchView)
            view.load(URLRequest(url: url))
            return
        }
        view.setAccessibilityHidden(false)
        view.frame.size = NSSize(width: 680, height: 560)
        let login = NSWindow(contentRect: view.frame, styleMask: [.titled, .closable, .resizable],
                             backing: .buffered, defer: false)
        login.isReleasedWhenClosed = false
        login.title = localized("团队工时", "Team Work Hours")
        login.contentView = view
        login.setContentSize(view.frame.size)
        hoursWindow = login
        login.center()
        window.addChildWindow(login, ordered: .above)
        login.makeKeyAndOrderFront(nil)
        view.load(URLRequest(url: url))
    }

    private func openHoursAccount() {
        guard let hoursURL, let parts = URLComponents(url: hoursURL, resolvingAgainstBaseURL: false) else { return }
        let prefix = prefersChinese ? "/zh" : ""
        var account = URLComponents(string: "http://localhost:3000" + prefix + "/account")!
        account.queryItems = [URLQueryItem(name: "next", value: parts.percentEncodedPath + "?" + (parts.percentEncodedQuery ?? ""))]
        if let url = account.url { hoursView?.load(URLRequest(url: url)) }
    }

    private func closeHoursLogin() {
        if let login = hoursWindow {
            window?.removeChildWindow(login)
            login.close()
        }
        hoursView?.stopLoading()
        hoursView?.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchHours")
        hoursView?.removeFromSuperview()
        hoursView = nil
        hoursWindow = nil
    }

    private func sameOrigin(_ url: URL, _ base: URL) -> Bool {
        url.scheme == base.scheme && url.host == base.host && url.port == base.port
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if webView === hoursView {
            // Login and report reads use the same site session as the account page.
            let allowed = hoursURL.map { sameOrigin(url, $0) } == true
            decisionHandler(allowed ? .allow : .cancel)
            return
        }
        if let origin, sameOrigin(url, origin) {
            decisionHandler(.allow)
        } else {
            if action.navigationType == .linkActivated && url.scheme == "https" {
                NSWorkspace.shared.open(url)
            }
            decisionHandler(.cancel)
        }
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows: Bool) -> Bool {
        if window?.isVisible != true { window?.makeKeyAndOrderFront(nil) }
        return true
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func applicationWillTerminate(_ notification: Notification) {
        workbenchView?.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchPage")
        workbenchView?.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchHoursRequest")
        hoursView?.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchHours")
        try? control.fileHandleForWriting.close()
    }
}

do {
    try refreshLauncher()
    let app = NSApplication.shared
    app.setActivationPolicy(.regular)
    let menu = NSMenu()
    let parent = NSMenuItem()
    menu.addItem(parent)
    let applicationMenu = NSMenu()
    applicationMenu.addItem(withTitle: localized("退出 CubeRoot Dev", "Quit CubeRoot Dev"),
                            action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
    parent.submenu = applicationMenu
    app.mainMenu = menu
    let workbench = Workbench()
    app.delegate = workbench
    withExtendedLifetime(workbench) { app.run() }
} catch {
    NSApplication.shared.activate(ignoringOtherApps: true)
    NSAlert(error: error).runModal()
}
