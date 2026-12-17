import AppKit
import Carbon.HIToolbox

/// An unlocked, paired target always receives the clipboard. Never turn text
/// into keystrokes in a window whose focused editor we can't positively identify.
enum RouteText {
    private static func attribute(_ item: AXUIElement, _ name: String) -> CFTypeRef? {
        var result: CFTypeRef?
        guard AXUIElementCopyAttributeValue(item,name as CFString,&result) == .success else { return nil }
        return result
    }

    private static func writable(_ item: AXUIElement, _ name: String) -> Bool {
        var result = DarwinBoolean(false)
        return AXUIElementIsAttributeSettable(item,name as CFString,&result) == .success && result.boolValue
    }

    private static func focus(in app: AXUIElement) -> AXUIElement? {
        guard let current = attribute(app,kAXFocusedUIElementAttribute),
              CFGetTypeID(current) == AXUIElementGetTypeID() else { return nil }
        return (current as! AXUIElement)
    }

    private static func editable(_ item: AXUIElement) -> Bool {
        guard attribute(item,kAXEnabledAttribute) as? Bool != false,
              attribute(item,kAXFocusedAttribute) as? Bool != false,
              attribute(item,kAXSubroleAttribute) as? String != kAXSecureTextFieldSubrole,
              attribute(item,"AXProtectedContent") as? Bool != true,
              let role = attribute(item,kAXRoleAttribute) as? String else { return false }
        let text = [kAXTextFieldRole,kAXTextAreaRole,kAXComboBoxRole].contains(role)
        let editor = attribute(item,"AXEditable") as? Bool
        guard editor != false, text || editor == true else { return false }
        // Read-only documents can also expose a selection. A selection or
        // an enabled Paste menu alone isn't evidence of a text insertion point.
        return editor == true || writable(item,kAXSelectedTextAttribute) || writable(item,kAXValueAttribute)
    }

    // Never put the unfinished reading in the document or pasteboard.
    private static var bubble: NSPanel?
    private static var expiry: Timer?

    static func hidePreview() {
        expiry?.invalidate()
        expiry = nil
        bubble?.orderOut(nil)
        bubble = nil
    }

    private static func insertionPoint(_ field: AXUIElement) -> NSPoint {
        var bounds: CFTypeRef?
        var rect = CGRect.zero
        if let selection = attribute(field,kAXSelectedTextRangeAttribute),
           AXUIElementCopyParameterizedAttributeValue(field,kAXBoundsForRangeParameterizedAttribute as CFString,selection,&bounds) == .success,
           let bounds, CFGetTypeID(bounds) == AXValueGetTypeID(),
           AXValueGetValue(bounds as! AXValue,.cgRect,&rect), rect.height > 0,
           let top = NSScreen.screens.first?.frame.maxY {
            return NSPoint(x:rect.minX,y:top-rect.maxY)
        }
        return NSEvent.mouseLocation
    }

    static func preview(_ data: String) {
        guard let text = TrackpadText.decode(data), TrackpadSpelling.valid(text),
              AXIsProcessTrusted(), !IsSecureEventInputEnabled(),
              let app = NSWorkspace.shared.frontmostApplication else { hidePreview(); return }
        let root = AXUIElementCreateApplication(app.processIdentifier)
        AXUIElementSetMessagingTimeout(root,0.08)
        guard let field = focus(in:root), editable(field), app.isActive else { hidePreview(); return }
        let point = insertionPoint(field)
        guard let screen = NSScreen.screens.first(where: { $0.frame.contains(point) }) else { hidePreview(); return }
        let label = NSTextField(labelWithString:text)
        label.font = .systemFont(ofSize:16,weight:.medium)
        label.lineBreakMode = .byTruncatingHead
        label.sizeToFit()
        let width = min(360,ceil(label.frame.width)+24)
        let area = screen.visibleFrame.insetBy(dx:6,dy:6)
        let x = max(area.minX,min(point.x-6,area.maxX-width))
        let y = min(area.maxY-34,point.y-40 < area.minY ? point.y+26 : point.y-40)
        let frame = NSRect(x:x,y:y,width:width,height:34)
        let panel = bubble ?? NSPanel(contentRect:frame,styleMask:[.borderless,.nonactivatingPanel],backing:.buffered,defer:false)
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = true
        panel.hidesOnDeactivate = false
        panel.ignoresMouseEvents = true
        panel.level = .popUpMenu
        panel.collectionBehavior = [.canJoinAllSpaces,.fullScreenAuxiliary,.ignoresCycle]
        panel.sharingType = .none
        panel.setFrame(frame,display:false)
        let surface = NSVisualEffectView(frame:NSRect(origin:.zero,size:frame.size))
        surface.state = .active
        surface.material = .popover
        surface.wantsLayer = true
        surface.layer?.cornerRadius = 9
        surface.layer?.masksToBounds = true
        label.frame = NSRect(x:12,y:7,width:width-24,height:21)
        surface.addSubview(label)
        panel.contentView = surface
        bubble = panel
        panel.orderFrontRegardless()
        expiry?.invalidate()
        let until = Date().addingTimeInterval(6)
        expiry = Timer.scheduledTimer(withTimeInterval:0.25,repeats:true) { _ in
            if Date() >= until || !app.isActive || IsSecureEventInputEnabled() ||
                focus(in:root).map({ CFEqual(field,$0) }) != true { hidePreview() }
        }
    }

    static func insert(_ body: String) -> TrackpadText.Result {
        hidePreview()
        guard let value = TrackpadText.decode(body) else { return .failed }
        let app = NSWorkspace.shared.frontmostApplication
        let clipboard = NSPasteboard.general
        clipboard.prepareForNewContents(with:.currentHostOnly)
        guard clipboard.setString(value,forType:.string) else { return .failed }
        let generation = clipboard.changeCount
        guard AXIsProcessTrusted(), !IsSecureEventInputEnabled(),
              let app, app.isActive, app.processIdentifier > 0 else { return .copied }
        let pid = app.processIdentifier
        let root = AXUIElementCreateApplication(pid)
        AXUIElementSetMessagingTimeout(root,0.15)
        guard let editor = focus(in:root), editable(editor),
              let down = CGEvent(keyboardEventSource:nil,virtualKey:CGKeyCode(kVK_ANSI_V),keyDown:true),
              let up = CGEvent(keyboardEventSource:nil,virtualKey:CGKeyCode(kVK_ANSI_V),keyDown:false),
              let current = focus(in:root), CFEqual(editor,current), app.isActive,
              clipboard.changeCount == generation, !IsSecureEventInputEnabled() else { return .copied }
        for event in [down,up] {
            event.flags = .maskCommand
            event.postToPid(pid)
        }
        // Dispatch is final. Missing acknowledgements must never replay a paste.
        return .pasted
    }
}
