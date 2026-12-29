// This diagnostic bridge is excluded from local game builds.
#if SPACE_REVIEW
  import AppKit
  import WebKit
  @MainActor
  final class Review: NSObject, WKScriptMessageHandler {
    static let shared = Review()
    let env = ProcessInfo.processInfo.environment
    var start: String { env["ROUTE"] ?? "/zh/space?shanghai=northBund" }
    var out: URL { URL(fileURLWithPath: env["DEST"]!) }
    weak var game: WKWebView?
    func prepare(_ config: WKWebViewConfiguration) {
      config.userContentController.add(self, name: "review")
      let script = try! String(contentsOfFile: env["TRACE"]!, encoding: .utf8)
      config.userContentController.addUserScript(
        WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
      if env["STORE"] != "1" { config.websiteDataStore = .nonPersistent() }
      config.mediaTypesRequiringUserActionForPlayback = []
    }
    func show(_ window: NSWindow, _ view: WKWebView) {
      self.game = view
      view.isInspectable = false
      window.setContentSize(
        .init(width: Int(env["WIDTH"] ?? "1440")!, height: Int(env["HEIGHT"] ?? "900")!))
      window.setFrameOrigin(NSPoint(x: -5600, y: -1800))
      window.orderBack(nil)
      print("Review", window.frame, window.backingScaleFactor, window.occlusionState.rawValue)
      DispatchQueue.main.asyncAfter(deadline: .now() + Double(env["TIMEOUT"] ?? "60")!) {
        print("Timeout")
        NSApp.terminate(nil)
      }
    }
    func userContentController(
      _ userContentController: WKUserContentController, didReceive msg: WKScriptMessage
    ) {
      guard let s = msg.body as? String else { return }
      guard msg.frameInfo.isMainFrame, msg.webView === game else { return }
      if s == "inactive" {
        NSApp.delegate?.applicationDidResignActive?(
          Notification(name: NSApplication.didResignActiveNotification))
      } else if s == "active" {
        NSApp.delegate?.applicationDidBecomeActive?(
          Notification(name: NSApplication.didBecomeActiveNotification))
      } else if s == "done" {
        NSApp.terminate(nil)
      } else if s.hasPrefix("visit:"),
        let menu = NSApp.mainMenu?.items.first(where: {
          $0.submenu?.items.contains(where: { $0.keyEquivalent == "3" }) == true
        })?.submenu
      {
        let key = String(s.dropFirst(6))
        if let idx = menu.items.firstIndex(where: { $0.keyEquivalent == key }) {
          menu.performActionForItem(at: idx)
        }
      } else if s.hasPrefix("shot:") {
        let name = String(s.dropFirst(5))
        guard name.range(of: "^[A-Za-z0-9_-]{1,80}$", options: .regularExpression) != nil else {
          return
        }
        game?.takeSnapshot(with: nil) { image, error in
          if let tiff = image?.tiffRepresentation,
            let data = NSBitmapImageRep(data: tiff)?.representation(
              using: .jpeg, properties: [.compressionFactor: 0.96])
          {
            try? data.write(to: self.out.appendingPathComponent(name + ".jpg"))
            print("Saved", name, data.count)
          } else {
            print("No image", error as Any)
          }
          self.game?.evaluateJavaScript("window.onshot && window.onshot()")
        }
      } else if s.hasPrefix("data:") {
        try? String(s.dropFirst(5)).write(
          to: out.appendingPathComponent("measure.json"), atomically: true, encoding: .utf8)
      } else {
        print(s.prefix(400))
      }
      fflush(stdout)
    }
  }
#endif
