import UIKit
import Capacitor

// Keep UIKit's native highlight and disclosure arrows. Expose the selection to
// VoiceOver without asking UIMenu to draw an additional checkmark.
extension UIAction {
    static func timerChoice(title: String, image: UIImage? = nil, disabled: Bool = false,
                            selected: Bool, handler: @escaping UIActionHandler) -> UIAction {
        let action = UIAction(title: title, image: image, attributes: disabled ? .disabled : [], handler: handler)
        if selected { action.accessibilityTraits.insert(.selected) }
        return action
    }
}

@objc(TimerMenuPlugin)
final class TimerMenuPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "TimerMenuPlugin"
    let jsName = "TimerMenu"
    let pluginMethods: [CAPPluginMethod] = ["present", "needsTouchAnchors", "setTouchAnchors", "focusManualScrambleInput"].map {
        CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise)
    }
    private weak var activeButton: TimerMenuButton?

    private weak var closingButton: TimerMenuButton?
    private var touchAnchors: [Int: TimerMenuButton] = [:]

    // The selection updates the toolbar immediately. Only keyboard focus needs to wait for UIKit.
    @objc func focusManualScrambleInput(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let button = self.closingButton {
                button.afterDismissal.append { self.focusManualScrambleInput(call) }
                return
            }
            guard let web = self.bridge?.webView else { call.reject("Web view unavailable"); return }
            web.evaluateJavaScript("""
                (() => {
                    const field = document.querySelector('textarea[data-manual-scramble-editor]:not(:disabled)');
                    if (!field) return;
                    if (document.activeElement === field) field.blur();
                    field.focus();
                    if (field.value.length) field.setSelectionRange(0, field.value.length);
                })()
                """) { _, error in
                if let error { call.reject(error.localizedDescription) } else { call.resolve() }
            }
        }
    }

    // Before iOS 17.4 a UIButton has to receive the original tap to open its menu.
    @objc func needsTouchAnchors(_ call: CAPPluginCall) {
        if #available(iOS 17.4, *) { call.resolve(["needed": false]) }
        else { call.resolve(["needed": true]) }
    }

    @objc func setTouchAnchors(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let web = self.bridge?.webView, let anchors = call.getArray("anchors") as? [[String: Any]] else {
                call.resolve()
                return
            }
            var current = Set<Int>()
            for anchor in anchors {
                guard let key = anchor["key"] as? Int, let x = anchor["x"] as? CGFloat,
                      let y = anchor["y"] as? CGFloat, let width = anchor["width"] as? CGFloat,
                      let height = anchor["height"] as? CGFloat else { continue }
                current.insert(key)
                let button: TimerMenuButton
                if let existing = self.touchAnchors[key] { button = existing }
                else {
                    button = TimerMenuButton.makeAnchor()
                    button.menu = UIMenu(children: [UIDeferredMenuElement.uncached { [weak self, weak button] supply in
                        guard let self, let button else { supply([]); return }
                        button.supply = supply
                        self.notifyListeners("requestMenu", data: ["key": key])
                    }])
                    self.touchAnchors[key] = button
                    web.addSubview(button)
                }
                button.accessibilityLabel = anchor["label"] as? String
                button.overrideUserInterfaceStyle = anchor["dark"] as? Bool == true ? .dark : .light
                button.frame = CGRect(x: x, y: y, width: width, height: height)
            }
            for key in self.touchAnchors.keys.filter({ !current.contains($0) }) {
                let button = self.touchAnchors.removeValue(forKey: key)
                button?.finish()
                button?.removeFromSuperview()
            }
            call.resolve()
        }
    }

    @objc func present(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let button = self.closingButton {
                button.afterDismissal.append { self.present(call) }
                return
            }
            let touchButton = call.getInt("key").flatMap { self.touchAnchors[$0] }
            guard self.activeButton == nil, let web = self.bridge?.webView, web.window != nil,
                  touchButton?.supply != nil || self.bridge?.viewController?.presentedViewController == nil,
                  let groups = call.getArray("groups") as? [[String: Any]] else {
                touchButton?.finish()
                call.resolve()
                return
            }

            let button = touchButton ?? TimerMenuButton.makeAnchor()
            var delivered = false
            let choose: (String) -> Void = { [weak self, weak button] id in
                guard !delivered, let button else { return }
                delivered = true
                self?.closingButton = button
                // Keep timer input blocked through UIKit's closing animation.
                button.afterDismissal.append { call.resolve(["id": id]) }
            }
            let selection = call.getString("selected")
            var sections: [UIMenuElement] = groups.flatMap { group -> [UIMenuElement] in
                let items = (group["items"] as? [[String: Any]] ?? []).compactMap {
                    Self.element($0, selection: selection, choose: choose)
                }
                guard !items.isEmpty else { return [] }
                let label = group["label"] as? String ?? ""
                if groups.count == 1 && label.isEmpty { return items }
                return [UIMenu(title: label, options: .displayInline, children: items)]
            }
            if let input = call.getObject("orderInput"), let label = input["label"] as? String,
               let lower = input["min"] as? Int, let upper = input["max"] as? Int,
               let value = input["value"] as? Int {
                let darkOverride = call.getBool("dark")
                let selected = selection == "nxn\(value)"
                let action = UIAction.timerChoice(title: selected ? "\(label) (\(value))" : label,
                                                  image: UIImage(systemName: "number"), selected: selected) { [weak self, weak button] _ in
                    guard !delivered, let button else { return }
                    delivered = true
                    self?.closingButton = button
                    button.afterDismissal.append { [weak self] in
                        guard let host = self?.bridge?.viewController, host.presentedViewController == nil else {
                            call.resolve()
                            return
                        }
                        let alert = UIAlertController(title: label, message: "\(lower)–\(upper)", preferredStyle: .alert)
                        alert.overrideUserInterfaceStyle = darkOverride.map { $0 ? .dark : .light }
                            ?? (host.overrideUserInterfaceStyle != .unspecified
                                ? host.overrideUserInterfaceStyle
                                : (host.view.window?.overrideUserInterfaceStyle ?? .unspecified))
                        alert.addTextField { field in
                            field.keyboardType = .numberPad
                            field.text = String(value)
                        }
                        let apply = UIAlertAction(title: input["apply"] as? String, style: .default) { [weak alert] _ in
                            guard let text = alert?.textFields?.first?.text, let n = Int(text), (lower...upper).contains(n) else {
                                call.resolve()
                                return
                            }
                            call.resolve(["id": "nxn\(n)"])
                        }
                        alert.textFields?.first?.addAction(UIAction { [weak apply] action in
                            let n = Int((action.sender as? UITextField)?.text ?? "")
                            apply?.isEnabled = n.map { (lower...upper).contains($0) } ?? false
                        }, for: .editingChanged)
                        alert.addAction(UIAlertAction(title: input["cancel"] as? String, style: .cancel) { _ in call.resolve() })
                        alert.addAction(apply)
                        host.present(alert, animated: true) { alert.textFields?.first?.selectAll(nil) }
                    }
                }
                sections.insert(action, at: 0)
            }
            guard !sections.isEmpty else {
                button.finish()
                call.resolve()
                return
            }
            let dismissed = { [weak self, weak button] in
                if self?.closingButton === button { self?.closingButton = nil }
                if !delivered { delivered = true; call.resolve() }
            }
            if let supply = button.supply {
                button.supply = nil
                button.didClose = dismissed
                supply(sections)
                return
            }
            guard #available(iOS 17.4, *) else { call.resolve(); return }
            button.menu = UIMenu(children: sections)
            button.overrideUserInterfaceStyle = call.getBool("dark") == true ? .dark : .light
            button.frame = CGRect(x: call.getDouble("x") ?? 0, y: call.getDouble("y") ?? 0,
                                  width: call.getDouble("width") ?? 1, height: call.getDouble("height") ?? 1)
            // UIKit declines to present a menu from an anchor outside the web view.
            guard button.frame.intersects(web.bounds) else { call.resolve(); return }
            button.didClose = { [weak self, weak button] in
                button?.removeFromSuperview()
                self?.activeButton = nil
                dismissed()
            }
            web.addSubview(button)
            self.activeButton = button
            button.displayed = false
            button.performPrimaryAction()
            // UIKit can decline to present. Without this the stale anchor blocks every later menu.
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { [weak self, weak button] in
                guard let self, let button, self.activeButton === button, !button.displayed else { return }
                button.finish()
            }
        }
    }

    private static func element(_ item: [String: Any], selection: String?,
                                choose: @escaping (String) -> Void) -> UIMenuElement? {
        guard let id = item["id"] as? String, let label = item["label"] as? String else { return nil }
        let image = (item["iconClass"] as? String).flatMap { UIImage(named: $0) }
            ?? (item["colors"] as? [String]).flatMap { $0.isEmpty ? nil : timerColorSwatch($0) }
        let textIcon = image == nil ? item["textLabel"] as? String : nil
        let title = textIcon.map { "\($0)  \(label)" } ?? label
        let accessibilityLabel = item["accessibilityLabel"] as? String ?? label
        let disabled = item["disabled"] as? Bool == true
        if !disabled, let children = item["children"] as? [[String: Any]], !children.isEmpty {
            let menu = UIMenu(title: title, image: image, children: children.compactMap {
                element($0, selection: selection, choose: choose)
            })
            menu.accessibilityLabel = accessibilityLabel
            return menu
        }
        let checked = item["checked"] as? Bool ?? (selection == id)
        let action = UIAction.timerChoice(title: title, image: image, disabled: disabled, selected: checked) { _ in choose(id) }
        action.accessibilityLabel = accessibilityLabel
        return action
    }
}

private final class TimerMenuButton: UIButton {
    static func makeAnchor() -> TimerMenuButton {
        let button = TimerMenuButton(type: .custom)
        button.showsMenuAsPrimaryAction = true
        // Keep the shared group and item order even when UIKit opens above the anchor.
        if #available(iOS 16.0, *) { button.preferredMenuElementOrder = .fixed }
        return button
    }

    var didClose: (() -> Void)?
    var afterDismissal: [() -> Void] = []
    var supply: (([UIMenuElement]) -> Void)?
    var displayed = false

    func finish() {
        supply?([])
        supply = nil
        let completion = didClose
        didClose = nil
        completion?()
        let waiting = afterDismissal
        afterDismissal.removeAll()
        waiting.forEach { $0() }
    }

    override func contextMenuInteraction(_ interaction: UIContextMenuInteraction,
                                         willDisplayMenuFor configuration: UIContextMenuConfiguration,
                                         animator: UIContextMenuInteractionAnimating?) {
        super.contextMenuInteraction(interaction, willDisplayMenuFor: configuration, animator: animator)
        displayed = true
    }

    override func contextMenuInteraction(_ interaction: UIContextMenuInteraction,
                                         willEndFor configuration: UIContextMenuConfiguration,
                                         animator: UIContextMenuInteractionAnimating?) {
        super.contextMenuInteraction(interaction, willEndFor: configuration, animator: animator)
        let complete = { DispatchQueue.main.async { self.finish() } }
        if let animator { animator.addCompletion(complete) } else { complete() }
    }
}
