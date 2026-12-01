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

    func run(url: URL, start: Double, end: Double, scramble: String, language: String,
             region: CGRect? = nil, presentation: (([String: Any]) -> Void)? = nil,
             progress: @escaping (Double) -> Void) throws -> String {
        let began = ProcessInfo.processInfo.systemUptime
        let asset = AVURLAsset(url: url)
        guard let track = asset.tracks(withMediaType: .video).first,
              let script = Bundle.main.url(forResource: "Review", withExtension: "js"),
              let js = JSContext() else { throw ReviewFailure("Video runtime") }
        let fps = Double(track.nominalFrameRate)
        let reader = try AVAssetReader(asset: asset)
        reader.timeRange = CMTimeRange(start: CMTime(seconds: start, preferredTimescale: 60000),
                                        end: CMTime(seconds: end, preferredTimescale: 60000))
        let out = AVAssetReaderTrackOutput(track: track, outputSettings: [
            kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
        out.alwaysCopiesSampleData = false
        reader.add(out)
        defer { reader.cancelReading() }
        defer { discardModels() }
        try prepareModels()
        var cropOrigin = CGPoint.zero
        var current: CVPixelBuffer?
        let transform = track.preferredTransform
        var exception: String?
        js.exceptionHandler = { _, value in exception = value?.toString() }
        let predict: @convention(block) (Bool, JSValue) -> JSValue? = { [weak self, weak js] isPose, crop in
            guard let current, let js, let detector = isPose ? self?.poseModel : self?.acquisitionModel else { return nil }
            do { return try detector.predict(current, transform, crop, origin: cropOrigin, in: js) }
            catch { js.exception = JSValue(newErrorFromMessage: error.localizedDescription, in: js); return nil }
        }
        js.setObject(predict, forKeyedSubscript: "reviewPredict" as NSString)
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
        let decode64: @convention(block) (String) -> String? = { value in
            Data(base64Encoded: value).map { String(decoding: $0.map(UInt16.init), as: UTF16.self) }
        }
        js.setObject(decode64, forKeyedSubscript: "atob" as NSString)
        js.evaluateScript("globalThis.performance={now:Date.now};globalThis.console={log(){},warn(){},error(){},debug(){},info(){}};globalThis.setTimeout=(f)=>{Promise.resolve().then(f);return 0};globalThis.clearTimeout=()=>{}")
        js.evaluateScript(try String(contentsOf: script, encoding: .utf8))
        if let exception { throw ReviewFailure(exception) }
        let api = js.objectForKeyedSubscript("Review")!
        guard reader.startReading() else { throw reader.error ?? ReviewFailure("Video decoder") }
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
        var origin: Double?, lastBucket = -1, lastTick = -1
        var acceptingFrames = true
        while active, acceptingFrames, let sample = out.copyNextSampleBuffer() {
            try autoreleasepool {
                let time = CMSampleBufferGetPresentationTimeStamp(sample).seconds
                let tick = Int((time * 1000).rounded())
                guard time >= start - 1e-7, time < end, tick > lastTick, let pixel = CMSampleBufferGetImageBuffer(sample) else { return }
                if origin == nil { origin = time }
                let bucket = Int(floor((time - origin!) * 30 + 0.0001))
                guard (fps > 0 && fps <= 30.001) || bucket > lastBucket else { return }
                lastBucket = bucket; lastTick = tick; current = pixel
                defer { current = nil }
                let w = CVPixelBufferGetWidth(pixel), h = CVPixelBufferGetHeight(pixel), swap = abs(transform.b) > 0.5
                let full = CGRect(x: 0, y: 0, width: swap ? h : w, height: swap ? w : h)
                let sourceBounds = region.map {
                    CGRect(x: $0.minX * full.width, y: $0.minY * full.height,
                           width: $0.width * full.width, height: $0.height * full.height).integral.intersection(full)
                } ?? full
                cropOrigin = sourceBounds.origin
                let value = api.invokeMethod("frame", withArguments: [Int(sourceBounds.width), Int(sourceBounds.height), tick])
                if let exception { throw ReviewFailure(exception) }
                guard let frame = value?.toString() else { throw ReviewFailure("Frame observations") }
                // A stopped worker keeps its specific failure for review_finish.
                acceptingFrames = review_frame(pipeline, frame)
                progress((time - start) / (end - start) * 0.6)
            }
        }
        guard active else { throw CancellationError() }
        if let error = reader.error { throw error }
        guard lastTick >= 0 else { throw ReviewFailure("Video contains no frames") }
        let detected = ProcessInfo.processInfo.systemUptime
        discardModels()
        closed = true
        guard let result = review_finish(pipeline) else { throw ReviewFailure("Pose reconstruction") }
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
