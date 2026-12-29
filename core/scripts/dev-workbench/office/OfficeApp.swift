import AppKit

private func localized(_ zh: String, _ en: String) -> String {
    guard Locale.preferredLanguages.first?.hasPrefix("en") == true else { return zh }
    return en
}

@main
@MainActor
final class OfficeApp: NSObject, NSApplicationDelegate, NSWindowDelegate {
    private let name = localized("AI 办公室", "AI Office")
    private var window: NSWindow!
    private let office = WorkspaceOffice()

    static func main() {
        let app = NSApplication.shared
        let delegate = OfficeApp()
        app.delegate = delegate
        withExtendedLifetime(delegate) { app.run() }
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        installMenu()
        let display = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1440, height: 960)
        let frame = NSRect(x: 0, y: 0, width: min(1480, display.width * 0.93), height: min(930, display.height * 0.9))
        window = NSWindow(contentRect: frame, styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = name
        window.contentMinSize = NSSize(width: 720, height: 500)
        window.center()
        window.setFrameAutosaveName("Office")
        window.delegate = self
        let size = window.contentView!.bounds.size
        window.contentViewController = office
        window.setContentSize(size)
        window.makeKeyAndOrderFront(nil)
    }

    private func installMenu() {
        let bar = NSMenu()
        func menu(_ title: String) -> NSMenu {
            let item = bar.addItem(withTitle: title, action: nil, keyEquivalent: "")
            let submenu = NSMenu(title: title)
            item.submenu = submenu
            return submenu
        }
        let app = menu(name)
        app.addItem(withTitle: localized("隐藏\(name)", "Hide \(name)"), action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        app.addItem(withTitle: localized("退出\(name)", "Quit \(name)"), action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let edit = menu(localized("编辑", "Edit"))
        edit.addItem(withTitle: localized("撤销", "Undo"), action: Selector(("undo:")), keyEquivalent: "z")
        edit.addItem(withTitle: localized("重做", "Redo"), action: Selector(("redo:")), keyEquivalent: "Z")
        edit.addItem(.separator())
        edit.addItem(withTitle: localized("剪切", "Cut"), action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: localized("拷贝", "Copy"), action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: localized("粘贴", "Paste"), action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: localized("全选", "Select All"), action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        let view = menu(localized("窗口", "Window"))
        view.addItem(withTitle: localized("刷新", "Reload"), action: #selector(WorkspaceOffice.reload), keyEquivalent: "r").target = office
        view.addItem(withTitle: localized("最小化", "Minimize"), action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        view.addItem(withTitle: localized("关闭", "Close"), action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        NSApp.mainMenu = bar
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows: Bool) -> Bool {
        guard let window else { return false }
        if window.isMiniaturized { window.deminiaturize(nil) }
        window.makeKeyAndOrderFront(nil)
        office.reveal()
        return false
    }

    func windowShouldClose(_ sender: NSWindow) -> Bool {
        NSApp.terminate(nil)
        return false
    }

    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        office.requestTermination()
    }
}
