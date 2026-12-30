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
private func refreshLauncher() throws -> URL? {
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
    return lines.last == "updated" ? executable : nil
}

private let prefersChinese = (Locale.preferredLanguages.first ?? "en").hasPrefix("zh")
func localized(_ zh: String, _ en: String) -> String { prefersChinese ? zh : en }

private enum WorkbenchPage: String, CaseIterable, Identifiable {
    case dashboard, workspace, localServer, communication, office, overview, desktopDevices, videoTools, shortcuts, updateCleanup, scrambleStats, authTests, ci, links
    var id: Self { self }
    var name: String {
        switch self {
        case .dashboard: localized("仪表盘", "Dashboard")
        case .workspace: localized("控制台", "Console")
        case .localServer: localized("本地服务器", "Local Server")
        case .communication: localized("协作", "Collaboration")
        case .office: localized("AI 办公室", "AI Office")
        case .scrambleStats: localized("打乱统计", "Scramble Statistics")
        case .updateCleanup: localized("更新清理", "Update Cleanup")
        case .shortcuts: localized("快捷指令", "Shortcuts")
        case .videoTools: localized("视频工具", "Video Tools")
        case .desktopDevices: localized("屏幕共享", "Screen Sharing")
        case .overview: localized("设备", "Devices")
        case .authTests: localized("登录测试", "Sign-in Tests")
        case .ci: "CI/CD"
        case .links: localized("网址", "Links")
        }
    }
    var icon: String {
        switch self {
        case .dashboard: "rectangle.3.group"
        case .workspace: "square.grid.2x2"
        case .localServer: "server.rack"
        case .communication: "text.bubble"
        case .office: "building.2"
        case .scrambleStats: "chart.bar.xaxis"
        case .updateCleanup: "trash.circle"
        case .shortcuts: "square.2.layers.3d"
        case .videoTools: "film"
        case .desktopDevices: "display.2"
        case .overview: "iphone"
        case .authTests: "checkmark.shield"
        case .ci: "arrow.triangle.branch"
        case .links: "link"
        }
    }
    /// Maintainer-only utilities, grouped under the collapsed "Tools" sidebar item.
    var isTool: Bool {
        switch self {
        case .desktopDevices, .videoTools, .shortcuts, .updateCleanup, .scrambleStats, .links: true
        default: false
        }
    }
}

@MainActor
private final class ShortcutRunner: ObservableObject {
    @Published private(set) var running = Set<String>()
    @Published private(set) var completed = Set<String>()

    func run(_ name: String) {
        guard running.insert(name).inserted else { return }
        completed.remove(name)
        Task {
            defer { running.remove(name) }
            do {
                try await Task.detached {
                    let process = Process()
                    process.executableURL = URL(fileURLWithPath: "/usr/bin/shortcuts")
                    process.arguments = ["run", name]
                    process.standardInput = FileHandle.nullDevice
                    process.standardOutput = FileHandle.nullDevice
                    let errors = Pipe()
                    process.standardError = errors
                    try process.run()
                    let data = errors.fileHandleForReading.readDataToEndOfFile()
                    process.waitUntilExit()
                    if process.terminationStatus != 0 {
                        throw CommandError(message: String(decoding: data, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines))
                    }
                }.value
                completed.insert(name)
            } catch {
                let alert = NSAlert()
                alert.messageText = localized("未能运行「\(name)」", "Couldn’t run “\(name)”")
                alert.informativeText = error.localizedDescription
                alert.runModal()
            }
        }
    }
}

private struct ShortcutsPanel: View {
    @ObservedObject var runner: ShortcutRunner

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 28) {
                Text(WorkbenchPage.shortcuts.name).font(.largeTitle.bold())
                shortcut("退出 Siri AI", "Quit Siri AI", icon: "power",
                         detail: localized("结束当前的 Siri AI 进程。", "Quit the current Siri AI process."))
                shortcut("清除浮层", "Clear Overlays", icon: "eraser",
                         detail: localized("清除剪映和 Shadowrocket 残留的浮层。", "Dismiss lingering overlays from Jianying and Shadowrocket."))
                shortcut("恢复 Mac 睡眠", "Restore Mac Sleep", icon: "moon",
                         detail: localized("允许 Mac 再次进入睡眠，需要管理员授权。", "Allow this Mac to sleep again. Requires administrator approval."))
            }
            .frame(maxWidth: 640, alignment: .leading)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(24)
        }
        .modifier(WorkbenchScrollIndicator())
    }

    private func shortcut(_ name: String, _ english: String, icon: String, detail: String) -> some View {
        let title = localized(name, english)
        let running = runner.running.contains(name)
        return HStack(spacing: 14) {
            Image(systemName: icon).font(.title).foregroundStyle(Color.accentColor)
                .frame(width: 30).accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 4) {
                Text(title).font(.headline)
                Text(detail).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
            }
            Spacer()
            if running {
                ProgressView().controlSize(.small)
            } else if runner.completed.contains(name) {
                Label(localized("已完成", "Completed"), systemImage: "checkmark").foregroundStyle(.secondary)
            }
            Button(localized("运行", "Run")) { runner.run(name) }
                .buttonStyle(.borderedProminent).buttonBorderShape(.capsule)
                .disabled(running)
                .accessibilityLabel(localized("运行", "Run ") + title)
        }
    }
}

private final class SidebarSelection: ObservableObject {
    @Published var page: WorkbenchPage? = .dashboard
    @Published var emphasized = true
}

private final class ThemeSnapshotView: NSImageView {
    override func hitTest(_ point: NSPoint) -> NSView? { nil }
}

private final class SelectionPillBackdropView: NSView {
    private let cornerRadius: CGFloat

    init(frame: NSRect, cornerRadius: CGFloat) {
        self.cornerRadius = cornerRadius
        super.init(frame: frame)
    }

    required init?(coder: NSCoder) { nil }

    override func draw(_ dirtyRect: NSRect) {
        NSColor.unemphasizedSelectedContentBackgroundColor.setFill()
        NSBezierPath(roundedRect: bounds, xRadius: cornerRadius, yRadius: cornerRadius).fill()
    }
}

private struct WorkbenchCommunicationLoading: View {
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private static let lightMark = Bundle.main.url(forResource: "CubeRoot-mark", withExtension: "svg").flatMap(NSImage.init(contentsOf:))
    private static let darkMark = Bundle.main.url(forResource: "CubeRoot-mark-dark", withExtension: "svg").flatMap(NSImage.init(contentsOf:))

    var body: some View {
        ZStack {
            Color(nsColor: .windowBackgroundColor)
            if let image = colorScheme == .dark ? Self.darkMark : Self.lightMark {
                let mark = Image(nsImage: image).resizable().scaledToFit().frame(width: 144, height: 83)
                mark.overlay {
                    if !reduceMotion {
                        TimelineView(.animation(minimumInterval: 1.0 / 30)) { frame in
                            let phase = frame.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 1.8) / 1.8
                            let x = -0.4 + 1.8 * phase
                            LinearGradient(colors: [.clear, .white.opacity(0.56), .clear],
                                startPoint: UnitPoint(x: x - 0.35, y: 0), endPoint: UnitPoint(x: x + 0.35, y: 1))
                                .frame(width: 65, height: 65)
                                .position(x: 102, y: 48)
                                .mask(mark)
                        }
                    }
                }
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(localized("正在加载…", "Loading…"))
    }
}

private enum WorkbenchAppearance: String {
    case light, dark

    static let preferenceKey = "CubeRootDevAppearance"
    static let toolbarItem = NSToolbarItem.Identifier("CubeRootDevAppearance")

    func apply() {
        NSApp.appearance = NSAppearance(named: self == .dark ? .darkAqua : .aqua)
    }
}

private final class RoleBadgeBackgroundView: NSView {
    override var wantsUpdateLayer: Bool { true }
    override init(frame: NSRect) {
        super.init(frame: frame)
        wantsLayer = true
        layer?.cornerRadius = 9
    }
    required init?(coder: NSCoder) { nil }
    override func updateLayer() {
        effectiveAppearance.performAsCurrentDrawingAppearance {
            layer?.backgroundColor = NSColor.quaternaryLabelColor.cgColor
        }
    }
}

private final class WorkbenchAccountView: NSStackView {
    private let openAccountHandler: (() -> Void)?
    private let signOutHandler: () -> Void

    init(name: String, role: String, openAccount: (() -> Void)?, signOut: @escaping () -> Void) {
        self.openAccountHandler = openAccount
        self.signOutHandler = signOut
        super.init(frame: .zero)
        orientation = .horizontal
        alignment = .centerY
        spacing = 8
        translatesAutoresizingMaskIntoConstraints = false

        let badge = RoleBadgeBackgroundView(frame: .zero)
        badge.translatesAutoresizingMaskIntoConstraints = false
        let roleLabel = NSTextField(labelWithString: role)
        roleLabel.font = .systemFont(ofSize: 11, weight: .semibold)
        roleLabel.textColor = .secondaryLabelColor
        roleLabel.translatesAutoresizingMaskIntoConstraints = false
        badge.addSubview(roleLabel)
        NSLayoutConstraint.activate([
            roleLabel.leadingAnchor.constraint(equalTo: badge.leadingAnchor, constant: 7),
            roleLabel.trailingAnchor.constraint(equalTo: badge.trailingAnchor, constant: -7),
            roleLabel.topAnchor.constraint(equalTo: badge.topAnchor, constant: 2),
            roleLabel.bottomAnchor.constraint(equalTo: badge.bottomAnchor, constant: -2),
        ])

        let nameView: NSView
        if openAccount != nil {
            let button = NSButton(title: "", target: self, action: #selector(handleOpenAccount))
            button.isBordered = false
            button.attributedTitle = NSAttributedString(string: name, attributes: [
                .font: NSFont.systemFont(ofSize: 13, weight: .medium),
                .foregroundColor: NSColor.labelColor,
            ])
            button.lineBreakMode = .byTruncatingTail
            button.toolTip = localized("我的账号", "My account")
            button.setAccessibilityLabel(name)
            button.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
            nameView = button
        } else {
            let label = NSTextField(labelWithString: name)
            label.font = .systemFont(ofSize: 13, weight: .medium)
            label.textColor = .labelColor
            label.lineBreakMode = .byTruncatingTail
            label.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
            nameView = label
        }

        let signOutTitle = localized("退出登录", "Sign out")
        let signOutButton = NSButton(title: "", target: self, action: #selector(handleSignOut))
        signOutButton.isBordered = false
        signOutButton.attributedTitle = NSAttributedString(string: signOutTitle, attributes: [
            .font: NSFont.systemFont(ofSize: 12.5, weight: .regular),
            .foregroundColor: NSColor.secondaryLabelColor,
        ])
        signOutButton.toolTip = signOutTitle
        signOutButton.setAccessibilityLabel(signOutTitle)

        for child in [badge, nameView, signOutButton] {
            addArrangedSubview(child)
        }
        NSLayoutConstraint.activate([
            nameView.widthAnchor.constraint(lessThanOrEqualToConstant: 170),
            heightAnchor.constraint(equalToConstant: 24),
        ])
    }

    required init?(coder: NSCoder) { nil }

    @objc private func handleOpenAccount() { openAccountHandler?() }
    @objc private func handleSignOut() {
        guard let window else { return }
        let alert = NSAlert()
        alert.messageText = localized("确定退出登录？", "Sign out of this account?")
        alert.addButton(withTitle: localized("取消", "Cancel")).keyEquivalent = "\u{1b}"
        alert.addButton(withTitle: localized("退出登录", "Sign out"))
        alert.beginSheetModal(for: window) { [weak self] response in
            guard response == .alertSecondButtonReturn, self?.window === window else { return }
            self?.signOutHandler()
        }
    }
}

private struct CachedCommunication {
    let view: WKWebView
    let location: NSKeyValueObservation?
    let account: (name: String, role: String)?
    let guest: Bool
}

private struct WindowDragButton: View {
    @ObservedObject private var assist = WindowDragAssist.shared

    private var label: String {
        switch assist.state {
        case .off: return localized("恢复窗口拖动", "Restore Dragging")
        case .awaitingAccess: return localized("等待授权", "Awaiting Access")
        case .on: return localized("关闭拖动辅助", "Stop Drag Assist")
        }
    }

    var body: some View {
        Button(action: assist.toggle) {
            Label {
                Text(label)
                    .lineLimit(1).minimumScaleFactor(0.85)
            } icon: {
                Image(systemName: assist.state == .on ? "checkmark.circle" : assist.state == .awaitingAccess ? "hourglass" : "macwindow")
                    .foregroundStyle(Color.accentColor)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.vertical, 5)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .help(assist.state == .awaitingAccess
              ? localized("请在「设备控制和数据访问」中允许 CubeRoot Dev。点此取消等待。", "Allow CubeRoot Dev in Accessibility. Click to cancel.")
              : localized("标题栏拖不动时辅助移动窗口。退出 CubeRoot Dev 后自动停止。", "Helps move windows when title bar dragging stalls. Stops when you quit CubeRoot Dev."))
    }
}

private struct WorkbenchSidebar: View {
    @ObservedObject var selection: SidebarSelection
    let open: (WorkbenchPage) -> Void
    // Personal utilities for the lead maintainer live under a collapsed "Tools" group so teammates see a short list.
    @AppStorage("CubeRootDevSidebarToolsExpanded") private var toolsExpanded = false

    private var pages: [WorkbenchPage] {
        WorkbenchPage.allCases.filter {
            ($0 != .scrambleStats || ScrambleStatsPanel.available) && ($0 != .office || WorkspaceOffice.available)
        }
    }

    var body: some View {
        List(selection: Binding(
            get: { selection.page },
            set: { page in
                guard let page, page != selection.page else { return }
                selection.page = page
                open(page)
            }
        )) {
            ForEach(pages.filter { !$0.isTool }) { page in row(page) }
            DisclosureGroup(isExpanded: $toolsExpanded) {
                ForEach(pages.filter(\.isTool)) { page in row(page) }
            } label: {
                Label {
                    Text(localized("工具", "Tools"))
                        .foregroundStyle(Color(nsColor: .labelColor))
                } icon: {
                    Image(systemName: "wrench.and.screwdriver")
                        .foregroundStyle(Color.accentColor)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .contentShape(Rectangle())
                .onTapGesture { withAnimation { toolsExpanded.toggle() } }
                .accessibilityAddTraits(.isButton)
            }
        }
        .listStyle(.sidebar)
        .onAppear(perform: revealSelectedTool)
        .onChange(of: selection.page) { _ in revealSelectedTool() }
        .modifier(WorkbenchScrollIndicator())
        .safeAreaInset(edge: .bottom, spacing: 0) {
            VStack(alignment: .leading, spacing: 0) {
                WindowDragButton().padding(.bottom, 12)
                Text(localized("团队入口", "Team Resources"))
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(Color(nsColor: .secondaryLabelColor))
                    .accessibilityAddTraits(.isHeader)
                    .padding(.bottom, 5)
                TeamAccessButton(project: "cuberoot")
                resource("管理后台", "Admin Dashboard", "/zh/admin")
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 16)
            .padding(.bottom, 12)
        }
    }

    private func row(_ page: WorkbenchPage) -> some View {
        let emphasized = selection.page == page && selection.emphasized
        return Label {
            Text(page.name)
                .foregroundStyle(emphasized ? Color.white : Color(nsColor: .labelColor))
        } icon: {
            Image(systemName: page.icon)
                .foregroundStyle(emphasized ? Color.white : Color.accentColor)
        }
        .tag(page)
    }

    // Launch flags and live-update restores can land on a tool page; keep its row visible.
    private func revealSelectedTool() {
        if selection.page?.isTool == true, !toolsExpanded { toolsExpanded = true }
    }

    private func resource(_ zh: String, _ en: String, _ path: String) -> some View {
        Link(destination: URL(string: "https://cuberoot.me" + path)!) {
            Label {
                Text(localized(zh, en))
                    .foregroundStyle(Color(nsColor: .labelColor))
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

final class Workbench: NSObject, NSApplicationDelegate, NSWindowDelegate, NSToolbarDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private var window: NSWindow?
    private let control = Pipe()
    private let host = Process()
    private var origin: URL?
    private var pendingAppearance: WorkbenchAppearance?
    private var appearanceRequest = 0
    private var appearanceOverlay: NSImageView?
    private var nativePanel: NSView?
    private let office = WorkspaceOffice(project: "cuberoot.me", configure: DevLiveUpdate.trackEdits)
    private let localPages = NativeWorkbench()
    private lazy var localPageView = localPages.host()
    private func showLocalPage(_ page: WorkbenchPage) {
        guard let web = workbenchView, let container = web.superview else { return }
        localPages.page = page.rawValue
        guard localPages.isReady else { web.isHidden = false; return }
        if localPageView.superview == nil {
            localPageView.frame = container.bounds
            localPageView.autoresizingMask = [.width, .height]
            container.addSubview(localPageView, positioned: .above, relativeTo: web)
        }
        localPageView.isHidden = false
        web.isHidden = true
    }
    private let shortcuts = ShortcutRunner()
    private let videoArchive = VideoArchive()
    private let videoSort = VideoSort()
    private let videoUpload = VideoUpload(environment: launcherEnvironment())
    private let authTests = AuthTestSession(environment: launcherEnvironment())
    private let statsTerminal = WorkbenchTerminal(environment: launcherEnvironment())
    private let serverTerminal = LocalServerSession(environment: launcherEnvironment())
    private var workbenchView: WKWebView?
    private static let employeeWorkspacePath = (prefersChinese ? "/zh" : "") + "/admin/team?section=hub"
    private static let workspaceProductionKey = "CubeRootEmployeeWorkspaceUsesProduction"
    private var employeeWorkspaceConfigured = false
    private weak var workspaceBackButton: NSButton?
    private weak var workspaceHomeButton: NSButton?
    private weak var workspaceReloadButton: NSButton?
    private weak var workspaceSourceControl: NSSegmentedControl?
    private var workspaceBackObservation: NSKeyValueObservation?
    private var workspaceLoadingObservation: NSKeyValueObservation?
    private var workspaceLoading: NSView?
    private var workspaceReady = false
    private var workspaceRevealID = 0
    private var workspaceFallbackWork: DispatchWorkItem?
    private var workspaceAccount: (name: String, role: String)?
    private lazy var employeeWorkspace: EmployeeWorkspacePanel = {
        UserDefaults.standard.set(!useLocalCommunication, forKey: Self.workspaceProductionKey)
        return EmployeeWorkspacePanel(
            local: URL(string: "http://localhost:3000")!,
            production: URL(string: "https://cuberoot.me")!,
            path: Workbench.employeeWorkspacePath,
            preference: Self.workspaceProductionKey
        )
    }()
    private var employeeWorkspaceView: WKWebView? {
        guard employeeWorkspace.isViewLoaded else { return nil }
        return employeeWorkspace.view.subviews.first { $0 is WKWebView } as? WKWebView
    }
    private var activeSiteOrigin: URL {
        URL(string: useLocalCommunication ? "http://localhost:3000" : "https://cuberoot.me")!
    }
    private var communicationView: WKWebView?
    private var communicationLocation: NSKeyValueObservation?
    private var communicationNavigation: WKNavigation?
    private var communicationLoading: NSView?
    private var communicationStatus: NSStackView?
    private var communicationReady = false
    private var communicationRevealID = 0
    private var communicationAccount: (name: String, role: String)?
    private var cachedCommunication: CachedCommunication?
    private var lastGitSyncAt: Date?
    private var gitSyncInFlight = false
    private let workspaceBackToolbarItem = NSToolbarItem.Identifier("CubeRootDevWorkspaceBack")
    private let workspaceHomeToolbarItem = NSToolbarItem.Identifier("CubeRootDevWorkspaceHome")
    private let workspaceReloadToolbarItem = NSToolbarItem.Identifier("CubeRootDevWorkspaceReload")
    private let accountToolbarItem = NSToolbarItem.Identifier("CubeRootDevAccount")
    private let accountSpacerToolbarItem = NSToolbarItem.Identifier("CubeRootDevAccountSpacer")
    private let appearanceSpacerToolbarItem = NSToolbarItem.Identifier("CubeRootDevAppearanceSpacer")
    private let sourceToolbarItem = NSToolbarItem.Identifier("CubeRootDevCommunicationSource")
    private weak var sourcePopup: NSPopUpButton?
    private weak var workspaceBackItem: NSToolbarItem?
    private var renderedAccountSignature: String?
    private var staffLogin: NSWindow?
    private var staffGuest = false
    private let disableSiteChrome = WKUserScript(source: """
      window.name = 'cuberoot-dev-window';
      (() => {
        const sync = () => {
          const root = document.documentElement;
          if (!root || !root.hasAttribute('data-workbench-appearance')) return;
          root.removeAttribute('data-theme');
          root.removeAttribute('data-palette');
          root.removeAttribute('data-palette-scheme');
          if (root.style.colorScheme) root.style.colorScheme = '';
        };
        window.addEventListener('theme-change', sync);
        window.addEventListener('pageshow', sync);
      })();
      """, injectionTime: .atDocumentStart, forMainFrameOnly: true)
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
    private var hoursDays = 30
    private static let hoursCacheKey = "CubeRootDevWorkHours"
    private static let dashboardCacheKey = "CubeRootDevDashboard"
    private var workbenchCheckout: String?
    private weak var sidebarView: NSView?
    private var responderObservation: NSKeyValueObservation?
    private let selection = SidebarSelection()

    private var launchPanel: NSWindow?
    private var starting = true

    private func showLaunchProgress() {
        guard starting, window == nil, launchPanel == nil else { return }
        let panel = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 340, height: 94),
                             styleMask: [.titled], backing: .buffered, defer: false)
        panel.title = "CubeRoot Dev"
        let spinner = NSProgressIndicator()
        spinner.style = .spinning
        spinner.startAnimation(nil)
        let label = NSTextField(labelWithString: localized("正在检查更新并启动工作台…", "Checking for updates and starting…"))
        let stack = NSStackView(views: [spinner, label])
        stack.spacing = 12
        stack.translatesAutoresizingMaskIntoConstraints = false
        if let content = panel.contentView {
            content.addSubview(stack)
            NSLayoutConstraint.activate([stack.centerXAnchor.constraint(equalTo: content.centerXAnchor),
                                         stack.centerYAnchor.constraint(equalTo: content.centerYAnchor)])
        }
        panel.center()
        launchPanel = panel
        panel.makeKeyAndOrderFront(nil)
    }

    private func endLaunchProgress() {
        starting = false
        launchPanel?.orderOut(nil)
        launchPanel = nil
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        if let saved = UserDefaults.standard.string(forKey: WorkbenchAppearance.preferenceKey) {
            WorkbenchAppearance(rawValue: saved)?.apply()
        }
        // Finder must receive its launch acknowledgement before an installer lock or swiftc can block.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { self.showLaunchProgress() }
        DispatchQueue.global(qos: .userInitiated).async {
            let result = Result { try refreshLauncher() }
            DispatchQueue.main.async {
                switch result {
                case .success(let executable?):
                    // Only replace this process after the installer verified and swapped the signed bundle.
                    execv(executable.path, CommandLine.unsafeArgv)
                    self.endLaunchProgress()
                    NSAlert(error: CommandError(message: String(cString: strerror(errno)))).runModal()
                    NSApp.terminate(nil)
                    return
                case .failure(let error):
                    // A build failure (including concurrent source edits) leaves the installed app usable.
                    NSLog("CubeRoot Dev update deferred: %@", error.localizedDescription)
                case .success(nil): break
                }
                self.startWorkbench()
            }
        }
    }

    private func startWorkbench() {
        do {
            let environment = launcherEnvironment()
            guard let checkout = environment["CUBEROOT_REPO"] else {
                throw CommandError(message: "请重新安装 CubeRoot Dev，以关联项目目录。")
            }
            workbenchCheckout = checkout
            VoicePauseSettings.applyDefault()
            WorkspaceRouter.shared.start()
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
            // Node can be slow or fail before reporting its port. Never wait for its pipe on the UI thread.
            DispatchQueue.main.asyncAfter(deadline: .now() + 20) {
                guard self.starting else { return }
                if self.host.isRunning { self.host.terminate() }
                self.failLaunch(CommandError(message: localized("工作台启动超时，请查看 ", "Startup timed out. See ") + logURL.path))
            }
            DispatchQueue.global(qos: .userInitiated).async {
                let address = String(decoding: endpoint.fileHandleForReading.availableData, as: UTF8.self)
                    .trimmingCharacters(in: .whitespacesAndNewlines)
                DispatchQueue.main.async {
                    guard self.starting else { return }
                    guard let url = URL(string: address), url.scheme == "http", url.host == "localhost", url.port != nil else {
                        self.failLaunch(CommandError(message: localized("工作台未能启动。请查看 ", "Startup failed. See ") + logURL.path))
                        return
                    }
                    self.endLaunchProgress()
                    self.presentWorkbench(at: url)
                }
            }
        } catch {
            failLaunch(error)
        }
    }

    private func failLaunch(_ error: Error) {
        endLaunchProgress()
        NSAlert(error: error).runModal()
        NSApp.terminate(nil)
    }

    private func presentWorkbench(at url: URL) {
        origin = url
        let configuration = WKWebViewConfiguration()
        DevLiveUpdate.trackEdits(configuration)
        let bridge = configuration.userContentController
        bridge.addUserScript(WorkbenchScrollIndicator.webScript)
        bridge.add(self, name: "workbenchPage")
        bridge.add(self, name: "workbenchPanels")
        if #available(macOS 14, *) { configuration.preferences.inactiveSchedulingPolicy = .none }
        bridge.add(self, name: "workbenchHoursRequest")
        bridge.add(self, name: "workbenchDashboardCache")
        bridge.addUserScript(WKUserScript(source: """
          document.documentElement.dataset.nativeSidebar = '';
          document.documentElement.dataset.statsTerminal = '';
          document.documentElement.dataset.serverTerminal = '';
          """, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        let view = WKWebView(frame: NSRect(x: 0, y: 0, width: 920, height: 780), configuration: configuration)
        workbenchView = view
        localPages.controller = view
        view.navigationDelegate = self
        let split = NSSplitViewController()
        let sidebarController = NSHostingController(rootView:
            WorkbenchSidebar(selection: selection) { [weak self] page in
                self?.open(page)
            }
        )
        sidebarView = sidebarController.view
        let sidebar = NSSplitViewItem(sidebarWithViewController: sidebarController)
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
        panel.delegate = self
        responderObservation = panel.observe(\.firstResponder, options: [.initial, .new]) { [weak self] _, _ in
            DispatchQueue.main.async { self?.updateSidebarEmphasis() }
        }
        window = panel
        loadWorkbench(view, at: url, in: panel)
    }

    private func loadWorkbench(_ view: WKWebView, at url: URL, in panel: NSWindow) {
        let dashboard = cachedDashboardEntries().compactMapValues { try? JSONSerialization.jsonObject(with: $0) }
        let show = { [self] (hours: [String: Any]) in
            if let port = url.port, !dashboard.isEmpty || !hours.isEmpty,
               let data = try? JSONSerialization.data(withJSONObject: ["dashboard": dashboard, "hours": hours]),
               let json = String(data: data, encoding: .utf8) {
                view.configuration.userContentController.addUserScript(WKUserScript(source: """
                  if (location.origin === 'http://localhost:\(port)' && !sessionStorage.getItem('workbench-dashboard-seeded')) {
                    sessionStorage.setItem('workbench-dashboard-seeded', '1');
                    const snapshot = \(json);
                    window.cubeRootCachedDashboard = snapshot.dashboard;
                    window.cubeRootCachedHours = snapshot.hours;
                  }
                  """, injectionTime: .atDocumentStart, forMainFrameOnly: true))
            }
            view.load(URLRequest(url: url))
            panel.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            let restored = DevLiveUpdate.takePage().flatMap(WorkbenchPage.init(rawValue:))
            if communicationPreviewURL != nil {
                selection.page = .communication
                open(.communication)
            } else if CommandLine.arguments.contains("--auth-tests") {
                selection.page = .authTests
                open(.authTests)
            } else if CommandLine.arguments.contains("--video-tools") {
                selection.page = .videoTools
                open(.videoTools)
                if CommandLine.arguments.contains("--review-unknown") { videoSort.openReview() }
            } else if CommandLine.arguments.contains("--desktop-devices") {
                selection.page = .desktopDevices
                open(.desktopDevices)
            } else if CommandLine.arguments.contains("--employee-workspace") {
                selection.page = .workspace
                open(.workspace)
            } else if let restored, restored != .dashboard {
                selection.page = restored
                open(restored)
            } else if let container = view.superview {
                prepareCommunication(in: container)
            }
            if communicationPreviewURL == nil, let root = launcherEnvironment()["CUBEROOT_REPO"] {
                let files = ["index.html", "workbench.css", "dashboard.css", "workbench.js", "dashboard.js",
                             "links.js", "charts.js", "insights.js", "manual-builds.js", "native-panels.js"].map { "core/scripts/dev-workbench/" + $0 }
                DevLiveUpdate.watch(window: panel, checkout: root, installer: "core/scripts/安装 CubeRoot Dev.command",
                    environment: launcherEnvironment(), webFiles: files + ["core/packages/shared/src/timer/classic-appearance.css"],
                    refreshWeb: { [weak self] in
                        guard let self, self.selection.page == .dashboard, let web = self.workbenchView else { return false }
                        return web.reloadFromOrigin() != nil
                    }, views: { [weak self] in
                        guard let self else { return [] }
                        return [self.workbenchView, self.employeeWorkspaceView, self.communicationView,
                                self.cachedCommunication?.view, self.hoursView, self.office.updateView]
                    }) { [weak self] in
                        guard let self, [.dashboard, .localServer, .workspace].contains(self.selection.page),
                              !self.serverTerminal.running, !self.serverTerminal.busy, !self.statsTerminal.running, !self.authTests.running,
                              !self.videoUpload.running, !self.videoArchive.running, !self.videoSort.running, self.videoSort.review == nil, self.videoSort.timer == nil, self.shortcuts.running.isEmpty, !self.localPages.editing, self.staffLogin == nil, !self.gitSyncInFlight,
                              self.employeeWorkspace.idleForUpdate, !MiniWindowsCast.shared.running,
                              WorkspaceRouter.shared.graph.sessions.isEmpty else { return nil }
                        return self.selection.page?.rawValue
                    }
            }
        }
        guard let snapshot = UserDefaults.standard.dictionary(forKey: Self.hoursCacheKey),
              let generation = snapshot["generation"] as? String,
              let ranges = snapshot["ranges"] as? [String: Data] else { show([:]); return }
        view.configuration.websiteDataStore.httpCookieStore.getAllCookies { cookies in
            // The random workbench port has no durable storage scope. Only seed
            // this private WebView if its existing localhost login still matches.
            let session = cookies.first {
                $0.name == "cuberoot-web-session" && $0.domain == "localhost" && $0.path == "/" &&
                    $0.isHTTPOnly && ($0.expiresDate.map { $0 > Date() } ?? true)
            }
            if let value = session?.value.removingPercentEncoding,
               let cookie = try? JSONSerialization.jsonObject(with: Data(value.utf8)) as? [String: Any],
               cookie["generation"] as? String == generation {
                show(ranges.compactMapValues { try? JSONSerialization.jsonObject(with: $0) })
            } else {
                UserDefaults.standard.removeObject(forKey: Self.hoursCacheKey)
                show([:])
            }
        }
    }

    private func cachedDashboardEntries() -> [String: Data] {
        let snapshot = UserDefaults.standard.dictionary(forKey: Self.dashboardCacheKey)
        guard let workbenchCheckout, snapshot?["checkout"] as? String == workbenchCheckout else { return [:] }
        return (snapshot?["entries"] as? [String: Data]) ?? [:]
    }

    private func storeDashboardEntry(_ message: Any) {
        guard let workbenchCheckout, let body = message as? [String: Any],
              let key = body["key"] as? String,
              ["repository", "identity", "devices", "status"].contains(key),
              let value = body["value"] as? [String: Any],
              let data = try? JSONSerialization.data(withJSONObject: value, options: .sortedKeys)
        else { return }
        var entries = cachedDashboardEntries()
        guard entries[key] != data else { return }
        entries[key] = data
        UserDefaults.standard.set(["checkout": workbenchCheckout, "entries": entries], forKey: Self.dashboardCacheKey)
    }

    private var activeToolbarAccount: (name: String, role: String)? {
        switch selection.page {
        case .workspace:
            return workspaceAccount ?? communicationAccount
        case .communication:
            return communicationReady ? (communicationAccount ?? workspaceAccount) : nil
        default:
            return nil
        }
    }

    func toolbarAllowedItemIdentifiers(_ toolbar: NSToolbar) -> [NSToolbarItem.Identifier] {
        [
            .sidebarTrackingSeparator,
            workspaceBackToolbarItem, workspaceHomeToolbarItem, workspaceReloadToolbarItem,
            .flexibleSpace,
            sourceToolbarItem, accountSpacerToolbarItem, accountToolbarItem, appearanceSpacerToolbarItem,
            WorkbenchAppearance.toolbarItem,
        ]
    }

    func toolbarDefaultItemIdentifiers(_ toolbar: NSToolbar) -> [NSToolbarItem.Identifier] {
        [.flexibleSpace, WorkbenchAppearance.toolbarItem]
    }

    private func makeToolbarSpacer(_ identifier: NSToolbarItem.Identifier) -> NSToolbarItem {
        let item = NSToolbarItem(itemIdentifier: identifier)
        let spacer = NSView(frame: NSRect(x: 0, y: 0, width: 6, height: 1))
        spacer.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            spacer.widthAnchor.constraint(equalToConstant: 6),
            spacer.heightAnchor.constraint(equalToConstant: 1),
        ])
        item.view = spacer
        item.isBordered = false
        return item
    }

    func toolbar(_ toolbar: NSToolbar, itemForItemIdentifier identifier: NSToolbarItem.Identifier,
                 willBeInsertedIntoToolbar flag: Bool) -> NSToolbarItem? {
        if identifier == accountSpacerToolbarItem || identifier == appearanceSpacerToolbarItem {
            return makeToolbarSpacer(identifier)
        }
        if identifier == workspaceBackToolbarItem {
            let label = localized("后退", "Back")
            let item = NSToolbarItem(itemIdentifier: identifier)
            item.label = label
            item.toolTip = label
            item.image = NSImage(systemSymbolName: "chevron.backward", accessibilityDescription: label)
            item.isBordered = true
            item.autovalidates = false
            item.isEnabled = workspaceBackButton?.isEnabled ?? false
            item.target = self
            item.action = #selector(workspaceGoBack)
            workspaceBackItem = item
            return item
        }
        if identifier == workspaceHomeToolbarItem {
            let label = localized("控制台首页", "Console home")
            let item = NSToolbarItem(itemIdentifier: identifier)
            item.label = label
            item.toolTip = label
            item.image = NSImage(systemSymbolName: "house", accessibilityDescription: label)
            item.isBordered = true
            item.target = self
            item.action = #selector(workspaceGoHome)
            return item
        }
        if identifier == workspaceReloadToolbarItem {
            let label = localized("重新加载", "Reload")
            let item = NSToolbarItem(itemIdentifier: identifier)
            item.label = label
            item.toolTip = label
            item.image = NSImage(systemSymbolName: "arrow.clockwise", accessibilityDescription: label)
            item.isBordered = true
            item.target = self
            item.action = #selector(workspaceReload)
            return item
        }
        if identifier == sourceToolbarItem {
            let label = localized("页面来源", "Page source")
            let source = NSPopUpButton(frame: .zero, pullsDown: false)
            source.addItems(withTitles: [localized("线上", "Online"), localized("本地", "Local")])
            source.selectItem(at: useLocalCommunication ? 1 : 0)
            source.bezelStyle = .texturedRounded
            source.target = self
            source.action = #selector(switchCommunicationSource(_:))
            source.toolTip = label
            source.setAccessibilityLabel(label)
            sourcePopup = source
            let item = NSToolbarItem(itemIdentifier: identifier)
            item.label = label
            item.view = source
            return item
        }
        if identifier == accountToolbarItem, let account = activeToolbarAccount {
            let item = NSToolbarItem(itemIdentifier: identifier)
            item.label = localized("当前账号", "Current account")
            item.isBordered = false
            let openAccount: (() -> Void)? = selection.page == .workspace ? { [weak self] in
                guard let self else { return }
                self.employeeWorkspace.open((prefersChinese ? "/zh" : "") + "/account")
            } : nil
            item.view = WorkbenchAccountView(name: account.name, role: account.role, openAccount: openAccount) { [weak self] in
                self?.signOutActiveAccount()
            }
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

    @objc private func workspaceGoBack() { workspaceBackButton?.performClick(nil) }
    @objc private func workspaceGoHome() { workspaceHomeButton?.performClick(nil) }
    @objc private func workspaceReload() {
        workspaceReady = false
        workspaceRevealID += 1
        workspaceFallbackWork?.cancel()
        workspaceFallbackWork = nil
        if selection.page == .workspace, let container = workbenchView?.superview {
            showWorkspaceLoading(in: container)
        }
        workspaceReloadButton?.performClick(nil)
    }

    private func signOutActiveAccount() {
        if selection.page == .communication, let view = communicationView, let url = view.url, isCommunicationPage(url) {
            view.evaluateJavaScript("window.workbenchSignOut?.()")
            return
        }
        if selection.page == .workspace, let view = employeeWorkspaceView {
            view.callAsyncJavaScript(
                "if (typeof window.workbenchSignOut === 'function') { window.workbenchSignOut(); return true; } return false;",
                arguments: [:], in: nil, in: .page
            ) { [weak self] result in
                guard let self else { return }
                if case .success(let handled) = result, handled as? Bool == true {
                    return
                }
                if let comm = self.communicationView, let url = comm.url, self.isCommunicationPage(url) {
                    comm.evaluateJavaScript("window.workbenchSignOut?.()")
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { [weak self] in
                        self?.workspaceAccount = nil
                        self?.updateCommunicationToolbar()
                        self?.employeeWorkspace.open(Self.employeeWorkspacePath)
                    }
                } else {
                    self.employeeWorkspace.open((prefersChinese ? "/zh" : "") + "/account")
                }
            }
        }
    }

    private func updateCommunicationToolbar() {
        guard let toolbar = window?.toolbar else { return }
        let showWorkspaceNav = selection.page == .workspace
        let showSource = (selection.page == .communication || selection.page == .workspace) && communicationPreviewURL == nil
        let account = activeToolbarAccount
        let accountSignature = account.map { "\($0.role)|\($0.name)|\(selection.page == .workspace)" }

        var desired: [NSToolbarItem.Identifier] = []
        if showWorkspaceNav {
            desired += [.sidebarTrackingSeparator, workspaceBackToolbarItem, workspaceHomeToolbarItem, workspaceReloadToolbarItem]
        }
        desired.append(.flexibleSpace)
        if showSource {
            desired.append(sourceToolbarItem)
        }
        if account != nil {
            if showSource { desired.append(accountSpacerToolbarItem) }
            desired.append(accountToolbarItem)
            desired.append(appearanceSpacerToolbarItem)
        } else if showSource {
            desired.append(appearanceSpacerToolbarItem)
        }
        desired.append(WorkbenchAppearance.toolbarItem)

        let current = toolbar.items.map(\.itemIdentifier)
        if current == desired && renderedAccountSignature == accountSignature {
            sourcePopup?.selectItem(at: useLocalCommunication ? 1 : 0)
            workspaceBackItem?.isEnabled = workspaceBackButton?.isEnabled ?? false
            return
        }
        renderedAccountSignature = accountSignature
        for index in stride(from: toolbar.items.count - 1, through: 0, by: -1) {
            if toolbar.items[index].itemIdentifier != WorkbenchAppearance.toolbarItem {
                toolbar.removeItem(at: index)
            }
        }
        for (index, identifier) in desired.dropLast().enumerated() {
            toolbar.insertItem(withItemIdentifier: identifier, at: index)
        }
        sourcePopup?.selectItem(at: useLocalCommunication ? 1 : 0)
        workspaceBackItem?.isEnabled = workspaceBackButton?.isEnabled ?? false
    }

    @objc private func switchCommunicationSource(_ sender: NSPopUpButton) {
        let local = sender.indexOfSelectedItem == 1
        guard (selection.page == .communication || selection.page == .workspace),
              communicationPreviewURL == nil, local != useLocalCommunication else { return }
        let returning = cachedCommunication
        cachedCommunication = nil
        if let view = communicationView {
            if communicationReady {
                setCommunicationVisible(view, false)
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
        clearCommunicationStatus()
        communicationView = returning?.view
        communicationLocation = returning?.location
        communicationNavigation = nil
        communicationReady = returning != nil
        communicationAccount = returning?.account
        workspaceAccount = nil
        workspaceReady = false
        workspaceRevealID += 1
        workspaceFallbackWork?.cancel()
        workspaceFallbackWork = nil
        staffGuest = returning?.guest ?? false
        useLocalCommunication = local
        UserDefaults.standard.set(local, forKey: Self.localCommunicationKey)
        UserDefaults.standard.set(!local, forKey: Self.workspaceProductionKey)
        if selection.page == .workspace, let container = workbenchView?.superview {
            showWorkspaceLoading(in: container)
        }
        if let sourceControl = workspaceSourceControl {
            sourceControl.selectedSegment = local ? 0 : 1
            if let action = sourceControl.action {
                sourceControl.sendAction(action, to: sourceControl.target)
            }
        }
        if selection.page == .communication {
            open(.communication)
        } else {
            updateCommunicationToolbar()
        }
    }

    private func clearAppearanceTransition(applyPending: Bool) {
        appearanceRequest += 1
        appearanceOverlay?.removeFromSuperview()
        appearanceOverlay = nil
        if applyPending, let pending = pendingAppearance {
            pendingAppearance = nil
            pending.apply()
        } else {
            pendingAppearance = nil
        }
    }

    private func activeWebViewForTransition() -> WKWebView? {
        switch selection.page {
        case .workspace:
            guard workspaceLoading == nil, employeeWorkspace.isViewLoaded, !employeeWorkspace.view.isHidden,
                  let view = employeeWorkspaceView, !view.isHidden, view.alphaValue > 0 else { return nil }
            return view
        case .communication:
            guard communicationLoading == nil, communicationStatus == nil,
                  let view = communicationView, !view.isHidden, view.alphaValue > 0 else { return nil }
            return view
        default:
            guard let view = workbenchView, !view.isHidden, view.alphaValue > 0 else { return nil }
            return view
        }
    }

    private func updateSidebarEmphasis() {
        guard let window, let sidebarView else { return }
        let focused = (window.firstResponder as? NSView)?.isDescendant(of: sidebarView) == true
        let next = window.isKeyWindow && focused
        if selection.emphasized != next { selection.emphasized = next }
    }

    func windowDidBecomeKey(_ notification: Notification) { updateSidebarEmphasis() }
    func windowDidResignKey(_ notification: Notification) { updateSidebarEmphasis() }

    private func collectUnemphasizedSelectionEffects(in view: NSView, out: inout [(NSTableRowView, NSVisualEffectView)]) {
        if let row = view as? NSTableRowView, row.isSelected, !row.isEmphasized {
            for sub in row.subviews {
                if let effect = sub as? NSVisualEffectView, !effect.isHidden {
                    out.append((row, effect))
                }
            }
        }
        for sub in view.subviews { collectUnemphasizedSelectionEffects(in: sub, out: &out) }
    }

    private func captureWindowSnapshot(themeFrame: NSView, appearance: NSAppearance,
                                       webView: WKWebView?, webImage: NSImage?) -> NSImage? {
        let bounds = themeFrame.bounds
        guard bounds.width > 0, bounds.height > 0,
              let rep = themeFrame.bitmapImageRepForCachingDisplay(in: bounds) else { return nil }
        var selectionEffects: [(NSTableRowView, NSVisualEffectView)] = []
        collectUnemphasizedSelectionEffects(in: themeFrame, out: &selectionEffects)
        var fallbacks: [(NSVisualEffectView, NSView)] = []
        for (row, effect) in selectionEffects {
            let radius = max(effect.layer?.cornerRadius ?? 0, 10)
            let backdrop = SelectionPillBackdropView(frame: effect.frame, cornerRadius: radius)
            row.addSubview(backdrop, positioned: .below, relativeTo: effect)
            effect.isHidden = true
            fallbacks.append((effect, backdrop))
        }
        appearance.performAsCurrentDrawingAppearance {
            themeFrame.cacheDisplay(in: bounds, to: rep)
        }
        for (effect, backdrop) in fallbacks {
            effect.isHidden = false
            backdrop.removeFromSuperview()
        }
        if let webView, let webImage, let context = NSGraphicsContext(bitmapImageRep: rep) {
            let rect = webView.convert(webView.bounds, to: themeFrame)
            NSGraphicsContext.saveGraphicsState()
            NSGraphicsContext.current = context
            webImage.draw(in: rect, from: .zero, operation: .sourceOver, fraction: 1)
            NSGraphicsContext.restoreGraphicsState()
        }
        let image = NSImage(size: bounds.size)
        image.addRepresentation(rep)
        return image
    }

    private func runWindowAppearanceReveal(request: Int, next: WorkbenchAppearance, sender: NSButton,
                                           webView: WKWebView?, webImage: NSImage?) {
        guard appearanceRequest == request else { return }
        pendingAppearance = nil
        if webView != nil, webImage == nil {
            next.apply()
            return
        }
        guard let window, let themeFrame = window.contentView?.superview,
              let snapshot = captureWindowSnapshot(themeFrame: themeFrame, appearance: window.effectiveAppearance,
                                                   webView: webView, webImage: webImage) else {
            next.apply()
            return
        }
        let overlay = ThemeSnapshotView(frame: themeFrame.bounds)
        overlay.image = snapshot
        overlay.imageScaling = .scaleAxesIndependently
        overlay.autoresizingMask = [.width, .height]
        overlay.wantsLayer = true
        let bounds = overlay.bounds
        let center = overlay.convert(NSPoint(x: sender.bounds.midX, y: sender.bounds.midY), from: sender)
        let radius = hypot(max(center.x, bounds.width - center.x),
                           max(center.y, bounds.height - center.y)) + 1
        func maskPath(_ r: CGFloat) -> CGPath {
            let path = CGMutablePath()
            path.addRect(bounds)
            path.addEllipse(in: CGRect(x: center.x - r, y: center.y - r, width: 2 * r, height: 2 * r))
            return path
        }
        let mask = CAShapeLayer()
        mask.frame = bounds
        mask.fillRule = .evenOdd
        mask.path = maskPath(0.01)
        overlay.layer?.mask = mask
        themeFrame.addSubview(overlay, positioned: .above, relativeTo: nil)
        appearanceOverlay = overlay

        next.apply()
        window.displayIfNeeded()

        var started = false
        let startReveal = { [weak self] in
            guard !started, let self, self.appearanceRequest == request, self.appearanceOverlay === overlay else { return }
            started = true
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
            mask.path = maskPath(radius)
            mask.add(reveal, forKey: "appearanceReveal")
            CATransaction.commit()
        }
        if let webView {
            webView.callAsyncJavaScript(
                "return await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))));",
                arguments: [:], in: nil, in: .page
            ) { _ in
                startReveal()
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.08) { startReveal() }
        } else {
            DispatchQueue.main.async { startReveal() }
        }
    }

    @objc private func toggleAppearance(_ sender: NSButton) {
        let currentIsDark = NSApp.effectiveAppearance.bestMatch(from: [.aqua, .darkAqua]) == .darkAqua
        let dark = pendingAppearance.map { $0 == .dark } ?? currentIsDark
        let next: WorkbenchAppearance = dark ? .light : .dark
        UserDefaults.standard.set(next.rawValue, forKey: WorkbenchAppearance.preferenceKey)
        let hadOverlay = appearanceOverlay != nil
        clearAppearanceTransition(applyPending: false)
        if hadOverlay { window?.displayIfNeeded() }
        let request = appearanceRequest
        guard next != (currentIsDark ? .dark : .light),
              let window, window.contentView?.superview != nil,
              !NSWorkspace.shared.accessibilityDisplayShouldReduceMotion else {
            next.apply()
            return
        }
        pendingAppearance = next
        if let webView = activeWebViewForTransition() {
            webView.takeSnapshot(with: nil) { [weak self] image, _ in
                self?.runWindowAppearanceReveal(request: request, next: next, sender: sender,
                                                webView: webView, webImage: image)
            }
        } else {
            runWindowAppearanceReveal(request: request, next: next, sender: sender, webView: nil, webImage: nil)
        }
    }

    func windowWillStartLiveResize(_ notification: Notification) {
        guard appearanceOverlay != nil || pendingAppearance != nil else { return }
        clearAppearanceTransition(applyPending: true)
    }

    func windowDidResize(_ notification: Notification) {
        guard appearanceOverlay != nil else { return }
        clearAppearanceTransition(applyPending: true)
    }

    private func configureEmployeeWorkspaceAppearance() {
        guard !employeeWorkspaceConfigured, let web = employeeWorkspaceView else { return }
        employeeWorkspaceConfigured = true
        let panel = employeeWorkspace.view
        if let bar = panel.subviews.first(where: { $0 is NSStackView }) as? NSStackView {
            let arranged = bar.arrangedSubviews
            if arranged.count >= 3 {
                workspaceBackButton = arranged[0] as? NSButton
                workspaceHomeButton = arranged[1] as? NSButton
                workspaceReloadButton = arranged[2] as? NSButton
            }
            workspaceSourceControl = arranged.last as? NSSegmentedControl
            bar.isHidden = true
            employeeWorkspace.useWindowToolbar()
            if let backButton = workspaceBackButton {
                workspaceBackObservation = backButton.observe(\.isEnabled, options: [.initial, .new]) { [weak self] button, _ in
                    DispatchQueue.main.async { self?.workspaceBackItem?.isEnabled = button.isEnabled }
                }
            }
        }
        web.stopLoading()
        let controller = web.configuration.userContentController
        controller.add(self, name: "workbenchStaffSession")
        controller.addUserScript(WorkbenchScrollIndicator.webScript)
        controller.addUserScript(disableSiteChrome)
        controller.addUserScript(WKUserScript(
            source: "window.workbenchAccountToolbar = true;",
            injectionTime: .atDocumentStart, forMainFrameOnly: true
        ))
        workspaceLoadingObservation = web.observe(\.isLoading, options: [.new]) { [weak self] view, _ in
            DispatchQueue.main.async {
                guard let self, view === self.employeeWorkspaceView, !self.workspaceReady else { return }
                self.workspaceFallbackWork?.cancel()
                guard !view.isLoading else { return }
                let work = DispatchWorkItem { [weak self] in
                    self?.workspaceFinished()
                }
                self.workspaceFallbackWork = work
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.85, execute: work)
            }
        }
        employeeWorkspace.open(Self.employeeWorkspacePath)
        updateCommunicationToolbar()
    }

    private func showWorkspaceLoading(in container: NSView) {
        if let workspaceLoading {
            workspaceLoading.alphaValue = 1
            if workspaceLoading.superview !== container {
                workspaceLoading.frame = container.bounds
                container.addSubview(workspaceLoading, positioned: .above, relativeTo: nil)
            }
        } else {
            let loading = NSHostingView(rootView: WorkbenchCommunicationLoading())
            loading.frame = container.bounds
            loading.autoresizingMask = [.width, .height]
            container.addSubview(loading, positioned: .above, relativeTo: nil)
            workspaceLoading = loading
            window?.makeFirstResponder(nil)
        }
        workbenchView?.isHidden = true
    }

    private func clearWorkspaceLoading() {
        workspaceLoading?.removeFromSuperview()
        workspaceLoading = nil
    }

    private func revealWorkspace(animated: Bool = true) {
        workbenchView?.isHidden = true
        if employeeWorkspace.isViewLoaded { employeeWorkspace.view.isHidden = false }
        guard animated, let loading = workspaceLoading, !NSWorkspace.shared.accessibilityDisplayShouldReduceMotion else {
            clearWorkspaceLoading()
            return
        }
        let revealID = workspaceRevealID
        NSAnimationContext.runAnimationGroup { context in
            context.duration = 0.18
            context.timingFunction = CAMediaTimingFunction(name: .easeOut)
            loading.animator().alphaValue = 0
        } completionHandler: { [weak self] in
            guard let self, self.workspaceRevealID == revealID else { return }
            self.clearWorkspaceLoading()
        }
    }

    private func workspaceFinished() {
        workspaceFallbackWork?.cancel()
        workspaceFallbackWork = nil
        guard !workspaceReady else { return }
        workspaceReady = true
        if selection.page == .workspace {
            let revealID = workspaceRevealID
            DispatchQueue.main.async { [weak self] in
                guard let self, self.workspaceRevealID == revealID, self.selection.page == .workspace else { return }
                self.updateCommunicationToolbar()
                self.revealWorkspace()
            }
        }
    }

    private func open(_ page: WorkbenchPage, startServer: Bool = false) {
        guard let workbenchView, let container = workbenchView.superview else { return }
        communicationRevealID += 1
        workspaceRevealID += 1
        if appearanceOverlay != nil || pendingAppearance != nil {
            clearAppearanceTransition(applyPending: true)
        }
        updateCommunicationToolbar()
        if localPages.isReady {
            localPageView.isHidden = true
            workbenchView.callAsyncJavaScript("window.cubeRootPanelVisible = visible",
                arguments:["visible":[WorkbenchPage.dashboard, .overview, .ci, .links].contains(page)],
                in:nil, in:.page,completionHandler:nil)
        }
        nativePanel?.removeFromSuperview()
        nativePanel = nil
        if page != .office, office.isViewLoaded { office.view.isHidden = true }
        if page != .workspace {
            if employeeWorkspace.isViewLoaded { employeeWorkspace.view.isHidden = true }
            clearWorkspaceLoading()
        }
        guard page == .communication else {
            if let communicationView {
                setCommunicationVisible(communicationView, false)
                if communicationReady { communicationView.isHidden = true }
            }
            clearCommunicationStatus()
            if page == .office {
                let panel = office.view
                if panel.superview == nil {
                    panel.frame = container.bounds
                    panel.autoresizingMask = [.width, .height]
                    container.addSubview(panel, positioned: .above, relativeTo: nil)
                }
                workbenchView.isHidden = true
                panel.isHidden = false
                office.reveal()
                return
            }
            if [.desktopDevices, .videoTools, .shortcuts, .updateCleanup, .scrambleStats, .localServer, .authTests].contains(page) {
                // A preloading WebKit document can still be visible behind a transparent hosting view.
                func nativePage<Content: View>(_ content: Content) -> NSView {
                    NSHostingView(rootView: ZStack {
                        Color(nsColor: .windowBackgroundColor)
                        content
                    })
                }
                let panel: NSView
                if page == .localServer, let origin {
                    panel = nativePage(LocalServerPanel(session: serverTerminal, config: localServerConfiguration(origin), startOnOpen: startServer))
                } else if page == .scrambleStats, let origin {
                    panel = nativePage(ScrambleStatsPanel(session: statsTerminal, origin: origin))
                } else if page == .authTests {
                    panel = nativePage(AuthTestPanel(session: authTests))
                } else if page == .updateCleanup {
                    panel = nativePage(UpdateCleanupPanel())
                } else if page == .shortcuts {
                    panel = nativePage(ShortcutsPanel(runner: shortcuts))
                } else if page == .videoTools {
                    panel = nativePage(VideoFPSPanel(upload: videoUpload, sort: videoSort, archive: videoArchive))
                } else {
                    panel = nativePage(DesktopDevices())
                }
                panel.frame = container.bounds
                panel.autoresizingMask = [.width, .height]
                if panel.superview == nil { container.addSubview(panel, positioned: .above, relativeTo: nil) }
                nativePanel = panel
                workbenchView.isHidden = true
                return
            }
            if page == .workspace {
                let panel = employeeWorkspace.view
                if panel.superview == nil {
                    panel.frame = container.bounds
                    panel.autoresizingMask = [.width, .height]
                    container.addSubview(panel, positioned: .above, relativeTo: nil)
                    configureEmployeeWorkspaceAppearance()
                }
                workbenchView.isHidden = true
                panel.isHidden = false
                if workspaceReady {
                    revealWorkspace(animated: false)
                } else {
                    showWorkspaceLoading(in: container)
                }
                return
            }
            showLocalPage(page)
            workbenchView.callAsyncJavaScript("window.cubeRootOpenPage(page)",
                arguments: ["page": page.rawValue], in: nil, in: .page, completionHandler: nil)
            return
        }
        if let communicationView, communicationReady {
            revealCommunication(communicationView, animated: false)
            if staffGuest { showStaffLogin() }
            return
        }
        showCommunicationLoading(in: container)
        prepareCommunication(in: container)
    }

    private func prepareCommunication(in container: NSView) {
        guard communicationView == nil else { return }
        // The authenticated website surface receives no local developer-tool bridge.
        let configuration = WKWebViewConfiguration()
        DevLiveUpdate.trackEdits(configuration)
        configuration.userContentController.add(self, name: "workbenchStaffSession")
        configuration.userContentController.addUserScript(WorkbenchScrollIndicator.webScript)
        configuration.userContentController.addUserScript(disableSiteChrome)
        configuration.userContentController.addUserScript(WKUserScript(source: """
          window.workbenchAccountToolbar = true;
          window.workbenchCommunicationVisible = false;
          document.addEventListener('DOMContentLoaded', () => {
            document.documentElement.toggleAttribute('inert', !window.workbenchCommunicationVisible);
          }, { once: true });
          """, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        if communicationPreviewURL != nil { configuration.websiteDataStore = .nonPersistent() }
        let view = WKWebView(frame: container.bounds, configuration: configuration)
        view.autoresizingMask = [.width, .height]
        view.navigationDelegate = self
        view.uiDelegate = self
        // Keep WebKit active underneath the dashboard or the native loading view.
        container.addSubview(view, positioned: .below, relativeTo: workbenchView)
        communicationView = view
        // Older website builds may push the account route without navigating the WebView.
        communicationLocation = view.observe(\.url, options: [.new]) { [weak self] view, _ in
            DispatchQueue.main.async {
                guard let self, view === self.communicationView, let url = view.url,
                      self.isCommunicationLoginLink(url) else { return }
                view.load(URLRequest(url: self.communicationURL))
                if self.communicationReady { self.requestStaffLogin() }
            }
        }
        view.load(URLRequest(url: communicationPreviewURL ?? communicationURL, timeoutInterval: 20))
    }

    private func showCommunicationLoading(in container: NSView) {
        communicationStatus?.removeFromSuperview()
        communicationStatus = nil
        if let communicationLoading {
            communicationLoading.alphaValue = 1
        } else {
            let loading = NSHostingView(rootView: WorkbenchCommunicationLoading())
            loading.frame = container.bounds
            loading.autoresizingMask = [.width, .height]
            container.addSubview(loading, positioned: .above, relativeTo: nil)
            communicationLoading = loading
            window?.makeFirstResponder(nil)
        }
        workbenchView?.isHidden = true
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

    private func setCommunicationVisible(_ view: WKWebView, _ visible: Bool) {
        view.evaluateJavaScript("""
          window.workbenchCommunicationVisible = \(visible);
          document.documentElement?.toggleAttribute('inert', !window.workbenchCommunicationVisible);
          if (window.workbenchCommunicationVisible) window.dispatchEvent(new Event('workbench-communication-open'));
          """)
    }

    private func revealCommunication(_ view: WKWebView, animated: Bool = true) {
        workbenchView?.isHidden = true
        view.isHidden = false
        setCommunicationVisible(view, true)
        syncGitActivityIfReady()
        guard animated, let loading = communicationLoading, !NSWorkspace.shared.accessibilityDisplayShouldReduceMotion else {
            clearCommunicationStatus()
            return
        }
        let revealID = communicationRevealID
        NSAnimationContext.runAnimationGroup { context in
            context.duration = 0.18
            context.timingFunction = CAMediaTimingFunction(name: .easeOut)
            loading.animator().alphaValue = 0
        } completionHandler: { [weak self] in
            guard let self, self.communicationRevealID == revealID else { return }
            self.clearCommunicationStatus()
        }
    }

    private func clearCommunicationStatus() {
        communicationLoading?.removeFromSuperview()
        communicationLoading = nil
        communicationStatus?.removeFromSuperview()
        communicationStatus = nil
    }

    private func communicationFinished(_ view: WKWebView) {
        guard view === communicationView, !communicationReady else { return }
        communicationReady = true
        if selection.page == .communication {
            let revealID = communicationRevealID
            DispatchQueue.main.async { [weak self, weak view] in
                guard let self, let view, self.communicationView === view, self.communicationRevealID == revealID,
                      self.selection.page == .communication else { return }
                self.updateCommunicationToolbar()
                self.revealCommunication(view)
            }
        }
    }

    private func communicationFailed(_ view: WKWebView, error: Error, message: String? = nil) {
        guard view === communicationView, !communicationReady,
              (error as NSError).code != NSURLErrorCancelled else { return }
        communicationLocation = nil
        view.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchStaffSession")
        view.removeFromSuperview()
        communicationView = nil
        communicationNavigation = nil
        guard selection.page == .communication, let container = workbenchView?.superview else { return }
        clearCommunicationStatus()
        let label = NSTextField(labelWithString: message ?? (useLocalCommunication
            ? localized("无法连接本机网站。", "Could not connect to the local site.")
            : localized("暂时无法加载协作。", "Could not load collaboration.")))
        label.textColor = .secondaryLabelColor
        let retry = NSButton(title: localized("重试", "Retry"), target: self, action: #selector(retryCommunication))
        showCommunicationStatus(in: container, views: [label, retry])
    }

    @objc private func retryCommunication() { open(.communication) }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        guard webView === communicationView else { return }
        communicationRevealID += 1
        communicationNavigation = navigation
        if communicationReady { clearCommunicationStatus() }
        communicationReady = false
        if selection.page == .communication, let container = webView.superview {
            updateCommunicationToolbar()
            showCommunicationLoading(in: container)
        }
        webView.isHidden = false
        // A document can load without hydrating or responding to the native bridge.
        DispatchQueue.main.asyncAfter(deadline: .now() + 45) { [weak self, weak webView] in
            guard let self, let webView, self.communicationNavigation === navigation else { return }
            self.communicationFailed(webView, error: URLError(.timedOut))
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        guard navigation === communicationNavigation else { return }
        communicationFailed(webView, error: error)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        guard navigation === communicationNavigation else { return }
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
                switch state {
                case "ready":
                    staffGuest = false
                    communicationFinished(communicationView)
                    syncGitActivityIfReady(force: true)
                case "guest":
                    staffGuest = true
                    if useLocalCommunication { UserDefaults.standard.removeObject(forKey: Self.hoursCacheKey) }
                    communicationAccount = nil
                    workspaceAccount = nil
                    communicationFinished(communicationView)
                    updateCommunicationToolbar()
                    showStaffLogin()
                case "login":
                    requestStaffLogin()
                case "unavailable":
                    communicationFailed(communicationView, error: URLError(.cannotLoadFromNetwork),
                        message: localized("暂时无法加载协作。", "Could not load collaboration."))
                default:
                    break
                }
            } else if let account = message.body as? [String: String], account["type"] == "account",
                      let name = account["name"], !name.isEmpty, let role = account["role"], !role.isEmpty {
                communicationAccount = (name, role)
                updateCommunicationToolbar()
            } else if let account = message.body as? [String: String], account["type"] == "account-clear" {
                communicationAccount = nil
                updateCommunicationToolbar()
            }
        } else if let workspaceWeb = employeeWorkspaceView, message.webView === workspaceWeb,
                  message.name == "workbenchStaffSession", sameOrigin(url, activeSiteOrigin) {
            if let state = message.body as? String {
                switch state {
                case "ready", "unavailable":
                    workspaceFinished()
                case "guest":
                    workspaceAccount = nil
                    communicationAccount = nil
                    workspaceFinished()
                    updateCommunicationToolbar()
                default:
                    break
                }
            } else if let account = message.body as? [String: String], account["type"] == "account",
               let name = account["name"], !name.isEmpty, let role = account["role"], !role.isEmpty {
                workspaceAccount = (name, role)
                workspaceFinished()
                updateCommunicationToolbar()
            } else if let account = message.body as? [String: String], account["type"] == "account-clear" {
                workspaceAccount = nil
                communicationAccount = nil
                updateCommunicationToolbar()
            }
        } else if message.webView === workbenchView, let origin, sameOrigin(url, origin) {
            if message.name == "workbenchPage", let raw = message.body as? String {
                if selection.page != .communication, selection.page != .workspace, selection.page != .office, nativePanel == nil,
                   let page = WorkbenchPage(rawValue: raw), page != .office, page != .desktopDevices, page != .videoTools, page != .shortcuts, page != .updateCleanup, page != .authTests {
                    selection.page = page
                    if [.dashboard, .overview, .ci, .links].contains(page) { showLocalPage(page) }
                    updateCommunicationToolbar()
                    if page == .scrambleStats { open(page) }
                    if page == .localServer { open(page, startServer: true) }
                }
            } else if message.name == "workbenchPanels", let json = message.body as? String {
                let loaded = localPages.receive(json)
                if let page = selection.page, [.dashboard, .overview, .ci, .links].contains(page) {
                    if loaded { showLocalPage(page) }
                    else {
                        localPageView.isHidden = true
                        workbenchView?.isHidden = false
                    }
                }
            } else if message.name == "workbenchHoursRequest",
                      let body = message.body as? [String: Any], let days = body["days"] as? Int,
                      [7, 30, 90].contains(days), let request = body["request"] as? String,
                      UUID(uuidString: request) != nil {
                loadHours(days: days, request: request, signIn: body["signIn"] as? Bool == true)
            } else if message.name == "workbenchDashboardCache" {
                storeDashboardEntry(message.body)
            }
        } else if message.webView === hoursView, message.name == "workbenchHours",
                  let hoursURL, sameOrigin(url, hoursURL), url.path == hoursURL.path,
                  var body = message.body as? [String: Any], body["request"] as? String == hoursRequest {
            let state = body["state"] as? String
            if state == "guest" || state == "denied" {
                UserDefaults.standard.removeObject(forKey: Self.hoursCacheKey)
            }
            if state == "guest", hoursWindow?.isVisible == true {
                openHoursAccount()
                return
            }
            if state == "ready" {
                body["resetCache"] = storeHoursSnapshot(body, days: hoursDays)
            }
            body.removeValue(forKey: "cacheSession")
            workbenchView?.callAsyncJavaScript("window.cubeRootWorkHours(data)", arguments: ["data": body],
                in: nil, in: .page, completionHandler: nil)
            closeHoursLogin()
        }
    }

    private func syncGitActivityIfReady(force: Bool = false) {
        guard !staffGuest, !gitSyncInFlight, communicationReady,
              let communicationView, let origin,
              let url = URL(string: "/git-snapshot", relativeTo: origin) else { return }
        if !force, let lastGitSyncAt, Date().timeIntervalSince(lastGitSyncAt) < 180 { return }
        gitSyncInFlight = true
        var request = URLRequest(url: url, timeoutInterval: 15)
        request.setValue("1", forHTTPHeaderField: "x-cuberoot-device-preview")
        URLSession.shared.dataTask(with: request) { [weak self, weak communicationView] data, response, _ in
            guard let self else { return }
            guard let http = response as? HTTPURLResponse, http.statusCode == 200, let data,
                  let payload = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                DispatchQueue.main.async { self.gitSyncInFlight = false }
                return
            }
            DispatchQueue.main.async {
                guard let view = communicationView, self.communicationView === view, !self.staffGuest else {
                    self.gitSyncInFlight = false
                    return
                }
                view.callAsyncJavaScript("return await window.workbenchSyncGitSnapshot?.(snapshot) ?? false;",
                    arguments: ["snapshot": payload], in: nil, in: .page) { result in
                    self.gitSyncInFlight = false
                    if case .success(let value) = result, value as? Bool == true {
                        self.lastGitSyncAt = Date()
                    }
                }
            }
        }.resume()
    }

    private func storeHoursSnapshot(_ body: [String: Any], days: Int) -> Bool {
        let prefix = "web-session:"
        guard let marker = body["cacheSession"] as? String, marker.hasPrefix(prefix),
              let rows = body["rows"] as? [[String: Any]] else {
            UserDefaults.standard.removeObject(forKey: Self.hoursCacheKey)
            return true
        }
        let generation = String(marker.dropFirst(prefix.count))
        let visibleRows = rows.filter { (($0["hours"] as? NSNumber)?.doubleValue ?? 0) > 0 }
        guard UUID(uuidString: generation) != nil,
              let data = try? JSONSerialization.data(withJSONObject: visibleRows)
        else { return false }
        let snapshot = UserDefaults.standard.dictionary(forKey: Self.hoursCacheKey)
        let matches = snapshot?["generation"] as? String == generation
        var ranges = (matches ? snapshot?["ranges"] as? [String: Data] : nil) ?? [:]
        ranges[String(days)] = data
        UserDefaults.standard.set(["generation": generation, "ranges": ranges], forKey: Self.hoursCacheKey)
        return !matches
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
        hoursDays = days
        let configuration = WKWebViewConfiguration()
        DevLiveUpdate.trackEdits(configuration)
        configuration.userContentController.add(self, name: "workbenchHours")
        configuration.userContentController.addUserScript(WorkbenchScrollIndicator.webScript)
        configuration.userContentController.addUserScript(disableSiteChrome)
        if !signIn {
            configuration.userContentController.addUserScript(WKUserScript(source: """
              document.documentElement.setAttribute('inert', '');
              """, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        }
        let view = WKWebView(frame: container.bounds, configuration: configuration)
        view.setAccessibilityHidden(true)
        view.navigationDelegate = self
        hoursView = view
        if !signIn {
            // Keep the viewport attached for session restore, behind every visible page.
            view.autoresizingMask = [.width, .height]
            container.addSubview(view, positioned: .below, relativeTo: nil)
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
                if action.navigationType == .linkActivated || communicationReady { requestStaffLogin() }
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
            if action.navigationType == .linkActivated && (url.scheme == "https" || url.scheme == "http") {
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

    func windowShouldClose(_ sender: NSWindow) -> Bool {
        guard sender === window else { return true }
        sender.orderOut(nil)
        return false
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { false }
    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        confirmWorkbenchTermination([
            videoArchive.running ? localized("一键整理比赛", "Organize Competition") : nil,
            serverTerminal.running ? WorkbenchPage.localServer.name : nil,
            authTests.running ? WorkbenchPage.authTests.name : nil,
            statsTerminal.running ? WorkbenchPage.scrambleStats.name : nil
        ].compactMap { $0 })
    }

    func applicationWillTerminate(_ notification: Notification) {
        office.detach()
        WorkspaceRouter.shared.stop()
        authTests.stop()
        statsTerminal.stop()
        serverTerminal.stop()
        videoArchive.stop()
        videoUpload.stop()
        communicationView?.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchStaffSession")
        cachedCommunication?.view.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchStaffSession")
        employeeWorkspaceView?.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchStaffSession")
        workbenchView?.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchPage")
        workbenchView?.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchPanels")
        workbenchView?.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchHoursRequest")
        workbenchView?.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchDashboardCache")
        hoursView?.configuration.userContentController.removeScriptMessageHandler(forName: "workbenchHours")
        try? control.fileHandleForWriting.close()
    }
}

// Register from the main executable without restarting a running workstation.
if CommandLine.arguments.count == 2, CommandLine.arguments[1] == "--enable-finder" {
    do { try FinderTransferService.enable() }
    catch { fputs(error.localizedDescription+"\n", stderr); exit(1) }
    let status = FinderTransferService.service.status
    print("Finder transfer service status: \(status.rawValue)")
    exit(status == .enabled ? 0 : 2)
}

if CommandLine.arguments.count == 2, CommandLine.arguments[1] == "--route-bridge" { exit(RouteSocket.bridge()) }

do {
    let app = NSApplication.shared
    app.setActivationPolicy(.regular)
    let menu = NSMenu()
    let parent = NSMenuItem()
    menu.addItem(parent)
    let applicationMenu = NSMenu()
    MainActor.assumeIsolated { DevRestart.shared.add(to: applicationMenu) }
    applicationMenu.addItem(withTitle: localized("退出 CubeRoot Dev", "Quit CubeRoot Dev"),
                            action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
    parent.submenu = applicationMenu
    let windowMenu = NSMenu(title: localized("窗口", "Window"))
    windowMenu.addItem(withTitle: localized("关闭窗口", "Close Window"), action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
    menu.addItem(withTitle: windowMenu.title, action: nil, keyEquivalent: "").submenu = windowMenu

    let editMenu = NSMenu(title: localized("编辑", "Edit"))
    editMenu.addItem(withTitle: localized("复制", "Copy"),
                     action: #selector(NSText.copy(_:)), keyEquivalent: "c")
    editMenu.addItem(withTitle: localized("粘贴", "Paste"),
                     action: #selector(NSText.paste(_:)), keyEquivalent: "v")
    menu.addItem(withTitle: editMenu.title, action: nil, keyEquivalent: "").submenu = editMenu
    app.mainMenu = menu
    let workbench = Workbench()
    app.delegate = workbench
    withExtendedLifetime(workbench) { app.run() }
}
