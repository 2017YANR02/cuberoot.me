import SwiftUI
import AVFoundation

struct TrackpadPage: View {
    @Environment(\.dismiss) private var dismiss
    // Presented from UIKit, not a SwiftUI App. scenePhase in a standalone
    // UIHostingController can stay .background while the keyboard is visible.
    @State private var foreground = false
    @ObservedObject var client: TrackpadClient
    @State private var scanning = false
    @State private var scanned: String?
    @State private var preferences = false
    @AppStorage("trackpad.speed") private var speed = 1.0
    @AppStorage("trackpad.natural") private var natural = true

    @State private var keyboard = false
    @State private var inputSession = UUID()
    @State private var inputTarget: TrackpadClient.Destination?
    @State private var inputPeer: String?
    @State private var inserting = false

    private func openKeyboard() {
        guard client.ready, !inserting else { return }
        client.wantsKeyboard = false
        guard !keyboard else { return }
        client.release()
        inputSession = client.session
        inputTarget = client.target
        inputPeer = client.pairing?.serviceName
        keyboard = true
    }

    private var tools: some View {
        HStack(spacing:0) {
            Button { client.stop(); dismiss() } label: {
                Image(systemName:"xmark").frame(width:44,height:44)
            }.accessibilityLabel(Text("Close"))
            Spacer(minLength:0)
            if client.stage == .active {
                Menu {
                    ForEach(client.destinations) { destination in
                        Button { client.select(destination) } label: {
                            if destination == client.target { Label(client.name(of:destination),systemImage:"checkmark") }
                            else { Text(client.name(of:destination)) }
                        }.disabled(!client.options.contains(destination))
                    }
                    Divider()
                    Button(role:.destructive) { client.disconnect() } label: { Label("Disconnect",systemImage:"xmark.circle") }
                    if client.pairing != nil {
                        Button(role:.destructive) { client.forget() } label: { Label("Forget Mac",systemImage:"trash") }
                    }
                } label: {
                    HStack(spacing:7) {
                        if client.switching { ProgressView().controlSize(.small) }
                        else { Image(systemName:"desktopcomputer") }
                        Text(client.target.map(client.name(of:)) ?? String(localized:"Select computer"))
                        Image(systemName:"chevron.down").font(.caption.bold())
                    }.lineLimit(1).minimumScaleFactor(0.7).frame(minHeight:44)
                }.disabled(client.switching)
            } else { Text(TrackpadPresenter.title).font(.headline) }
            Spacer(minLength:0)
            if client.stage == .active {
                Button {
                    if keyboard { keyboard = false } else { openKeyboard() }
                } label: {
                    Image(systemName:keyboard ? "keyboard.chevron.compact.down" : "keyboard")
                        .font(.title3).frame(width:44,height:44)
                }.accessibilityLabel(keyboard ? Text("Hide keyboard") : Text("Show keyboard"))
                    .disabled(inserting || (!keyboard && !client.ready))
            }
            Button { preferences = true } label: {
                Image(systemName:"slider.horizontal.3").frame(width:44,height:44)
            }.accessibilityLabel(Text("Trackpad settings"))
        }.font(.body.weight(.medium)).foregroundStyle(.primary).padding(.horizontal,8)
    }

    var body: some View {
        VStack(spacing:0) {
            if client.showingPad {
                pad
            } else {
                tools
                setup
            }
        }
        .background(Color(uiColor:.systemGroupedBackground).ignoresSafeArea())
        .statusBarHidden(client.showingPad)
        .onAppear {
            foreground = UIApplication.shared.applicationState == .active
            client.start()
        }
        .onDisappear { foreground = false; client.stop() }
        .onReceive(NotificationCenter.default.publisher(for:UIApplication.willResignActiveNotification)) { _ in
            foreground = false
            client.release()
        }
        .onReceive(NotificationCenter.default.publisher(for:UIApplication.didEnterBackgroundNotification)) { _ in
            foreground = false
            client.stop()
        }
        .onReceive(NotificationCenter.default.publisher(for:UIApplication.didBecomeActiveNotification)) { _ in
            foreground = true
            client.start()
        }
        .onChange(of:client.showingPad) { visible in
            if !visible { keyboard = false }
        }
        .onChange(of:client.ready && client.wantsKeyboard) { requested in
            if requested { openKeyboard() }
        }
        .onChange(of:client.pairing?.serviceName) { peer in
            if keyboard, inputSession == client.session, inputPeer == nil { inputPeer = peer }
        }
        .sheet(isPresented:$scanning,onDismiss:{
            if let payload = scanned { scanned = nil; client.scan(payload) }
        }) {
            scanner
        }
        .sheet(isPresented:$preferences) { settings }
    }

    @ViewBuilder private var setup: some View {
        switch client.stage {
        case .idle: pairing
        case .connecting:
            VStack(spacing:24) {
                ProgressView().controlSize(.large)
                Button("Cancel") { client.disconnect() }
            }.frame(maxWidth:.infinity,maxHeight:.infinity)
        case .confirming(let code):
            VStack(spacing:20) {
                Image(systemName:"lock.shield").font(.system(size:36)).foregroundStyle(.tint)
                Text(code).font(.system(size:40,weight:.semibold,design:.rounded)).monospacedDigit().tracking(4)
                Text("Match this code on the Mac, then choose Allow.").foregroundStyle(.secondary)
                Button("Cancel") { client.disconnect() }
            }.multilineTextAlignment(.center).padding().frame(maxWidth:.infinity,maxHeight:.infinity)
        case .active: EmptyView()
        }
    }

    private var scanner: some View {
        NavigationView {
            TrackpadScanner { payload in
                scanned = payload
                scanning = false
                if payload == nil { client.notice = String(localized:"Camera unavailable. Choose a nearby Mac instead.") }
            }
            .ignoresSafeArea(edges:.bottom)
            .navigationTitle(Text("Scan code")).navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement:.cancellationAction) { Button("Cancel") { scanning = false } } }
        }.navigationViewStyle(.stack)
    }

    private var settings: some View {
        NavigationView {
            Form {
                Section {
                    Slider(value:$speed,in:0.5...2.5,step:0.1) {
                        Text("Pointer speed")
                    } minimumValueLabel: { Image(systemName:"tortoise") }
                    maximumValueLabel: { Image(systemName:"hare") }
                    Toggle("Natural scrolling",isOn:$natural)
                } header: { Text("Pointer speed") }
                Section {
                    Label("Tap to click, tap twice to double-click",systemImage:"hand.tap")
                    Label("Hold, then slide to drag",systemImage:"hand.draw")
                    Label("Slide two fingers to scroll",systemImage:"arrow.up.arrow.down")
                    Label("Tap with two fingers to right-click",systemImage:"hand.raised")
                } header: { Text("Gestures") }
            }.navigationTitle(Text("Trackpad settings")).navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement:.confirmationAction) { Button("Done") { preferences = false } } }
        }.navigationViewStyle(.stack)
    }

    private var pairing: some View {
        GeometryReader { proxy in
            ScrollView {
                VStack(spacing:20) {
                    Image(systemName:"hand.draw").font(.system(size:44,weight:.medium))
                        .foregroundStyle(.tint).accessibilityHidden(true)
                    VStack(spacing:8) {
                        Text("Connect to a Mac").font(.title2.bold())
                        Text("Connect to the same Wi-Fi. In CubeRoot for Mac from our website, choose View → Trackpad. Select your Mac below.")
                            .font(.subheadline).foregroundStyle(.secondary).fixedSize(horizontal:false,vertical:true)
                    }.multilineTextAlignment(.center)
                    VStack(spacing:0) {
                        if let name = client.rememberedName {
                            HStack(spacing:0) {
                                Button { client.reconnect() } label: {
                                    HStack(spacing:12) {
                                        Image(systemName:"arrow.clockwise").font(.title3).frame(width:26)
                                        Text(name).fontWeight(.medium).lineLimit(1)
                                        Spacer()
                                    }.padding().contentShape(Rectangle())
                                }.buttonStyle(.plain)
                                Menu {
                                    Button(role:.destructive) { client.forget() } label: { Label("Forget Mac",systemImage:"trash") }
                                } label: { Image(systemName:"ellipsis.circle").frame(width:48,height:48) }
                            }
                            Divider().padding(.leading,52)
                        }
                        ForEach(client.nearby) { mac in
                            Button { client.connect(mac) } label: {
                                HStack(spacing:12) {
                                    Image(systemName:mac.name.contains("Mini") ? "macmini" : "laptopcomputer")
                                        .font(.title3).frame(width:26)
                                    Text(mac.name).fontWeight(.medium).lineLimit(1)
                                    Spacer()
                                    if mac.name == client.rememberedName { Text("Pair again").font(.footnote) }
                                    Image(systemName:"chevron.right").font(.footnote.bold()).foregroundStyle(.secondary)
                                }.padding().contentShape(Rectangle())
                            }.buttonStyle(.plain)
                            Divider().padding(.leading,52)
                        }
                        Button {
                            scanning = true
                        } label: {
                            HStack(spacing:12) {
                                Image(systemName:"qrcode.viewfinder").font(.title3).frame(width:26)
                                Text("Scan code").fontWeight(.medium)
                                Spacer()
                            }.padding().contentShape(Rectangle())
                        }
                    }
                    .background(Color(uiColor:.secondarySystemGroupedBackground),in:RoundedRectangle(cornerRadius:18))
                    if !client.notice.isEmpty {
                        Text(client.notice).font(.footnote).foregroundStyle(.secondary).multilineTextAlignment(.center)
                        if client.pairing == nil { Button("Try again") { client.disconnect() } }
                    }
                }.padding(.vertical,20).frame(maxWidth:420).padding(.horizontal,24)
                    .frame(maxWidth:.infinity,minHeight:proxy.size.height)
            }
        }
    }

    private var pad: some View {
        ZStack {
            // The touch view itself extends into the side inset on an
            // unfolded phone. Only controls are laid out in the safe area.
            ZStack {
                Color(uiColor:.secondarySystemGroupedBackground)
                if client.ready {
                    Image(systemName:"hand.draw").font(.system(size:44,weight:.light)).opacity(0.12)
                } else if client.switching || client.resuming {
                    ProgressView()
                } else {
                    Text(client.options.isEmpty ? String(localized:"Allow the receiving app in Accessibility on your Mac.") :
                            String(localized:"Choose a computer above."))
                        .font(.callout).multilineTextAlignment(.center).padding(.horizontal,44)
                }
                TrackpadSurface(client:client,speed:speed,natural:natural).id(client.revision)
                    .frame(maxWidth:.infinity,maxHeight:.infinity)
            }.ignoresSafeArea(.container)
            VStack(spacing:0) {
                tools
                Spacer(minLength:0)
                if client.resuming { Button("Cancel") { client.disconnect() }.padding() }
                if keyboard {
                    TrackpadKeyboard(client:client,sending:$inserting,foreground:foreground,
                                     session:inputSession,target:inputTarget,peer:inputPeer)
                } else {
                    HStack(spacing:0) {
                        click(0,"Left click")
                        Divider().frame(height:20)
                        click(1,"Right click")
                    }.frame(maxWidth:320).background(.thinMaterial,in:Capsule())
                        .overlay(Capsule().strokeBorder(.secondary.opacity(0.15)).allowsHitTesting(false))
                        .disabled(!client.ready).padding(.bottom,8)
                }
            }
        }
    }

    private func click(_ button: Int,_ text: LocalizedStringKey) -> some View {
        Button {
            client.beginTouch()
            client.input("b \(button) 1 1")
            client.input("b \(button) 0 1")
            UIImpactFeedbackGenerator(style:.light).impactOccurred()
        } label: {
            Text(text).font(.callout.weight(.medium)).frame(maxWidth:.infinity,minHeight:44)
                .contentShape(Rectangle())
        }.buttonStyle(.plain)
    }
}

// Keep the user's keyboard choice specific to this editor. A normal
// non-secure text view allows the installed WeType keyboard to own dictation.
private struct TrackpadEditor: UIViewRepresentable {
    @Binding var text: String
    @Binding var composing: Bool
    @Binding var spelling: String
    final class Editor: UITextView {
        override var textInputContextIdentifier: String? { "me.cuberoot.app.trackpad.voice" }
        override func didMoveToWindow() {
            super.didMoveToWindow()
            if window != nil { DispatchQueue.main.async { [weak self] in
                if self?.window != nil { self?.becomeFirstResponder() }
            } }
        }
    }
    final class Coordinator: NSObject, UITextViewDelegate {
        var owner: TrackpadEditor
        init(_ owner: TrackpadEditor) { self.owner = owner }
        func textViewDidChange(_ view: UITextView) {
            owner.text = view.text
            updateComposition(view)
        }
        func textViewDidChangeSelection(_ view: UITextView) { updateComposition(view) }
        private func updateComposition(_ view: UITextView) {
            let range = view.markedTextRange
            owner.composing = range != nil
            // WeType inserts U+2006 between syllables. Normalize only the preview.
            let marked = range.flatMap { view.text(in:$0) } ?? ""
            let value = marked.precomposedStringWithCanonicalMapping
                .components(separatedBy: .whitespaces).joined()
            owner.spelling = TrackpadSpelling.valid(value) ? value : ""
        }
    }
    func makeCoordinator() -> Coordinator { Coordinator(self) }
    func makeUIView(context: Context) -> Editor {
        let editor = Editor()
        editor.font = .preferredFont(forTextStyle:.body)
        editor.adjustsFontForContentSizeCategory = true
        editor.text = text
        editor.delegate = context.coordinator
        editor.backgroundColor = .clear
        editor.accessibilityLabel = String(localized:"Keyboard and voice input")
        editor.accessibilityHint = String(localized:"Use the voice key on WeType. Hold the globe key to switch keyboards.")
        editor.textContainerInset = UIEdgeInsets(top:10,left:7,bottom:10,right:7)
        editor.returnKeyType = .default
        editor.autocorrectionType = .default
        editor.setContentCompressionResistancePriority(.defaultLow,for:.horizontal)
        return editor
    }
    func updateUIView(_ view: Editor,context: Context) {
        context.coordinator.owner = self
        // Never replace a marked range, even if a network reply arrives mid-composition.
        if view.markedTextRange == nil, text != view.text { view.text = text }
    }
}

private struct TrackpadKeyboard: View {
    @ObservedObject var client: TrackpadClient
    @Binding var sending: Bool
    let foreground: Bool
    let session: UUID
    let target: TrackpadClient.Destination?
    let peer: String?
    @State private var draft = ""
    @State private var composing = false
    @State private var spelling = ""
    @State private var result: TrackpadText.Result?
    @State private var unconfirmed: String?
    @State private var acknowledged = ""
    @State private var inFlight = ""

    private var sameTarget: Bool {
        guard client.ready, target == client.target else { return false }
        // WeType may switch to its own app. Rejoin only this pairing and destination.
        return client.session == session || (peer != nil && peer == client.pairing?.serviceName)
    }
    private var canInsert: Bool {
        foreground && sameTarget && !composing && !sending && TrackpadText.encode(draft) != nil
    }
    private var pending: String? {
        canInsert && unconfirmed == nil ? draft : nil
    }
    private func insert() {
        guard canInsert, unconfirmed == nil, UIApplication.shared.applicationState == .active else { return }
        let submitted = draft
        // Consume this batch once. Any further keystrokes belong to the next batch.
        inFlight = submitted
        draft = ""
        sending = true
        result = nil
        client.insert(submitted,revision:client.revision) { outcome in
            sending = false
            result = outcome
            inFlight = ""
            if outcome == .failed {
                unconfirmed = submitted
            } else {
                // Keep a local transcript separate from the editable IME range.
                // A correction or reactivation cannot resend an earlier batch.
                acknowledged = String((acknowledged + submitted).suffix(TrackpadText.limit))
            }
        }
    }

    @ViewBuilder private var transcript: some View {
        let current = acknowledged + (unconfirmed ?? inFlight)
        if !current.isEmpty {
            HStack(spacing:8) {
                if let result, result != .failed {
                    Image(systemName:result == .pasted ? "checkmark" : "doc.on.clipboard")
                        .foregroundStyle(.secondary).accessibilityLabel(hint)
                }
                ScrollViewReader { reader in
                    ScrollView(.vertical) {
                        Text(verbatim:current).textSelection(.enabled)
                            .frame(maxWidth:.infinity,alignment:.leading)
                            .fixedSize(horizontal:false,vertical:true)
                            .id("latest")
                    }
                    .frame(height:current.count > 36 || current.contains("\n") ? 62 : 28)
                    .onChange(of:current) { _ in reader.scrollTo("latest",anchor:.bottom) }
                }
                if !sending && unconfirmed == nil {
                    Button { acknowledged = ""; result = nil } label: {
                        Image(systemName:"xmark.circle.fill").foregroundStyle(.secondary)
                            .frame(width:36,height:36)
                    }.accessibilityLabel(Text("Clear local transcript"))
                }
            }.padding(.leading,10)
        }
    }

    @ViewBuilder private var feedback: some View {
        if !sameTarget && !client.resuming {
            Text("The connection changed. Reopen the keyboard to confirm the computer.")
        } else if let text = unconfirmed {
            HStack {
                Text("Input not confirmed. Check the computer before trying again.")
                Spacer()
                Button("Try again") {
                    unconfirmed = nil
                    draft = text
                    insert()
                }.disabled(!sameTarget || !draft.isEmpty || composing)
                Button { unconfirmed = nil } label: {
                    Image(systemName:"xmark.circle.fill").frame(width:36,height:36)
                }.accessibilityLabel(Text("Dismiss"))
            }
        } else if draft.utf8.count > TrackpadText.limit {
            Text("Text too long. Insert a shorter passage.")
        }
    }

    private var hint: String {
        if result == .copied { return String(localized:"Copied to the computer. Paste when ready.") }
        if result == .pasted { return String(localized:"Copied and pasted on the computer") }
        return String(localized:"Type or dictate to copy and paste automatically")
    }

    var body: some View {
        VStack(alignment:.leading,spacing:4) {
            transcript
            feedback.font(.footnote).foregroundStyle(.secondary).fixedSize(horizontal:false,vertical:true)
            HStack(spacing:4) {
                ZStack(alignment:.leading) {
                    if draft.isEmpty && !composing {
                        Text(hint).foregroundStyle(.secondary)
                            .font(.callout).lineLimit(1).minimumScaleFactor(0.8)
                            .padding(.horizontal,12).allowsHitTesting(false)
                    }
                    TrackpadEditor(text:$draft,composing:$composing,spelling:$spelling)
                        .frame(height:draft.count > 36 || draft.contains("\n") ? 68 : 44)
                }.background(Color(uiColor:.secondarySystemGroupedBackground),in:RoundedRectangle(cornerRadius:18))
                if sending {
                    ProgressView().frame(width:44,height:44)
                } else if !draft.isEmpty || composing {
                    Button(action:insert) {
                        Image(systemName:"arrow.up.circle.fill").font(.system(size:32,weight:.medium))
                            .frame(width:44,height:44)
                    }.accessibilityLabel(Text("Insert text"))
                        .disabled(!canInsert || unconfirmed != nil)
                }
            }
        }.padding(.horizontal,12).padding(.vertical,6).background(.regularMaterial)
        .onChange(of:foreground && sameTarget ? spelling : "") { value in
            client.preview(value)
        }
        .onDisappear { client.preview("") }
        .task(id:pending) {
            // Wait for the IME to commit its marked text, and coalesce a burst of
            // dictation updates. A new edit, backgrounding or reroute cancels it.
            guard let batch = pending else { return }
            do { try await Task.sleep(nanoseconds:180_000_000) } catch { return }
            guard !Task.isCancelled, batch == pending else { return }
            insert()
        }
        .task(id:result) {
            guard result == .copied || result == .pasted else { return }
            do { try await Task.sleep(nanoseconds:2_500_000_000) } catch { return }
            if !Task.isCancelled { result = nil }
        }
    }
}

private struct TrackpadScanner: UIViewControllerRepresentable {
    var finished: (String?) -> Void
    func makeUIViewController(context: Context) -> Camera {
        let controller = Camera()
        controller.finished = finished
        return controller
    }
    func updateUIViewController(_ controller: Camera,context: Context) {}
    static func dismantleUIViewController(_ controller: Camera,coordinator: ()) { controller.stop() }

    final class Camera: UIViewController, AVCaptureMetadataOutputObjectsDelegate {
        private let capture = AVCaptureSession()
        private let queue = DispatchQueue(label:"me.cuberoot.trackpad.scan")
        private lazy var preview = AVCaptureVideoPreviewLayer(session:capture)
        var finished: ((String?) -> Void)?
        override func viewDidLoad() {
            super.viewDidLoad()
            preview.videoGravity = .resizeAspectFill
            view.layer.addSublayer(preview)
            AVCaptureDevice.requestAccess(for:.video) { [weak self] allowed in
                DispatchQueue.main.async {
                    guard let self, self.finished != nil else { return }
                    guard allowed else { self.finish(nil); return }
                    self.configure()
                }
            }
        }
        override func viewDidLayoutSubviews() {
            super.viewDidLayoutSubviews()
            preview.frame = view.bounds
            if let orientation = view.window?.windowScene?.interfaceOrientation,
               let rotation = AVCaptureVideoOrientation(rawValue:orientation.rawValue),
               preview.connection?.isVideoOrientationSupported == true { preview.connection?.videoOrientation = rotation }
        }
        private func configure() {
            let output = AVCaptureMetadataOutput()
            guard let device = AVCaptureDevice.default(for:.video), let input = try? AVCaptureDeviceInput(device:device),
                  capture.canAddInput(input) else { finish(nil); return }
            capture.addInput(input)
            guard capture.canAddOutput(output) else { finish(nil); return }
            capture.addOutput(output)
            guard output.availableMetadataObjectTypes.contains(.qr) else { finish(nil); return }
            output.metadataObjectTypes = [.qr]
            output.setMetadataObjectsDelegate(self,queue:.main)
            queue.async { [capture] in capture.startRunning() }
        }
        func metadataOutput(_ output: AVCaptureMetadataOutput,didOutput objects: [AVMetadataObject],
                            from connection: AVCaptureConnection) {
            for case let qr as AVMetadataMachineReadableCodeObject in objects {
                if let text = qr.stringValue { finish(text); return }
            }
        }
        func stop() {
            finished = nil
            queue.async { [capture] in capture.stopRunning() }
        }
        private func finish(_ payload: String?) {
            let deliver = finished
            stop()
            deliver?(payload)
        }
    }
}
