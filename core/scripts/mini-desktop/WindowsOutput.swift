import ScreenCaptureKit
import CoreImage
import ImageIO

// A second, wired destination for the Mini's real display. Only the
// authenticated control session talks to the Pro. Pixels go straight to the
// existing CubeRootCross named pipe over the Mini's wired SSH connection.
final class MiniWindowsOutput: NSObject, SCStreamDelegate, SCStreamOutput {
    private var media: FileHandle?
    private let captureQueue = DispatchQueue(label: "me.cuberoot.mini.windows.frames", qos: .userInteractive)
    private let encoder = DispatchQueue(label: "me.cuberoot.mini.windows.encode", qos: .userInitiated)
    private let wire = DispatchQueue(label: "me.cuberoot.mini.windows.wire", qos: .userInitiated)
    private let context = CIContext(options: [.cacheIntermediates: false])
    private let letterboxColor = CGColor(gray: 0, alpha: 1)
    private let display: SCDisplay
    private let apps: [SCRunningApplication]
    private var stream: SCStream?
    private let report: (String) -> Void
    private let finish: (String) -> Void
    private var timer: Timer?
    private var closed = false
    private var connected = false
    private var live = false
    private var supportsInput = false
    private var granted = false
    var receiverEvent: ((String) -> Void)?
    func grantInput(_ enabled: Bool) {
        guard granted != enabled else { return }
        granted = enabled
        if connected && !closed { sendMode() }
    }
    private func sendMode() {
        // Legacy receivers understand only the original view-only heartbeat.
        let mode: UInt8 = supportsInput ? (granted && pointerReady ? 11 : 10) : 2
        wire.async { [weak self] in self?.write(Data([0, 0, 0, mode])) }
    }
    private let warm: Bool
    // Capture queue only. A hidden Mini retains one current sample locally.
    private var paused = true
    private var announced = false
    private var firstAfterResume = false
    private var received = 0
    private var lastReply = ProcessInfo.processInfo.systemUptime
    // Read on the main queue. A receiver heartbeat alone is insufficient
    // when an outstanding frame has stopped being displayed.
    private var viewport = CGRect.zero
    // The helper reports positions on the 1080p panel, including any bars.
    // Reject clicks outside the image, but always finish a drag at the edge.
    func mappedMouse(_ input: MiniInput) -> MiniInput? {
        guard viewport.width > 1, viewport.height > 1 else { return nil }
        let x = input.x * 1919 - viewport.minX, y = input.y * 1079 - viewport.minY
        if input.action == .down || input.action == .scroll {
            guard x >= 0, y >= 0, x < viewport.width, y < viewport.height else { return nil }
        }
        var result = input
        result.x = min(1, max(0, x / (viewport.width-1)))
        result.y = min(1, max(0, y / (viewport.height-1)))
        return result
    }
    private var stalled = false
    var pointerReady: Bool {
        live && !closed && !stalled && ProcessInfo.processInfo.systemUptime - lastReply < 1.35
    }
    private var lastStatus = ProcessInfo.processInfo.systemUptime
    // Confined to captureQueue. Never buffer a train of old images, but keep
    // the final update if the desktop stops changing during back pressure.
    private var pending: CVPixelBuffer?
    // Compare with the last submitted frame, never a capture discarded by
    // back pressure. A retained buffer also supplies the idle lossless redraw.
    private var previous: CVPixelBuffer?
    private static let lanes = (0..<4).map { CGRect(x: 0, y: $0 * 270, width: 1920, height: 270) }
    private var refinement = Array(repeating: CGRect.null, count: lanes.count)
    private var lastLossy: TimeInterval = 0
    private var outstanding = 0
    private var awaitingAckSince: TimeInterval = 0

    init(_ display: SCDisplay, apps: [SCRunningApplication], warm: Bool = false,
         report: @escaping (String) -> Void, finish: @escaping (String) -> Void) {
        self.display = display
        self.apps = apps
        self.warm = warm
        self.report = report
        self.finish = finish
    }

    func start(_ socket: FileHandle) {
        media = socket
        // Prepare the surface while the wired SSH transport starts.
        Task { @MainActor in
            do { try await self.beginCapture() } catch { self.fail("capture") }
        }
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            var data = Data()
            do {
                while let bytes = try MiniWire.readChunk(socket, size: 512) {
                    data.append(bytes)
                    while let newline = data.firstIndex(of: 10) {
                        let line = String(decoding: data[..<newline], as: UTF8.self)
                        data.removeSubrange(...newline)
                        DispatchQueue.main.async { [weak self] in self?.receive(line) }
                    }
                    if data.count > 128 { break }
                }
            } catch {}
            DispatchQueue.main.async { [weak self] in self?.fail("receiver") }
        }
        let beat = Timer(timeInterval: 0.5, repeats: true) { [weak self] _ in self?.pulse() }
        timer = beat
        RunLoop.main.add(beat, forMode: .common)
    }

    private func receive(_ line: String) {
        guard !closed else { return }
        lastReply = ProcessInfo.processInfo.systemUptime
        if !connected {
            guard line == "hello" else { fail("handshake"); return }
            connected = true
            pulse()
            captureQueue.async { [self] in
                paused = warm
                announced = true
                if warm { DispatchQueue.main.async { self.report("standby") } }
                pump()
            }
        } else if line == "mini-input" && !supportsInput {
            supportsInput = true
            sendMode()
        } else if warm && (line == "go" || line == "pause") {
            live = false
            grantInput(false)
            let resume = line == "go"
            captureQueue.async { [self] in
                guard announced, paused == resume else { return }
                paused = !resume
                pending = pending ?? previous
                previous = nil
                refinement = Array(repeating: .null, count: Self.lanes.count)
                firstAfterResume = resume
                if !resume { DispatchQueue.main.async { self.report("standby") } }
                pump()
            }
        } else if line == "a" || (warm && line == "painted") {
            captureQueue.async { [self] in
                guard outstanding > 0 else { return }
                outstanding -= 1
                awaitingAckSince = ProcessInfo.processInfo.systemUptime
                pump()
            }
            received += 1
            if !live && (!warm || line == "painted") {
                live = true
                lastStatus = lastReply
                received = 0
                report("live")
            }
        } else if ["off", "auto", "on"].contains(line) {
            finish("mode " + line)
        } else if supportsInput && granted && pointerReady && line.count <= 64 &&
                  (line == "r" || line.hasPrefix("k ") || line.hasPrefix("m ") || line.hasPrefix("w ")) {
            receiverEvent?(line)
        }
    }

    private func pulse() {
        guard !closed else { return }
        let now = ProcessInfo.processInfo.systemUptime
        guard now - lastReply < (connected ? 3 : 9) else { fail("heartbeat"); return }
        guard connected else { return }
        captureQueue.async { [weak self] in
            guard let self else { return }
            let delayed = self.outstanding > 0 && now - self.awaitingAckSince > 1
            DispatchQueue.main.async { self.stalled = delayed }
            if self.outstanding > 0 {
                if now - self.awaitingAckSince > 3 { DispatchQueue.main.async { self.fail("ack") } }
            } else if !self.paused && now - self.lastLossy >= 0.35, let pixels = self.previous {
                let patches = self.refinement.filter { !$0.isNull }
                guard !patches.isEmpty else { return }
                self.submit(pixels, regions: patches, lossless: true)
                self.refinement = Array(repeating: .null, count: Self.lanes.count)
            }
        }
        sendMode()
        if warm && connected && !live && now - lastStatus >= 1 {
            report("keepalive")
            lastStatus = now
        }
        if live && now - lastStatus >= 1 {
            report("fps " + String(Int((Double(received) / (now - lastStatus)).rounded())))
            received = 0
            lastStatus = now
        }
    }

    @MainActor private func beginCapture() async throws {
        guard !closed else { return }
        let config = SCStreamConfiguration()
        config.width = 1920
        config.height = 1080
        // Don't impose a second clock on a 60 Hz display. A frame arriving
        // just under 1/60 s after the previous one is still a real refresh.
        let hz = CGDisplayCopyDisplayMode(display.displayID)?.refreshRate ?? 0
        config.minimumFrameInterval = hz > 0 && hz <= 60.01 ? .zero : CMTime(value: 1, timescale: 60)
        // Leave sourceRect unset to capture the entire display in points.
        // Only the output surface and destinationRect are in physical pixels.
        let source = display.frame.size
        guard source.width > 0, source.height > 0 else { throw CocoaError(.featureUnsupported) }
        let scale = min(1920 / source.width, 1080 / source.height)
        let w = (source.width * scale).rounded(), h = (source.height * scale).rounded()
        viewport = CGRect(x: floor((1920-w)/2), y: floor((1080-h)/2), width: w, height: h)
        config.destinationRect = viewport
        config.backgroundColor = letterboxColor
        config.queueDepth = 5
        config.scalesToFit = true
        config.preservesAspectRatio = true
        config.pixelFormat = kCVPixelFormatType_32BGRA
        config.showsCursor = true
        config.capturesAudio = false
        let video = SCStream(filter: MiniCapture.displayFilter(display, apps: apps), configuration: config, delegate: self)
        stream = video
        try video.addStreamOutput(self, type: .screen, sampleHandlerQueue: captureQueue)
        try await video.startCapture()
    }

    func stream(_ stream: SCStream, didStopWithError error: Error) {
        DispatchQueue.main.async { [weak self] in self?.fail("stream") }
    }
    func stream(_ stream: SCStream, didOutputSampleBuffer sample: CMSampleBuffer, of type: SCStreamOutputType) {
        guard type == .screen, sample.isValid,
              let attributes = (CMSampleBufferGetSampleAttachmentsArray(sample, createIfNecessary: false)
                    as? [[SCStreamFrameInfo: Any]])?.first,
              attributes[.status] as? Int == SCFrameStatus.complete.rawValue,
              let pixels = sample.imageBuffer else { return }
        pending = pixels
        pump()
    }
    private func pump() {
        guard !paused, outstanding < 2, let pixels = pending else { return }
        pending = nil
        guard CVPixelBufferGetWidth(pixels) == 1920, CVPixelBufferGetHeight(pixels) == 1080,
              CVPixelBufferGetPixelFormatType(pixels) == kCVPixelFormatType_32BGRA else {
            DispatchQueue.main.async { self.fail("format") }
            return
        }
        let changes = changedBounds(pixels)
        let patches = changes.filter { !$0.isNull }
        guard !patches.isEmpty else { return }
        previous = pixels
        let lossless = patches.reduce(0) { $0 + $1.width * $1.height } <= 145_000
        if !lossless {
            for i in changes.indices where !changes[i].isNull {
                refinement[i] = refinement[i].union(changes[i])
            }
            lastLossy = ProcessInfo.processInfo.systemUptime
        }
        submit(pixels, regions: patches, lossless: lossless)
    }

    // Keep the menu bar and distant animations separate. Scan each of the
    // original four strips in 32-pixel blocks, respecting each buffer's stride.
    private func changedBounds(_ pixels: CVPixelBuffer) -> [CGRect] {
        let full = Self.lanes
        guard let previous, CVPixelBufferLockBaseAddress(previous, .readOnly) == kCVReturnSuccess else { return full }
        defer { CVPixelBufferUnlockBaseAddress(previous, .readOnly) }
        guard CVPixelBufferLockBaseAddress(pixels, .readOnly) == kCVReturnSuccess else { return full }
        defer { CVPixelBufferUnlockBaseAddress(pixels, .readOnly) }
        guard let a = CVPixelBufferGetBaseAddress(previous), let b = CVPixelBufferGetBaseAddress(pixels) else { return full }
        let pitchA = CVPixelBufferGetBytesPerRow(previous), pitchB = CVPixelBufferGetBytesPerRow(pixels)
        return full.map { lane in
            var x0 = 1920, x1 = 0, y0 = 1080, y1 = 0
            for y in Int(lane.minY)..<Int(lane.maxY) {
                let old = a.advanced(by: pitchA*y), new = b.advanced(by: pitchB*y)
                if memcmp(old, new, 1920*4) == 0 { continue }
                var l = 0, r = 1920
                while l < x0 && memcmp(old.advanced(by: l*4), new.advanced(by: l*4), 128) == 0 { l += 32 }
                while r > x1 && memcmp(old.advanced(by: r*4-128), new.advanced(by: r*4-128), 128) == 0 { r -= 32 }
                x0 = min(x0, l)
                x1 = max(x1, r)
                y0 = min(y0, y)
                y1 = y+1
            }
            guard y1 > y0 else { return .null }
            return CGRect(x: x0, y: y0, width: x1-x0, height: y1-y0)
        }
    }

    private func submit(_ pixels: CVPixelBuffer, regions: [CGRect], lossless: Bool) {
        if outstanding == 0 { awaitingAckSince = ProcessInfo.processInfo.systemUptime }
        outstanding += 1
        let full = firstAfterResume
        firstAfterResume = false
        // Encode the next update while SSH sends this one. Both queues are
        // serial so dependent patches always reach the receiver in order.
        encoder.async { [weak self] in
            guard let self else { return }
            autoreleasepool {
                guard let packet = self.encode(pixels, regions: regions, lossless: lossless) else {
                    DispatchQueue.main.async { self.fail("encode") }
                    return
                }
                self.wire.async { [weak self] in self?.write(full ? Data([0,0,0,9]) + packet : packet) }
            }
        }
    }

    // Strips are independent. The wire uses top-left coordinates, whereas
    // Core Image crops from the lower left. All sections share the same edges.
    private func encode(_ pixels: CVPixelBuffer, regions: [CGRect], lossless: Bool) -> Data? {
        let image = CIImage(cvPixelBuffer: pixels)
        guard let color = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        let lock = NSLock()
        var frame = Data()
        var count = 0
        DispatchQueue.concurrentPerform(iterations: regions.count) { index in
            let r = regions[index]
            let crop = image.cropped(to: CGRect(x: r.minX, y: 1080-r.maxY, width: r.width, height: r.height))
            let part: Data?
            if lossless {
                part = context.pngRepresentation(of: crop, format: .RGBA8, colorSpace: color)
            } else {
                let quality = CIImageRepresentationOption(rawValue: kCGImageDestinationLossyCompressionQuality as String)
                part = context.jpegRepresentation(of: crop, colorSpace: color, options: [quality: 0.94])
            }
            guard let part, !part.isEmpty else { return }
            var offset = UInt32((Int(r.minX) << 16) | Int(r.minY)).bigEndian
            lock.withLock {
                withUnsafeBytes(of: &offset) { frame.append(contentsOf: $0) }
                frame.append(MiniWire.field(part))
                count += 1
            }
        }
        guard count == regions.count, frame.count <= 12_000_000 else { return nil }
        return MiniWire.field(frame)
    }
    private func write(_ data: Data) {
        do { try media?.write(contentsOf: data) }
        catch { DispatchQueue.main.async { [weak self] in self?.fail("write") } }
    }
    private func fail(_ reason: String) {
        if !closed { finish("windows-error " + reason) }
    }
    func stop() {
        guard !closed else { return }
        closed = true
        timer?.invalidate()
        stream?.stopCapture { _ in }
        if let media { shutdown(media.fileDescriptor, SHUT_RDWR) }
    }
}
