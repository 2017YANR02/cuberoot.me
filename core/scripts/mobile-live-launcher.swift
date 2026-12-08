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
func localized(_ zh: String, _ en: String) -> String { prefersChinese ? zh : en }

private enum WorkbenchPage: String, CaseIterable, Identifiable {
    case dashboard, communication, overview, ci
    var id: Self { self }
    var name: String {
        switch self {
        case .dashboard: localized("仪表盘", "Dashboard")
        case .communication: localized("协作", "Collaboration")
        case .overview: localized("设备", "Devices")
        case .ci: "CI/CD"
        }
    }
    var icon: String {
        switch self {
        case .dashboard: "rectangle.3.group"
        case .communication: "text.bubble"
        case .overview: "iphone"
        case .ci: "arrow.triangle.branch"
        }
    }
}

private final class SidebarSelection: ObservableObject {
    @Published var page: WorkbenchPage? = .dashboard
}

private final class ThemeSnapshotView: NSImageView {
    override func hitTest(_ point: NSPoint) -> NSView? { nil }
}

private enum WorkbenchAppearance: String {
    case light, dark

    static let preferenceKey = "CubeRootDevAppearance"
    static let toolbarItem = NSToolbarItem.Identifier("CubeRootDevAppearance")

    func apply() {
        NSApp.appearance = NSAppearance(named: self == .dark ? .darkAqua : .aqua)
    }
}

private struct WorkbenchAccountControls: View {
    let name: String
    let role: String
    let signOut: () -> Void

    var body: some View {
        HStack(spacing: 9) {
            Text(role)
                .font(.caption.weight(.semibold))
                .foregroundStyle(.secondary)
                .padding(.horizontal, 7)
                .padding(.vertical, 3)
                .background(.quaternary, in: Capsule())
                .fixedSize()
            Text(name)
                .font(.subheadline.weight(.medium))
                .lineLimit(1)
                .frame(maxWidth: 170)
            Button(localized("退出登录", "Sign out"), action: signOut)
                .buttonStyle(.plain)
                .foregroundStyle(.secondary)
                .fixedSize()
        }
        .frame(height: 24)
        .fixedSize()
    }
}

private struct CachedCommunication {
    let view: WKWebView
    let location: NSKeyValueObservation?
    let account: (name: String, role: String)?
    let guest: Bool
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
                resource("排期", "Schedule", "/zh/admin/team?section=schedule")
                resource("管理后台", "Admin Dashboard", "/zh/admin")
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 16)
            .padding(.bottom, 12)
        }
    }

    private func resource(_ zh: String, _ en: String, _ path: String) -> some View {
        Link(destination: URL(string: "https://cuberoot.me" + path)!) {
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

final class Workbench: NSObject, NSApplicationDelegate, NSToolbarDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private var window: NSWindow?
    private let control = Pipe()
    private let host = Process()
    private var origin: URL?
    private var pendingAppearance: WorkbenchAppearance?
    private var appearanceRequest = 0
    private var appearanceOverlay: NSImageView?
    private var workbenchView: WKWebView?
    private var communicationView: WKWebView?
    private var communicationLocation: NSKeyValueObservation?
    private var communicationStatus: NSStackView?
    private var communicationReady = false
    private var communicationAccount: (name: String, role: String)?
    private var cachedCommunication: CachedCommunication?
    private let accountToolbarItem = NSToolbarItem.Identifier("CubeRootDevAccount")
    private let sourceToolbarItem = NSToolbarItem.Identifier("CubeRootDevCommunicationSource")
    private var staffLogin: NSWindow?
    private var staffGuest = false
    private let disableSiteChrome = WKUserScript(source: "window.name = 'cuberoot-dev-window';",
        injectionTime: .atDocumentStart, forMainFrameOnly: true)
    private let communicationPreviewURL: URL? = {
        let value = ProcessInfo.processInfo.environment["CUBEROOT_DEV_COMMUNICATION_PREVIEW_PORT"]
            ?? UserDefaults.standard.string(forKey: "CubeRootDevCommunicationPreviewPort")
        guard let value, let port = UInt16(value), port > 0 else { return nil }
        return URL(string: "http://127.0.0.1:\(port)/fixture")
    }()
    private static let localCommunicationKey = "CubeRootDevCommunicationUseLocalSite"
    private var useLocalCommunication = UserDefaults.standard.bool(forKey: Workbench.localCommunicationKey)
    private var communicationURL: URL {
        URL(string: (useLocalCommunication ? "http://localhost:3000" : "https://cuberoot.me") +
            (prefersChinese ? "/zh" : "") + "/admin/team?section=communication&devApp=1"
        )!
    }
    private var hoursView: WKWebView?
    private var hoursWindow: NSWindow?
    private var hoursURL: URL?
    private var hoursRequest: String?
    private let selection = SidebarSelection()

    func applicationDidFinishLaunching(_ notification: Notification) {
        if let saved = UserDefaults.standard.string(forKey: WorkbenchAppearance.preferenceKey) {
            WorkbenchAppearance(rawValue: saved)?.apply()
        }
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
                    self?.open(page)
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
            panel.title = communicationPreviewURL == nil ? "CubeRoot Dev" :
                localized("CubeRoot Dev · 本机演示", "CubeRoot Dev · Local Demo")
            let toolbar = NSToolbar(identifier: "CubeRootDevToolbar")
            toolbar.delegate = self
            panel.toolbarStyle = .unifiedCompact
            panel.toolbar = toolbar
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
            if communicationPreviewURL != nil {
                selection.page = .communication
                open(.communication)
            }
        } catch {
            NSAlert(error: error).runModal()
            NSApp.terminate(nil)
        }
    }

    func toolbarAllowedItemIdentifiers(_ toolbar: NSToolbar) -> [NSToolbarItem.Identifier] {
        [.flexibleSpace, sourceToolbarItem, accountToolbarItem, WorkbenchAppearance.toolbarItem]
    }

    func toolbarDefaultItemIdentifiers(_ toolbar: NSToolbar) -> [NSToolbarItem.Identifier] {
        [.flexibleSpace, WorkbenchAppearance.toolbarItem]
    }

    func toolbar(_ toolbar: NSToolbar, itemForItemIdentifier identifier: NSToolbarItem.Identifier,
                 willBeInsertedIntoToolbar flag: Bool) -> NSToolbarItem? {
        if identifier == sourceToolbarItem {
            let label = localized("协作页面来源", "Collaboration page source")
            let source = NSPopUpButton(frame: .zero, pullsDown: false)
            source.addItems(withTitles: [localized("线上", "Online"), localized("本地", "Local")])
            source.selectItem(at: useLocalCommunication ? 1 : 0)
            source.bezelStyle = .texturedRounded
            source.target = self
            source.action = #selector(switchCommunicationSource(_:))
            source.toolTip = label
            source.setAccessibilityLabel(label)
            let item = NSToolbarItem(itemIdentifier: identifier)
            item.label = label
            item.view = source
            return item
        }
        if identifier == accountToolbarItem, let account = communicationAccount {
            let item = NSToolbarItem(itemIdentifier: identifier)
            item.label = localized("当前账号", "Current account")
            item.view = NSHostingView(rootView: WorkbenchAccountControls(name: account.name, role: account.role) { [weak self] in
                guard let self, self.selection.page == .communication,
                      let view = self.communicationView, let url = view.url, self.isCommunicationPage(url) else { return }
                view.evaluateJavaScript("window.workbenchSignOut?.()")
            })
            return item
        }
        guard identifier == WorkbenchAppearance.toolbarItem else { return nil }
        let label = localized("切换亮暗主题", "Toggle Light and Dark Appearance")
        let item = NSToolbarItem(itemIdentifier: identifier)
        item.label = label
        item.toolTip = label
        let button = NSButton(image: NSImage(systemSymbolName: "circle.lefthalf.filled", accessibilityDescription: label)!,
                              target: self, action: #selector(toggleAppearance(_:)))
        button.bezelStyle = .texturedRounded
        button.toolTip = label
        button.setAccessibilityLabel(label)
        item.view = button
        return item
    }

    private func updateCommunicationToolbar() {
        guard let toolbar = window?.toolbar else { return }
        let showSource = selection.page == .communication && communicationPreviewURL == nil
        if let index = toolbar.items.firstIndex(where: { $0.itemIdentifier == sourceToolbarItem }) {
            if !showSource { toolbar.removeItem(at: index) }
        } else if showSource, let index = toolbar.items.firstIndex(where: { $0.itemIdentifier == WorkbenchAppearance.toolbarItem }) {
            toolbar.insertItem(withItemIdentifier: sourceToolbarItem, at: index)
        }
        if let index = toolbar.items.firstIndex(where: { $0.itemIdentifier == accountToolbarItem }) {
            toolbar.removeItem(at: index)
        }
        if selection.page == .communication, communicationAccount != nil,
           let appearanceIndex = toolbar.items.firstIndex(where: { $0.itemIdentifier == WorkbenchAppearance.toolbarItem }) {
            toolbar.insertItem(withItemIdentifier: accountToolbarItem, at: appearanceIndex)
        }
    }

    @objc private func switchCommunicationSource(_ sender: NSPopUpButton) {
        let local = sender.indexOfSelectedItem == 1
        guard selection.page == .communication, communicationPreviewURL == nil, local != useLocalCommunication else { return }
        let returning = cachedCommunication
        cachedCommunication = nil
        if let view = communicationView {
            if communicationReady {
                view.isHidden = true
                cachedCommunication = CachedCommunication(view: view, location: communicationLocation,
                    account: communicationAccount, guest: staffGuest)
            } else {
                view.navigationDelegate = nil
                view.stopLoading()
                view.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchStaffSession")
                view.removeFromSuperview()
            }
        }
        communicationStatus?.removeFromSuperview()
        communicationStatus = nil
        communicationView = returning?.view
        communicationLocation = returning?.location
        communicationReady = returning != nil
        communicationAccount = returning?.account
        staffGuest = returning?.guest ?? false
        useLocalCommunication = local
        UserDefaults.standard.set(local, forKey: Self.localCommunicationKey)
        open(.communication)
    }

    @objc private func toggleAppearance(_ sender: NSButton) {
        let current = NSApp.effectiveAppearance.bestMatch(from: [.aqua, .darkAqua])
        let dark = pendingAppearance.map { $0 == .dark } ?? (current == .darkAqua)
        let next: WorkbenchAppearance = dark ? .light : .dark
        UserDefaults.standard.set(next.rawValue, forKey: WorkbenchAppearance.preferenceKey)
        appearanceRequest += 1
        let request = appearanceRequest
        appearanceOverlay?.removeFromSuperview()
        appearanceOverlay = nil
        pendingAppearance = next
        let visibleView = selection.page == .communication ? communicationView : workbenchView
        guard let view = visibleView, !NSWorkspace.shared.accessibilityDisplayShouldReduceMotion else {
            pendingAppearance = nil
            next.apply()
            return
        }
        view.takeSnapshot(with: nil) { [weak self] image, _ in
            guard let self, self.appearanceRequest == request else { return }
            self.pendingAppearance = nil
            guard let image, !view.isHidden, view.alphaValue > 0, let container = view.superview else {
                next.apply()
                return
            }
            // Restrict the old-theme snapshot to the page. AppKit updates the toolbar in place.
            let overlay = ThemeSnapshotView(frame: view.frame)
            overlay.image = image
            overlay.imageScaling = .scaleAxesIndependently
            overlay.autoresizingMask = [.width, .height]
            overlay.wantsLayer = true
            container.addSubview(overlay, positioned: .above, relativeTo: view)
            let bounds = overlay.bounds
            self.appearanceOverlay = overlay
            let center = overlay.convert(NSPoint(x: sender.bounds.midX, y: sender.bounds.midY), from: sender)
            let radius = hypot(max(center.x, bounds.width - center.x),
                               max(center.y, bounds.height - center.y)) + 1
            func maskPath(_ radius: CGFloat) -> CGPath {
                let path = CGMutablePath()
                path.addRect(bounds)
                path.addEllipse(in: CGRect(x: center.x - radius, y: center.y - radius,
                                           width: 2 * radius, height: 2 * radius))
                return path
            }
            let mask = CAShapeLayer()
            mask.frame = bounds
            mask.fillRule = .evenOdd
            mask.path = maskPath(radius)
            overlay.layer?.mask = mask
            let reveal = CAKeyframeAnimation(keyPath: "path")
            reveal.values = WebsiteThemeMotion.radii.map { maskPath(max(0.01, $0 * radius)) }
            reveal.keyTimes = WebsiteThemeMotion.keyTimes
            reveal.timingFunctions = WebsiteThemeMotion.timingFunctions
            reveal.duration = WebsiteThemeMotion.duration * 1.25
            CATransaction.begin()
            CATransaction.setCompletionBlock { [weak self] in
                overlay.removeFromSuperview()
                if self?.appearanceOverlay === overlay { self?.appearanceOverlay = nil }
            }
            next.apply()
            mask.add(reveal, forKey: "appearanceReveal")
            CATransaction.commit()
        }
    }

    private func open(_ page: WorkbenchPage) {
        guard let workbenchView, let container = workbenchView.superview else { return }
        appearanceOverlay?.removeFromSuperview()
        appearanceOverlay = nil
        updateCommunicationToolbar()
        guard page == .communication else {
            communicationView?.isHidden = true
            communicationStatus?.isHidden = true
            workbenchView.isHidden = false
            workbenchView.callAsyncJavaScript("window.cubeRootOpenPage(page)",
                arguments: ["page": page.rawValue], in: nil, in: .page, completionHandler: nil)
            return
        }
        workbenchView.isHidden = true
        if let communicationView {
            communicationView.isHidden = false
            communicationStatus?.isHidden = false
            guard communicationReady else { return }
            revealCommunication(communicationView)
            communicationView.evaluateJavaScript("window.dispatchEvent(new Event('workbench-communication-open'))")
            if staffGuest { showStaffLogin() }
            return
        }
        // The authenticated website surface receives no local developer-tool bridge.
        let configuration = WKWebViewConfiguration()
        configuration.userContentController.add(self, name: "workbenchStaffSession")
        configuration.userContentController.addUserScript(disableSiteChrome)
        configuration.userContentController.addUserScript(WKUserScript(source: "window.workbenchAccountToolbar = true;",
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        if communicationPreviewURL != nil { configuration.websiteDataStore = .nonPersistent() }
        let view = WKWebView(frame: container.bounds, configuration: configuration)
        view.autoresizingMask = [.width, .height]
        view.navigationDelegate = self
        view.uiDelegate = self
        view.alphaValue = 0
        container.addSubview(view)
        communicationView = view
        let loading = NSTextField(labelWithString: localized("正在加载交流协作…", "Loading team collaboration…"))
        loading.textColor = .secondaryLabelColor
        showCommunicationStatus(in: container, views: [loading])
        // Older website builds may push the account route without navigating the WebView.
        communicationLocation = view.observe(\.url, options: [.new]) { [weak self] view, _ in
            DispatchQueue.main.async {
                guard let self, view === self.communicationView, let url = view.url,
                      self.isCommunicationLoginLink(url) else { return }
                view.load(URLRequest(url: self.communicationURL))
                self.requestStaffLogin()
            }
        }
        view.load(URLRequest(url: communicationPreviewURL ?? communicationURL, timeoutInterval: 20))
    }

    private func showCommunicationStatus(in container: NSView, views: [NSView]) {
        communicationStatus?.removeFromSuperview()
        let status = NSStackView(views: views)
        status.orientation = .vertical
        status.alignment = .centerX
        status.spacing = 10
        status.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(status)
        NSLayoutConstraint.activate([
            status.centerXAnchor.constraint(equalTo: container.centerXAnchor),
            status.centerYAnchor.constraint(equalTo: container.centerYAnchor),
        ])
        communicationStatus = status
    }

    private func revealCommunication(_ view: WKWebView) {
        communicationStatus?.removeFromSuperview()
        communicationStatus = nil
        if NSWorkspace.shared.accessibilityDisplayShouldReduceMotion {
            view.alphaValue = 1
            return
        }
        view.alphaValue = 0
        NSAnimationContext.runAnimationGroup { context in
            context.duration = 0.18
            context.timingFunction = CAMediaTimingFunction(name: .easeOut)
            view.animator().alphaValue = 1
        }
    }

    private func communicationFinished(_ view: WKWebView) {
        guard view === communicationView, !communicationReady else { return }
        communicationReady = true
        if selection.page == .communication { revealCommunication(view) }
    }

    private func communicationFailed(_ view: WKWebView, error: Error) {
        guard view === communicationView, !communicationReady,
              (error as NSError).code != NSURLErrorCancelled else { return }
        communicationLocation = nil
        view.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchStaffSession")
        view.removeFromSuperview()
        communicationView = nil
        communicationStatus?.removeFromSuperview()
        communicationStatus = nil
        guard selection.page == .communication, let container = workbenchView?.superview else { return }
        let label = NSTextField(labelWithString: useLocalCommunication
            ? localized("无法连接本机网站。", "Could not connect to the local site.")
            : localized("暂时无法加载交流协作。", "Could not load team collaboration."))
        label.textColor = .secondaryLabelColor
        let retry = NSButton(title: localized("重试", "Retry"), target: self, action: #selector(retryCommunication))
        showCommunicationStatus(in: container, views: [label, retry])
    }

    @objc private func retryCommunication() { open(.communication) }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard let url = webView.url, isCommunicationPage(url) else { return }
        communicationFinished(webView)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        communicationFailed(webView, error: error)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        communicationFailed(webView, error: error)
    }

    private func isCommunicationPage(_ url: URL) -> Bool {
        let expected = communicationPreviewURL ?? communicationURL
        guard sameOrigin(url, expected), ["/admin/team", "/zh/admin/team"].contains(url.path),
              let parameters = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems else { return false }
        return parameters.contains(URLQueryItem(name: "section", value: "communication")) &&
            parameters.contains(URLQueryItem(name: "devApp", value: "1"))
    }

    private func isCommunicationLoginLink(_ url: URL) -> Bool {
        guard communicationPreviewURL == nil, sameOrigin(url, communicationURL),
              ["/account", "/zh/account"].contains(url.path),
              let next = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?
                  .first(where: { $0.name == "next" })?.value,
              let returnURL = URL(string: next, relativeTo: communicationURL)?.absoluteURL else { return false }
        return isCommunicationPage(returnURL)
    }

    private func requestStaffLogin() {
        staffGuest = true
        showStaffLogin()
    }

    private func showStaffLogin() {
        guard staffLogin == nil, selection.page == .communication, let window else { return }
        let endpoint = communicationPreviewURL ?? URL(string: "https://api.cuberoot.me")!
        let view = WorkbenchStaffLogin(auth: WorkbenchStaffAuth(origin: endpoint), isPreview: communicationPreviewURL != nil, onTicket: { [weak self] ticket in
            guard let self, let view = self.communicationView, let url = view.url, self.isCommunicationPage(url) else { return false }
            do {
                let result = try await view.callAsyncJavaScript(
                    "return await window.workbenchExchangeLogin?.(ticket) ?? false;",
                    arguments: ["ticket": ticket], in: nil, contentWorld: .page
                )
                guard result as? Bool == true else { return false }
                self.closeStaffLogin()
                return true
            } catch { return false }
        }, onCancel: { [weak self] in self?.closeStaffLogin() })
        let sheet = NSWindow(contentViewController: NSHostingController(rootView: view))
        sheet.title = localized("登录 CubeRoot", "Sign in to CubeRoot")
        staffLogin = sheet
        window.beginSheet(sheet)
    }

    private func closeStaffLogin() {
        guard let staffLogin else { return }
        window?.endSheet(staffLogin)
        self.staffLogin = nil
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let url = message.frameInfo.request.url else { return }
        if let communicationView, message.webView === communicationView, message.name == "workbenchStaffSession",
           isCommunicationPage(url) {
            if let state = message.body as? String {
                if state == "ready" || state == "guest" { communicationFinished(communicationView) }
                if state == "ready" { staffGuest = false }
                if state == "guest" {
                    communicationAccount = nil
                    updateCommunicationToolbar()
                }
                if state == "guest" || state == "login" { requestStaffLogin() }
            } else if let account = message.body as? [String: String], account["type"] == "account",
                      let name = account["name"], !name.isEmpty, let role = account["role"], !role.isEmpty {
                communicationAccount = (name, role)
                updateCommunicationToolbar()
            }
        } else if message.webView === workbenchView, let origin, sameOrigin(url, origin) {
            if message.name == "workbenchPage", let raw = message.body as? String {
                if selection.page != .communication, let page = WorkbenchPage(rawValue: raw) {
                    selection.page = page
                }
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
        configuration.userContentController.addUserScript(disableSiteChrome)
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

    private func communicationExternalLink(_ action: WKNavigationAction) -> URL? {
        guard action.navigationType == .linkActivated, action.sourceFrame.isMainFrame,
              let url = action.request.url, url.scheme == "https", url.host?.isEmpty == false,
              url.user == nil, url.password == nil else { return nil }
        return url
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if webView === cachedCommunication?.view { decisionHandler(.cancel); return }
        if webView === communicationView {
            if isCommunicationLoginLink(url) {
                decisionHandler(.cancel)
                requestStaffLogin()
                return
            }
            let externalLink = communicationExternalLink(action)
            if action.targetFrame == nil {
                // Let the UI delegate hand new-tab links to the default browser.
                decisionHandler(externalLink == nil ? .cancel : .allow)
                return
            }
            let allowed: Bool
            let prefix = prefersChinese ? "/zh" : ""
            if let preview = communicationPreviewURL {
                allowed = sameOrigin(url, preview) && [preview.path, "/zh/admin/team", "/admin/team"].contains(url.path)
            } else {
                allowed = sameOrigin(url, communicationURL) && url.path == prefix + "/admin/team"
            }
            if allowed {
                decisionHandler(.allow)
            } else {
                if let externalLink { NSWorkspace.shared.open(externalLink) }
                decisionHandler(.cancel)
            }
            return
        }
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

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if webView === communicationView, let url = communicationExternalLink(action) {
            if isCommunicationLoginLink(url) { requestStaffLogin() }
            else { NSWorkspace.shared.open(url) }
        }
        return nil
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows: Bool) -> Bool {
        if window?.isVisible != true { window?.makeKeyAndOrderFront(nil) }
        return true
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func applicationWillTerminate(_ notification: Notification) {
        communicationView?.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchStaffSession")
        cachedCommunication?.view.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchStaffSession")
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

    let editMenu = NSMenu(title: localized("编辑", "Edit"))
    editMenu.addItem(withTitle: localized("粘贴", "Paste"),
                     action: #selector(NSText.paste(_:)), keyEquivalent: "v")
    menu.addItem(withTitle: editMenu.title, action: nil, keyEquivalent: "").submenu = editMenu
    app.mainMenu = menu
    let workbench = Workbench()
    app.delegate = workbench
    withExtendedLifetime(workbench) { app.run() }
} catch {
    NSApplication.shared.activate(ignoringOtherApps: true)
    NSAlert(error: error).runModal()
}
