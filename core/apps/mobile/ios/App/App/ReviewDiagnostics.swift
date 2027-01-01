import Foundation

/// Each native review owns one durable checkpoint. A previous process can disappear
/// without a Swift error (abort, jetsam, force quit), so never infer a specific cause.
final class ReviewDiagnostics {
    #if DEBUG
    static let shared = ReviewDiagnostics(endpoint: nil)
    #else
    static let shared = ReviewDiagnostics(endpoint: URL(string: "https://api.cuberoot.me/v1/app/boot-diagnostics"))
    #endif
    enum Stage: String, Codable { case queued, setup, models, decoder, inference, search, notation, delivery }
    enum Rejection: String { case expired, invalidRange, invalidCrop, invalidTransform, busy, cancelled }

    struct Attempt: Codable {
        let id: UUID
        let started: Date
        let environment: String
        var stage: Stage = .queued
        var reason: String?
        var elapsedMs = 0
        var counts = ""

        init(id: UUID, seconds: Double, fps: Double, hasScramble: Bool, camera: Bool) {
            self.id = id
            started = Date()
            var system = utsname()
            uname(&system)
            let machine = withUnsafeBytes(of: system.machine) { String(decoding: $0.prefix(while: { $0 != 0 }), as: UTF8.self) }
            let os = ProcessInfo.processInfo.operatingSystemVersion
            let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "-"
            let build = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "-"
            let backend: String
            if #available(iOS 18, *) { backend = "metal_l0" } else { backend = "coreml_cpu_gpu" }
            environment = "backend=\(backend) app=\(version)(\(build)) os=\(os.majorVersion).\(os.minorVersion).\(os.patchVersion) model=\(machine) seconds=\(seconds.rounded()) fps=\(fps.rounded()) camera=\(camera) hasScramble=\(hasScramble)"
        }

        // No raw exception, file path, replay data, user identifier or free-form text.
        var payload: [String: Any] {
            let message = "started=\(ISO8601DateFormatter().string(from: started)) stage=\(stage.rawValue) reason=\(reason ?? "interrupted") elapsedMs=\(elapsedMs) \(environment)\(counts)"
            return ["version": 1, "eventId": id.uuidString, "kind": "runtime", "code": "TMR-RUNTIME-VREVIEW",
                    "path": "/timer/video-review", "online": NSNull(), "errorName": "iOSVideoReview",
                    "errorMessage": message, "evidence": []]
        }
    }

    private let queue = DispatchQueue(label: "me.cuberoot.review.diagnostics", qos: .utility)
    private let file: URL
    private let endpoint: URL?
    private var attempts: [Attempt] = []
    private var sending = false
    private var retryScheduled = false
    private lazy var session: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.httpShouldSetCookies = false
        config.urlCredentialStorage = nil
        config.waitsForConnectivity = true
        config.timeoutIntervalForResource = 120
        return URLSession(configuration: config)
    }()

    init(endpoint: URL?, directory: URL = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]) {
        self.endpoint = endpoint
        file = directory.appendingPathComponent(endpoint == nil ? "ReviewDiagnostics-debug.json" : "ReviewDiagnostics.json")
    }

    // Once at process launch, before accepting any new jobs. Never on foreground resume.
    func recover() {
        queue.async {
            if FileManager.default.fileExists(atPath: self.file.path) {
                do {
                    self.attempts = try JSONDecoder().decode([Attempt].self, from: Data(contentsOf: self.file))
                    for i in self.attempts.indices where self.attempts[i].reason == nil {
                        self.attempts[i].reason = "interrupted"
                    }
                    self.save()
                } catch { NSLog("Review diagnostic recovery failed") }
            }
            self.sendNext()
        }
    }

    func begin(_ id: UUID, seconds: Double = 0, fps: Double = 0, hasScramble: Bool = false, camera: Bool = false) {
        queue.async {
            self.attempts.append(Attempt(id: id, seconds: seconds, fps: fps, hasScramble: hasScramble, camera: camera))
            self.save()
        }
    }

    // Wait for the atomic write before entering native libraries. Only called on the review worker.
    func checkpoint(_ id: UUID, _ stage: Stage) {
        queue.sync {
            guard let i = attempts.firstIndex(where: { $0.id == id }), attempts[i].stage != stage else { return }
            attempts[i].stage = stage
            attempts[i].elapsedMs = max(0, Int(-attempts[i].started.timeIntervalSinceNow * 1000))
            save()
        }
    }

    func reject(_ id: UUID, _ rejection: Rejection) {
        finish(id, reason: rejection.rawValue)
    }

    func failed(_ id: UUID, error: Error, diagnostic: [String: Any]?) {
        let outcomes: Set<String> = ["memory_limit", "timeout", "exhausted", "no_solved_end", "no_supported_opening",
            "state_limit", "verification_failed", "reverse_stopped", "mixed_rejections", "missing_step",
            "opening_support", "support_gap", "no_turn", "color_conflict", "anchor_mismatch", "solved_opening",
            "end_orientation", "cache_merge", "decode_result", "notation_setup", "verify_moves", "notation_text",
            "replay", "presentation", "native"]
        let outcome = diagnostic?["outcome"] as? String ?? ""
        let reason: String
        if let limit = error as? ReviewLimit { reason = limit.rawValue }
        else if error is CancellationError { reason = "cancelled" }
        else if outcomes.contains(outcome) { reason = outcome }
        else if let failure = error as? ReviewFailure {
            // JavaScriptCore stringifies the Error raised by the frame callback.
            let message = failure.errorDescription ?? ""
            switch message.hasPrefix("Error: ") ? String(message.dropFirst("Error: ".count)) : message {
            case "Video track": reason = "no_track"
            case "Video contains no frames": reason = "no_frames"
            case "Video decoder": reason = "decoder"
            case "GPU unavailable": reason = "gpu_unavailable"
            case "GPU execution": reason = "gpu_execution"
            case "Detector input", "Detector output": reason = "detector"
            case "Pose configuration", "Pose reconstruction": reason = "pose"
            default: reason = "review_failed"
            }
        } else { reason = "native_error_\((error as NSError).code)" }
        var counts = ["received", "prepared", "evaluatedStates", "missingTick", "width", "height", "searchBudgetMiB"].compactMap { key in
            (diagnostic?[key] as? NSNumber).map { " \(key)=\($0.int64Value)" }
        }.joined()
        if let partial = diagnostic?["partial"] as? [String: Any] {
            counts += " partial=true"
            if let n = partial["candidates"] as? NSNumber { counts += " candidates=\(n.int64Value)" }
        }
        if let attempts = diagnostic?["attempts"] as? [Any] { counts += " searches=\(attempts.count)" }
        finish(id, reason: reason, counts: counts)
    }

    func succeeded(_ id: UUID) { finish(id, reason: nil) }

    private func finish(_ id: UUID, reason: String?, counts: String = "") {
        queue.async {
            guard let i = self.attempts.firstIndex(where: { $0.id == id }) else { return }
            if let reason {
                self.attempts[i].reason = reason
                self.attempts[i].counts = counts
                self.attempts[i].elapsedMs = max(0, Int(-self.attempts[i].started.timeIntervalSinceNow * 1000))
                NSLog("Review diagnostic stage=%@ reason=%@", self.attempts[i].stage.rawValue, reason)
            } else { self.attempts.remove(at: i) }
            self.save()
            self.sendNext()
        }
    }

    private func save() {
        let fm = FileManager.default
        let cutoff = Date().addingTimeInterval(-7 * 86400)
        attempts.removeAll { $0.reason != nil && $0.started < cutoff }
        while attempts.count > 32, let i = attempts.firstIndex(where: { $0.reason != nil }) { attempts.remove(at: i) }
        do {
            try fm.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
            try JSONEncoder().encode(attempts).write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            var url = file, values = URLResourceValues()
            values.isExcludedFromBackup = true
            try url.setResourceValues(values)
        } catch { NSLog("Review diagnostic persistence failed") }
    }

    func retry() { queue.async { self.sendNext() } }

    private func sendNext() {
        guard !sending, let url = endpoint, let event = attempts.first(where: { $0.reason != nil }),
              let data = try? JSONSerialization.data(withJSONObject: event.payload) else { return }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = data
        sending = true
        session.dataTask(with: request) { _, response, error in
            self.queue.async {
                self.sending = false
                guard error == nil, (response as? HTTPURLResponse)?.statusCode == 204 else {
                    guard !self.retryScheduled else { return }
                    self.retryScheduled = true
                    self.queue.asyncAfter(deadline: .now() + 300) {
                        self.retryScheduled = false
                        self.sendNext()
                    }
                    return
                }
                // Duplicate deliveries are idempotent by eventId on the server.
                self.attempts.removeAll { $0.id == event.id }
                self.save()
                self.sendNext()
            }
        }.resume()
    }
}
