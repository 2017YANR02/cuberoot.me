import SwiftUI
import WebKit

// Keep the indicator out of layout, including when macOS reserves a scrollbar gutter.
struct WorkbenchScrollIndicator: ViewModifier {
    @State private var position = ScrollPosition()
    @State private var visible: ScrollGeometry?
    @State private var dragStart: CGFloat?

    func body(content: Content) -> some View {
        content
            .scrollIndicators(.never, axes: .vertical)
            .scrollPosition($position)
            .onScrollGeometryChange(for: ScrollGeometry.self) { $0 } action: { old, new in
                // Expanding settings or resizing the window is not a scroll gesture.
                guard new.contentSize.height > new.containerSize.height,
                      new.contentSize == old.contentSize, new.containerSize == old.containerSize else {
                    visible = nil
                    return
                }
                if new.contentOffset.y != old.contentOffset.y { visible = new }
            }
            .overlay(alignment: .topTrailing) {
                if let visible { thumb(visible) }
            }
            .task(id: dragStart == nil ? visible : nil) {
                guard visible != nil, dragStart == nil else { return }
                do { try await Task.sleep(for: .milliseconds(Self.delayMS)) } catch { return }
                withAnimation(.easeOut(duration: Double(Self.fadeMS) / 1000)) { visible = nil }
            }
    }

    private func thumb(_ geometry: ScrollGeometry) -> some View {
        let viewport = geometry.containerSize.height
        let extent = geometry.contentSize.height
        let range = extent - viewport
        let track = max(0, viewport - 8)
        let height = min(track, max(24, track * viewport / extent))
        let travel = track - height
        let offset = min(range, max(0, geometry.contentOffset.y))
        return Capsule()
            .fill(.primary.opacity(Self.opacity))
            .frame(width: Self.thickness, height: height)
            .frame(width: 8)
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 0, coordinateSpace: .global)
                .onChanged { drag in
                    guard travel > 0 else { return }
                    if dragStart == nil { dragStart = offset }
                    let y = (dragStart ?? offset) + drag.translation.height * range / travel
                    position.scrollTo(y: min(range, max(0, y)))
                }
                .onEnded { _ in dragStart = nil })
            .offset(y: 4 + travel * offset / range)
            .accessibilityHidden(true)
            .transition(.opacity)
    }
}

// WebKit draws its own scrollbars, including those in nested panes. Use the
// same metrics and its native thumb so wheel, drag and keyboard input still work.
extension WorkbenchScrollIndicator {
    private static let thickness: CGFloat = 3
    private static let opacity = 0.26
    private static let delayMS = 300
    private static let fadeMS = 200

    static let webScript = WKUserScript(source: """
        (() => {
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(`
            * { scrollbar-gutter: auto !important; --cr-thumb: transparent; }
            *::-webkit-scrollbar { width: \(thickness)px !important; height: \(thickness)px !important; }
            *::-webkit-scrollbar-track, *::-webkit-scrollbar, *::-webkit-scrollbar-corner {
              background: transparent !important;
            }
            *::-webkit-scrollbar-thumb {
              background: var(--cr-thumb, transparent) !important;
              border: none !important;
              border-radius: 99px !important;
            }
          `);
          document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
          // WebKit repaints the thumb when the scroll owner's computed color changes.
          const pending = new WeakMap();
          document.addEventListener('scroll', event => {
            const el = event.target === document ? document.scrollingElement : event.target;
            if (!el || !el.style || (el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth)) return;
            clearTimeout(pending.get(el));
            const paint = fraction => el.style.setProperty('--cr-thumb',
                'color-mix(in srgb, currentColor ' + (\(opacity * 100) * fraction) + '%, transparent)');
            paint(1);
            function fade(start) {
              const remaining = 1 - (performance.now() - start) / \(fadeMS);
              if (remaining <= 0) {
                el.style.removeProperty('--cr-thumb');
                pending.delete(el);
                return;
              }
              paint(remaining * remaining);
              pending.set(el, setTimeout(() => fade(start), 25));
            }
            pending.set(el, setTimeout(() => fade(performance.now()), \(delayMS)));
          }, {capture:true, passive:true});
        })();
        """, injectionTime: .atDocumentStart, forMainFrameOnly: true, in: .defaultClient)
}
