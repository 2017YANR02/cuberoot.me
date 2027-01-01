import AVFoundation
import CoreML
import MetalPerformanceShadersGraph
import JavaScriptCore
import os
import CryptoKit
#if DEBUG

private struct DetectorCosts {
    var calls = 0
    var pixels = 0.0
    var prediction = 0.0
    var output = 0.0
    var total: Double { pixels + prediction + output }

    func log(_ name: String) {
        NSLog("Review detector %@: %d calls, input %.3f s, prediction %.3f s, output %.3f s",
              name, calls, pixels, prediction, output)
    }
}
#endif

struct ReviewImageTransform {
    let rotation: Int
    let flipH: Bool
    let flipV: Bool
    static let identity = ReviewImageTransform(rotation: 0, flipH: false, flipV: false)
    var isIdentity: Bool { rotation == 0 && !flipH && !flipV }
    var affineTransform: CGAffineTransform {
        let flip = CGAffineTransform(a: flipH ? -1 : 1, b: 0, c: 0, d: flipV ? -1 : 1, tx: 0, ty: 0)
        let rot: CGAffineTransform
        switch rotation {
        case 90: rot = CGAffineTransform(a: 0, b: 1, c: -1, d: 0, tx: 0, ty: 0)
        case 180: rot = CGAffineTransform(a: -1, b: 0, c: 0, d: -1, tx: 0, ty: 0)
        case 270: rot = CGAffineTransform(a: 0, b: -1, c: 1, d: 0, tx: 0, ty: 0)
        default: rot = .identity
        }
        return flip.concatenating(rot)
    }
    func mapPoint(_ x: Double, _ y: Double) -> (Double, Double) {
        let fx = flipH ? 1.0 - x : x
        let fy = flipV ? 1.0 - y : y
        switch rotation {
        case 90: return (1.0 - fy, fx)
        case 180: return (1.0 - fx, 1.0 - fy)
        case 270: return (fy, 1.0 - fx)
        default: return (fx, fy)
        }
    }
    func mapCrop(_ rect: CGRect) -> CGRect {
        guard !isIdentity else { return rect }
        let p1 = mapPoint(Double(rect.minX), Double(rect.minY))
        let p2 = mapPoint(Double(rect.maxX), Double(rect.maxY))
        let left = max(0, min(p1.0, p2.0))
        let right = min(1, max(p1.0, p2.0))
        let top = max(0, min(p1.1, p2.1))
        let bottom = min(1, max(p1.1, p2.1))
        return CGRect(x: left, y: top, width: right - left, height: bottom - top)
    }
}

struct ReviewFailure: LocalizedError {
    let errorDescription: String?
    init(_ message: String) { errorDescription = message }
}

enum ReviewLimit: String, LocalizedError {
    case memory = "review_memory_budget"
    case search = "review_search_limit"
    var errorDescription: String? { rawValue }
}

// Only the weights travel over the network. The graph always comes from this build.
enum ReviewWeights {
    static let names = ["ReviewBBox", "ReviewPose"]
    private static let root = Bundle.main.bundleURL.appendingPathComponent("ReviewModels")
    private static let cache = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("ReviewWeights")
    private static let relative = "weights/weight.bin"

    private static func digest(_ url: URL) throws -> String {
        digest(try Data(contentsOf: url, options: .mappedIfSafe))
    }
    private static func digest(_ bytes: Data) -> String {
        SHA256.hash(data: bytes)
            .map { String(format: "%02x", $0) }.joined()
    }
    private static func expected(_ name: String) throws -> String {
        try String(contentsOf: root.appendingPathComponent(name + ".sha256"), encoding: .utf8)
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }
    private static func source(_ name: String) -> URL { root.appendingPathComponent(name + ".mlmodelc") }

    // A live Debug install can reuse verified weights across app updates. Keep
    // these names separate from the release download cache.
    private static func stored(_ name: String, hash: String) -> URL {
        #if DEBUG && !targetEnvironment(simulator)
        return cache.appendingPathComponent("Preview-\(name)-\(hash).bin")
        #else
        return cache.appendingPathComponent(name)
        #endif
    }

    #if DEBUG && !targetEnvironment(simulator)
    static func cachePreviewWeights() {
        DispatchQueue.global(qos: .utility).async {
            for name in names {
                do {
                    let file = source(name).appendingPathComponent(relative)
                    let hash = try expected(name)
                    let target = stored(name, hash: hash)
                    guard FileManager.default.fileExists(atPath: file.path),
                          (try? digest(target)) != hash else { continue }
                    let bytes = try Data(contentsOf: file, options: .mappedIfSafe)
                    guard digest(bytes) == hash else { continue }
                    try prepareCache()
                    // The launcher only sees the final name once the write completes.
                    try bytes.write(to: target, options: .atomic)
                    let fm = FileManager.default
                    for old in try fm.contentsOfDirectory(at: cache, includingPropertiesForKeys: nil)
                        where old.lastPathComponent.hasPrefix("Preview-\(name)-") && old.lastPathComponent != target.lastPathComponent {
                        try? fm.removeItem(at: old)
                    }
                } catch {
                    // This build still has its signed assets. A cache miss sends them again.
                    continue
                }
            }
        }
    }
    #endif

    static func missing() -> [String] {
        names.filter { name in
            if FileManager.default.fileExists(atPath: source(name).appendingPathComponent(relative).path) { return false }
            guard let hash = try? expected(name) else { return true }
            return (try? digest(stored(name, hash: hash))) != hash
        }
    }

    private static func prepareCache() throws {
        var directory = cache
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try directory.setResourceValues(values)
    }

    static func download(_ name: String) async throws {
        let hash = try expected(name)
        let address = "https://static.cuberoot.me/tools/video-review/ios/review-\(hash).bin"
        guard let url = URL(string: address) else { throw URLError(.badURL) }
        let (file, response) = try await URLSession.shared.download(from: url)
        defer { try? FileManager.default.removeItem(at: file) }
        try Task.checkCancellation()
        guard (response as? HTTPURLResponse)?.statusCode == 200, try digest(file) == hash else {
            throw URLError(.cannotDecodeContentData)
        }
        try prepareCache()
        let target = stored(name, hash: hash)
        if FileManager.default.fileExists(atPath: target.path) {
            _ = try FileManager.default.replaceItemAt(target, withItemAt: file)
        } else {
            try FileManager.default.moveItem(at: file, to: target)
        }
    }

    // Called only on the serial review queue. Rebuild with the installed graph on
    // every process start, reusing the persistent weights without duplicating them.
    private static var ready = Set<String>()
    static func metalPackage(_ name: String) throws -> URL {
        let fm = FileManager.default
        let spec = name + ".mlpackage"
        let target = cache.appendingPathComponent(spec)
        if !ready.contains(spec) {
            try prepareCache()
            if fm.fileExists(atPath: target.path) { try fm.removeItem(at: target) }
            try fm.copyItem(at: root.appendingPathComponent(spec), to: target)
            let weights = target.appendingPathComponent("Data/com.apple.CoreML/" + relative)
            try fm.createDirectory(at: weights.deletingLastPathComponent(), withIntermediateDirectories: true)
            let bundled = source(name).appendingPathComponent(relative)
            if fm.fileExists(atPath: bundled.path) {
                // Standalone Debug builds have read-only weights in the app bundle.
                try fm.copyItem(at: bundled, to: weights)
            } else {
                try fm.linkItem(at: stored(name, hash: expected(name)), to: weights)
            }
            ready.insert(spec)
        }
        return target
    }

    static func model(_ name: String) throws -> URL {
        let graph = source(name)
        let fm = FileManager.default
        if fm.fileExists(atPath: graph.appendingPathComponent(relative).path) { return graph }
        let target = cache.appendingPathComponent(name + ".mlmodelc")
        if !ready.contains(name) {
            if fm.fileExists(atPath: target.path) { try fm.removeItem(at: target) }
            try fm.copyItem(at: graph, to: target)
            try fm.createDirectory(at: target.appendingPathComponent("weights"), withIntermediateDirectories: true)
            try fm.linkItem(at: stored(name, hash: expected(name)), to: target.appendingPathComponent(relative))
            ready.insert(name)
        }
        return target
    }
}

/// The serial review worker reuses the same input and output for every frame.
/// Finish copying a prediction to JavaScript before starting the next one.
private struct DetectorInference {
    let input: UnsafeMutablePointer<Float>
    let run: () throws -> MLMultiArray

    init(name: String, size: Int) throws {
        let side = NSNumber(value: size)
        let shape: [NSNumber] = [1, 3, side, side]
        guard let device = MTLCreateSystemDefaultDevice() else { throw ReviewFailure("GPU unavailable") }
        if #available(iOS 18, *) {
            let url = try ReviewWeights.metalPackage(name)
            guard let queue = device.makeCommandQueue(),
                  let pixels = device.makeBuffer(length: 3 * size * size * MemoryLayout<Float>.stride, options: .storageModeShared)
            else { throw ReviewFailure("GPU unavailable") }

            // App Store SIGABRTs were in applyOptimizationPassesWithDevice. Use
            // Metal directly, without the extra level-1 placement/optimization passes.
            let descriptor = MPSGraphCompilationDescriptor()
            descriptor.optimizationLevel = .level0
            descriptor.waitForCompilationCompletion = true
            let graph = MPSGraphExecutable(coreMLPackageAtURL: url, descriptor: descriptor)
            let types = graph.getOutputTypes(with: MPSGraphDevice(mtlDevice: device),
                inputTypes: [MPSGraphShapedType(shape: shape, dataType: .float32)], compilationDescriptor: descriptor)
            let expected: [NSNumber] = name == "ReviewBBox" ? [1, 5, 8400] : [1, 16, 1344]
            guard let types, types.count == 1, types[0].dataType == .float32, types[0].shape == expected else {
                throw ReviewFailure("Detector output")
            }
            let count = expected[1].intValue * expected[2].intValue
            guard let values = device.makeBuffer(length: count * MemoryLayout<Float>.stride, options: .storageModeShared)
            else { throw ReviewFailure("GPU unavailable") }
            let feed = MPSGraphTensorData(pixels, shape: shape, dataType: .float32)
            let result = MPSGraphTensorData(values, shape: expected, dataType: .float32)
            let output = try MLMultiArray(dataPointer: values.contents(), shape: expected, dataType: .float32,
                strides: [NSNumber(value: count), expected[2], 1], deallocator: { _ in _ = values })
            input = pixels.contents().assumingMemoryBound(to: Float.self)
            run = {
                let buffer = MPSCommandBuffer(from: queue)
                graph.encode(to: buffer, inputs: [feed], results: [result], executionDescriptor: nil)
                buffer.commit()
                buffer.waitUntilCompleted()
                guard buffer.status == .completed else { throw ReviewFailure("GPU execution") }
                return output
            }
        } else {
            // Importing a Core ML package directly into MPSGraph requires iOS 18.
            let configuration = MLModelConfiguration()
            configuration.computeUnits = .cpuAndGPU
            let model = try MLModel(contentsOf: ReviewWeights.model(name), configuration: configuration)
            let pixels = try MLMultiArray(shape: shape, dataType: .float32)
            let features = try MLDictionaryFeatureProvider(dictionary: ["images": MLFeatureValue(multiArray: pixels)])
            input = pixels.dataPointer.assumingMemoryBound(to: Float.self)
            run = {
                let prediction = try model.prediction(from: features)
                guard let array = prediction.featureValue(for: "output0")?.multiArrayValue else { throw ReviewFailure("Detector output") }
                return array
            }
        }
    }
}

private final class DetectorModel {
    #if DEBUG
    var costs = DetectorCosts()
    #endif
    private let inference: DetectorInference
    let size: Int
    init(_ name: String, size: Int) throws {
        self.size = size
        inference = try DetectorInference(name: name, size: size)
    }
    func predict(_ frame: CVPixelBuffer, _ transform: CGAffineTransform, _ crop: JSValue, origin: CGPoint, in js: JSContext) throws -> JSValue {
        func n(_ key: String) -> Int32 { crop.forProperty(key).toInt32() }
        #if DEBUG
        let begin = CACurrentMediaTime()
        #endif
        CVPixelBufferLockBaseAddress(frame, .readOnly)
        let valid = review_pixels(CVPixelBufferGetBaseAddress(frame)?.assumingMemoryBound(to: UInt8.self),
            Int32(CVPixelBufferGetWidth(frame)), Int32(CVPixelBufferGetHeight(frame)), Int32(CVPixelBufferGetBytesPerRow(frame)),
            Int32(transform.a.rounded()), Int32(transform.b.rounded()), Int32(transform.c.rounded()), Int32(transform.d.rounded()),
            Int32(origin.x) + n("cropX"), Int32(origin.y) + n("cropY"), n("cropWidth"), n("cropHeight"), n("resizedWidth"), n("resizedHeight"), n("padX"), n("padY"),
            Int32(size), size == 256, inference.input)
        CVPixelBufferUnlockBaseAddress(frame, .readOnly)
        guard valid else { throw ReviewFailure("Detector input") }
        #if DEBUG
        let inputReady = CACurrentMediaTime()
        #endif
        let array = try inference.run()
        #if DEBUG
        let predicted = CACurrentMediaTime()
        defer {
            costs.calls += 1
            costs.pixels += inputReady - begin
            costs.prediction += predicted - inputReady
            costs.output += CACurrentMediaTime() - predicted
        }
        #endif
        guard array.shape.count == 3, array.dataType == .float32,
              let dest = JSObjectMakeTypedArray(js.jsGlobalContextRef, kJSTypedArrayTypeFloat32Array, array.count, nil),
              let bytes = JSObjectGetTypedArrayBytesPtr(js.jsGlobalContextRef, dest, nil) else { throw ReviewFailure("Detector output") }
        let rows = array.shape[1].intValue, cols = array.shape[2].intValue
        let sy = array.strides[1].intValue, sx = array.strides[2].intValue
        let source = array.dataPointer.assumingMemoryBound(to: Float.self)
        if sx == 1 && sy == cols { memcpy(bytes, source, array.count * 4) }
        else {
            let output = bytes.assumingMemoryBound(to: Float.self)
            for r in 0..<rows {
                for c in 0..<cols { output[r * cols + c] = source[r * sy + c * sx] }
            }
        }
        return JSValue(jsValueRef: dest, in: js)
    }
}

/// Owns the file reader, inference, native Rust search, and local notation context for one review.
final class ReviewEngine {
    static func replayURL(_ movie: URL) -> URL { movie.appendingPathExtension("review.json") }
    private(set) var replayAvailable = false

    #if DEBUG
    static func runFileProbe() {
        let dir = FileManager.default.temporaryDirectory
        let movie = dir.appendingPathComponent("review-probe.mov")
        let report = dir.appendingPathComponent("review-probe.json")
        let engine = ReviewEngine()
        var fields = [String: Any]()
        do {
            let end = AVURLAsset(url: movie).duration.seconds
            guard end.isFinite && end > 0 else { throw ReviewFailure("Invalid video") }
            let text = try engine.run(url: movie, start: 0, end: end, scramble: "", language: "zh",
                presentation: { fields = $0 }, progress: { _ in })
            fields["text"] = text
        } catch {
            fields["failed"] = true
        }
        let keys = ["failed", "text", "diagnostic", "rawMoves", "scramble", "timeline"]
        do {
            try JSONSerialization.data(withJSONObject: fields.filter { keys.contains($0.key) })
                .write(to: report, options: [.atomic, .completeFileProtection])
        } catch { NSLog("Review probe export failed") }
    }
    #endif
    private let lock = NSLock()
    private var stopped = false
    private var session: UnsafeMutableRawPointer?
    var active: Bool { lock.lock(); defer { lock.unlock() }; return !stopped }
    func cancel() { lock.lock(); stopped = true; if let session { review_cancel(session) }; lock.unlock() }

    func takePreview() -> [String: Any]? {
        lock.lock()
        let output = session.flatMap { review_take_preview($0) }
        lock.unlock()
        guard let output else { return nil }
        defer { review_free(output) }
        return (try? JSONSerialization.jsonObject(with: Data(bytes: output, count: strlen(output)))) as? [String: Any]
    }

    // The picker and this engine use the same serial queue for model access.
    private var acquisitionModel: DetectorModel?
    private var poseModel: DetectorModel?

    func prepareModels() throws {
        // Leave the UI and decoder the same minimum reserve used by move search.
        let reserve = 192 * 1024 * 1024
        func hasHeadroom() -> Bool {
            #if targetEnvironment(simulator)
            // Simulator has no jetsam budget and can report zero available bytes.
            return review_simulator_footprint() < 1024 * 1024 * 1024 - reserve
            #else
            return os_proc_available_memory() > reserve
            #endif
        }
        if acquisitionModel == nil {
            guard hasHeadroom() else {
                NSLog("Review diagnostic stage=model_load reason=review_memory_budget")
                throw ReviewLimit.memory
            }
            acquisitionModel = try DetectorModel("ReviewBBox", size: 640)
        }
        if poseModel == nil {
            guard hasHeadroom() else {
                NSLog("Review diagnostic stage=model_load reason=review_memory_budget")
                throw ReviewLimit.memory
            }
            poseModel = try DetectorModel("ReviewPose", size: 256)
        }
    }

    func discardModels() {
        acquisitionModel = nil
        poseModel = nil
    }

    private var transform = CGAffineTransform.identity
    private var cropOrigin = CGPoint.zero
    private var currentPixel: CVPixelBuffer?
    private var captureAPI: JSValue?
    private var captureTicks = Set<Int>()
    private var captureSize = CGSize.zero
    private var captureKey: String?

    private func context() throws -> JSContext {
        guard let script = Bundle.main.url(forResource: "Review", withExtension: "js"),
              let js = JSContext() else { throw ReviewFailure("Video runtime") }
        let predict: @convention(block) (Bool, JSValue) -> JSValue? = { [weak self, weak js] isPose, crop in
            guard let self, let current = self.currentPixel, let js, let detector = isPose ? self.poseModel : self.acquisitionModel else { return nil }
            do { return try detector.predict(current, self.transform, crop, origin: self.cropOrigin, in: js) }
            catch { js.exception = JSValue(newErrorFromMessage: error.localizedDescription, in: js); return nil }
        }
        js.setObject(predict, forKeyedSubscript: "reviewPredict" as NSString)
        let decode64: @convention(block) (String) -> String? = { value in
            Data(base64Encoded: value).map { String(decoding: $0.map(UInt16.init), as: UTF16.self) }
        }
        js.setObject(decode64, forKeyedSubscript: "atob" as NSString)
        js.evaluateScript("globalThis.performance={now:Date.now};globalThis.console={log(){},warn(){},error(){},debug(){},info(){}};globalThis.setTimeout=(f)=>{Promise.resolve().then(f);return 0};globalThis.clearTimeout=()=>{}")
        js.evaluateScript(try String(contentsOf: script, encoding: .utf8))
        if let exception = js.exception { throw ReviewFailure(exception.toString()) }
        return js
    }

    // Called on the analysis queue. Never retain a camera pixel after its inference.
    func startCapture() throws {
        try prepareModels()
        let js = try context()
        let api = js.objectForKeyedSubscript("Review")!
        let config = api.invokeMethod("configuration", withArguments: ["", 30, 0, 1])!
        guard let handle = review_begin(config.toString()) else { throw ReviewFailure("Pose configuration") }
        lock.lock(); session = handle; lock.unlock()
        captureKey = api.invokeMethod("centerKey", withArguments: [""])?.toString()
        captureAPI = api
    }

    func capture(_ pixel: CVPixelBuffer, at time: Double) {
        let tick = Int((time * 1000).rounded())
        guard let api = captureAPI, let session, active, !captureTicks.contains(tick) else { return }
        let w = CVPixelBufferGetWidth(pixel), h = CVPixelBufferGetHeight(pixel)
        currentPixel = pixel
        defer { currentPixel = nil }
        if let frame = api.invokeMethod("frame", withArguments: [w, h, tick]), api.context.exception == nil,
           let observations = frame.toString(), review_frame(session, observations) {
            captureTicks.insert(tick)
            captureSize = CGSize(width: w, height: h)
        } else { cancel() }
    }

    func finishCapture(rate: Int) -> CapturedReviewFits? {
        guard let handle = session else { return nil }
        let data = review_capture_seal(handle)
        lock.lock(); session = nil; lock.unlock()
        review_destroy(handle)
        captureAPI = nil
        discardModels()
        guard let data else { return nil }
        return CapturedReviewFits(data, rate: rate, ticks: captureTicks, size: captureSize, key: captureKey)
    }

    func run(url: URL, start: Double, end: Double, scramble: String, language: String,
             region: CGRect? = nil, userTransform: ReviewImageTransform = .identity, captured: CapturedReviewFits? = nil, attempt: UUID? = nil,
             presentation: (([String: Any]) -> Void)? = nil,
             progress: @escaping (Double) -> Void) throws -> String {
        func checkpoint(_ stage: ReviewDiagnostics.Stage) {
            if let attempt { ReviewDiagnostics.shared.checkpoint(attempt, stage) }
        }
        checkpoint(.setup)
        replayAvailable = false
        let replayURL = Self.replayURL(url)
        try? FileManager.default.removeItem(at: replayURL)
        var report: [String: Any] = [:]
        let began = ProcessInfo.processInfo.systemUptime
        let asset = AVURLAsset(url: url)
        guard let track = asset.tracks(withMediaType: .video).first else { throw ReviewFailure("Video track") }
        let fps = Double(track.nominalFrameRate)
        transform = track.preferredTransform.concatenating(userTransform.affineTransform)
        let js = try context()
        var exception: String?
        js.exceptionHandler = { _, value in exception = value?.toString() }
        defer { discardModels() }
        let watch = Bundle.main.bundleURL.appendingPathComponent("Watch/CubeRootWatch.app")
        let algorithm: @convention(block) (String) -> String? = { name in
            guard name.allSatisfy({ $0.isLetter || $0.isNumber }) else { return nil }
            let path = name == "lookup" ? "WatchAlgData.json" : "WatchAlgorithms/\(name).json"
            return try? String(contentsOf: watch.appendingPathComponent(path), encoding: .utf8)
        }
        js.setObject(algorithm, forKeyedSubscript: "reviewAlgorithm" as NSString)
        let diagnostic: @convention(block) (String, String, Int) -> Void = { stage, reason, tick in
            NSLog("Review diagnostic stage=%@ reason=%@ tick_ms=%ld", stage, reason, tick)
        }
        js.setObject(diagnostic, forKeyedSubscript: "reviewDiagnostic" as NSString)
        var notation: String?, failure: String?
        let complete: @convention(block) (String, String) -> Void = { value, error in notation = value; failure = error }
        js.setObject(complete, forKeyedSubscript: "reviewComplete" as NSString)
        if let presentation {
            let receive: @convention(block) (JSValue) -> Void = { value in
                if let fields = value.toDictionary() as? [String: Any] {
                    #if DEBUG
                    // Compare the entire timed solution across runs without logging user footage or notation.
                    let keys = ["rawScramble", "rawMoves", "timeline", "captionHeader", "scramble", "editorQuery"]
                    let result = fields.filter { keys.contains($0.key) }
                    if result.count == keys.count, let data = try? JSONSerialization.data(withJSONObject: result, options: .sortedKeys) {
                        let digest = SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
                        NSLog("Review timed result SHA256 %@", digest)
                        if ProcessInfo.processInfo.environment["CUBEROOT_REVIEW_COMPARE"] == "1" {
                            let url = FileManager.default.temporaryDirectory.appendingPathComponent("review-comparison.json")
                            do { try data.write(to: url, options: .atomic) }
                            catch { NSLog("Review comparison export failed: %@", error.localizedDescription) }
                        }
                    }
                    #endif
                    report = fields["diagnostic"] as? [String: Any] ?? [:]
                    presentation(fields)
                }
            }
            js.setObject(receive, forKeyedSubscript: "reviewPresentation" as NSString)
        }
        let api = js.objectForKeyedSubscript("Review")!
        guard let config = api.invokeMethod("configuration", withArguments: [scramble, fps > 0 ? fps : 30, start, end, true, true])?.toString(),
              let pipeline = review_begin(config) else { throw ReviewFailure(exception ?? "Pose configuration") }
        lock.lock(); session = pipeline; lock.unlock()
        var closed = false
        defer {
            if !closed {
                review_cancel(pipeline); review_free(review_finish(pipeline))
            }
            lock.lock(); session = nil; lock.unlock()
            let summary = (try? JSONSerialization.data(withJSONObject: report)).map { String(decoding: $0, as: UTF8.self) } ?? "{}"
            replayAvailable = review_replay_finish(pipeline, summary)
            review_destroy(pipeline)
        }
        let ready = ProcessInfo.processInfo.systemUptime
        let size = track.naturalSize.applying(transform)
        let full = CGRect(x: 0, y: 0, width: abs(size.width), height: abs(size.height))
        let mappedRegion = region.map { userTransform.mapCrop($0) }
        let bounds = mappedRegion.map { CGRect(x: $0.minX * full.width, y: $0.minY * full.height,
            width: $0.width * full.width, height: $0.height * full.height).integral.intersection(full) } ?? full
        cropOrigin = bounds.origin
        api.invokeMethod("setSourceSize", withArguments: [Int(bounds.width), Int(bounds.height)])
        let key = api.invokeMethod("centerKey", withArguments: [scramble])?.toString()
        let cache = captured.flatMap { region == nil && userTransform.isIdentity && $0.size == full.size && $0.key == key ? $0 : nil }
        let environment: [String: Any] = [
            "system": ProcessInfo.processInfo.operatingSystemVersionString,
            "platform": "iOS", "language": language, "captureCache": cache != nil,
            "version": Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "",
            "build": Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "",
            "modelPins": ReviewWeights.names.map { name in
                (try? String(contentsOf: Bundle.main.bundleURL.appendingPathComponent("ReviewModels/\(name).sha256"),
                    encoding: .utf8))?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
            },
            "size": [full.width, full.height], "crop": [bounds.minX, bounds.minY, bounds.width, bounds.height]
        ]
        if let metadata = try? JSONSerialization.data(withJSONObject: environment) {
            review_replay_begin(pipeline, replayURL.path, String(decoding: metadata, as: UTF8.self))
            try? FileManager.default.setAttributes([.protectionKey: FileProtectionType.complete], ofItemAtPath: replayURL.path)
        }
        #if DEBUG
        if let captured, cache == nil {
            print("Native capture: using file frames (capture \(captured.size), movie \(full.size), cropped \(region != nil), matching centers \(captured.key == key))")
        }
        #endif
        var matchedTicks: [Int: Int] = [:]
        var missingTicks = Set<Int>()
        var replayTicks: [UInt64] = []
        var windows = [start..<end]
        var reused = 0
        if let cache {
            // Compressed sample timestamps verify exactly which camera frames actually made it into the movie.
            let times = try readMovieTimes(asset, track, start, end)
            windows = []
            let samples = ReviewSampling.samples(times, fps: Double(cache.rate)) { tick in
                guard cache.ticks.contains(tick) else { return false }
                let fitted = review_capture_has_fit(cache.handle, tick)
                if !fitted { diagnostic("cache_preflight", "missing_fit", tick) }
                return fitted
            }
            for (tick, match) in samples {
                replayTicks.append(UInt64(match ?? tick))
                if let match {
                    matchedTicks[tick] = match
                    reused += 1
                    continue
                }
                missingTicks.insert(tick)
                let t = Double(tick) / 1000
                let window = max(start, t - 0.20)..<min(end, t + 0.20)
                if let last = windows.last, last.upperBound >= window.lowerBound {
                    windows[windows.count - 1] = last.lowerBound..<max(last.upperBound, window.upperBound)
                } else { windows.append(window) }
            }
            review_capture_preview(pipeline, cache.handle, replayTicks, replayTicks.count, Int32(bounds.width), Int32(bounds.height))
        }
        #if DEBUG
        var decoded = 0, processed = 0
        var decodeTime = 0.0, runtimeTime = 0.0, fitSubmitTime = 0.0
        var modelLoadTime = 0.0
        #endif
        var lastTick = -1
        var startedInference = false
        var acceptingFrames = true
        for window in windows {
            #if DEBUG
            let loading = CACurrentMediaTime()
            #endif
            if !startedInference { checkpoint(.models) }
            try prepareModels()
            if !startedInference { checkpoint(.decoder) }
            #if DEBUG
            modelLoadTime += CACurrentMediaTime() - loading
            #endif
            let reader = try AVAssetReader(asset: asset)
            reader.timeRange = CMTimeRange(start: CMTime(seconds: window.lowerBound, preferredTimescale: 60000),
                end: CMTime(seconds: window.upperBound, preferredTimescale: 60000))
            let out = AVAssetReaderTrackOutput(track: track, outputSettings: [
                kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
            out.alwaysCopiesSampleData = false
            reader.add(out)
            guard reader.startReading() else { throw reader.error ?? ReviewFailure("Video decoder") }
            defer { reader.cancelReading() }
            var lastBucket = -1
            while active, acceptingFrames {
                #if DEBUG
                let reading = CACurrentMediaTime()
                #endif
                guard let sample = out.copyNextSampleBuffer() else { break }
                #if DEBUG
                decoded += 1
                decodeTime += CACurrentMediaTime() - reading
                #endif
                try autoreleasepool {
                    let time = CMSampleBufferGetPresentationTimeStamp(sample).seconds
                    let tick = Int((time * 1000).rounded())
                    guard time >= start - 1e-7, time < end, tick > lastTick, let pixel = CMSampleBufferGetImageBuffer(sample) else { return }
                    if let cache {
                        if let matched = matchedTicks[tick] {
                            if let observations = review_capture_observation(cache.handle, matched) {
                                api.invokeMethod("restoreTracking", withArguments: [String(cString: observations)])
                                if let exception { throw ReviewFailure(exception) }
                            }
                            return
                        }
                        guard missingTicks.contains(tick) else { return }
                    } else {
                        let bucket = ReviewSampling.bucket(time, fps: fps)
                        guard bucket > lastBucket else { return }
                        lastBucket = bucket
                    }
                    lastTick = tick
                    currentPixel = pixel
                    defer { currentPixel = nil }
                    #if DEBUG
                    let detecting = CACurrentMediaTime()
                    #endif
                    if !startedInference {
                        checkpoint(.inference)
                        startedInference = true
                    }
                    let value = api.invokeMethod("frame", withArguments: [Int(bounds.width), Int(bounds.height), tick])
                    if let exception { throw ReviewFailure(exception) }
                    guard let frame = value?.toString() else { throw ReviewFailure("Frame observations") }
                    #if DEBUG
                    let submitting = CACurrentMediaTime()
                    processed += 1
                    runtimeTime += submitting - detecting
                    #endif
                    acceptingFrames = review_frame(pipeline, frame)
                    #if DEBUG
                    fitSubmitTime += CACurrentMediaTime() - submitting
                    #endif
                    progress((time - start) / (end - start) * 0.6)
                }
            }
            if let error = reader.error { throw error }
        }
        guard active else { throw CancellationError() }
        guard lastTick >= 0 || !replayTicks.isEmpty else { throw ReviewFailure("Video contains no frames") }
        let detected = ProcessInfo.processInfo.systemUptime
        #if DEBUG
        let bbox = acquisitionModel?.costs ?? DetectorCosts(), pose = poseModel?.costs ?? DetectorCosts()
        bbox.log("bbox")
        pose.log("pose")
        NSLog("Review frames: %d decoded, %d inferred, %d reusable; load %.3f s, reader %.3f s, JS/bridge %.3f s, fit submit/wait %.3f s, other %.3f s, thermal %ld",
              decoded, processed, reused, modelLoadTime, decodeTime, runtimeTime - bbox.total - pose.total, fitSubmitTime,
              detected - ready - modelLoadTime - decodeTime - runtimeTime - fitSubmitTime, ProcessInfo.processInfo.thermalState.rawValue)
        #endif
        // A recording can reuse every fitted frame and skip the decoder callbacks.
        checkpoint(.search)
        progress(0.60)
        discardModels()
        closed = true
        let output: UnsafeMutablePointer<CChar>?
        if let cache {
            #if DEBUG
            print("Native capture review: \(reused)/\(replayTicks.count) recorded fits reused, \(windows.count) repair windows")
            #endif
            output = review_capture_search(pipeline, cache.handle, replayTicks, replayTicks.count, lastTick >= 0)
        } else { output = review_finish(pipeline) }
        guard let result = output else { throw ReviewFailure("Pose reconstruction") }
        defer { review_free(result) }
        guard active else { throw CancellationError() }
        let solved = ProcessInfo.processInfo.systemUptime
        checkpoint(.notation)
        progress(0.94)
        #if DEBUG
        var lastMark = solved
        let mark: @convention(block) (String) -> Void = { stage in
            let now = ProcessInfo.processInfo.systemUptime
            NSLog("Review notation %@ %.3f s", stage, now - lastMark)
            lastMark = now
        }
        js.setObject(mark, forKeyedSubscript: "reviewNotationStage" as NSString)
        #endif
        api.invokeMethod("notation", withArguments: [String(cString: result), scramble, fps > 0 ? fps : 30, start, end, language])
        if let exception { throw ReviewFailure(exception) }
        guard let notation, !notation.isEmpty else {
            if let failure, let limit = ReviewLimit(rawValue: failure) { throw limit }
            if failure == "state_limit" { throw ReviewLimit.search }
            throw ReviewFailure(failure ?? "Incomplete notation")
        }
        #if DEBUG
        NSLog("Native video review completed in %.3f s (setup %.3f, frames %.3f, finish search %.3f, notation %.3f)",
              ProcessInfo.processInfo.systemUptime - began, ready - began, detected - ready, solved - detected,
              ProcessInfo.processInfo.systemUptime - solved)
        #endif
        return notation
    }
}


final class CapturedReviewFits {
    let handle: UnsafeMutableRawPointer
    let rate: Int
    let ticks: Set<Int>
    let size: CGSize
    let key: String?
    init(_ handle: UnsafeMutableRawPointer, rate: Int, ticks: Set<Int>, size: CGSize, key: String?) {
        self.handle = handle; self.rate = rate; self.ticks = ticks; self.size = size; self.key = key
    }
    deinit { review_capture_free(handle) }
}

private func readMovieTimes(_ asset: AVAsset, _ track: AVAssetTrack, _ start: Double, _ end: Double) throws -> [Double] {
    let reader = try AVAssetReader(asset: asset)
    reader.timeRange = CMTimeRange(start: CMTime(seconds: start, preferredTimescale: 60000),
                                   end: CMTime(seconds: end, preferredTimescale: 60000))
    let out = AVAssetReaderTrackOutput(track: track, outputSettings: nil)
    out.alwaysCopiesSampleData = false
    reader.add(out)
    guard reader.startReading() else { throw reader.error ?? ReviewFailure("Movie timestamps") }
    var times = [Double]()
    while let sample = out.copyNextSampleBuffer() {
        let time = CMSampleBufferGetPresentationTimeStamp(sample).seconds
        if time >= start - 1e-7 && time < end { times.append(time) }
    }
    if let error = reader.error { throw error }
    return times.sorted()
}

enum ReviewSampling {
    // Use the original PTS for the 30 Hz grid; millisecond rounding moves bucket boundaries.
    static func bucket(_ elapsed: Double, fps: Double) -> Int {
        fps > 30.001 ? Int(floor(elapsed * 30 + 0.0001)) : Int((elapsed * 1000).rounded())
    }

    static func samples(_ times: [Double], fps: Double, hasFit: (Int) -> Bool) -> [(tick: Int, match: Int?)] {
        var selected: [(tick: Int, match: Int?)] = []
        var lastBucket = -1
        for time in times {
            let bucket = bucket(time, fps: fps)
            let tick = Int((time * 1000).rounded())
            let match = [tick, tick - 1, tick + 1].first(where: hasFit)
            if bucket != lastBucket {
                selected.append((tick, match))
                lastBucket = bucket
            } else if match != nil, selected.last?.match == nil {
                // The camera delegate may have received only a later frame in this bucket.
                selected[selected.count - 1] = (tick, match)
            }
        }
        return selected
    }
}
