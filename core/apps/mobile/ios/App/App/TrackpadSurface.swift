import UIKit
import SwiftUI

/// One uninterrupted contact sequence belongs to exactly one destination.
/// A change in touch count resets the centroid instead of jumping the pointer.
struct PadGesture {
    private var start = CGPoint.zero
    private var last = CGPoint.zero
    private var since = 0.0
    private var previous = 0.0
    private var lastClick = -1.0
    private var clickPoint = CGPoint.zero
    private var remainder = CGPoint.zero
    private var moved = false
    private var dragging = false
    private var count = 0
    private var ignoring = false
    var speed = 1.0
    var natural = true
    var emit: (String) -> Void = { _ in }
    static let holdTime = 0.36
    var tracking: Bool { count > 0 }
    private func center(_ points: [CGPoint]) -> CGPoint {
        CGPoint(x:points.map(\.x).reduce(0,+) / CGFloat(points.count),
                y:points.map(\.y).reduce(0,+) / CGFloat(points.count))
    }
    mutating func begin(_ points: [CGPoint],at time: TimeInterval) {
        guard !points.isEmpty else { return }
        if ignoring || points.count > 2 || (count == 1 && (dragging || moved)) {
            cancel()
            ignoring = true
            return
        }
        count = points.count
        start = center(points)
        last = start
        since = time
        previous = time
        moved = false
        remainder = .zero
    }
    mutating func hold() -> Bool {
        guard count == 1, !ignoring, !dragging, !moved else { return false }
        dragging = true
        lastClick = -1
        emit("b 0 1 1")
        return true
    }
    mutating func change(_ points: [CGPoint],at time: TimeInterval) {
        guard !ignoring, points.count == count, tracking else { return }
        let point = center(points)
        if !dragging && !moved && hypot(point.x-start.x,point.y-start.y) < 2.5 { return }
        moved = true
        lastClick = -1
        let dx = point.x - last.x, dy = point.y - last.y
        let velocity = hypot(dx,dy) / max(0.005,time - previous)
        let gain: CGFloat = count == 2 ? (natural ? 1.5 : -1.5) : speed * (1.1 + min(3.1,velocity / 340))
        let x = min(4096,max(-4096,dx * gain + remainder.x))
        let y = min(4096,max(-4096,dy * gain + remainder.y))
        last = point
        previous = time
        remainder = CGPoint(x:x-x.rounded(),y:y-y.rounded())
        if x.rounded() != 0 || y.rounded() != 0 {
            emit("\(count == 2 ? "w" : "m") \(Int(x.rounded())) \(Int(y.rounded()))")
        }
    }
    mutating func end(remaining: Int,at time: TimeInterval) {
        if !ignoring, tracking, !dragging, !moved, time-since < Self.holdTime {
            let right = count == 2
            let twice = !right && time-lastClick < 0.34 && hypot(start.x-clickPoint.x,start.y-clickPoint.y) < 32
            let button = right ? 1 : 0, clicks = twice ? 2 : 1
            emit("b \(button) 1 \(clicks)")
            emit("b \(button) 0 \(clicks)")
            lastClick = right || twice ? -1 : time
            clickPoint = start
        }
        if dragging { emit("b 0 0 1") }
        dragging = false
        count = 0
        ignoring = remaining > 0
    }
    mutating func cancel() {
        if dragging { emit("b 0 0 1") }
        lastClick = -1
        count = 0
        dragging = false
        ignoring = false
    }
}

struct TrackpadSurface: UIViewRepresentable {
    let client: TrackpadClient
    let speed: Double
    let natural: Bool
    func makeUIView(context: Context) -> Surface {
        let view = Surface()
        view.backgroundColor = .clear
        view.isMultipleTouchEnabled = true
        view.isAccessibilityElement = true
        view.accessibilityLabel = TrackpadPresenter.title
        view.accessibilityTraits = [.allowsDirectInteraction]
        view.client = client
        view.input.emit = { [weak client] data in client?.input(data) }
        return view
    }
    func updateUIView(_ view: Surface,context: Context) {
        view.input.speed = speed
        view.input.natural = natural
        view.isUserInteractionEnabled = client.ready
    }
    static func dismantleUIView(_ view: Surface,coordinator: ()) { view.reset() }

    final class Surface: UIView {
        weak var client: TrackpadClient?
        var input = PadGesture()
        private var hold: DispatchWorkItem?
        private var points = [CGPoint]()
        private var previousSize = CGSize.zero
        private var active = Set<UITouch>()
        override func layoutSubviews() {
            super.layoutSubviews()
            if bounds.size != previousSize { reset(); previousSize = bounds.size }
        }
        private func sample() {
            points = active.map { $0.location(in:self) }
            setNeedsDisplay()
        }
        func reset() {
            hold?.cancel()
            hold = nil
            input.cancel()
            active.removeAll()
            sample()
        }
        override func draw(_ rect: CGRect) {
            guard let ctx = UIGraphicsGetCurrentContext() else { return }
            ctx.setFillColor(tintColor.withAlphaComponent(0.21).cgColor)
            ctx.setStrokeColor(tintColor.withAlphaComponent(0.6).cgColor)
            for point in points {
                ctx.addEllipse(in:CGRect(x:point.x-24,y:point.y-24,width:48,height:48))
                ctx.drawPath(using:.fillStroke)
            }
        }
        override func touchesBegan(_ touches: Set<UITouch>,with event: UIEvent?) {
            hold?.cancel()
            if active.isEmpty { client?.beginTouch() }
            active.formUnion(touches)
            sample()
            input.begin(points,at:event?.timestamp ?? ProcessInfo.processInfo.systemUptime)
            if points.count == 1 {
                let action = DispatchWorkItem { [weak self] in
                    if self?.input.hold() == true { UIImpactFeedbackGenerator(style:.light).impactOccurred() }
                }
                hold = action
                DispatchQueue.main.asyncAfter(deadline:.now() + PadGesture.holdTime,execute:action)
            }
        }
        override func touchesMoved(_ touches: Set<UITouch>,with event: UIEvent?) {
            sample()
            input.change(points,at:event?.timestamp ?? ProcessInfo.processInfo.systemUptime)
        }
        override func touchesEnded(_ touches: Set<UITouch>,with event: UIEvent?) {
            hold?.cancel()
            let time = event?.timestamp ?? ProcessInfo.processInfo.systemUptime
            sample()
            input.change(points,at:time)
            active.subtract(touches)
            sample()
            input.end(remaining:active.count,at:time)
        }
        override func touchesCancelled(_ touches: Set<UITouch>,with event: UIEvent?) { reset() }
    }
}
