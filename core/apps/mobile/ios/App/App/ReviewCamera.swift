import AVFoundation
import AudioToolbox
import CoreImage
import Photos
import UIKit
import WebKit

struct ReviewCameraChoice {
    let height: Int
    let resolutionLabel: String
    let rate: Int
    let device: AVCaptureDevice
    let format: AVCaptureDevice.Format
    let fallbackOnly: Bool
}

/// Only the timer review frame may request capture or read its temporary movie.
final class ReviewCamera: NSObject, WKScriptMessageHandlerWithReply {
    weak var presenter: UIViewController?
    private var active = false
    private weak var splitCamera: ReviewCaptureController?
    private var picker: AnyObject?
    private let directory = FileManager.default.temporaryDirectory.appendingPathComponent("review-camera", isDirectory: true)
    // WebKit may retain the selected file for the lifetime of the web view.
    private static var cleaned = false

    init(_ presenter: UIViewController) {
        self.presenter = presenter
        super.init()
        if !Self.cleaned {
            try? FileManager.default.removeItem(at: directory)
            Self.cleaned = true
        }
    }

    // The 15 Pro Max exposes slow-motion formats through AVFoundation as well.
    // Its standard Video mode tops out at 60 fps (Apple technical specs 111828).
    private static let slowMotionOnlyAbove60: Bool = {
        var system = utsname()
        uname(&system)
        return withUnsafeBytes(of: &system.machine) {
            String(decoding: $0.prefix { $0 != 0 }, as: UTF8.self) == "iPhone16,2"
        }
    }()

    static func cameras(front: Bool) -> [AVCaptureDevice] {
        let types: [AVCaptureDevice.DeviceType] = front ? [.builtInWideAngleCamera] :
            [.builtInTripleCamera, .builtInDualWideCamera, .builtInDualCamera, .builtInWideAngleCamera]
        return types.compactMap { AVCaptureDevice.default($0, for: .video, position: front ? .front : .back) }
    }

    static func format(_ device: AVCaptureDevice, height: Int, rate: Int) -> AVCaptureDevice.Format? {
        if rate > 60 && slowMotionOnlyAbove60 { return nil }
        let matches = device.formats.filter { format in
            let size = CMVideoFormatDescriptionGetDimensions(format.formatDescription)
            guard !format.unsupportedCaptureOutputClasses.contains(where: {
                $0 == AVCaptureMovieFileOutput.self || $0 == AVCaptureVideoDataOutput.self
            }) else { return false }
            return size.height == height && Int64(size.width) * 9 == Int64(size.height) * 16
                && format.videoSupportedFrameRateRanges.contains { $0.minFrameRate <= Double(rate) && $0.maxFrameRate >= Double(rate) }
        }
        if #available(iOS 16, *), let nativeCrop = matches.first(where: { !$0.secondaryNativeResolutionZoomFactors.isEmpty }) {
            return nativeCrop
        }
        return matches.first
    }

    // Keep the source alive until Photos finishes importing the original movie.
    static func saveRecording(_ url: URL, from presenter: UIViewController, completion: @escaping () -> Void) {
        func complete(_ saved: Bool) {
            DispatchQueue.main.async {
                guard !saved, presenter.viewIfLoaded?.window != nil else { completion(); return }
                let alert = UIAlertController(title: NSLocalizedString("Video was not saved to Photos", comment: ""),
                                              message: nil, preferredStyle: .alert)
                alert.addAction(UIAlertAction(title: NSLocalizedString("Share video", comment: ""), style: .default) { _ in
                    let share = UIActivityViewController(activityItems: [url], applicationActivities: nil)
                    share.popoverPresentationController?.sourceView = presenter.view
                    share.popoverPresentationController?.sourceRect = CGRect(origin: CGPoint(x: presenter.view.bounds.midX, y: presenter.view.bounds.midY), size: .zero)
                    share.completionWithItemsHandler = { _, _, _, _ in completion() }
                    presenter.present(share, animated: true)
                })
                alert.addAction(UIAlertAction(title: NSLocalizedString("Continue to review", comment: ""), style: .cancel) { _ in completion() })
                presenter.present(alert, animated: true)
            }
        }
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
            guard status == .authorized || status == .limited else { complete(false); return }
            PHPhotoLibrary.shared().performChanges({
                PHAssetCreationRequest.forAsset().addResource(with: .video, fileURL: url, options: nil)
            }, completionHandler: { success, _ in complete(success) })
        }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler reply: @escaping (Any?, String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        var trusted = origin.protocol == "https" && origin.host == "cuberoot.me" && [0, 443].contains(origin.port)
        #if DEBUG
        trusted = trusted || (origin.protocol == "http" && origin.host == "127.0.0.1" && origin.port == 3000)
        #endif
        guard trusted, !message.frameInfo.isMainFrame,
              let path = message.frameInfo.request.url?.path, ["/zh/timer", "/en/timer", "/timer"].contains(path),
              let body = message.body as? [String: Any], let action = body["action"] as? String else {
            reply(nil, "Unavailable"); return
        }
        guard #available(iOS 18.4, *), let web = message.webView else { reply(nil, "Unavailable"); return }
        if action == "previewWindow" {
            let values = body["bounds"] as? [String: CGFloat]
            if let x = values?["x"], let y = values?["y"], let w = values?["width"], let h = values?["height"],
               [x, y, w, h].allSatisfy({ $0.isFinite }), w > 0, h > 0 {
                splitCamera?.previewWindow = CGRect(x: x, y: y, width: w, height: h)
            } else {
                splitCamera?.previewWindow = nil
            }
            reply(nil, nil)
            return
        }
        let front = body["front"] as? Bool == true
        let devices = Self.cameras(front: front)
        if action == "formats" {
            var pairs: [String] = []
            if let heights = body["heights"] as? [Int], let rates = body["rates"] as? [Int] {
                for height in heights.prefix(32) {
                    for rate in rates.prefix(32) where devices.contains(where: { Self.format($0, height: height, rate: rate) != nil }) {
                        pairs.append("\(height)/\(rate)")
                    }
                }
            }
            reply(pairs, nil); return
        }
        guard action == "record", !active, let presenter, presenter.presentedViewController == nil,
              AVCaptureDevice.authorizationStatus(for: .video) == .authorized,
              let height = body["height"] as? Int, height > 0,
              let rate = body["rate"] as? Int, rate > 0,
              let device = devices.first(where: { Self.format($0, height: height, rate: rate) != nil }),
              let format = Self.format(device, height: height, rate: rate) else {
            reply(nil, "Recording format unavailable"); return
        }
        active = true
        let id = UUID().uuidString
        do { try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true) }
        catch { active = false; reply(nil, error.localizedDescription); return }
        let url = directory.appendingPathComponent("CubeRoot-" + id + ".mov")
        let picker = ReviewFilePicker(web: web, frame: message.frameInfo)
        self.picker = picker
        picker.open = { [weak self] completion in
            let camera = ReviewCaptureController(device: device, format: format, rate: rate, url: url)
            let split = body["splitReview"] as? Bool == true
            if split {
                camera.sendFrame = { jpeg, timestamp, movieClock, completed in
                    web.callAsyncJavaScript("await window.cubeRootReviewFrame?.(jpeg, timestamp, movieClock)",
                                            arguments: ["jpeg": jpeg, "timestamp": timestamp, "movieClock": movieClock],
                                            in: message.frameInfo, in: .page) { _ in completed() }
                }
            }
            camera.finished = { [weak camera] error in
                let complete = {
                    self?.active = false
                    self?.picker = nil
                    if let error {
                        try? FileManager.default.removeItem(at: url)
                        completion(nil)
                        reply(nil, error.localizedDescription)
                    } else {
                        completion([url])
                        if split && body["recordingWindow"] as? Bool == true, let start = camera?.recordingStartedAt {
                            reply(["duration": camera?.movieSeconds ?? 0, "recordingStartedAt": start], nil)
                        } else {
                            reply(split ? camera?.movieSeconds ?? 0 : true as Any, nil)
                        }
                    }
                }
                if split {
                    camera?.willMove(toParent: nil)
                    camera?.view.removeFromSuperview()
                    camera?.removeFromParent()
                    complete()
                } else { camera?.dismiss(animated: false, completion: complete) }
            }
            if split {
                self?.splitCamera = camera
                presenter.addChild(camera)
                camera.view.frame = presenter.view.bounds
                camera.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
                presenter.view.addSubview(camera.view)
                camera.didMove(toParent: presenter)
                camera.view.layoutIfNeeded()
                camera.startCapture()
            } else {
                camera.modalPresentationStyle = .overFullScreen
                presenter.present(camera, animated: false)
            }
        }
        picker.failed = { [weak self] in
            self?.picker = nil
            self?.active = false
            reply(nil, "Could not open video capture")
        }
        picker.begin()
    }
}

/// Supply the original file to an HTML file input, the same handoff WebKit uses
/// for its camera picker. Other delegate methods and unrelated pickers keep
/// their usual implementation. The override lasts only until the input opens.
@available(iOS 18.4, *)
private final class ReviewFilePicker: NSObject, WKUIDelegate {
    let web: WKWebView
    let frame: WKFrameInfo
    let original: WKUIDelegate?
    var open: ((@escaping ([URL]?) -> Void) -> Void)?
    var failed: (() -> Void)?

    init(web: WKWebView, frame: WKFrameInfo) {
        self.web = web; self.frame = frame; self.original = web.uiDelegate
    }
    func begin() {
        web.uiDelegate = self
        web.callAsyncJavaScript("document.querySelector('input[data-native-review-file]').click()",
                                arguments: [:], in: frame, in: .page) { [weak self] result in
            if case .failure = result { self?.abort() }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in self?.abort() }
    }
    private func abort() {
        guard web.uiDelegate === self else { return }
        web.uiDelegate = original
        failed?()
    }
    override func responds(to selector: Selector!) -> Bool {
        super.responds(to: selector) || original?.responds(to: selector) == true
    }
    override func forwardingTarget(for selector: Selector!) -> Any? {
        original?.responds(to: selector) == true ? original : super.forwardingTarget(for: selector)
    }
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame source: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        guard let open, source.request.url == frame.request.url, source.isMainFrame == frame.isMainFrame else {
            completionHandler(nil); abort(); return
        }
        web.uiDelegate = original
        open(completionHandler)
    }
}

// Only the viewfinder receives native touches. The adjacent WKWebView keeps
// handling scrolling and notation controls while the original movie is written.
private final class ReviewCaptureSurface: UIView {
    let cameraPane = UIView()
    var previewHole = CGRect.null
    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        guard cameraPane.frame.contains(point), !previewHole.contains(point) else { return nil }
        return super.hitTest(point, with: event)
    }
}

private final class ReviewZoomButton: UIButton {
    private let circle = UIView()
    let caption = UILabel()

    override init(frame: CGRect) {
        super.init(frame: frame)
        circle.bounds.size = CGSize(width: 38, height: 38)
        circle.layer.cornerRadius = circle.bounds.width / 2
        circle.backgroundColor = UIColor.black.withAlphaComponent(0.5)
        circle.isUserInteractionEnabled = false
        circle.alpha = 0
        insertSubview(circle, at: 0)
        caption.frame = bounds
        caption.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        caption.textAlignment = .center
        caption.font = .systemFont(ofSize: 14, weight: .regular)
        caption.isAccessibilityElement = false
        caption.layer.shadowOpacity = 0.6
        caption.layer.shadowRadius = 2
        caption.layer.shadowOffset = .zero
        addSubview(caption)
    }

    required init?(coder: NSCoder) { nil }

    override func layoutSubviews() {
        super.layoutSubviews()
        circle.center = CGPoint(x: bounds.midX, y: bounds.midY)
    }

    func showCircle(_ selected: Bool, animated: Bool) {
        let alpha: CGFloat = selected ? 1 : 0
        guard animated else {
            circle.layer.removeAllAnimations()
            circle.alpha = alpha
            return
        }
        guard circle.alpha != alpha else { return }
        UIView.animate(withDuration: selected ? 0.26 : 0.16, delay: selected ? 0.025 : 0,
                       options: [.beginFromCurrentState, .allowUserInteraction, .curveEaseInOut]) {
            self.circle.alpha = alpha
        }
    }
}

final class ReviewCaptureController: UIViewController, AVCaptureFileOutputRecordingDelegate, AVCaptureVideoDataOutputSampleBufferDelegate {
    var previewWindow: CGRect? {
        didSet { if isViewLoaded { updatePreviewHole() } }
    }
    private let previewMask = CAShapeLayer()
    private func updatePreviewHole() {
        let pane = surface.cameraPane
        guard let rect = previewWindow else {
            surface.previewHole = .null
            pane.layer.mask = nil
            return
        }
        let size = surface.bounds.size
        let hole = CGRect(x: rect.minX * size.width, y: rect.minY * size.height,
                          width: rect.width * size.width, height: rect.height * size.height).intersection(pane.frame)
        surface.previewHole = hole
        guard !hole.isNull else { pane.layer.mask = nil; return }
        let path = UIBezierPath(rect: pane.bounds)
        path.append(UIBezierPath(rect: surface.convert(hole, to: pane)))
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        previewMask.frame = pane.bounds
        previewMask.fillRule = .evenOdd
        previewMask.path = path.cgPath
        pane.layer.mask = previewMask
        CATransaction.commit()
    }

    var manualShutter = false
    var onStopShutter: ((UIView) -> Void)?
    var analyzePixel: ((CVPixelBuffer, Double) -> Void)?
    var includeAudio = false
    var sourceLabels: [String: String] = [:]
    var scrambleAvailable = false
    var useScramble = false
    private(set) var requestedLibrary = false
    private let sourceBar = UIStackView()
    private var sourceBarAvailableWidth: CGFloat?
    private let album = UIButton(type: .system)

    private func configureSourceBar() {
        guard let label = sourceLabels["scramble"], let library = sourceLabels["library"] else { return }
        let toggle = UISwitch()
        toggle.isOn = useScramble && scrambleAvailable
        toggle.isEnabled = scrambleAvailable
        toggle.accessibilityLabel = label
        toggle.addAction(UIAction { [weak self, weak toggle] _ in self?.useScramble = toggle?.isOn == true }, for: .valueChanged)
        let caption = UILabel()
        caption.text = label
        caption.font = .systemFont(ofSize: 14, weight: .semibold)
        caption.textColor = .white
        caption.numberOfLines = 2
        caption.textAlignment = .center
        sourceBar.axis = .horizontal
        sourceBar.spacing = 8
        sourceBar.alignment = .center
        sourceBar.overrideUserInterfaceStyle = .dark
        sourceBar.addArrangedSubview(caption)
        sourceBar.addArrangedSubview(toggle)
        sourceBar.layer.shadowOpacity = 0.75
        sourceBar.layer.shadowRadius = 2
        sourceBar.layer.shadowOffset = .zero
        surface.cameraPane.addSubview(sourceBar)
        album.setImage(UIImage(systemName: "photo.on.rectangle"), for: .normal)
        album.tintColor = .white
        album.backgroundColor = UIColor.black.withAlphaComponent(0.45)
        album.layer.cornerRadius = 22
        album.accessibilityLabel = library
        album.addAction(UIAction { [weak self] _ in
            guard let self, !self.requestedLibrary, !self.movie.isRecording else { return }
            self.requestedLibrary = true
            self.cancelCapture()
        }, for: .touchUpInside)
        surface.cameraPane.addSubview(album)
    }
    private let cancelButton = UIButton(type: .system)
    var sendFrame: ((String, Double, Bool, @escaping () -> Void) -> Void)?
    private(set) var movieSeconds = 0.0
    private(set) var recordingStartedAt: Double?
    private let samples = AVCaptureVideoDataOutput()
    private let sampleQueue = DispatchQueue(label: "me.cuberoot.camera.analysis", qos: .utility)
    private let context = CIContext(options: [.cacheIntermediates: false])
    private let rgb = CGColorSpace(name: CGColorSpace.sRGB)!
    private let surface = ReviewCaptureSurface()
    private var framePending = false
    private var movieStartPTS: Double?
    private var firstSample: Double?
    private var firstMovieTime = 0.0
    private var lastSample = -Double.infinity
    private var lastAnalysisBucket = -1
    private var started = false
    // Keep the recording intent through file finalization, when isRecording can already be false.
    private var recordingRequested = false
    private var endingForBackground = false
    private var device: AVCaptureDevice
    private let format: AVCaptureDevice.Format
    private(set) var recordingFormat: (height: Int, rate: Int)
    private let url: URL
    private let session = AVCaptureSession()
    private let movie = AVCaptureMovieFileOutput()
    private let queue = DispatchQueue(label: "me.cuberoot.camera.record")
    private let formatButton = UIButton(type: .system)
    private let formatBackdrop = UIControl()
    private var formatPanel: ReviewCameraFormatPanel?
    private var formatOpen = false

    func configureFormats(_ choices: [ReviewCameraChoice], active: ReviewCameraChoice, labels: [String: String]) {
        let panel = ReviewCameraFormatPanel(choices: choices, active: active, labels: labels)
        formatPanel = panel
        panel.isHidden = true
        panel.didClose = { [weak self] in self?.setFormatOpen(false) }
        panel.didSelect = { [weak self] choice in self?.selectFormat(choice) }
        formatButton.tintColor = .white
        formatButton.accessibilityLabel = labels["title"]
        formatButton.titleLabel?.numberOfLines = 2
        formatButton.titleLabel?.textAlignment = .center
        formatButton.addAction(UIAction { [weak self] _ in
            guard let self else { return }
            self.setFormatOpen(!self.formatOpen)
        }, for: .touchUpInside)
        updateFormatTitle(active)
    }

    private func updateFormatTitle(_ active: ReviewCameraChoice) {
        let title = NSMutableAttributedString(string: active.resolutionLabel, attributes: [
            .font: UIFont.systemFont(ofSize: 15, weight: .medium), .foregroundColor: UIColor.white
        ])
        title.append(NSAttributedString(string: "\n" + String(active.rate), attributes: [
            .font: UIFont.monospacedDigitSystemFont(ofSize: 9, weight: .medium), .foregroundColor: UIColor.white
        ]))
        formatButton.setAttributedTitle(title, for: .normal)
        formatButton.accessibilityValue = "\(active.resolutionLabel), \(active.rate) fps"
    }

    private func setFormatOpen(_ open: Bool, startingRecording: Bool = false) {
        guard let panel = formatPanel else { return }
        view.layoutIfNeeded()
        formatOpen = open
        focus.isHidden = open
        formatBackdrop.isHidden = !open
        zoomStack.isHidden = open || zoomRange.lowerBound == zoomRange.upperBound || zoomButtons.isEmpty
        sourceBar.isHidden = open || startingRecording
        album.isHidden = open || startingRecording
        panel.isHidden = false
        panel.accessibilityElementsHidden = !open
        cancelButton.isUserInteractionEnabled = !open && !startingRecording
        formatButton.isUserInteractionEnabled = !startingRecording
        let duration = UIAccessibility.isReduceMotionEnabled ? 0 : (open ? 0.32 : 0.25)
        view.setNeedsLayout()
        UIView.animate(withDuration: duration, delay: 0, usingSpringWithDamping: 1, initialSpringVelocity: 0,
                       options: [.beginFromCurrentState, .allowUserInteraction]) {
            self.view.layoutIfNeeded()
            self.cancelButton.alpha = open || startingRecording ? 0 : 1
            self.formatButton.alpha = startingRecording ? 0 : 1
        } completion: { finished in
            guard finished, self.formatOpen == open else { return }
            panel.isHidden = !open
            if !startingRecording {
                UIAccessibility.post(notification: .layoutChanged, argument: open ? panel : self.formatButton)
            }
        }
    }

    private let focus = ReviewCameraFocus()
    // Capture queue only. Ignore callbacks from a previous selection, format or session.
    private var focusGeneration = 0

    private func installFocus() {
        surface.cameraPane.addSubview(focus)
        focus.selectPoint = { [weak self] location, hold in
            guard let self, !self.formatOpen, self.shutter.isEnabled else { return }
            let point = self.preview.captureDevicePointConverted(fromLayerPoint: location)
            guard (0...1).contains(point.x), (0...1).contains(point.y),
                  self.preview.layerRectConverted(fromMetadataOutputRect: CGRect(x: 0, y: 0, width: 1, height: 1)).contains(location)
            else { return }
            self.queue.async { self.meter(at: point, hold: hold) }
        }
        focus.changeBias = { [weak self] value in
            guard let self else { return }
            self.queue.async {
                guard self.session.isRunning, (try? self.device.lockForConfiguration()) != nil else { return }
                defer { self.device.unlockForConfiguration() }
                let bias = min(self.device.maxExposureTargetBias, max(self.device.minExposureTargetBias, value))
                self.device.setExposureTargetBias(bias, completionHandler: nil)
            }
        }
        NotificationCenter.default.addObserver(self, selector: #selector(subjectChanged),
            name: AVCaptureDevice.subjectAreaDidChangeNotification, object: nil)
    }

    @objc private func subjectChanged(_ note: Notification) {
        guard let source = note.object as? AVCaptureDevice else { return }
        queue.async {
            guard self.device === source, self.session.isRunning, source.isSubjectAreaChangeMonitoringEnabled,
                  (try? source.lockForConfiguration()) != nil else { return }
            defer { source.unlockForConfiguration() }
            self.resetMetering()
        }
    }

    // Called with the device configuration lock held.
    private func resetMetering() {
        focusGeneration += 1
        let center = CGPoint(x: 0.5, y: 0.5)
        device.isSubjectAreaChangeMonitoringEnabled = false
        if device.isFocusPointOfInterestSupported { device.focusPointOfInterest = center }
        if device.isFocusModeSupported(.continuousAutoFocus) { device.focusMode = .continuousAutoFocus }
        if device.isExposurePointOfInterestSupported { device.exposurePointOfInterest = center }
        if device.isExposureModeSupported(.continuousAutoExposure) { device.exposureMode = .continuousAutoExposure }
        if device.exposureTargetBias != 0 { device.setExposureTargetBias(0, completionHandler: nil) }
        DispatchQueue.main.async { self.focus.clear() }
    }

    private func meter(at point: CGPoint, hold: Bool) {
        guard session.isRunning, (try? device.lockForConfiguration()) != nil else { return }
        defer { device.unlockForConfiguration() }
        let canFocus = device.isFocusPointOfInterestSupported && device.isFocusModeSupported(.continuousAutoFocus)
        let canExpose = device.isExposurePointOfInterestSupported && device.isExposureModeSupported(.continuousAutoExposure)
        guard canFocus || canExpose else { return }
        let lock = hold && canFocus && canExpose && device.isFocusModeSupported(.locked)
            && device.isExposureModeSupported(.locked)
        focusGeneration += 1
        device.isSubjectAreaChangeMonitoringEnabled = !lock
        if canFocus {
            device.focusPointOfInterest = point
            device.focusMode = lock && device.isFocusModeSupported(.autoFocus) ? .autoFocus : .continuousAutoFocus
        }
        if canExpose {
            device.exposurePointOfInterest = point
            device.exposureMode = lock && device.isExposureModeSupported(.autoExpose) ? .autoExpose : .continuousAutoExposure
            device.setExposureTargetBias(0, completionHandler: nil)
        }
        let range: ClosedRange<Float> = canExpose
            ? max(-3, device.minExposureTargetBias)...min(3, device.maxExposureTargetBias) : 0...0
        DispatchQueue.main.async {
            self.focus.show(point, at: self.preview.layerPointConverted(fromCaptureDevicePoint: point), range: range)
        }
        // The two one-shot modes transition to locked independently after metering.
        if lock { confirmLock(focusGeneration, remaining: 40) }
    }

    private func confirmLock(_ generation: Int, remaining: Int) {
        queue.asyncAfter(deadline: .now() + 0.08) {
            guard self.focusGeneration == generation, self.session.isRunning else { return }
            // Some formats only have continuous metering. Allow several frames for the
            // new point to take effect and lock those channels when they settle.
            if remaining <= 36, !self.device.isAdjustingFocus, !self.device.isAdjustingExposure,
               self.device.focusMode == .continuousAutoFocus || self.device.exposureMode == .continuousAutoExposure,
               (try? self.device.lockForConfiguration()) != nil {
                if self.device.focusMode == .continuousAutoFocus { self.device.focusMode = .locked }
                if self.device.exposureMode == .continuousAutoExposure { self.device.exposureMode = .locked }
                self.device.unlockForConfiguration()
            }
            if self.device.focusMode == .locked && self.device.exposureMode == .locked {
                DispatchQueue.main.async { self.focus.confirmLock() }
            } else if remaining > 0 {
                self.confirmLock(generation, remaining: remaining - 1)
            } else if (try? self.device.lockForConfiguration()) != nil {
                self.resetMetering()
                self.device.unlockForConfiguration()
            }
        }
    }

    private var displayZoom: CGFloat = 1  // Accessed only on the capture queue.
    private let zoomStack = UIStackView()
    private var zoomButtons: [ReviewZoomButton] = []
    private var zoomStops: [CGFloat] = []
    private var selectedZoom: CGFloat = 1
    private var zoomRange: ClosedRange<CGFloat> = 1...1
    private var pendingZoomScale: CGFloat?
    private var applyingGestureZoom = false
    private var zoomTransition = 0
    private static let zoomPitch: CGFloat = 39
    private static let zoomDuration: TimeInterval = 0.26

    @objc private func pinchToZoom(_ gesture: UIPinchGestureRecognizer) {
        updateGestureZoom(gesture, scale: gesture.scale)
        gesture.scale = 1
    }

    @objc private func dragToZoom(_ gesture: UIPanGestureRecognizer) {
        let translation = gesture.translation(in: surface.cameraPane)
        let distance = zoomStack.axis == .vertical ? translation.y : -translation.x
        updateGestureZoom(gesture, scale: exp2(distance / (2 * Self.zoomPitch)))
        gesture.setTranslation(.zero, in: surface.cameraPane)
    }

    private func updateGestureZoom(_ gesture: UIGestureRecognizer, scale: CGFloat) {
        guard !formatOpen, zoomRange.lowerBound < zoomRange.upperBound, scale.isFinite, scale > 0 else { return }
        switch gesture.state {
        case .began:
            zoomTransition += 1
            pendingZoomScale = scale
        case .changed, .ended:
            pendingZoomScale = (pendingZoomScale ?? 1) * scale
        default:
            return
        }
        applyGestureZoom()
    }

    private func applyGestureZoom() {
        guard !applyingGestureZoom, let scale = pendingZoomScale else { return }
        pendingZoomScale = nil
        applyingGestureZoom = true
        let generation = zoomTransition
        queue.async {
            if self.session.isRunning { try? self.setZoom { $0 * scale } }
            let actual = self.displayZoom
            DispatchQueue.main.async {
                self.applyingGestureZoom = false
                if generation == self.zoomTransition { self.selectZoom(actual, animated: !UIAccessibility.isReduceMotionEnabled) }
                self.applyGestureZoom()
            }
        }
    }

    // The capture queue owns the zoom for the preview, recording and analysis outputs.
    private func setZoom(animated: Bool = false, target: (CGFloat) -> CGFloat) throws {
        try device.lockForConfiguration()
        defer { device.unlockForConfiguration() }
        let multiplier = zoomMultiplier
        let current = device.videoZoomFactor
        let factor = min(device.maxAvailableVideoZoomFactor,
                         max(device.minAvailableVideoZoomFactor, target(current * multiplier) / multiplier))
        if animated && factor != current {
            let rate = abs(log2(factor / current)) / Self.zoomDuration
            device.ramp(toVideoZoomFactor: factor, withRate: Float(rate))
        } else {
            device.videoZoomFactor = factor
        }
        displayZoom = factor * multiplier
    }

    private func changeZoom(to value: CGFloat) {
        guard applyingGestureZoom || value != selectedZoom else { return }
        pendingZoomScale = nil
        zoomTransition += 1
        let generation = zoomTransition
        let animated = !UIAccessibility.isReduceMotionEnabled
        selectZoom(value, animated: animated)
        queue.async {
            if self.session.isRunning { try? self.setZoom(animated: animated) { _ in value } }
            let actual = self.displayZoom
            DispatchQueue.main.async {
                if generation == self.zoomTransition && self.selectedZoom != actual {
                    self.selectZoom(actual, animated: false)
                }
            }
        }
    }

    private var zoomMultiplier: CGFloat {
        if #available(iOS 18, *) { return device.displayVideoZoomFactorMultiplier }
        if let wide = device.constituentDevices.firstIndex(where: { $0.deviceType == .builtInWideAngleCamera }),
           wide > 0, wide <= device.virtualDeviceSwitchOverVideoZoomFactors.count {
            return 1 / CGFloat(device.virtualDeviceSwitchOverVideoZoomFactors[wide - 1].doubleValue)
        }
        return 1
    }

    private func applyFormat(_ format: AVCaptureDevice.Format, rate: Int) throws {
        try device.lockForConfiguration()
        defer { device.unlockForConfiguration() }
        device.activeFormat = format
        resetMetering()
        let duration = CMTime(value: 1, timescale: Int32(rate))
        device.activeVideoMinFrameDuration = duration
        device.activeVideoMaxFrameDuration = duration
        device.videoZoomFactor = min(device.maxAvailableVideoZoomFactor, max(device.minAvailableVideoZoomFactor, displayZoom / zoomMultiplier))
    }

    // Preview, movie and reconstruction samples all use the same camera zoom.
    private func refreshZoomControls() {
        let scale = zoomMultiplier
        let range = device.minAvailableVideoZoomFactor...device.maxAvailableVideoZoomFactor
        var factors = [CGFloat(1), 1 / scale] + device.virtualDeviceSwitchOverVideoZoomFactors.map { CGFloat($0.doubleValue) }
        if #available(iOS 16, *) { factors += device.activeFormat.secondaryNativeResolutionZoomFactors }
        let stops = Set(factors.filter(range.contains).map { ($0 * scale * 100).rounded() / 100 }).sorted()
        displayZoom = device.videoZoomFactor * scale
        let active = displayZoom
        let displayRange = (range.lowerBound * scale)...(range.upperBound * scale)
        DispatchQueue.main.async { self.showZoomControls(stops, selected: active, range: displayRange) }
    }

    private var activeZoomButton: Int? {
        zoomStops.indices.min { abs(zoomStops[$0] - selectedZoom) < abs(zoomStops[$1] - selectedZoom) }
    }

    private func showZoomControls(_ stops: [CGFloat], selected: CGFloat, range: ClosedRange<CGFloat>) {
        zoomRange = range
        selectedZoom = selected
        if stops != zoomStops {
            zoomStops = stops
            zoomButtons.forEach { $0.removeFromSuperview() }
            zoomButtons = stops.map { value in
                let button = ReviewZoomButton(frame: .zero)
                button.addAction(UIAction { [weak self] _ in self?.changeZoom(to: value) }, for: .touchUpInside)
                zoomStack.addArrangedSubview(button)
                return button
            }
        }
        zoomStack.layer.removeAnimation(forKey: "position")
        updateZoomButtons()
        updateZoomCircles(animated: false)
        zoomStack.isHidden = stops.isEmpty || range.lowerBound == range.upperBound || formatOpen
        view.setNeedsLayout()
    }

    private func selectZoom(_ value: CGFloat, animated: Bool) {
        let previous = activeZoomButton
        selectedZoom = value
        updateZoomButtons()
        guard previous != activeZoomButton else { return }
        updateZoomCircles(animated: animated)
        let from = zoomStack.layer.presentation()?.position ?? zoomStack.center
        view.setNeedsLayout()
        view.layoutIfNeeded()
        // Only the strip travels. Rendering a new title must never interpolate its bounds.
        if animated {
            let slide = CABasicAnimation(keyPath: "position")
            slide.fromValue = from
            slide.toValue = zoomStack.center
            slide.beginTime = zoomStack.layer.convertTime(CACurrentMediaTime(), from: nil) + 0.035
            slide.duration = 0.29
            slide.timingFunction = CAMediaTimingFunction(name: .easeInEaseOut)
            slide.fillMode = .backwards
            zoomStack.layer.add(slide, forKey: "position")
        } else { zoomStack.layer.removeAnimation(forKey: "position") }
    }

    private func updateZoomCircles(animated: Bool) {
        let active = activeZoomButton
        for (index, button) in zoomButtons.enumerated() {
            button.showCircle(index == active, animated: animated)
        }
    }

    private func updateZoomButtons() {
        let activeIndex = activeZoomButton
        for (index, button) in zoomButtons.enumerated() {
            let value = zoomStops[index]
            let active = index == activeIndex
            let number = Double(active ? selectedZoom : value).formatted(.number.precision(.fractionLength(0...(active ? 1 : 2))))
            button.accessibilityValue = active ? number + "×" : nil
            button.accessibilityLabel = Double(value).formatted(.number.precision(.fractionLength(0...2))) + "×"
            button.accessibilityTraits = active ? [.button, .selected] : .button
            button.caption.text = (value == 0.5 && !active ? ".5" : number) + (active ? "×" : "")
            button.caption.textColor = active ? .systemYellow : .white
        }
    }

    private func selectFormat(_ choice: ReviewCameraChoice) {
        guard formatOpen, shutter.isEnabled, !movie.isRecording else { return }
        shutter.isEnabled = false
        formatPanel?.isUserInteractionEnabled = false
        queue.async {
            self.session.beginConfiguration()
            do {
                if choice.device != self.device {
                    let newInput = try AVCaptureDeviceInput(device: choice.device)
                    if let old = self.session.inputs.compactMap({ $0 as? AVCaptureDeviceInput }).first(where: { $0.device == self.device }) {
                        self.session.removeInput(old)
                    }
                    guard self.session.canAddInput(newInput) else { throw CocoaError(.featureUnsupported) }
                    self.session.addInput(newInput)
                    self.device = choice.device
                }
                try self.applyFormat(choice.format, rate: choice.rate)
                self.sampleQueue.sync { self.recordingFormat = (choice.height, choice.rate) }
                self.session.commitConfiguration()
                self.refreshZoomControls()
                DispatchQueue.main.async {
                    self.configureRotation(for: choice.device)
                    self.formatPanel?.update(choice, animated: self.formatOpen)
                    self.updateFormatTitle(choice)
                    self.view.setNeedsLayout()
                    self.formatPanel?.isUserInteractionEnabled = true
                    self.shutter.isEnabled = true
                }
            } catch {
                self.session.commitConfiguration()
                self.finish(error)
            }
        }
    }
    private let shutter = UIButton(type: .custom)
    private let shutterMark = UIView()
    private let shutterTransition = DispatchGroup()
    private var cancelled = false
    private let clock = UILabel()
    private var timer: Timer?
    // Each cue is registered once with System Sound Services for the lifetime of the app.
    private static let startSound = recordingSound("begin")
    private static let stopSound = recordingSound("end")
    private var restoreRecordingSoundSetting = false
    private static func recordingSound(_ action: String) -> SystemSoundID? {
        let system = URL(fileURLWithPath: "/System/Library/Audio/UISounds/\(action)_record.caf")
        let fallback = Bundle.main.url(forResource: "\(action)-record", withExtension: "wav", subdirectory: "public/sounds")
        for url in [system, fallback].compactMap({ $0 }) {
            var sound: SystemSoundID = 0
            if AudioServicesCreateSystemSoundID(url as CFURL, &sound) == noErr { return sound }
        }
        return nil
    }
    private var rotationCoordinator: AnyObject?
    private var previewRotation: NSKeyValueObservation?
    private lazy var preview = AVCaptureVideoPreviewLayer(session: session)
    var finished: ((Error?) -> Void)?
    override var prefersStatusBarHidden: Bool { true }

    init(device: AVCaptureDevice, format: AVCaptureDevice.Format, rate: Int, url: URL) {
        self.device = device; self.format = format; self.url = url
        recordingFormat = (Int(CMVideoFormatDescriptionGetDimensions(format.formatDescription).height), rate)
        super.init(nibName: nil, bundle: nil)
    }
    required init?(coder: NSCoder) { nil }

    override func loadView() { view = surface }

    override func viewDidLoad() {
        super.viewDidLoad()
        surface.cameraPane.backgroundColor = .black
        surface.cameraPane.clipsToBounds = true
        surface.cameraPane.addGestureRecognizer(UIPinchGestureRecognizer(target: self, action: #selector(pinchToZoom)))
        view.addSubview(surface.cameraPane)
        preview.videoGravity = .resizeAspect
        surface.cameraPane.layer.addSublayer(preview)
        installFocus()
        configureRotation(for: device)
        let zoomDrag = UIPanGestureRecognizer(target: self, action: #selector(dragToZoom))
        zoomDrag.maximumNumberOfTouches = 1
        zoomStack.addGestureRecognizer(zoomDrag)
        zoomStack.distribution = .fillEqually
        surface.cameraPane.addSubview(zoomStack)
        NotificationCenter.default.addObserver(self, selector: #selector(didEnterBackground), name: UIApplication.didEnterBackgroundNotification, object: nil)
        shutter.bounds.size = CGSize(width: 80, height: 80)
        shutter.overrideUserInterfaceStyle = .dark
        if #available(iOS 26, *) {
            var glass = UIButton.Configuration.glass()
            glass.cornerStyle = .capsule
            shutter.configuration = glass
        } else {
            let material = UIVisualEffectView(effect: UIBlurEffect(style: .systemMaterialDark))
            material.frame = shutter.bounds
            material.isUserInteractionEnabled = false
            material.clipsToBounds = true
            material.layer.cornerRadius = material.bounds.midX
            shutter.addSubview(material)

            let edge = CAGradientLayer()
            edge.frame = material.bounds
            edge.startPoint = CGPoint(x: 0.25, y: 0)
            edge.endPoint = CGPoint(x: 0.75, y: 1)
            edge.colors = [0.78, 0.12, 0.58].map { UIColor.white.withAlphaComponent($0).cgColor }
            let ring = CAShapeLayer()
            ring.frame = edge.bounds
            ring.path = UIBezierPath(ovalIn: edge.bounds.insetBy(dx: 0.5, dy: 0.5)).cgPath
            ring.fillColor = nil
            ring.strokeColor = UIColor.white.cgColor
            ring.lineWidth = 1
            edge.mask = ring
            material.contentView.layer.addSublayer(edge)
        }
        shutter.addTarget(self, action: #selector(toggleRecording), for: .touchUpInside)
        shutterMark.backgroundColor = UIColor(red: 1, green: 56 / 255, blue: 61 / 255, alpha: 1)
        shutterMark.isUserInteractionEnabled = false
        shutter.addSubview(shutterMark)
        updateShutter(recording: !manualShutter)
        shutter.isEnabled = false
        surface.cameraPane.addSubview(shutter)
        if manualShutter {
            configureSourceBar()
            cancelButton.setImage(UIImage(systemName: "xmark.circle.fill"), for: .normal)
            cancelButton.accessibilityLabel = NSLocalizedString("Cancel", comment: "")
            cancelButton.tintColor = .white
            cancelButton.addTarget(self, action: #selector(cancelCapture), for: .touchUpInside)
            surface.cameraPane.addSubview(cancelButton)
        }
        if let formatPanel {
            formatBackdrop.frame = surface.cameraPane.bounds
            formatBackdrop.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            formatBackdrop.isHidden = true
            formatBackdrop.isAccessibilityElement = false
            formatBackdrop.addAction(UIAction { [weak self] _ in self?.setFormatOpen(false) }, for: .touchUpInside)
            surface.cameraPane.insertSubview(formatBackdrop, belowSubview: zoomStack)
            formatButton.isEnabled = false
            surface.cameraPane.addSubview(formatButton)
            surface.cameraPane.addSubview(formatPanel)
        }
        clock.isHidden = manualShutter
        clock.text = "00:00:00"
        clock.font = .monospacedDigitSystemFont(ofSize: 16, weight: .semibold)
        clock.textAlignment = .center
        clock.textColor = .white
        clock.backgroundColor = .systemRed
        clock.layer.cornerRadius = 7
        clock.clipsToBounds = true
        surface.cameraPane.addSubview(clock)
    }

    private func configureRotation(for device: AVCaptureDevice) {
        if #available(iOS 17, *) {
            let coordinator = AVCaptureDevice.RotationCoordinator(device: device, previewLayer: preview)
            rotationCoordinator = coordinator
            previewRotation = coordinator.observe(\.videoRotationAngleForHorizonLevelPreview, options: [.new]) { [weak self] _, _ in
                // Horizon updates follow device motion independently of the controls' layout.
                DispatchQueue.main.async { self?.updatePreviewRotation() }
            }
        }
    }

    private func updatePreviewRotation() {
        guard let connection = preview.connection else { return }
        if #available(iOS 17, *), let coordinator = rotationCoordinator as? AVCaptureDevice.RotationCoordinator,
           connection.isVideoRotationAngleSupported(coordinator.videoRotationAngleForHorizonLevelPreview) {
            let angle = coordinator.videoRotationAngleForHorizonLevelPreview
            if connection.videoRotationAngle != angle { connection.videoRotationAngle = angle }
        } else if connection.isVideoOrientationSupported, connection.videoOrientation != orientation {
            connection.videoOrientation = orientation
        }
        if let point = focus.devicePoint {
            focus.position(at: preview.layerPointConverted(fromCaptureDevicePoint: point))
        }
    }

    private var orientation: AVCaptureVideoOrientation {
        switch view.window?.windowScene?.interfaceOrientation {
        case .landscapeLeft: return .landscapeLeft
        case .landscapeRight: return .landscapeRight
        case .portraitUpsideDown: return .portraitUpsideDown
        default: return .portrait
        }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        let bounds = view.bounds
        let landscape = bounds.width > bounds.height
        let pane = bounds
        surface.cameraPane.frame = pane
        updatePreviewHole()
        focus.frame = surface.cameraPane.bounds
        preview.frame = surface.cameraPane.bounds
        updatePreviewRotation()
        let safe = pane.intersection(view.safeAreaLayoutGuide.layoutFrame)
        let radius = shutter.bounds.width / 2
        shutter.center = CGPoint(x: landscape ? safe.maxX - 24 - radius : safe.midX,
                                 y: landscape ? safe.midY : safe.maxY - 16 - radius)
        cancelButton.frame = CGRect(x: safe.minX + 12, y: safe.minY + 6, width: 44, height: 44)
        if let panel = formatPanel {
            let layout = ReviewCameraControlsLayout(bounds: pane, safe: safe, tablet: UIDevice.current.userInterfaceIdiom == .pad,
                                                   expanded: formatOpen)
            formatButton.bounds.size = CGSize(width: 56, height: 44)
            formatButton.center = layout.formatCenter
            shutter.center = layout.shutterCenter
            panel.frame = formatOpen ? layout.panelFrame : layout.panelFrame.offsetBy(dx: 0, dy: pane.maxY - layout.panelFrame.minY + 1)
        }
        let side = landscape || (formatPanel != nil && UIDevice.current.userInterfaceIdiom == .pad)
        if !sourceBar.arrangedSubviews.isEmpty {
            // On the cover screen the label fits above its switch. Keep both
            // clear of the shutter, including when it moves onto the side rail.
            let right = safe.maxX - 12
            if side {
                shutter.center.x = min(shutter.center.x, right - 72 - 8 - radius)
            }
            let available = max(0, right - shutter.frame.maxX - 8)
            if sourceBarAvailableWidth != available {
                sourceBarAvailableWidth = available
                let rowWidth = sourceBar.arrangedSubviews.reduce(CGFloat(6)) { $0 + $1.intrinsicContentSize.width }
                let stacked = rowWidth > available
                sourceBar.axis = stacked ? .vertical : .horizontal
                sourceBar.spacing = stacked ? 2 : 6
                let width = min(available, stacked ? 72 : rowWidth)
                let size = sourceBar.systemLayoutSizeFitting(CGSize(width: width, height: 0),
                    withHorizontalFittingPriority: .required, verticalFittingPriority: .fittingSizeLevel)
                sourceBar.bounds.size = CGSize(width: width, height: max(44, size.height))
            }
            sourceBar.center = CGPoint(x: right - sourceBar.bounds.width / 2, y: shutter.center.y)
        }
        album.bounds.size = CGSize(width: 44, height: 44)
        album.center = CGPoint(x: side ? shutter.center.x : max(safe.minX + 30, shutter.center.x - 96),
                               y: side ? min(safe.maxY - 22, shutter.center.y + (safe.height < 430 ? 75 : 96)) : shutter.center.y)
        zoomStack.axis = side ? .vertical : .horizontal
        // Portrait runs wide-to-tele left to right. On the side rail, tele is at the top.
        let ordered = side ? Array(zoomButtons.reversed()) : zoomButtons
        if zoomStack.arrangedSubviews.first !== ordered.first {
            ordered.forEach { zoomStack.removeArrangedSubview($0); zoomStack.addArrangedSubview($0) }
        }
        let anchor = CGPoint(x: side ? shutter.center.x - (UIDevice.current.userInterfaceIdiom == .pad ? 110 : 85) : shutter.center.x,
                             y: side ? shutter.center.y : shutter.center.y - 92)
        if let active = activeZoomButton {
            // Each lens carries its circle as the selected button returns to the shutter axis.
            let count = CGFloat(ordered.count)
            let pitch = min(Self.zoomPitch, (side ? safe.height : safe.width) / count)
            let length = count * pitch
            let index = side ? ordered.count - 1 - active : active
            let offset = (CGFloat(index) + 0.5) * pitch - length / 2
            let axis = side ? anchor.y : anchor.x
            let low = side ? safe.minY : safe.minX
            let high = side ? safe.maxY : safe.maxX
            let center = min(high - length / 2, max(low + length / 2, axis - offset))
            zoomStack.bounds.size = CGSize(width: side ? 44 : length, height: side ? length : 44)
            zoomStack.center = side ? CGPoint(x: anchor.x, y: center) : CGPoint(x: center, y: anchor.y)
        }
        clock.frame = CGRect(x: safe.midX - 46, y: safe.minY + 10, width: 92, height: 28)
    }

    private var captureRotation: (AVCaptureVideoOrientation, CGFloat?) {
        if #available(iOS 17, *), let coordinator = rotationCoordinator as? AVCaptureDevice.RotationCoordinator {
            return (orientation, coordinator.videoRotationAngleForHorizonLevelCapture)
        }
        return (orientation, nil)
    }

    // A user can turn the phone while the format sheet is open. Take the
    // orientation again at the shutter so the movie and analysis stay aligned.
    private func updateCaptureConnections(_ rotation: (AVCaptureVideoOrientation, CGFloat?)) {
        let video = movie.connection(with: .video)
        let analysis = samples.connection(with: .video)
        for connection in [video, analysis].compactMap({ $0 }) {
            if #available(iOS 17, *), let angle = rotation.1, connection.isVideoRotationAngleSupported(angle) {
                connection.videoRotationAngle = angle
            } else if connection.isVideoOrientationSupported {
                connection.videoOrientation = rotation.0
            }
        }
        if let analysis, let video, analysis.isVideoMirroringSupported {
            analysis.automaticallyAdjustsVideoMirroring = false
            analysis.isVideoMirrored = video.isVideoMirrored
        }
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        startCapture()
    }

    func startCapture() {
        guard !started, !cancelled, !endingForBackground else { return }
        started = true
        recordingRequested = !manualShutter
        let rotation = captureRotation
        queue.async {
            do {
                let input = try AVCaptureDeviceInput(device: self.device)
                self.session.beginConfiguration()
                guard self.session.canAddInput(input) else { self.session.commitConfiguration(); throw CocoaError(.featureUnsupported) }
                self.session.addInput(input)
                guard self.session.canAddOutput(self.movie) else { self.session.commitConfiguration(); throw CocoaError(.featureUnsupported) }
                self.session.addOutput(self.movie)
                if self.includeAudio, let microphone = AVCaptureDevice.default(for: .audio),
                   let audioInput = try? AVCaptureDeviceInput(device: microphone), self.session.canAddInput(audioInput) {
                    self.session.addInput(audioInput)
                }
                if self.session.canAddOutput(self.samples) {
                    if self.analyzePixel != nil {
                        self.samples.automaticallyConfiguresOutputBufferDimensions = false
                        self.samples.deliversPreviewSizedOutputBuffers = false
                        self.samples.videoSettings = [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA]
                    }
                    self.samples.alwaysDiscardsLateVideoFrames = true
                    self.samples.setSampleBufferDelegate(self, queue: self.sampleQueue)
                    self.session.addOutput(self.samples)
                }
                self.session.sessionPreset = .inputPriority
                do {
                    try self.applyFormat(self.format, rate: self.recordingFormat.rate)
                } catch { self.session.commitConfiguration(); throw error }
                self.session.commitConfiguration()
                guard let connection = self.movie.connection(with: .video) else { throw CocoaError(.featureUnsupported) }
                self.updateCaptureConnections(rotation)
                if self.movie.availableVideoCodecTypes.contains(.hevc) {
                    self.movie.setOutputSettings([AVVideoCodecKey: AVVideoCodecType.hevc], for: connection)
                }
                self.session.startRunning()
                guard self.session.isRunning else { throw CocoaError(.featureUnsupported) }
                self.refreshZoomControls()
                let audio = AVAudioSession.sharedInstance()
                if self.movie.connection(with: .audio) != nil && !audio.allowHapticsAndSystemSoundsDuringRecording {
                    do {
                        try audio.setAllowHapticsAndSystemSoundsDuringRecording(true)
                        self.restoreRecordingSoundSetting = true
                    } catch { NSLog("Could not enable recording cues: %@", error.localizedDescription) }
                }
                if !self.manualShutter { self.movie.startRecording(to: self.url, recordingDelegate: self) }
                else { DispatchQueue.main.async { self.shutter.isEnabled = true; self.formatButton.isEnabled = true } }
                DispatchQueue.main.async { self.view.setNeedsLayout() }
            } catch { self.finish(error) }
        }
    }

    func captureOutput(_ output: AVCaptureOutput, didOutput sampleBuffer: CMSampleBuffer, from connection: AVCaptureConnection) {
        guard let buffer = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }
        guard movie.isRecording, !framePending else { return }
        let pts = CMSampleBufferGetPresentationTimeStamp(sampleBuffer).seconds
        guard pts.isFinite, pts > lastSample else { return }
        if firstSample == nil {
            firstSample = pts
            let elapsed = movie.recordedDuration.seconds
            firstMovieTime = elapsed.isFinite ? max(0, elapsed) : 0
        }
        if #available(iOS 18.2, *), movieStartPTS == nil { return }
        let aligned = movieStartPTS != nil
        let elapsed = pts - (movieStartPTS ?? firstSample ?? pts)
        guard elapsed >= 0 else { return }
        // Match the file detector's FrameSelector: preserve low-rate inputs;
        // for faster inputs take the first available frame in each 1/30s bucket.
        let bucket = ReviewSampling.bucket(elapsed, fps: Double(recordingFormat.rate))
        guard bucket > lastAnalysisBucket else { return }
        let timestamp = aligned ? elapsed : elapsed + firstMovieTime
        if let analyzePixel {
            if aligned { analyzePixel(buffer, timestamp) }
            lastSample = pts; lastAnalysisBucket = bucket
            return
        }
        guard let sendFrame else { return }
        let image = CIImage(cvPixelBuffer: buffer)
        guard let jpeg = context.jpegRepresentation(of: image, colorSpace: rgb, options: [:]) else { return }
        lastSample = pts
        lastAnalysisBucket = bucket
        framePending = true
        let encoded = jpeg.base64EncodedString()
        DispatchQueue.main.async {
            sendFrame(encoded, timestamp, aligned) {
                self.sampleQueue.async { self.framePending = false }
            }
        }
    }

    // Match the Web viewfinder's 80-point shutter, 2-point rim and 4-point inner gap.
    private func updateShutter(recording: Bool, animated: Bool = false, completion: @escaping () -> Void = {}) {
        let inset: CGFloat = recording ? 23 : 6
        let mark = shutter.bounds.insetBy(dx: inset, dy: inset)
        let update = {
            self.shutterMark.frame = mark
            self.shutterMark.layer.cornerRadius = mark.width * (recording ? 0.16 : 0.5)
        }
        shutter.accessibilityLabel = recording
            ? NSLocalizedString("Stop recording", comment: "")
            : NSLocalizedString("Record video", comment: "")
        if animated && !UIAccessibility.isReduceMotionEnabled {
            UIView.animate(withDuration: 0.2, delay: 0, options: [.beginFromCurrentState, .curveEaseOut], animations: update, completion: { _ in completion() })
        } else {
            update()
            completion()
        }
    }

    @objc private func toggleRecording() {
        if !manualShutter || movie.isRecording { stop(); return }
        guard !endingForBackground, !cancelled, !recordingRequested else { return }
        recordingRequested = true
        shutter.isEnabled = false
        album.isHidden = true
        sourceBar.isHidden = true
        if formatPanel != nil {
            setFormatOpen(false, startingRecording: true)
        } else {
            cancelButton.isHidden = true
        }
        let rotation = captureRotation
        queue.async {
            self.updateCaptureConnections(rotation)
            self.movie.startRecording(to: self.url, recordingDelegate: self)
        }
    }
    @objc func cancelCapture() {
        cancelled = true
        queue.async {
            if self.movie.isRecording { self.movie.stopRecording() }
            else { self.finish(CancellationError()) }
        }
    }
    @objc private func didEnterBackground() {
        guard !endingForBackground else { return }
        endingForBackground = true
        if recordingRequested {
            stopMovieIfRecording()
        } else {
            cancelCapture()
        }
    }
    private func stopMovieIfRecording() {
        queue.async { if self.movie.isRecording { self.movie.stopRecording() } }
    }
    @objc private func stop() {
        guard shutter.isEnabled, movie.isRecording else { return }
        onStopShutter?(shutter)
        shutter.isEnabled = false
        shutterTransition.enter()
        updateShutter(recording: false, animated: true) { self.shutterTransition.leave() }
        stopMovieIfRecording()
    }
    func fileOutput(_ output: AVCaptureFileOutput, didStartRecordingTo fileURL: URL, from connections: [AVCaptureConnection]) {
        recordingDidStart()
    }
    @available(iOS 18.2, *)
    func fileOutput(_ output: AVCaptureFileOutput, didStartRecordingTo fileURL: URL, startPTS: CMTime,
                    from connections: [AVCaptureConnection]) {
        sampleQueue.async { self.movieStartPTS = startPTS.seconds }
        recordingDidStart()
    }
    private func recordingDidStart() {
        let elapsed = movie.recordedDuration.seconds
        recordingStartedAt = (Date().timeIntervalSince1970 - (elapsed.isFinite ? max(0, elapsed) : 0)) * 1000
        DispatchQueue.main.async {
            // Backgrounding can race the asynchronous start-recording delegate.
            if self.endingForBackground { self.stopMovieIfRecording(); return }
            if let sound = Self.startSound { AudioServicesPlaySystemSound(sound) }
            if self.clock.isHidden {
                self.clock.alpha = 0
                self.clock.isHidden = false
                UIView.animate(withDuration: 0.16) { self.clock.alpha = 1 }
            }
            self.updateShutter(recording: true, animated: self.manualShutter)
            self.shutter.isEnabled = true
            self.timer = Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { [weak self] _ in
                guard let self else { return }
                let seconds = Int(max(0, CMTimeGetSeconds(self.movie.recordedDuration)))
                self.clock.text = String(format: "%02d:%02d:%02d", seconds / 3600, seconds / 60 % 60, seconds % 60)
            }
        }
    }
    func fileOutput(_ output: AVCaptureFileOutput, didFinishRecordingTo outputFileURL: URL,
                    from connections: [AVCaptureConnection], error: Error?) {
        let duration = movie.recordedDuration.seconds
        movieSeconds = duration.isFinite ? max(0, duration) : 0
        let saved = (error as NSError?)?.userInfo[AVErrorRecordingSuccessfullyFinishedKey] as? Bool
        finish(saved == true ? nil : error, playStopSound: error == nil || saved == true)
    }
    private func finish(_ error: Error?, playStopSound: Bool = false) {
        queue.async {
            if self.restoreRecordingSoundSetting {
                try? AVAudioSession.sharedInstance().setAllowHapticsAndSystemSoundsDuringRecording(false)
                self.restoreRecordingSoundSetting = false
            }
            if (try? self.device.lockForConfiguration()) != nil {
                self.resetMetering()
                self.device.unlockForConfiguration()
            }
            self.session.stopRunning()
            if playStopSound, let sound = Self.stopSound { AudioServicesPlaySystemSound(sound) }
            self.shutterTransition.notify(queue: .main) {
                self.timer?.invalidate()
                let callback = self.finished
                self.finished = nil
                guard let callback else { return }
                if self.cancelled { callback(CancellationError()) }
                else if playStopSound && error == nil {
                    ReviewCamera.saveRecording(self.url, from: self) { callback(nil) }
                } else { callback(error) }
            }
        }
    }
}
