import SwiftUI
import CoreImage.CIFilterBuiltins

struct AuthTestPanel: View {
    @ObservedObject var session: AuthTestSession
    @State private var choosing = false
    @State private var failures = false
    @State private var confirmStop = false

    private var run: AuthRun? { session.history.first { $0.id == session.selectedID } }
    private var custom: Bool { session.arguments.first == "matrix" && session.arguments.count > 1 }
    private var scope: String {
        if custom {
            let count = session.arguments.count - 1
            return localized("自选 \(count) 个场景", "\(count) selected journeys")
        }
        return authModeName(session.arguments.first ?? "all")
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            VStack(alignment: .leading, spacing: 12) {
                ViewThatFits(in: .horizontal) {
                    HStack { title; Spacer(); controls }
                    VStack(alignment: .leading, spacing: 10) { title; controls }
                }
                if session.running { progress }
                else if !session.error.isEmpty {
                    Label(session.error, systemImage: "exclamationmark.triangle").foregroundStyle(.orange).textSelection(.enabled)
                } else { hint }
            }
            .padding(18)
            Divider()
            GeometryReader { layout in
                if layout.size.width >= 650 {
                    HSplitView {
                        history.frame(minWidth: 184, idealWidth: 220, maxWidth: 310)
                        detail.frame(minWidth: 440)
                    }
                } else {
                    VStack(spacing: 0) {
                        HStack {
                            Picker(localized("历史记录", "History"), selection: $session.selectedID) {
                                ForEach(session.history) { item in
                                    Text(item.date.formatted(date: .numeric, time: .shortened) + "  " + item.title)
                                        .tag(Optional(item.id))
                                }
                            }
                            refreshButton
                        }.padding(12)
                        Divider()
                        detail
                    }
                }
            }
        }
        .task { await session.load() }
        .sheet(isPresented: $choosing) {
            if let catalog = session.catalog {
                ScenarioPicker(catalog: catalog, previous: Array(session.arguments.dropFirst())) { ids in
                    session.arguments = ["matrix"] + ids
                }
            }
        }
        .confirmationDialog(localized("完成当前测试组后停止？", "Stop after the current group?"),
                            isPresented: $confirmStop, titleVisibility: .visible) {
            Button(localized("停止", "Stop"), role: .destructive) { session.stop() }
        }
    }

    private var title: some View {
        Text(localized("登录测试", "Sign-in Tests")).font(.largeTitle.bold()).fixedSize()
    }

    private var controls: some View {
        HStack(spacing: 10) {
            Menu {
                ForEach(["all","quick","matrix","random","postgres","web","native","mac"], id: \.self) { mode in
                    Button(authModeName(mode)) { session.arguments = mode == "all" ? [] : [mode] }
                }
                Divider()
                ForEach(session.catalog?.modes.filter {
                    !["all","quick","matrix","random","postgres","web","native","mac"].contains($0)
                } ?? [], id: \.self) { mode in
                    Button(authModeName(mode)) { session.arguments = [mode] }
                }
            } label: { Text(scope) }
            .fixedSize().disabled(session.running)
            Button(localized("选择场景", "Select journeys")) { choosing = true }
                .disabled(session.running || session.catalog == nil)
            if session.running {
                Button(localized("停止", "Stop"), role: .destructive) { confirmStop = true }
                    .disabled(session.stopping || session.activeID == nil)
            } else {
                Button { session.run(session.arguments) } label: {
                    Label(localized("运行测试", "Run tests"), systemImage: "play.fill")
                }
                .buttonStyle(.borderedProminent).buttonBorderShape(.capsule)
                .disabled(!session.valid(session.arguments))
            }
        }
        .buttonBorderShape(.capsule).fixedSize()
    }

    private var hint: some View {
        HStack(spacing: 10) {
            let mode = session.arguments.first ?? "all"
            if custom, let catalog = session.catalog {
                let names = Dictionary(uniqueKeysWithValues: catalog.scenarios.map { ($0.id, $0.name) })
                Text(session.arguments.dropFirst().compactMap { names[$0] }.joined(separator: "，"))
                    .lineLimit(2)
            } else if mode == "device" {
                Text(localized("运行后用同一可信局域网的测试设备扫码，链接两分钟内有效。", "Scan on a test device on the same trusted network within two minutes."))
            } else if ["mac","safari","mac-app"].contains(mode) {
                Text(localized("会打开独立测试窗口。Mac App 使用临时钥匙串条目。", "Opens a test window. The Mac app uses a temporary Keychain entry."))
            } else {
                Text(localized("使用隔离数据库，模拟验证码投递和第三方授权。", "Uses an isolated database with simulated message delivery and provider authorization."))
            }
            Spacer(minLength: 0)
            if ["all","web","chromium","webkit","firefox"].contains(mode) {
                Picker(localized("网页端口", "Web port"), selection: $session.port) {
                    Text("3000").tag("3000")
                    Text("3040").tag("3040")
                }.fixedSize().help(localized("3040 需要已有独立工作台服务。", "3040 requires a running workspace server."))
            }
        }.font(.callout).foregroundStyle(.secondary)
    }

    private var progress: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                ProgressView().controlSize(.small)
                Text(session.stopping ? localized("将在当前组完成后停止", "Stopping after this group") : session.stage)
                Spacer()
                Text(session.started, style: .timer).monospacedDigit().fixedSize()
                if let id = session.activeID, session.selectedID != id {
                    Button(localized("查看本轮", "Show run")) { session.selectedID = id }
                }
            }
            if let link = session.deviceLink {
                HStack {
                    if let image = qrCode(link) {
                        Image(nsImage: image).interpolation(.none).resizable().frame(width: 144, height: 144)
                            .padding(6).background(.white)
                    }
                    VStack(alignment: .leading, spacing: 6) {
                        Text(localized("用测试设备扫码，两分钟内有效", "Scan on the test device within two minutes"))
                        Text(link).textSelection(.enabled).font(.caption.monospaced())
                    }
                }
            }
        }
    }

    private func qrCode(_ link: String) -> NSImage? {
        let qr = CIFilter.qrCodeGenerator()
        qr.message = Data(link.utf8)
        guard let output = qr.outputImage, let image = CIContext().createCGImage(output, from: output.extent) else { return nil }
        return NSImage(cgImage: image, size: output.extent.size)
    }

    private var refreshButton: some View {
        Button { Task { session.error = ""; await session.load() } } label: {
            Label(localized("刷新历史记录", "Refresh history"), systemImage: "arrow.clockwise")
        }.buttonStyle(.borderless).labelStyle(.iconOnly)
    }

    private var history: some View {
        let items = failures ? session.history.filter { $0.report.hasFailures } : session.history
        return VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(localized("历史记录", "History")).font(.headline)
                Text("\(items.count)").foregroundStyle(.secondary)
                Spacer()
                refreshButton
            }.padding(.horizontal, 14).padding(.top, 14)
            Toggle(localized("仅看失败", "Failures only"), isOn: $failures).toggleStyle(.checkbox)
                .padding(.horizontal, 14).font(.callout)
                .onChange(of: failures) { _, enabled in
                    if session.selectedID == nil || (enabled && run?.report.hasFailures != true) {
                        session.selectedID = items.first?.id
                    }
                }
                .onChange(of: session.activeID) { _, id in if id != nil { failures = false } }
            List(selection: $session.selectedID) {
                ForEach(items) { item in
                    HStack(alignment: .top, spacing: 9) {
                        RunStatus(run: item, active: session.activeID == item.id)
                        VStack(alignment: .leading, spacing: 4) {
                            Text(item.title).lineLimit(2).help(item.title)
                            Text(item.date.formatted(date: .numeric, time: .standard)).font(.caption).foregroundStyle(.secondary)
                        }
                    }.padding(.vertical, 5).tag(item.id)
                }
            }.listStyle(.inset).modifier(WorkbenchScrollIndicator())
        }
    }

    @ViewBuilder private var detail: some View {
        if let run {
            AuthResult(run: run, session: session).id(run.id)
        } else {
            ContentUnavailableView(localized("暂无测试结果", "No test results"), systemImage: "checklist",
                description: Text(localized("选择测试范围并运行，或刷新历史记录。", "Run a test or refresh the history.")))
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
    }
}

private struct RunStatus: View {
    let run: AuthRun
    let active: Bool
    var body: some View {
        if active { ProgressView().controlSize(.small) }
        else if run.report.state == "stopped" || run.report.state == "running" {
            Image(systemName: "stop.circle").foregroundStyle(.secondary)
                .accessibilityLabel(localized("未完成", "Incomplete"))
        } else { Outcome(passed: run.report.passed) }
    }
}

private struct Outcome: View {
    let passed: Bool
    var body: some View {
        Image(systemName: passed ? "checkmark.circle.fill" : "xmark.circle.fill")
            .foregroundStyle(passed ? Color.green : Color.red)
            .accessibilityLabel(passed ? localized("通过", "Passed") : localized("失败", "Failed"))
    }
}

private struct ScenarioPicker: View {
    let catalog: AuthCatalog
    let apply: ([String]) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var pairs = false
    @State private var search = ""
    @State private var selected: Set<String>

    init(catalog: AuthCatalog, previous: [String], apply: @escaping ([String]) -> Void) {
        self.catalog = catalog
        self.apply = apply
        let checked = Set(previous).intersection(catalog.scenarios.map(\.id))
        _selected = State(initialValue: checked)
        _pairs = State(initialValue: catalog.scenarios.first { checked.contains($0.id) }?.pair ?? false)
    }

    var body: some View {
        let visible = catalog.scenarios.filter {
            $0.pair == pairs && (search.isEmpty || ($0.id + " " + $0.name + " " + $0.title).localizedCaseInsensitiveContains(search))
        }
        let ids = visible.map(\.id)
        let checked = !ids.isEmpty && selected.isSuperset(of: ids)
        VStack(alignment: .leading, spacing: 14) {
            Text(localized("选择场景", "Select journeys")).font(.title2.bold())
            Picker("", selection: $pairs) {
                Text(localized("专项场景", "Specific journeys")).tag(false)
                Text(localized("登录组合", "Sign-in pairs")).tag(true)
            }.labelsHidden().pickerStyle(.segmented)
            if pairs {
                Text(localized("先用第一种方式注册，再绑定第二种方式，分别登录核对账号。", "Register with the first method, link the second, and verify the account with both."))
                    .foregroundStyle(.secondary).font(.callout)
            }
            HStack {
                TextField(localized("搜索场景或 ID", "Search by journey or ID"), text: $search).textFieldStyle(.roundedBorder)
                Button(checked ? localized("取消本页全选", "Deselect visible") : localized("全选当前结果", "Select visible")) {
                    if checked { selected.subtract(ids) } else { selected.formUnion(ids) }
                }.disabled(ids.isEmpty)
            }
            List(visible) { item in
                Toggle(isOn: Binding(get: { selected.contains(item.id) }, set: { on in
                    if on { selected.insert(item.id) } else { selected.remove(item.id) }
                })) {
                    HStack {
                        Text(item.name)
                        Spacer()
                        Text(item.id).font(.caption.monospaced()).foregroundStyle(.secondary)
                    }.padding(.vertical, 4)
                }.toggleStyle(.checkbox)
            }.listStyle(.inset)
            HStack {
                Text(localized("已选 \(selected.count) 个", "\(selected.count) selected")).foregroundStyle(.secondary)
                Button(localized("清空", "Clear")) { selected.removeAll() }.buttonStyle(.borderless).disabled(selected.isEmpty)
                Spacer()
                Button(localized("取消", "Cancel")) { dismiss() }.keyboardShortcut(.cancelAction)
                Button(localized("完成", "Done")) {
                    apply(catalog.scenarios.map(\.id).filter(selected.contains))
                    dismiss()
                }.keyboardShortcut(.defaultAction).disabled(selected.isEmpty)
            }
        }.padding(20).frame(width: 610, height: 510)
    }
}

private struct AuthResult: View {
    let run: AuthRun
    @ObservedObject var session: AuthTestSession
    @State private var search = ""
    @State private var onlyFailed = false

    private var state: String {
        if session.activeID == run.id { return localized("运行中", "Running") }
        switch run.report.state {
        case "stopped": return localized("已停止", "Stopped")
        case "running": return localized("未完成", "Incomplete")
        default: return run.report.passed ? localized("通过", "Passed") : localized("失败", "Failed")
        }
    }

    private var header: some View {
        let report = run.report
        let groups = report.rows.filter(\.passed).count
        let duration = report.rows.reduce(0) { $0 + $1.durationMs }
        return VStack(alignment: .leading, spacing: 9) {
            HStack {
                RunStatus(run: run, active: session.activeID == run.id)
                Text(state).font(.headline)
                Text(localized("\(groups)/\(report.rows.count) 组通过", "\(groups)/\(report.rows.count) groups passed"))
                    .foregroundStyle(.secondary)
                Spacer()
                Button(localized("重新运行", "Run again")) {
                    session.run(report.arguments, port: report.pageServerPort)
                }.disabled(session.running || !session.valid(report.arguments)).buttonBorderShape(.capsule)
                Button { NSWorkspace.shared.open(run.markdown) } label: {
                    Label(localized("打开报告", "Open report"), systemImage: "doc.text")
                }.disabled(!FileManager.default.fileExists(atPath: run.markdown.path))
                    .help(localized("打开 Markdown 报告", "Open Markdown report")).labelStyle(.iconOnly)
                Button { NSWorkspace.shared.activateFileViewerSelecting([run.folder]) } label: {
                    Label(localized("在访达中显示", "Show in Finder"), systemImage: "folder")
                }.labelStyle(.iconOnly).help(localized("查看报告和截图", "Show reports and screenshots"))
            }
            Text(run.title).font(.title2.bold()).fixedSize(horizontal: false, vertical: true)
            HStack(spacing: 12) {
                Text(run.date.formatted(date: .abbreviated, time: .standard))
                Text(elapsed(duration)).monospacedDigit()
            }.foregroundStyle(.secondary).font(.callout)
        }
    }

    var body: some View {
        let rows = run.report.rows
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 14) {
                header
                if !rows.isEmpty {
                    HStack {
                        TextField(localized("搜索测试结果", "Search results"), text: $search).textFieldStyle(.roundedBorder)
                        Toggle(localized("仅看失败", "Failures only"), isOn: $onlyFailed).toggleStyle(.checkbox)
                    }
                }
                ForEach(rows.indices, id: \.self) { index in
                    let row = rows[index]
                    let matches = search.isEmpty || row.name.localizedCaseInsensitiveContains(search)
                    let scenarios = (row.scenarios ?? []).filter {
                        (!onlyFailed || $0.issue != nil) && (matches || ($0.id + " " + $0.title).localizedCaseInsensitiveContains(search))
                    }
                    if (!onlyFailed || !row.passed) && (matches || !scenarios.isEmpty) {
                        Divider()
                        ResultGroup(row: row, scenarios: scenarios, filtering: !search.isEmpty || onlyFailed,
                                    initial: rows.count == 1 || !row.passed, session: session)
                    }
                }
                if let gaps = run.report.unverified, !gaps.isEmpty {
                    Divider()
                    DisclosureGroup(localized("未验证范围", "Not covered")) {
                        ForEach(gaps, id: \.self) { Text($0).frame(maxWidth: .infinity, alignment: .leading) }
                    }.foregroundStyle(.secondary)
                }
            }.padding(18)
        }.modifier(WorkbenchScrollIndicator())
    }
}

private func elapsed(_ ms: Int) -> String {
    ms < 1000 ? "\(ms) ms" : String(format: "%.1f s", Double(ms) / 1000)
}

private struct ResultGroup: View {
    let row: AuthReport.Row
    let scenarios: [AuthReport.Scenario]
    let filtering: Bool
    @ObservedObject var session: AuthTestSession
    @State private var expanded: Bool

    init(row: AuthReport.Row, scenarios: [AuthReport.Scenario], filtering: Bool, initial: Bool, session: AuthTestSession) {
        self.row = row
        self.scenarios = scenarios
        self.filtering = filtering
        self.session = session
        _expanded = State(initialValue: initial)
    }

    private var label: some View {
        HStack(alignment: .firstTextBaseline) {
            Outcome(passed: row.passed)
            VStack(alignment: .leading, spacing: 4) {
                Text(row.name).font(.headline)
                Text(row.detail).font(.callout).foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true).textSelection(.enabled)
            }
            Spacer()
            Text(elapsed(row.durationMs)).font(.caption.monospacedDigit()).foregroundStyle(.secondary)
        }
    }

    var body: some View {
        if scenarios.isEmpty && (row.steps ?? []).isEmpty && (row.issues ?? []).isEmpty {
            label
        } else {
            DisclosureGroup(isExpanded: $expanded) {
                VStack(alignment: .leading, spacing: 10) {
                    if let issues = row.issues, !issues.isEmpty {
                        Text(issues.joined(separator: "\n")).foregroundStyle(.red).textSelection(.enabled)
                    }
                    if let steps = row.steps, !steps.isEmpty { StepList(steps: steps) }
                    ForEach(scenarios) { item in
                        HStack(alignment: .firstTextBaseline) {
                            DisclosureGroup {
                                StepList(steps: item.steps)
                            } label: {
                                HStack(alignment: .firstTextBaseline) {
                                    Outcome(passed: item.issue == nil)
                                    Text(item.title).fixedSize(horizontal: false, vertical: true)
                                    Spacer()
                                }
                            }
                            if let args = item.arguments, session.valid(args) {
                                Button(localized("复跑", "Rerun")) { session.run(args) }
                                    .disabled(session.running).controlSize(.small).buttonBorderShape(.capsule)
                            }
                        }
                        if let issue = item.issue {
                            Text(issue).foregroundStyle(.red).textSelection(.enabled)
                        }
                    }
                }.padding(.top, 8).frame(maxWidth: .infinity, alignment: .leading)
            } label: { label }
            .onChange(of: filtering, initial: true) { _, enabled in if enabled { expanded = true } }
        }
    }
}

private struct StepList: View {
    let steps: [String]
    var body: some View {
        Text(steps.enumerated().map { "\($0.offset + 1). \($0.element)" }.joined(separator: "\n"))
            .textSelection(.enabled).foregroundStyle(.secondary).font(.callout)
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, alignment: .leading).padding(.leading, 16)
    }
}
