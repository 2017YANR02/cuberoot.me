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
                    return output.isEmpty ? localized("未能运行帧率工具。", "Could not run the frame rate tool.") :
                        String(decoding: output, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
                } catch { return error.localizedDescription }
            }.value
            errorText = message
            refresh()
            busy = false
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            Text(localized("视频工具", "Video Tools")).font(.largeTitle.bold())
            HStack {
                Text(localized("访达帧率标签", "Finder frame rate tags")).font(.headline)
                Spacer()
                Toggle(localized("在访达中按需标注帧率", "Tag videos as they appear in Finder"),
                       isOn: Binding(get: { settings.enabled }, set: { run([$0 ? "--enable" : "--disable"]) }))
                    .labelsHidden().toggleStyle(.switch)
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
