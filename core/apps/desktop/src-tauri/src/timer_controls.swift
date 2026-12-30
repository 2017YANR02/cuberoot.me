import AppKit
import WebKit

@_cdecl("cuberoot_install_timer_controls")
@MainActor public func installTimerControls(_ pointer: UnsafeMutableRawPointer) {
    guard #available(macOS 11, *) else { return }
    let web = Unmanaged<WKWebView>.fromOpaque(pointer).takeUnretainedValue()
    web.configuration.userContentController.addScriptMessageHandler(
        TimerControls(), contentWorld: .page, name: "cubeRootTimer")
    VideoFilePicker.install(web.configuration.userContentController)
}

// The embedded workspace owns the video input. Activate its own file chooser
// once after a menu selection, without exposing the timer bridge to subframes
// or passing video URLs or file contents through the desktop process.
@available(macOS 11, *)
@MainActor private final class VideoFilePicker: NSObject, WKScriptMessageHandler {
    private static let world = WKContentWorld.world(name: "CubeRootVideoSource")
    static func install(_ controller: WKUserContentController) {
        let source = """
        (() => {
          if (window === top || location.origin !== 'https://cuberoot.me' ||
              !['/zh/timer', '/en/timer'].includes(location.pathname) ||
              location.search !== '?video=review' ||
              new URLSearchParams(location.hash.slice(1)).get('chooseVideo') !== '1') return;
          const observer = new MutationObserver(ready);
          function ready() {
            if (!document.querySelector('.timer-video-review input[type=file]')) return;
            observer.disconnect();
            window.webkit.messageHandlers.reviewFile.postMessage('ready');
          }
          observer.observe(document, {childList:true, subtree:true});
          ready();
        })();
        """
        controller.add(VideoFilePicker(), contentWorld: world, name: "reviewFile")
        controller.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentEnd, forMainFrameOnly: false, in: world))
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        let origin = message.frameInfo.securityOrigin
        guard !message.frameInfo.isMainFrame, origin.protocol == "https", origin.host == "cuberoot.me",
              let web = message.webView, let page = web.url,
              (page.scheme == "tauri" && page.host == "localhost") ||
              (page.scheme == "http" && page.host == "127.0.0.1" && page.port == 1420) else { return }
        web.callAsyncJavaScript("""
            const root = document.querySelector('.timer-video-review');
            const input = root?.querySelector('input[type=file]');
            if (!input) return;
            input.addEventListener('cancel', () => parent.postMessage({type:'cuberoot:video-review:file-cancel'}, '*'), {once:true});
            const button = root.querySelector('.review-capture-options .timer-video-source-action');
            if (button) button.click();
            else input.click();
            """, arguments: [:], in: message.frameInfo, in: Self.world, completionHandler: nil)
    }
}

private struct Anchor: Decodable {
    let x, y, width, height: CGFloat
    @MainActor func frame(_ web: WKWebView, _ viewportHeight: CGFloat) -> NSRect {
        // As in CRNavigationFrame, WKWebView can extend under the title bar.
        let bottom = viewportHeight - y - height
        return NSRect(x: x, y: web.isFlipped ? web.bounds.height - bottom - height : bottom,
                      width: width, height: height)
    }
}

private struct ToolbarItem: Decodable {
    let key: Int
    let title, label: String
    let svg: String?
    let size: CGFloat
    let tint: [CGFloat]
    let disabled, expanded: Bool
    let frame: Anchor
}

private struct Choice: Decodable {
    let id, label: String
    let accessibilityLabel, iconClass, textLabel, group: String?
    let colors: [String]?
    let disabled, checked: Bool?
    let children: [Choice]?
    var title: String { textLabel.map { $0 + "  " + label } ?? label }
}
private struct Group: Decodable { let label: String; let items: [Choice] }
private struct Order: Decodable { let label, apply: String; let min, max, value: Int }
private struct Field: Decodable {
    let id, value: String
    let caption, ariaLabel: String?
    let options: [Choice]
    let colors: [String]?
    let disabled: Bool?
}
private struct Row: Decodable {
    struct Action: Decodable { let id, label: String; let primary, disabled: Bool }
    struct Help: Decodable { let text, label: String }
    let kind: String
    let fields: [Field]?
    let value, values: [Int]?
    let preview: Bool?
    let text, ariaLabel, close: String?
    let help: Help?
    let actions: [Action]?
}
private struct Message: Decodable {
    enum Kind: String, Decodable { case toolbar, menu, difficulty, competition, dismiss }
    let kind: Kind
    let viewportHeight: CGFloat
    let dark, disabled: Bool?
    let items: [ToolbarItem]?
    let groups: [Group]?
    let selected, session: String?
    let orderInput: Order?
    let icons: [String:String]?
    let rows: [Row]?
    let competition: Competition?
}

private final class FlippedContent: NSView {
    override var isFlipped: Bool { true }
}

@available(macOS 11, *)
@MainActor private final class TimerControls: NSObject, WKScriptMessageHandlerWithReply, NSPopoverDelegate, NSTextFieldDelegate {
    private weak var web: WKWebView?
    private var buttons = [Int:NSButton]()
    private var panel: NSPopover?
    private var selection: ((String?) -> Void)?
    private var order: Order?
    private var orderField: NSTextField?
    private var applyButton: NSButton?
    private var stepper: NSStepper?
    private var session: String?
    private var browser: CompetitionBrowser?
    private var rangeValues = [Int]()
    private var sliders = [NSSlider]()
    private var rangeLabel: NSTextField?
    private var preview = false

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler reply: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, let web = message.webView, let parent = web.superview,
              let raw = message.body as? String else { reply(nil, "Invalid timer host"); return }
        let origin = message.frameInfo.securityOrigin
        guard (origin.protocol == "tauri" && origin.host == "localhost") ||
              (origin.protocol == "http" && origin.host == "127.0.0.1" && origin.port == 1420) else {
            reply(nil, "Invalid timer origin"); return
        }
        self.web = web
        let data = Data(raw.utf8)
        do {
            let decoder = JSONDecoder()
            let state = try decoder.decode(Message.self, from: data)
            let appearance = NSAppearance(named: state.dark == true ? .darkAqua : .aqua)
            switch state.kind {
            case .toolbar:
                updateButtons(state.items ?? [], web: web, parent: parent, height: state.viewportHeight, appearance: appearance)
            case .dismiss:
                if state.session == session { session = nil; panel?.close() }
            case .menu, .difficulty, .competition:
                let rect = try decoder.decode(Anchor.self, from: data).frame(web, state.viewportHeight)
                guard web.window != nil, !rect.isEmpty else { reply(nil, "No timer anchor"); return }
                if let config = state.competition, state.kind == .competition, let id = state.session {
                    if session != id { panel?.close() }
                    session = id
                    let view = browser ?? CompetitionBrowser(width: min(424, max(292, web.bounds.width - 42))) { [weak self] command, value in
                        self?.notify(command, ["value": value])
                    }
                    browser = view
                    view.update(config)
                    if panel?.isShown != true { show(view, in: web, at: rect, appearance: appearance) }
                    else { panel?.contentSize = view.frame.size; panel?.positioningRect = rect }
                } else if state.kind == .difficulty, let id = state.session {
                    if session != id { panel?.close() }
                    session = id
                    show(difficulty(state), in: web, at: rect, appearance: appearance)
                } else if let groups = state.groups, selection == nil {
                    selection = { reply($0 ?? NSNull(), nil) }
                    if let input = state.orderInput, input.min <= input.max {
                        show(projects(groups, state, input), in: web, at: rect, appearance: appearance)
                    } else {
                        let menu = NSMenu()
                        menu.autoenablesItems = false
                        for group in groups {
                            if !menu.items.isEmpty { menu.addItem(.separator()) }
                            heading(group.label, in: menu)
                            populate(menu, choices: group.items, selected: state.selected, icons: state.icons)
                        }
                        // Let WebKit finish dispatching the button before AppKit
                        // starts the menu's nested tracking loop.
                        DispatchQueue.main.async { [self] in
                            guard web.window != nil else { finish(nil); return }
                            let point = NSPoint(x: rect.minX, y: web.isFlipped ? rect.maxY : rect.minY)
                            let selected = menu.popUp(positioning: nil, at: point, in: web)
                            if !selected { finish(nil) }
                        }
                    }
                    return
                }
            }
            reply(NSNull(), nil)
        } catch { reply(nil, String(describing: error)) }
    }

    private func updateButtons(_ items: [ToolbarItem], web: WKWebView, parent: NSView, height: CGFloat, appearance: NSAppearance?) {
        let current = Set(items.map(\.key))
        for key in buttons.keys where !current.contains(key) { buttons.removeValue(forKey: key)?.removeFromSuperview() }
        for item in items {
            let button = buttons[item.key] ?? NSButton(title: "", target: self, action: #selector(press))
            if button.superview !== parent {
                parent.addSubview(button, positioned: .above, relativeTo: web)
                buttons[item.key] = button
            }
            button.tag = item.key
            button.appearance = appearance
            button.isBordered = false
            button.title = item.title
            button.font = .systemFont(ofSize: item.size)
            button.image = item.svg.flatMap { image($0, size: 20) }
            button.imagePosition = button.image == nil ? .noImage : item.title.isEmpty ? .imageOnly : .imageLeading
            if item.tint.count == 4 {
                let c = item.tint.map { $0 / 255 }
                button.contentTintColor = NSColor(srgbRed: c[0], green: c[1], blue: c[2], alpha: c[3])
            }
            button.setAccessibilityLabel(item.label)
            button.setAccessibilityExpanded(item.expanded)
            button.toolTip = item.label
            button.isEnabled = !item.disabled
            button.frame = web.convert(item.frame.frame(web, height), to: parent)
        }
    }

    @objc private func press(_ sender: NSButton) {
        guard sender.isEnabled, buttons[sender.tag] === sender else { return }
        web?.callAsyncJavaScript("window.dispatchEvent(new CustomEvent('cuberoot:timer-control', {detail:key}))",
                                 arguments: ["key":sender.tag], in: nil, in: .page, completionHandler: nil)
    }

    private func image(_ svg: String, size: CGFloat) -> NSImage? {
        guard let icon = NSImage(data: Data(svg.utf8)) else { return nil }
        icon.size = NSSize(width: size, height: size)
        icon.isTemplate = true
        return icon
    }

    private func icon(_ item: Choice, _ icons: [String:String]?) -> NSImage? {
        if let key = item.iconClass {
            if let svg = icons?[key] { return image(svg, size: 17) }
            let symbols = ["device-smart-cube":"cube", "device-smart-timer":"timer", "device-stackmat":"mic", "device-fake-cube":"shippingbox"]
            if let name = symbols[key] { return NSImage(systemSymbolName: name, accessibilityDescription: nil) }
        }
        guard let colors = item.colors, !colors.isEmpty else { return nil }
        return NSImage(size: NSSize(width: CGFloat(colors.count) * 12, height: 14), flipped: false) { _ in
            for (index, hex) in colors.enumerated() {
                guard let n = UInt32(hex.dropFirst(), radix: 16) else { continue }
                NSColor(srgbRed: CGFloat(n >> 16) / 255, green: CGFloat(n >> 8 & 255) / 255,
                        blue: CGFloat(n & 255) / 255, alpha: 1).setFill()
                let dot = NSBezierPath(ovalIn: NSRect(x: index * 12 + 1, y: 2, width: 10, height: 10))
                dot.fill()
                NSColor.separatorColor.setStroke()
                dot.stroke()
            }
            return true
        }
    }

    private func heading(_ label: String, in menu: NSMenu) {
        guard !label.isEmpty else { return }
        if #available(macOS 14, *) { menu.addItem(.sectionHeader(title: label)) }
        else { menu.addItem(withTitle: label, action: nil, keyEquivalent: "").isEnabled = false }
    }

    private func populate(_ menu: NSMenu, choices: [Choice], selected: String?, icons: [String:String]? = nil, field: String? = nil) {
        menu.autoenablesItems = false
        var lastGroup: String?
        for choice in choices {
            if let group = choice.group, group != lastGroup { heading(group, in: menu); lastGroup = group }
            let item = menu.addItem(withTitle: choice.title, action: #selector(choose), keyEquivalent: "")
            item.target = self
            item.representedObject = MenuAction(id: choice.id, field: field)
            item.setAccessibilityLabel(choice.accessibilityLabel ?? choice.label)
            item.isEnabled = choice.disabled != true
            item.image = icon(choice, icons)
            item.state = (choice.checked ?? (choice.id == selected)) ? .on : .off
            if let children = choice.children, !children.isEmpty {
                let sub = NSMenu(title: choice.label)
                populate(sub, choices: children, selected: selected, icons: icons, field: field)
                item.submenu = sub
            }
        }
    }

    private struct MenuAction {
        let id: String
        let field: String?
    }

    @objc private func choose(_ sender: NSMenuItem) {
        guard sender.isEnabled, let action = sender.representedObject as? MenuAction else { return }
        if let field = action.field { notify("field", ["field": field, "value": action.id]) }
        else { finish(action.id) }
    }

    private func finish(_ value: String?) {
        let done = selection
        selection = nil
        done?(value)
    }

    private func show(_ view: NSView, in web: WKWebView, at rect: NSRect, appearance: NSAppearance?) {
        let popover = panel ?? NSPopover()
        popover.animates = false
        popover.behavior = .transient
        popover.delegate = self
        popover.appearance = appearance
        let controller = popover.contentViewController ?? NSViewController()
        controller.view = view
        popover.contentViewController = controller
        popover.contentSize = view.frame.size
        panel = popover
        if popover.isShown { popover.positioningRect = rect }
        else { popover.show(relativeTo: rect, of: web, preferredEdge: web.isFlipped ? .maxY : .minY) }
    }

    func popoverDidClose(_ notification: Notification) {
        guard notification.object as? NSPopover === panel else { return }
        panel = nil
        order = nil
        orderField = nil
        applyButton = nil
        stepper = nil
        finish(nil)
        notify("cancel")
        browser = nil
        session = nil
    }

    private func projects(_ groups: [Group], _ state: Message, _ input: Order) -> NSView {
        let width = min(378, max(300, (web?.bounds.width ?? 420) - 36))
        let height = min(538, max(200, (web?.bounds.height ?? 720) - 160))
        let root = NSView(frame: NSRect(x: 0, y: 0, width: width, height: height))
        order = input
        let field = NSTextField(string: String(input.value))
        field.alignment = .center
        field.setAccessibilityLabel(input.label)
        field.delegate = self
        // Losing focus (including Escape and click-away) is not a commit.
        field.cell?.sendsActionOnEndEditing = false
        field.widthAnchor.constraint(equalToConstant: 52).isActive = true
        orderField = field
        let step = NSStepper()
        step.minValue = Double(input.min)
        step.maxValue = Double(input.max)
        step.integerValue = input.value
        step.valueWraps = false
        step.target = self
        step.action = #selector(stepOrder)
        step.setAccessibilityLabel(input.label)
        stepper = step
        let apply = NSButton(image: NSImage(systemSymbolName: "checkmark", accessibilityDescription: input.apply)!,
                             target: self, action: #selector(applyOrder))
        apply.keyEquivalent = "\r"
        apply.toolTip = input.apply
        apply.setAccessibilityLabel(input.apply)
        applyButton = apply
        let bounds = NSTextField(labelWithString: "\(input.min)–\(input.max)")
        bounds.textColor = .secondaryLabelColor
        bounds.font = .systemFont(ofSize: 12)
        let header = NSStackView(views: [NSTextField(labelWithString: input.label), bounds, NSView(), field, step, apply])
        header.spacing = 6
        header.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(header)
        NSLayoutConstraint.activate([
            header.leadingAnchor.constraint(equalTo: root.leadingAnchor, constant: 14),
            header.trailingAnchor.constraint(equalTo: root.trailingAnchor, constant: -14),
            header.topAnchor.constraint(equalTo: root.topAnchor, constant: 6),
            header.heightAnchor.constraint(equalToConstant: 40)
        ])
        let line = NSBox()
        line.boxType = .separator
        line.frame = NSRect(x: 12, y: height - 53, width: width - 24, height: 1)
        root.addSubview(line)

        let scroll = NSScrollView(frame: NSRect(x: 0, y: 4, width: width, height: height - 58))
        scroll.drawsBackground = false
        scroll.hasVerticalScroller = true
        let list = FlippedContent()
        let columns = 2
        let cell = floor((scroll.contentSize.width - 20) / CGFloat(columns))
        var y: CGFloat = 0
        var current: NSButton?
        for group in groups where !group.items.isEmpty {
            if !group.label.isEmpty {
                let label = NSTextField(labelWithString: group.label)
                label.font = .systemFont(ofSize: 12, weight: .semibold)
                label.textColor = .secondaryLabelColor
                label.frame = NSRect(x: 16, y: y + 10, width: width - 32, height: 18)
                list.addSubview(label)
                y += 30
            }
            for (i, item) in group.items.enumerated() {
                let b = NSButton(title: item.title, target: self, action: #selector(chooseProject))
                b.identifier = NSUserInterfaceItemIdentifier(item.id)
                b.setButtonType(.pushOnPushOff)
                b.bezelStyle = .accessoryBar
                b.showsBorderOnlyWhileMouseInside = item.id != state.selected
                b.setAccessibilityRole(.radioButton)
                b.controlSize = .large
                b.alignment = .left
                b.image = icon(item, state.icons)
                if b.image != nil { b.imagePosition = .imageLeading }
                b.isEnabled = item.disabled != true
                if let children = item.children, !children.isEmpty {
                    let menu = NSMenu()
                    populate(menu, choices: children, selected: state.selected, icons: state.icons)
                    b.menu = menu
                }
                b.setAccessibilityLabel(item.accessibilityLabel ?? item.label)
                b.toolTip = item.label
                b.lineBreakMode = .byTruncatingTail
                b.frame = NSRect(x: 8 + CGFloat(i % columns) * cell, y: y, width: cell - 2, height: 34)
                if item.id == state.selected { b.state = .on; current = b }
                list.addSubview(b)
                if i % columns == columns - 1 || i == group.items.count - 1 { y += 36 }
            }
        }
        list.frame = NSRect(x: 0, y: 0, width: scroll.contentSize.width, height: y + 6)
        scroll.documentView = list
        root.addSubview(scroll)
        if let current { current.scrollToVisible(current.bounds) }
        return root
    }

    @objc private func chooseProject(_ button: NSButton) {
        guard button.isEnabled, let id = button.identifier?.rawValue else { return }
        if let menu = button.menu {
            menu.popUp(positioning: nil, at: NSPoint(x: button.bounds.maxX, y: 0), in: button)
            if selection != nil { button.state = .off; return }
        } else { finish(id) }
        panel?.close()
    }
    private var validOrder: Int? {
        guard let input = order, let text = orderField?.stringValue, !text.isEmpty,
              text.allSatisfy({ $0.isASCII && $0.isNumber }), let n = Int(text),
              (input.min...input.max).contains(n) else { return nil }
        return n
    }
    func controlTextDidChange(_ obj: Notification) {
        applyButton?.isEnabled = validOrder != nil
        if let n = validOrder { stepper?.integerValue = n }
    }
    @objc private func stepOrder(_ sender: NSStepper) {
        orderField?.integerValue = sender.integerValue
        applyButton?.isEnabled = true
    }
    @objc private func applyOrder() {
        guard let n = validOrder else { NSSound.beep(); return }
        finish("nxn\(n)")
        panel?.close()
    }

    private func notify(_ action: String, _ extra: [String:Any] = [:]) {
        guard let session else { return }
        var event = extra
        event["action"] = action
        event["session"] = session
        let name = browser == nil ? "cuberoot:timer-difficulty" : "cuberoot:timer-competition"
        if browser == nil, let range = interval { event["lo"] = range.0; event["hi"] = range.1 }
        web?.callAsyncJavaScript("window.dispatchEvent(new CustomEvent(name, {detail:event}))",
                                 arguments: ["event": event, "name": name], in: nil, in: .page, completionHandler: nil)
    }

    private var interval: (Int, Int)? {
        guard sliders.count == 2, !rangeValues.isEmpty else { return nil }
        let values = sliders.map { rangeValues[$0.integerValue] }.sorted()
        return (values[0], values[1])
    }
    @objc private func slide() {
        if let (lo,hi) = interval { rangeLabel?.stringValue = "\(lo)–\(hi)" }
        if preview { notify("preview") }
    }
    @objc private func act(_ sender: NSButton) {
        notify(sender.identifier?.rawValue ?? "cancel")
        session = nil
        panel?.close()
    }

    private func difficulty(_ state: Message) -> NSView {
        let width = min(342, max(280, (web?.bounds.width ?? 400) - 66))
        let root = FlippedContent()
        var y: CGFloat = 14
        func row(_ view: NSView, height: CGFloat = 30) {
            view.translatesAutoresizingMaskIntoConstraints = false
            root.addSubview(view)
            NSLayoutConstraint.activate([
                view.leadingAnchor.constraint(equalTo: root.leadingAnchor, constant: 16),
                view.topAnchor.constraint(equalTo: root.topAnchor, constant: y),
                view.widthAnchor.constraint(equalToConstant: width),
                view.heightAnchor.constraint(equalToConstant: height)
            ])
            y += height + 8
        }
        sliders = []
        rangeLabel = nil
        let enabled = state.disabled != true
        for entry in state.rows ?? [] {
            switch entry.kind {
            case "fields":
                let close = NSButton(image: NSImage(systemSymbolName:"xmark", accessibilityDescription:entry.close)!,
                                     target: self, action: #selector(act))
                close.keyEquivalent = "\u{1b}"
                close.setAccessibilityLabel(entry.close)
                close.isBordered = false
                for (index, field) in (entry.fields ?? []).enumerated() {
                    let button = NSButton(title: field.caption ?? field.options.first { $0.id == field.value }?.label ?? field.value,
                                          target: self, action: #selector(openField))
                    button.bezelStyle = .push
                    button.image = field.options.first { $0.id == field.value }.flatMap { icon($0, nil) }
                    if button.image != nil { button.imagePosition = .imageLeading }
                    button.lineBreakMode = .byTruncatingTail
                    button.setAccessibilityLabel(field.ariaLabel ?? button.title)
                    button.isEnabled = enabled && field.disabled != true
                    let menu = NSMenu()
                    populate(menu, choices: field.options, selected: field.value, field: field.id)
                    button.menu = menu
                    let controls = NSStackView(views: index == 0 ? [button,close] : [button])
                    controls.distribution = .fill
                    button.setContentHuggingPriority(.defaultLow, for: .horizontal)
                    button.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
                    row(controls)
                }
                if entry.fields?.isEmpty != false { row(NSStackView(views: [NSView(),close])) }
            case "range":
                guard let values = entry.values, !values.isEmpty, let endpoints = entry.value, endpoints.count == 2 else { continue }
                rangeValues = values
                preview = entry.preview == true
                let summary = NSTextField(labelWithString: "\(endpoints[0])–\(endpoints[1])")
                rangeLabel = summary
                row(NSStackView(views: [NSTextField(labelWithString: entry.ariaLabel ?? ""), NSView(), summary]), height: 20)
                for endpoint in endpoints {
                    let slider = NSSlider(value: Double(values.firstIndex(of: endpoint) ?? 0), minValue: 0,
                                          maxValue: Double(max(1, values.count - 1)), target: self, action: #selector(slide))
                    slider.numberOfTickMarks = values.count
                    slider.allowsTickMarkValuesOnly = true
                    slider.isEnabled = enabled && values.count > 1
                    slider.setAccessibilityLabel(entry.ariaLabel)
                    slider.isContinuous = true
                    sliders.append(slider)
                    row(slider)
                }
            case "notice":
                let label = NSTextField(wrappingLabelWithString: entry.text ?? "")
                label.preferredMaxLayoutWidth = width
                row(label, height: label.fittingSize.height)
                if let help = entry.help {
                    let info = NSButton(title: help.label, target: self, action: #selector(explain))
                    info.toolTip = help.text
                    row(info)
                }
            case "actions":
                let buttons = (entry.actions ?? []).map { action in
                    let button = NSButton(title: action.label, target: self, action: #selector(act))
                    button.identifier = NSUserInterfaceItemIdentifier(action.id)
                    button.isEnabled = enabled && !action.disabled
                    if action.primary { button.keyEquivalent = "\r" }
                    return button
                }
                let stack = NSStackView(views: buttons)
                stack.distribution = .fillEqually
                row(stack)
            default: break
            }
        }
        root.frame = NSRect(x: 0, y: 0, width: width + 32, height: y + 6)
        return root
    }

    @objc private func openField(_ sender: NSButton) {
        sender.menu?.popUp(positioning: nil, at: NSPoint(x: 0, y: sender.isFlipped ? sender.bounds.height : 0), in: sender)
    }
    @objc private func explain(_ sender: NSButton) {
        guard let text = sender.toolTip else { return }
        let info = NSPopover()
        let label = NSTextField(wrappingLabelWithString: text)
        label.preferredMaxLayoutWidth = 260
        let content = NSView(frame: NSRect(x: 0, y: 0, width: 288, height: label.fittingSize.height + 28))
        label.frame = content.bounds.insetBy(dx: 14, dy: 14)
        content.addSubview(label)
        info.contentViewController = NSViewController()
        info.contentViewController?.view = content
        info.behavior = .transient
        info.show(relativeTo: sender.bounds, of: sender, preferredEdge: .maxY)
    }
}

private struct Competition: Decodable {
    struct Match: Decodable { let id, label, detail, country: String }
    let query, placeholder, clear: String
    let chosen, status, retry: String?
    let fields: [Field]
    let matches: [Match]
    let more: Bool
}

// Keep AppKit's field editor and marked text alive while the shared competition
// index is filtering, loading more rows, or resolving the selected round.
@available(macOS 11, *)
@MainActor private final class CompetitionBrowser: NSView, NSTableViewDataSource, NSTableViewDelegate, NSSearchFieldDelegate {
    override var isFlipped: Bool { true }
    private let dispatch: (String, String) -> Void
    private let search = NSSearchField()
    private let table = NSTableView()
    private let scroll = NSScrollView()
    private let status = NSTextField(labelWithString: "")
    private let name = NSTextField(labelWithString: "")
    private let clear = NSButton()
    private let retry = NSButton()
    private var fields = [NSPopUpButton]()
    private var config: Competition?
    private var loadingMore = false

    init(width: CGFloat, dispatch: @escaping (String, String) -> Void) {
        self.dispatch = dispatch
        super.init(frame: NSRect(x: 0, y: 0, width: width, height: 452))
        for i in 0..<2 {
            let button = NSPopUpButton(frame: NSRect(x: 12 + CGFloat(i) * (width / 2 - 8), y: 12,
                                                       width: width / 2 - 16, height: 30), pullsDown: false)
            button.target = self
            button.action = #selector(selectField)
            button.tag = i
            fields.append(button)
            addSubview(button)
        }
        search.frame = NSRect(x: 14, y: 50, width: width - 28, height: 26)
        search.delegate = self
        search.target = self
        search.action = #selector(submit)
        search.sendsSearchStringImmediately = false
        name.frame = NSRect(x: 14, y: 16, width: width - 65, height: 22)
        name.font = .systemFont(ofSize: 14, weight: .medium)
        name.lineBreakMode = .byTruncatingTail
        clear.frame = NSRect(x: width - 42, y: 11, width: 30, height: 30)
        clear.isBordered = false
        clear.image = NSImage(systemSymbolName: "xmark.circle.fill", accessibilityDescription: nil)
        clear.target = self
        clear.action = #selector(reset)
        retry.bezelStyle = .rounded
        retry.target = self
        retry.action = #selector(reload)
        status.textColor = .secondaryLabelColor
        status.lineBreakMode = .byTruncatingTail
        scroll.frame = NSRect(x: 8, y: 86, width: width - 16, height: 356)
        scroll.hasVerticalScroller = true
        scroll.drawsBackground = false
        let column = NSTableColumn(identifier: .init("competition"))
        column.width = width - 24
        column.resizingMask = .autoresizingMask
        table.addTableColumn(column)
        table.headerView = nil
        table.backgroundColor = .clear
        table.rowHeight = 38
        table.delegate = self
        table.dataSource = self
        table.target = self
        table.action = #selector(pick)
        scroll.documentView = table
        [search, name, clear, scroll, status, retry].forEach { addSubview($0) }
        scroll.contentView.postsBoundsChangedNotifications = true
        NotificationCenter.default.addObserver(self, selector: #selector(scrolled), name: NSView.boundsDidChangeNotification, object: scroll.contentView)
    }
    required init?(coder: NSCoder) { fatalError() }

    func update(_ state: Competition) {
        let previous = config
        config = state
        let selected = state.chosen != nil
        search.isHidden = selected
        scroll.isHidden = selected || state.matches.isEmpty
        name.isHidden = !selected
        clear.isHidden = !selected
        clear.setAccessibilityLabel(state.clear)
        clear.toolTip = state.clear
        name.stringValue = state.chosen ?? ""
        name.toolTip = state.chosen
        search.placeholderString = state.placeholder
        search.setAccessibilityLabel(state.placeholder)
        if search.currentEditor() == nil { search.stringValue = state.query }
        for (i, button) in fields.enumerated() {
            button.isHidden = i >= state.fields.count
            guard !button.isHidden else { continue }
            let field = state.fields[i]
            button.setAccessibilityLabel(field.caption)
            button.setFrameOrigin(NSPoint(x: button.frame.minX, y: selected ? 48 : 12))
            button.removeAllItems()
            for option in field.options {
                let title = selected ? (field.caption ?? field.id) + "  " + option.label : option.label
                let item = NSMenuItem(title: title, action: nil, keyEquivalent: "")
                item.representedObject = option.id
                button.menu?.addItem(item)
                if option.id == field.value { button.select(item) }
            }
            button.isEnabled = field.options.count > 1
            button.toolTip = field.caption
        }
        let y: CGFloat = selected && state.fields.isEmpty ? 50 : 88
        let extra: CGFloat = state.status == nil ? 0 : 30
        status.frame = NSRect(x: 14, y: y, width: frame.width - 110, height: 23)
        status.stringValue = state.status ?? ""
        retry.isHidden = state.retry == nil
        retry.title = state.retry ?? ""
        retry.frame = NSRect(x: frame.width - 96, y: y - 6, width: 84, height: 32)
        setFrameSize(NSSize(width: frame.width, height: selected ? y + extra : 452))
        if previous?.query != state.query || previous?.matches.first?.id != state.matches.first?.id {
            scroll.contentView.scroll(to: .zero)
        }
        table.reloadData()
        loadingMore = false
        if !selected && previous?.chosen != nil { window?.makeFirstResponder(search) }
    }

    func numberOfRows(in tableView: NSTableView) -> Int { config?.matches.count ?? 0 }
    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        guard let config, config.matches.indices.contains(row) else { return nil }
        let match = config.matches[row]
        let flag = match.country.uppercased().unicodeScalars.compactMap { scalar -> String? in
            guard (65...90).contains(scalar.value), let symbol = UnicodeScalar(scalar.value + 127397) else { return nil }
            return String(symbol)
        }.joined()
        let cell = NSTextField(labelWithString: "")
        let label = NSMutableAttributedString(string: flag + "  " + match.label, attributes: [.font: NSFont.systemFont(ofSize: 13)])
        if !match.detail.isEmpty {
            label.append(NSAttributedString(string: "   " + match.detail,
                attributes: [.font: NSFont.systemFont(ofSize: 11), .foregroundColor: NSColor.secondaryLabelColor]))
        }
        cell.attributedStringValue = label
        cell.lineBreakMode = .byTruncatingTail
        cell.toolTip = label.string
        return cell
    }
    @objc private func scrolled() {
        guard let config, config.more, !scroll.isHidden, !loadingMore,
              scroll.documentVisibleRect.maxY > table.frame.height - 160 else { return }
        loadingMore = true
        dispatch("more", "")
    }
    @objc private func selectField(_ sender: NSPopUpButton) {
        guard let config, config.fields.indices.contains(sender.tag), let value = sender.selectedItem?.representedObject as? String else { return }
        dispatch(config.fields[sender.tag].id, value)
    }
    @objc private func reset() { dispatch("clear", "") }
    @objc private func reload() { dispatch("retry", "") }
    @objc private func pick() {
        guard let config, config.matches.indices.contains(table.selectedRow) else { return }
        dispatch("choose", config.matches[table.selectedRow].id)
    }
    func controlTextDidChange(_ notification: Notification) {
        if (search.currentEditor() as? NSTextView)?.hasMarkedText() != true { dispatch("search", search.stringValue) }
    }
    @objc private func submit() {
        guard NSApp.currentEvent?.type == .keyDown, NSApp.currentEvent?.keyCode == 36,
              let config, config.query == search.stringValue, let first = config.matches.first else { return }
        dispatch("choose", first.id)
    }
}
