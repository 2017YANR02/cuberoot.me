import SwiftUI
import WatchKit

@main
struct CubeRootWatchApp: App {
    @StateObject private var model = WatchTimerModel()
    @Environment(\.scenePhase) private var scenePhase
    var body: some Scene {
        WindowGroup {
            NavigationStack {
                #if targetEnvironment(simulator)
                if ProcessInfo.processInfo.arguments.contains("--cube-scene-preview") {
                    WatchScenePreview()
                } else if ProcessInfo.processInfo.arguments.contains("--cube-replay-preview"),
                          let json = ProcessInfo.processInfo.environment["CUBEROOT_REPLAY"],
                          let record = try? JSONDecoder().decode(WatchTimerRecord.self, from: Data(json.utf8)) {
                    WatchReplayView(record: record, language: "zh")
                } else { WatchTimerView(model: model) }
                #else
                WatchTimerView(model: model)
                #endif
            }
                .onChange(of: scenePhase) { _, value in model.sceneActive(value == .active, state: String(describing: value)) }
        }
    }
}

#if targetEnvironment(simulator)
/** Exercises the production native mesh adapter; never compiled into a device app. */
private struct WatchScenePreview: View {
    @StateObject private var display = WatchCubeScene()
    var body: some View {
        WatchLiveCubeView(display: display, language: "zh")
            .onAppear {
                display.receive(["kind": "snapshot", "facelets": "UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB"], now: 1000)
            }
            .task {
                guard let json = ProcessInfo.processInfo.environment["CUBEROOT_SCENE_EVENTS"],
                      let events = try? JSONSerialization.jsonObject(with: Data(json.utf8)) as? [[String: Any]] else { return }
                var time = 1000.0
                for var event in events {
                    do { try await Task.sleep(for: .seconds(1)) } catch { return }
                    time += 1000; event["timestamp"] = time
                    display.receive(event, now: time)
                }
            }
    }
}
#endif

// A rectangular scroll viewport extends beyond the usable width at the
// rounded corners. Keep custom content inset and let native List manage its own margins.
private extension View {
    func watchContentInsets() -> some View {
        padding(.horizontal, 12)
            .padding(.bottom, 12)
    }
}

// Keep the current event readable while the timer locks switching.
private struct EventPickerStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.opacity(configuration.isPressed ? 0.65 : 1)
    }
}

struct WatchTimerView: View {
    @ObservedObject var model: WatchTimerModel
    @ScaledMetric(relativeTo: .footnote) private var scrambleHeight: CGFloat = 50
    @ScaledMetric(relativeTo: .footnote) private var wideMoveSize: CGFloat = 11
    private var usesWideMoves: Bool { model.displaySlot?.usesWideMoves == true }
    @GestureState private var touching = false
    private var timerPress: some Gesture {
        DragGesture(minimumDistance: 0, coordinateSpace: .global)
            .updating($touching) { _, down, _ in down = true }
            .onChanged { value in
                model.timerTouch(moved: hypot(value.translation.width, value.translation.height) > 10)
            }
            .onEnded { value in
                model.finishTimerTouch(cancelled: hypot(value.translation.width, value.translation.height) > 10)
            }
    }
    @State private var showsEvents = false
    @State private var showsCube = false
    @State private var stats: [WatchCubeConnection.StatRow] = []
    var body: some View {
        GeometryReader { geometry in
            ScrollView {
                VStack(spacing: 3) {
                    if model.generationFailed {
                        Button(model.text("retryGeneration")) { model.retryGeneration() }
                    }
                    if let error = model.errorKey {
                        Text(model.text(error)).font(.footnote)
                        if error == "storageError" { Button(model.text("retry")) { model.retryStorage() } }
                    }
                    if model.state.outbox.count >= 1000 { Text(model.text("full")).font(.footnote) }
                    // One tap surface covers the full content viewport, including whitespace.
                    // Controls are siblings so opening the device picker cannot start a solve.
                    VStack(spacing: 3) {
                        if model.phase != "running" {
                            Group {
                                if let slot = model.state.current {
                                    WatchScrambleText(scramble: slot.scramble, slotID: slot.id, cube: model.cube)
                                } else if model.generating {
                                    HStack(spacing: 6) {
                                        ProgressView().controlSize(.small).frame(width: 20, height: 20)
                                        Text(model.text("generating")).font(.footnote)
                                    }
                                } else {
                                    Text(model.text(model.generationFailed ? "generationFailed" : model.state.unsupported ? "unsupported" : "empty"))
                                        .font(.footnote)
                                }
                            }
                            .font(usesWideMoves ? .system(size: wideMoveSize, design: .monospaced)
                                         : .system(.footnote, design: .monospaced))
                            .fixedSize(horizontal: false, vertical: true)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .frame(minHeight: model.displaySlot?.event == "333" ? scrambleHeight : nil)
                        }
                        Text(model.display)
                            .foregroundStyle(model.phase == "holding" ? Color.red :
                                (model.phase == "ready" || model.cubeArmed ? Color.green : Color.primary))
                            .font(.system(size: model.phase == "running" ? 42 : (usesWideMoves ? 31 : 36), weight: .semibold, design: .rounded))
                            .monospacedDigit().minimumScaleFactor(0.5).lineLimit(1)
                        if model.phase != "running" {
                            Spacer(minLength: 0)
                        }
                        WatchPreviewWithStats(model: model, cube: model.cube, stats: stats,
                                              width: geometry.size.width, height: geometry.size.height)
                    }
                    // Fill short pages down to the safe edge. Keep actions below the rounded corners.
                    .padding(.bottom, model.phase == "running" ? 0 : min(22, geometry.safeAreaInsets.bottom))
                    .frame(maxWidth: .infinity,
                           minHeight: geometry.size.height + (model.phase == "running" ? 0 : geometry.safeAreaInsets.bottom),
                           alignment: model.phase == "running" ? .center : .top)
                    .contentShape(Rectangle())
                    .simultaneousGesture(timerPress)
                    .onChange(of: touching) { _, down in
                        if !down { model.finishTimerTouch(cancelled: true) }
                    }
                    .onDisappear { model.finishTimerTouch(cancelled: true) }
                    .accessibilityAction { model.tapTimer() }
                    if model.phase != "running" {
                        WatchTimerReset(model: model, cube: model.cube)
                    }
                    if model.phase == "inspecting" {
                        Button(model.text("cancel")) { model.cancelInspection() }
                    }
                    if model.phase != "running", model.state.lastSolve?.moves?.isEmpty == false {
                        Button { model.reviewing = true } label: {
                            Text(model.text("replay")).frame(maxWidth: .infinity)
                        }
                        .font(.caption2)
                    }
                }
                .padding(.horizontal, model.phase == "running" ? 0 : 12)
            }
            .scrollDisabled(model.phase == "running")
        }
        .toolbar {
            if model.phase != "running" {
                ToolbarItem(placement: .topBarLeading) {
                    let event = model.displaySlot?.event ?? model.state.selectedEvent ?? "333"
                    let option = model.cube.events.first { $0.id == event }
                    // watchOS hides the clock if leading items grow too wide.
                    let eventWidth = min(76, max(44, WKInterfaceDevice.current().screenBounds.width - 124))
                    HStack(spacing: 5) {
                        Button { showsEvents = true } label: {
                            HStack(spacing: 4) {
                                Image("event-\(option?.training == true ? "333" : event)")
                                    .resizable().scaledToFit().frame(width: 15, height: 15)
                                Text(option?.name(model.state.language) ?? model.state.current?.eventName ?? event)
                                    .lineLimit(1).minimumScaleFactor(0.75)
                                Image(systemName: "chevron.down")
                            }
                            .font(.caption2)
                            .frame(maxWidth: eventWidth, minHeight: 36, alignment: .leading)
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(EventPickerStyle())
                        .disabled(model.phase != "idle" || model.state.draft != nil)
                        Button { showsCube = true } label: {
                            Image("bluetooth")
                                .resizable().scaledToFit().frame(width: 21, height: 21)
                                .frame(width: 36, height: 36)
                                .contentShape(Rectangle())
                        }
                        .accessibilityLabel(model.text("cube"))
                        .layoutPriority(1)
                    }
                    .buttonStyle(.plain)
                }
            }
        }
        .task(id: [model.displaySlot?.sessionId, model.displaySlot?.event, model.state.lastSolve?.id]) {
            guard let slot = model.displaySlot else { stats = []; return }
            var records = model.state.history ?? model.state.outbox
            if let last = model.state.lastSolve, !records.contains(where: { $0.id == last.id }) { records.append(last) }
            stats = model.cube.timerStats(records, slot: slot)
        }
        .onAppear {
            #if DEBUG
            // Device tools cannot tap watchOS; inspect the existing persisted
            // solve without synthesizing a record or changing its contents.
            if ProcessInfo.processInfo.arguments.contains("--review-last-solve"), model.state.lastSolve != nil {
                model.reviewing = true
            }
            #endif
        }
        .sheet(isPresented: $showsEvents) {
            NavigationStack {
                List {
                    ForEach(model.cube.events) { option in
                        Button {
                            model.selectEvent(option)
                            showsEvents = false
                        } label: {
                            HStack {
                                Image("event-\(option.training ? "333" : option.id)").resizable().scaledToFit().frame(width: 18, height: 18)
                                Text(option.name(model.state.language))
                                Spacer()
                                if option.id == (model.state.current?.event ?? model.state.selectedEvent) {
                                    Image(systemName: "checkmark")
                                }
                            }
                        }
                    }
                    if model.state.selectedEvent != nil && !model.state.batchId.isEmpty {
                        Button(model.text("followPhone")) { model.selectEvent(nil); showsEvents = false }
                    }
                }.navigationTitle(model.text("event"))
            }
        }
        .sheet(isPresented: $showsCube) { WatchCubePicker(model: model, cube: model.cube) }
        .sheet(isPresented: $model.reviewing) {
            NavigationStack {
                if let record = model.state.lastSolve { WatchReplayView(record: record, language: model.state.language, display: model.replayDisplay, history: model.state.history ?? model.state.outbox, onUseScramble: { model.useReplayScramble(record) }, onFeedback: { model.replayFeedback(record, ok: $0) }) }
            }
        }
        .onChange(of: model.state.lastSolve?.id) { _, _ in
            if model.state.lastSolve?.moves?.isEmpty == false { model.reviewing = true }
        }
    }
}

/// SwiftUI's equivalent of the report's inline wrapping. All notation and grouping
/// arrive from StepMoveList's shared projection; this only measures native views.
private struct WatchReportFlow: Layout {
    private func proposal(for subview: LayoutSubview, width: CGFloat) -> ProposedViewSize {
        ProposedViewSize(width: min(width, subview.sizeThatFits(.unspecified).width), height: nil)
    }

    private func arrange(_ subviews: Subviews, width: CGFloat) -> (CGSize, [CGPoint]) {
        var points: [CGPoint] = []
        var x: CGFloat = 0, y: CGFloat = 0, rowHeight: CGFloat = 0
        var row: [(index: Int, height: CGFloat)] = []
        func alignRow() {
            for item in row { points[item.index].y += (rowHeight - item.height) / 2 }
            row.removeAll(keepingCapacity: true)
        }
        for subview in subviews {
            let size = subview.sizeThatFits(proposal(for: subview, width: width))
            if x > 0 && x + size.width > width { alignRow(); x = 0; y += rowHeight + 4; rowHeight = 0 }
            row.append((points.count, size.height))
            points.append(CGPoint(x: x, y: y))
            x += size.width + 4
            rowHeight = max(rowHeight, size.height)
        }
        alignRow()
        return (CGSize(width: width, height: y + rowHeight), points)
    }
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width.flatMap { $0.isFinite && $0 > 0 ? $0 : nil } ?? 180
        return arrange(subviews, width: width).0
    }
    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let (_, points) = arrange(subviews, width: bounds.width)
        for (index, subview) in subviews.enumerated() {
            subview.place(at: CGPoint(x: bounds.minX + points[index].x, y: bounds.minY + points[index].y),
                          proposal: self.proposal(for: subview, width: bounds.width))
        }
    }
}

/// Native drawing only. The shared report sends every section, label, row and action.
private struct WatchReportNodeView: View {
    let node: ReportNode
    @ObservedObject var display: WatchCubeScene
    let replay: WatchReplayState
    let language: String
    let replaySharingAvailable: Bool
    let dispatch: (ReportAction) -> Void
    private func child(_ item: ReportNode) -> WatchReportNodeView {
        WatchReportNodeView(node: item, display: display, replay: replay, language: language,
                            replaySharingAvailable: replaySharingAvailable, dispatch: dispatch)
    }
    private func icon(_ value: String) -> String {
        ["check":"checkmark", "copy":"doc.on.doc", "share":"square.and.arrow.up", "thumb-up":"hand.thumbsup", "thumb-down":"hand.thumbsdown", "start":"backward.end.fill", "end":"forward.end.fill", "back":"backward.frame.fill", "next":"forward.frame.fill", "play":"play.fill", "pause":"pause.fill", "swap":"arrow.left.arrow.right"][value] ?? value
    }
    private func fill(_ value: String) -> Color {
        let v = UInt32(value.replacingOccurrences(of: "#", with: ""), radix: 16) ?? 0
        return Color(red: Double((v >> 16) & 255)/255, green: Double((v >> 8) & 255)/255, blue: Double(v & 255)/255)
    }
    private var label: some View {
        HStack(spacing: 3) {
            if let image = node.icon { Image(systemName: icon(image)) }
            else { Text(node.text ?? "") }
            ForEach(node.children ?? []) { child($0) }
        }.accessibilityLabel(node.text ?? "")
    }
    // Inline text is split only for native line measurement, never for analysis or seek rules.
    private func fragments(_ items: [ReportNode], prefix: String = "") -> [ReportNode] {
        items.flatMap { item -> [ReportNode] in
            let path = prefix + item.id + ":"
            if item.kind == "group", item.layout == "flow" { return fragments(item.children ?? [], prefix: path) }
            if item.kind == "moves", let tokens = item.tokens, item.action != nil {
                return tokens.enumerated().map { index, token in
                    ReportNode(id: path + String(index), kind: "button", text: token.token, className: item.className, action: token.before)
                }
            }
            if item.kind == "text", item.href == nil {
                return (item.text ?? "").split(separator: " ", omittingEmptySubsequences: true).enumerated().map { index, word in
                    ReportNode(id: path + String(index), kind: "text", text: String(word), className: item.className, title: item.title)
                }
            }
            return [ReportNode(id: path, kind: item.kind, text: item.text, className: item.className, layout: item.layout, title: item.title, icon: item.icon, children: item.children, action: item.action, disabled: item.disabled, selected: item.selected, value: item.value, options: item.options, columns: item.columns, rows: item.rows, state: item.state, href: item.href, fills: item.fills, tokens: item.tokens, segments: item.segments)]
        }
    }
    var body: some View {
        rendered.opacity(node.state == "future" ? 0.42 : 1)
            .foregroundStyle(node.state == "now" || node.selected == true ? Color.accentColor : Color.primary)
    }
    private var rendered: AnyView {
        if let href = node.href,
           let url = URL(string: href.hasPrefix("/") ? "https://cuberoot.me" + (language == "zh" ? "/zh" : "") + href : href),
           ["http", "https"].contains(url.scheme?.lowercased() ?? "") {
            var content = node; content.href = nil
            return AnyView(ShareLink(item: url) {
                HStack(spacing: 3) {
                    child(content)
                    Image(systemName: "square.and.arrow.up").accessibilityHidden(true)
                }
            }.accessibilityHint(WatchCopy.text("shareLink", language: language)))
        }
        switch node.kind {
        case "text":
            return AnyView(Text(node.text ?? "").fixedSize(horizontal: false, vertical: true)
                .font(node.className == "rc-summary-big" ? .title3.monospacedDigit() : .caption)
                .help(node.title ?? ""))
        case "color":
            return AnyView(HStack(spacing: 0) { ForEach(Array((node.fills ?? []).enumerated()), id: \.offset) { _, color in Rectangle().fill(fill(color)).frame(width: 7, height: 10) } })
        case "button":
            if node.action?.type == "share" {
                guard replaySharingAvailable, let url = URL(string: replay.shareUrl) else { return AnyView(EmptyView()) }
                return AnyView(ShareLink(item: url) { label }.disabled(node.disabled == true))
            }
            if node.action?.type == "copy-notation" {
                return AnyView(ShareLink(item: replay.clipboard) { label }.disabled(node.disabled == true))
            }
            return AnyView(Button { if let action = node.action { dispatch(action) } } label: { label }
                .buttonStyle(.plain).disabled(node.disabled == true).padding(.vertical, 3).help(node.title ?? ""))
        case "toggle":
            return AnyView(Toggle(node.text ?? "", isOn: Binding(get: { node.value?.bool ?? false }, set: { value in
                if var action = node.action { action.value = .bool(value); dispatch(action) }
            })))
        case "select":
            return AnyView(Picker(node.text ?? "", selection: Binding(get: { node.value?.number ?? 0 }, set: { value in
                if var action = node.action { action.value = .number(value); dispatch(action) }
            })) { ForEach(node.options ?? [], id: \.value) { Text($0.label).tag($0.value) } }.pickerStyle(.navigationLink))
        case "bar":
            return AnyView(GeometryReader { geometry in
                HStack(spacing: 0) { ForEach(node.segments ?? []) { segment in
                    Rectangle().fill(Color.accentColor.opacity(max(0.4,1-Double(segment.tone)*0.12))).frame(width: geometry.size.width*segment.fraction).accessibilityLabel(segment.label)
                } }
            }.frame(height: 8).accessibilityLabel(node.text ?? ""))
        case "moves":
            return AnyView(WatchReportFlow { ForEach(fragments([node])) { item in
                if item.kind == "moves" { Text(item.text ?? "").font(.caption.monospaced()) }
                else { child(item).font(.caption.monospaced()) }
            } })
        case "dialog":
            return AnyView(Button {
                if let action = node.action { dispatch(action) }
            } label: {
                Text(node.shortText ?? node.text ?? "").font(.caption).multilineTextAlignment(.center)
            }
            .accessibilityLabel(Text(node.text ?? ""))
            .sheet(isPresented: Binding(get: { node.selected == true }, set: { presented in
                if !presented { dispatch(ReportAction(type: "dialog")) }
            })) {
                ScrollView {
                    VStack(alignment: .leading, spacing: 8) { ForEach(node.children ?? []) { child($0) } }
                        .watchContentInsets()
                }.navigationTitle(node.text ?? "")
            })
        case "table":
            return AnyView(ScrollView(.horizontal) {
                Grid(alignment: .leading, horizontalSpacing: 12, verticalSpacing: 8) {
                    GridRow { Text(" "); ForEach(node.columns ?? []) { child($0).fixedSize() } }
                    ForEach(node.rows ?? []) { row in
                        GridRow {
                            if let head = row.head { child(head).fixedSize() } else { Text(row.label) }
                            ForEach(row.cells) { child($0).fixedSize() }
                        }
                    }
                }.font(.caption.monospacedDigit()).fixedSize()
            }.defaultScrollAnchor(.leading))
        case "slot":
            switch node.id {
            case "cube": return AnyView(WatchLiveCubeView(display: display, language: language))
            case "elapsed": return AnyView(Text(replay.timeText).font(.caption.monospacedDigit()))
            case "timeline": return AnyView(timeline)
            default: return AnyView(EmptyView())
            }
        default:
            if node.id == "detail-actions" {
                return AnyView(HStack(spacing: 4) { ForEach(node.children ?? []) { child($0) } })
            }
            if node.layout == "flow" { return AnyView(WatchReportFlow { ForEach(fragments(node.children ?? [])) { child($0) } }) }
            if node.layout == "row" { return AnyView(ViewThatFits(in: .horizontal) {
                HStack(alignment: .center, spacing: 6) { ForEach(node.children ?? []) { child($0).fixedSize(horizontal: true, vertical: false) } }
                VStack(alignment: .leading, spacing: 6) { ForEach(node.children ?? []) { child($0) } }
            }) }
            return AnyView(VStack(alignment: .leading, spacing: 8) { ForEach(node.children ?? []) { child($0) } }.frame(maxWidth: .infinity, alignment: .leading))
        }
    }
    private var timeline: some View {
        VStack(spacing: 4) {
            Slider(value: Binding(get: { replay.timeMs }, set: { dispatch(ReportAction(type: "time", value: .number($0))) }), in: 0...max(1, replay.totalMs))
            GeometryReader { geometry in
                ZStack(alignment: .leading) {
                    ForEach(replay.timelineSegments) { segment in
                        Rectangle().fill(Color.accentColor.opacity(segment.pause ? 0.26 : max(0.64, 1 - Double(segment.shade) * 0.12)))
                            .frame(width: max(0, geometry.size.width * (segment.toMs-segment.fromMs)/max(1,replay.totalMs)))
                            .offset(x: geometry.size.width*segment.fromMs/max(1,replay.totalMs))
                    }
                }
            }.frame(height: 8)
            GeometryReader { geometry in
                HStack(spacing: 1) {
                    ForEach(replay.timeline) { stage in
                        Button { dispatch(ReportAction(type: "time", value: .number(stage.fromMs))) } label: {
                            VStack(spacing: 2) { Text(stage.timeText); Text(stage.label) }.font(.system(size: 8)).lineLimit(1)
                                .frame(width: max(1,(geometry.size.width-CGFloat(replay.timeline.count))*stage.ms/max(1,replay.totalMs)),height:28)
                        }.buttonStyle(.plain)
                    }
                }
            }.frame(height: 28)
        }
    }
}

private struct WatchReplayView: View {
    let record: WatchTimerRecord
    let language: String
    @StateObject var display = WatchCubeScene()
    var history: [WatchTimerRecord] = []
    var onUseScramble: (() -> Void)? = nil
    var onFeedback: ((Bool?) -> Void)? = nil
    @State private var appliedEffect = 0
    @State private var replaySharingAvailable = false
    @Environment(\.scenePhase) private var scenePhase
    var body: some View {
        ScrollView {
            if let replay = display.replay, let document = replay.document {
                WatchReportNodeView(node: document, display: display, replay: replay, language: language,
                                    replaySharingAvailable: replaySharingAvailable) { action in
                    display.command(["kind":"replay-action", "action":action.object])
                }
                .watchContentInsets()
            } else { ProgressView() }
        }
        .task(id: scenePhase) {
            replaySharingAvailable = false
            guard scenePhase == .active,
                  let url = URL(string: "https://cuberoot.me/api/installed-forum") else { return }
            while !Task.isCancelled {
                let request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 5)
                let response = try? await URLSession.shared.data(for: request)
                guard !Task.isCancelled else { return }
                if let (data, metadata) = response, (metadata as? HTTPURLResponse)?.statusCode == 200 {
                    replaySharingAvailable = (try? JSONDecoder().decode([String: Bool].self, from: data))?["available"] == true
                } else {
                    replaySharingAvailable = false
                }
                do { try await Task.sleep(for: .seconds(60)) } catch { return }
            }
        }
        .onAppear {
            display.setReplayVisible(true)
            display.setAwake(scenePhase == .active, foreground: scenePhase != .background)
            guard let json = try? WatchTimerDisk.json(record),
                  let object = try? JSONSerialization.jsonObject(with: Data(json.utf8)) else { return }
            // The shared comparison uses the latest 12 completed recordings of this event.
            // Encode them individually so a large log never duplicates the entire watch history.
            let previous = history.filter {
                $0.id != record.id && $0.slot.event == record.slot.event && $0.ts <= record.ts &&
                $0.penalty != "DNF" && $0.moves?.isEmpty == false
            }.sorted { $0.ts > $1.ts }.prefix(12)
            var historyObjects: [Any] = []
            var remaining = 512 * 1024
            for entry in previous {
                guard let data = try? JSONEncoder().encode(entry), data.count <= remaining,
                      let item = try? JSONSerialization.jsonObject(with: data) else { break }
                historyObjects.append(item)
                remaining -= data.count
            }
            display.command(["kind":"replay-load", "record":object, "language":language, "history":historyObjects, "capabilities":[
                "canUse":onUseScramble != nil, "canFeedback":onFeedback != nil,
                "date":["short":Date(timeIntervalSince1970: record.ts / 1000).formatted(date: .numeric, time: .omitted),
                        "full":Date(timeIntervalSince1970: record.ts / 1000).formatted(date: .numeric, time: .standard)]
            ]])
        }
        .onChange(of: display.replay?.effect?.id) { _, _ in
            guard let effect = display.replay?.effect, effect.id > appliedEffect else { return }
            appliedEffect = effect.id
            if effect.type == "feedback" { onFeedback?(effect.value) }
            if effect.type == "use-scramble" { onUseScramble?() }
        }
        .onDisappear { display.setReplayVisible(false); display.clear() }
        .onChange(of: scenePhase) { _, phase in display.setAwake(phase == .active, foreground: phase != .background) }
    }
}

private struct WatchScrambleText: View {
    let scramble: String
    let slotID: String
    @ObservedObject var cube: WatchCubeConnection
    private var content: AttributedString {
        guard cube.phase == "connected", let guidance = cube.guidance, guidance.contextId == slotID else {
            return AttributedString(scramble)
        }
        if guidance.matched == true {
            var text = AttributedString(scramble)
            text.foregroundColor = Color(uiColor: .lightGray)
            return text
        }
        guard let hint = guidance.hint else { return AttributedString(scramble) }
        var parts: [(String, Color)] = hint.done.map { ($0, Color(uiColor: .lightGray)) }
        if let current = hint.current { parts.append((current, .green)) }
        parts += hint.pending.map { ($0, .primary) }
        var text = AttributedString()
        for (index, part) in parts.enumerated() {
            var token = AttributedString((index == 0 ? "" : " ") + part.0)
            token.foregroundColor = part.1
            text.append(token)
        }
        return text
    }
    var body: some View { Text(content) }
}

private extension WatchTimerSlot {
    var usesWideMoves: Bool { ["444", "555", "666", "777"].contains(event) }
    var hasNativeNet: Bool {
        localFacelets != nil || usesWideMoves || ["222", "pyra", "skewb"].contains(event)
    }
}

private struct WatchPreviewWithStats: View {
    @ObservedObject var model: WatchTimerModel
    @ObservedObject var cube: WatchCubeConnection
    let stats: [WatchCubeConnection.StatRow]
    let width: CGFloat
    let height: CGFloat
    @ScaledMetric(relativeTo: .footnote) private var statSize: CGFloat = 12
    private func stat(_ row: WatchCubeConnection.StatRow) -> some View {
        HStack(spacing: 3) {
            if !row.label.isEmpty { Text(row.label).fontWeight(.light) }
            Text(row.value).monospacedDigit()
        }
        .font(.system(size: statSize))
    }
    private var statRail: some View {
        VStack(alignment: .leading, spacing: 1) {
            ForEach(stats, id: \.label) { stat($0) }
        }
    }
    var body: some View {
        let previewWidth = min(84, width * 0.38)
        let preview = WatchCubePreview(model: model, cube: cube, previewWidth: previewWidth,
                                       liveHeight: min(150, height * (model.phase == "running" ? 0.65 : 0.46)))
        if model.phase == "running" || (cube.phase == "connected" && model.cubeSupportsCurrentEvent) {
            preview
        } else if model.displaySlot?.hasNativeNet != true && model.displaySlot?.previewPng == nil
                    && !(model.state.current == nil && model.displaySlot?.event == "333") {
            // With no diagram, use both columns so longer scrambles leave room for averages.
            ViewThatFits(in: .horizontal) {
                Grid(alignment: .leading, horizontalSpacing: 12, verticalSpacing: 1) {
                    ForEach(Array(stride(from: 0, to: stats.count, by: 2)), id: \.self) { i in
                        GridRow {
                            stat(stats[i])
                            if i + 1 < stats.count { stat(stats[i + 1]) }
                        }
                    }
                }
                statRail
            }
        } else {
            HStack(spacing: 8) {
                statRail
                    .minimumScaleFactor(0.7)
                    .lineLimit(1)
                    .frame(width: max(0, min(74, width - previewWidth - 32)), alignment: .leading)
                preview
            }
            .frame(maxWidth: .infinity)
        }
    }
}

private struct WatchCubePreview: View {
    @ObservedObject var model: WatchTimerModel
    @ObservedObject var cube: WatchCubeConnection
    let previewWidth: CGFloat
    let liveHeight: CGFloat
    var body: some View {
        if cube.phase == "connected" && model.cubeSupportsCurrentEvent {
            WatchLiveCubeView(display: cube.display, language: model.state.language, height: liveHeight)
            if cube.timingLate { Text(model.text("timingLate")).font(.footnote) }
        } else if model.phase != "running", let slot = model.displaySlot, slot.previewPng == nil, slot.hasNativeNet {
            WatchLocalScramblePreview(slot: slot, label: model.text("preview"), cube: cube, width: previewWidth)
                .opacity(model.state.current == nil ? 0.35 : 1)
                .accessibilityHidden(model.state.current == nil)
        } else if model.state.current == nil && model.displaySlot?.event == "333" {
            Color.clear.frame(width: previewWidth, height: previewWidth * 0.75)
        } else if model.phase != "running", let png = model.state.current?.previewPng,
                  let data = Data(base64Encoded: png), let preview = UIImage(data: data) {
            Image(uiImage: preview).resizable().scaledToFit()
                .frame(maxWidth: previewWidth, maxHeight: previewWidth * 0.75)
                .accessibilityLabel(model.text("preview"))
        }
    }
}

private struct WatchLocalScramblePreview: View {
    let slot: WatchTimerSlot
    let label: String
    let cube: WatchCubeConnection
    let width: CGFloat
    @State private var preview: WatchCubeConnection.ScramblePreview?
    var body: some View {
        Canvas { [preview] context, size in
            guard let preview else { return }
            let scale = min(size.width / preview.width, size.height / preview.height)
            context.translateBy(x: (size.width - preview.width * scale) / 2,
                                y: (size.height - preview.height * scale) / 2)
            for cell in preview.cells {
                var path = Path()
                if let points = cell.points {
                    for (i, point) in points.enumerated() {
                        let p = CGPoint(x: point[0] * scale, y: point[1] * scale)
                        if i == 0 { path.move(to: p) } else { path.addLine(to: p) }
                    }
                    path.closeSubpath()
                } else if let x = cell.x, let y = cell.y {
                    path.addRect(CGRect(x: x * scale, y: y * scale, width: scale, height: scale))
                }
                context.fill(path, with: .color(Color(red: cell.color[0], green: cell.color[1], blue: cell.color[2])))
                context.stroke(path, with: .color(.black), lineWidth: max(0.5, preview.stroke * scale))
            }
        }
        // Keep a real, sized view mounted while loading. An initially empty
        // Group has no child whose onAppear can initialize the preview.
        .frame(width: width, height: width * 0.75)
        .accessibilityLabel(label)
        .task(id: slot.id) { preview = slot.scramble.isEmpty ? nil : cube.scramblePreview(slot) }
    }
}

private struct WatchTimerReset: View {
    @ObservedObject var model: WatchTimerModel
    @ObservedObject var cube: WatchCubeConnection
    var body: some View {
        if cube.phase == "connected" && model.cubeSupportsCurrentEvent && cube.canReset {
            WatchCubeResetControl(model: model, cube: cube)
        }
    }
}

private struct WatchCubeResetControl: View {
    @ObservedObject var model: WatchTimerModel
    @ObservedObject var cube: WatchCubeConnection
    var body: some View {
        VStack(spacing: 6) {
            Button(model.text("resetState")) { cube.resetCube() }
                .disabled(cube.resetPhase == "pending" || model.phase == "running")
            Text(model.text("resetGyroHint")).font(.footnote)
            if cube.resetPhase == "pending" { ProgressView() }
            if cube.resetPhase == "success" { Text(model.text("stateReset")).font(.footnote) }
            if cube.resetPhase == "failed" { Text(model.text("resetFailed")).font(.footnote) }
        }
    }
}

struct WatchCubePicker: View {
    @ObservedObject var model: WatchTimerModel
    @ObservedObject var cube: WatchCubeConnection
    var body: some View {
        ScrollView {
            VStack(spacing: 10) {
                if cube.phase == "connected" {
                    Text(cube.name).font(.headline)
                    Text(model.text("connected"))
                    if cube.canReset { WatchCubeResetControl(model: model, cube: cube) }
                    if let battery = cube.battery { Text("\(battery)%") }
                    if !cube.lastMove.isEmpty { Text(cube.lastMove).font(.title2.monospaced()) }
                    Button(model.text("disconnect")) { cube.disconnect() }
                } else if cube.macPrompt {
                    Text(model.text("macHint")).font(.footnote)
                    TextField("AA:BB:CC:DD:EE:FF", text: $cube.macInput)
                    if cube.macInvalid { Text(model.text("macInvalid")).font(.footnote) }
                    Button(model.text("macConfirm")) { cube.submitMac() }
                    Button(model.text("macCancel")) { cube.cancelMac() }
                } else if cube.phase == "connecting" {
                    ProgressView(model.text("connecting"))
                } else {
                    if !cube.error.isEmpty { Text(model.text(cube.error)).font(.footnote) }
                    ForEach(cube.devices) { device in
                        Button(device.name) { cube.select(device.id) }
                    }
                    if cube.phase == "scanning" { Text(model.text("scanning")).font(.footnote) }
                    else {
                        if cube.devices.isEmpty { Text(model.text("noCube")).font(.footnote) }
                        Button(model.text("scan")) { cube.scan() }
                    }
                }
            }
            .watchContentInsets()
        }
        .navigationTitle(model.text("cube"))
        .onAppear { if cube.phase != "connected" && cube.phase != "connecting" { cube.scan() } }
        .onDisappear { cube.stopScan() }
    }
}
