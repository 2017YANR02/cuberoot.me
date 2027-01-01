import AVFoundation
import Capacitor
import PhotosUI
import UniformTypeIdentifiers

/// The timer owns the React review screen. Only system media acquisition and computation cross this bridge.
@objc(TimerVideoReviewPlugin)
final class TimerVideoReviewPlugin: CAPPlugin, CAPBridgedPlugin, PHPickerViewControllerDelegate,
                                   UIImagePickerControllerDelegate, UINavigationControllerDelegate, UIAdaptivePresentationControllerDelegate {
    let identifier = "TimerVideoReviewPlugin"
    let jsName = "TimerVideoReview"
    let pluginMethods: [CAPPluginMethod] = ["pick", "uploadMovie", "thumbnails", "preview", "reconstruct", "exportReplay", "release"].map {
        CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise)
    }

    private struct Clip {
        let session: String
        let file: URL
        let duration: Double
        let fps: Double
        let camera: Bool
        var capture: CapturedReviewFits? = nil
        var prepared: ReviewEngine? = nil
    }
    private var clips: [String: Clip] = [:]
    private var jobs: [String: ReviewEngine] = [:]
    private var pickerEngine: ReviewEngine?
    private var downloadTask: Task<Void, Never>?
    private var modelsReady = false
    private var pickerCall: CAPPluginCall?
    private let pickerLock = NSLock()
    private var activePickerCallId: String?
    private weak var picker: UIViewController?
    private let work = DispatchQueue(label: "me.cuberoot.review.generate", qos: .userInitiated)

    private func setPickerCall(_ call: CAPPluginCall?) {
        pickerCall = call
        pickerLock.lock()
        activePickerCallId = call?.callbackId
        pickerLock.unlock()
    }

    private func isActivePickerCall(_ call: CAPPluginCall) -> Bool {
        pickerLock.lock()
        let active = activePickerCallId == call.callbackId
        pickerLock.unlock()
        return active
    }

    #if DEBUG
    // Opt-in developer run on a supplied sandbox copy. No photo picker,
    // timer record, account, or upload. Never enabled by a web bridge call.
    override func load() {
        super.load()
        guard ProcessInfo.processInfo.environment["CUBEROOT_REVIEW_PROBE"] == "1" else { return }
        work.async { ReviewEngine.runFileProbe() }
    }
    #endif

    @objc func pick(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard call.getString("session") != nil, let parent = self.bridge?.viewController,
                  parent.presentedViewController == nil, self.pickerCall == nil else { call.reject("Video picker unavailable"); return }
            if self.modelsReady {
                self.openPicker(call, parent)
                return
            }
            self.setPickerCall(call)
            self.work.async {
                let missing = ReviewWeights.missing()
                DispatchQueue.main.async {
                    guard self.pickerCall === call else { return }
                    if missing.isEmpty {
                        self.modelsReady = true
                        self.setPickerCall(nil)
                        self.openPicker(call, parent)
                    } else {
                        self.promptDownload(call, parent, missing, retry: false)
                    }
                }
            }
        }
    }

    private func promptDownload(_ call: CAPPluginCall, _ parent: UIViewController, _ missing: [String], retry: Bool) {
        let title = retry ? NSLocalizedString("Model download failed", comment: "") :
            NSLocalizedString("Download video review models?", comment: "")
        let message = NSLocalizedString("The first download uses up to 53 MB. You can then review videos offline.", comment: "")
        let alert = UIAlertController(title: title, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: NSLocalizedString("Cancel", comment: ""), style: .cancel) { _ in
            if self.pickerCall === call { self.dismissPicker() }
        })
        let action = retry ? NSLocalizedString("Retry", comment: "") : NSLocalizedString("Download", comment: "")
        alert.addAction(UIAlertAction(title: action, style: .default) { [weak alert] _ in
            let start = {
                guard self.pickerCall === call else { return }
                self.downloadModels(call, parent, missing)
            }
            if let transition = alert?.transitionCoordinator,
               transition.animate(alongsideTransition: nil, completion: { _ in start() }) { return }
            if let alert, alert.presentingViewController != nil {
                alert.dismiss(animated: true, completion: start)
            } else { start() }
        })
        picker = alert
        parent.present(alert, animated: true)
    }

    private func downloadModels(_ call: CAPPluginCall, _ parent: UIViewController, _ missing: [String]) {
        let alert = UIAlertController(title: NSLocalizedString("Downloading models…", comment: ""), message: nil, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: NSLocalizedString("Cancel", comment: ""), style: .cancel) { _ in
            if self.pickerCall === call { self.dismissPicker() }
        })
        picker = alert
        parent.present(alert, animated: true) {
            guard self.pickerCall === call else { return }
            self.downloadTask = Task { @MainActor in
                var pending = missing
                do {
                    for name in missing {
                        try Task.checkCancellation()
                        alert.message = String(missing.count - pending.count + 1) + " / " + String(missing.count)
                        try await ReviewWeights.download(name)
                        pending.removeFirst()
                    }
                } catch { if Task.isCancelled { return } }
                guard self.pickerCall === call else { return }
                self.downloadTask = nil
                alert.dismiss(animated: true) {
                    guard self.pickerCall === call else { return }
                    self.picker = nil
                    if pending.isEmpty {
                        self.modelsReady = true
                        self.setPickerCall(nil)
                        self.openPicker(call, parent)
                    } else {
                        self.promptDownload(call, parent, pending, retry: true)
                    }
                }
            }
        }
    }

    private func openPicker(_ call: CAPPluginCall, _ parent: UIViewController) {
        guard parent.presentedViewController == nil else { call.reject("Video picker unavailable"); return }
        let controller: UIViewController
        if call.getString("source") == "camera" {
            if let selection = self.cameraSelection(ReviewCamera.cameras(front: false), call) {
                self.setPickerCall(call)
                Task { @MainActor in
                    let permitted = await AVCaptureDevice.requestAccess(for: .video)
                    guard self.pickerCall === call else { return }
                    guard permitted else { self.setPickerCall(nil); call.reject("Camera unavailable"); return }
                    let audio = await AVCaptureDevice.requestAccess(for: .audio)
                    guard self.pickerCall === call else { return }
                    self.record(call, parent, selection.active.device, selection, audio)
                }
                return
            }
            guard UIImagePickerController.isSourceTypeAvailable(.camera) else { call.reject("Camera unavailable"); return }
            let camera = UIImagePickerController()
            camera.sourceType = .camera
            camera.mediaTypes = [UTType.movie.identifier]
            camera.cameraCaptureMode = .video
            camera.videoQuality = .typeHigh
            camera.delegate = self
            controller = camera
        } else {
            var config = PHPickerConfiguration(photoLibrary: .shared())
            config.filter = .videos
            config.selectionLimit = 1
            config.preferredAssetRepresentationMode = .current
            let library = PHPickerViewController(configuration: config)
            library.delegate = self
            controller = library
            self.pickerEngine = self.prepareEngine()
        }
        self.setPickerCall(call)
        self.picker = controller
        parent.present(controller, animated: true)
        controller.presentationController?.delegate = self
    }

    private struct CameraSelection {
        let active: ReviewCameraChoice
        let choices: [ReviewCameraChoice]
    }
    private func cameraSelection(_ devices: [AVCaptureDevice], _ call: CAPPluginCall) -> CameraSelection? {
        // Older bundled clients supply no menu. Keep their existing native recorder.
        guard let presets = call.getArray("formats", [String: Any].self) else {
            for rate in [60, 30] {
                if let device = devices.first(where: { ReviewCamera.format($0, height: 1080, rate: rate) != nil }),
                   let format = ReviewCamera.format(device, height: 1080, rate: rate) {
                    return CameraSelection(active: ReviewCameraChoice(height: 1080, resolutionLabel: "", rate: rate, device: device, format: format, fallbackOnly: false), choices: [])
                }
            }
            return nil
        }
        let supported = presets.compactMap { preset -> ReviewCameraChoice? in
            guard let height = preset["height"] as? Int, let rate = preset["rate"] as? Int,
                  let label = preset["label"] as? String,
                  let device = devices.first(where: { ReviewCamera.format($0, height: height, rate: rate) != nil }),
                  let format = ReviewCamera.format(device, height: height, rate: rate) else { return nil }
            return ReviewCameraChoice(height: height, resolutionLabel: preset["resolutionLabel"] as? String ?? label.components(separatedBy: " · ")[0],
                                      rate: rate, device: device, format: format, fallbackOnly: preset["fallbackOnly"] as? Bool ?? (height < 1080))
        }
        let primary = supported.filter { !$0.fallbackOnly }
        let choices = primary.isEmpty ? supported : primary
        let height = call.getInt("height") ?? 1080, rate = call.getInt("rate") ?? 30
        guard let active = choices.min(by: {
            (abs($0.height - height), abs($0.rate - rate)) < (abs($1.height - height), abs($1.rate - rate))
        }) else { return nil }
        return CameraSelection(active: active, choices: choices)
    }

    private func record(_ call: CAPPluginCall, _ parent: UIViewController, _ device: AVCaptureDevice,
                        _ selection: CameraSelection, _ audio: Bool) {
        let file = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".mov")
        let camera = ReviewCaptureController(device: device, format: selection.active.format, rate: selection.active.rate, url: file)
        if !selection.choices.isEmpty {
            let labels = call.getObject("labels") as? [String: String] ?? [
                "title": NSLocalizedString("Format", comment: ""), "resolution": NSLocalizedString("Resolution", comment: ""),
                "frameRate": NSLocalizedString("Frame rate", comment: ""), "close": NSLocalizedString("Close", comment: "")
            ]
            camera.configureFormats(selection.choices, active: selection.active, labels: labels)
        }
        var stopAnchor: CGPoint?
        camera.onStopShutter = { [weak self] shutter in
            guard let web = self?.bridge?.webView, web.bounds.width > 0, web.bounds.height > 0 else { return }
            let center = shutter.convert(CGPoint(x: shutter.bounds.midX, y: shutter.bounds.midY), to: web)
            stopAnchor = CGPoint(x: (center.x - web.bounds.minX) / web.bounds.width,
                                 y: (center.y - web.bounds.minY) / web.bounds.height)
        }
        camera.manualShutter = true
        camera.sourceLabels = call.getObject("labels") as? [String: String] ?? [:]
        camera.scrambleAvailable = call.getBool("scrambleAvailable") == true
        camera.useScramble = call.getBool("useScramble") == true
        camera.includeAudio = audio
        // Earlier system versions do not report the movie start PTS. Analyze the saved file there.
        let engine: ReviewEngine?
        if #available(iOS 18.2, *) {
            let liveEngine = ReviewEngine()
            engine = liveEngine
            let capacity = DispatchSemaphore(value: 4)
            work.async { try? liveEngine.startCapture() }
            camera.analyzePixel = { [work] pixel, time in
                guard capacity.wait(timeout: .now()) == .success else { return }
                work.async {
                    autoreleasepool { liveEngine.capture(pixel, at: time) }
                    capacity.signal()
                }
            }
        } else {
            engine = nil
        }
        camera.finished = { [weak camera] error in
            let useScramble = camera?.useScramble == true
            let library = camera?.requestedLibrary == true
            let recordingStartedAt = camera?.recordingStartedAt
            let anchor = stopAnchor
            let (recordingHeight, recordingRate) = camera?.recordingFormat ?? (selection.active.height, selection.active.rate)
            let dismissed = DispatchGroup()
            if let camera, camera.presentingViewController != nil {
                dismissed.enter()
                camera.dismiss(animated: true) {
                    dismissed.leave()
                }
            }
            if error is CancellationError {
                self.work.async {
                    _ = engine?.finishCapture(rate: recordingRate)
                    try? FileManager.default.removeItem(at: file)
                }
                dismissed.notify(queue: .main) {
                    guard self.pickerCall === call else { return }
                    self.setPickerCall(nil)
                    self.picker = nil
                    call.resolve(["cancelled": !library, "openLibrary": library, "useScramble": useScramble,
                                  "recordingHeight": recordingHeight, "recordingRate": recordingRate])
                }
                return
            }
            if let error {
                self.work.async {
                    _ = engine?.finishCapture(rate: recordingRate)
                    try? FileManager.default.removeItem(at: file)
                }
                dismissed.notify(queue: .main) {
                    guard self.pickerCall === call else { return }
                    self.setPickerCall(nil)
                    self.picker = nil
                    self.pickerEngine = nil
                    call.reject(error.localizedDescription)
                }
                return
            }
            self.work.async {
                let capture = engine?.finishCapture(rate: recordingRate)
                defer { try? FileManager.default.removeItem(at: file) }
                self.keepCopy(file, nil, call: call, capture: capture, useScramble: useScramble, recordingStartedAt: recordingStartedAt, stopAnchor: anchor, recordingRate: recordingRate, afterDismiss: dismissed)
            }
        }
        // Keep the timer and its native navigation in the hierarchy throughout the transition.
        camera.modalPresentationStyle = .overFullScreen
        self.picker = camera
        parent.present(camera, animated: true)
    }

    // Model weights are independent of the selected clip, trim and scramble.
    // Opening Photos gives the system time to load them while the user chooses.
    private func prepareEngine() -> ReviewEngine {
        let engine = ReviewEngine()
        work.async { [weak engine] in try? engine?.prepareModels() }
        work.asyncAfter(deadline: .now() + 30) { [weak engine] in engine?.discardModels() }
        return engine
    }

    func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
        if presentationController.presentedViewController === picker { dismissPicker() }
    }
    private func dismissPicker() {
        downloadTask?.cancel()
        downloadTask = nil
        let call = pickerCall
        setPickerCall(nil)
        pickerEngine = nil
        (picker as? ReviewCaptureController)?.cancelCapture()
        let current = picker
        picker = nil
        let complete = { call?.resolve(["cancelled": true]); return }
        if let current, current.presentingViewController != nil {
            current.dismiss(animated: true, completion: complete)
        } else { complete() }
    }
    func imagePickerControllerDidCancel(_ picker: UIImagePickerController) { dismissPicker() }
    func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        guard let provider = results.first?.itemProvider, let call = pickerCall else { dismissPicker(); return }
        if let session = call.getString("session") {
            notifyListeners("importState", data: ["session": session, "importing": true])
        }
        let dismissed = DispatchGroup()
        dismissed.enter()
        picker.dismiss(animated: true) { dismissed.leave() }
        provider.loadFileRepresentation(forTypeIdentifier: UTType.movie.identifier) { url, error in
            self.keepCopy(url, error, call: call, afterDismiss: dismissed)
        }
    }
    func imagePickerController(_ picker: UIImagePickerController, didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]) {
        guard let call = pickerCall else { return }
        let file = info[.mediaURL] as? URL
        guard let file else { dismissPicker(); return }
        if let session = call.getString("session") {
            notifyListeners("importState", data: ["session": session, "importing": true])
        }
        ReviewCamera.saveRecording(file, from: picker) {
            // UIKit deletes its temporary recording when the picker is dismissed.
            // Copy off the main thread before dismissing so the UI never freezes.
            let kept = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
                .appendingPathExtension(file.pathExtension.isEmpty ? "mov" : file.pathExtension)
            self.work.async {
                var copied = false
                do {
                    try FileManager.default.copyItem(at: file, to: kept)
                    copied = true
                } catch {
                    try? FileManager.default.removeItem(at: kept)
                }
                DispatchQueue.main.async { picker.dismiss(animated: true) }
                if copied {
                    self.keepCopy(kept, nil, call: call)
                    try? FileManager.default.removeItem(at: kept)
                } else {
                    self.keepCopy(nil, CocoaError(.fileReadUnknown), call: call)
                }
            }
        }
    }

    // A Photos provider URL is valid only during its callback. Copy it directly to disk.
    private func keepCopy(_ source: URL?, _ error: Error?, call: CAPPluginCall, capture: CapturedReviewFits? = nil, useScramble: Bool? = nil, recordingStartedAt: Double? = nil, stopAnchor: CGPoint? = nil, recordingRate: Int? = nil, afterDismiss: DispatchGroup? = nil) {
        let onMain: (@escaping () -> Void) -> Void = { block in
            if let afterDismiss { afterDismiss.notify(queue: .main, execute: block) }
            else { DispatchQueue.main.async(execute: block) }
        }
        guard isActivePickerCall(call) else { return }
        let id = UUID().uuidString
        let file = FileManager.default.temporaryDirectory.appendingPathComponent(id).appendingPathExtension(source?.pathExtension ?? "mov")
        do {
            guard let source, let session = call.getString("session") else { throw error ?? CocoaError(.fileReadUnknown) }
            guard isActivePickerCall(call) else { return }
            try FileManager.default.copyItem(at: source, to: file)
            let asset = AVURLAsset(url: file)
            let duration = asset.duration.seconds
            guard duration.isFinite, duration > 0, let track = asset.tracks(withMediaType: .video).first else { throw CocoaError(.fileReadCorruptFile) }
            let size = track.naturalSize.applying(track.preferredTransform)
            let fps = Double(track.nominalFrameRate)
            let clip = Clip(session: session, file: file, duration: duration, fps: fps > 0 && fps.isFinite ? fps : 30,
                            camera: call.getString("source") == "camera")
            let poster: String?
            if call.getString("source") == "camera" {
                let generator = AVAssetImageGenerator(asset: asset)
                generator.appliesPreferredTrackTransform = true
                generator.maximumSize = CGSize(width: 720, height: 720)
                generator.requestedTimeToleranceBefore = .zero
                generator.requestedTimeToleranceAfter = CMTime(seconds: 1 / clip.fps, preferredTimescale: 60000)
                poster = Self.frameImage(generator, at: track.timeRange.start)
            } else { poster = nil }
            onMain {
                guard self.pickerCall === call else { try? FileManager.default.removeItem(at: file); return }
                self.setPickerCall(nil)
                defer { self.pickerEngine = nil }
                self.picker = nil
                guard let preview = self.bridge?.portablePath(fromLocalURL: file) else {
                    try? FileManager.default.removeItem(at: file)
                    call.reject("Video preview unavailable"); return
                }
                var selection = clip
                selection.capture = capture
                if capture == nil { selection.prepared = self.pickerEngine ?? self.prepareEngine() }
                self.clips[id] = selection
                var movie: [String: Any] = ["useScramble": useScramble ?? call.getBool("useScramble") ?? false, "id": id, "url": preview.absoluteString, "duration": duration, "fps": clip.fps, "width": abs(size.width), "height": abs(size.height)]
                if let poster { movie["poster"] = poster }
                if let stopAnchor { movie["stopAnchor"] = ["x": stopAnchor.x, "y": stopAnchor.y] }
                if let recordingRate {
                    movie["recordingRate"] = recordingRate
                    movie["recordingHeight"] = Int(min(abs(size.width), abs(size.height)).rounded())
                }
                movie["recordingStartedAt"] = recordingStartedAt
                call.resolve(movie)
            }
        } catch {
            try? FileManager.default.removeItem(at: file)
            onMain {
                guard self.pickerCall === call else { return }
                self.setPickerCall(nil); self.picker = nil; self.pickerEngine = nil
                call.reject(error.localizedDescription)
            }
        }
    }

    private func clip(for call: CAPPluginCall) -> (String, Clip)? {
        guard let id = call.getString("id"), let clip = clips[id], clip.session == call.getString("session") else {
            call.reject("Video selection expired"); return nil
        }
        return (id, clip)
    }
    @objc func uploadMovie(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let (_, clip) = self.clip(for: call) else { return }
            guard let target = call.getString("url"), let url = URL(string: target),
                  let token = call.getString("token") else { call.reject("Missing upload destination"); return }
            var request = URLRequest(url: url)
            request.httpMethod = "POST"
            request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization")
            request.setValue("application/octet-stream", forHTTPHeaderField: "Content-Type")
            URLSession.shared.uploadTask(with: request, fromFile: clip.file) { _, response, error in
                guard let http = response as? HTTPURLResponse, error == nil else { call.reject("Movie upload failed"); return }
                call.resolve(["status": http.statusCode])
            }.resume()
        }
    }

    private static func frameImage(_ generator: AVAssetImageGenerator, at time: CMTime) -> String? {
        guard let cg = try? generator.copyCGImage(at: time, actualTime: nil),
              let jpg = UIImage(cgImage: cg).jpegData(compressionQuality: 0.7) else { return nil }
        return "data:image/jpeg;base64," + jpg.base64EncodedString()
    }

    @objc func thumbnails(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let (_, clip) = self.clip(for: call) else { return }
            DispatchQueue.global(qos: .utility).async {
                let generator = AVAssetImageGenerator(asset: AVURLAsset(url: clip.file))
                generator.appliesPreferredTrackTransform = true
                generator.maximumSize = CGSize(width: 144, height: 96)
                let images = (0..<10).map { index -> String in
                    let time = CMTime(seconds: clip.duration * (Double(index) + 0.5) / 10, preferredTimescale: 60000)
                    return Self.frameImage(generator, at: time) ?? ""
                }
                call.resolve(["images": images])
            }
        }
    }
    @objc func preview(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let (id, _) = self.clip(for: call) else { return }
            call.resolve(self.jobs[id]?.takePreview() ?? [:])
        }
    }
    @objc func reconstruct(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let log = ReviewDiagnostics.shared
            let attempt = UUID()
            guard let (id, clip) = self.clip(for: call) else {
                log.begin(attempt)
                log.reject(attempt, .expired)
                return
            }
            let opening = call.getString("scramble") ?? ""
            let start = call.getDouble("start") ?? .nan, end = call.getDouble("end") ?? .nan
            log.begin(attempt, seconds: end - start, fps: clip.fps, hasScramble: !opening.isEmpty, camera: clip.camera)
            guard self.jobs[id] == nil else {
                log.reject(attempt, .busy)
                call.reject("Review busy"); return
            }
            guard start >= 0, end > start, end <= clip.duration + 0.000001 else {
                log.reject(attempt, .invalidRange)
                call.reject("Invalid review range"); return
            }
            var region: CGRect?
            if let crop = call.getObject("crop") {
                guard let x = crop["x"] as? Double, let y = crop["y"] as? Double,
                      let w = crop["width"] as? Double, let h = crop["height"] as? Double,
                      x >= 0, y >= 0, w > 0, h > 0, x + w <= 1.000001, y + h <= 1.000001 else {
                    log.reject(attempt, .invalidCrop)
                    call.reject("Invalid crop"); return
                }
                region = CGRect(x: x, y: y, width: w, height: h)
            }
            var userTransform = ReviewImageTransform.identity
            if let transform = call.getObject("transform") {
                let rotation = (transform["rotation"] as? NSNumber)?.intValue ?? 0
                guard [0, 90, 180, 270].contains(rotation) else {
                    log.reject(attempt, .invalidTransform)
                    call.reject("Invalid transform"); return
                }
                userTransform = ReviewImageTransform(
                    rotation: rotation,
                    flipH: (transform["flipH"] as? Bool) ?? false,
                    flipV: (transform["flipV"] as? Bool) ?? false
                )
            }
            let job = clip.prepared ?? ReviewEngine()
            self.clips[id]?.prepared = nil
            self.jobs[id] = job
            let language = call.getString("language") ?? "en"
            self.work.async {
                var presentation = [String: Any]()
                let result = autoreleasepool { Result { try job.run(url: clip.file, start: start, end: end,
                    scramble: opening, language: language, region: region, userTransform: userTransform, captured: clip.capture, attempt: attempt, presentation: { presentation = $0 }) { progress in
                    DispatchQueue.main.async {
                        if self.jobs[id] === job { self.notifyListeners("progress", data: ["id": id, "value": progress]) }
                    }
                } } }
                switch result {
                case .failure(let error):
                    log.failed(attempt, error: error, diagnostic: presentation["diagnostic"] as? [String: Any])
                case .success: log.checkpoint(attempt, .delivery)
                }
                DispatchQueue.main.async {
                    self.jobs[id] = nil
                    if self.clips[id] == nil {
                        if case .success = result { log.reject(attempt, .cancelled) }
                        try? FileManager.default.removeItem(at: clip.file)
                        try? FileManager.default.removeItem(at: ReviewEngine.replayURL(clip.file))
                        call.reject("Cancelled"); return
                    }
                    if var diagnostic = presentation["diagnostic"] as? [String: Any] {
                        diagnostic["replayAvailable"] = job.replayAvailable
                        presentation["diagnostic"] = diagnostic
                    } else if job.replayAvailable {
                        presentation["diagnostic"] = ["replayAvailable": true]
                    }
                    switch result {
                    case .success(let text):
                        presentation["text"] = text
                        call.resolve(presentation)
                        log.succeeded(attempt)
                    case .failure(let error):
                        let code = (error as? ReviewLimit)?.rawValue ?? error.localizedDescription
                        // CAPPluginCallError wraps this dictionary in error.data, as Android does.
                        call.reject(code, code, nil, presentation["diagnostic"] as? [String: Any])
                    }
                }
            }
        }
    }
    @objc func exportReplay(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let (id, clip) = self.clip(for: call) else { return }
            guard self.jobs[id] == nil, let presenter = self.bridge?.viewController,
                  presenter.presentedViewController == nil else { call.reject("Review busy"); return }
            let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
            do {
                try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
                let file = folder.appendingPathComponent("cuberoot-review-replay.json")
                // Keep the selected version alive while the system share sheet is open.
                try FileManager.default.linkItem(at: ReviewEngine.replayURL(clip.file), to: file)
                let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
                sheet.completionWithItemsHandler = { _, completed, _, error in
                    try? FileManager.default.removeItem(at: folder)
                    if let error { call.reject(error.localizedDescription) }
                    else { call.resolve(["completed": completed]) }
                }
                sheet.popoverPresentationController?.sourceView = presenter.view
                sheet.popoverPresentationController?.sourceRect = presenter.view.bounds
                presenter.present(sheet, animated: true)
            } catch {
                try? FileManager.default.removeItem(at: folder)
                call.reject("Diagnostic replay unavailable")
            }
        }
    }

    @objc func release(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let session = call.getString("session") else { call.reject("Missing review session"); return }
            if call.getString("id") == nil && self.pickerCall?.getString("session") == session { self.dismissPicker() }
            for (id, clip) in self.clips where clip.session == session && (call.getString("id") == nil || call.getString("id") == id) {
                self.clips[id] = nil
                if let job = self.jobs[id] { job.cancel() } else {
                    try? FileManager.default.removeItem(at: clip.file)
                    try? FileManager.default.removeItem(at: ReviewEngine.replayURL(clip.file))
                }
            }
            call.resolve()
        }
    }
}
