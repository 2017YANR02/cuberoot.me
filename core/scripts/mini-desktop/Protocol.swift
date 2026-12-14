import Foundation
import CoreGraphics
import Darwin

// One SSH session per window. Video has length-delimited HEVC access units.
// Control messages use the reverse channel and never contain shell commands.
struct MiniInput: Codable {
    enum Action: String, Codable {
        case move, down, up, scroll, press, release, flags, reset, ping, stop
    }
    var action: Action
    var x = 0.0, y = 0.0
    var button = 0, clicks = 1
    var dx = 0.0, dy = 0.0
    var key: UInt16 = 0
    var flags: UInt64 = 0
    var repeated = false
    var wantsCursor: Bool?
    var wantsSound: Bool?
    var startWindows: Bool?
    // Only the interactive Pro requests a short-lived mouse lease. Old
    // clients and the Mini's automatic Studio cast omit this field.
    var pointerPulse: Int?
    // Grant only the foreground Windows receiver, independently of the Pro pointer.
    var receiverInput: Bool?
    // Absent for older clients. Zero when the Studio viewer is off screen.
    var studioFocus: UInt64?
}

enum MiniWire {
    static let maxFrame = 48 * 1024 * 1024
    // A blocking FileHandle.read(upToCount:) can wait for a full buffer on a
    // stream socket. Consume the first available bytes, keeping partial packets
    // in the caller's buffer for take(_:limit:).
    static func readChunk(_ handle: FileHandle, size: Int) throws -> Data? {
        var data = Data(count: size)
        while true {
            let count = data.withUnsafeMutableBytes {
                Darwin.read(handle.fileDescriptor, $0.baseAddress, size)
            }
            if count == 0 { return nil }
            if count > 0 {
                data.count = count
                return data
            }
            if errno != EINTR { throw POSIXError(POSIXErrorCode(rawValue: errno) ?? .EIO) }
        }
    }

    static func field(_ bytes: Data) -> Data {
        var len = UInt32(bytes.count).bigEndian
        var packet = withUnsafeBytes(of: &len) { Data($0) }
        packet.append(bytes)
        return packet
    }
    static func take(_ data: inout Data, limit: Int = maxFrame) throws -> Data? {
        guard data.count >= 4 else { return nil }
        let length = data.prefix(4).reduce(0) { ($0 << 8) | Int($1) }
        guard length > 0, length <= limit else { throw CocoaError(.fileReadCorruptFile) }
        guard data.count >= length + 4 else { return nil }
        let bytes = Data(data.dropFirst(4).prefix(length))
        data.removeFirst(length + 4)
        return bytes
    }
    static func point(_ input: MiniInput, in rect: CGRect) -> CGPoint {
        CGPoint(x: rect.minX + min(max(input.x,0),1) * max(rect.width-1,0),
                y: rect.minY + min(max(input.y,0),1) * max(rect.height-1,0))
    }
}

// A video payload starts with a parameter set length <= 65536. This tag
// cannot collide with it. Only send a cursor after the client opts in.
struct MiniCursor: Codable {
    static let tag = Data("CUR1".utf8)
    static let limit = 128 * 1024
    var png: Data
    var size: CGSize
    var hotSpot: CGPoint
}

// Optional, connection-scoped system audio. AUD1 contains equal left/right
// planes of little-endian Float32 PCM. No microphone, codec or files.
enum MiniAudioWire {
    static let tag = Data("AUD1".utf8)
    static let unavailable = Data("AUD0".utf8)
    static let rate = 48_000
    static let maxFrames = 4096
    static let bytesPerFrame = 2 * MemoryLayout<Float>.size
}
