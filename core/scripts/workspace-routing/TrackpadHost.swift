import AppKit
import CoreImage
import CryptoKit
import Network
import SwiftUI

/// Only the workbench knows about device routing. The public desktop app
/// exposes one local Mac, without shell commands or private network settings.
protocol TrackpadRouting: AnyObject {
    var padID: String { get }
    var padName: String { get }
    var padUnlocked: Bool { get }
    var padSource: String? { get }
    var padOptions: [String] { get }
    var padTarget: String? { get }
    var message: String { get set }
    func setPhonePresent(_ on: Bool)
    func selectPad(_ id: String)
    func phoneInput(_ event: String)
    func sendPadText(_ id: String,body: String,destination: String)
}

#if !CUBEROOT_RECEIVER
extension WorkspaceRouter: TrackpadRouting {
    var padID: String { local.rawValue }
    var padName: String { local.routeName }
    var padUnlocked: Bool { graph[local]?.unlocked == true }
    var padSource: String? { graph.source(.phone)?.rawValue }
    var padOptions: [String] {
        DesktopComputer.allCases.filter { target in
            graph[target]?.accessible == true &&
                graph.problem(.init(slot:.phone,source:local,target:target)) == nil
        }.map(\.rawValue)
    }
    var padTarget: String? { graph[.phone]?.ready == false ? nil : graph.target(.phone)?.rawValue }
    func selectPad(_ id: String) {
        guard let target = DesktopComputer(rawValue:id) else { return }
        route(.init(slot:.phone,source:local,target:target))
    }
    func sendPadText(_ id: String,body: String,destination: String) {
        guard let target = DesktopComputer(rawValue:destination) else { return }
        phoneText(id,body:body,target:target)
    }
}
#endif

/// New pairings are only accepted while the panel is open. Rejoining requires
/// the independent key established after a successful first pairing.
@available(macOS 11.0, *)
final class TrackpadHost: ObservableObject {
    private unowned let router: any TrackpadRouting
    private var server: NWListener?
    private var invite: TrackpadInvite?
    private var expiry: Timer?
    private var candidates = [TrackpadChannel]()
    private var peer: TrackpadChannel?
    private var active: String?
    private var revision: UInt64 = 0
    private var lastState = ""
    private var established = false
    private var held = Set<Int>()
    private var pendingText: String?
    private let resumer = TrackpadResumer()
    private var remembered = false
    @Published private(set) var paired = false
    @Published private(set) var connected = false
    @Published private(set) var code: String?
    @Published private(set) var qr: NSImage?
    @Published private(set) var notice = ""
    @Published private(set) var usbStatus = ""
    @Published private(set) var openingUSB = false
    var waiting: Bool { invite != nil }
    var deviceCount: Int { resumer.count }
    var computer: String { router.padName }
    init(_ router: any TrackpadRouting) {
        self.router = router
        resumer.connected = { [weak self] channel in self?.resume(channel) ?? false }
        resumer.available = { [weak self] in self?.confirmPairing() }
    }

    func start() {
        resumer.start()
        paired = resumer.count > 0
    }
    func pause() {
        resumer.stop()
        close()
    }
    func forget(currentOnly: Bool = false) {
        if !resumer.forget(currentOnly:currentOnly) {
            router.message = localized("未能从钥匙串移除配对。","Could not remove the pairing from Keychain.")
        }
        paired = resumer.count > 0
        close()
    }
    private func resume(_ channel: TrackpadChannel) -> Bool {
        guard peer == nil, !connected, router.padUnlocked, router.padSource == nil else { return false }
        peer = channel
        retireCandidates()
        routeMessages(channel)
        remembered = true
        accept()
        return connected
    }
    private func confirmPairing() {
        guard connected, remembered, let pair = resumer.pairing, let port = resumer.port else { return }
        let label = pair.host == "mac" ? " " + Data(computer.utf8).base64EncodedString() : ""
        peer?.send("paired \(pair.host) \(port)\(label)")
    }
    private func routeMessages(_ channel: TrackpadChannel) {
        channel.received = { [weak self,weak channel] line in
            guard let self, self.peer === channel, self.connected else { return }
            self.receive(line)
        }
        channel.ended = { [weak self,weak channel] in
            guard let self, let channel else { return }
            self.candidates.removeAll { $0 === channel }
            if self.peer === channel {
                let pending = !self.connected
                self.close()
                if pending { self.open() }
            }
        }
    }

    private static func addresses() -> [String] {
        var first: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&first) == 0, let first else { return [] }
        defer { freeifaddrs(first) }
        var ips = [String]()
        var next: UnsafeMutablePointer<ifaddrs>? = first
        while let item = next?.pointee {
            next = item.ifa_next
            guard String(cString:item.ifa_name).hasPrefix("en"),
                  let address = item.ifa_addr, address.pointee.sa_family == AF_INET else { continue }
            var name = [CChar](repeating:0,count:Int(NI_MAXHOST))
            guard getnameinfo(address,socklen_t(address.pointee.sa_len),&name,socklen_t(name.count),nil,0,NI_NUMERICHOST) == 0 else { continue }
            let ip = String(cString:name)
            if TrackpadInvite.local(ip), !ips.contains(ip) { ips.append(ip) }
        }
        return ips
    }

    private static func image(_ invite: TrackpadInvite) -> NSImage? {
        guard !invite.hosts.isEmpty, let filter = CIFilter(name:"CIQRCodeGenerator") else { return nil }
        filter.setValue(Data(invite.payload.utf8),forKey:"inputMessage")
        filter.setValue("M",forKey:"inputCorrectionLevel")
        guard let result = filter.outputImage?.transformed(by:.init(scaleX:8,y:8)),
              let pixels = CIContext().createCGImage(result,from:result.extent) else { return nil }
        return NSImage(cgImage:pixels,size:.zero)
    }

    func open() {
        start()
        guard !connected, server == nil, peer == nil else { return }
        guard resumer.count < TrackpadPairing.deviceLimit else {
            notice = localized("配对设备已满。请先在旧设备上忘记这台 Mac。","Pairing list full. Forget this Mac on an old device first.")
            return
        }
        notice = ""
        usbStatus = ""
        guard router.padUnlocked else { notice = localized("请先解锁电脑。","Unlock the computer first."); return }
        guard router.padSource == nil else {
            notice = localized("先断开另一台 Mac 上的触控板连接。","Disconnect the trackpad on the other Mac first.")
            return
        }
        do {
            let listener = try NWListener(using:TrackpadChannel.parameters)
            let key = SymmetricKey(size:.bits256)
            server = listener
            let name = TrackpadInvite.serviceName(computer,key:key)
            listener.service = NWListener.Service(name:name,type:TrackpadInvite.service)
            listener.stateUpdateHandler = { [weak self,weak listener] state in
                guard let self, let listener, self.server === listener else { return }
                switch state {
                case .ready:
                    guard let port = listener.port else { self.failed(); return }
                    let invite = TrackpadInvite(hosts:Self.addresses(),port:port.rawValue,key:key)
                    self.invite = invite
                    self.qr = Self.image(invite)
                    self.renewAfterTimeout()
                case .failed: self.failed()
                default: break
                }
            }
            listener.newConnectionHandler = { [weak self,weak listener] socket in
                guard let self, let listener, self.server === listener, let invite = self.invite,
                      self.peer == nil, self.candidates.count < 4 else { socket.cancel(); return }
                let channel = TrackpadChannel(socket,secret:invite.key,server:true)
                self.candidates.append(channel)
                channel.connected = { [weak self,weak channel] in
                    guard let self, let channel, self.peer == nil,
                          self.candidates.contains(where: { $0 === channel }) else { channel?.close(); return }
                    self.peer = channel
                    self.code = channel.pairingCode
                    self.retireCandidates()
                    if self.code == nil { self.accept() } else { self.renewAfterTimeout() }
                }
                self.routeMessages(channel)
                channel.start()
            }
            listener.start(queue:.main)
        } catch { failed() }
    }

    private func renewAfterTimeout() {
        expiry?.invalidate()
        let timer = Timer(timeInterval:TrackpadInvite.lifetime,repeats:false) { [weak self] timer in
            guard let self, self.expiry === timer, !self.connected else { return }
            self.close()
            self.open()
        }
        expiry = timer
        RunLoop.main.add(timer,forMode:.common)
    }

    #if !CUBEROOT_RECEIVER
    func openUSB() {
        let env = launcherEnvironment()
        guard let root = env["CUBEROOT_REPO"], let listener = server,
              let port = listener.port, !openingUSB else { return }
        openingUSB = true
        usbStatus = ""
        DispatchQueue.global(qos:.userInitiated).async { [weak self,weak listener] in
            let job = Process()
            job.executableURL = URL(fileURLWithPath:"/usr/bin/env")
            job.arguments = ["node",root + "/core/scripts/mobile-ios-live.mjs","--trackpad-usb",String(port.rawValue)]
            job.environment = env
            job.standardOutput = FileHandle.nullDevice
            job.standardError = FileHandle.nullDevice
            let success: Bool
            do {
                try job.run()
                job.waitUntilExit()
                success = job.terminationStatus == 0
            } catch { success = false }
            DispatchQueue.main.async { [weak self,weak listener] in
                guard let self, let listener, self.server === listener else { return }
                self.openingUSB = false
                self.usbStatus = success ? localized("请在 iPhone 或 iPad 上核对配对码","Compare the code on your iPhone or iPad") :
                    localized("请只用数据线连接一台已配对的 iPhone 或 iPad 并解锁","Connect just one paired iPhone or iPad via USB and unlock it")
            }
        }
    }
    #endif
    private func failed() {
        close()
        notice = localized("请检查局域网权限和网络连接。","Check Local Network access and the network connection.")
    }
    private func retireCandidates() {
        openingUSB = false
        usbStatus = ""
        server?.cancel()
        server = nil
        invite = nil
        qr = nil
        let list = candidates
        candidates.removeAll()
        for channel in list where channel !== peer { channel.close() }
    }
    func accept() {
        guard peer != nil, !connected else { return }
        guard TrackpadSession.unlocked, router.padSource == nil else { failed(); return }
        expiry?.invalidate()
        expiry = nil
        connected = true
        code = nil
        router.setPhonePresent(true)
        changed()
    }
    func close() {
        expiry?.invalidate()
        expiry = nil
        let old = peer
        peer = nil
        retireCandidates()
        code = nil
        lastState = ""
        active = nil
        remembered = false
        pendingText = nil
        held.removeAll()
        established = false
        if connected {
            connected = false
            router.setPhonePresent(false)
        }
        old?.close()
    }

    func changed() {
        guard connected, let peer else { return }
        if !router.padUnlocked { close(); return }
        let source = router.padSource
        if established && source != router.padID { close(); return }
        if source == router.padID { established = true }
        let available = router.padOptions
        let next = router.padTarget.flatMap { available.contains($0) ? $0 : nil }
        let state = ([next ?? "-"] + available).joined(separator:" ")
        guard state != lastState else { return }
        if active != next || !held.isEmpty {
            router.phoneInput("r")
            held.removeAll()
        }
        active = next
        lastState = state
        revision += 1
        if let pendingText { typed(pendingText,result:.failed) }
        peer.send("state \(revision) \(state)")
    }

    func typed(_ id: String,result: TrackpadText.Result) {
        guard pendingText == id else { return }
        pendingText = nil
        peer?.send("typed \(id) \(result.rawValue)")
    }

    private func receive(_ line: String) {
        if line == "forget" { if remembered { forget(currentOnly:true) }; return }
        if line == "remember", !remembered, let key = peer?.pairingKey {
            let pair = TrackpadPairing(key:key,host:router.padID)
            remembered = true
            paired = true
            if !resumer.remember(pair) { router.message = localized("仅在本次打开期间记住设备。","Device remembered until you quit.") }
            return
        }
        let fields = line.split(separator:" ",maxSplits:2)
        guard fields.count == 3, UInt64(fields[1]) == revision else { return }
        if fields[0] == "target" {
            let target = String(fields[2])
            guard router.padOptions.contains(target) else { return }
            router.phoneInput("r")
            held.removeAll()
            router.selectPad(target)
            return
        }
        guard let active, router.padSource == router.padID, router.padTarget == active else { return }
        if fields[0] == "pre" {
            let raw = String(fields[2])
            guard raw == "-" || (raw.count <= 172 && TrackpadText.decode(raw).map(TrackpadSpelling.valid) == true) else { return }
            router.phoneInput("pre " + raw)
            return
        }
        if fields[0] == "text" {
            let message = fields[2].split(separator:" ",maxSplits:1).map(String.init)
            guard message.count == 2, UUID(uuidString:message[0]) != nil,
                  TrackpadText.decode(message[1]) != nil, pendingText == nil, held.isEmpty else { return }
            let id = message[0]
            pendingText = id
            router.sendPadText(id,body:message[1],destination:active)
            DispatchQueue.main.asyncAfter(deadline:.now()+4) { [weak self] in self?.typed(id,result:.failed) }
            return
        }
        guard fields[0] == "event" else { return }
        let event = String(fields[2])
        guard TrackpadMotion.valid(event) else { return }
        if event == "r" { held.removeAll() }
        if event.hasPrefix("b ") {
            let args = event.split(separator:" ")
            guard let button = Int(args[1]) else { return }
            if args[2] == "1" {
                guard held.insert(button).inserted else { return }
            } else if held.remove(button) == nil { return }
        }
        router.phoneInput(event)
    }
}

#if !CUBEROOT_RECEIVER
struct TrackpadPairPanel: View {
    @ObservedObject var host: TrackpadHost
    @Binding var visible: Bool
    let showPhone: () -> Void
    var body: some View {
        HStack(spacing:24) {
            if let qr = host.qr {
                Image(nsImage:qr).resizable().interpolation(.none)
                    .frame(width:164,height:164).padding(18).background(.white,in:RoundedRectangle(cornerRadius:12))
                    .accessibilityLabel(localized("一次性配对码","One-time pairing code"))
            }
            VStack(alignment:.leading,spacing:12) {
                if host.connected {
                    Label(localized("触控板已连接","Trackpad connected"),systemImage:"checkmark.circle.fill").foregroundStyle(Color.accentColor)
                    Button(localized("断开","Disconnect")) { host.pause(); visible = false }
                } else if let code = host.code {
                    Text(localized("核对 iPhone 或 iPad 上的配对码","Compare the code on iPhone or iPad")).font(.headline)
                    Text(code).font(.system(size:32,weight:.medium,design:.rounded)).monospacedDigit().tracking(4)
                    HStack {
                        Button(localized("拒绝","Decline")) { host.close(); visible = false }
                        Button(localized("允许连接","Allow")) { host.accept() }.buttonStyle(.borderedProminent)
                    }
                } else if !host.notice.isEmpty {
                    Text(host.notice)
                    Button(localized("重试","Try again")) { host.open() }
                } else {
                    Text(localized("在魔方根打开「触控板」","Open Trackpad in CubeRoot")).font(.headline)
                    Text(host.qr == nil ? host.computer : localized("选择 \(host.computer) 或扫码","Select \(host.computer) or scan the code"))
                        .foregroundStyle(.secondary)
                    HStack {
                        Button { host.openUSB() } label: {
                            Label(localized("通过 USB 连接","Connect via USB"),systemImage:"cable.connector")
                        }.disabled(!host.waiting || host.openingUSB)
                        if host.openingUSB { ProgressView().controlSize(.small) }
                    }
                    if !host.usbStatus.isEmpty { Text(host.usbStatus).font(.caption).foregroundStyle(.secondary) }
                }
                if host.paired && host.code == nil {
                    Button(host.connected ? localized("忘记此设备","Forget Device") : localized("忘记所有设备","Forget All Devices"),role:.destructive) { host.forget(currentOnly:host.connected); visible = false }
                        .buttonStyle(.link)
                }
            }.fixedSize(horizontal:false,vertical:true)
            Spacer(minLength:0)
            Button { visible = false } label: { Image(systemName:"xmark.circle.fill") }
                .buttonStyle(.plain).foregroundStyle(.secondary)
                .accessibilityLabel(localized("关闭配对","Close pairing"))
        }
        .padding(16)
        .background(.primary.opacity(0.04),in:RoundedRectangle(cornerRadius:14))
        .onAppear { host.open() }
        .onDisappear { if !host.connected { host.close() } }
        .onChange(of:host.connected) { _,connected in
            if connected { visible = false; showPhone() }
        }
    }
}
#endif
