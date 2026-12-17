import AVFoundation
import Foundation

// A single connection owns its playback graph. The mixer follows the Mac's
// default output unless the user chose a specific speaker. No input node or tap.
final class MiniSoundPlayer {
    private let queue = DispatchQueue(label: "me.cuberoot.dev.mini-playback", qos: .userInteractive)
    private let format = AVAudioFormat(standardFormatWithSampleRate: Double(MiniAudioWire.rate), channels: 2)
    private var engine: AVAudioEngine?
    private var player: AVAudioPlayerNode?
    private var routeObserver: NSObjectProtocol?
    private var enabled = false
    private var queuedFrames = 0
    private var retryAfter = 0.0
    private var failed = false
    private let status: (Bool) -> Void

    private let device: AudioDeviceID?
    init(device: AudioDeviceID? = nil, status: @escaping (Bool) -> Void) {
        self.device = device
        self.status = status
    }

    func prepare() {
        queue.async { [self] in
            guard let format else { status(false); return }
            enabled = true
            do { try start(format); status(true) } catch { status(false) }
        }
    }

    func setEnabled(_ value: Bool) {
        queue.async { [self] in
            enabled = value
            retryAfter = 0
            failed = false
            if !enabled { tearDown() }
        }
    }

    private func tearDown() {
        if let routeObserver { NotificationCenter.default.removeObserver(routeObserver) }
        routeObserver = nil
        player?.stop()
        engine?.stop()
        player = nil
        engine = nil
        queuedFrames = 0
    }

    private func start(_ format: AVAudioFormat) throws {
        tearDown()
        let graph = AVAudioEngine()
        let node = AVAudioPlayerNode()
        if var device {
            guard let unit = graph.outputNode.audioUnit,
                  AudioUnitSetProperty(unit, kAudioOutputUnitProperty_CurrentDevice, kAudioUnitScope_Global,
                                       0, &device, UInt32(MemoryLayout<AudioDeviceID>.size)) == noErr
            else { throw CocoaError(.featureUnsupported) }
        }
        let output = graph.outputNode.outputFormat(forBus: 0)
        guard output.channelCount > 0, output.sampleRate > 0 else { throw CocoaError(.featureUnsupported) }
        graph.attach(node)
        graph.connect(node, to: graph.mainMixerNode, format: format)
        graph.prepare()
        try graph.start()
        engine = graph
        player = node
        routeObserver = NotificationCenter.default.addObserver(forName: .AVAudioEngineConfigurationChange,
            object: graph, queue: nil) { [weak self, weak graph] _ in
                self?.queue.async { [weak self, weak graph] in
                    guard let self, let graph, self.engine === graph else { return }
                    self.tearDown()
                }
            }
    }

    // The video reader never waits for Core Audio. Bound both the time in
    // this queue and the number of scheduled samples to avoid delayed echoes.
    func receive(_ packet: Data) {
        let size = packet.count - MiniAudioWire.tag.count
        let count = size / MiniAudioWire.bytesPerFrame
        guard size % MiniAudioWire.bytesPerFrame == 0, (1...MiniAudioWire.maxFrames).contains(count) else { return }
        let arrival = ProcessInfo.processInfo.systemUptime
        queue.async { [self] in
            let now = ProcessInfo.processInfo.systemUptime
            guard enabled, let format, now >= retryAfter, now - arrival < 0.10 else { return }
            if engine?.isRunning != true {
                do { try start(format) }
                catch {
                    retryAfter = now + 1
                    if !failed { failed = true; status(false) }
                    return
                }
            }
            guard let player, engine?.isRunning == true, queuedFrames + count <= MiniAudioWire.rate / 8,
                  let pcm = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(count)),
                  let channels = pcm.floatChannelData else { return }
            pcm.frameLength = AVAudioFrameCount(count)
            packet.withUnsafeBytes { raw in
                guard let data = raw.baseAddress?.advanced(by: MiniAudioWire.tag.count) else { return }
                memcpy(channels[0], data, size / 2)
                memcpy(channels[1], data.advanced(by: size / 2), size / 2)
            }
            // Keep a short cushion against packet jitter, including after silence.
            if queuedFrames == 0 && player.isPlaying { player.stop() }
            queuedFrames += count
            player.scheduleBuffer(pcm, completionCallbackType: .dataRendered) { [weak self, weak player] _ in
                self?.queue.async { [weak self, weak player] in
                    guard let self, let player, self.player === player else { return }
                    self.queuedFrames -= count
                }
            }
            if !player.isPlaying && engine?.isRunning == true {
                let when = mach_absolute_time() + AVAudioTime.hostTime(forSeconds: 0.025)
                player.play(at: AVAudioTime(hostTime: when))
            }
            if failed { failed = false; status(true) }
        }
    }
}
