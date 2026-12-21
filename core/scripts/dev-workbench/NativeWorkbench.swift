import AppKit
import SwiftUI
import WebKit

// This boundary only carries presentation state from the app's own loopback controller.
// No file access, shell command or executable code is accepted over the bridge.
private struct Entry: Decodable {
    var id, detail, hint, kind, state, action, stage, time, log, sha, reveal, url, logo: String?
    let title: String
    var active, disabled, physical: Bool?
    var progress, value: Double?
    var links: [Entry]?
    var key: String { id ?? "" }
    var selected: Bool { active == true }
    var subtitle: String { detail ?? "" }
    var destination: URL? {
        guard let url, let link = URL(string: url), ["https","http"].contains(link.scheme),
              link.host != nil, link.user == nil, link.password == nil else { return nil }
        return link
    }
}
private struct Panel: Decodable {
    let page: String
    let fields, values: [String: String]
    let sections: [String: [Entry]]
    let development: TeamActivity?
    let disabled: [String]
    subscript(_ id: String) -> String { fields[id] ?? "" }
    func rows(_ key: String) -> [Entry] { sections[key] ?? [] }
}

@MainActor final class NativeWorkbench: ObservableObject {
    weak var controller: WKWebView?
    @Published fileprivate var panel: Panel?
    @Published var page = "dashboard"
    @Published var editing = false
    fileprivate var jumpToHistory = false
    func receive(_ json: String) -> Bool {
        guard let next = try? JSONDecoder().decode(Panel.self, from: Data(json.utf8)) else { return false }
        panel = next
        return true
    }
    var isReady: Bool { panel != nil }
    func host() -> NSView { NSHostingView(rootView: WorkbenchPages(model: self)) }

    func send(_ id: String, _ value: String = "") {
        guard page == panel?.page else { return }
        if id == "dash-result" { jumpToHistory = true }
        controller?.callAsyncJavaScript("window.cubeRootPanelAction(page,id,value)",
            arguments: ["page":page,"id":id,"value":value], in:nil, in:.page, completionHandler:nil)
    }
    func binding(_ id: String) -> Binding<String> {
        Binding(get: { self.panel?.values[id] ?? "" }, set: { self.send(id, $0) })
    }
    func toggle(_ id: String) -> Binding<Bool> {
        Binding(get: { self.panel?.values[id] == "true" }, set: { self.send(id, String($0)) })
    }
    func result(_ script: String, arguments: [String:Any]) async throws -> String {
        guard let controller else { throw CocoaError(.fileReadUnknown) }
        return try await withCheckedThrowingContinuation { reply in
            controller.callAsyncJavaScript(script, arguments:arguments, in:nil, in:.page) { result in
                do {
                    guard let text = try result.get() as? String else { throw CocoaError(.fileReadUnknown) }
                    reply.resume(returning:text)
                } catch { reply.resume(throwing:error) }
            }
        }
    }
    func copyBrief() async -> Bool {
        guard let text = try? await result("return await window.cubeRootBrief()", arguments: [:]), !text.isEmpty else { return false }
        NSPasteboard.general.clearContents()
        return NSPasteboard.general.setString(text, forType: .string)
    }
}

private struct WorkbenchPages: View {
    @ObservedObject var model: NativeWorkbench
    var body: some View {
        ScrollViewReader { proxy in
            ScrollView {
                if let data = model.panel, data.page == model.page {
                    VStack(alignment: .leading, spacing: 20) {
                        switch data.page {
                        case "overview": DevicePage(model: model, data: data)
                        case "dashboard": DashboardPage(model: model, data: data)
                        case "links": BookmarkPage(model: model, data: data)
                        case "ci": ActionsPage(model: model, data: data)
                        default: EmptyView()
                        }
                    }.frame(maxWidth:.infinity,alignment:.leading).padding(24).id(data.page)
                } else { ProgressView().padding() }
            }
            .onChange(of: model.panel?.page) { _, page in
                guard let page else { return }
                let history = page == "overview" && model.jumpToHistory
                model.jumpToHistory = false
                proxy.scrollTo(history ? "launch-history" : page, anchor: .top)
            }
        }.background(Color(nsColor: .windowBackgroundColor))
    }
}

private struct FilterMenu: View {
    let model: NativeWorkbench
    let data: Panel
    let key, title: String
    var body: some View {
        Picker(title, selection: model.binding(key)) {
            ForEach(data.rows(key), id: \.key) { row in
                Text(row.title).tag(row.key).disabled(row.disabled == true)
            }
        }.labelsHidden().fixedSize().disabled(data.disabled.contains(key)).accessibilityLabel(title)
    }
}

private struct Reload: View {
    let model: NativeWorkbench
    let data: Panel
    let id: String
    var body: some View {
        Button(localized("刷新","Refresh"), systemImage:"arrow.clockwise") { model.send(id) }
            .labelStyle(.iconOnly).devControl().disabled(data.disabled.contains(id))
            .help(localized("刷新","Refresh"))
    }
}
private struct Note: View {
    let value: String
    init(_ value: String) { self.value = value }
    var body: some View {
        if !value.isEmpty { Text(value).foregroundStyle(.secondary).font(.callout).textSelection(.enabled) }
    }
}
private extension Entry {
    var deviceItem: WorkspaceDeviceItem {
        let symbol: String? = switch action {
        case "cancel": "stop.fill"
        case "shutdown": "power"
        case "play": "play.fill"
        default: nil
        }
        return WorkspaceDeviceItem(key:key, title:title, subtitle:subtitle, selected:selected,
            disabled:disabled == true, physical:physical == true, kind:kind, state:state,
            stage:stage, time:time, progress:progress, symbol:symbol, hint:hint)
    }
}

private struct DevicePage: View {
    let model: NativeWorkbench
    let data: Panel
    var body: some View {
        WorkspaceDevices(count:data["device-count"],
            platforms:data.rows("platforms").map(\.deviceItem), families:data.rows("families").map(\.deviceItem),
            filters:data.rows("kind").map(\.deviceItem), devices:data.rows("devices").map(\.deviceItem),
            initialQuery:data.values["query"] ?? "", filter:model.binding("kind"),
            loading:data.disabled.contains("refresh"), filterDisabled:data.disabled.contains("kind"),
            notice:[data["notice"],data["no-match"]].filter { !$0.isEmpty }.joined(separator:"\n"),
            search:{ model.send("query",$0) }, refresh:{ model.send("refresh") },
            select:{ model.send($0) }, perform:{ model.send($0) })
        Divider()
        ExportAndHistory(model:model,data:data)
    }
}

private struct ExportAndHistory: View {
    let model: NativeWorkbench
    let data: Panel
    var body: some View {
        DisclosureGroup(isExpanded:model.toggle("build-panel")) {
            Text(localized("仅在需要单独的文件时导出。日常预览直接点设备旁的启动按钮。",
                           "Export only for standalone files. To preview, use Play next to a device."))
                .foregroundStyle(.secondary).frame(maxWidth:.infinity,alignment:.leading).padding(.vertical,8)
            LazyVGrid(columns:[GridItem(.adaptive(minimum:146),spacing:12)],spacing:12) {
                ForEach(data.rows("builds"),id:\.key) { row in
                    Button { model.send(row.key) } label: {
                        VStack(alignment:.leading,spacing:6) {
                            HStack {
                                Text(row.title).font(.headline)
                                Spacer()
                                Image(systemName:row.selected ? "stop.fill" : "arrow.down.to.line")
                            }
                            Text(row.selected ? localized("停止","Stop") + "  " + row.subtitle : row.subtitle)
                                .font(.callout).foregroundStyle(.secondary)
                            if let time = row.time, !time.isEmpty { Text(time).monospacedDigit() }
                        }.padding(10).frame(maxWidth:.infinity,minHeight:68,alignment:.leading)
                    }.buttonBorderShape(.roundedRectangle(radius:15)).devControl()
                        .disabled(row.disabled == true).help(row.hint ?? row.title)
                }
            }
            Note(data["build-error"])
            ForEach(data.rows("builds"),id:\.key) { row in
                if let log = row.log, !log.isEmpty {
                    DisclosureGroup(row.title + localized(" 失败详情"," failure details")) {
                        Text(log).font(.body.monospaced()).textSelection(.enabled)
                    }
                }
                if row.reveal != nil || row.links?.isEmpty == false {
                    HStack {
                        Text(row.title)
                        Note(row.sha ?? "")
                        ForEach(row.links ?? [],id:\.url) { link in
                            if let url = link.destination { Link(link.title,destination:url) }
                        }
                        if let reveal = row.reveal {
                            Button(localized("在访达中显示","Show in Finder")) { model.send(reveal) }.devControl()
                        }
                    }
                }
            }
        } label: {
            HStack { Text(localized("导出测试包","Export test package")); Note(data["export-status"]) }
        }
        DisclosureGroup(localized("启动记录","Launch history"),isExpanded:model.toggle("launch-history")) {
            HStack {
                Note(data["week-summary"])
                Spacer()
                Toggle(localized("只看异常","Problems only"), isOn:model.toggle("failures"))
                Reload(model:model,data:data,id:"sync")
            }.padding(.vertical,8)
            Note(data["insights-note"])
            Note(data["history-empty"])
            let jobs = data.rows("history")
            ForEach(jobs.indices,id:\.self) { index in
                let row = jobs[index]
                VStack(alignment:.leading,spacing:4) {
                    Text(row.title).font(.headline)
                    Text([row.state,row.time].compactMap { $0 }.joined(separator:"  "))
                    Note(row.subtitle)
                }.frame(maxWidth:.infinity,alignment:.leading).padding(.vertical,5)
                Divider()
            }
        }.id("launch-history")
    }
}

private struct ActionsPage: View {
    let model: NativeWorkbench
    let data: Panel
    var body: some View {
        Text("CI/CD").font(.largeTitle.bold())
        Text(localized("发布管理","Manage releases")).font(.title2.bold())
        LazyVGrid(columns:[GridItem(.adaptive(minimum:244),spacing:14)],spacing:12) {
            ForEach(data.rows("releases"),id:\.url) { row in
                if let url = row.destination {
                    Link(destination:url) {
                        HStack(spacing:12) {
                            Image(systemName:url.host == "appstoreconnect.apple.com" ? "app.badge" : "square.and.arrow.up")
                                .font(.title).foregroundStyle(Color.accentColor)
                            VStack(alignment:.leading,spacing:4) {
                                Text(row.title).font(.headline)
                                Text(row.subtitle).foregroundStyle(.secondary)
                            }
                            Spacer()
                            Image(systemName:"arrow.up.right").foregroundStyle(.secondary)
                        }.padding(12).frame(maxWidth:.infinity)
                    }.buttonBorderShape(.roundedRectangle(radius:16)).devControl()
                }
            }
        }
        HStack {
            if let url = data.rows("links").first?.destination {
                Link("GitHub Actions ↗",destination:url).font(.title2.bold())
            }
            Spacer()
            FilterMenu(model:model,data:data,key:"ci-filter",title:localized("运行状态","Run status"))
            Reload(model:model,data:data,id:"ci-refresh")
        }
        Note(data["ci-info"])
        ForEach(["ci-install","ci-install-guide"],id:\.self) { id in
            if let title = data.fields[id] {
                Button(title) { model.send(id) }.devControl().disabled(data.disabled.contains(id))
            }
        }
        if data.rows("runs").isEmpty && !data.disabled.contains("ci-refresh") && data.fields["ci-install"] == nil {
            Note(localized("没有匹配的运行记录。","No matching runs."))
        }
        LazyVStack(spacing:0) {
            ForEach(data.rows("runs"),id:\.url) { row in
                if let url = row.destination {
                    WorkspaceRunRow(url:url,name:row.title,subtitle:row.subtitle,state:row.state ?? "",
                                    hint:row.hint ?? "",time:row.time ?? "")
                }
            }
        }
    }
}

private struct BookmarkPage: View {
    private struct Editor: Identifiable {
        let previous: Entry?
        var id: String { previous?.key ?? "add" }
    }
    let model: NativeWorkbench
    let data: Panel
    @State private var editor: Editor?
    var body: some View {
        HStack {
            Text(localized("网址","Links")).font(.largeTitle.bold())
            Spacer()
            Button(data["link-add"],systemImage:"plus") {
                editor = Editor(previous:nil)
            }.devControl().disabled(data.disabled.contains("link-add"))
        }
        Note(data["link-message"])
        LazyVGrid(columns:[GridItem(.adaptive(minimum:294),spacing:20)],spacing:0) {
            ForEach(data.rows("links"),id:\.key) { row in
                HStack {
                    if let url = row.destination {
                        WorkspaceBookmark(url:url,title:row.title,subtitle:row.subtitle,logo:URL(string:row.logo ?? ""))
                    }
                    Button(localized("编辑","Edit"),systemImage:"pencil") {
                        editor = Editor(previous:row)
                    }.labelStyle(.iconOnly).devControl().accessibilityLabel(localized("编辑 ","Edit ") + row.title)
                }.frame(minHeight:60)
            }
        }
        .sheet(item:$editor,onDismiss:{ model.editing = false }) { target in
            WorkspaceBookmarkEditor(previous:target.previous.map {
                WorkspaceLink(id:$0.key,title:$0.title,url:$0.url ?? "",subtitle:$0.subtitle)
            }) { entry in
                var old: Any = NSNull()
                if let row = target.previous {
                    guard let id = Int(row.key) else { throw CocoaError(.coderReadCorrupt) }
                    old = ["id":id,"name":row.title,"url":row.url ?? "","status":row.subtitle] as [String:Any]
                }
                return try await model.result("return await window.cubeRootSaveLink(old,entry)",
                    arguments:["old":old,"entry":entry])
            }.onAppear { model.editing = true }
        }
    }
}

private struct DashboardPage: View {
    let model: NativeWorkbench
    let data: Panel
    private var period: Binding<Int> {
        Binding(get: { Int(data.rows("days").first(where:\.selected)?.key ?? "") ?? 30 },
                set: { model.send(String($0)) })
    }
    @ViewBuilder private func stat(_ name: String,_ id: String,_ detail: String) -> some View {
        DashboardStat(name:name) {
            if id == "commit-total" { Text(data[id]).font(.title.bold()).monospacedDigit() }
            else {
                Button {
                    model.send(id)
                } label: {
                    HStack {
                        Text(data[id]).font(.title2.bold())
                        if id == "dash-server" {
                            Image(systemName: ["online","starting","unavailable"].contains(data.values["server"]) ? "stop.fill" : "play.fill")
                        } else { Image(systemName:"chevron.right").font(.callout) }
                    }
                }.buttonStyle(.plain).disabled(data.disabled.contains(id))
            }
            if id == "dash-server" {
                Button(data["site-address"]) { model.send("site-address") }.buttonStyle(.link)
                    .disabled(data.disabled.contains("site-address"))
            } else { Note(data[detail]) }
        }
    }
    var body: some View {
        DashboardToolbar(days:period,loading:data.disabled.contains("dash-refresh"),
                         canCopy:!data.disabled.contains("brief"),refresh:{ model.send("dash-refresh") },
                         copy:{ await model.copyBrief() })
            .onReceive(NotificationCenter.default.publisher(for: DevPull.finished)) { _ in
                model.controller?.evaluateJavaScript("window.dispatchEvent(new Event('repository-pulled'))")
            }
        HStack {
            Text(data["branch-label"].replacingOccurrences(of:"  ·  ",with:"  ")).font(.callout).textSelection(.enabled)
            Spacer()
            if !data.rows("git-identity-switch").isEmpty {
                FilterMenu(model:model,data:data,key:"git-identity-switch",title:localized("切换 Git 署名","Git author"))
            } else { Note(data["git-identity-name"]) }
        }
        Note(data["git-identity-status"])
        Note(data["dash-error"])
        DashboardSummary {
            stat(localized("提交","Commits"),"commit-total","authors")
            stat(localized("设备","Devices"),"dash-devices","device-summary")
            stat(localized("本地服务器","Local server") + data["site-memory"],"dash-server","site-address")
            stat(localized("最近设备启动","Last device launch"),"dash-result","dash-last")
        }
        TeamStats(model:model,data:data)
        ActivityCharts(model:model,data:data)
        if data.fields["stats-start"] != nil {
            Text(localized("打乱统计","Scramble statistics")).font(.title2.bold())
            HStack {
                ForEach(["stats-start","stats-log"],id:\.self) { id in
                    Button(data[id]) { model.send(id) }.devControl().disabled(data.disabled.contains(id))
                }
            }
            Note(data["stats-state"])
            if !data["stats-output"].isEmpty {
                DisclosureGroup(localized("最近输出","Recent output")) {
                    Text(data["stats-output"]).font(.caption.monospaced()).textSelection(.enabled)
                }
            }
        }
    }
}

private struct TeamStats: View {
    let model: NativeWorkbench
    let data: Panel
    var body: some View {
        if let report = data.development {
            TeamDevelopment(report:report)
        } else if data["dash-error"].isEmpty { ProgressView().controlSize(.small) }
        Note(data.development?.statusText ?? data["code-status"])
        DisclosureGroup(localized("统计口径","How lines are counted")) {
            ForEach(data.rows("help"),id:\.title) { row in Note(row.title) }
        }
        HStack {
            Text(localized("工时","Work hours")).font(.title2.bold())
            Spacer()
            if let link = data.rows("links").first, let url = link.destination { Link(link.title,destination:url) }
        }
        Note(data["work-hours-status"])
        if let title = data.fields["work-hours-login"] { Button(title) { model.send("work-hours-login") }.devControl() }
        let hours = data.rows("hours")
        ForEach(hours.indices,id:\.self) { i in
            let row = hours[i]
            WorkHourRow(name:row.title,value:row.subtitle,progress:row.progress ?? 0,current:row.selected)
        }
    }
}

private struct ActivityCharts: View {
    let model: NativeWorkbench
    let data: Panel
    var body: some View {
        let days = data.rows("daily")
        if !days.isEmpty {
            WorkspaceActivityChart(counts:days.map { Int($0.value ?? 0) },labels:days.map(\.title),
                first:data["first-day"],last:data["last-day"],selected:Binding(
                    get:{ days.firstIndex(where:\.selected) },
                    set:{ if let i = $0, days.indices.contains(i) { model.send(days[i].key) } }))
            HStack {
                if let day = days.first(where:\.selected) {
                    Button(day.title) { model.send("selected-day") }.devControl()
                }
                Spacer()
                Stepper(localized("选择日期","Select day"), value:Binding(
                    get: { days.firstIndex(where:\.selected) ?? 0 },
                    set: { if days.indices.contains($0) { model.send(days[$0].key) } }), in:0...(days.count-1))
            }
            if data.values["selected-day"] == "true" {
                let commits = data.rows("commits")
                if commits.isEmpty { Note(localized("这段时间没有提交。","No commits in this period.")) }
                ForEach(commits.indices,id:\.self) { index in
                    VStack(alignment:.leading) {
                        Text(commits[index].title).textSelection(.enabled)
                        Note(commits[index].subtitle + "  " + (commits[index].state ?? ""))
                    }
                }
            }
            WorkspaceCommitMix(items:data.rows("mix").map { .init(title:$0.title,count:Int($0.value ?? 0)) })
        }
    }
}
