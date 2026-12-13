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

    @objc func update(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let session = call.getString("session"), let parent = self.bridge?.viewController,
                  let web = self.bridge?.webView else { call.reject("Missing difficulty host"); return }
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
                popover.sourceRect = CGRect(x: call.getDouble("x") ?? 0, y: call.getDouble("y") ?? 0,
                    width: call.getDouble("width") ?? 1, height: call.getDouble("height") ?? 1)
                if popover.sourceRect.maxY < web.bounds.midY {
                    // UIKit applies popover margins inside the presenter’s safe area.
                    let anchor = web.convert(popover.sourceRect, to: parent.view)
                    let safeTop = parent.view.safeAreaLayoutGuide.layoutFrame.minY
                    popover.popoverLayoutMargins.top = max(0, anchor.maxY + 6 - safeTop)
                }
                editor.emit = { [weak self] payload in self?.notifyListeners("change", data: payload) }
                self.page = editor
            }
            editor.overrideUserInterfaceStyle = call.getBool("dark") == true ? .dark : .light
            editor.configure(call, viewport: web.bounds.size)
            if editor.presentingViewController == nil { parent.present(editor, animated: true) }
            call.resolve()
        }
    }

    @objc func dismiss(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let editor = self.page, editor.session == call.getString("session") {
                self.page = nil
                editor.dismiss(animated: true)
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
    private weak var colorOverlay: UIControl?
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
        colorOverlay?.removeFromSuperview()
        stack.arrangedSubviews.forEach { $0.removeFromSuperview() }
        let zh = call.getString("language") == "zh"
        let enabled = call.getBool("disabled") != true
        let rgb = call.getArray("accent", Int.self) ?? []
        let accent = rgb.count == 3 ? UIColor(red: CGFloat(rgb[0])/255, green: CGFloat(rgb[1])/255, blue: CGFloat(rgb[2])/255, alpha: 1) : view.tintColor!
        steps = []
        let swatchLayout = call.getObject("swatchLayout") as? [String: CGFloat] ?? [:]
        for row in call.getArray("rows") as? [[String: Any]] ?? [] {
            switch row["kind"] as? String {
            case "fields":
                stack.addArrangedSubview(fieldRow(row, enabled: enabled, accent: accent, swatchLayout: swatchLayout))
            case "notice":
                let label = UILabel()
                label.numberOfLines = 0
                label.font = .preferredFont(forTextStyle: .footnote)
                label.text = [row["text"] as? String, (row["help"] as? [String: Any])?["text"] as? String]
                    .compactMap { $0 }.joined(separator: " ")
                stack.addArrangedSubview(label)
            case "range":
                steps = row["values"] as? [Int] ?? []
                guard let value = row["value"] as? [Int], value.count == 2, !steps.isEmpty else { continue }
                low = steps.firstIndex(of: value[0]) ?? 0
                high = steps.firstIndex(of: value[1]) ?? steps.count - 1
                let range = DifficultyRange(steps: steps, marks: row["marks"] as? [Int] ?? steps,
                                            low: low, high: high, accent: accent, zh: zh)
                range.isEnabled = enabled
                range.accessibilityLabel = row["ariaLabel"] as? String
                let preview = row["preview"] as? Bool == true
                range.changed = { [weak self] a, b in
                    guard let self, self.low != a || self.high != b else { return }
                    self.low = a
                    self.high = b
                    if preview { self.send("preview") }
                }
                range.heightAnchor.constraint(equalToConstant: 52).isActive = true
                stack.addArrangedSubview(range)
            case "actions":
                stack.addArrangedSubview(actionRow(row["actions"] as? [[String: Any]] ?? [], accent: accent))
            default: continue
            }
        }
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
            var config: UIButton.Configuration = primary ? .tinted() : .plain()
            config.cornerStyle = .fixed
            config.background.cornerRadius = 8
            config.background.strokeWidth = 0.6
            config.background.strokeColor = primary ? accent : .separator
            config.background.backgroundColor = primary ? accent.withAlphaComponent(0.13) : .clear
            config.baseForegroundColor = primary ? accent : .label
            config.contentInsets = .init(top: 8, leading: 14, bottom: 8, trailing: 14)
            let button = UIButton(configuration: config, primaryAction: UIAction(title: label) { [weak self] _ in self?.send(id) })
            button.isEnabled = action["disabled"] as? Bool != true
            button.heightAnchor.constraint(greaterThanOrEqualToConstant: 40).isActive = true
            footer.addArrangedSubview(button)
        }
        return footer
    }

    private func showColors(_ options: [[String: Any]], field: String, selected: String?, accent: UIColor, anchor: UIButton, layout: [String: CGFloat]) {
        let side = layout["side"] ?? 22
        let gap = layout["gap"] ?? 6
        let rowGap = layout["rowGap"] ?? 8
        colorOverlay?.removeFromSuperview()
        let overlay = SwatchOverlay(frame: view.bounds)
        overlay.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(overlay)
        colorOverlay = overlay
        overlay.addAction(UIAction { [weak overlay] _ in overlay?.removeFromSuperview() }, for: .touchUpInside)
        let panel = UIStackView()
        panel.axis = .vertical
        panel.alignment = .leading
        panel.spacing = max(0, rowGap - 4)
        panel.isLayoutMarginsRelativeArrangement = true
        panel.layoutMargins = .init(top: 8, left: 10, bottom: 8, right: 10)
        panel.backgroundColor = .secondarySystemBackground
        panel.layer.cornerRadius = 10
        panel.layer.borderWidth = 0.5
        panel.layer.borderColor = UIColor.separator.cgColor
        overlay.addSubview(panel)
        var previousGroup: String?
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
                label.font = .systemFont(ofSize: 12, weight: .medium)
                label.textColor = .secondaryLabel
                label.widthAnchor.constraint(equalToConstant: 34).isActive = true
                row.addArrangedSubview(label)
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
            tile.addAction(UIAction { [weak self, weak overlay] _ in
                overlay?.removeFromSuperview()
                self?.send("field", extra: ["field": field, "value": key])
            }, for: .touchUpInside)
            row.addArrangedSubview(tile)
        }
        let size = panel.systemLayoutSizeFitting(UIView.layoutFittingCompressedSize)
        let point = anchor.convert(anchor.bounds, to: overlay)
        panel.frame = CGRect(x: max(4, min(point.minX, overlay.bounds.width-size.width-4)),
                             y: max(2, min(point.maxY+4, overlay.bounds.height-size.height-2)),
                             width: size.width, height: size.height)
        overlay.panel = panel
        overlay.underlay = stack.superview
        overlay.setNeedsLayout()
        panel.accessibilityViewIsModal = true
        UIAccessibility.post(notification: .layoutChanged, argument: panel)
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
private final class SwatchOverlay: UIControl {
    weak var underlay: UIView?
    weak var panel: UIView?
    override func layoutSubviews() {
        super.layoutSubviews()
        guard let panel, let underlay else { return }
        let area = UIBezierPath(rect: underlay.bounds)
        area.append(UIBezierPath(roundedRect: panel.convert(panel.bounds, to: underlay), cornerRadius: panel.layer.cornerRadius))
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

private final class RangeEndpoint: UIAccessibilityElement {
    var adjust: ((Int) -> Void)?
    override func accessibilityIncrement() { adjust?(1) }
    override func accessibilityDecrement() { adjust?(-1) }
}

private final class DifficultyRange: UIControl {
    let steps: [Int], marks: [Int], accent: UIColor
    var low: Int, high: Int
    var changed: ((Int, Int) -> Void)?
    private var lowerHandle = true
    private var endpoints: [RangeEndpoint] = []
    private var first: Int { min(steps.first!, marks.first ?? steps.first!) }
    private var last: Int { max(steps.last!, marks.last ?? steps.last!) }
    private func x(_ value: Int) -> CGFloat {
        9 + (bounds.width - 18) * CGFloat(value - first) / CGFloat(max(1, last - first))
    }

    init(steps: [Int], marks: [Int], low: Int, high: Int, accent: UIColor, zh: Bool) {
        self.steps = steps; self.marks = marks; self.low = low; self.high = high; self.accent = accent
        super.init(frame: .zero)
        backgroundColor = .clear
        for lower in [true, false] {
            let item = RangeEndpoint(accessibilityContainer: self)
            item.accessibilityLabel = lower ? (zh ? "下限" : "Minimum") : (zh ? "上限" : "Maximum")
            item.accessibilityTraits = .adjustable
            item.adjust = { [weak self] delta in
                guard let self else { return }
                self.move(lower: lower, index: (lower ? self.low : self.high) + delta)
            }
            endpoints.append(item)
        }
        accessibilityElements = endpoints
    }
    required init?(coder: NSCoder) { fatalError() }

    override func layoutSubviews() {
        super.layoutSubviews()
        for (item, index) in zip(endpoints, [low, high]) {
            item.accessibilityValue = String(steps[index])
            item.accessibilityFrameInContainerSpace = CGRect(x: x(steps[index])-14, y: 0, width: 28, height: 44)
        }
    }
    override func draw(_ rect: CGRect) {
        let y: CGFloat = 16
        func bar(_ start: CGFloat, _ end: CGFloat, _ color: UIColor) {
            color.setFill()
            UIBezierPath(roundedRect: CGRect(x: start, y: y-3, width: end-start, height: 6), cornerRadius: 3).fill()
        }
        bar(x(first), x(last), .tertiaryLabel)
        bar(x(steps[low]), x(steps[high]), accent)
        for index in [low, high] {
            let circle = UIBezierPath(ovalIn: CGRect(x: x(steps[index])-8, y: y-8, width: 16, height: 16))
            accent.setFill(); circle.fill()
            UIColor.systemBackground.setStroke(); circle.lineWidth = 1.5; circle.stroke()
        }
        let attributes: [NSAttributedString.Key: Any] = [.font: UIFont.systemFont(ofSize: 11), .foregroundColor: UIColor.secondaryLabel]
        for value in marks {
            let text = String(value) as NSString
            text.draw(at: CGPoint(x: x(value)-text.size(withAttributes: attributes).width/2, y: y+9), withAttributes: attributes)
        }
    }
    private func move(lower: Bool, index: Int) {
        if lower { low = max(0, min(index, high)) } else { high = min(steps.count-1, max(low, index)) }
        setNeedsDisplay(); setNeedsLayout(); changed?(low, high)
    }
    private func track(_ touch: UITouch, start: Bool) {
        let point = touch.location(in: self).x
        let a = x(steps[low]), b = x(steps[high])
        if start || a == b { lowerHandle = a == b ? point < a : abs(point-a) < abs(point-b) }
        let closest = steps.indices.min { abs(x(steps[$0])-point) < abs(x(steps[$1])-point) } ?? 0
        move(lower: lowerHandle, index: closest)
    }
    override func beginTracking(_ touch: UITouch, with event: UIEvent?) -> Bool { track(touch, start: true); return true }
    override func continueTracking(_ touch: UITouch, with event: UIEvent?) -> Bool { track(touch, start: false); return true }
}
