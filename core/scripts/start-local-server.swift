import Foundation

struct CommandError: LocalizedError {
    let message: String
    var errorDescription: String? { message }
}

func startLocalServer(forPageSwitch: Bool = false) throws {
    let shortcut = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".local/bin/cuberoot")
    guard FileManager.default.isExecutableFile(atPath: shortcut.path) else {
        throw CommandError(message: "未找到 cuberoot 命令。请先按仓库 docs/contributing/local-setup.md 完成本机配置。")
    }
    if forPageSwitch {
        let logs = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Logs/CubeRoot")
        try FileManager.default.createDirectory(at: logs, withIntermediateDirectories: true)
        let log = logs.appendingPathComponent("local-server.log")
        if !FileManager.default.fileExists(atPath: log.path) {
            FileManager.default.createFile(atPath: log.path, contents: nil, attributes: [.posixPermissions: 0o600])
        }
        let output = try FileHandle(forWritingTo: log)
        try output.seekToEnd()
        defer { try? output.close() }
        let server = Process()
        var env = ProcessInfo.processInfo.environment
        env["CUBEROOT_SWITCH_TO_LOCAL"] = "1"
        let tools = Bundle.main.object(forInfoDictionaryKey: "CubeRootToolPath") as? String ?? ""
        env["PATH"] = [tools, shortcut.deletingLastPathComponent().path, "/opt/homebrew/bin", "/usr/local/bin", env["PATH"] ?? "/usr/bin:/bin"].joined(separator: ":")
        server.environment = env
        server.executableURL = shortcut
        server.arguments = ["--reuse"]
        server.standardInput = FileHandle.nullDevice
        server.standardOutput = output
        server.standardError = output
        try server.run()
        return
    }
    let terminal = Process()
    terminal.executableURL = URL(fileURLWithPath: "/usr/bin/open")
    terminal.arguments = ["-b", "com.apple.Terminal", shortcut.path]
    try terminal.run()
    terminal.waitUntilExit()
    guard terminal.terminationStatus == 0 else { throw CommandError(message: "无法在终端中运行 cuberoot。") }
}
