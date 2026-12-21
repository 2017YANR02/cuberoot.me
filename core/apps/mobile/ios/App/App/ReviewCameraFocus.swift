import UIKit

/// Lives between the preview layer and the controls. Never composited into recorded frames.
final class ReviewCameraFocus: UIView {
    var selectPoint: ((CGPoint, Bool) -> Void)?
    var changeBias: ((Float) -> Void)?
    private let box = UIView()
    private let sun = UIImageView(image: UIImage(systemName: "sun.max.fill"))
    private let track = CAShapeLayer()
    private let badge = UILabel()
    private let yellow = UIColor.systemYellow
    private var range: ClosedRange<Float> = 0...0
    private var bias: Float = 0
    private var startBias: Float = 0
    private var dragging = false
    private var fade: DispatchWorkItem?
    private(set) var devicePoint: CGPoint?

    override init(frame: CGRect) {
        super.init(frame: frame)
        isMultipleTouchEnabled = true
        let tap = UITapGestureRecognizer(target: self, action: #selector(choose))
        let hold = UILongPressGestureRecognizer(target: self, action: #selector(choose))
        tap.require(toFail: hold)
        let slide = UIPanGestureRecognizer(target: self, action: #selector(adjust))
        slide.maximumNumberOfTouches = 1
        [tap, hold, slide].forEach(addGestureRecognizer)
        box.bounds.size = CGSize(width: 76, height: 76)
        box.layer.borderWidth = 1
        box.layer.borderColor = yellow.cgColor
        for edge in 0..<4 {
            let tick = UIView()
            tick.backgroundColor = yellow
            tick.frame = edge < 2 ? CGRect(x: edge * 71, y: 37, width: 5, height: 1)
                                   : CGRect(x: 37, y: (edge - 2) * 71, width: 1, height: 5)
            box.addSubview(tick)
        }
        sun.tintColor = yellow
        sun.bounds.size = CGSize(width: 22, height: 22)
        track.strokeColor = yellow.cgColor
        track.lineWidth = 1
        box.layer.addSublayer(track)
        box.addSubview(sun)
        badge.text = NSLocalizedString("AE/AF LOCK", comment: "")
        badge.font = .systemFont(ofSize: 13, weight: .semibold)
        badge.textColor = .black
        badge.textAlignment = .center
        badge.backgroundColor = yellow
        badge.layer.cornerRadius = 5
        badge.clipsToBounds = true
        badge.accessibilityTraits = .staticText
        for item in [box, badge] {
            item.isUserInteractionEnabled = false
            item.isHidden = true
            addSubview(item)
        }
    }
    required init?(coder: NSCoder) { nil }

    @objc private func choose(_ gesture: UIGestureRecognizer) {
        let hold = gesture is UILongPressGestureRecognizer
        if hold && gesture.state != .began {
            if gesture.state == .changed { slide(to: gesture.location(in: self).y) }
            else { endSlide() }
            return
        }
        let location = gesture.location(in: self)
        startY = location.y
        startBias = 0
        selectPoint?(location, hold)
    }

    private var startY: CGFloat = 0
    @objc private func adjust(_ gesture: UIPanGestureRecognizer) {
        if gesture.state == .began {
            startBias = bias
            startY = gesture.location(in: self).y - gesture.translation(in: self).y
        }
        switch gesture.state {
        case .began, .changed: slide(to: gesture.location(in: self).y)
        default: endSlide()
        }
    }

    private func slide(to y: CGFloat) {
        guard !box.isHidden, !sun.isHidden, dragging || abs(y - startY) > 5 else { return }
        dragging = true
        fade?.cancel()
        box.layer.removeAllAnimations()
        box.alpha = 1
        let value = startBias + Float(startY - y) / 48
        bias = min(range.upperBound, max(range.lowerBound, value))
        updateSun()
        changeBias?(bias)
    }

    private func endSlide() {
        guard dragging else { return }
        dragging = false
        updateSun()
        scheduleFade()
    }

    func clear() {
        fade?.cancel()
        dragging = false
        devicePoint = nil
        box.isHidden = true
        badge.isHidden = true
    }

    func show(_ point: CGPoint, at location: CGPoint, range: ClosedRange<Float>) {
        clear()
        devicePoint = point
        self.range = range
        bias = 0
        sun.isHidden = range.lowerBound == range.upperBound
        box.layer.removeAllAnimations()
        box.transform = .identity
        box.isHidden = false
        box.alpha = 1
        position(at: location)
        if !UIAccessibility.isReduceMotionEnabled {
            box.transform = CGAffineTransform(scaleX: 1.4, y: 1.4)
            UIView.animate(withDuration: 0.22, delay: 0, options: .curveEaseOut) { self.box.transform = .identity }
        }
        scheduleFade()
    }

    func confirmLock() {
        badge.isHidden = false
        UIAccessibility.post(notification: .announcement, argument: badge.text)
    }

    func position(at location: CGPoint) {
        box.center = CGPoint(x: min(bounds.width - 40, max(40, location.x)),
                             y: min(bounds.height - 40, max(40, location.y)))
        updateSun()
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        badge.bounds.size = CGSize(width: min(bounds.width, badge.intrinsicContentSize.width + 16), height: 24)
        badge.center = CGPoint(x: bounds.midX, y: safeAreaInsets.top + 62)
    }

    private func updateSun() {
        track.isHidden = !dragging
        guard !sun.isHidden else { return }
        let x: CGFloat = box.center.x + 72 < bounds.width ? 94 : -18
        let mid = min(bounds.height - 78, max(78, box.center.y)) - box.center.y + 38
        let fraction = bias / max(0.01, bias < 0 ? -range.lowerBound : range.upperBound)
        sun.center = CGPoint(x: x, y: mid - CGFloat(fraction) * 62)
        let path = UIBezierPath()
        path.move(to: CGPoint(x: x, y: mid - 76))
        path.addLine(to: CGPoint(x: x, y: sun.center.y - 14))
        path.move(to: CGPoint(x: x, y: sun.center.y + 14))
        path.addLine(to: CGPoint(x: x, y: mid + 76))
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        track.path = path.cgPath
        CATransaction.commit()
    }

    private func scheduleFade() {
        fade?.cancel()
        let work = DispatchWorkItem { [weak self] in
            guard let self else { return }
            UIView.animate(withDuration: 0.35) { self.box.alpha = 0.38 }
        }
        fade = work
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.6, execute: work)
    }
}
