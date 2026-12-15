import AppKit
import Combine

final class VideoUpload: WorkbenchTerminal {
    @Published var expanded = false
    private let repo: URL = {
        let home = FileManager.default.homeDirectoryForCurrentUser
        if let path = launcherEnvironment()["UPLOAD_VIDEO_REPO"], !path.isEmpty {
            return URL(fileURLWithPath: path, isDirectory: true)
        }
        return home.appendingPathComponent("Developer/upload-video", isDirectory: true)
    }()
    private var script: URL { repo.appendingPathComponent("shortcut_upload.py") }
    func start(file: URL? = nil) {
        guard !running else { expanded = true; return }
        error = ""
        guard FileManager.default.fileExists(atPath: script.path) else {
            error = localized("找不到上传脚本", "Upload script not found") + "  " + script.path
            return
        }
        // The shortcut normally replaces the previous process. Avoid taking over
        // an upload that the user already has open in Terminal.
        let lock = open(repo.appendingPathComponent(".tmp/shortcut/upload.lock").path, O_RDONLY)
        if lock >= 0 {
            defer { close(lock) }
            if flock(lock, LOCK_EX | LOCK_NB) == -1 && errno == EWOULDBLOCK {
                error = localized("终端里已有上传任务，请先结束该任务。", "Finish the current upload in Terminal first.")
                return
            }
        }
        expanded = true
        run(["/usr/bin/env", "uv", "run", "--locked", "--project", repo.path,
             "python", script.path, "--in-terminal"] + (file.map { [$0.path] } ?? []))
    }

    override func openMetadata(_ link: String) {
        // Only the two metadata links emitted in Upload Preview can open local files.
        for name in ["info_chs.md", "info_eng.md"] {
            let url = repo.resolvingSymlinksInPath().appendingPathComponent(name)
            if url.absoluteString == link { NSWorkspace.shared.open(url) }
        }
    }
}
