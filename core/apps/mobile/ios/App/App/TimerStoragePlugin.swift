import Capacitor
import SQLite3
import UIKit

private struct TimerPatch: Decodable {
    let expected, revision: String
    let remove: [String]
    let put: [[String]]
}

@objc(TimerStoragePlugin)
final class TimerStoragePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "TimerStoragePlugin"
    let jsName = "TimerStorage"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "records", returnType: CAPPluginReturnPromise)]
    private let queue = DispatchQueue(label: "me.cuberoot.timer.sqlite")
    private static weak var listener: TimerStoragePlugin?
    private static var pending: [URL] = []

    override func load() {
        Self.listener = self
        Self.pending.forEach { receive($0) }
        Self.pending.removeAll()
    }

    static func accept(_ contexts: Set<UIOpenURLContext>) {
        for context in contexts where context.url.isFileURL {
            if let listener { listener.receive(context.url) }
            else { pending.append(context.url) }
        }
    }

    private func receive(_ url: URL) {
        let scoped = url.startAccessingSecurityScopedResource()
        queue.async {
            defer { if scoped { url.stopAccessingSecurityScopedResource() } }
            do {
                let size = try url.resourceValues(forKeys: [.fileSizeKey]).fileSize
                guard let size, size <= 128 * 1024 * 1024 else { throw CocoaError(.fileReadTooLarge) }
                let data = try Data(contentsOf: url, options: .mappedIfSafe).base64EncodedString()
                self.notifyListeners("incoming", data: ["data": data], retainUntilConsumed: true)
            } catch {
                self.notifyListeners("incoming", data: ["error": true], retainUntilConsumed: true)
            }
        }
    }

    @objc func records(_ call: CAPPluginCall) {
        let patch = call.getString("patch")
        queue.async {
            do {
                let folder = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
                var db: OpaquePointer?
                defer { sqlite3_close(db) }
                guard sqlite3_open(folder.appendingPathComponent("timer.sqlite").path, &db) == SQLITE_OK else { throw CocoaError(.fileWriteUnknown) }
                func run(_ sql: String, _ params: [String] = []) throws -> [[String]] {
                    var stmt: OpaquePointer?
                    guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { throw CocoaError(.fileReadCorruptFile) }
                    defer { sqlite3_finalize(stmt) }
                    for (i, value) in params.enumerated() {
                        guard sqlite3_bind_text(stmt, Int32(i+1), value, -1, unsafeBitCast(-1, to: sqlite3_destructor_type.self)) == SQLITE_OK else { throw CocoaError(.fileWriteUnknown) }
                    }
                    var rows: [[String]] = []
                    while true {
                        switch sqlite3_step(stmt) {
                        case SQLITE_ROW: rows.append((0..<sqlite3_column_count(stmt)).map { String(cString: sqlite3_column_text(stmt, $0)) })
                        case SQLITE_DONE: return rows
                        default: throw CocoaError(.fileWriteUnknown)
                        }
                    }
                }
                _ = try run("CREATE TABLE IF NOT EXISTS timer(k TEXT PRIMARY KEY,v TEXT NOT NULL)")
                if let patch {
                    let changes = try JSONDecoder().decode(TimerPatch.self, from: Data(patch.utf8))
                    _ = try run("BEGIN IMMEDIATE")
                    do {
                        let revision = try run("SELECT v FROM timer WHERE k='revision'").first?.first ?? ""
                        guard revision == changes.expected else { throw CocoaError(.fileWriteUnknown) }
                        for key in changes.remove { _ = try run("DELETE FROM timer WHERE k=?", [key]) }
                        for row in changes.put { _ = try run("INSERT OR REPLACE INTO timer(k,v) VALUES(?,?)", row) }
                        _ = try run("INSERT OR REPLACE INTO timer(k,v) VALUES('revision',?)", [changes.revision])
                        _ = try run("COMMIT")
                        call.resolve()
                    } catch { _ = try? run("ROLLBACK"); throw error }
                } else {
                    let rows = try run("SELECT k,v FROM timer")
                    call.resolve(["rows": String(decoding: try JSONEncoder().encode(rows), as: UTF8.self)])
                }
            } catch { call.reject("Timer storage unavailable", nil, error) }
        }
    }
}
