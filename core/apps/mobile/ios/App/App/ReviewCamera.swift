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

    static func format(_ device: AVCaptureDevice, height: Int, rate: Int) -> AVCaptureDevice.Format? {
        if rate > 60 && slowMotionOnlyAbove60 { return nil }
        return device.formats.first { format in
            let size = CMVideoFormatDescriptionGetDimensions(format.formatDescription)
            guard !format.unsupportedCaptureOutputClasses.contains(where: {
                $0 == AVCaptureMovieFileOutput.self || $0 == AVCaptureVideoDataOutput.self
            }) else { return false }
            return size.height == height && Int64(size.width) * 9 == Int64(size.height) * 16
                && format.videoSupportedFrameRateRanges.contains { $0.minFrameRate <= Double(rate) && $0.maxFrameRate >= Double(rate) }
        }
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
        let device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: front ? .front : .back)
        if action == "formats" {
            var pairs: [String] = []
            if let device, let heights = body["heights"] as? [Int], let rates = body["rates"] as? [Int] {
                for height in heights.prefix(32) {
                    for rate in rates.prefix(32) where Self.format(device, height: height, rate: rate) != nil {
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
              let device, let format = Self.format(device, height: height, rate: rate) else {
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
                        reply(split ? camera?.movieSeconds ?? 0 : true as Any, nil)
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

    var analyzePixel: ((CVPixelBuffer, Double) -> Void)?
    var includeAudio = false
    private let cancelButton = UIButton(type: .system)
    var sendFrame: ((String, Double, Bool, @escaping () -> Void) -> Void)?
    private(set) var movieSeconds = 0.0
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
    private let device: AVCaptureDevice
    private let format: AVCaptureDevice.Format
    private var rate: Int
    private let url: URL
    private let session = AVCaptureSession()
    private let movie = AVCaptureMovieFileOutput()
    private let queue = DispatchQueue(label: "me.cuberoot.camera.record")
    private let formatButton = UIButton(type: .system)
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

    private func applyFormat(_ format: AVCaptureDevice.Format, rate: Int) throws {
        try device.lockForConfiguration()
        defer { device.unlockForConfiguration() }
        device.activeFormat = format
        let duration = CMTime(value: 1, timescale: Int32(rate))
        device.activeVideoMinFrameDuration = duration
        device.activeVideoMaxFrameDuration = duration
    }

    private func selectFormat(_ choice: ReviewCameraChoice) {
        guard formatOpen, shutter.isEnabled, !movie.isRecording else { return }
        shutter.isEnabled = false
        formatPanel?.isUserInteractionEnabled = false
        queue.async {
            self.session.beginConfiguration()
            do {
                try self.applyFormat(choice.format, rate: choice.rate)
                self.sampleQueue.sync { self.rate = choice.rate }
                self.session.commitConfiguration()
                DispatchQueue.main.async {
                    self.formatPanel?.update(choice, animated: self.formatOpen)
                    self.updateFormatTitle(choice)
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
        self.device = device; self.format = format; self.rate = rate; self.url = url
        super.init(nibName: nil, bundle: nil)
    }
    required init?(coder: NSCoder) { nil }

    override func loadView() { view = surface }

    override func viewDidLoad() {
        super.viewDidLoad()
        surface.cameraPane.backgroundColor = .black
        surface.cameraPane.clipsToBounds = true
        view.addSubview(surface.cameraPane)
        preview.videoGravity = .resizeAspect
        surface.cameraPane.layer.addSublayer(preview)
        if #available(iOS 17, *) {
            let coordinator = AVCaptureDevice.RotationCoordinator(device: device, previewLayer: preview)
            rotationCoordinator = coordinator
            previewRotation = coordinator.observe(\.videoRotationAngleForHorizonLevelPreview, options: [.new]) { [weak self] _, _ in
                self?.view.setNeedsLayout()
            }
        }
        NotificationCenter.default.addObserver(self, selector: #selector(stop), name: UIApplication.didEnterBackgroundNotification, object: nil)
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
        updateShutter(recording: analyzePixel == nil)
        shutter.isEnabled = false
        surface.cameraPane.addSubview(shutter)
        if analyzePixel != nil {
            cancelButton.setImage(UIImage(systemName: "xmark.circle.fill"), for: .normal)
            cancelButton.accessibilityLabel = NSLocalizedString("Cancel", comment: "")
            cancelButton.tintColor = .white
            cancelButton.addTarget(self, action: #selector(cancelCapture), for: .touchUpInside)
            surface.cameraPane.addSubview(cancelButton)
        }
        if let formatPanel {
            formatButton.isEnabled = false
            surface.cameraPane.addSubview(formatButton)
            surface.cameraPane.addSubview(formatPanel)
        }
        clock.isHidden = analyzePixel != nil
        clock.text = "00:00:00"
        clock.font = .monospacedDigitSystemFont(ofSize: 16, weight: .semibold)
        clock.textAlignment = .center
        clock.textColor = .white
        clock.backgroundColor = .systemRed
        clock.layer.cornerRadius = 7
        clock.clipsToBounds = true
        surface.cameraPane.addSubview(clock)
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
        preview.frame = surface.cameraPane.bounds
        if let connection = preview.connection {
            if #available(iOS 17, *), let coordinator = rotationCoordinator as? AVCaptureDevice.RotationCoordinator,
               connection.isVideoRotationAngleSupported(coordinator.videoRotationAngleForHorizonLevelPreview) {
                connection.videoRotationAngle = coordinator.videoRotationAngleForHorizonLevelPreview
            } else if connection.isVideoOrientationSupported { connection.videoOrientation = orientation }
        }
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
        guard !started else { return }
        started = true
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
                if self.sendFrame != nil || self.analyzePixel != nil, self.session.canAddOutput(self.samples) {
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
                    try self.applyFormat(self.format, rate: self.rate)
                } catch { self.session.commitConfiguration(); throw error }
                self.session.commitConfiguration()
                guard let connection = self.movie.connection(with: .video) else { throw CocoaError(.featureUnsupported) }
                self.updateCaptureConnections(rotation)
                if self.movie.availableVideoCodecTypes.contains(.hevc) {
                    self.movie.setOutputSettings([AVVideoCodecKey: AVVideoCodecType.hevc], for: connection)
                }
                self.session.startRunning()
                guard self.session.isRunning else { throw CocoaError(.featureUnsupported) }
                let audio = AVAudioSession.sharedInstance()
                if self.movie.connection(with: .audio) != nil && !audio.allowHapticsAndSystemSoundsDuringRecording {
                    do {
                        try audio.setAllowHapticsAndSystemSoundsDuringRecording(true)
                        self.restoreRecordingSoundSetting = true
                    } catch { NSLog("Could not enable recording cues: %@", error.localizedDescription) }
                }
                if self.analyzePixel == nil { self.movie.startRecording(to: self.url, recordingDelegate: self) }
                else { DispatchQueue.main.async { self.shutter.isEnabled = true; self.formatButton.isEnabled = true } }
                DispatchQueue.main.async { self.view.setNeedsLayout() }
            } catch { self.finish(error) }
        }
    }

    func captureOutput(_ output: AVCaptureOutput, didOutput sampleBuffer: CMSampleBuffer, from connection: AVCaptureConnection) {
        guard movie.isRecording, !framePending,
              let buffer = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }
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
        let bucket = Int(floor(elapsed * 30 + 0.0001))
        guard rate <= 30 || bucket > lastAnalysisBucket else { return }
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
        if analyzePixel == nil || movie.isRecording { stop(); return }
        shutter.isEnabled = false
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
    @objc private func stop() {
        guard shutter.isEnabled, movie.isRecording else { return }
        shutter.isEnabled = false
        shutterTransition.enter()
        updateShutter(recording: false, animated: true) { self.shutterTransition.leave() }
        queue.async { if self.movie.isRecording { self.movie.stopRecording() } }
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
        DispatchQueue.main.async {
            if let sound = Self.startSound { AudioServicesPlaySystemSound(sound) }
            if self.clock.isHidden {
                self.clock.alpha = 0
                self.clock.isHidden = false
                UIView.animate(withDuration: 0.16) { self.clock.alpha = 1 }
            }
            self.updateShutter(recording: true, animated: self.analyzePixel != nil)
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
            self.session.stopRunning()
            if playStopSound, let sound = Self.stopSound { AudioServicesPlaySystemSound(sound) }
            self.sampleQueue.sync {}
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
