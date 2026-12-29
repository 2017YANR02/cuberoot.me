import UIKit
import Capacitor

@objc(TimerDifficultyPlugin)
final class TimerDifficultyPlugin: CAPPlugin, CAPBridgedPlugin, UIPopoverPresentationControllerDelegate {
    let identifier = "TimerDifficultyPlugin"
    let jsName = "TimerDifficulty"
    let pluginMethods: [CAPPluginMethod] = ["update", "dismiss"].map {
        CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise)
    }
    private var page: DifficultyEditor?
    private var dismissing = false
    private var pendingUpdate: CAPPluginCall?

    @objc func update(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.applyUpdate(call) }
    }

    private func applyUpdate(_ call: CAPPluginCall) {
        guard let session = call.getString("session"), let parent = self.bridge?.viewController,
              let web = self.bridge?.webView else { call.reject("Missing difficulty host"); return }
        // UIKit retains the outgoing popover until its transition ends.
        // Coalesce resizes but keep the newest anchor and configuration.
        if self.dismissing {
            self.pendingUpdate?.resolve()
            self.pendingUpdate = call
            return
        }
        let editor: DifficultyEditor
        if let page = self.page, page.session == session {
            editor = page
        } else {
            guard self.page == nil, parent.presentedViewController == nil else { call.reject("Another editor is open"); return }
            editor = DifficultyEditor()
            editor.session = session
            editor.modalPresentationStyle = .popover
            guard let popover = editor.popoverPresentationController else { call.reject("Missing popover"); return }
            popover.sourceView = web
            popover.delegate = self
            popover.permittedArrowDirections = []
            editor.emit = { [weak self] payload in self?.notifyListeners("change", data: payload) }
            self.page = editor
        }
        if let popover = editor.popoverPresentationController {
            popover.sourceRect = CGRect(x: call.getDouble("x") ?? 0, y: call.getDouble("y") ?? 0,
                width: call.getDouble("width") ?? 1, height: call.getDouble("height") ?? 1)
            if popover.sourceRect.maxY < web.bounds.midY {
                // UIKit applies popover margins inside the presenter’s safe area.
                let anchor = web.convert(popover.sourceRect, to: parent.view)
                let safeTop = parent.view.safeAreaLayoutGuide.layoutFrame.minY
                popover.popoverLayoutMargins.top = max(0, anchor.maxY + 6 - safeTop)
            } else {
                popover.popoverLayoutMargins.top = 0
            }
        }
        editor.overrideUserInterfaceStyle = call.getBool("dark") == true ? .dark : .light
        editor.configure(call, viewport: web.bounds.size)
        if editor.presentingViewController == nil { parent.present(editor, animated: true) }
        call.resolve()
    }

    @objc func dismiss(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let pending = self.pendingUpdate, pending.getString("session") == call.getString("session") {
                self.pendingUpdate = nil
                pending.resolve()
            }
            if let editor = self.page, editor.session == call.getString("session") {
                self.page = nil
                self.dismissing = true
                let close = {
                    editor.dismiss(animated: true) {
                        self.dismissing = false
                        if let pending = self.pendingUpdate {
                            self.pendingUpdate = nil
                            self.applyUpdate(pending)
                        }
                    }
                }
                if !editor.isBeingPresented || editor.transitionCoordinator?.animate(alongsideTransition: nil, completion: { _ in close() }) != true {
                    close()
                }
            }
            call.resolve()
        }
    }

    func presentationControllerDidDismiss(_ controller: UIPresentationController) {
        guard let editor = page, controller.presentedViewController === editor else { return }
        page = nil
        editor.send("cancel")
    }
    func adaptivePresentationStyle(for controller: UIPresentationController,
                                   traitCollection: UITraitCollection) -> UIModalPresentationStyle { .none }
}

private final class DifficultyEditor: UIViewController {
    var session = ""
    var emit: (([String: Any]) -> Void)?
    private weak var overlay: DifficultyOverlay?
    private var rendered: NSDictionary?
    private let stack = UIStackView()
    private var steps: [Int] = []
    private var low = 0, high = 0

    override func viewDidLoad() {
        super.viewDidLoad()
        let scroll = UIScrollView(frame: view.bounds)
        scroll.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(scroll)
        stack.axis = .vertical
        stack.spacing = 16
        stack.translatesAutoresizingMaskIntoConstraints = false
        scroll.addSubview(stack)
        let content = scroll.contentLayoutGuide
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: content.topAnchor, constant: 12),
            stack.leadingAnchor.constraint(equalTo: content.leadingAnchor, constant: 16),
            stack.trailingAnchor.constraint(equalTo: content.trailingAnchor, constant: -16),
            stack.bottomAnchor.constraint(equalTo: content.bottomAnchor, constant: -12),
            stack.widthAnchor.constraint(equalTo: scroll.frameLayoutGuide.widthAnchor, constant: -32)
        ])
    }

    func send(_ action: String, extra: [String: Any] = [:]) {
        var payload = extra
        payload["session"] = session
        payload["action"] = action
        if !steps.isEmpty { payload["lo"] = steps[low]; payload["hi"] = steps[high] }
        emit?(payload)
    }

    func configure(_ call: CAPPluginCall, viewport: CGSize) {
        loadViewIfNeeded()
        let rows = call.getArray("rows") as? [[String: Any]] ?? []
        let zh = call.getString("language") == "zh"
        let enabled = call.getBool("disabled") != true
        let rgb = call.getArray("accent", Int.self) ?? []
        // The native thumb owns its unsaved range. A new source rectangle,
        // scale or viewport alone must never rehydrate it from the WebView.
        let content: NSDictionary = ["rows": rows, "zh": zh, "enabled": enabled, "accent": rgb]
        defer { resize(to: viewport) }
        guard rendered != content else { return }
        rendered = content
        overlay?.removeFromSuperview()
        stack.arrangedSubviews.forEach { $0.removeFromSuperview() }
        let accent = rgb.count == 3 ? UIColor(red: CGFloat(rgb[0])/255, green: CGFloat(rgb[1])/255, blue: CGFloat(rgb[2])/255, alpha: 1) : view.tintColor!
        steps = []
        let swatchLayout = call.getObject("swatchLayout") as? [String: CGFloat] ?? [:]
        for row in rows {
            switch row["kind"] as? String {
            case "fields":
                stack.addArrangedSubview(fieldRow(row, enabled: enabled, accent: accent, swatchLayout: swatchLayout))
            case "notice":
                let label = UILabel()
                label.numberOfLines = 0
                label.font = .preferredFont(forTextStyle: .footnote)
                label.text = row["text"] as? String
                guard let help = row["help"] as? [String: Any], let text = help["text"] as? String else {
                    stack.addArrangedSubview(label)
                    continue
                }
                let button = UIButton(type: .system)
                button.setImage(UIImage(systemName: "questionmark.circle"), for: .normal)
                button.tintColor = accent
                button.accessibilityLabel = help["label"] as? String
                button.widthAnchor.constraint(equalToConstant: 44).isActive = true
                button.heightAnchor.constraint(equalToConstant: 44).isActive = true
                button.addAction(UIAction { [weak self, weak button] _ in
                    guard let self, let button else { return }
                    let explanation = UILabel()
                    explanation.font = .preferredFont(forTextStyle: .footnote)
                    explanation.numberOfLines = 0
                    explanation.text = text
                    self.showOverlay(UIStackView(arrangedSubviews: [explanation]), anchor: button, wraps: true)
                }, for: .touchUpInside)
                let notice = UIStackView(arrangedSubviews: [label, button])
                notice.alignment = .center
                stack.addArrangedSubview(notice)
            case "levels":
                guard let options = row["options"] as? [[String: String]] else { continue }
                let levels = UISegmentedControl(items: options.map { $0["label"] ?? "" })
                levels.selectedSegmentIndex = options.firstIndex { $0["id"] == row["value"] as? String } ?? 1
                levels.accessibilityLabel = row["label"] as? String
                levels.isEnabled = enabled
                levels.addAction(UIAction { [weak self, weak levels] _ in
                    guard let index = levels?.selectedSegmentIndex, options.indices.contains(index),
                          let id = options[index]["id"] else { return }
                    self?.send("field", extra: ["field": "level", "value": id])
                }, for: .valueChanged)
                stack.addArrangedSubview(levels)
            case "range":
                steps = row["values"] as? [Int] ?? []
                guard let value = row["value"] as? [Int], value.count == 2, !steps.isEmpty else { continue }
                low = steps.firstIndex(of: value[0]) ?? 0
                high = steps.firstIndex(of: value[1]) ?? steps.count - 1
                let range = DifficultyRange(steps: steps, marks: row["marks"] as? [Int] ?? steps,
                                            low: low, high: high, zh: zh)
                range.isEnabled = enabled
                range.accessibilityLabel = row["ariaLabel"] as? String
                let preview = row["preview"] as? Bool == true
                range.changed = { [weak self] a, b in
                    guard let self, self.low != a || self.high != b else { return }
                    self.low = a
                    self.high = b
                    if preview { self.send("preview") }
                }
                range.heightAnchor.constraint(equalToConstant: 56).isActive = true
                stack.addArrangedSubview(range)
            case "actions":
                stack.addArrangedSubview(actionRow(row["actions"] as? [[String: Any]] ?? [], accent: accent))
            default: continue
            }
        }
    }

    private func resize(to viewport: CGSize) {
        guard viewport.width > 56, viewport.height > 0 else { return }
        let width = min(380, viewport.width - 24)
        let fit = stack.systemLayoutSizeFitting(CGSize(width: width - 32, height: 0),
            withHorizontalFittingPriority: .required, verticalFittingPriority: .fittingSizeLevel)
        preferredContentSize = CGSize(width: width, height: min(viewport.height * 0.76, fit.height + 32))
    }

    private func fieldRow(_ row: [String: Any], enabled: Bool, accent: UIColor, swatchLayout: [String: CGFloat]) -> UIStackView {
        let header = UIStackView()
        header.alignment = .center
        header.spacing = 6
        let fields = row["fields"] as? [[String: Any]] ?? []
        for field in fields {
            guard let id = field["id"] as? String, let options = field["options"] as? [[String: Any]] else { continue }
            let current = field["value"] as? String
            let button = UIButton(type: .system)
            button.contentHorizontalAlignment = .leading
            button.setTitle(options.first { $0["id"] as? String == current }?["label"] as? String ?? options.first?["label"] as? String, for: .normal)
            button.titleLabel?.font = .systemFont(ofSize: 15, weight: .medium)
            button.tintColor = id == "method" ? .label : accent
            if let caption = field["caption"] as? String { button.setTitle(caption, for: .normal) }
            if let colors = field["colors"] as? [String], !colors.isEmpty {
                button.accessibilityLabel = button.currentTitle
                button.setTitle(nil, for: .normal)
                button.setImage(timerColorSwatch(colors), for: .normal)
                button.widthAnchor.constraint(equalToConstant: 36).isActive = true
                button.contentHorizontalAlignment = .center
                let layout = swatchLayout
                button.addAction(UIAction { [weak self, weak button] _ in
                    guard let self, let button else { return }
                    self.showColors(options, field: id, selected: current, accent: accent, anchor: button, layout: layout)
                }, for: .touchUpInside)
            } else {
                button.showsMenuAsPrimaryAction = true
                button.menu = UIMenu(children: menuElements(options, field: id, selected: current))
            }
            button.isEnabled = enabled && field["disabled"] as? Bool != true
            if let label = field["ariaLabel"] as? String { button.accessibilityLabel = label }
            header.addArrangedSubview(button)
        }
        header.addArrangedSubview(UIView())
        let close = UIButton(type: .system, primaryAction: UIAction { [weak self] _ in self?.send("cancel") })
        close.setImage(UIImage(systemName: "xmark", withConfiguration: UIImage.SymbolConfiguration(pointSize: 14)), for: .normal)
        close.tintColor = .label
        close.accessibilityLabel = row["close"] as? String
        close.widthAnchor.constraint(equalToConstant: 44).isActive = true
        header.heightAnchor.constraint(greaterThanOrEqualToConstant: 44).isActive = true
        header.addArrangedSubview(close)
        return header
    }

    private func menuElements(_ options: [[String: Any]], field: String, selected: String?) -> [UIMenuElement] {
        options.compactMap { option in
            guard let id = option["id"] as? String, let label = option["label"] as? String else { return nil }
            if let children = option["children"] as? [[String: Any]], !children.isEmpty {
                return UIMenu(title: label, children: menuElements(children, field: field, selected: selected))
            }
            return UIAction(title: label, attributes: option["disabled"] as? Bool == true ? .disabled : [],
                            state: id == selected ? .on : .off) { [weak self] _ in
                self?.send("field", extra: ["field": field, "value": id])
            }
        }
    }

    private func actionRow(_ actions: [[String: Any]], accent: UIColor) -> UIStackView {
        let footer = UIStackView()
        footer.distribution = .equalSpacing
        for action in actions {
            guard let id = action["id"] as? String, let label = action["label"] as? String else { continue }
            let primary = action["primary"] as? Bool == true
            var config: UIButton.Configuration = primary ? .filled() : .plain()
            config.cornerStyle = .capsule
            config.baseBackgroundColor = primary ? accent : .clear
            config.baseForegroundColor = primary ? .systemBackground : .secondaryLabel
            let inset: CGFloat = primary ? 16 : 8
            config.contentInsets = .init(top: 8, leading: inset, bottom: 8, trailing: inset)
            let button = UIButton(configuration: config, primaryAction: UIAction(title: label) { [weak self] _ in self?.send(id) })
            button.isEnabled = action["disabled"] as? Bool != true
            button.heightAnchor.constraint(greaterThanOrEqualToConstant: 44).isActive = true
            if primary { button.widthAnchor.constraint(greaterThanOrEqualToConstant: 84).isActive = true }
            footer.addArrangedSubview(button)
        }
        return footer
    }

    private func showColors(_ options: [[String: Any]], field: String, selected: String?, accent: UIColor, anchor: UIButton, layout: [String: CGFloat]) {
        let side = layout["side"] ?? 22
        let gap = layout["gap"] ?? 6
        let rowGap = layout["rowGap"] ?? 8
        let panel = UIStackView()
        panel.axis = .vertical
        panel.alignment = .leading
        panel.spacing = max(0, rowGap - 4)
        var previousGroup: String?
        var firstLabel: UILabel?
        var row = UIStackView()
        for option in options {
            guard let group = option["group"] as? String, let key = option["id"] as? String,
                  let colors = option["colors"] as? [String] else { continue }
            if previousGroup != group {
                row = UIStackView()
                row.spacing = max(0, gap - 4)
                row.alignment = .center
                panel.addArrangedSubview(row)
                let label = UILabel()
                label.text = group
                label.font = .preferredFont(forTextStyle: .caption1)
                label.adjustsFontForContentSizeCategory = true
                label.textColor = .secondaryLabel
                label.setContentCompressionResistancePriority(.required, for: .horizontal)
                row.addArrangedSubview(label)
                // Match the widest localized title. The overlay scrolls if the palette outgrows its viewport.
                if let firstLabel {
                    label.widthAnchor.constraint(equalTo: firstLabel.widthAnchor).isActive = true
                } else {
                    firstLabel = label
                }
                previousGroup = group
            }
            let tile = UIButton(type: .custom)
            tile.accessibilityLabel = option["label"] as? String
            tile.setImage(timerColorSwatch(colors, side: side), for: .normal)
            tile.widthAnchor.constraint(equalToConstant: side + 4).isActive = true
            tile.heightAnchor.constraint(equalToConstant: side + 4).isActive = true
            if key == selected {
                tile.layer.cornerRadius = 7
                tile.layer.borderColor = accent.cgColor
                tile.layer.borderWidth = 1.5
                tile.accessibilityTraits.insert(.selected)
            }
            tile.addAction(UIAction { [weak self] _ in
                self?.overlay?.removeFromSuperview()
                self?.send("field", extra: ["field": field, "value": key])
            }, for: .touchUpInside)
            row.addArrangedSubview(tile)
        }
        showOverlay(panel, anchor: anchor, wraps: false)
    }

    private func showOverlay(_ panel: UIStackView, anchor: UIButton, wraps: Bool) {
        overlay?.removeFromSuperview()
        let overlay = DifficultyOverlay(frame: view.bounds)
        overlay.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(overlay)
        self.overlay = overlay
        overlay.addAction(UIAction { [weak overlay] _ in overlay?.removeFromSuperview() }, for: .touchUpInside)
        panel.isLayoutMarginsRelativeArrangement = true
        panel.layoutMargins = .init(top: 8, left: 10, bottom: 8, right: 10)
        panel.layer.cornerRadius = 10
        panel.layer.borderWidth = 0.5
        panel.layer.borderColor = UIColor.separator.cgColor
        overlay.anchor = anchor
        overlay.wraps = wraps
        overlay.panel = panel
        let container = overlay.container
        container.layer.cornerRadius = panel.layer.cornerRadius
        container.addSubview(panel)
        overlay.frost.layer.cornerRadius = panel.layer.cornerRadius
        overlay.frost.clipsToBounds = true
        overlay.frost.isUserInteractionEnabled = false
        overlay.addSubview(overlay.frost)
        overlay.addSubview(container)
        overlay.underlay = stack.superview
        overlay.setNeedsLayout()
        container.accessibilityViewIsModal = true
        UIAccessibility.post(notification: .layoutChanged, argument: container)
    }

}

func timerColorSwatch(_ colors: [String], side: CGFloat = 17) -> UIImage {
    let size = CGSize(width: side, height: side)
    return UIGraphicsImageRenderer(size: size).image { context in
        UIBezierPath(roundedRect: CGRect(origin: .zero, size: size), cornerRadius: 3).addClip()
        let ctx = context.cgContext
        for (index, hex) in colors.enumerated() {
            let rgb = Int(hex.dropFirst(), radix: 16) ?? 0
            ctx.setFillColor(UIColor(red: CGFloat(rgb >> 16)/255, green: CGFloat((rgb >> 8) & 255)/255,
                                     blue: CGFloat(rgb & 255)/255, alpha: 1).cgColor)
            let angle = CGFloat(index) * 2 * .pi / CGFloat(colors.count) - .pi
            ctx.move(to: CGPoint(x: side/2, y: side/2))
            ctx.addArc(center: CGPoint(x: side/2, y: side/2), radius: side, startAngle: angle,
                       endAngle: angle + 2 * .pi / CGFloat(colors.count), clockwise: false)
            ctx.fillPath()
        }
    }.withRenderingMode(.alwaysOriginal)
}

// The system popover composites its glass and controls separately. Clip the covered
// controls so slider ticks and footer labels cannot bleed through the palette.
private final class DifficultyOverlay: UIControl {
    weak var underlay: UIView?
    weak var panel: UIView?
    weak var anchor: UIButton?
    var wraps = false
    let container = UIScrollView()
    let frost = UIVisualEffectView(effect: UIBlurEffect(style: .systemThickMaterial))

    override func accessibilityPerformEscape() -> Bool {
        removeFromSuperview()
        return true
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        guard let panel, let underlay, let anchor else { return }
        let available = max(0, bounds.width - 8)
        let fitted = wraps
            ? panel.systemLayoutSizeFitting(CGSize(width: min(300, available), height: 0),
                withHorizontalFittingPriority: .required, verticalFittingPriority: .fittingSizeLevel)
            : panel.systemLayoutSizeFitting(UIView.layoutFittingCompressedSize)
        let size = CGSize(width: min(fitted.width, available), height: min(fitted.height, max(0, bounds.height - 4)))
        let point = anchor.convert(anchor.bounds, to: self)
        container.frame = CGRect(x: max(4, min(point.minX, bounds.width-size.width-4)),
                                 y: max(2, min(point.maxY+4, bounds.height-size.height-2)),
                                 width: size.width, height: size.height)
        panel.frame = CGRect(origin: .zero, size: fitted)
        container.contentSize = fitted
        frost.frame = container.frame
        let area = UIBezierPath(rect: underlay.bounds)
        area.append(UIBezierPath(roundedRect: container.convert(container.bounds, to: underlay), cornerRadius: container.layer.cornerRadius))
        let mask = CAShapeLayer()
        mask.path = area.cgPath
        mask.fillRule = .evenOdd
        underlay.layer.mask = mask
    }
    override func willMove(toSuperview newSuperview: UIView?) {
        if newSuperview == nil { underlay?.layer.mask = nil }
        super.willMove(toSuperview: newSuperview)
    }
}

// Use UIKit's own thumb, tracking and lift animation. VoiceOver moves by
// one available step, including ranges with gaps.
private final class RangeEndpoint: UISlider {
    var adjust: ((Int) -> Void)?
    override func accessibilityIncrement() { adjust?(1) }
    override func accessibilityDecrement() { adjust?(-1) }
    func centerX(_ value: Int) -> CGFloat {
        thumbRect(forBounds: bounds, trackRect: trackRect(forBounds: bounds), value: Float(value)).midX
    }
    override func beginTracking(_ touch: UITouch, with event: UIEvent?) -> Bool {
        // Keep taps on the track working on systems that only grab the thumb.
        let point = touch.location(in: self).x
        let start = centerX(Int(minimumValue)), end = centerX(Int(maximumValue))
        if end > start && abs(point - centerX(Int(value))) > 18 {
            value = minimumValue + Float((point-start)/(end-start)) * (maximumValue-minimumValue)
            sendActions(for: .valueChanged)
        }
        return super.beginTracking(touch, with: event)
    }
}

private final class DifficultyRange: UIControl {
    private let steps: [Int], first: Int, last: Int, zh: Bool
    private var low: Int, high: Int
    private var lower = RangeEndpoint(), upper = RangeEndpoint()
    var changed: ((Int, Int) -> Void)?
    override var isEnabled: Bool {
        didSet { lower.isEnabled = isEnabled; upper.isEnabled = isEnabled }
    }

    init(steps: [Int], marks: [Int], low: Int, high: Int, zh: Bool) {
        self.steps = steps; self.low = low; self.high = high; self.zh = zh
        first = marks.first ?? steps.first!
        last = marks.last ?? steps.last!
        super.init(frame: .zero)
        backgroundColor = .clear
        contentMode = .redraw
        for slider in [lower, upper] {
            slider.semanticContentAttribute = .forceLeftToRight
            slider.minimumValue = Float(first)
            slider.maximumValue = Float(last)
            slider.minimumTrackTintColor = .clear
            slider.maximumTrackTintColor = .clear
            slider.addTarget(self, action: #selector(drag(_:)), for: .valueChanged)
            slider.adjust = { [weak self, weak slider] delta in
                guard let self, let slider else { return }
                let index = (slider === self.lower ? self.low : self.high) + delta
                if self.steps.indices.contains(index) { self.move(slider, to: index) }
            }
            addSubview(slider)
        }
        syncHandles()
    }
    required init?(coder: NSCoder) { fatalError() }

    private func syncHandles() {
        lower.accessibilityLabel = zh ? "下限" : "Minimum"
        upper.accessibilityLabel = zh ? "上限" : "Maximum"
        for (slider, index) in [(lower, low), (upper, high)] {
            slider.value = Float(steps[index])
            slider.accessibilityValue = String(steps[index])
        }
        accessibilityElements = [lower, upper]
        setNeedsDisplay()
    }
    override func layoutSubviews() {
        super.layoutSubviews()
        for slider in [lower, upper] {
            slider.frame = CGRect(x: 0, y: 0, width: bounds.width, height: 44)
        }
    }
    private func x(_ value: Int) -> CGFloat { lower.centerX(value) }
    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        guard isEnabled, super.hitTest(point, with: event) != nil else { return nil }
        return point.x < (x(steps[low]) + x(steps[high]))/2 ? lower : upper
    }
    @objc private func drag(_ slider: RangeEndpoint) {
        guard let index = steps.indices.min(by: {
            abs(Float(steps[$0])-slider.value) < abs(Float(steps[$1])-slider.value)
        }) else { return }
        move(slider, to: index)
    }
    private func move(_ slider: RangeEndpoint, to index: Int) {
        let anchor = slider === lower ? high : low
        if slider === lower ? index > anchor : index < anchor { swap(&lower, &upper) }
        low = min(index, anchor)
        high = max(index, anchor)
        syncHandles()
        changed?(low, high)
    }
    override func draw(_ rect: CGRect) {
        let y = lower.bounds.midY
        func bar(_ start: CGFloat, _ end: CGFloat, _ color: UIColor) {
            color.setFill()
            UIBezierPath(roundedRect: CGRect(x: start, y: y-3, width: end-start, height: 6), cornerRadius: 3).fill()
        }
        bar(x(first), x(last), .tertiarySystemFill)
        bar(x(steps[low]), x(steps[high]), .secondaryLabel)
        // The native control owns the draft until Apply. Recompute labels on every move.
        let labels = Set([first, steps[low], steps[high], last]).sorted()
        var nextX = x(first)
        for (i, value) in labels.enumerated() {
            let selected = value == steps[low] || value == steps[high]
            let attributes: [NSAttributedString.Key: Any] = [
                .font: UIFont.monospacedDigitSystemFont(ofSize: 14, weight: selected ? .semibold : .regular),
                .foregroundColor: selected ? UIColor.label : UIColor.secondaryLabel
            ]
            let text = String(value) as NSString
            let center = min(max(nextX, x(value)), x(last) - CGFloat(labels.count - i - 1) * 24)
            text.draw(at: CGPoint(x: center-text.size(withAttributes: attributes).width/2, y: y+15), withAttributes: attributes)
            nextX = center + 24
        }
    }
}
