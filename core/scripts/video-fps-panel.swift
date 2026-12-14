import AppKit
import FinderSync
import SwiftUI

struct VideoFPSPanel: View {
    private typealias Settings = VideoFPSSettings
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

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            Text(localized("视频工具", "Video Tools")).font(.largeTitle.bold())
            VStack(alignment: .leading, spacing: 14) {
                Text(localized("访达自动标签", "Automatic Finder Tags")).font(.headline)
                option(localized("视频帧率", "Video frame rate"), \.fps)
                option(localized("视频分辨率", "Video resolution"), \.videoSize)
                option(localized("图片分辨率", "Image resolution"), \.imageSize)
            }
            if !errorText.isEmpty {
                Text(errorText).font(.callout).textSelection(.enabled)
            } else if needsExtension && !busy {
                Button(localized("在系统设置中启用访达扩展", "Enable Finder Extension in System Settings")) {
                    FIFinderSyncController.showExtensionManagementInterface()
                }
            }
        }
        .disabled(busy)
        .frame(maxWidth: 680, alignment: .leading)
        .padding(28)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .onAppear { refresh() }
        .onReceive(NotificationCenter.default.publisher(for: NSApplication.didBecomeActiveNotification)) { _ in
            if !busy { refresh() }
        }
    }
}
