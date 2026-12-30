import AppKit
import WebKit

@main
@MainActor
final class SpaceApp: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate,
  WKUIDelegate, WKDownloadDelegate
{
  private var window: NSWindow!
  private var game: WKWebView!
  private var server: WorldServer!
  private var origin: URL?
  // The menu is live before the server binds. Keep only the newest choice
  // through startup and while WebKit replies to an in-scene visit.
  private var pendingVisit: (id: UUID, path: String)?
  private var interactive = false
  private var pageActive: Bool? = true
  private var closing = false
  private var showingFailure = false
  private var automaticRecovery = true
  private var loading: WKNavigation?
  private var activityID = UUID()
  private var quitting = false
  private let soak = LocalSoak.requested()
  private let zh = Locale.preferredLanguages.first?.hasPrefix("zh") ?? true
  private func label(_ en: String, _ cn: String) -> String { zh ? cn : en }
  private var basePath: String { zh ? "/zh/space" : "/space" }

  static func main() {
    let app = NSApplication.shared
    let controller = SpaceApp()
    app.delegate = controller
    #if SPACE_REVIEW
      app.setActivationPolicy(.accessory)
    #else
      app.setActivationPolicy(controller.soak == nil ? .regular : .accessory)
    #endif
    withExtendedLifetime(controller) { app.run() }
  }

  func applicationDidFinishLaunching(_ notification: Notification) {
    let config = WKWebViewConfiguration()
    config.preferences.isElementFullscreenEnabled = true
    config.preferences.isTextInteractionEnabled = true
    config.allowsAirPlayForMediaPlayback = false
    #if SPACE_REVIEW
      config.preferences.inactiveSchedulingPolicy = .none
      Review.shared.prepare(config)
    #else
      if let soak {
        do { try soak.prepare(config) }
        catch { soak.fail(error.localizedDescription); return }
      }
    #endif
    game = WKWebView(frame: .zero, configuration: config)
    game.uiDelegate = self
    game.navigationDelegate = self
    game.allowsBackForwardNavigationGestures = false
    game.allowsMagnification = false
    let rect = CGRect(x: 0, y: 0, width: 1440, height: 900)
    if let soak {
      window = soak.panel(rect)
    } else {
      window = NSWindow(
        contentRect: rect, styleMask: [.titled, .resizable, .miniaturizable, .closable],
        backing: .buffered, defer: false)
    }
    window.title = label("Cube Space", "魔方空间")
    window.contentView = game
    window.delegate = self
    window.minSize = NSSize(width: 760, height: 520)
    window.isReleasedWhenClosed = false
    if soak == nil {
      window.collectionBehavior.insert(.fullScreenPrimary)
      installMenu()
    }
    #if SPACE_REVIEW
      Review.shared.show(window, game)
    #else
      if let soak {
        soak.show(window, game)
      } else {
        window.center()
        window.setFrameAutosaveName("SpaceWindow")
        window.makeKeyAndOrderFront(nil)
        NSApp.activate()
      }
    #endif
    guard let directory = Bundle.main.resourceURL?.appendingPathComponent("World"),
      FileManager.default.fileExists(atPath: directory.appendingPathComponent("index.html").path)
    else {
      failure(label("The offline world is missing.", "找不到离线场景文件。"))
      return
    }
    server = WorldServer(root: directory, defaults: soak == nil ? .standard : nil)
    server.start { [weak self] result in
      guard let self, !self.closing, !self.quitting else { return }
      switch result {
      case .success(let url):
        self.origin = url
        #if SPACE_REVIEW
          self.openScene(Review.shared.start)
        #else
          if self.server.usesTemporarySave(at: url) {
            self.window.title = self.label(
              "Cube Space (Temporary save, progress stays separate)", "魔方空间（临时存档，进度单独保存）")
          }
          self.openScene(self.soak?.start ?? self.pendingVisit?.path ?? self.basePath)
        #endif
      case .failure(let error):
        // The listener can fail after .ready. Its previous URL is no longer ours.
        self.origin = nil
        self.loading = nil
        self.failure(error.localizedDescription)
      }
    }
  }

  // A WKWebView can remain visible behind the front application. Pause the
  // game clock and voices without changing a player's manual pause setting.
  private func activity(_ active: Bool, retry: Bool = true, completion: (() -> Void)? = nil) {
    guard interactive else {
      completion?()
      return
    }
    // App and window notifications can describe the same transition.
    // Always let Quit wait for its final save, even if already inactive.
    guard active != pageActive || completion != nil else { return }
    pageActive = active
    let js = """
      document.documentElement.toggleAttribute('data-space-inactive', \(active ? "false" : "true"));
      document.dispatchEvent(new Event('space:activity'));
      """
    let id = UUID()
    activityID = id
    game.evaluateJavaScript(js) { [weak self] _, error in
      defer { completion?() }
      guard error != nil, let self, self.activityID == id, self.interactive,
        !self.closing, !self.quitting, self.soak == nil else { return }
      self.pageActive = nil
      if retry { self.activity(active, retry: false) }
    }
  }
  private func syncWindowActivity() {
    #if !SPACE_REVIEW
      if soak != nil { return }
      activity(
        NSApp.isActive && !closing && !quitting && !showingFailure && window.isVisible && !window.isMiniaturized
          && window.occlusionState.contains(.visible))
    #endif
  }
  func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
    // Host loads are registered in openScene. A link in the running document
    // gets its own identity as well, while its predecessor is still visible.
    guard interactive, !closing, !quitting, !showingFailure, let navigation else { return }
    pendingVisit = nil
    loading = navigation
  }
  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    guard !closing, !quitting, !showingFailure, let navigation, navigation === loading else { return }
    loading = nil
    activityID = UUID()
    interactive = true
    pageActive = true
    syncWindowActivity()
  }
  func applicationDidResignActive(_ notification: Notification) {
    if soak == nil { activity(false) }
  }
  func applicationDidBecomeActive(_ notification: Notification) {
    #if SPACE_REVIEW
      // Review simulates activation with an intentionally offscreen window.
      if !window.isMiniaturized { activity(true) }
    #else
      syncWindowActivity()
    #endif
  }
  func windowDidMiniaturize(_ notification: Notification) { activity(false) }
  func windowDidDeminiaturize(_ notification: Notification) { syncWindowActivity() }
  func windowDidChangeOcclusionState(_ notification: Notification) { syncWindowActivity() }
  func windowWillClose(_ notification: Notification) {
    closing = true
    pendingVisit = nil
    activity(false)
  }
  // Menu tracking can consume keyUp even if no command is chosen.
  @objc private func releaseSceneKeys(_ notification: Notification) {
    guard soak == nil, interactive else { return }
    game.evaluateJavaScript("document.dispatchEvent(new Event('space:release-keyboard'))")
  }
  func windowDidResignKey(_ notification: Notification) { releaseSceneKeys(notification) }
  func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
    // No path below cancels termination. Keep this latched after the save
    // callback replies, including the gap before applicationWillTerminate.
    closing = true
    pendingVisit = nil
    guard interactive, soak == nil else { return .terminateNow }
    guard !quitting else { return .terminateLater }
    quitting = true
    // WKWebView needn't fire pagehide on Cmd-Q. Give localStorage time
    // to take a final snapshot, but never hang Quit on a dead renderer.
    let finish: () -> Void = { [weak self] in
      guard let self, self.quitting else { return }
      self.quitting = false
      sender.reply(toApplicationShouldTerminate: true)
    }
    activity(false, completion: finish)
    DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) { finish() }
    return .terminateLater
  }
  func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
  func applicationWillTerminate(_ notification: Notification) {
    game?.stopLoading()
    server?.stop()
  }
  private func openScene(_ path: String) {
    guard !closing, !quitting, !showingFailure, let origin,
      let url = URL(string: path, relativeTo: origin)?.absoluteURL else { return }
    pendingVisit = nil
    interactive = false
    loading = game.load(server.launchRequest(url))
    if loading == nil { failure(URLError(.cannotOpenFile).localizedDescription) }
  }
  private func installMenu() {
    let main = NSMenu()
    func menu(_ title: String) -> NSMenu {
      let sub = NSMenu(title: title)
      main.addItem(withTitle: title, action: nil, keyEquivalent: "").submenu = sub
      return sub
    }
    let app = menu(window.title)
    app.addItem(
      withTitle: label("About Cube Space", "关于魔方空间"),
      action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
    app.addItem(.separator())
    app.addItem(
      withTitle: label("Hide Cube Space", "隐藏魔方空间"), action: #selector(NSApplication.hide(_:)),
      keyEquivalent: "h")
    app.addItem(
      withTitle: label("Quit Cube Space", "退出魔方空间"), action: #selector(NSApplication.terminate(_:)),
      keyEquivalent: "q")
    let edit = menu(label("Edit", "编辑"))
    for (title, key, action) in [
      (label("Undo", "撤销"), "z", "undo:"), (label("Redo", "重做"), "Z", "redo:"),
      (label("Cut", "剪切"), "x", "cut:"), (label("Copy", "复制"), "c", "copy:"),
      (label("Paste", "粘贴"), "v", "paste:"), (label("Select All", "全选"), "a", "selectAll:"),
    ] {
      edit.addItem(withTitle: title, action: Selector(action), keyEquivalent: key)
    }
    let visit = menu(label("Explore", "探索"))
    for (title, key, suffix) in [
      (label("Continue", "继续游玩"), "1", ""), (label("World map", "世界地图"), "2", "/atlas"),
      (label("North Bund", "北外滩"), "3", "?shanghai=northBund"),
      (label("West Bund ride", "西岸摩托车"), "4", "?shanghai=tankMeadow&travel=motorcycle"),
      (label("Office 406", "办公室 406"), "5", "?company=406"),
      (label("YANGWANG U9 Xtreme", "仰望 U9 Xtreme"), "6", "?shanghai=regentEntrance&travel=u9x"),
      (label("John Deere 6R 185", "约翰迪尔 6R 185"), "7", "?shanghai=tankMeadow&travel=tractor"),
      (label("Test drive U9 Xtreme", "试驾 U9 Xtreme"), "8", "?vehicle=u9x&track=straight"),
      (label("Test drive 6R 185", "试驾 6R 185"), "9", "?vehicle=tractor&track=straight"),
    ] {
      let item = visit.addItem(withTitle: title, action: #selector(choose(_:)), keyEquivalent: key)
      item.representedObject = suffix
      item.target = self
    }
    let view = menu(label("Window", "窗口"))
    view.addItem(
      withTitle: label("Minimize", "最小化"), action: #selector(NSWindow.performMiniaturize(_:)),
      keyEquivalent: "m")
    view.addItem(
      withTitle: label("Full Screen", "全屏"), action: #selector(NSWindow.toggleFullScreen(_:)),
      keyEquivalent: "f"
    ).keyEquivalentModifierMask = [.command, .control]
    view.addItem(
      withTitle: label("Close", "关闭"), action: #selector(NSWindow.performClose(_:)),
      keyEquivalent: "w")
    NSApp.windowsMenu = view
    NSApp.mainMenu = main
    NotificationCenter.default.addObserver(self, selector: #selector(releaseSceneKeys(_:)),
      name: NSMenu.didBeginTrackingNotification, object: nil)
  }
  @objc private func choose(_ item: NSMenuItem) {
    guard !closing, !quitting, !showingFailure,
      let suffix = item.representedObject as? String else { return }
    let path = basePath + suffix
    let id = UUID()
    pendingVisit = (id, path)
    guard origin != nil else { return }
    guard interactive, suffix.isEmpty || suffix == "/atlas" || suffix.hasPrefix("?shanghai=") else {
      openScene(path)
      return
    }
    // Slow frames may recover on their own. Only ask about an unanswered
    // command, never replace a live document on a timer.
    #if !SPACE_REVIEW
      if soak == nil {
        DispatchQueue.main.asyncAfter(deadline: .now() + 15.0) { [weak self] in
          guard let self, self.pendingVisit?.id == id else { return }
          self.failure(self.label(
            "The scene is not responding. Continuing reloads the game. Recent changes may be lost.",
            "场景未响应。继续游玩会重新载入游戏，最近的操作可能还没保存。"))
        }
      }
    #endif
    let visit = """
      return !window.dispatchEvent(new CustomEvent('space:visit', {detail: query, cancelable: true}));
      """
    game.callAsyncJavaScript(visit, arguments: ["query": suffix], in: nil, in: .page) {
      [weak self] result in
      guard let self, self.pendingVisit?.id == id else { return }
      // The dead process can reject the JavaScript request before its
      // delegate notification. Leave that one recovery to the delegate.
      if case .failure(let error) = result, self.soak == nil,
        (error as NSError).domain == WKError.errorDomain,
        (error as NSError).code == WKError.Code.webContentProcessTerminated.rawValue { return }
      self.pendingVisit = nil
      if case .success(let handled) = result, handled as? Bool == true { return }
      self.openScene(path)
    }
  }

  func webView(
    _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    guard let url = action.request.url else {
      decisionHandler(.cancel)
      return
    }
    if soak == nil && url.scheme == "blob" && action.shouldPerformDownload {
      decisionHandler(.download)
    } else if let origin, url.scheme == origin.scheme, url.host == origin.host,
      url.port == origin.port
    {
      decisionHandler(.allow)
    } else {
      decisionHandler(.cancel)
      if soak == nil && action.navigationType == .linkActivated && url.scheme == "https" {
        NSWorkspace.shared.open(url)
      }
    }
  }

  func webView(
    _ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload
  ) {
    download.delegate = self
  }
  func download(
    _ download: WKDownload, decideDestinationUsing response: URLResponse,
    suggestedFilename: String, completionHandler: @escaping (URL?) -> Void
  ) {
    let panel = NSSavePanel()
    panel.nameFieldStringValue = (suggestedFilename as NSString).lastPathComponent
    panel.beginSheetModal(for: window) { answer in
      completionHandler(answer == .OK ? panel.url : nil)
    }
  }
  func webView(
    _ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
    initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void
  ) {
    guard soak == nil else { completionHandler(nil); return }
    let panel = NSOpenPanel()
    panel.allowsMultipleSelection = parameters.allowsMultipleSelection
    panel.canChooseDirectories = parameters.allowsDirectories
    panel.beginSheetModal(for: window) { answer in
      completionHandler(answer == .OK ? panel.urls : nil)
    }
  }
  func webView(
    _ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
    withError error: Error
  ) {
    navigationFailed(navigation, error)
  }
  func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
    navigationFailed(navigation, error)
  }
  private func navigationFailed(_ navigation: WKNavigation?, _ error: Error) {
    guard let navigation, navigation === loading else { return }
    loading = nil
    let issue = error as NSError
    if interactive, issue.domain == NSURLErrorDomain, issue.code == NSURLErrorCancelled { return }
    interactive = false
    failure(error.localizedDescription)
  }
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
    let wasInteractive = interactive
    interactive = false
    loading = nil
    let path = pendingVisit?.path ?? basePath
    pendingVisit = nil
    #if !SPACE_REVIEW
      // A process that died cannot flush a final save. Restore once per
      // launch. Keep a startup failure or crash loop visible to the user.
      if wasInteractive, pageActive == true, automaticRecovery, soak == nil, origin != nil,
        !closing, !quitting, !showingFailure {
        automaticRecovery = false
        openScene(path)
        return
      }
    #endif
    failure(label("The scene stopped. Recent changes may not have been saved.", "场景已停止，最近的操作可能还没保存。"))
  }
  private func failure(_ description: String) {
    pendingVisit = nil
    if let soak { soak.fail(description); return }
    guard !closing, !quitting, !showingFailure else { return }
    showingFailure = true
    activity(false)
    #if SPACE_REVIEW
      print("Host failure:", description)
      NSApp.terminate(nil)
    #else
      let alert = NSAlert()
      alert.messageText = label("Cube Space couldn't open the scene", "魔方空间未能打开场景")
      alert.informativeText = description
      let retry = origin != nil
      if retry { alert.addButton(withTitle: label("Continue", "继续游玩")) }
      alert.addButton(withTitle: label("Quit", "退出"))
      alert.beginSheetModal(for: window) { answer in
        self.showingFailure = false
        guard !self.closing, !self.quitting else { return }
        if retry && answer == .alertFirstButtonReturn {
          guard self.origin != nil else {
            self.failure(URLError(.cannotConnectToHost).localizedDescription)
            return
          }
          self.openScene(self.basePath)
        } else {
          NSApp.terminate(nil)
        }
      }
    #endif
  }
}
