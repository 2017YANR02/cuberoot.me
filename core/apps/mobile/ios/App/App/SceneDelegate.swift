import UIKit
import UserNotifications
import Capacitor
import WebKit

@objc(TimerPrintPlugin)
final class TimerPrintPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "TimerPrintPlugin"
    let jsName = "TimerPrint"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "print", returnType: CAPPluginReturnPromise)
    ]

    @objc func print(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let webView = self.bridge?.webView,
                  let viewController = self.bridge?.viewController else {
                call.reject("System printing is unavailable")
                return
            }

            let controller = UIPrintInteractionController.shared
            let info = UIPrintInfo(dictionary: nil)
            info.jobName = call.getString("title") ?? "CubeRoot Timer"
            info.outputType = .general
            info.orientation = .portrait
            controller.printInfo = info
            controller.printFormatter = webView.viewPrintFormatter()

            let completion: UIPrintInteractionController.CompletionHandler = { _, completed, error in
                if let error {
                    call.reject(error.localizedDescription)
                    return
                }
                call.resolve(["completed": completed])
            }

            let presented: Bool
            if UIDevice.current.userInterfaceIdiom == .pad {
                presented = controller.present(
                    from: viewController.view.bounds,
                    in: viewController.view,
                    animated: true,
                    completionHandler: completion
                )
            } else {
                presented = controller.present(animated: true, completionHandler: completion)
            }
            if !presented {
                call.reject("Could not open system printing")
            }
        }
    }
}

@objc(NativeFilesPlugin)
final class NativeFilesPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "NativeFilesPlugin"
    let jsName = "NativeFiles"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "exportFile", returnType: CAPPluginReturnPromise)]
    private var busy = false
    @objc func exportFile(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard !self.busy, let presenter = self.bridge?.viewController, presenter.presentedViewController == nil else { call.reject("File export unavailable"); return }
            let name = call.getString("filename") ?? ""
            guard !name.isEmpty, name != ".", name != "..", !name.contains("/"), !name.contains("\\") else { call.reject("Invalid filename"); return }
            let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
            do {
                try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
                let file = folder.appendingPathComponent(name)
                let contents: Data
                if let base64 = call.getString("fileBase64") {
                    guard let decoded = Data(base64Encoded: base64) else { throw CocoaError(.fileReadCorruptFile) }
                    contents = decoded
                } else {
                    contents = Data((call.getString("text") ?? "").utf8)
                }
                try contents.write(to: file, options: .atomic)
                let controller = UIActivityViewController(activityItems: [file], applicationActivities: nil)
                self.busy = true
                controller.completionWithItemsHandler = { _, completed, _, error in
                    self.busy = false
                    try? FileManager.default.removeItem(at: folder)
                    if let error { call.reject(error.localizedDescription) }
                    else { call.resolve(["completed": completed]) }
                }
                if let popover = controller.popoverPresentationController {
                    popover.sourceView = presenter.view
                    popover.sourceRect = presenter.view.bounds
                }
                presenter.present(controller, animated: true)
            } catch { try? FileManager.default.removeItem(at: folder); call.reject(error.localizedDescription) }
        }
    }
}

// WebKit gives the cross-site Tools frame session-only localStorage. Mirror
// just the website's guest tour flag across launches. Accounts use the API.
private final class GuestTourPreference: NSObject, WKScriptMessageHandler {
    private static let key = "tools.guestTourSeen"
    private static let handler = "cuberootGuestTourSeen"

    static func install(in controller: WKUserContentController) {
        controller.add(GuestTourPreference(), contentWorld: .defaultClient, name: handler)
        let seen = UserDefaults.standard.bool(forKey: key)
        guard let url = Bundle.main.url(forResource: "guest-tour", withExtension: "js", subdirectory: "public"),
              let body = try? String(contentsOf: url, encoding: .utf8) else { return }
        let script = "((seen) => {\n" + body + "\n})(\(seen));"
        controller.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentStart,
                                              forMainFrameOnly: false, in: .defaultClient))
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        let frame = message.frameInfo
        guard !frame.isMainFrame, frame.securityOrigin.protocol == "https",
              frame.securityOrigin.host == "cuberoot.me", message.body as? Bool == true else { return }
        UserDefaults.standard.set(true, forKey: Self.key)
    }
}

private final class EmbeddedSearchKeyboard: NSObject, WKScriptMessageHandler {
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        let frame = message.frameInfo
        guard let webView = message.webView, !frame.isMainFrame, frame.securityOrigin.protocol == "https",
              frame.securityOrigin.host == "cuberoot.me",
              frame.request.url.map({ ["", "/", "/en", "/en/", "/zh", "/zh/"].contains($0.path) }) == true else { return }
        if message.body as? String == "dismiss" {
            webView.window?.endEditing(true)
            return
        }
        // Native evaluation can activate the keyboard in the destination frame.
        webView.evaluateJavaScript("""
            (() => {
                if (!document.documentElement.hasAttribute('data-embedded-search-open')) return;
                const field = document.querySelector('.landing-page > .landing-search .landing-search-field');
                if (!field) return;
                if (document.activeElement === field) field.blur();
                field.focus({ preventScroll: true });
            })()
            """, in: frame, in: .defaultClient, completionHandler: nil)
        _ = webView.becomeFirstResponder()
    }
}

final class CubeRootBridgeViewController: CAPBridgeViewController {
    private let backPreview = BackPreviewPlugin()
    private let viewportPlugin = ViewportLayoutPlugin()

    #if DEBUG && !targetEnvironment(simulator)
    private var previewProxy: PairedPreviewProxy?

    override func instanceDescriptor() -> InstanceDescriptor {
        let descriptor = super.instanceDescriptor()
        let key = "CubeRootPairedPreviewURL"
        let launchedURL = ProcessInfo.processInfo.environment["CUBEROOT_IOS_LIVE_URL"]
        if let value = launchedURL ?? UserDefaults.standard.string(forKey: key),
           let proxy = PairedPreviewProxy(remoteURL: value),
           launchedURL != nil || proxy.hasLiveApp() {
            previewProxy = proxy
            descriptor.serverURL = PairedPreviewProxy.localURL
            if launchedURL != nil {
                UserDefaults.standard.set(value, forKey: key)
                ReviewWeights.cachePreviewWeights()
            }
        }
        return descriptor
    }
    #endif

    override func capacitorDidLoad() {
        #if DEBUG
        if #available(iOS 16.4, *) { bridge?.webView?.isInspectable = true }
        #endif
        if let webView = bridge?.webView,
           let url = Bundle.main.url(forResource: "home-toolbar", withExtension: "js", subdirectory: "public"),
           let script = try? String(contentsOf: url, encoding: .utf8) {
            CubeRootInstallHomeToolbar(webView, "globalThis.cubeRootTrackpadEnabled = true;\n" + script)
            let action = UIAction(title: TrackpadPresenter.title) { [weak self] _ in
                guard let self else { return }
                TrackpadPresenter.show(in: self.view.window)
            }
            CubeRootSetHomeMenuAction(webView, action)
        }
        bridge?.registerPluginInstance(backPreview)
        bridge?.registerPluginInstance(viewportPlugin)
        if let controller = bridge?.webView?.configuration.userContentController {
            controller.addScriptMessageHandler(ReviewCamera(self), contentWorld: .page, name: "cuberootReviewCamera")
            GuestTourPreference.install(in: controller)
            // Detached links are created in the page world, outside the layout script's isolated world.
            if let asset = Bundle.main.url(forResource: "embedded-downloads", withExtension: "js", subdirectory: "public"),
               let script = try? String(contentsOf: asset, encoding: .utf8) {
                controller.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: false, in: .page))
            }
        }
        if let controller = bridge?.webView?.configuration.userContentController,
           let asset = Bundle.main.url(forResource: "embedded-layout", withExtension: "js", subdirectory: "public"),
           let script = try? String(contentsOf: asset, encoding: .utf8) {
            controller.add(EmbeddedSearchKeyboard(), contentWorld: .defaultClient, name: "cuberootSearchKeyboard")
            controller.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: false, in: .defaultClient))
        }
        if #available(iOS 16.4, *) {
            bridge?.registerPluginInstance(PrimaryNavigationPlugin())
        }
        bridge?.registerPluginInstance(TimerManualEntryPlugin())
        bridge?.registerPluginInstance(TimerPrintPlugin())
        bridge?.registerPluginInstance(TimerVideoReviewPlugin())
        bridge?.registerPluginInstance(TimerStoragePlugin())
        bridge?.registerPluginInstance(NativeFilesPlugin())
        bridge?.registerPluginInstance(ScreenAwakePlugin())
        bridge?.registerPluginInstance(AppleMembershipPlugin())
        bridge?.registerPluginInstance(NativeAuthPlugin())
        bridge?.registerPluginInstance(RecordPushPlugin())
        bridge?.registerPluginInstance(WatchTimerPlugin())
        bridge?.registerPluginInstance(SmartCubePickerPlugin())
        bridge?.registerPluginInstance(SystemAppearancePlugin())
        bridge?.registerPluginInstance(TimerMenuPlugin())
        bridge?.registerPluginInstance(TimerDifficultyPlugin())
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        viewportPlugin.observeKeyboard(in: view)
        // Keep older SDK builds working; these guides are optional host geometry.
        #if compiler(>=6.4)
        if #available(iOS 27.1, *) {
            _ = view.layoutGuide(for: .safeArea(cornerAdaptation: .vertical))
            _ = view.layoutGuide(for: .bar(onEdge: NSDirectionalRectEdge.top, extent: 44))
            _ = view.layoutGuide(for: .bar(onEdge: NSDirectionalRectEdge.leading, extent: 52))
            _ = view.layoutGuide(for: .bar(onEdge: NSDirectionalRectEdge.trailing, extent: 52))
        }
        #endif
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        backPreview.layoutChanged()
        viewportPlugin.publishLayout()
    }

    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        viewportPlugin.publishLayout()
    }
}

/// Geometry only. All three navigation destinations remain in the shared React app.
@objc(ViewportLayoutPlugin)
final class ViewportLayoutPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "ViewportLayoutPlugin"
    let jsName = "ViewportLayout"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "getLayout", returnType: CAPPluginReturnPromise)]
    private var lastLayout: NSDictionary?
    private var keyboardTop: CGFloat?

    func observeKeyboard(in view: UIView) {
        let keyboard = KeyboardViewportProbe()
        keyboard.onLayout = { [weak self, weak view, weak keyboard] in
            guard let self, let view, let keyboard else { return }
            // The guide includes the bottom safe area and can include a hardware
            // keyboard's accessory bar. Only the docked software keyboard needs avoidance.
            let top: CGFloat? = keyboard.bounds.height > max(view.safeAreaInsets.bottom + 1, 80)
                ? keyboard.frame.minY : nil
            self.updateKeyboard(top: top)
        }
        keyboard.translatesAutoresizingMaskIntoConstraints = false
        keyboard.isUserInteractionEnabled = false
        view.addSubview(keyboard)
        NSLayoutConstraint.activate([
            keyboard.topAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor),
            keyboard.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            keyboard.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            keyboard.widthAnchor.constraint(equalToConstant: 0)
        ])
    }

    private func updateKeyboard(top: CGFloat?) {
        guard top != keyboardTop else { return }
        keyboardTop = top
        notifyListeners("keyboardChanged", data: top.map { ["top": $0] } ?? [:])
    }


    private func layout() -> [String: Any] {
        guard let view = bridge?.viewController?.view else { return [:] }
        #if compiler(>=6.4)
        if #available(iOS 27.1, *) {
            let regions = view.reservedRegions(kind: .occlusion).filter(\.isActive)
            let edge = view.traitCollection.verticalBarEdge
            let folds = view.reservedRegions(kind: .division, options: .includeInactive)
            let hinge = folds.first(where: \.isActive)?.frame
            guard edge != .unspecified || !regions.isEmpty || !folds.isEmpty else { return [:] }
            let bounds = view.bounds
            var content = view.layoutGuide(for: .safeArea(cornerAdaptation: .vertical)).layoutFrame.intersection(bounds)
            var bar: CGRect?
            if edge != .unspecified {
                let directionalEdge: NSDirectionalRectEdge = edge == .leading ? .leading : .trailing
                let candidate = view.layoutGuide(for: .bar(onEdge: directionalEdge, extent: 52)).layoutFrame.intersection(bounds)
                if candidate.width >= 52 && candidate.height >= 256 {
                    bar = candidate
                    if candidate.midX > bounds.midX {
                        content.size.width = max(0, min(content.maxX, candidate.minX) - content.minX)
                    } else {
                        let right = content.maxX
                        content.origin.x = max(content.minX, candidate.maxX)
                        content.size.width = max(0, right - content.minX)
                    }
                }
            }
            guard content.width > 0, content.height > 0 else { return [:] }
            func rect(_ value: CGRect) -> [String: CGFloat] {
                ["x": value.minX, "y": value.minY, "width": value.width, "height": value.height]
            }
            var result: [String: Any] = ["bounds": rect(bounds), "content": rect(content)]
            if let hinge, content.intersects(hinge) { result["hinge"] = rect(hinge.intersection(content)) }
            if let bar { result["bar"] = rect(bar) }
            // Both inner-screen postures can offer top-bar space. Only the flat posture has no active hinge.
            if edge == .unspecified, bounds.height > bounds.width, !folds.isEmpty {
                if !folds.contains(where: \.isActive) { result["flatFoldPortrait"] = true }
                let topBar = view.layoutGuide(for: .bar(onEdge: NSDirectionalRectEdge.top, extent: 44)).layoutFrame
                if bounds.contains(topBar), topBar.width > 0, topBar.height >= 44, topBar.maxY <= content.minY,
                   !regions.contains(where: { $0.frame.intersects(topBar) }) {
                    result["topBar"] = rect(topBar)
                }
            }
            return result
        }
        #endif
        return [:]
    }

    @objc func getLayout(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(self.layout()) }
    }

    func publishLayout() {
        let current = layout()
        let dictionary = current as NSDictionary
        guard lastLayout == nil || !dictionary.isEqual(lastLayout!) else { return }
        lastLayout = dictionary
        notifyListeners("layoutChanged", data: current)
    }
}

private final class KeyboardViewportProbe: UIView {
    var onLayout: (() -> Void)?

    override func layoutSubviews() {
        super.layoutSubviews()
        onLayout?()
    }
}

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        // UIKit can restore a session configured by an older build. Attaching a
        // window to a presentation-only display would replace system mirroring.
        guard session.role == .windowApplication else {
            window?.windowScene = nil
            window = nil
            return
        }
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = CubeRootBridgeViewController()
        window?.makeKeyAndVisible()

        if let response = connectionOptions.notificationResponse,
           response.actionIdentifier == UNNotificationDefaultActionIdentifier {
            RecordPushState.shared.recordTap(response.notification.request.content.userInfo)
        }
        TimerStoragePlugin.accept(connectionOptions.urlContexts)
        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
        let trackpadURL = connectionOptions.urlContexts.first(where: { TrackpadPresenter.handles($0.url) })?.url
            ?? TrackpadPresenter.entry(connectionOptions.shortcutItem)
        let restorePad = session.stateRestorationActivity?.activityType == TrackpadPresenter.activity &&
            connectionOptions.urlContexts.isEmpty && connectionOptions.userActivities.isEmpty &&
            connectionOptions.shortcutItem == nil && connectionOptions.notificationResponse == nil
        if trackpadURL != nil || restorePad {
            DispatchQueue.main.async { [weak self] in TrackpadPresenter.show(in: self?.window,from:trackpadURL) }
        }
    }

    func stateRestorationActivity(for scene: UIScene) -> NSUserActivity? {
        TrackpadPresenter.restoreActivity(in:window)
    }

    func windowScene(_ windowScene: UIWindowScene, performActionFor shortcutItem: UIApplicationShortcutItem,
                     completionHandler: @escaping (Bool) -> Void) {
        guard let url = TrackpadPresenter.entry(shortcutItem) else { completionHandler(false); return }
        completionHandler(TrackpadPresenter.show(in:window,from:url))
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        if let trackpad = URLContexts.first(where: { TrackpadPresenter.handles($0.url) }) {
            TrackpadPresenter.show(in: window,from:trackpad.url)
            if URLContexts.allSatisfy({ TrackpadPresenter.handles($0.url) }) { return }
        }
        TimerStoragePlugin.accept(URLContexts)
        let links = URLContexts.filter { !$0.url.isFileURL && !NativeAuthPlugin.handle($0.url) }
        if !links.isEmpty { SceneDelegateProxy.shared.scene(scene, openURLContexts: links) }
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        if CRSocialActivity(userActivity) { return }
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

// Keep ownership while inactive, but never prevent idle sleep in the background.
@objc(ScreenAwakePlugin)
final class ScreenAwakePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "ScreenAwakePlugin"
    let jsName = "ScreenAwake"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "setKeepAwake", returnType: CAPPluginReturnPromise)]
    private var requested = false

    override func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(refresh), name: UIApplication.didBecomeActiveNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(suspend), name: UIApplication.willResignActiveNotification, object: nil)
    }
    @objc private func refresh() {
        UIApplication.shared.isIdleTimerDisabled = requested && UIApplication.shared.applicationState == .active
    }
    @objc private func suspend() { UIApplication.shared.isIdleTimerDisabled = false }
    @objc func setKeepAwake(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.requested = call.getBool("enabled") ?? false
            self.refresh()
            call.resolve()
        }
    }
    deinit {
        NotificationCenter.default.removeObserver(self)
        DispatchQueue.main.async { UIApplication.shared.isIdleTimerDisabled = false }
    }
}

@objc(SystemAppearancePlugin)
final class SystemAppearancePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "SystemAppearancePlugin"
    let jsName = "SystemAppearance"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "apply", returnType: CAPPluginReturnPromise)]

    @objc func apply(_ call: CAPPluginCall) {
        let dark = call.getBool("dark") ?? false
        let hex = call.getString("background")
        DispatchQueue.main.async {
            if let controller = self.bridge?.viewController {
                let style: UIUserInterfaceStyle = dark ? .dark : .light
                controller.overrideUserInterfaceStyle = style
                controller.view.window?.overrideUserInterfaceStyle = style
                if let color = Self.parseHexColor(hex) {
                    controller.view.backgroundColor = color
                    if let webView = self.bridge?.webView {
                        webView.backgroundColor = color
                        webView.scrollView.backgroundColor = color
                    }
                }
                controller.setNeedsStatusBarAppearanceUpdate()
            }
            call.resolve()
        }
    }

    private static func parseHexColor(_ value: String?) -> UIColor? {
        guard let raw = value?.trimmingCharacters(in: .whitespacesAndNewlines),
              raw.hasPrefix("#"), raw.count == 7,
              let rgb = UInt32(raw.dropFirst(), radix: 16) else { return nil }
        return UIColor(
            red: CGFloat((rgb >> 16) & 0xFF) / 255.0,
            green: CGFloat((rgb >> 8) & 0xFF) / 255.0,
            blue: CGFloat(rgb & 0xFF) / 255.0,
            alpha: 1.0
        )
    }
}
