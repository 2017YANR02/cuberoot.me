import UIKit

struct ReviewCameraControlsLayout {
    let panelFrame: CGRect
    let formatCenter: CGPoint
    let shutterCenter: CGPoint

    init(bounds: CGRect, safe: CGRect, tablet: Bool, expanded: Bool) {
        let landscape = bounds.width > bounds.height
        let compactPhone = !tablet && !landscape && bounds.width < 500
        let sideTrigger = landscape && !tablet
        formatCenter = CGPoint(x: sideTrigger ? max(50, safe.minX + 22) : safe.midX + (compactPhone ? 66 : 0),
                               y: sideTrigger ? bounds.midY : max(50, safe.minY + (compactPhone ? 37 : 22)))
        let width = min(450, max(0, safe.width - 16))
        panelFrame = CGRect(x: safe.midX - width / 2, y: bounds.maxY - 192, width: width, height: 184)
        if landscape || tablet {
            shutterCenter = CGPoint(x: min(safe.maxX - 40, bounds.maxX - min(154, bounds.width * 0.18)), y: bounds.midY)
        } else {
            shutterCenter = CGPoint(x: safe.midX, y: bounds.maxY - (expanded ? 256 : min(154, bounds.height * 0.2)))
        }
    }
}

/// Camera's two independent rows share column centers. Changing resolution also
/// changes the available frame rates without taking the user out of the sheet.
final class ReviewCameraFormatPanel: UIVisualEffectView {
    private let heading = UILabel()
    private let closeButton = UIButton(type: .system)
    private let captions = [UILabel(), UILabel()]
    private let optionsView = UIView()
    private var rows = [[UIButton](), [UIButton]()]
    private let choices: [ReviewCameraChoice]
    var didSelect: ((ReviewCameraChoice) -> Void)?
    var didClose: (() -> Void)?

    init(choices: [ReviewCameraChoice], active: ReviewCameraChoice, labels: [String: String]) {
        self.choices = choices
        let effect: UIVisualEffect
        if #available(iOS 26, *) {
            effect = UIGlassEffect(style: .regular)
        } else {
            effect = UIBlurEffect(style: .systemMaterialDark)
        }
        super.init(effect: effect)
        overrideUserInterfaceStyle = .dark
        layer.cornerCurve = .continuous
        layer.cornerRadius = 56
        clipsToBounds = true
        if #available(iOS 26, *) { cornerConfiguration = .corners(radius: .fixed(56)) }
        heading.text = labels["title"]
        heading.font = .systemFont(ofSize: 14.5, weight: .medium)
        heading.accessibilityTraits.insert(.header)
        for label in [heading] + captions {
            label.textColor = .white
            label.textAlignment = .center
            contentView.addSubview(label)
        }
        for (caption, key) in zip(captions, ["resolution", "frameRate"]) {
            caption.font = .systemFont(ofSize: 10.5)
            caption.text = labels[key]
        }
        var close = UIButton.Configuration.plain()
        close.image = UIImage(systemName: "xmark", withConfiguration: UIImage.SymbolConfiguration(pointSize: 17, weight: .medium))
        close.baseForegroundColor = .white
        close.background.backgroundColor = UIColor.black.withAlphaComponent(0.22)
        close.background.backgroundInsets = NSDirectionalEdgeInsets(top: 4, leading: 4, bottom: 4, trailing: 4)
        close.cornerStyle = .capsule
        closeButton.configuration = close
        closeButton.accessibilityLabel = labels["close"]
        closeButton.addAction(UIAction { [weak self] _ in self?.didClose?() }, for: .touchUpInside)
        contentView.addSubview(optionsView)
        contentView.addSubview(closeButton)
        update(active)
    }

    required init?(coder: NSCoder) { nil }

    func update(_ active: ReviewCameraChoice, animated: Bool = false) {
        if animated && window != nil && !UIAccessibility.isReduceMotionEnabled {
            UIView.transition(with: optionsView, duration: 0.16,
                              options: [.transitionCrossDissolve, .allowUserInteraction, .beginFromCurrentState]) {
                self.populate(active)
                self.layoutIfNeeded()
            }
        } else {
            populate(active)
        }
    }

    private func populate(_ active: ReviewCameraChoice) {
        for row in rows { for button in row { button.removeFromSuperview() } }
        rows = [[], []]
        for height in Set(choices.map(\.height)).sorted() {
            let options = choices.filter { $0.height == height }.sorted { $0.rate < $1.rate }
            if let choice = options.last(where: { $0.rate <= active.rate }) ?? options.first {
                addOption(choice.resolutionLabel, choice: choice, row: 0, checked: height == active.height)
            }
        }
        for choice in choices where choice.height == active.height {
            addOption(String(choice.rate), choice: choice, row: 1, checked: choice.rate == active.rate)
        }
        setNeedsLayout()
    }

    private func addOption(_ text: String, choice: ReviewCameraChoice, row: Int, checked: Bool) {
        let button = UIButton(type: .system)
        let name = checked ? "• " + text : text
        button.setTitle(name, for: .normal)
        button.titleLabel?.font = .systemFont(ofSize: 15, weight: .medium)
        button.setTitleColor(checked ? .systemYellow : .white, for: .normal)
        button.accessibilityLabel = text
        if checked { button.accessibilityTraits.insert(.selected) }
        button.addAction(UIAction { [weak self] _ in
            if !checked { self?.didSelect?(choice) }
        }, for: .touchUpInside)
        optionsView.addSubview(button)
        rows[row].append(button)
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        heading.frame = CGRect(x: 66, y: 6, width: bounds.width - 132, height: 44)
        closeButton.frame = CGRect(x: 20, y: 20, width: 44, height: 44)
        optionsView.frame = CGRect(x: 0, y: 61, width: bounds.width, height: 88)
        let columns = max(1, rows.map(\.count).max() ?? 1)
        let step = min(columns > 3 ? 54 : 61, (bounds.width - 86) / CGFloat(columns))
        let labelWidth: CGFloat = min(88, bounds.width - CGFloat(columns) * step)
        let width = CGFloat(columns) * step + labelWidth
        let start = max(0, (bounds.width - width) / 2 - (columns > 3 ? 14 : 2))
        for row in rows.indices {
            let y = CGFloat(44 * row)
            captions[row].frame = CGRect(x: max(0, start - (columns == 3 ? 29 : 0)), y: optionsView.frame.minY + y, width: labelWidth, height: 44)
            for (col, button) in rows[row].enumerated() {
                button.frame = CGRect(x: start + labelWidth + CGFloat(col) * step, y: y, width: step, height: 44)
            }
        }
    }
}
