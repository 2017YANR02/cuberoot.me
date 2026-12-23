import AppKit
import FinderSync
import SwiftUI

struct VideoFPSPanel: View {
    private typealias Settings = VideoFPSSettings
    @ObservedObject var upload: VideoUpload
    @ObservedObject var sort: VideoSort
    @ObservedObject var archive: VideoArchive
    @State private var confirmStop = false
    @State private var settings = Settings()
    @State private var busy = false
    @State private var needsExtension = false
    @State private var errorText = ""

    private func refresh() {
        do { settings = try Settings.load() }
        catch { errorText = error.localizedDescription }
        needsExtension = settings.enabled && !FIFinderSyncController.isExtensionEnabled
    }

    private func run(_ args: [String]) {
        busy = true
        errorText = ""
        Task {
            let message = await Task.detached(priority: .userInitiated) { () -> String in
                let process = Process()
                process.executableURL = Settings.helper
                process.arguments = args
                let pipe = Pipe()
                process.standardError = pipe
                do {
                    try process.run()
                    let output = pipe.fileHandleForReading.readDataToEndOfFile()
                    process.waitUntilExit()
                    guard process.terminationStatus != 0 else { return "" }
                    return output.isEmpty ? localized("未能更新访达标签设置。", "Could not update Finder tag settings.") :
                        String(decoding: output, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
                } catch { return error.localizedDescription }
            }.value
            errorText = message
            refresh()
            busy = false
        }
    }

    private func option(_ title: String, _ key: WritableKeyPath<Settings, Bool>) -> some View {
        Toggle(isOn: Binding(get: { settings[keyPath: key] }, set: { value in
            var next = settings
            next[keyPath: key] = value
            run(["--configure"] + next.flags)
        })) {
            Text(title).frame(maxWidth: .infinity, alignment: .leading)
        }
        .toggleStyle(.switch)
        .help(localized("关闭后停止自动添加，保留已有标签。", "Turning this off keeps existing tags."))
    }

    @ViewBuilder
    var body: some View {
        if upload.expanded, let terminal = upload.terminal {
            VStack(spacing: 12) {
                HStack {
                    Button { upload.expanded = false } label: {
                        Label(localized("视频工具", "Video Tools"), systemImage: "chevron.left")
                    }
                    .buttonStyle(.plain)
                    Spacer()
                    Text(localized("上传视频", "Upload Video")).font(.headline)
                    Spacer()
                    if upload.running {
                        Button(localized("停止", "Stop")) { confirmStop = true }
                            .confirmationDialog(localized("停止本次上传？", "Stop this upload?"),
                                                isPresented: $confirmStop, titleVisibility: .visible) {
                                Button(localized("停止", "Stop"), role: .destructive) { upload.stop() }
                            } message: {
                                Text(localized("已提交的投稿不会撤回。", "This will not undo submitted posts."))
                            }
                    } else {
                        Button(localized("重新开始", "Start Again")) { upload.start() }
                    }
                }
                if !upload.error.isEmpty { Text(upload.error).textSelection(.enabled) }
                WorkbenchTerminalView(view: terminal)
                    .id(ObjectIdentifier(terminal))
                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
            }
            .padding(16)
        } else {
            ScrollView { settingsPanel }
        }
    }

    private var settingsPanel: some View {
        VStack(alignment: .leading, spacing: 20) {
            Text(localized("视频工具", "Video Tools")).font(.largeTitle.bold())
            HStack(spacing: 12) {
                Button { upload.start() } label: {
                    Label(upload.running ? localized("返回上传终端", "Resume Upload Terminal") :
                            localized("上传视频", "Upload Video"), systemImage: "square.and.arrow.up")
                }
                .buttonStyle(.borderedProminent)
                .controlSize(.large)
                if !upload.running {
                    Text(localized("或拖入本地视频", "or drop a local video here")).foregroundStyle(.secondary)
                    if upload.terminal != nil {
                        Button(localized("查看上次输出", "Last Output")) { upload.expanded = true }
                    }
                }
            }
            .disabled(archive.running)
            if !upload.error.isEmpty {
                Text(upload.error).textSelection(.enabled)
            }
            Divider()
            VideoArchivePanel(archive: archive, sort: sort, uploading: upload.running)
            Divider()
            VideoSortPanel(sort: sort).disabled(archive.running)
            Divider()
            HStack(spacing: 12) {
                VStack(alignment: .leading, spacing: 6) {
                    Label(localized("按成绩改名", "Rename by Time"), systemImage: "stopwatch").font(.headline)
                    Text(localized("读取大显，按拍摄顺序命名，如 1 6.578.MP4。", "Read the display and number videos in recording order, e.g. 1 6.578.MP4."))
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Button(sort.timer == nil ? localized("选择文件夹…", "Choose Folder…") : localized("查看成绩", "Review Times")) {
                    sort.openTimer()
                }.disabled(sort.running || sort.review != nil || archive.running)
            }
            Divider()
            VStack(alignment: .leading, spacing: 14) {
                Text(localized("访达自动标签", "Automatic Finder Tags")).font(.headline)
                option(localized("视频帧率", "Video frame rate"), \.fps)
                option(localized("视频分辨率", "Video resolution"), \.videoSize)
                option(localized("图片分辨率", "Image resolution"), \.imageSize)
            }
            .disabled(busy)
            if !errorText.isEmpty {
                Text(errorText).font(.callout).textSelection(.enabled)
            } else if needsExtension && !busy {
                Button(localized("在系统设置中启用访达扩展", "Enable Finder Extension in System Settings")) {
                    FIFinderSyncController.showExtensionManagementInterface()
                }
            }
        }
        .frame(maxWidth: 680, alignment: .leading)
        .padding(28)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .contentShape(Rectangle())
        .dropDestination(for: URL.self) { urls, _ in
            guard !archive.running, urls.count == 1, let file = urls.first, file.isFileURL else { return false }
            if (try? file.resourceValues(forKeys: [.isDirectoryKey]).isDirectory) == true {
                guard !sort.running else { return false }
                sort.select(file)
                return true
            }
            guard !upload.running else { return false }
            upload.start(file: file)
            return true
        }
        .onAppear { refresh() }
        .onReceive(NotificationCenter.default.publisher(for: NSApplication.didBecomeActiveNotification)) { _ in
            if !busy { refresh() }
        }
    }
}
