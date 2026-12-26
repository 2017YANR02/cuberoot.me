import Capacitor
import UIKit
import WebKit

/// React owns the back destination. UIKit only presents its last rendered frame.
@objc(BackPreviewPlugin)
final class BackPreviewPlugin: CAPPlugin, CAPBridgedPlugin, UIGestureRecognizerDelegate {
    let identifier = "BackPreviewPlugin"
    let jsName = "BackPreview"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise)]

    private var page = ""
    private var parent: String?
    private var scope = ""
    private var cacheable = false
    private var frames: [(key: String, view: UIView)] = []
    private var stage: UIView?
    private var front: UIView?
    private var preview: UIView?
    private var previewKey: String?
    private var waitingForPage = false
    private var settling = false
    private var captureTask: DispatchWorkItem?
    private var size: CGSize = .zero

    override func load() {
        guard let web = bridge?.webView else { return }
        let back = UIPanGestureRecognizer(target: self, action: #selector(pan(_:)))
        back.maximumNumberOfTouches = 1
        back.delegate = self
        back.delaysTouchesBegan = true
        web.addGestureRecognizer(back)
        web.scrollView.panGestureRecognizer.require(toFail: back)

        // Refresh the resting frame before a tap follows a link, including inside
        // cross-origin iframes. The observer never claims or delays a touch.
        let tap = BackPreviewTap { [weak self] in self?.capture() }
        web.addGestureRecognizer(tap)
        // Keep cached snapshots across brief app switches; evict only on memory pressure or layout/scope changes.
        NotificationCenter.default.addObserver(self, selector: #selector(clearFrames), name: UIApplication.didReceiveMemoryWarningNotification, object: nil)
    }

    deinit { NotificationCenter.default.removeObserver(self) }

    @objc func update(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let page = call.getString("page"), let scope = call.getString("scope") else { call.resolve(); return }
            if self.scope != scope { self.clearFrames() }
            self.scope = scope
            if self.page != page {
                if let stage = self.stage, self.waitingForPage, self.previewKey == page {
                    // Let WebKit present the React commit before uncovering it.
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.06) {
                        if self.stage === stage { self.reset() }
                    }
                } else {
                    self.reset()
                }
            }
            self.page = page
            self.parent = call.getString("parent")
            self.cacheable = call.getBool("cacheable") ?? false
            self.scheduleCapture()
            call.resolve()
        }
    }

    func layoutChanged() {
        guard let web = bridge?.webView, size != web.bounds.size else { return }
        clearFrames()
        size = web.bounds.size
        scheduleCapture()
    }

    private func scheduleCapture() {
        captureTask?.cancel()
        let task = DispatchWorkItem { [weak self] in self?.capture() }
        captureTask = task
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.35, execute: task)
    }

    private func capture() {
        guard cacheable, !page.isEmpty, preview == nil,
              let web = bridge?.webView, web.window != nil, web.bounds.width > 0,
              UIApplication.shared.applicationState == .active,
              let frame = web.scrollView.snapshotView(afterScreenUpdates: false) else { return }
        frames.removeAll { $0.key == page }
        frame.frame = web.scrollView.frame
        frame.isUserInteractionEnabled = false
        frame.accessibilityElementsHidden = true
        frames.append((page, frame))
        if frames.count > 6 { frames.removeFirst() }
    }

    @objc private func clearFrames() {
        captureTask?.cancel()
        reset()
        frames.removeAll()
    }

    func gestureRecognizer(_ recognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
        guard let web = bridge?.webView, bridge?.viewController?.presentedViewController == nil, !settling,
              parent != nil,
              // Native overlays (toolbars, segment rows, navigation) are siblings of the page content.
              let target = touch.view, target.isDescendant(of: web.scrollView) else { return false }
        return touch.location(in: web).x <= web.bounds.minX + 20
    }

    func gestureRecognizerShouldBegin(_ recognizer: UIGestureRecognizer) -> Bool {
        guard let pan = recognizer as? UIPanGestureRecognizer else { return false }
        let speed = pan.velocity(in: pan.view)
        return speed.x > abs(speed.y)
    }

    @objc private func pan(_ gesture: UIPanGestureRecognizer) {
        guard let web = bridge?.webView else { return }
        let width = max(1, web.bounds.width)
        let drag = gesture.translation(in: web)
        let offset = min(width, max(0, drag.x))
        switch gesture.state {
        case .began:
            guard !UIAccessibility.isReduceMotionEnabled, let parent,
                  let frame = frames.last(where: { $0.key == parent })?.view else { return }
            guard let outgoing = web.scrollView.snapshotView(afterScreenUpdates: false) else { return }
            let stage = UIView(frame: web.bounds)
            stage.backgroundColor = .systemBackground
            stage.clipsToBounds = true
            stage.accessibilityElementsHidden = true
            stage.isUserInteractionEnabled = false
            frame.frame = stage.bounds
            outgoing.frame = stage.bounds
            outgoing.layer.shadowPath = UIBezierPath(rect: outgoing.bounds).cgPath
            outgoing.layer.shadowOffset = CGSize(width: -2, height: 0)
            outgoing.layer.shadowRadius = 6
            outgoing.layer.shadowOpacity = 0.16
            stage.addSubview(frame)
            stage.addSubview(outgoing)
            // Above the toolbar and segment rows that HomeToolbar adds to the web view. Primary
            // navigation lives in the parent view, so it stays above this stage.
            web.addSubview(stage)
            self.stage = stage
            front = outgoing
            preview = frame
            previewKey = parent
            move(offset, width: width)
        case .changed:
            move(offset, width: width)
        case .ended:
            let speed = gesture.velocity(in: web).x
            let commit = bridge?.viewController?.presentedViewController == nil && drag.x > abs(drag.y) && speed >= 0
                && (drag.x >= min(96, width * 0.25) || (drag.x >= 32 && speed >= 550))
            finish(commit, offset: offset, speed: speed, width: width)
        case .cancelled, .failed:
            finish(false, offset: offset, speed: 0, width: width)
        default:
            break
        }
    }

    private func move(_ offset: CGFloat, width: CGFloat) {
        guard let preview, let front else { return }
        front.transform = CGAffineTransform(translationX: offset, y: 0)
        preview.transform = CGAffineTransform(translationX: (offset - width) * 0.28, y: 0)
    }

    private func finish(_ commit: Bool, offset: CGFloat, speed: CGFloat, width: CGFloat) {
        guard let stage else {
            if commit { bridge?.triggerWindowJSEvent(eventName: "cuberoot:edge-back") }
            return
        }
        settling = true
        let target = commit ? width : 0
        let duration = min(0.27, max(0.12, abs(target - offset) / max(abs(speed), width * 3)))
        UIView.animate(withDuration: duration, delay: 0, options: [.curveEaseOut, .beginFromCurrentState]) {
            self.move(target, width: width)
        } completion: { _ in
            guard self.stage === stage else { return }
            guard commit else { self.reset(); return }
            self.front?.removeFromSuperview()
            self.front = nil
            self.waitingForPage = true
            self.bridge?.triggerWindowJSEvent(eventName: "cuberoot:edge-back")
            // The embedded page may be offline or decline the navigation.
            DispatchQueue.main.asyncAfter(deadline: .now() + 1) {
                if self.stage === stage, self.waitingForPage { self.reset() }
            }
        }
    }

    private func reset() {
        if let preview {
            preview.layer.removeAllAnimations()
            preview.removeFromSuperview()
            preview.transform = .identity
            stage?.removeFromSuperview()
            stage = nil
            front = nil
        }
        preview = nil
        previewKey = nil
        settling = false
        waitingForPage = false
    }
}

private final class BackPreviewTap: UIGestureRecognizer {
    private let capture: () -> Void
    private var start: CGPoint?

    init(capture: @escaping () -> Void) {
        self.capture = capture
        super.init(target: nil, action: nil)
        cancelsTouchesInView = false
        delaysTouchesBegan = false
        delaysTouchesEnded = false
    }

    override func canPrevent(_ other: UIGestureRecognizer) -> Bool { false }
    override func canBePrevented(by other: UIGestureRecognizer) -> Bool { false }

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
        guard start == nil, touches.count == 1 else { state = .failed; return }
        start = touches.first?.location(in: view)
    }

    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
        guard let start, let point = touches.first?.location(in: view) else { return }
        if hypot(point.x - start.x, point.y - start.y) > 8 { state = .failed }
    }

    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) {
        if state == .possible { capture() }
        state = .failed
    }

    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) { state = .failed }
    override func reset() { super.reset(); start = nil }
}
