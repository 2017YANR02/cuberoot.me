import Foundation
import Combine

struct AuthCatalog: Decodable, Sendable {
    struct Scenario: Decodable, Identifiable, Sendable {
        let id, title: String
        let pair: Bool

        var name: String {
            guard pair else { return localized(title, id) }
            let methods = id.split(separator: "-").map { authModeName(String($0)) }
            return methods.joined(separator: " → ")
        }
    }
    let modes: [String]
    let scenarios: [Scenario]
}

func authModeName(_ id: String) -> String {
    switch id {
    case "all": localized("完整回归", "Full regression")
    case "quick": localized("快速检查", "Quick checks")
    case "matrix": localized("跨端场景", "Account journeys")
    case "random": localized("随机操作", "Random walks")
    case "postgres": localized("数据库事务", "Database transactions")
    case "web": localized("浏览器", "Browsers")
    case "native": localized("App 和小程序", "Apps and mini programs")
    case "installed": localized("App 会话交接", "App handoff")
    case "mac": localized("macOS 专项", "macOS checks")
    case "mac-app": localized("Mac App 与钥匙串", "Mac app and Keychain")
    case "device-check": localized("设备入口自测", "Device page self-test")
    case "device": localized("局域网设备", "LAN device")
    case "wechat": localized("微信", "WeChat")
    case "douyin": localized("抖音", "Douyin")
    case "alipay": localized("支付宝", "Alipay")
    case "phone": localized("手机号", "Phone")
    case "email": localized("邮箱", "Email")
    case "wca": "WCA"
    case "webkit": "WebKit"
    default: id.prefix(1).uppercased() + id.dropFirst()
    }
}

struct AuthReport: Decodable, Sendable {
    struct Scenario: Decodable, Identifiable, Sendable {
        let id, title: String
        let steps: [String]
        let issue, replay: String?

        // Old reports include a human-readable command. Extract seed and length only.
        var arguments: [String]? {
            if id.hasPrefix("seed-") {
                let fields = replay?.split(separator: " ").map(String.init) ?? []
                guard fields.count == 5, fields[2] == "random", "seed-" + fields[3] == id,
                      let seed = UInt32(fields[3]), let steps = Int(fields[4]), (1...500).contains(steps) else { return nil }
                return ["random", String(seed), String(steps)]
            }
            return ["matrix", id]
        }
    }
    struct Row: Decodable, Sendable {
        let name, detail: String
        let passed: Bool
        let durationMs: Int
        let issues, steps: [String]?
        let scenarios: [Scenario]?
    }
    let mode: String
    let state: String?
    let args: [String]?
    let pageServerPort: String?
    let passed: Bool
    let rows: [Row]
    let unverified: [String]?

    // Active and stopped reports are never marked passed, even when every
    // finished group succeeded. Only include them if a group actually failed.
    var hasFailures: Bool {
        if state == "running" || state == "stopped" { return rows.contains { !$0.passed } }
        return !passed
    }

    var arguments: [String] {
        if let args { return args }
        // Earlier CLI reports did not store the requested scope separately.
        if let cases = rows.first?.scenarios, cases.count == 1, let single = cases.first?.arguments { return single }
        return mode == "all" ? [] : [mode]
    }
}

struct AuthRun: Identifiable, Sendable {
    let folder: URL
    let date: Date
    let report: AuthReport
    var id: String { folder.lastPathComponent }
    var markdown: URL { folder.appendingPathComponent("report.md") }

    var title: String {
        let args = report.arguments
        if report.mode == "matrix", args.count > 1 {
            if args.count == 2 { return report.rows.first?.scenarios?.first?.title ?? args[1] }
            return localized("自选 \(args.count - 1) 个场景", "\(args.count - 1) selected journeys")
        }
        if report.mode == "random", args.count > 1 { return localized("随机操作", "Random walks") + " #\(args[1])" }
        return authModeName(report.mode)
    }

    static func readHistory(_ root: URL) throws -> [AuthRun] {
        let files = FileManager.default
        guard files.fileExists(atPath: root.path) else { return [] }
        let date = DateFormatter()
        date.locale = Locale(identifier: "en_US_POSIX")
        date.timeZone = TimeZone(secondsFromGMT: 0)
        date.dateFormat = "yyyy-MM-dd'T'HH-mm-ss.SSS'Z'"
        return try files.contentsOfDirectory(at: root, includingPropertiesForKeys: nil, options: .skipsHiddenFiles)
            .sorted { $0.lastPathComponent > $1.lastPathComponent }
            .compactMap { path -> AuthRun? in
                let file = path.appendingPathComponent("report.json")
                guard let started = date.date(from: String(path.lastPathComponent.prefix(24))),
                      (try? path.resourceValues(forKeys: [.isSymbolicLinkKey]))?.isSymbolicLink == false,
                      (try? file.resourceValues(forKeys: [.isRegularFileKey]))?.isRegularFile == true,
                      let data = try? Data(contentsOf: file),
                      let report = try? JSONDecoder().decode(AuthReport.self, from: data) else { return nil }
                return AuthRun(folder: path, date: started, report: report)
            }
    }
}

// Owned by the workbench, not by the replaceable detail view.
@MainActor
final class AuthTestSession: ObservableObject {
    @Published private(set) var catalog: AuthCatalog?
    @Published private(set) var history: [AuthRun] = []
    @Published var selectedID: String?
    @Published var arguments: [String] = []
    @Published var port = "3000"
    @Published private(set) var running = false
    @Published private(set) var stopping = false
    @Published private(set) var activeID: String?
    @Published private(set) var stage = ""
    @Published private(set) var deviceLink: String?
    @Published var error = ""
    private(set) var started = Date()
    private let core, reports: URL
    private let environment: [String: String]
    private var revision = 0

    init(environment env: [String: String]) {
        let home = FileManager.default.homeDirectoryForCurrentUser.path
        let repo = URL(fileURLWithPath: env["CUBEROOT_REPO"] ?? "/")
        core = repo.appendingPathComponent("core")
        reports = repo.appendingPathComponent(".local-data/auth-check")
        var clean = env.filter { ["HOME", "TMPDIR", "PLAYWRIGHT_BROWSERS_PATH"].contains($0.key) }
        clean["PATH"] = (env["PATH"] ?? "/usr/bin:/bin") + ":\(home)/.local/bin:/opt/homebrew/bin:/opt/homebrew/opt/postgresql@16/bin:/usr/local/bin:\(home)/.cargo/bin"
        clean["LANG"] = "en_US.UTF-8"
        environment = clean
    }

    nonisolated static func command(core: URL, environment: [String: String], args: [String], output: Pipe) -> Process {
        let process = Process()
        process.executableURL = URL(fileURLWithPath: "/usr/bin/env")
        process.arguments = ["node", "scripts/auth-check.mts"] + args
        process.currentDirectoryURL = core
        process.environment = environment
        process.standardInput = FileHandle.nullDevice
        process.standardOutput = output
        return process
    }

    func load() async {
        await refresh()
        let core = self.core, env = environment
        do {
            catalog = try await Task.detached {
                let pipe = Pipe()
                let child = Self.command(core: core, environment: env, args: ["--list"], output: pipe)
                child.standardError = FileHandle.nullDevice
                try child.run()
                let data = pipe.fileHandleForReading.readDataToEndOfFile()
                child.waitUntilExit()
                return try JSONDecoder().decode(AuthCatalog.self, from: data)
            }.value
        } catch {
            self.error = localized("无法加载测试场景。请检查 Node.js 和 core 目录的依赖，再刷新。", "Could not load journeys. Check Node.js and core dependencies, then refresh.")
        }
    }

    func refresh() async {
        revision += 1
        let request = revision, root = reports
        do {
            let runs = try await Task.detached { try AuthRun.readHistory(root) }.value
            guard request == revision else { return }
            history = runs
            if !runs.contains(where: { $0.id == selectedID }) { selectedID = runs.first?.id }
        } catch { self.error = error.localizedDescription }
    }

    func valid(_ args: [String]) -> Bool {
        guard let catalog else { return false }
        guard let mode = args.first else { return true }
        guard catalog.modes.contains(mode), mode != "all" else { return false }
        if args.count == 1 { return true }
        if mode == "random" {
            // The CLI accepts a seed alone and supplies the default step count.
            let seed = args[1]
            guard seed.utf8.count <= 10, seed.allSatisfy({ $0.isASCII && $0.isNumber }),
                  UInt32(seed) != nil else { return false }
            if args.count == 2 { return true }
            guard args.count == 3, let steps = Int(args[2]) else { return false }
            return (1...500).contains(steps) && String(steps) == args[2]
        }
        let known = Set(catalog.scenarios.map(\.id))
        return mode == "matrix" && args.dropFirst().allSatisfy(known.contains) && Set(args.dropFirst()).count == args.count - 1
    }

    func run(_ args: [String], port: String? = nil) {
        guard !running, valid(args) else { return }
        arguments = args
        if let port { self.port = port == "3040" ? "3040" : "3000" }
        var env = environment
        env["AUTH_TEST_PANEL"] = "1"
        env["AUTH_TEST_WEB_PORT"] = self.port
        let output = Pipe()
        let child = Self.command(core: core, environment: env, args: args, output: output)
        child.standardError = output
        do { try child.run() } catch { self.error = error.localizedDescription; return }
        error = ""
        started = Date()
        running = true
        stage = localized("准备测试环境", "Preparing test environment")
        Task {
            defer {
                running = false
                stopping = false
                activeID = nil
                deviceLink = nil
            }
            do {
                for try await line in output.fileHandleForReading.bytes.lines {
                    if line.hasPrefix("AUTH_REPORT ") {
                        let name = String(line.dropFirst("AUTH_REPORT ".count))
                        guard name.range(of: #"^[0-9TZ.-]{25}[A-Za-z0-9]{6}$"#, options: .regularExpression) != nil else { continue }
                        activeID = name
                        selectedID = name
                        await refresh()
                    } else if line.hasPrefix("AUTH_STAGE ") {
                        stage = String(line.dropFirst("AUTH_STAGE ".count))
                    } else if line == "AUTH_PROGRESS" {
                        await refresh()
                    } else if args == ["device"], line.range(of: #"^http://[0-9.]+:[0-9]+/#[A-Za-z0-9_-]{32}$"#, options: .regularExpression) != nil {
                        deviceLink = line
                    }
                }
            } catch { self.error = error.localizedDescription }
            await Task.detached { child.waitUntilExit() }.value
            await refresh()
            if let run = history.first(where: { $0.id == activeID }), run.report.state != "running" {
                if selectedID == nil { selectedID = run.id }
            } else {
                self.error = localized("未生成完整报告。请检查本机测试依赖。", "Report incomplete. Check the local test dependencies.")
            }
        }
    }

    func stop() {
        guard running, !stopping, let activeID else { return }
        do {
            try Data().write(to: reports.appendingPathComponent(activeID).appendingPathComponent("request-stop"), options: .atomic)
            stopping = true
        } catch { self.error = error.localizedDescription }
    }
}
