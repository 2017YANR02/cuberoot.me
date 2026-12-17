// Only built into the direct-download Mac app. No WebView commands or global
// event taps. The common receiver authenticates each session and bounds input.
import AppKit
import SwiftUI

func localized(_ zh: String, _ en: String) -> String {
    Bundle.main.preferredLocalizations.first?.hasPrefix("zh") == true ? zh : en
}

@_cdecl("cuberoot_trackpad_available")
public func trackpadAvailable() -> Bool {
    if #available(macOS 12, *) { return true }
    return false
}

@_cdecl("cuberoot_trackpad_action")
public func trackpadAction(_ action: Int32) {
    guard #available(macOS 12, *) else { return }
    DispatchQueue.main.async {
        let receiver = TrackpadReceiver.shared
        switch action {
        case 0: receiver.resumeIfEnabled()
        case 1: receiver.show()
        case -1: receiver.stop()
        default: break
        }
    }
}

@available(macOS 12, *)
private final class TrackpadReceiver: NSObject, ObservableObject, TrackpadRouting, NSWindowDelegate {
    static let shared = TrackpadReceiver()
    private let enabledKey = "trackpad.allowPairedDevice"
    private var window: NSWindow?
    private var indicator: NSStatusItem?
    private var timer: Timer?
    private var pointer = TrackpadPointer()
    private var present = false
    private var pairing = false
    lazy var host = TrackpadHost(self)
    @Published var message = ""
    @Published private(set) var trusted = false
    @Published private(set) var enabled = false

    let padID = "mac"
    // The complete Bonjour service name must fit in a 63-byte DNS label.
    let padName: String = {
        var title = ""
        for ch in Host.current().localizedName ?? "Mac" where !ch.isNewline {
            if title.utf8.count + String(ch).utf8.count > 35 { break }
            title.append(ch)
        }
        return title.isEmpty ? "Mac" : title
    }()
    var padUnlocked: Bool { TrackpadSession.unlocked && AXIsProcessTrusted() && enabled }
    var padSource: String? { present ? padID : nil }
    var padTarget: String? { present && padUnlocked ? padID : nil }
    var padOptions: [String] { padTarget.map { [$0] } ?? [] }
    func selectPad(_ id: String) {} // This receiver can control only its own Mac.
    func setPhonePresent(_ on: Bool) {
        present = on
        if on {
            pairing = false
            let item = NSStatusBar.system.statusItem(withLength:NSStatusItem.squareLength)
            item.button?.image = NSImage(systemSymbolName:"rectangle.and.hand.point.up.left",
                                       accessibilityDescription:localized("触控板已连接","Trackpad connected"))
            item.button?.target = self
            item.button?.action = #selector(show)
            indicator = item
        } else {
            RouteText.hidePreview()
            pointer.release()
            if let indicator { NSStatusBar.system.removeStatusItem(indicator) }
            indicator = nil
        }
    }
    func phoneInput(_ event: String) {
        guard present, enabled, trusted, event != "r" else { pointer.release(); RouteText.hidePreview(); return }
        if event.hasPrefix("pre ") { RouteText.preview(String(event.dropFirst(4))); return }
        pointer.apply(event)
    }
    func sendPadText(_ id: String, body: String, destination: String) {
        let delivered = destination == padTarget ? RouteText.insert(body) : .failed
        host.typed(id,result:delivered)
    }
    func resumeIfEnabled() {
        trusted = AXIsProcessTrusted()
        guard trusted, UserDefaults.standard.bool(forKey:enabledKey) else { return }
        host.start()
        if host.paired { enabled = true; monitor() }
    }
    @objc func show() {
        if window == nil {
            trusted = AXIsProcessTrusted()
            let panel = NSWindow(contentViewController:NSHostingController(
                rootView:ReceiverPanel(receiver:self,host:host)))
            panel.title = localized("触控板","Trackpad")
            panel.styleMask = [.titled,.closable]
            panel.isReleasedWhenClosed = false
            panel.delegate = self
            panel.center()
            window = panel
            monitor()
            if trusted && !host.connected && !host.paired { invite() }
        }
        window?.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
    }
    func authorize() {
        let key = kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String
        _ = AXIsProcessTrustedWithOptions([key:true] as CFDictionary)
        if let url = URL(string:"x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility") {
            NSWorkspace.shared.open(url)
        }
    }
    private func monitor() {
        guard timer == nil else { return }
        let refresh = Timer(timeInterval:0.6,repeats:true) { [weak self] _ in self?.refresh() }
        timer = refresh
        RunLoop.main.add(refresh,forMode:.common)
    }
    private func refresh() {
        let access = AXIsProcessTrusted()
        if trusted != access {
            trusted = access
            if !access { pause() }
            else if window != nil { invite() }
        }
        guard trusted else { return }
        if !TrackpadSession.unlocked {
            if host.connected || pairing { host.close(); pairing = false }
            return
        }
        host.changed()
        if !enabled && window == nil { stop() }
    }
    func windowWillClose(_ notification: Notification) {
        window = nil
        if !host.connected { host.close() }
        pairing = false
        if !host.paired && !host.connected { stop() }
    }
    func invite() {
        guard trusted, window != nil, !host.connected else { return }
        pairing = true
        message = ""
        enabled = true
        UserDefaults.standard.set(true,forKey:enabledKey)
        host.open()
    }
    func reconnect() {
        guard trusted else { return }
        enabled = true
        UserDefaults.standard.set(true,forKey:enabledKey)
        monitor()
        host.start()
    }
    func pause() {
        UserDefaults.standard.set(false,forKey:enabledKey)
        enabled = false
        pairing = false
        host.pause()
        if window == nil { stop() }
    }
    func forget() {
        host.forget(currentOnly:host.connected)
        if !host.paired { pause() }
    }
    func stop() {
        timer?.invalidate()
        timer = nil
        enabled = false
        pairing = false
        host.pause()
    }
}

@available(macOS 12, *)
private struct ReceiverPanel: View {
    @ObservedObject var receiver: TrackpadReceiver
    @ObservedObject var host: TrackpadHost
    var body: some View {
        VStack(spacing:16) {
            Label(host.computer,systemImage:"desktopcomputer").font(.title2.weight(.semibold))
            if !receiver.trusted {
                Text(localized("允许「辅助功能」，让配对的 iPhone 或 iPad 移动指针，并在当前输入框粘贴文字。",
                               "Allow Accessibility so a paired iPhone or iPad can move the pointer and paste text in a focused field."))
                Button(localized("打开系统设置","Open System Settings"),action:receiver.authorize).buttonStyle(.borderedProminent)
            } else if host.connected {
                Label(localized("触控板已连接","Trackpad connected"),systemImage:"checkmark.circle.fill")
                    .foregroundStyle(.green)
                Text(localized("手机或平板输入的文字会复制到此 Mac。有可编辑的光标时会自动粘贴。",
                               "Text is copied to this Mac and pasted when a text field has focus."))
                Button(localized("断开并暂停","Disconnect and Pause"),action:receiver.pause)
            } else if let code = host.code {
                Text(localized("请核对 iPhone 或 iPad 上的配对码","Compare the code on your iPhone or iPad"))
                Text(code).font(.system(size:36,weight:.medium,design:.rounded)).monospacedDigit().tracking(4)
                HStack {
                    Button(localized("拒绝","Decline"),action:receiver.pause)
                    Button(localized("允许连接","Allow"),action:host.accept).buttonStyle(.borderedProminent)
                }
            } else if !host.notice.isEmpty {
                Text(host.notice)
                Button(localized("重试","Try Again"),action:receiver.invite)
            } else if host.waiting {
                if let qr = host.qr {
                    Image(nsImage:qr).resizable().interpolation(.none)
                        .frame(width:174,height:174).padding(18).background(.white,in:RoundedRectangle(cornerRadius:12))
                        .accessibilityLabel(localized("一次性配对码","One-time pairing code"))
                }
                Text(localized("在同一 Wi-Fi 下，打开魔方根的「工具 → 触控板」，选择这台 Mac 或扫码。",
                               "On the same Wi-Fi, open Tools → Trackpad in CubeRoot. Select this Mac or scan the code."))
                Button(localized("取消","Cancel"),action:receiver.pause)
            } else if host.paired && receiver.enabled {
                Text(localized("已配对。打开 iPhone 或 iPad 上的触控板即可连接。",
                               "Paired. Open Trackpad on your iPhone or iPad to reconnect."))
                Button(localized("配对另一台设备","Pair Another Device"),action:receiver.invite)
                Button(localized("暂停连接","Pause Connections"),action:receiver.pause)
            } else {
                Button(host.paired ? localized("恢复连接","Resume Connections") : localized("配对设备","Pair Device")) {
                    if host.paired { receiver.reconnect() } else { receiver.invite() }
                }.buttonStyle(.borderedProminent)
            }
            if !receiver.message.isEmpty { Text(receiver.message).font(.callout).foregroundStyle(.secondary) }
            if host.paired {
                Button(host.connected ? localized("忘记此设备","Forget Device") : localized("忘记所有设备","Forget All Devices"),
                       role:.destructive,action:receiver.forget)
            }
        }
        .multilineTextAlignment(.center)
        .fixedSize(horizontal:false,vertical:true)
        .frame(width:318).padding(24)
    }
}

private struct TrackpadPointer {
    private var held = Set<Int>()
    private var last: CGPoint?
    private var moved = 0.0

    mutating func release() {
        for button in held { click(button,down:false,count:1) }
        held.removeAll()
        last = nil
    }
    private var location: CGPoint {
        if let last, !held.isEmpty || ProcessInfo.processInfo.systemUptime - moved < 0.08 { return last }
        return CGEvent(source:nil)?.location ?? .zero
    }
    private func click(_ button: Int, down: Bool, count: Int64) {
        let type: CGEventType = button == 0 ? (down ? .leftMouseDown : .leftMouseUp) : (down ? .rightMouseDown : .rightMouseUp)
        let event = CGEvent(mouseEventSource:nil,mouseType:type,mouseCursorPosition:location,
                            mouseButton:button == 0 ? .left : .right)
        event?.setIntegerValueField(.mouseEventClickState,value:count)
        event?.post(tap:.cghidEventTap)
    }
    mutating func apply(_ event: String) {
        let parts = event.split(separator:" ")
        guard parts.count >= 3, let x = Int(parts[1]), let y = Int(parts[2]) else { return }
        switch parts[0] {
        case "b":
            guard parts.count == 4, let clicks = Int64(parts[3]) else { return }
            let point = location
            click(x,down:y == 1,count:clicks)
            if y == 1 { last = point; held.insert(x) } else { held.remove(x) }
        case "w":
            CGEvent(scrollWheelEvent2Source:nil,units:.pixel,wheelCount:2,wheel1:Int32(y),wheel2:Int32(x),wheel3:0)?
                .post(tap:.cghidEventTap)
        case "m":
            var point = location
            point.x += CGFloat(x)
            point.y += CGFloat(y)
            let displays = NSScreen.screens.compactMap { screen -> CGRect? in
                guard let id = screen.deviceDescription[.init("NSScreenNumber")] as? UInt32 else { return nil }
                return CGDisplayBounds(id)
            }
            guard !displays.isEmpty else { return }
            if !displays.contains(where:{ $0.contains(point) }) {
                let options = displays.map { CGPoint(x:min(max(point.x,$0.minX),$0.maxX-1),y:min(max(point.y,$0.minY),$0.maxY-1)) }
                point = options.min { hypot($0.x-point.x,$0.y-point.y) < hypot($1.x-point.x,$1.y-point.y) } ?? point
            }
            let action: CGEventType = held.contains(0) ? .leftMouseDragged : held.contains(1) ? .rightMouseDragged : .mouseMoved
            let movement = CGEvent(mouseEventSource:nil,mouseType:action,mouseCursorPosition:point,
                                   mouseButton:action == .rightMouseDragged ? .right : .left)
            movement?.setIntegerValueField(.mouseEventDeltaX,value:Int64(x))
            movement?.setIntegerValueField(.mouseEventDeltaY,value:Int64(y))
            movement?.post(tap:.cghidEventTap)
            last = point
            moved = ProcessInfo.processInfo.systemUptime
        default: break
        }
    }
}
