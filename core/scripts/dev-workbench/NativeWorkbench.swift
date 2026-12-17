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
                Text(key == "kind" && row.key.isEmpty ? localized("全部类型","All types") : row.title)
                    .tag(row.key).disabled(row.disabled == true)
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
private extension View {
    func groupedSurface() -> some View {
        background(.background.secondary, in: RoundedRectangle(cornerRadius:16,style:.continuous))
    }
}
private struct DeviceDrawing: View {
    let kind: String
    let color: Color
    var body: some View {
        if kind == "watch" {
            ZStack {
                RoundedRectangle(cornerRadius: 10).fill(.orange.gradient).frame(width:42,height:110)
                RoundedRectangle(cornerRadius: 16).fill(.black).frame(width:62,height:71)
                    .overlay(RoundedRectangle(cornerRadius:16).strokeBorder(.gray.gradient,lineWidth:3))
                Circle().stroke(.orange.gradient, lineWidth:5).frame(width:46,height:46)
                Text("10:09").font(.system(size:11,weight:.semibold)).foregroundStyle(.white)
            }.rotationEffect(.degrees(12)).frame(width:72,height:112)
        } else {
            let pad = kind == "pad"
            RoundedRectangle(cornerRadius:pad ? 7 : 10)
                .fill(LinearGradient(colors:[color,.black,color.opacity(0.8),.white,color,.black],
                                     startPoint:.topLeading,endPoint:.bottomTrailing))
                .overlay(RoundedRectangle(cornerRadius:pad ? 7 : 10).strokeBorder(.black,lineWidth:3))
                .overlay(RoundedRectangle(cornerRadius:pad ? 7 : 10).strokeBorder(.white.opacity(0.6),lineWidth:1))
                .overlay(alignment:.top) {
                    if !pad { Capsule().fill(.black).frame(width:14,height:4).padding(.top,5) }
                }.frame(width:pad ? 71 : 48,height:96)
        }
    }
}

private struct FamilyTile: View {
    let row: Entry
    let narrow: Bool
    let choose: () -> Void
    private var color: Color { row.key == "phone" ? .blue : row.key == "pad" ? .purple : .orange }
    var body: some View {
        Button(action: choose) {
            VStack(alignment:.leading,spacing:4) {
                Text(row.title).font(narrow ? .headline : .title3.bold()).lineLimit(2).minimumScaleFactor(0.80)
                Text(row.subtitle).font(.callout).foregroundStyle(.secondary)
            }.padding(narrow ? 11 : 16)
                .frame(maxWidth:.infinity, minHeight:narrow ? 130 : 116, alignment:narrow ? .topLeading : .leading)
                .background(alignment:.bottomTrailing) {
                    ZStack(alignment:.bottomTrailing) {
                        DeviceDrawing(kind:row.key,color:row.key == "phone" ? .purple : .orange)
                        if row.key != "watch" {
                            DeviceDrawing(kind:row.key,color:color)
                                .scaleEffect(row.key == "pad" ? 0.77 : 1, anchor:.bottomTrailing)
                                .offset(x:row.key == "pad" ? -39 : -30,y:12)
                        }
                    }.scaleEffect(narrow ? 0.62 : 0.91, anchor:.bottomTrailing)
                        .padding(.trailing, narrow ? 10 : 16).offset(y:row.key == "watch" ? -6 : 7)
                        .accessibilityHidden(true)
                }
                .background(LinearGradient(colors:[row.selected ? Color.accentColor.opacity(0.16) : .clear,
                    color.opacity(0.2)], startPoint:.leading,endPoint:.trailing))
                .groupedSurface().clipShape(RoundedRectangle(cornerRadius:16))
                .overlay(RoundedRectangle(cornerRadius:16).strokeBorder(row.selected ? Color.accentColor : .clear,lineWidth:2))
                .contentShape(RoundedRectangle(cornerRadius:16))
        }.buttonStyle(.plain).accessibilityAddTraits(row.selected ? .isSelected : [])
    }
}

private struct DeviceRow: View {
    let row: Entry
    let model: NativeWorkbench
    private var icon: String {
        switch row.kind {
        case "watch": "applewatch"
        case "pad": "ipad"
        case "Android", "HarmonyOS": "smartphone"
        default: "iphone"
        }
    }
    var body: some View {
        HStack(spacing:12) {
            Image(systemName:icon).font(.system(size:25)).foregroundStyle(Color.accentColor).frame(width:32)
            VStack(alignment:.leading,spacing:4) {
                Text(row.title).font(.body.weight(.semibold)).fixedSize(horizontal:false,vertical:true)
                if let stage = row.stage, !stage.isEmpty {
                    Text([stage,row.time ?? ""].joined(separator:"  ")).foregroundStyle(Color.accentColor).font(.callout)
                } else {
                    HStack {
                        Text(row.subtitle).foregroundStyle(.secondary)
                        if row.state == "running" { Text(localized("运行中","Running")).foregroundStyle(.green) }
                        if ["interrupted","failed"].contains(row.state) { Text(localized("启动失败","Failed")).foregroundStyle(.orange) }
                    }.font(.callout)
                }
            }
            Spacer(minLength:0)
            let symbol = row.action == "cancel" ? "stop.fill" : row.action == "shutdown" ? "power" : "play.fill"
            Button { model.send(row.key) } label: {
                Image(systemName:symbol).frame(width:16,height:18).foregroundStyle(Color.accentColor)
            }.devControl().buttonBorderShape(.circle).disabled(row.disabled == true)
                .overlay {
                    if let progress = row.progress, progress >= 0 {
                        Circle().trim(from:0,to:progress).stroke(Color.accentColor,lineWidth:2).rotationEffect(.degrees(-90))
                            .allowsHitTesting(false)
                    }
                }.help(row.hint ?? row.title).accessibilityLabel(row.hint ?? row.title)
        }.padding(.horizontal,14).frame(minHeight:65)
    }
}

private struct DevicePage: View {
    let model: NativeWorkbench
    let data: Panel
    @State private var query = ""
    @FocusState private var typing: Bool
    private var tools: some View {
        HStack {
            TextField(localized("搜索设备","Find a device"),text:$query)
                .textFieldStyle(.roundedBorder).focused($typing)
                .onChange(of:query) { _, text in model.send("query",text) }
                .onAppear { query = data.values["query"] ?? "" }
            FilterMenu(model:model,data:data,key:"kind",title:localized("设备类型","Device type"))
            Reload(model:model,data:data,id:"refresh")
        }.controlSize(.large)
    }
    private var heading: some View {
        HStack(alignment:.firstTextBaseline) {
            Text(localized("设备","Devices")).font(.largeTitle.bold())
            if data.rows("platforms").count < 2 {
                Text(data["device-count"]).foregroundStyle(.secondary)
            }
        }.fixedSize()
    }
    @ViewBuilder private func column(_ physical: Bool) -> some View {
        let rows = data.rows("devices").filter { $0.physical == physical }
        if !rows.isEmpty {
            VStack(alignment:.leading,spacing:10) {
                HStack {
                    Text(physical ? localized("真机","Physical devices") : localized("模拟器","Simulators")).font(.title3.bold())
                    Text(String(rows.count)).foregroundStyle(.secondary)
                }
                VStack(spacing:0) {
                    ForEach(rows, id:\.key) { row in
                        if row.key != rows.first?.key { Divider().padding(.leading,58) }
                        DeviceRow(row:row,model:model)
                    }
                }.groupedSurface()
            }.frame(maxWidth:.infinity,alignment:.leading)
        }
    }
    var body: some View {
        ViewThatFits(in:.horizontal) {
            HStack { heading; Spacer(minLength:24); tools.frame(width:360) }
            VStack(alignment:.leading,spacing:14) { heading; tools }
        }
        .background(Button("") { typing = true }.keyboardShortcut("f").hidden())
        let platforms = data.rows("platforms")
        if platforms.count > 1 {
            Picker(localized("设备平台","Device platform"), selection:Binding(
                get: { platforms.first(where:\.selected)?.key ?? platforms[0].key },
                set: { model.send($0) })) {
                ForEach(platforms,id:\.key) { platform in
                    Text(platform.title).tag(platform.key)
                }
            }.pickerStyle(.segmented).labelsHidden().controlSize(.large)
        }
        let families = data.rows("families")
        if !families.isEmpty {
            ViewThatFits(in:.horizontal) {
                HStack(spacing:12) {
                    ForEach(families,id:\.key) { row in
                        FamilyTile(row:row,narrow:false) { model.send(row.key) }.frame(minWidth:224)
                    }
                }
                HStack(spacing:8) {
                    ForEach(families,id:\.key) { row in
                        FamilyTile(row:row,narrow:true) { model.send(row.key) }
                    }
                }
            }
        }
        Note(data["notice"])
        Note(data["no-match"])
        ViewThatFits(in:.horizontal) {
            HStack(alignment:.top,spacing:16) { column(true); column(false) }.frame(minWidth:590)
            VStack(alignment:.leading,spacing:18) { column(true); column(false) }
        }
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
    let model: NativeWorkbench
    let data: Panel
    @State private var previous: Entry?
    @State private var presented = false
    var body: some View {
        HStack {
            Text(localized("网址","Links")).font(.largeTitle.bold())
            Spacer()
            Button(data["link-add"],systemImage:"plus") {
                previous = nil; presented = true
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
                        previous = row; presented = true
                    }.labelStyle(.iconOnly).devControl().accessibilityLabel(localized("编辑 ","Edit ") + row.title)
                }.frame(minHeight:60)
            }
        }
        .sheet(isPresented:$presented,onDismiss:{ model.editing = false }) {
            WorkspaceBookmarkEditor(previous:previous.map {
                WorkspaceLink(id:$0.key,title:$0.title,url:$0.url ?? "",subtitle:$0.subtitle)
            }) { entry in
                var old: Any = NSNull()
                if let row = previous, let id = Int(row.key) {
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
