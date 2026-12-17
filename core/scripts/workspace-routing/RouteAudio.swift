import AVFoundation
import CoreAudio

enum RouteAudio {
    private static let system = AudioObjectID(kAudioObjectSystemObject)
    private static func outputAddress() -> AudioObjectPropertyAddress {
        AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyDefaultOutputDevice, mScope: kAudioObjectPropertyScopeGlobal, mElement: 0)
    }
    private static func defaultDevice() -> AudioDeviceID {
        var id: AudioDeviceID = 0, size: UInt32 = 4, address = outputAddress()
        AudioObjectGetPropertyData(system, &address, 0, nil, &size, &id)
        return id
    }
    private static func string(_ device: AudioDeviceID, _ key: AudioObjectPropertySelector) -> String? {
        var address = AudioObjectPropertyAddress(mSelector: key, mScope: kAudioObjectPropertyScopeGlobal, mElement: 0)
        var value: Unmanaged<CFString>?, size = UInt32(MemoryLayout<Unmanaged<CFString>?>.size)
        guard AudioObjectGetPropertyData(device, &address, 0, nil, &size, &value) == noErr,
              let value else { return nil }
        return value.takeRetainedValue() as String
    }
    static func outputs() -> [(AudioDeviceID, RouteSpeaker)] {
        var address = AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyDevices, mScope: kAudioObjectPropertyScopeGlobal, mElement: 0)
        var size: UInt32 = 0
        guard AudioObjectGetPropertyDataSize(system,&address,0,nil,&size) == noErr, size > 0 else { return [] }
        var ids = [AudioDeviceID](repeating: 0, count: Int(size)/4)
        guard AudioObjectGetPropertyData(system,&address,0,nil,&size,&ids) == noErr else { return [] }
        return ids.compactMap { id in
            var streams = AudioObjectPropertyAddress(mSelector: kAudioDevicePropertyStreams, mScope: kAudioDevicePropertyScopeOutput, mElement: 0)
            var count: UInt32 = 0
            guard AudioObjectGetPropertyDataSize(id,&streams,0,nil,&count) == noErr, count > 0,
                let uid = string(id,kAudioDevicePropertyDeviceUID), let name = string(id,kAudioObjectPropertyName) else { return nil }
            return (id, RouteSpeaker(id: Data(uid.utf8).base64EncodedString(), name: name))
        }
    }
    static func choices() -> ([RouteSpeaker], String) {
        let devices = outputs(), id = defaultDevice()
        return (devices.map(\.1),devices.first(where: { $0.0 == id })?.1.id ?? "-")
    }
    static func select(_ uid: String) -> Bool {
        if uid == "-" { return true }
        guard var id = outputs().first(where: { $0.1.id == uid })?.0 else { return false }
        var address = outputAddress()
        return id == defaultDevice() || AudioObjectSetPropertyData(system,&address,0,nil,4,&id) == noErr
    }
}

// Private output-only mix. No microphone or video stream. Stop the tap before
// closing the link so the system immediately restores local playback.
@available(macOS 14.2, *)
final class RoutedSoundSource {
    private var tap: AudioObjectID = 0
    private var device: AudioObjectID = 0
    private var proc: AudioDeviceIOProcID?
    private let audio = DispatchQueue(label: "me.cuberoot.routing.mix", qos: .userInteractive)
    private let work = DispatchQueue(label: "me.cuberoot.routing.pcm", qos: .userInteractive)
    private let space = DispatchSemaphore(value: 8)
    private var converter: AVAudioConverter?
    private var started = false
    private var lastPacket = Date()
    var send: ((String) -> Void)?
    var failure: (() -> Void)?

    func start() -> Bool {
        var address = AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyTranslatePIDToProcessObject, mScope: kAudioObjectPropertyScopeGlobal, mElement: 0)
        var pid = getpid(), process: AudioObjectID = 0, size: UInt32 = 4
        _ = AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &address, 4, &pid, &size, &process)
        let settings = CATapDescription(stereoGlobalTapButExcludeProcesses: process == 0 ? [] : [process])
        settings.name = "CubeRoot Dev"
        settings.isPrivate = true
        settings.muteBehavior = .mutedWhenTapped
        guard AudioHardwareCreateProcessTap(settings,&tap) == noErr else { return false }
        var format = AudioStreamBasicDescription()
        address.mSelector = kAudioTapPropertyFormat
        size = UInt32(MemoryLayout.size(ofValue: format))
        guard AudioObjectGetPropertyData(tap,&address,0,nil,&size,&format) == noErr,
              let source = AVAudioFormat(streamDescription:&format), source.channelCount == 2,
              let target = AVAudioFormat(standardFormatWithSampleRate: Double(MiniAudioWire.rate), channels: 2),
              let converter = AVAudioConverter(from:source,to:target) else { return false }
        self.converter = converter
        let configuration: [String:Any] = [
            kAudioAggregateDeviceNameKey:"CubeRoot Dev",
            kAudioAggregateDeviceUIDKey:UUID().uuidString,
            kAudioAggregateDeviceIsPrivateKey:true,
            kAudioAggregateDeviceTapAutoStartKey:true,
            kAudioAggregateDeviceTapListKey:[[kAudioSubTapUIDKey:settings.uuid.uuidString,
                                              kAudioSubTapDriftCompensationKey:true]]
        ]
        guard AudioHardwareCreateAggregateDevice(configuration as CFDictionary,&device) == noErr else { return false }
        let error = AudioDeviceCreateIOProcIDWithBlock(&proc,device,audio) { [weak self] _,input,_,_,_ in
            guard let self, self.space.wait(timeout:.now()) == .success else { return }
            let buffers = UnsafeMutableAudioBufferListPointer(UnsafeMutablePointer(mutating:input))
            let frames = buffers[0].mDataByteSize / max(1,source.streamDescription.pointee.mBytesPerFrame)
            guard frames > 0, frames <= 8192, let copy = AVAudioPCMBuffer(pcmFormat:source,frameCapacity:frames)
            else { self.space.signal(); return }
            copy.frameLength = frames
            let dest = UnsafeMutableAudioBufferListPointer(copy.mutableAudioBufferList)
            guard buffers.count == dest.count else { self.space.signal(); return }
            for i in 0..<dest.count {
                guard let src = buffers[i].mData, let dst = dest[i].mData, buffers[i].mDataByteSize == dest[i].mDataByteSize
                else { self.space.signal(); return }
                memcpy(dst,src,Int(buffers[i].mDataByteSize))
            }
            self.work.async { [weak self] in
                guard let self else { return }
                defer { self.space.signal() }
                self.encode(copy, converter, target)
            }
        }
        guard error == noErr, AudioDeviceStart(device,proc) == noErr else { return false }
        started = true
        lastPacket = Date()
        return true
    }

    private func encode(_ input: AVAudioPCMBuffer, _ converter: AVAudioConverter, _ target: AVAudioFormat) {
        let capacity = AVAudioFrameCount(ceil(Double(input.frameLength) * target.sampleRate / input.format.sampleRate)) + 64
        guard let pcm = AVAudioPCMBuffer(pcmFormat:target,frameCapacity:capacity) else { return }
        var used = false
        let result = converter.convert(to:pcm,error:nil) { _, status in
            if used { status.pointee = .noDataNow; return nil }
            used = true
            status.pointee = .haveData
            return input
        }
        guard result != .error, let channels = pcm.floatChannelData else {
            DispatchQueue.main.async { [weak self] in self?.failure?() }
            return
        }
        for i in stride(from:0,to:Int(pcm.frameLength),by:MiniAudioWire.maxFrames) {
            let count = min(MiniAudioWire.maxFrames,Int(pcm.frameLength)-i)
            var packet = MiniAudioWire.tag
            for c in 0...1 { packet.append(Data(bytes:channels[c]+i,count:count*4)) }
            let encoded = packet.base64EncodedString()
            DispatchQueue.main.async { [weak self] in
                self?.lastPacket = Date()
                self?.send?(encoded)
            }
        }
    }
    func check() {
        if started && Date().timeIntervalSince(lastPacket) > 4 { failure?() }
    }
    func stop() {
        started = false
        send = nil
        failure = nil
        if let proc {
            AudioDeviceStop(device,proc)
            AudioDeviceDestroyIOProcID(device,proc)
            self.proc = nil
        }
        if device != 0 { AudioHardwareDestroyAggregateDevice(device); device = 0 }
        if tap != 0 { AudioHardwareDestroyProcessTap(tap); tap = 0 }
        converter = nil
    }
    deinit { stop() }
}
