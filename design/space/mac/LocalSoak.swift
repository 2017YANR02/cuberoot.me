import AppKit
import Metal
import WebKit

// The signed app can exercise its own packaged world. The runner never
// supplies JS, a URL or a writable path. A normal launch installs no bridge.
@MainActor
final class LocalSoak: NSObject, WKScriptMessageHandlerWithReply {
  private var measuring = false

  static func requested() -> LocalSoak? {
    switch Array(CommandLine.arguments.dropFirst()) {
    case ["--space-soak"]: return LocalSoak(smoke: false)
    case ["--space-soak-smoke"]: return LocalSoak(smoke: true)
    default: return nil
    }
  }

  let start = "/zh/space?shanghai=northBund"
  private let smoke: Bool
  private var targetSeconds: Int {
    min(1079, max(900, Int(ProcessInfo.processInfo.environment["SPACE_SOAK_ACTIVE_SECONDS"] ?? "") ?? 900))
  }
  private var rain: Bool { smoke && ProcessInfo.processInfo.environment["SPACE_SOAK_RAIN"] == "1" }
  private weak var game: WKWebView?
  private var finished = false

  private init(smoke: Bool) { self.smoke = smoke }

  func prepare(_ config: WKWebViewConfiguration) throws {
    config.websiteDataStore = .nonPersistent()
    config.preferences.inactiveSchedulingPolicy = .none
    guard let script = Bundle.main.url(forResource: "soak", withExtension: "js") else {
      throw CocoaError(.fileNoSuchFile)
    }
    let source = try String(contentsOf: script, encoding: .utf8)
    // Only typed numeric and boolean options reach the signed test script.
    let targetMs = smoke ? 0 : targetSeconds * 1000
    config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "spaceSoak")
    config.userContentController.addUserScript(
      WKUserScript(
        source: "(\(source))(\(smoke), \(targetMs), \(rain))", injectionTime: .atDocumentStart, forMainFrameOnly: true))
  }

  func panel(_ rect: NSRect) -> NSPanel {
    let panel = NSPanel(
      contentRect: rect, styleMask: [.borderless, .nonactivatingPanel],
      backing: .buffered, defer: false)
    panel.hidesOnDeactivate = false
    panel.ignoresMouseEvents = true
    panel.hasShadow = false
    panel.isRestorable = false
    // A transient panel disappears during Exposé. Stay on the user's current
    // desktop, including eligible full-screen spaces and Stage Manager sets.
    panel.collectionBehavior = [.stationary, .ignoresCycle, .fullScreenAuxiliary,
                                .canJoinAllSpaces, .canJoinAllApplications]
    panel.animationBehavior = .none
    panel.becomesKeyOnlyIfNeeded = true
    panel.level = .floating
    panel.alphaValue = 0.02
    return panel
  }

  func show(_ window: NSWindow, _ view: WKWebView) {
    game = view
    // Keep a narrow strip in the visible display to avoid WebKit occlusion.
    // Never make the window key, activate this app, or send OS input.
    if let frame = NSScreen.main?.visibleFrame {
      window.setFrameOrigin(.init(x: frame.maxX - 12, y: frame.minY))
    }
    window.orderFrontRegardless()
    observeWindow(window)
    let gpu = MTLCreateSystemDefaultDevice()
    send(["event": "host", "smoke": smoke, "scale": window.backingScaleFactor,
          "systemGPU": gpu?.name ?? "unknown", "unifiedMemory": gpu?.hasUnifiedMemory ?? false,
          "lowPower": ProcessInfo.processInfo.isLowPowerModeEnabled,
          "os": ProcessInfo.processInfo.operatingSystemVersionString])
    // Braking, blocked input and transitions stay on the wall clock only.
    let timeout = rain ? 285 : smoke ? 210 : 180 + 17 * targetSeconds / 10
    DispatchQueue.main.asyncAfter(deadline: .now() + .seconds(timeout)) { [weak self] in
      self?.fail("Host timeout")
    }
  }

  // Report transitions as the window server delivers them, independently of
  // the page's sampling timer. Never reactivate, reorder or wake a lost panel.
  private func observeWindow(_ window: NSWindow) {
    let app = NotificationCenter.default
    let workspace = NSWorkspace.shared.notificationCenter
    let observe = #selector(windowChanged(_:))
    for name in [NSWindow.didChangeOcclusionStateNotification, NSWindow.didBecomeKeyNotification,
                 NSWindow.didChangeScreenNotification, NSWindow.didMiniaturizeNotification] {
      app.addObserver(self, selector: observe, name: name, object: window)
    }
    app.addObserver(self, selector: observe, name: NSApplication.didBecomeActiveNotification, object: NSApp)
    app.addObserver(self, selector: observe, name: NSApplication.didChangeScreenParametersNotification, object: NSApp)
    for name in [NSWorkspace.activeSpaceDidChangeNotification, NSWorkspace.sessionDidResignActiveNotification,
                 NSWorkspace.screensDidSleepNotification, NSWorkspace.willSleepNotification] {
      workspace.addObserver(self, selector: observe, name: name, object: nil)
    }
  }

  @objc private func windowChanged(_ notification: Notification) {
    guard !finished else { return }
    let name = notification.name
    let suspended = name == NSWorkspace.sessionDidResignActiveNotification ||
      name == NSWorkspace.screensDidSleepNotification || name == NSWorkspace.willSleepNotification
    if let reason = windowStatus(name.rawValue, suspended: suspended) { fail(reason) }
  }

  private func windowStatus(_ trigger: String, suspended: Bool = false) -> String? {
    guard let window = game?.window else { return "Missing test window" }
    let nativeVisible = window.occlusionState.contains(.visible)
    let visibleArea = NSScreen.screens.reduce(CGFloat.zero) { total, screen in
      let rect = window.frame.intersection(screen.frame)
      return total + (rect.isNull ? 0 : rect.width * rect.height)
    }
    // Keep only the same lock bit as the Node preflight. A missing flag
    // provides no evidence of an unlocked session.
    let session = CGSessionCopyCurrentDictionary() as? [String: Any]
    let locked = session?["CGSSessionScreenIsLocked"] as? Bool
    let tookFocus = NSApp.isActive || NSApp.keyWindow != nil || window.isKeyWindow
    var message: [String: Any] = [
      "event": "window-state", "trigger": trigger, "uptimeMs": ProcessInfo.processInfo.systemUptime * 1000,
      "visible": nativeVisible, "onScreenPointsSquared": visibleArea, "alpha": window.alphaValue,
      "keyWindow": window.isKeyWindow, "appActive": NSApp.isActive, "activeSpace": window.isOnActiveSpace,
      "measuring": measuring, "scale": window.backingScaleFactor, "inactive": !tookFocus,
    ]
    message["locked"] = locked
    send(message)
    if suspended || locked == true { return "Mac session locked, inactive or sleeping" }
    if tookFocus { return "Test window took focus" }
    if measuring && (!nativeVisible || !window.isVisible || window.isMiniaturized || visibleArea <= 0) {
      return "Test window lost visibility"
    }
    return nil
  }

  private func send(_ message: [String: Any]) {
    guard !finished, let data = try? JSONSerialization.data(withJSONObject: message) else { return }
    let output = FileHandle.standardOutput
    output.write(data)
    output.write(Data([10]))
  }

  func fail(_ message: String) {
    guard !finished else { return }
    send(["event": "failure", "reason": message])
    finished = true
    NSApp.terminate(nil)
  }

  func userContentController(
    _ userContentController: WKUserContentController, didReceive msg: WKScriptMessage,
    replyHandler: @escaping @MainActor @Sendable (Any?, String?) -> Void
  ) {
    guard !finished, let game, msg.webView === game, msg.frameInfo.isMainFrame,
      let url = game.url, url.host == "127.0.0.1", url.port == msg.frameInfo.securityOrigin.port,
      msg.frameInfo.securityOrigin.host == url.host, msg.frameInfo.securityOrigin.protocol == "http",
      var body = msg.body as? [String: Any], let event = body["event"] as? String
    else { replyHandler(nil, "Invalid play test message"); return }
    if event == "ready" { measuring = true }
    let window = game.window
    if event == "ready" || event == "done" || (measuring && event != "failure" &&
      (window?.occlusionState.contains(.visible) != true || NSApp.isActive || NSApp.keyWindow != nil)) {
      if let reason = windowStatus(event) {
        replyHandler(nil, reason)
        fail(reason)
        return
      }
    }
    body["visible"] = window?.occlusionState.contains(.visible) == true
    body["keyWindow"] = window?.isKeyWindow == true
    body["thermalState"] = ProcessInfo.processInfo.thermalState.rawValue
    switch event {
    case "capture":
      guard let id = body["name"] as? String, id.utf8.count <= 64 else {
        replyHandler(nil, "Invalid snapshot ID")
        return
      }
      let config = WKSnapshotConfiguration()
      // Keep moving checkpoints inexpensive. At rest use every Retina pixel
      // so a thumbnail resample cannot mask aliasing or clip small highlights.
      let fullSize = id.hasPrefix("night-") || id.hasPrefix("depth-") || id == "bridge-waibaiduPier"
      if !fullSize { config.snapshotWidth = 800 }
      game.takeSnapshot(with: config) { [weak self] image, error in
        guard let self, !self.finished else { replyHandler(nil, "Play test ended"); return }
        guard let tiff = image?.tiffRepresentation,
          let data = NSBitmapImageRep(data: tiff)?.representation(
            using: .jpeg, properties: [.compressionFactor: fullSize ? 0.98 : 0.9])
        else { replyHandler(nil, error?.localizedDescription ?? "Snapshot failed"); return }
        self.send(["event": "image", "name": id, "jpeg": data.base64EncodedString()])
        replyHandler(id, nil)
      }
    case "done", "failure":
      send(body)
      replyHandler(nil, nil)
      finished = true
      NSApp.terminate(nil)
    default:
      send(body)
      replyHandler(nil, nil)
    }
  }
}
