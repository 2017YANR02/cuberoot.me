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
    private var scrollsScramble: Bool {
        guard let event = model.displaySlot?.event else { return false }
        return ["555", "666", "777"].contains(event) && model.phase != "running"
    }

    @ViewBuilder private var notices: some View {
        if model.generationFailed {
            Button(model.text("retryGeneration")) { model.retryGeneration() }
        }
        if let error = model.errorKey {
            Text(model.text(error)).font(.footnote)
            if error == "storageError" { Button(model.text("retry")) { model.retryStorage() } }
        }
        if model.state.outbox.count >= 1000 { Text(model.text("full")).font(.footnote) }
    }

    private var scramble: some View {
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

    @ViewBuilder private var actions: some View {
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

    // The rail starts inside the curved corners. Use the same bottom edge
    // for short pages and for the pinned footer under long scrambles.
    private let footerInset: CGFloat = 15

    private func timerSurface(_ geometry: GeometryProxy) -> some View {
        VStack(spacing: 3) {
            if !scrollsScramble && model.phase != "running" { scramble }
            Text(model.display)
                .foregroundStyle(model.phase == "holding" ? Color.red :
                    (model.phase == "ready" || model.cubeArmed ? Color.green : Color.primary))
                .font(.system(size: model.phase == "running" ? 42 : (usesWideMoves ? 31 : 36), weight: .semibold, design: .rounded))
                .monospacedDigit().minimumScaleFactor(0.5).lineLimit(1)
            if !scrollsScramble && model.phase != "running" { Spacer(minLength: 0) }
            WatchPreviewWithStats(model: model, cube: model.cube, stats: stats,
                                  width: geometry.size.width, height: geometry.size.height)
        }
        .padding(.bottom, scrollsScramble || model.phase == "running" ? 0 : min(footerInset, geometry.safeAreaInsets.bottom))
        .frame(maxWidth: .infinity,
               minHeight: scrollsScramble ? nil : geometry.size.height + (model.phase == "running" ? 0 : geometry.safeAreaInsets.bottom),
               alignment: model.phase == "running" ? .center : .top)
        .contentShape(Rectangle())
        .simultaneousGesture(timerPress)
        .onChange(of: touching) { _, down in
            if !down { model.finishTimerTouch(cancelled: true) }
        }
        .onDisappear { model.finishTimerTouch(cancelled: true) }
        .accessibilityAction { model.tapTimer() }
    }

    var body: some View {
        GeometryReader { geometry in
            if scrollsScramble {
                // Only the lower region owns the zero-distance press. Keep the
                // native scroll view free to handle touch and Digital Crown input.
                VStack(spacing: 3) {
                    GeometryReader { viewport in
                        let line = UIFont.monospacedSystemFont(ofSize: wideMoveSize, weight: .regular).lineHeight
                        let available = max(0, viewport.size.height)
                        let height = available < line ? available : floor(available / line) * line
                        ScrollView {
                            VStack(spacing: 4) {
                                notices
                                scramble
                                actions
                            }
                            .padding(.trailing, 5)
                            .overlay(alignment: .trailing) {
                                GeometryReader { content in
                                    if content.size.height > height {
                                        let scale = height / content.size.height
                                        let y = content.frame(in: .named("scramble")).minY
                                        Capsule().fill(.secondary)
                                            .frame(width: 2, height: height * scale)
                                            .offset(y: -y * (1 + scale))
                                    }
                                }.frame(width: 2).allowsHitTesting(false)
                            }
                        }
                        .coordinateSpace(name: "scramble")
                        .frame(height: height)
                        .clipped()
                        .id(model.state.current?.id)
                        .scrollIndicators(.hidden)
                    }
                    timerSurface(geometry).fixedSize(horizontal: false, vertical: true)
                }
                .padding(.horizontal, 12)
                .padding(.bottom, -max(0, geometry.safeAreaInsets.bottom - footerInset))
            } else {
                ScrollView {
                    VStack(spacing: 3) {
                        notices
                        timerSurface(geometry)
                        actions
                    }
                    .padding(.horizontal, model.phase == "running" ? 0 : 12)
                }
                .scrollDisabled(model.phase == "running")
            }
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
                if let record = model.state.lastSolve { WatchReplayView(record: record, language: model.state.language, display: model.replayDisplay, onUseScramble: { model.useReplayScramble(record) }) }
            }
        }
        .onChange(of: model.state.lastSolve?.id) { _, _ in
            if model.state.lastSolve?.moves?.isEmpty == false { model.reviewing = true }
        }
    }
}

private func replayColor(_ hex: String) -> Color {
    guard let rgb = UInt32(hex.drop(while: { $0 == "#" }), radix: 16) else { return .secondary }
    return Color(red: Double(rgb >> 16) / 255, green: Double(rgb >> 8 & 255) / 255, blue: Double(rgb & 255) / 255)
}

private struct ReplayThumbnail: View {
    let diagram: WatchReplayState.Thumbnail
    let palette: [String: String]

    // CGPoint decodes the normalized [x, y] pairs generated by VisualCube.
    private static let iso: [[CGPoint]] = {
        guard let url = Bundle.main.url(forResource: "replay-iso", withExtension: "json", subdirectory: "WatchAlgorithms"),
              let data = try? Data(contentsOf: url),
              let tiles = try? JSONDecoder().decode([[CGPoint]].self, from: data),
              tiles.count == 27 else { return [] }
        return tiles
    }()

    var body: some View {
        Canvas { context, size in
            let stickers = Array(diagram.facelets)
            guard stickers.count == 54 else { return }
            let colors = palette.mapValues(replayColor)
            func tile(_ index: Int, _ points: [CGPoint]) {
                var path = Path()
                path.addLines(points)
                path.closeSubpath()
                let fill = colors[String(stickers[index])] ?? Color.secondary.opacity(0.55)
                context.fill(path, with: .color(fill))
                if diagram.top { context.stroke(path, with: .color(.black), lineWidth: 0.75) }
            }
            let unit = size.width / 4
            if diagram.top {
                func sticker(_ index: Int, _ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat) {
                    if index >= 9 && diagram.hideGreySides == true && stickers[index] == "d" { return }
                    tile(index, [CGPoint(x:x*unit, y:y*unit), CGPoint(x:(x+w)*unit, y:y*unit),
                                 CGPoint(x:(x+w)*unit, y:(y+h)*unit), CGPoint(x:x*unit, y:(y+h)*unit)])
                }
                for i in 0..<9 { sticker(i, CGFloat(i%3)+0.5, CGFloat(i/3)+0.5, 1, 1) }
                for i in 0..<3 {
                    let p = CGFloat(i)+0.5
                    sticker(47-i, p, 0, 1, 0.45)
                    sticker(11-i, 3.55, p, 0.45, 1)
                    sticker(18+i, p, 3.55, 1, 0.45)
                    sticker(36+i, 0, p, 0.45, 1)
                }
            } else {
                context.scaleBy(x: size.width, y: size.height)
                for (index, points) in Self.iso.enumerated() { tile(index, points) }
            }
        }.frame(width: diagram.top ? 23 : 26, height: diagram.top ? 23 : 26).accessibilityHidden(true)
    }
}

private struct ReplayComment: View {
    let line: WatchReplayState.Line
    var body: some View {
        HStack(spacing: 3) {
            ForEach(line.comment.indices, id: \.self) { index in
                let part = line.comment[index]
                if part.fills.isEmpty {
                    Text(part.text.trimmingCharacters(in: .whitespaces))
                        .foregroundStyle(part.text.hasPrefix("//") ? Color.secondary : .white)
                } else {
                    HStack(spacing: 1) {
                        ForEach(part.fills.indices, id: \.self) { j in
                            Rectangle().fill(replayColor(part.fills[j])).frame(width: 7, height: 9)
                        }
                    }.clipShape(RoundedRectangle(cornerRadius: 2))
                }
            }
        }.font(.system(size: 10, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.7)
            .accessibilityElement(children: .ignore).accessibilityLabel(line.label)
    }
}

private struct WatchReplayView: View {
    let record: WatchTimerRecord
    let language: String
    @StateObject var display = WatchCubeScene()
    var onUseScramble: (() -> Void)? = nil
    @Environment(\.scenePhase) private var scenePhase

    // A stage starts at the previous move's end. Suppress that move until playback resumes.
    @State private var atStageStart = false

    private func copy(_ key: String) -> String { WatchCopy.text(key, language: language) }
    private func send(_ type: String, _ value: Any = 0) {
        if type == "step" || type == "play" { atStageStart = false }
        display.command(["kind": "replay-action", "action": ["type": type, "value": value]])
    }
    // Keep the last trigger together so a trailing AUF never sits on its own.
    private func notation(_ moves: String, highlight: WatchReplayState.Highlight?) -> AttributedString {
        let tokens = moves.split(separator: " ")
        // Nonbreaking spaces preserve the web renderer's UTF-16 offsets.
        let text = tokens.count <= 4 ? moves :
            tokens.dropLast(3).joined(separator: " ") + " " + tokens.suffix(3).joined(separator: "\u{00a0}")
        var result = AttributedString(text)
        guard let mark = highlight, mark.start >= 0, mark.start < mark.end, mark.end <= text.utf16.count,
              let range = Range(NSRange(location: mark.start, length: mark.end - mark.start), in: text),
              let start = AttributedString.Index(range.lowerBound, within: result),
              let end = AttributedString.Index(range.upperBound, within: result) else { return result }
        // Classic dark theme's accent and accent-foreground, as in .recon-move-current.
        result[start..<end].backgroundColor = replayColor("#d97757")
        result[start..<end].foregroundColor = replayColor("#171717")
        return result
    }
    private func metric(_ label: String, _ value: String) -> some View {
        HStack(spacing: 3) {
            Text(label).font(.system(size: 9, weight: .medium)).foregroundStyle(.secondary)
            Text(value).font(.system(size: 12, weight: .semibold, design: .rounded))
        }
    }

    private func player(_ r: WatchReplayState, width: CGFloat) -> some View {
        let side = min(66, max(48, width - 120))
        return VStack(spacing: 0) {
            HStack(spacing: 6) {
                Text(WatchTimerRules.result(record)).font(.system(size: 18, weight: .bold, design: .rounded))
                Spacer(minLength: 0)
                metric("STM", String(r.stm))
                metric("TPS", String(format: "%.2f", r.tps))
            }.lineLimit(1).minimumScaleFactor(0.7).monospacedDigit().frame(height: 21)
            HStack(spacing: 2) {
                WatchLiveCubeView(display: display, language: language, height: side)
                    .frame(width: side)
                VStack(spacing: 0) {
                    HStack(spacing: 0) {
                        Text(WatchTimerRules.format(r.timeMs))
                            .font(.system(size: 12, weight: .medium, design: .rounded))
                            .monospacedDigit().lineLimit(1).minimumScaleFactor(0.65)
                        Spacer(minLength: 0)
                        Button { send("speed", r.speed == 1 ? 2 : r.speed == 2 ? 0.5 : 1) } label: {
                            Text(r.speed == 0.5 ? "0.5×" : "\(Int(r.speed))×")
                                .font(.system(size: 11, weight: .semibold, design: .rounded))
                                .frame(width: 31, height: 29).contentShape(Rectangle())
                        }.accessibilityLabel(copy("speed")).accessibilityValue("\(r.speed)×")
                        if r.hasGyro {
                            Button { send("gyro", !r.posed) } label: {
                                Image(systemName: "gyroscope").foregroundStyle(r.posed ? Color.blue : .secondary)
                                    .frame(width: 27, height: 29).contentShape(Rectangle())
                            }.accessibilityLabel(copy("gyro")).accessibilityAddTraits(r.posed ? .isSelected : [])
                        }
                    }
                    GeometryReader { track in
                        Capsule().fill(.quaternary).overlay(alignment: .leading) {
                            Capsule().fill(.blue).frame(width: track.size.width * min(1, max(0, r.timeMs / max(1, r.totalMs))))
                        }
                    }.frame(height: 2)
                    HStack(spacing: 0) {
                        Button { send("step", -1) } label: {
                            Image(systemName: "backward.frame.fill").frame(maxWidth: .infinity).frame(height: 34).contentShape(Rectangle())
                        }.accessibilityLabel(copy("previousMove")).disabled(r.index == 0)
                        Button { send("play") } label: {
                            Image(systemName: r.playing ? "pause.fill" : "play.fill")
                                .frame(width: 36, height: 26).background(Color.blue, in: Capsule())
                                .frame(height: 34).contentShape(Rectangle())
                        }.accessibilityLabel(copy(r.playing ? "pause" : "play"))
                        Button { send("step", 1) } label: {
                            Image(systemName: "forward.frame.fill").frame(maxWidth: .infinity).frame(height: 34).contentShape(Rectangle())
                        }.accessibilityLabel(copy("nextMove")).disabled(r.index == r.count)
                    }
                }.font(.system(size: 13, weight: .semibold)).buttonStyle(.plain)
            }
        }.padding(.horizontal, 9)
    }

    var body: some View {
        GeometryReader { bounds in
            ScrollViewReader { proxy in
                VStack(spacing: 0) {
                    if let r = display.replay {
                        player(r, width: bounds.size.width)
                        ScrollView {
                            VStack(spacing: 0) {
                                ForEach(r.lines.indices, id: \.self) { i in
                                    let line = r.lines[i]
                                    Button {
                                        atStageStart = true
                                        send("time", line.fromMs)
                                        proxy.scrollTo(i, anchor: .top)
                                    } label: {
                                        HStack(alignment: .center, spacing: 5) {
                                            VStack(spacing: 0) {
                                                if let diagram = line.thumbnail {
                                                    ReplayThumbnail(diagram: diagram, palette: r.palette)
                                                }
                                                Text(line.duration).font(.system(size: 9, weight: .medium, design: .rounded))
                                                    .monospacedDigit().foregroundStyle(.secondary)
                                                    .lineLimit(1).minimumScaleFactor(0.75)
                                            }.frame(width: 28)
                                            let moves = Text(notation(line.moves, highlight: !atStageStart && r.highlight?.row == i ? r.highlight : nil))
                                                .font(.system(size: 11, weight: .medium, design: .monospaced))
                                            let comment = ReplayComment(line: line)
                                            ViewThatFits(in: .horizontal) {
                                                HStack(spacing: 4) { moves; comment }.fixedSize()
                                                VStack(alignment: .leading, spacing: 1) {
                                                    if !line.moves.isEmpty { moves.fixedSize(horizontal: false, vertical: true) }
                                                    comment
                                                }
                                            }.multilineTextAlignment(.leading).frame(maxWidth: .infinity, alignment: .leading)
                                        }.padding(.vertical, 2).frame(minHeight: 40).contentShape(Rectangle())
                                    }.buttonStyle(.plain).id(i)
                                }
                                if r.analysisPending { ProgressView().controlSize(.small) }
                                if !r.analysisError.isEmpty { Text(copy("analysisError")).font(.caption) }
                                if let onUseScramble {
                                    Button(action: onUseScramble) {
                                        Text(copy("reuseScramble")).font(.system(size: 13, weight: .semibold))
                                            .frame(maxWidth: .infinity, minHeight: 32)
                                            .background(.quaternary, in: Capsule())
                                    }.buttonStyle(.plain).padding(.horizontal, 10).padding(.top, 4)
                                }
                            }.padding(.horizontal, 9).padding(.bottom, 28)
                        }
                        .mask {
                            VStack(spacing: 0) {
                                Color.white
                                LinearGradient(colors: [.white, .clear], startPoint: .top, endPoint: .bottom)
                                    .frame(height: 18)
                            }
                        }
                        .onChange(of: r.highlight?.row) { _, row in
                            if !atStageStart, let row { proxy.scrollTo(row, anchor: .top) }
                        }
                        .onChange(of: r.playing) { _, playing in
                            if playing { proxy.scrollTo(r.highlight?.row ?? 0, anchor: .top) }
                        }
                    } else if display.failed { Text(copy("analysisError")) }
                    else { ProgressView() }
                }
                #if targetEnvironment(simulator)
                .onChange(of: display.replay?.analysisPending) { _, pending in
                    if pending == false, ProcessInfo.processInfo.arguments.contains("--cube-replay-preview"),
                       let index = Int(ProcessInfo.processInfo.environment["CUBEROOT_REPLAY_LINE"] ?? ""),
                       display.replay?.lines.indices.contains(index) == true {
                        proxy.scrollTo(index, anchor: .top)
                        if let step = Int(ProcessInfo.processInfo.environment["CUBEROOT_REPLAY_STEP"] ?? "") {
                            if step > 1 { send("seek", step - 1) }
                            if step > 0 { send("step", 1) }
                        }
                        if ProcessInfo.processInfo.environment["CUBEROOT_REPLAY_PLAY"] == "1" { send("play") }
                    }
                }
                #endif
            }
        }
        .ignoresSafeArea(.container, edges: .bottom)
        .onAppear {
            display.setReplayVisible(true)
            display.setAwake(scenePhase == .active, foreground: scenePhase != .background)
            guard let json = try? WatchTimerDisk.json(record),
                  let object = try? JSONSerialization.jsonObject(with: Data(json.utf8)) else { return }
            display.command(["kind":"replay-load", "record":object, "language":language])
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
        var text = AttributedString()
        func append(_ move: String, _ color: Color, remaining: String? = nil) {
            if !text.characters.isEmpty { text.append(AttributedString(" ")) }
            var token = AttributedString(move)
            if let remaining, move.hasSuffix("2"), remaining != move {
                // Keep both monospaced columns when only a clockwise turn remains.
                token = AttributedString(remaining + (remaining.count == 1 ? "\u{2007}" : ""))
            }
            token.foregroundColor = color
            text.append(token)
        }
        if let moves = hint.displayMoves {
            for step in moves {
                switch step.state {
                case "done": append(step.move, Color(uiColor: .lightGray))
                case "correction": append(step.move, .red, remaining: step.token)
                case "current": append(step.move, .green, remaining: step.token)
                default: append(step.move, .primary)
                }
            }
        } else {
            for move in hint.done { append(move, Color(uiColor: .lightGray)) }
            if let current = hint.current { append(current, .green, remaining: hint.currentRemaining) }
            for move in hint.pending { append(move, .primary) }
        }
        return text
    }
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var body: some View {
        let display = content
        Text(display)
            .contentTransition(.opacity)
            .animation(reduceMotion ? nil : .easeOut(duration: 0.14), value: display)
    }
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
