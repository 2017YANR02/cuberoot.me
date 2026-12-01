import AVFoundation
import CoreML
import JavaScriptCore
import os

struct ReviewFailure: LocalizedError {
    let errorDescription: String?
    init(_ message: String) { errorDescription = message }
}

enum ReviewLimit: String, LocalizedError {
    case memory = "review_memory_budget"
    case search = "review_search_limit"
    var errorDescription: String? { rawValue }
}

private final class DetectorModel {
    let model: MLModel
    let input: MLMultiArray
    let features: MLFeatureProvider
    let size: Int
    init(_ name: String, size: Int) throws {
        guard let url = Bundle.main.url(forResource: name, withExtension: "mlmodelc") else { throw ReviewFailure(name) }
        self.size = size
        model = try MLModel(contentsOf: url, configuration: MLModelConfiguration())
        input = try MLMultiArray(shape: [1, 3, NSNumber(value: size), NSNumber(value: size)], dataType: .float32)
        features = try MLDictionaryFeatureProvider(dictionary: ["images": MLFeatureValue(multiArray: input)])
    }
    func predict(_ frame: CVPixelBuffer, _ transform: CGAffineTransform, _ crop: JSValue, origin: CGPoint, in js: JSContext) throws -> JSValue {
        func n(_ key: String) -> Int32 { crop.forProperty(key).toInt32() }
        CVPixelBufferLockBaseAddress(frame, .readOnly)
        let valid = review_pixels(CVPixelBufferGetBaseAddress(frame)?.assumingMemoryBound(to: UInt8.self),
            Int32(CVPixelBufferGetWidth(frame)), Int32(CVPixelBufferGetHeight(frame)), Int32(CVPixelBufferGetBytesPerRow(frame)),
            Int32(transform.a.rounded()), Int32(transform.b.rounded()), Int32(transform.c.rounded()), Int32(transform.d.rounded()),
            Int32(origin.x) + n("cropX"), Int32(origin.y) + n("cropY"), n("cropWidth"), n("cropHeight"), n("resizedWidth"), n("resizedHeight"), n("padX"), n("padY"),
            Int32(size), size == 256, input.dataPointer.assumingMemoryBound(to: Float.self))
        CVPixelBufferUnlockBaseAddress(frame, .readOnly)
        guard valid, let array = try model.prediction(from: features).featureValue(for: "output0")?.multiArrayValue,
              array.shape.count == 3, array.dataType == .float32,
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
        if acquisitionModel == nil {
            guard os_proc_available_memory() > reserve else { throw ReviewLimit.memory }
            acquisitionModel = try DetectorModel("ReviewBBox", size: 640)
        }
        if poseModel == nil {
            guard os_proc_available_memory() > reserve else { throw ReviewLimit.memory }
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
    // Overlapping repair windows can reuse the detector input for their fitted neighbours.
    // Keep this optional context bounded independently of recording length.
    private var captureObservations: [Int: String] = [:]
    private var observationBytes = 0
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
            if observationBytes + observations.utf8.count <= 16 * 1024 * 1024 {
                captureObservations[tick] = observations
                observationBytes += observations.utf8.count
            }
            captureTicks.insert(tick)
            captureSize = CGSize(width: w, height: h)
        } else { cancel() }
    }

    func finishCapture() -> CapturedReviewFits? {
        guard let handle = session else { return nil }
        let data = review_capture_seal(handle)
        lock.lock(); session = nil; lock.unlock()
        review_destroy(handle)
        captureAPI = nil
        discardModels()
        guard let data else { return nil }
        return CapturedReviewFits(data, ticks: captureTicks, observations: captureObservations, size: captureSize, key: captureKey)
    }

    func run(url: URL, start: Double, end: Double, scramble: String, language: String,
             region: CGRect? = nil, captured: CapturedReviewFits? = nil, presentation: (([String: Any]) -> Void)? = nil,
             progress: @escaping (Double) -> Void) throws -> String {
        let began = ProcessInfo.processInfo.systemUptime
        let asset = AVURLAsset(url: url)
        guard let track = asset.tracks(withMediaType: .video).first else { throw ReviewFailure("Video track") }
        let fps = Double(track.nominalFrameRate)
        transform = track.preferredTransform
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
        var notation: String?, failure: String?
        let complete: @convention(block) (String, String) -> Void = { value, error in notation = value; failure = error }
        js.setObject(complete, forKeyedSubscript: "reviewComplete" as NSString)
        if let presentation {
            let receive: @convention(block) (JSValue) -> Void = { value in
                if let fields = value.toDictionary() as? [String: Any] { presentation(fields) }
            }
            js.setObject(receive, forKeyedSubscript: "reviewPresentation" as NSString)
        }
        let api = js.objectForKeyedSubscript("Review")!
        guard let config = api.invokeMethod("configuration", withArguments: [scramble, fps > 0 ? fps : 30, start, end, true])?.toString(),
              let pipeline = review_begin(config) else { throw ReviewFailure(exception ?? "Pose configuration") }
        lock.lock(); session = pipeline; lock.unlock()
        var closed = false
        defer {
            if !closed {
                review_cancel(pipeline); review_free(review_finish(pipeline))
            }
            lock.lock(); session = nil; lock.unlock()
            review_destroy(pipeline)
        }
        let ready = ProcessInfo.processInfo.systemUptime
        let size = track.naturalSize.applying(transform)
        let full = CGRect(x: 0, y: 0, width: abs(size.width), height: abs(size.height))
        let bounds = region.map { CGRect(x: $0.minX * full.width, y: $0.minY * full.height,
            width: $0.width * full.width, height: $0.height * full.height).integral.intersection(full) } ?? full
        cropOrigin = bounds.origin
        api.invokeMethod("setSourceSize", withArguments: [Int(bounds.width), Int(bounds.height)])
        let key = api.invokeMethod("centerKey", withArguments: [scramble])?.toString()
        let cache = captured.flatMap { region == nil && $0.size == full.size && $0.key == key ? $0 : nil }
        #if DEBUG
        if let captured, cache == nil {
            print("Native capture: using file frames (capture \(captured.size), movie \(full.size), cropped \(region != nil), matching centers \(captured.key == key))")
        }
        #endif
        var matchedTicks: [Int: Int] = [:]
        var replayTicks: [UInt64] = []
        var windows = [start..<end]
        var reused = 0
        if let cache {
            // Compressed sample timestamps verify exactly which camera frames actually made it into the movie.
            let movieTicks = try readMovieTicks(asset, track, start, end)
            windows = []
            for tick in movieTicks {
                let match = [tick, tick - 1, tick + 1].first(where: cache.ticks.contains)
                replayTicks.append(UInt64(match ?? tick))
                if let match {
                    matchedTicks[tick] = match
                    reused += 1
                    continue
                }
                let t = Double(tick) / 1000
                let window = max(start, t - 0.20)..<min(end, t + 0.20)
                if let last = windows.last, last.upperBound >= window.lowerBound {
                    windows[windows.count - 1] = last.lowerBound..<max(last.upperBound, window.upperBound)
                } else { windows.append(window) }
            }
        }
        var lastTick = -1
        var acceptingFrames = true
        for window in windows {
            try prepareModels()
            let reader = try AVAssetReader(asset: asset)
            reader.timeRange = CMTimeRange(start: CMTime(seconds: window.lowerBound, preferredTimescale: 60000),
                end: CMTime(seconds: window.upperBound, preferredTimescale: 60000))
            let out = AVAssetReaderTrackOutput(track: track, outputSettings: [
                kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
            out.alwaysCopiesSampleData = false
            reader.add(out)
            guard reader.startReading() else { throw reader.error ?? ReviewFailure("Video decoder") }
            defer { reader.cancelReading() }
            var origin: Double?, lastBucket = -1
            while active, acceptingFrames, let sample = out.copyNextSampleBuffer() {
                try autoreleasepool {
                    let time = CMSampleBufferGetPresentationTimeStamp(sample).seconds
                    let tick = Int((time * 1000).rounded())
                    guard time >= start - 1e-7, time < end, tick > lastTick, let pixel = CMSampleBufferGetImageBuffer(sample) else { return }
                    if origin == nil { origin = time }
                    let bucket = Int(floor((time - origin!) * 30 + 0.0001))
                    guard cache != nil || fps <= 30.001 || bucket > lastBucket else { return }
                    lastBucket = bucket; lastTick = tick
                    if let matched = matchedTicks[tick], let observations = cache?.observations[matched] {
                        acceptingFrames = review_frame(pipeline, observations)
                        return
                    }
                    currentPixel = pixel
                    defer { currentPixel = nil }
                    let value = api.invokeMethod("frame", withArguments: [Int(bounds.width), Int(bounds.height), tick])
                    if let exception { throw ReviewFailure(exception) }
                    guard let frame = value?.toString() else { throw ReviewFailure("Frame observations") }
                    acceptingFrames = review_frame(pipeline, frame)
                    progress((time - start) / (end - start) * 0.6)
                }
            }
            if let error = reader.error { throw error }
        }
        guard active else { throw CancellationError() }
        guard lastTick >= 0 || !replayTicks.isEmpty else { throw ReviewFailure("Video contains no frames") }
        let detected = ProcessInfo.processInfo.systemUptime
        // A recording can reuse every fitted frame and skip the decoder callbacks.
        progress(0.60)
        discardModels()
        closed = true
        let output: UnsafeMutablePointer<CChar>?
        if let cache {
            #if DEBUG
            print("Native capture review: \(reused)/\(replayTicks.count) recorded fits reused, \(windows.count) repair windows")
            #endif
            output = review_capture_search(pipeline, cache.handle, replayTicks, replayTicks.count, lastTick >= 0, Int32(bounds.width), Int32(bounds.height))
        } else { output = review_finish(pipeline) }
        guard let result = output else { throw ReviewFailure("Pose reconstruction") }
        defer { review_free(result) }
        guard active else { throw CancellationError() }
        let solved = ProcessInfo.processInfo.systemUptime
        progress(0.94)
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
    let ticks: Set<Int>
    let observations: [Int: String]
    let size: CGSize
    let key: String?
    init(_ handle: UnsafeMutableRawPointer, ticks: Set<Int>, observations: [Int: String], size: CGSize, key: String?) {
        self.handle = handle; self.ticks = ticks; self.observations = observations; self.size = size; self.key = key
    }
    deinit { review_capture_free(handle) }
}

private func readMovieTicks(_ asset: AVAsset, _ track: AVAssetTrack, _ start: Double, _ end: Double) throws -> [Int] {
    let reader = try AVAssetReader(asset: asset)
    reader.timeRange = CMTimeRange(start: CMTime(seconds: start, preferredTimescale: 60000),
                                   end: CMTime(seconds: end, preferredTimescale: 60000))
    let out = AVAssetReaderTrackOutput(track: track, outputSettings: nil)
    out.alwaysCopiesSampleData = false
    reader.add(out)
    guard reader.startReading() else { throw reader.error ?? ReviewFailure("Movie timestamps") }
    var ticks = Set<Int>()
    while let sample = out.copyNextSampleBuffer() {
        let time = CMSampleBufferGetPresentationTimeStamp(sample).seconds
        if time >= start - 1e-7 && time < end { ticks.insert(Int((time * 1000).rounded())) }
    }
    if let error = reader.error { throw error }
    return ticks.sorted()
}
