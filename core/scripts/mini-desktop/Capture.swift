import ScreenCaptureKit
import VideoToolbox

final class MiniCapture: NSObject, SCStreamOutput, SCStreamDelegate {
    private let frames = DispatchQueue(label: "me.cuberoot.mini.capture", qos: .userInteractive)
    private let output = DispatchQueue(label: "me.cuberoot.mini.video", qos: .userInteractive)
    private let sound = DispatchQueue(label: "me.cuberoot.mini.sound", qos: .userInteractive)
    private let soundSlots = DispatchSemaphore(value: 5)
    private var configuration: SCStreamConfiguration?
    private var soundRequested = false
    private var updatingSound = false
    private var soundAttached = false
    private let soundLock = NSLock()
    private var sendingSound = false
    private let slots = DispatchSemaphore(value: 2)
    private var session: VTCompressionSession?
    private var stream: SCStream?
    let socket: FileHandle
    let failed: () -> Void
    init(_ socket: FileHandle, failed: @escaping () -> Void) {
        self.socket = socket
        self.failed = failed
    }

    static func displayFilter(_ display: SCDisplay, apps: [SCRunningApplication]) -> SCContentFilter {
        let viewers = apps.filter { ["com.apple.ScreenSharing","com.netease.uuremote","com.apple.RemoteDesktop"].contains($0.bundleIdentifier) }
        return SCContentFilter(display: display, excludingApplications: viewers, exceptingWindows: [])
    }

    @MainActor func start(_ display: SCDisplay, width: Int, height: Int, fps: Int, apps: [SCRunningApplication]) async throws {
        var encoder: VTCompressionSession?
        let spec = [kVTVideoEncoderSpecification_RequireHardwareAcceleratedVideoEncoder: true] as CFDictionary
        guard VTCompressionSessionCreate(allocator: nil, width: Int32(width), height: Int32(height),
                codecType: kCMVideoCodecType_HEVC, encoderSpecification: spec, imageBufferAttributes: nil,
                compressedDataAllocator: nil, outputCallback: nil, refcon: nil, compressionSessionOut: &encoder) == noErr,
              let encoder else { throw CocoaError(.featureUnsupported) }
        let props: [CFString:Any] = [
            kVTCompressionPropertyKey_RealTime: true,
            kVTCompressionPropertyKey_AllowFrameReordering: false,
            kVTCompressionPropertyKey_MaxKeyFrameInterval: 120,
            kVTCompressionPropertyKey_ProfileLevel: kVTProfileLevel_HEVC_Main_AutoLevel,
            kVTCompressionPropertyKey_AverageBitRate: min(150_000_000,width*height*12),
            kVTCompressionPropertyKey_ExpectedFrameRate: fps
        ]
        VTSessionSetProperty(encoder, key: kVTCompressionPropertyKey_PrioritizeEncodingSpeedOverQuality, value: kCFBooleanTrue)
        guard VTSessionSetProperties(encoder, propertyDictionary: props as CFDictionary) == noErr,
              VTCompressionSessionPrepareToEncodeFrames(encoder) == noErr else { throw CocoaError(.featureUnsupported) }
        session = encoder
        let config = SCStreamConfiguration()
        config.width = width
        config.height = height
        // Keep the same encoder surface when the virtual desktop changes scale.
        config.scalesToFit = true
        config.preservesAspectRatio = true
        config.minimumFrameInterval = .zero
        config.queueDepth = 3
        config.pixelFormat = kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange
        config.showsCursor = false
        // Video starts independently. An old or muted viewer never opts in.
        config.capturesAudio = false
        config.sampleRate = MiniAudioWire.rate
        config.channelCount = 2
        config.excludesCurrentProcessAudio = true
        // Filter known reverse viewers from capture, including newly opened windows
        // of existing processes. The MacBook always draws its own local cursor.
        let filter = Self.displayFilter(display, apps: apps)
        let capture = SCStream(filter: filter, configuration: config, delegate: self)
        stream = capture
        try capture.addStreamOutput(self, type: .screen, sampleHandlerQueue: frames)
        try await capture.startCapture()
        configuration = config
        reconcileSound()
    }
    func stream(_ stream: SCStream, didStopWithError error: Error) { failed() }

    func stream(_ stream: SCStream, didOutputSampleBuffer sample: CMSampleBuffer, of type: SCStreamOutputType) {
        if type == .audio {
            sendSound(sample)
            return
        }
        guard type == .screen, let image = sample.imageBuffer, let session,
              let info = (CMSampleBufferGetSampleAttachmentsArray(sample, createIfNecessary: false) as? [[SCStreamFrameInfo: Any]])?.first,
              (info[.status] as? Int) == SCFrameStatus.complete.rawValue,
              slots.wait(timeout: .now()) == .success else { return }
        // Drop raw frames rather than breaking the compressed reference chain.
        let status = VTCompressionSessionEncodeFrame(session, imageBuffer: image, presentationTimeStamp: sample.presentationTimeStamp,
                duration: .invalid, frameProperties: nil, infoFlagsOut: nil) { [self] status, _, encoded in
            output.async { [self] in
                defer { slots.signal() }
                guard status == noErr else { failed(); return }
                guard let encoded else { return }
                do { try write(encoded) } catch { failed() }
            }
        }
        if status != noErr { slots.signal(); failed() }
    }

    @MainActor func setSound(_ enabled: Bool) {
        soundRequested = enabled
        if !enabled { soundLock.withLock { sendingSound = false } }
        reconcileSound()
    }

    // Requests can race startup or arrive while the previous update is in
    // flight. Only the latest request may start forwarding audio.
    @MainActor private func reconcileSound() {
        guard let stream, let config = configuration, !updatingSound else { return }
        let enable = soundRequested
        if config.capturesAudio == enable {
            soundLock.withLock { sendingSound = enable }
            return
        }
        updatingSound = true
        Task { @MainActor [self] in
            do {
                if enable && !soundAttached {
                    try stream.addStreamOutput(self, type: .audio, sampleHandlerQueue: sound)
                    soundAttached = true
                }
                config.capturesAudio = enable
                try await stream.updateConfiguration(config)
                soundLock.withLock { sendingSound = enable && soundRequested }
            } catch {
                config.capturesAudio = !enable
                soundLock.withLock { sendingSound = false }
                if enable && soundRequested { reportAudioError() }
                // Do not retry a failed update in a loop. A fresh toggle retries.
            }
            updatingSound = false
            if soundRequested != enable { reconcileSound() }
        }
    }

    private func reportAudioError() {
        output.async { [self] in
            do { try socket.write(contentsOf: MiniWire.field(MiniAudioWire.unavailable)) }
            catch { failed() }
        }
    }

    private func sendSound(_ sample: CMSampleBuffer) {
        guard soundLock.withLock({ sendingSound }), sample.isValid, sample.dataReadiness == .ready,
              sample.numSamples > 0, soundSlots.wait(timeout: .now()) == .success else { return }
        guard let packet = Self.soundPacket(sample) else {
            soundSlots.signal()
            soundLock.withLock { sendingSound = false }
            reportAudioError()
            return
        }
        // Use the same writer as HEVC so packet headers can never interleave.
        output.async { [self] in
            defer { soundSlots.signal() }
            guard soundLock.withLock({ sendingSound }) else { return }
            do { try socket.write(contentsOf: packet) } catch { failed() }
        }
    }

    static func soundPacket(_ sample: CMSampleBuffer) -> Data? {
        let count = sample.numSamples
        guard (1...MiniAudioWire.maxFrames).contains(count), let format = sample.formatDescription,
              let asbd = CMAudioFormatDescriptionGetStreamBasicDescription(format)?.pointee,
              asbd.mFormatID == kAudioFormatLinearPCM, asbd.mSampleRate == Double(MiniAudioWire.rate),
              asbd.mChannelsPerFrame == 2, asbd.mBitsPerChannel == 32,
              asbd.mFormatFlags & kAudioFormatFlagIsFloat != 0,
              asbd.mFormatFlags & kAudioFormatFlagIsBigEndian == 0 else { return nil }
        let plane = count * MemoryLayout<Float>.size
        return try? sample.withAudioBufferList { buffers, _ -> Data? in
            var payload = MiniAudioWire.tag
            if buffers.count == 2 && asbd.mBytesPerFrame == 4 {
                for buffer in buffers {
                    guard buffer.mNumberChannels == 1, buffer.mDataByteSize >= plane,
                          let data = buffer.mData else { return nil }
                    payload.append(data.assumingMemoryBound(to: UInt8.self), count: plane)
                }
            } else if buffers.count == 1, asbd.mBytesPerFrame == 8, buffers[0].mNumberChannels == 2,
                      buffers[0].mDataByteSize >= 2 * plane, let data = buffers[0].mData {
                let bytes = UnsafeRawBufferPointer(start: data, count: 2 * plane)
                for channel in 0..<2 {
                    for i in 0..<count {
                        var word = bytes.loadUnaligned(fromByteOffset: (2*i + channel)*4, as: UInt32.self)
                        withUnsafeBytes(of: &word) { payload.append(contentsOf: $0) }
                    }
                }
            } else { return nil }
            return MiniWire.field(payload)
        }
    }

    func writeCursor(_ cursor: MiniCursor) {
        output.async { [self] in
            guard let bytes = try? JSONEncoder().encode(cursor), bytes.count < MiniCursor.limit else { return }
            do { try socket.write(contentsOf: MiniWire.field(MiniCursor.tag + bytes)) }
            catch { failed() }
        }
    }

    private func write(_ sample: CMSampleBuffer) throws {
        guard let desc = sample.formatDescription, let block = sample.dataBuffer else { throw CocoaError(.fileWriteUnknown) }
        var payload = Data()
        for i in 0..<3 {
            var ptr: UnsafePointer<UInt8>?, length = 0, header: Int32 = 0
            guard CMVideoFormatDescriptionGetHEVCParameterSetAtIndex(desc, parameterSetIndex: i,
                parameterSetPointerOut: &ptr, parameterSetSizeOut: &length, parameterSetCountOut: nil,
                nalUnitHeaderLengthOut: &header) == noErr, header == 4, let ptr else { throw CocoaError(.fileWriteUnknown) }
            payload.append(MiniWire.field(Data(bytes: ptr, count: length)))
        }
        let offset = payload.count
        let size = CMBlockBufferGetDataLength(block)
        guard size > 0 && size + offset <= MiniWire.maxFrame else { throw CocoaError(.fileWriteUnknown) }
        payload.count += size
        guard payload.withUnsafeMutableBytes({ raw in
            CMBlockBufferCopyDataBytes(block, atOffset: 0, dataLength: size, destination: raw.baseAddress!.advanced(by: offset))
        }) == noErr else { throw CocoaError(.fileWriteUnknown) }
        try socket.write(contentsOf: MiniWire.field(payload))
    }
}
