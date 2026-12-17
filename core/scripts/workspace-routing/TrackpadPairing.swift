import Foundation
import CryptoKit
import Network
import Security

/// Shared only by the signed apps on this device. Never store a QR value or
/// the short comparison code. Both peers derive this key after approval.
@available(macOS 11.0, *)
struct TrackpadPairing: Codable {
    private let bytes: Data
    let host: String
    var port: UInt16
    var target: String?
    var displayName: String?
    var key: SymmetricKey { SymmetricKey(data:bytes) }
    var serviceName: String { "CubeRoot Resume" + TrackpadInvite.suffix(for:key) }
    var endpoint: NWEndpoint {
        .service(name:serviceName,type:TrackpadInvite.service,domain:"local.",interface:nil)
    }

    init(key: SymmetricKey,host: String,port: UInt16 = 0) {
        bytes = key.withUnsafeBytes { Data($0) }
        self.host = host
        self.port = port
    }

    #if os(macOS)
    // Keep the original key at the top level so existing keychain records
    // remain valid. Each returning device has its own secret and service.
    private var otherKeys: [Data]?
    static let deviceLimit = 8
    var devices: [TrackpadPairing] {
        ([bytes] + (otherKeys ?? [])).prefix(Self.deviceLimit).compactMap {
            guard $0.count == 32 else { return nil }
            return TrackpadPairing(key:SymmetricKey(data:$0),host:host)
        }
    }
    static func saveDevices(_ records: [Self]) -> Bool {
        guard var first = records.first else { return forget() }
        guard records.count <= deviceLimit else { return false }
        first.otherKeys = records.dropFirst().map(\.bytes)
        return first.save()
    }
    #endif

    private static var query: [String:Any] {
        let bundle = Bundle.main.bundleIdentifier ?? "me.cuberoot.trackpad"
        return [kSecClass as String:kSecClassGenericPassword,
                kSecAttrService as String:bundle + ".trackpad.v1",
                kSecAttrAccount as String:"paired-device",
                kSecAttrSynchronizable as String:false]
    }
    static func load() -> Self? {
        var request = query
        request[kSecReturnData as String] = true
        request[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        guard SecItemCopyMatching(request as CFDictionary,&item) == errSecSuccess,
              let data = item as? Data, let pair = try? JSONDecoder().decode(Self.self,from:data),
              pair.bytes.count == 32, ["book","mini","mac"].contains(pair.host) else { return nil }
        return pair
    }
    @discardableResult func save() -> Bool {
        guard let data = try? JSONEncoder().encode(self) else { return false }
        var values: [String:Any] = [kSecValueData as String:data]
        #if os(iOS)
        values[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        #endif
        let result = SecItemUpdate(Self.query as CFDictionary,values as CFDictionary)
        if result == errSecSuccess { return true }
        guard result == errSecItemNotFound else { return false }
        let record = Self.query.merging(values) { _,new in new }
        return SecItemAdd(record as CFDictionary,nil) == errSecSuccess
    }
    @discardableResult static func forget() -> Bool {
        let result = SecItemDelete(query as CFDictionary)
        return result == errSecSuccess || result == errSecItemNotFound
    }
}
