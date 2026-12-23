import Foundation
import AppKit
import Combine
import SwiftUI
import UniformTypeIdentifiers
import CryptoKit
import Darwin

private let fm = FileManager.default
#if SHARE
let transferRoot = fm.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/CubeRoot Dev Shared/Transfers")
#else
let transferRoot = fm.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/CubeRoot Devices/Transfers")
#endif
func tr(_ cn:String,_ en:String) -> String { Locale.preferredLanguages.first?.hasPrefix("zh") == true ? cn : en }
private func transferError(_ text:String)->NSError { NSError(domain:"CubeRoot.Transfer",code:1,userInfo:[NSLocalizedDescriptionKey:text]) }
struct DeviceFolder: Codable, Identifiable {
    let id:String
#if !SHARE
    init(peer:String) {
        id="macSend"; name=peer; path=tr("下载","Downloads"); bookmark=Data()
    }
#endif
    var name:String
    let path:String
    let bookmark:Data
    init(name:String,url:URL) throws {
        id=UUID().uuidString
        self.name=name
        let real=url.resolvingSymlinksInPath().standardizedFileURL
        path=real.path
        bookmark=try real.bookmarkData(options:.minimalBookmark,includingResourceValuesForKeys:nil,relativeTo:nil)
    }
    func resolve() throws -> URL {
        var stale=false
        let folder=try URL(resolvingBookmarkData:bookmark,options:[.withoutUI,.withoutMounting],relativeTo:nil,bookmarkDataIsStale:&stale)
        guard folder.resolvingSymlinksInPath().standardizedFileURL.path==path,
              try folder.resourceValues(forKeys:[.isDirectoryKey]).isDirectory==true else {
            throw transferError(tr("请在访达重新连接共享文件夹","Reconnect the shared folder in Finder"))
        }
        return folder
    }
}
struct TransferItem: Codable,Identifiable {
    var id:String
    var action:String
    var name:String
    var path:String
    var peer:String
    var done:Int64=0
    var total:Int64=0
    var result=""
    var status="queued"
    var error=""
    var updated:Double=0
    var speed:Int64=0
    var pid:Int32=0
    var averageSpeed:Int64?
    var itemSummary: String?
    var estimatingTotal: Bool?
    var batch:String?
    var device:DeviceFolder?
    var fingerprint:String?
    var root:URL {transferRoot.appendingPathComponent(id)}
    var meta:URL {root.appendingPathExtension("json")}
    var control:URL {root.appendingPathExtension("control")}
    var terminal:Bool {status=="complete" || status=="cancelled"}
    var active:Bool {["queued","preparing","listing","running","saving"].contains(status)}
    var incoming:Bool {action=="pull" || action=="macReceive"}
    var localURL:URL? {
        guard status=="complete" else{return nil}
        return URL(fileURLWithPath:(action=="push" || action=="macSend") ? path : result)
    }
    mutating func save(_ state:String) throws {
        status=state;updated=Date().timeIntervalSince1970;pid=getpid()
        try JSONEncoder().encode(self).write(to:meta,options:.atomic)
    }
}

// Use elapsed time and actual byte deltas, so the ETA doesn't swing with every burst.
private struct TransferEstimates {
    private struct Sample {
        let pid: Int32
        let time: Double
        let bytes: Int64
        let rate: Double
    }
    private var samples = [String: Sample]()

    mutating func retain(_ live: Set<String>) {
        samples = samples.filter { live.contains($0.key) }
    }

    mutating func remaining(_ row: TransferItem) -> String? {
        guard row.status == "running", row.estimatingTotal != true, row.total > row.done, row.done >= 0,
              Date().timeIntervalSince1970 - row.updated < 2, row.speed > 0 else {
            samples[row.id] = nil
            return nil
        }
        var rate = Double(row.speed)
        if let old = samples[row.id], old.pid == row.pid, row.done >= old.bytes {
            let dt = row.updated - old.time
            if dt == 0 { rate = old.rate }
            else if dt > 0 && dt < 2 {
                let measured = Double(row.done - old.bytes) / dt
                let smoothing = row.action == "finder" && Double(row.total - row.done) / max(1,old.rate) > 3600 ? 60.0 : 5.0
                rate = old.rate + (measured - old.rate) * (1 - exp(-dt / smoothing))
            }
        }
        samples[row.id] = Sample(pid: row.pid, time: row.updated, bytes: row.done, rate: rate)
        guard rate > 0 else { return nil }
        let seconds = min(86400000, max(1, ceil(Double(row.total - row.done) / rate)))
        let formatter = DateComponentsFormatter()
        formatter.unitsStyle = .abbreviated
        formatter.allowedUnits = seconds >= 86400 ? [.day, .hour] : (seconds >= 3600 ? [.hour, .minute] : [.minute, .second])
        formatter.maximumUnitCount = 2
        guard let time = formatter.string(from: seconds) else { return nil }
        return tr("剩余约 " + time, "About " + time + " left")
    }
}

private extension TransferItem {
    static func read(_ url: URL) -> TransferItem? {
        guard url.pathExtension == "json", let data = try? Data(contentsOf: url),
              let row = try? JSONDecoder().decode(Self.self, from: data),
              row.id.count == 32, row.id.allSatisfy({ $0.isHexDigit }),
              row.meta.lastPathComponent == url.lastPathComponent else { return nil }
        return row
    }

    var fraction: Double {
        total > 0 ? min(1, max(0, Double(done) / Double(total))) : 0
    }

    var percentage: String {
        if action == "finder" { return String(format: "%.2f%%", min(99.99, fraction * 100)) }
        return "\(min(status == "complete" ? 100 : 99, Int(fraction * 100)))%"
    }

    var rateLabel: String {
        // A blocked read produces no samples. Don't keep showing the last fast burst.
        let rate = Date().timeIntervalSince1970 - updated > 2 ? 0 : speed
        return Self.formatRate(rate)
    }
    static func formatRate(_ rate:Int64) -> String {
        if rate <= 0 { return "0 MB/s" }
        if rate < 1_000_000 { return String(format: "%.1f KB/s", Double(rate) / 1_000) }
        return String(format: "%.1f MB/s", Double(rate) / 1_000_000)
    }

    var transferLabel: String {
        func bytes(_ n: Int64) -> String { ByteCountFormatter.string(fromByteCount: n, countStyle: .file) }
        switch status {
        case "running": return "\(bytes(done)) / \(bytes(total))"
        case "paused": return tr("已暂停","Paused")+"  "+bytes(done)
        case "preparing":
            if action=="pull" || action=="push" {return tr("正在连接 Windows","Connecting to Windows")}
            if action=="folder" {return tr("正在读取文件列表","Reading file list")}
            return tr("正在准备发送","Preparing to send")
        case "listing":return tr("正在读取文件列表","Reading file list")
        case "saving":return tr("正在保存","Saving")
        case "cancelled":return tr("已取消","Cancelled")
        case "complete":
            let copied=tr("已复制","Copied")+"  "+bytes(total)
            guard let averageSpeed,averageSpeed>0 else {return copied}
            return copied+"  "+tr("平均 ","Avg. ")+Self.formatRate(averageSpeed)
        case "failed":return error
        default:return tr("等待传输","Queued")
        }
    }
}

private let progressTool = Bundle.main.executableURL!.deletingLastPathComponent().appendingPathComponent("TransferProgress")
private func showProgress(_ argument:String) {
    let task=Process()
    task.executableURL=progressTool
    task.arguments=[argument]
    task.standardInput=FileHandle.nullDevice
    // The accessory can outlive both SSH and the job. Inheriting stderr keeps
    // sshd waiting for EOF when both machines have active progress windows.
    task.standardError=FileHandle.nullDevice
    task.standardOutput=FileHandle.nullDevice
    try? task.run()
}

#if !SHARE
private struct MacEntry: Codable {
    let path:String
    let size:Int64
}
private struct MacManifest: Codable {
    let id:String
    let name:String
    let digest:String
    let entries:[MacEntry]
}

// SSH carries a length-prefixed manifest, resume offsets, raw bytes and a final receipt.
// Names never enter the remote shell command.
private extension FileHandle {
    func send<T:Encodable>(_ value:T) throws {
        let data=try JSONEncoder().encode(value)
        var length=UInt64(data.count).bigEndian
        try write(contentsOf:withUnsafeBytes(of:&length){Data($0)})
        try write(contentsOf:data)
    }
    func receive<T:Decodable>(_ type:T.Type) throws -> T {
        let header=try exact(8)
        let length=header.withUnsafeBytes{$0.loadUnaligned(as:UInt64.self).bigEndian}
        guard length<=64*1024*1024 else {throw transferError("Invalid message size")}
        return try JSONDecoder().decode(type,from:exact(Int(length)))
    }
    func exact(_ n:Int) throws -> Data {
        var data=Data()
        while data.count<n {
            guard let chunk=try read(upToCount:n-data.count), !chunk.isEmpty else {
                throw transferError(tr("连接中断，请检查另一台 Mac 后继续","Connection interrupted. Check the other Mac and resume."))
            }
            data.append(chunk)
        }
        return data
    }
}

private extension FolderCopy {
    func sendMac(_ manifest:MacManifest, sources:[(URL,String,Int64,Date?)]) throws {
        let task=Process(), input=Pipe(), output=Pipe()
        task.executableURL=URL(fileURLWithPath:"/usr/bin/ssh")
        task.arguments=["-T","-oBatchMode=yes","-oStrictHostKeyChecking=yes","-oConnectTimeout=6",
                        "-oServerAliveInterval=5","-oServerAliveCountMax=2",item.peer=="Mac mini" ? "mini":"mbp",
                        "exec \"$HOME/Applications/CubeRoot Dev.app/Contents/MacOS/TransferProgress\" --receive"]
        task.standardInput=input; task.standardOutput=output
        let writer=input.fileHandleForWriting, reader=output.fileHandleForReading
        // A broken SSH pipe must fail only this job.
        _ = fcntl(writer.fileDescriptor,F_SETNOSIGPIPE,1)
        try task.run()
        defer { try? writer.close(); try? reader.close(); task.waitUntilExit() }
        try writer.send(manifest)
        let offsets=try reader.receive([Int64].self)
        if manifest.entries.isEmpty {return}
        guard offsets.count==sources.count else {throw transferError("Invalid resume response")}
        guard zip(sources,offsets).allSatisfy({ $1>=0 && $1<=max(0,$0.2) }) else {throw transferError("Invalid resume offset")}
        item.done=offsets.reduce(0,+)
        let start=ProcessInfo.processInfo.systemUptime, resumed=item.done
        previous=item.done; last=start
        try item.save("running")
        for ((source,_,size,mtime),offset) in zip(sources,offsets) where size>=0 {
            try check()
            let file=try FileHandle(forReadingFrom:source)
            defer {try? file.close()}
            try file.seek(toOffset:UInt64(offset))
            var left=size-offset
            while left>0 {
                try check()
                let n=Int(min(left,1024*1024))
                try writer.write(contentsOf:file.exact(n))
                left-=Int64(n); item.done+=Int64(n)
                try pulse()
            }
            let now=try URL(fileURLWithPath:source.path).resourceValues(forKeys:[.fileSizeKey,.contentModificationDateKey])
            guard now.contentModificationDate==mtime,Int64(now.fileSize ?? -1)==size else {
                throw transferError(tr("源文件已变化，请取消后重新拖入","Source changed. Cancel and add it again."))
            }
        }
        try check()
        try item.save("saving")
        try writer.send("finish")
        item.result=try reader.receive(String.self)
        recordAverage(start,resumed)
    }

    func recordAverage(_ start:Double,_ resumed:Int64) {
        let elapsed=ProcessInfo.processInfo.systemUptime-start
        if elapsed>0 && item.done>resumed {
            item.averageSpeed=Int64(Double(item.done-resumed)/elapsed)
        }
    }

    static func receiveMac() throws {
        let input=FileHandle.standardInput, output=FileHandle.standardOutput
        let m=try input.receive(MacManifest.self)
        func valid(_ component:String)->Bool {
            !component.isEmpty && component != "." && component != ".." && !component.contains("/") && !component.contains("\0")
        }
        guard m.id.count==32,m.id.allSatisfy({$0.isHexDigit}),valid(m.name) else {throw transferError("Invalid transfer")}
        try fm.createDirectory(at:transferRoot,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
        let folder=fm.homeDirectoryForCurrentUser.appendingPathComponent("Downloads",isDirectory:true)
        let tmp=folder.appendingPathComponent(".cuberoot-"+m.id+".part")
        var row=TransferItem(id:m.id,action:"macReceive",name:m.name,path:"",peer:fm.fileExists(atPath:transferRoot.deletingLastPathComponent().appendingPathComponent("agent.py").path) ? "Mac mini":"MacBook Pro",fingerprint:m.digest)
        let lock=open(row.root.appendingPathExtension("lock").path,O_CREAT|O_RDWR,0o600)
        guard lock>=0 else {throw transferError("Cannot lock transfer")}
        defer {close(lock)}
        guard flock(lock,LOCK_EX|LOCK_NB)==0 else {throw transferError("Busy")}
        if let prior=TransferItem.read(row.meta) {
            guard prior.action=="macReceive",prior.name==m.name else {throw transferError("Invalid job")}
            if prior.status=="complete" {
                try output.send(m.entries.map{max(0,$0.size)})
                if !m.entries.isEmpty { _=try input.receive(String.self); try output.send(prior.result) }
                return
            }
            if m.entries.isEmpty {
                if fm.fileExists(atPath:tmp.path){try fm.removeItem(at:tmp)}
                try row.save("cancelled"); try output.send([Int64]());return
            }
            guard prior.fingerprint==m.digest else {throw transferError("Source changed")}
        } else if m.entries.isEmpty {try output.send([Int64]());return}
        else if fm.fileExists(atPath:tmp.path) {throw transferError("Unrecognized partial file")}
        let job=FolderCopy(row)
        do {
            try job.item.save("preparing")
            showProgress(m.id)
            var offsets=[Int64](), targets=[URL]()
            var dirs=Set<String>()
            for (index,entry) in m.entries.enumerated() {
                let parts=entry.path.components(separatedBy:"/")
                guard index==0 ? entry.path.isEmpty : (parts.allSatisfy(valid) && dirs.contains(parts.dropLast().joined(separator:"/"))) else {throw transferError("Invalid path")}
                let target=index==0 ? tmp : tmp.appendingPathComponent(entry.path)
                targets.append(target)
                var info=stat()
                let exists=lstat(target.path,&info)==0
                if entry.size == -1 {
                    guard !exists || (info.st_mode & S_IFMT)==S_IFDIR else {throw transferError("Invalid directory")}
                    if !exists {try fm.createDirectory(at:target,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])}
                    dirs.insert(entry.path); offsets.append(0)
                } else {
                    guard entry.size>=0,!exists || ((info.st_mode & S_IFMT)==S_IFREG && info.st_nlink==1 && info.st_size<=entry.size) else {throw transferError("Invalid partial file")}
                    offsets.append(info.st_size)
                    job.item.total+=entry.size
                }
            }
            job.item.done=offsets.reduce(0,+); job.previous=job.item.done
            let start=ProcessInfo.processInfo.systemUptime, resumed=job.item.done
            job.last=start
            try job.item.save("running")
            try output.send(offsets)
            for (i,entry) in m.entries.enumerated() where entry.size>=0 {
                let fd=open(targets[i].path,O_WRONLY|O_CREAT|O_NOFOLLOW,0o600)
                guard fd>=0 else {throw POSIXError(.EIO)}
                let file=FileHandle(fileDescriptor:fd,closeOnDealloc:true)
                defer {try? file.close()}
                guard try file.seekToEnd()==UInt64(offsets[i]) else {throw transferError("Partial file changed")}
                var left=entry.size-offsets[i]
                while left>0 {
                    let n=Int(min(left,1024*1024))
                    try file.write(contentsOf:input.exact(n))
                    left-=Int64(n);job.item.done+=Int64(n)
                    try job.pulse()
                }
                try file.close()
            }
            guard try input.receive(String.self)=="finish" else {throw transferError("Missing confirmation")}
            try job.item.save("saving")
            try job.publish(folder,tmp,folder.appendingPathComponent(m.name),m.entries[0].size<0)
            job.recordAverage(start,resumed)
            try job.item.save("complete")
            try output.send(job.item.result)
        } catch {
            if job.item.status != "complete" {
                job.item.error=error.localizedDescription
                try? job.item.save("paused")
            }
            throw error
        }
    }
}
#endif
private struct TransferStop:Error { let cancel:Bool }
final class FolderCopy {
    var item:TransferItem
    private var last=ProcessInfo.processInfo.systemUptime
    private var previous:Int64=0
    private var staging:URL?
    init(_ job:TransferItem){ item=job }
    private func check() throws {
        if fm.fileExists(atPath:item.control.path){
            let action=try String(contentsOf:item.control,encoding:.utf8)
            throw TransferStop(cancel:action=="cancel")
        }
    }
    private func pulse(_ force:Bool=false) throws {
        let now=ProcessInfo.processInfo.systemUptime
        if force || now-last>0.25 {
            item.speed=Int64(Double(item.done-previous)/max(now-last,0.01))
            previous=item.done;last=now
            try item.save("running")
        }
    }
    private func copyOne(_ src:URL,_ dst:URL,_ count:Int64) throws {
        let input=try FileHandle(forReadingFrom:src)
        defer {try? input.close()}
        let raw=open(dst.path,O_CREAT|O_NOFOLLOW|O_RDWR,0o600)
        guard raw>=0 else {throw POSIXError(POSIXErrorCode(rawValue:errno) ?? .EIO)}
        let output=FileHandle(fileDescriptor:raw,closeOnDealloc:true)
        defer {try? output.close()}
        var st=stat()
        guard fstat(raw,&st)==0,(st.st_mode & S_IFMT)==S_IFREG,st.st_nlink==1 else {throw transferError("Invalid partial file")}
        var offset:Int64=0
        while offset<count {
            try check()
            let n=Int(min(1024*1024,count-offset))
            let block=try input.read(upToCount:n) ?? Data()
            guard block.count==n else{throw transferError(tr("源文件已变化","Source changed"))}
            var matches=false
            if offset+Int64(n)<=st.st_size {
                matches=try output.read(upToCount:n)==block
                if !matches {try output.seek(toOffset:UInt64(offset))}
            }
            if !matches {try output.write(contentsOf:block)}
            offset+=Int64(n);item.done+=Int64(n)
            if matches {previous+=Int64(n)}
            try pulse()
        }
        try output.truncate(atOffset:UInt64(count))
        try output.synchronize()
    }
    private func copyTree() throws {
#if !SHARE
        if item.action=="macSend" {try check()}
#endif
        let src=URL(fileURLWithPath:item.path).standardizedFileURL
        try check()
        let keys:Set<URLResourceKey>=[.isDirectoryKey,.isRegularFileKey,.isSymbolicLinkKey,.fileSizeKey,.contentModificationDateKey]
        var entries:[(URL,String,Int64,Date?)]=[]
        var hash=SHA256()
        item.total=0;item.done=0;item.speed=0
        func visit(_ url:URL,_ relative:String) throws {
            try check()
            let attr=try url.resourceValues(forKeys:keys)
            guard attr.isSymbolicLink != true,(attr.isRegularFile==true || attr.isDirectory==true) else {
                throw transferError(tr("不支持链接或特殊文件","Links and special files are unsupported")+"  "+url.lastPathComponent)
            }
            let size:Int64=attr.isDirectory==true ? -1 : Int64(attr.fileSize ?? 0)
            let mtime=attr.contentModificationDate
            entries.append((url,relative,size,mtime))
            hash.update(data:Data("\(relative.utf8.count):\(relative):\(size):\(mtime?.timeIntervalSince1970 ?? 0)\n".utf8))
            if size>=0 { item.total+=size;return }
            let children=try fm.contentsOfDirectory(at:url,includingPropertiesForKeys:Array(keys))
            for child in children.sorted(by:{$0.lastPathComponent<$1.lastPathComponent}){
                try visit(child,relative.isEmpty ? child.lastPathComponent : relative+"/"+child.lastPathComponent)
            }
        }
        try visit(src,"")
        let digest=Data(hash.finalize()).base64EncodedString()
        if let was=item.fingerprint,was != digest {throw transferError(tr("源文件已变化，请取消后重新拖入","Source changed. Cancel and add it again."))}
        item.fingerprint=digest
#if !SHARE
        if item.action=="macSend" {
            try item.save("preparing")
            try sendMac(MacManifest(id:item.id,name:item.name,digest:digest,entries:entries.map{MacEntry(path:$0.1,size:$0.2)}),sources:entries)
            return
        }
#endif
        guard let device=item.device else {throw transferError("Missing destination")}
        let folder=try device.resolve()
        let real=src.resolvingSymlinksInPath()
        guard folder.path != real.path,!folder.path.hasPrefix(real.path+"/") else {
            throw transferError(tr("不能复制到自身或子目录","Destination is inside source"))
        }
        let tmp=folder.appendingPathComponent(".cuberoot-"+item.id+".part")
        staging=tmp
        try pulse(true)
        for (source,relative,size,mtime) in entries {
            try check()
            let target=relative.isEmpty ? tmp : tmp.appendingPathComponent(relative)
            if size<0 {
                if fm.fileExists(atPath:target.path){
                    let a=try target.resourceValues(forKeys:[.isDirectoryKey,.isSymbolicLinkKey])
                    guard a.isDirectory==true,a.isSymbolicLink != true else {throw transferError("Invalid temporary directory")}
                }else{try fm.createDirectory(at:target,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])}
            }else{
                try copyOne(source,target,size)
                let current=try URL(fileURLWithPath:source.path).resourceValues(forKeys:keys)
                guard current.contentModificationDate==mtime,current.isRegularFile==true,Int64(current.fileSize ?? -1)==size else {
                    throw transferError(tr("源文件已变化","Source changed"))
                }
            }
        }
        try check()
        try item.save("saving")
        try publish(folder,tmp,src,entries[0].2<0)
    }
    private func publish(_ folder:URL,_ tmp:URL,_ src:URL,_ tree:Bool) throws {
        for i in 1...9999 {
            var base=tree ? src.lastPathComponent : src.deletingPathExtension().lastPathComponent
            if i>1 {base+=" (\(i))"}
            if !tree && !src.pathExtension.isEmpty {base+="."+src.pathExtension}
            let target=folder.appendingPathComponent(base)
            do {try fm.moveItem(at:tmp,to:target); item.result=target.path;return}
            catch where fm.fileExists(atPath:target.path){continue}
        }
        throw transferError("No available file name")
    }
    func run(){
        let lock=open(item.root.appendingPathExtension("lock").path,O_CREAT|O_RDWR,0o600)
        guard lock>=0 else{return}
        defer {close(lock)}
        guard flock(lock,LOCK_EX|LOCK_NB)==0 else{return}
        do {
            item.error="";item.speed=0
            try item.save("preparing")
            try copyTree()
            try item.save("complete")
            showProgress("--copy-complete")
        }catch let signal as TransferStop{
#if !SHARE
            if signal.cancel && item.action=="macSend" && item.fingerprint != nil {
                do {try sendMac(MacManifest(id:item.id,name:item.name,digest:"",entries:[]),sources:[])}
                catch {item.error=error.localizedDescription;try? item.save("failed");return}
            }
#endif
            if signal.cancel,let tmp=staging,fm.fileExists(atPath:tmp.path){
                do {try fm.removeItem(at:tmp)}catch{item.error=error.localizedDescription;try? item.save("failed");return}
            }
            try? item.save(signal.cancel ? "cancelled":"paused")
        }catch{
            item.error=error.localizedDescription
            try? item.save("failed")
        }
    }
}

#if TRANSFER_PANEL
import AudioToolbox

// SwiftUI text and progress indicators can consume background drag events.
// Keep native buttons above one continuous AppKit drag surface.
private final class TransferDragSurface: NSView {
    var toggle: () -> Void = {}
    var hide: () -> Void = {}
    var dragged: () -> Void = {}
    private let resize = NSButton()
    private let close = NSButton()
    weak var queueArea: NSView?

    override func hitTest(_ point: NSPoint) -> NSView? {
        // Pass just the disclosure and its scroll area through to SwiftUI.
        if let area = queueArea, area.window === window,
           area.bounds.contains(area.convert(point, from: superview)) { return nil }
        return super.hitTest(point)
    }

    override init(frame: NSRect) {
        super.init(frame: frame)
        for button in [resize, close] {
            button.isBordered = false
            button.imagePosition = .imageOnly
            button.contentTintColor = .secondaryLabelColor
            button.target = self
            button.action = #selector(performAction(_:))
            addSubview(button)
        }
        set(close, "xmark.circle.fill", tr("隐藏进度，传输继续","Hide progress and keep copying"))
    }
    required init?(coder: NSCoder) { nil }

    private func set(_ button: NSButton, _ symbol: String, _ title: String) {
        guard button.toolTip != title else { return }
        button.image = NSImage(systemSymbolName: symbol, accessibilityDescription: title)
        button.toolTip = title
        button.setAccessibilityLabel(title)
    }

    var compact = false {
        didSet {
            set(resize, compact ? "plus.circle.fill" : "minus.circle.fill",
                compact ? tr("展开传输详情","Expand transfer details") : tr("收起为进度条","Collapse to progress bar"))
            if compact != oldValue { needsLayout = true }
        }
    }

    override func layout() {
        super.layout()
        let y = compact ? floor(bounds.midY - 11) : bounds.maxY - 32
        close.frame = NSRect(x: bounds.maxX - 32, y: y, width: 22, height: 22)
        resize.frame = close.frame.offsetBy(dx: -24, dy: 0)
    }

    @objc private func performAction(_ sender: NSButton) {
        if sender === resize { toggle() } else { hide() }
    }

    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    override var mouseDownCanMoveWindow: Bool { false }
    // WindowServer can ignore performDrag for remote pointers. Track this
    // view's own mouse events so local and shared screens behave alike.
    private var grab: (origin: NSPoint, pointer: NSPoint)?
    override func mouseDown(with event: NSEvent) {
        guard let window else { return }
        grab = (window.frame.origin, pointer(event))
    }

    // Queued events can still carry coordinates relative to the old frame.
    // Core Graphics reports a fixed screen space with a downward Y axis.
    private func pointer(_ event: NSEvent) -> NSPoint {
        if let point = event.cgEvent?.location { return NSPoint(x: point.x, y: -point.y) }
        let point = window?.convertPoint(toScreen: event.locationInWindow) ?? event.locationInWindow
        return NSPoint(x: point.x, y: point.y - (NSScreen.screens.first?.frame.maxY ?? 0))
    }

    override func mouseDragged(with event: NSEvent) {
        guard let window, let grab else { return }
        let point = pointer(event)
        dragged()
        window.setFrameOrigin(NSPoint(x: grab.origin.x + point.x - grab.pointer.x,
                                      y: grab.origin.y + point.y - grab.pointer.y))
    }
    override func mouseUp(with event: NSEvent) {
        grab = nil
        guard let window, let bounds = (window.screen ?? NSScreen.main)?.visibleFrame else { return }
        let frame = window.frame
        window.setFrameOrigin(NSPoint(x: max(bounds.minX, min(frame.minX, bounds.maxX - frame.width)),
                                      y: max(bounds.minY, min(frame.minY, bounds.maxY - frame.height))))
    }
}

private struct TransferQueueArea: NSViewRepresentable {
    let surface: TransferDragSurface
    func makeNSView(context: Context) -> NSView {
        let area = NSView()
        surface.queueArea = area
        return area
    }
    func updateNSView(_ nsView: NSView, context: Context) {}
}

private struct TransferProgressView: View {
    let rows: [TransferItem]
    let surface: TransferDragSurface
    var queueExpanded = false
    var toggleQueue: () -> Void = {}
    var remaining: [String: String] = [:]
    var compact = false
    var body: some View {
        Group {
            if compact, let row = rows.first(where: { $0.status == "running" }) ?? rows.first {
                HStack(spacing: 8) {
                    if row.status == "running" {
                        if row.total > 0 && row.estimatingTotal != true {
                            Text(row.percentage).fontWeight(.medium).fixedSize()
                        }
                        Text(row.rateLabel).fixedSize()
                        Text(remaining[row.id] ?? tr("估算中","Estimating")).foregroundStyle(.secondary)
                    } else {
                        Text(row.transferLabel).truncationMode(.middle)
                    }
                    Spacer(minLength: 0)
                    if rows.count > 1 { Text("+\(rows.count-1)").foregroundStyle(.secondary) }
                }
                .font(.callout).lineLimit(1).padding(.leading, 14).padding(.trailing, 60)
                .frame(width: 308, height: 38)
                .help(row.name)
            } else {
                details.padding(14).frame(width: rows.first?.action == "finder" ? 380 : 340)
            }
        }.monospacedDigit()
            .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 14))
    }

    private var details: some View {
        let queued = rows.filter { $0.status == "queued" }
        let visible = rows.filter { $0.status != "queued" }.prefix(4)
        return VStack(spacing: 12) {
            ForEach(visible) { row in
                VStack(spacing: 6) {
                    if let summary = row.itemSummary {
                        HStack {
                            Text(summary).font(.caption).foregroundStyle(.secondary)
                            Spacer()
                    }.padding(.trailing, row.id == visible.first?.id ? 46 : 0)
                    }
                    HStack(spacing: 8) {
                        Image(systemName: row.action == "finder" ? "arrow.left.arrow.right" : row.status == "complete" ? "checkmark.circle.fill" : (row.incoming ? "arrow.down.circle" : "arrow.up.circle"))
                            .foregroundStyle(Color.accentColor)
                        Text(row.name).fontWeight(.medium).lineLimit(1).truncationMode(.middle)
                        Spacer(minLength: 0)
                        if row.status=="running" {
                            let eta = remaining[row.id] ?? tr("正在估算剩余时间","Estimating time left")
                            Text(eta).font(.caption).foregroundStyle(.secondary).fixedSize()
                        }
                        if row.status == "running" && row.total > 0 && row.estimatingTotal != true { Text(row.percentage).fixedSize() }
                    }.padding(.trailing, row.id == visible.first?.id && row.itemSummary == nil ? 46 : 0)
                    if row.total > 0 {
                        ProgressView(value: row.fraction).controlSize(.small)
                    } else if row.active {
                        ProgressView().progressViewStyle(.linear).controlSize(.small)
                    }
                    HStack {
                        Text(row.transferLabel).lineLimit(1).truncationMode(.middle)
                        Spacer()
                        if row.status == "running" { Text(row.rateLabel).fixedSize() }
                    }.font(.callout).foregroundStyle(.secondary)
                }
            }
            if rows.count > 4 || !queued.isEmpty {
                let completed = rows.filter { $0.status == "complete" }.count
                VStack(spacing: 8) {
                    HStack {
                        Text(tr("已完成 \(completed) / \(rows.count) 项","\(completed) of \(rows.count) copied"))
                            .foregroundStyle(.secondary)
                        Spacer()
                        if !queued.isEmpty {
                            Button(action: toggleQueue) {
                                HStack(spacing: 5) {
                                    Text(tr("\(queued.count) 项排队中","\(queued.count) queued"))
                                    Image(systemName: queueExpanded ? "chevron.up" : "chevron.down")
                                        .font(.caption.bold()).accessibilityHidden(true)
                                }.frame(minHeight: 22).contentShape(Rectangle())
                            }
                            .buttonStyle(.plain).foregroundStyle(Color.accentColor)
                            .accessibilityValue(queueExpanded ? tr("已展开","Expanded") : tr("已收起","Collapsed"))
                        }
                    }.padding(.trailing, visible.isEmpty ? 46 : 0)
                    if queueExpanded && !queued.isEmpty {
                        ScrollView {
                            VStack(alignment: .leading, spacing: 6) {
                                ForEach(queued) { row in
                                    HStack(alignment: .firstTextBaseline, spacing: 8) {
                                        Image(systemName: row.incoming ? "arrow.down.circle" : "arrow.up.circle")
                                            .foregroundStyle(.secondary)
                                        Text(row.name).fixedSize(horizontal: false, vertical: true)
                                    }
                                    .frame(maxWidth: .infinity, minHeight: 20, alignment: .leading)
                                    .help(row.path)
                                }
                            }.padding(.trailing, 10)
                        }.frame(height: min(260, CGFloat(queued.count) * 26 + 8))
                    }
                }.font(.callout).background(TransferQueueArea(surface: surface))
            }
        }
    }
}

// This accessory lives in Dev.app and only observes the existing job records.
// Closing it never signals a transfer or changes the foreground application.
@main
private final class TransferPanel {
    private let panel = NSPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                                backing: .buffered, defer: true)
    private let surface = TransferDragSurface(frame: .zero)
    private lazy var host = NSHostingView(rootView: TransferProgressView(rows: [], surface: surface))
    private var queueExpanded = false
    private var moved = false
    private var estimates = TransferEstimates()
    private var watched = Set<String>()
    private var expiry: Date?
    private var finder: FinderTransferMonitor?
    private var hidden = Set<String>()

    @MainActor static func main() {
        if CommandLine.arguments.dropFirst().first == "--can-update" {
            guard let fd = try? FinderTransferMonitor.updateLock(), fd >= 0,
                  let files = try? fm.contentsOfDirectory(at: transferRoot, includingPropertiesForKeys: nil)
            else { exit(1) }
            let busy = files.lazy.compactMap(TransferItem.read).contains {
                $0.active && $0.pid > 0 && kill($0.pid, 0) == 0
            }
            exit(!busy && flock(fd, LOCK_EX | LOCK_NB) == 0 ? 0 : 1)
        }
        if CommandLine.arguments.dropFirst().first == "--finder" {
            let app = NSApplication.shared
            app.setActivationPolicy(.accessory)
            let monitor = TransferPanel()
            monitor.configure()
            monitor.finder = FinderTransferMonitor { [weak monitor] in monitor?.finderRows($0) }
            monitor.finder?.start()
            DistributedNotificationCenter.default().addObserver(monitor, selector: #selector(revealFinder),
                name: FinderTransferService.reveal, object: nil)
            withExtendedLifetime(monitor) { app.run() }
            return
        }
#if !SHARE
        if CommandLine.arguments.dropFirst().first == "--receive" {
            do {try FolderCopy.receiveMac()} catch {fputs(error.localizedDescription+"\n",stderr);exit(1)}
            return
        }
#endif
        if CommandLine.arguments.dropFirst().first == "--copy-complete" {
            // Finder's successful Duplicate operation uses SystemSoundID 1 on macOS 27.
            // Use system sound effects routing and volume, independent of panel visibility.
            AudioServicesPlaySystemSoundWithCompletion(1) { exit(0) }
            RunLoop.main.run(until: Date().addingTimeInterval(3))
            return
        }
        let lock = open(transferRoot.appendingPathComponent("progress.lock").path,O_CREAT|O_RDWR,0o600)
        guard lock >= 0, flock(lock, LOCK_EX | LOCK_NB) == 0 else { return }
        defer { close(lock) }
        let app = NSApplication.shared
        app.setActivationPolicy(.accessory)
        let monitor = TransferPanel()
        if let id = CommandLine.arguments.dropFirst().first { monitor.watched.insert(id) }
        monitor.show()
        app.run()
    }

    private func configure() {
        panel.backgroundColor = .clear
        panel.isOpaque = false
        panel.hasShadow = true
        panel.level = .floating
        panel.hidesOnDeactivate = false
        panel.isMovable = true
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .ignoresCycle]
        let container = NSView(frame: .zero)
        container.addSubview(host)
        container.addSubview(surface)
        panel.contentView = container
        surface.compact = false
        surface.dragged = { [weak self] in self?.moved = true }
        surface.toggle = { [weak self] in
            guard let self else { return }
            self.surface.compact.toggle()
            var view = self.host.rootView
            view.compact = self.surface.compact
            self.render(view)
        }
        surface.hide = { [weak self] in
            guard let self, self.finder != nil else { NSApp.terminate(nil); return }
            self.hidden.formUnion(self.host.rootView.rows.map(\.id))
            self.panel.orderOut(nil)
        }
        panel.title = tr("文件传输","File Transfers")
    }

    private func show() {
        configure()
        refresh()
        let timer = Timer(timeInterval: 0.35, repeats: true) { _ in self.refresh() }
        RunLoop.main.add(timer, forMode: .common)
    }

    private func refresh() {
        let urls = (try? fm.contentsOfDirectory(at: transferRoot, includingPropertiesForKeys: nil)) ?? []
        var rows = urls.compactMap(TransferItem.read)
        rows.removeAll { $0.active && ($0.pid <= 0 || kill($0.pid, 0) != 0) }
        let active = rows.filter(\.active)
        if !active.isEmpty {
            watched = Set(active.map(\.id))
            expiry = nil
        }
        // Keep short-lived siblings visible even if they finished before the first poll.
        let groups = Set(rows.filter { watched.contains($0.id) }.compactMap(\.batch))
        rows.removeAll { !watched.contains($0.id) && !groups.contains($0.batch ?? "") }
        if active.isEmpty {
            if rows.isEmpty || (expiry ?? .distantFuture) <= Date() { NSApp.terminate(nil); return }
            if expiry == nil { expiry = Date().addingTimeInterval(rows.contains { $0.status == "failed" } ? 5 : 1.8) }
        }
        if rows.count > 4 {
            func priority(_ row: TransferItem) -> Int {
                if row.active && row.status != "queued" { return 0 }
                if row.status == "failed" { return 1 }
                return row.status == "queued" ? 2 : 3
            }
            rows.sort { (priority($0), $0.id) < (priority($1), $1.id) }
        } else { rows.sort { $0.id < $1.id } }
        display(rows)
    }

    @objc private func revealFinder() {
        hidden.removeAll()
        moved = false
        surface.compact = false
        panel.orderOut(nil)
    }

    private func finderRows(_ jobs: [TransferItem]) {
        let live = Set(jobs.map(\.id))
        hidden.formIntersection(live)
        estimates.retain(live)
        let rows = jobs.filter { !hidden.contains($0.id) }
        guard !rows.isEmpty else { surface.compact = false; panel.orderOut(nil); return }
        display(rows)
    }

    private func display(_ rows: [TransferItem]) {
        if !rows.contains(where: { $0.status == "queued" }) { queueExpanded = false }
        var remaining = [String: String]()
        for row in rows.lazy.filter({ $0.status != "queued" }).prefix(4) { remaining[row.id] = estimates.remaining(row) }
        render(TransferProgressView(rows: rows, surface: surface, queueExpanded: queueExpanded, toggleQueue: { [weak self] in
            guard let self else { return }
            self.queueExpanded.toggle()
            self.display(self.host.rootView.rows)
        }, remaining: remaining, compact: surface.compact))
    }

    private func render(_ view: TransferProgressView) {
        host.rootView = view
        let size = host.fittingSize
        let restore = !panel.isVisible && !moved
        if restore || panel.frame.size != size {
            let pointerScreen = NSScreen.screens.first { $0.frame.contains(NSEvent.mouseLocation) }
            let screen = restore ? pointerScreen : panel.screen
            guard let frame = (screen ?? NSScreen.main)?.visibleFrame else { return }
            // Keep the controls under the pointer when folding. Clamp expansion
            // at the display edges so the buttons always remain reachable.
            let right = restore ? frame.maxX - 16 : panel.frame.maxX
            let top = restore ? (finder == nil ? frame.maxY - 16 : frame.minY + 16 + size.height) : panel.frame.maxY
            let rect = NSRect(x: max(frame.minX, min(right, frame.maxX) - size.width),
                              y: max(frame.minY, min(top, frame.maxY) - size.height),
                              width: size.width, height: size.height)
            panel.setFrame(rect, display: true)
            host.frame = NSRect(origin: .zero, size: size)
            surface.frame = host.frame
        }
        if !panel.isVisible { panel.orderFrontRegardless() }
    }
}
#else
private final class Transfers:ObservableObject {
    static let shared=Transfers()
    @Published var devices:[DeviceFolder]=[]
    @Published var rows:[TransferItem]=[]
    @Published var issue=""
    private var list:URL {transferRoot.appendingPathComponent("devices.config")}
    private let pool=OperationQueue()
    private var active=Set<String>()
    private var estimates = TransferEstimates()
    private(set) var remaining = [String: String]()
    init(){
        pool.maxConcurrentOperationCount=2
        do {
            try fm.createDirectory(at:transferRoot,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
            if fm.fileExists(atPath:list.path){devices=try JSONDecoder().decode([DeviceFolder].self,from:Data(contentsOf:list))}
        }catch{issue=error.localizedDescription}
        reload()
    }
    func reload(){
        let urls=(try? fm.contentsOfDirectory(at:transferRoot,includingPropertiesForKeys:nil)) ?? []
        var items:[TransferItem]=[]
        for url in urls where url.pathExtension=="json" {
            guard var row = TransferItem.read(url) else {continue}
            if row.active && !active.contains(row.id) && (row.pid<=0 || kill(row.pid,0) != 0 || (row.pid==getpid() && (row.action=="folder" || row.action=="macSend"))) {
                row.status="paused"
            }
            remaining[row.id] = estimates.remaining(row)
            items.append(row)
        }
        rows=items.sorted{a,b in a.terminal == b.terminal ? a.updated>b.updated : !a.terminal}
    }
    private func save(_ list:[DeviceFolder]){
        do {try JSONEncoder().encode(list).write(to:self.list,options:.atomic);devices=list;issue=""}
        catch{issue=error.localizedDescription}
    }
    func remove(_ d:DeviceFolder){save(devices.filter{$0.id != d.id})}
    func open(_ d:DeviceFolder){
        do{NSWorkspace.shared.open(try d.resolve());issue=""}
        catch{issue=tr("请先在访达连接共享目录","Reconnect the shared folder in Finder")}
    }
    func connect(){
        let dialog=NSAlert()
        dialog.messageText=tr("连接共享服务器","Connect to a file server")
        dialog.informativeText=tr("输入另一台 Mac 的共享地址。在访达登录后，选择「添加设备」并选中共享目录。","Sign in via Finder. Then choose Add Device and select the mounted folder.")
        let field=NSTextField(frame:NSRect(x:0,y:0,width:320,height:25))
        field.placeholderString="smb://mac-mini.local"
        dialog.accessoryView=field;dialog.window.initialFirstResponder=field
        dialog.addButton(withTitle:tr("连接","Connect"));dialog.addButton(withTitle:tr("取消","Cancel"))
        guard dialog.runModal() == .alertFirstButtonReturn else{return}
        let text=field.stringValue.trimmingCharacters(in:.whitespacesAndNewlines)
        guard !text.isEmpty,let url=URL(string:text.hasPrefix("smb://") ? text:"smb://"+text),
              url.scheme=="smb",url.host?.isEmpty==false,url.user==nil,url.password==nil,url.query==nil,url.fragment==nil,
              NSWorkspace.shared.open(url) else {issue=tr("请填写有效的 SMB 地址，不要包含密码","Enter a valid SMB address without credentials");return}
    }
    func add(){
        let panel=NSOpenPanel()
        panel.canChooseDirectories=true;panel.canChooseFiles=false;panel.canCreateDirectories=true
        panel.message=tr("选择对方 Mac 的共享目录或双方的同步文件夹","Select a mounted share or a synced folder")
        guard panel.runModal() == .OK,let url=panel.url else{return}
        if devices.contains(where:{$0.path==url.resolvingSymlinksInPath().standardizedFileURL.path}){
            issue=tr("此目录已添加","This folder was already added");return
        }
        do {
            let device=try DeviceFolder(name:url.lastPathComponent,url:url)
            rename(device)
        }catch{issue=error.localizedDescription}
    }
    func rename(_ device:DeviceFolder){
        var d=device
        let dialog=NSAlert();dialog.messageText=tr("设备名称","Device name")
        dialog.informativeText=d.path
        let field=NSTextField(frame:NSRect(x:0,y:0,width:300,height:25))
        field.stringValue=d.name;dialog.accessoryView=field;dialog.window.initialFirstResponder=field
        dialog.addButton(withTitle:tr("保存","Save"));dialog.addButton(withTitle:tr("取消","Cancel"))
        guard dialog.runModal() == .alertFirstButtonReturn else{return}
        d.name=String(field.stringValue.trimmingCharacters(in:.whitespacesAndNewlines).prefix(64))
        if !d.name.isEmpty {save(devices.filter{$0.id != d.id}+[d])}
    }
    func pick(_ d:DeviceFolder){
        let panel=NSOpenPanel();panel.allowsMultipleSelection=true;panel.canChooseDirectories=true;panel.canChooseFiles=true
        panel.prompt=tr("发送","Send");panel.message=tr("复制到 ","Copy to ")+d.name
        if panel.runModal() == .OK { for url in panel.urls{enqueue(url,d)} }
    }
    func enqueue(_ url:URL,_ d:DeviceFolder){
        guard url.isFileURL else{return}
        var row=TransferItem(id:UUID().uuidString.replacingOccurrences(of:"-",with:"").lowercased(),action:d.id=="macSend" ? "macSend":"folder",name:url.lastPathComponent,path:url.path,peer:d.name,device:d)
        do{try row.save("queued");run(row,"resume")}catch{issue=error.localizedDescription}
    }
    func run(_ row:TransferItem,_ command:String){
        guard !active.contains(row.id) else{return}
        active.insert(row.id)
        if command=="resume"{try? fm.removeItem(at:row.control)}
        let op=BlockOperation{
            if row.action=="folder" || row.action=="macSend" {
                showProgress(row.id)
                FolderCopy(row).run()
            }
            else {
#if !SHARE
                let task=Process()
                task.executableURL=URL(fileURLWithPath:"/usr/bin/python3")
                task.arguments=[transferRoot.deletingLastPathComponent().appendingPathComponent("transfer.py").path,command,row.id]
                do{try task.run();task.waitUntilExit()}catch{
                    DispatchQueue.main.async{self.issue=error.localizedDescription}
                }
#endif
            }
            DispatchQueue.main.async{self.active.remove(row.id);self.reload()}
        }
        pool.addOperation(op);reload()
    }
    func control(_ row:TransferItem,_ command:String){
        if command=="resume"{run(row,command);return}
        do{
            try command.write(to:row.control,atomically:true,encoding:.utf8)
            if !row.active && command=="cancel"{run(row,command)}
        }catch{issue=error.localizedDescription}
    }
    func clear(){
        for item in rows where item.terminal && !active.contains(item.id) {
            for path in [item.meta,item.control,item.root.appendingPathExtension("lock")] {try? fm.removeItem(at:path)}
        }
        reload()
    }
}

private struct DestinationRow:View {
    let device:DeviceFolder
    let model:Transfers
    @State private var highlighted=false
    @ViewBuilder private var thumbnail: some View {
#if SHARE
        Image(systemName:"desktopcomputer").font(.title2).foregroundStyle(Color.accentColor)
#else
        if let item = DesktopComputer.allCases.first(where: { device.name.localizedCaseInsensitiveContains($0.name) }) {
            ComputerPhoto(computer:item).frame(width:66, height:46)
        } else {
            Image(systemName:"folder").font(.title2).foregroundStyle(Color.accentColor)
        }
#endif
    }
    var body:some View {
        HStack(spacing:12){
            thumbnail
            VStack(alignment:.leading,spacing:3){
                Text(device.name).fontWeight(.medium)
                Text(device.path).font(.caption).foregroundStyle(.secondary).lineLimit(1).truncationMode(.middle)
            }
            Spacer()
            Button(device.id=="macSend" ? tr("发送文件…","Send Files…") : tr("选择文件…","Choose…")){model.pick(device)}
            if device.id != "macSend" {
                Menu{
                Button(tr("在访达中打开","Open in Finder")){model.open(device)}
                Button(tr("重命名","Rename")){model.rename(device)}
                Button(tr("移除设备","Remove Device")){model.remove(device)}
            }label:{Image(systemName:"ellipsis.circle")}.menuStyle(.borderlessButton).fixedSize()
            }
        }.padding(12)
        .background(RoundedRectangle(cornerRadius:10).fill(highlighted ? Color.accentColor.opacity(0.14):Color.secondary.opacity(0.075)))
        .overlay(RoundedRectangle(cornerRadius:10).stroke(highlighted ? Color.accentColor : Color.clear))
        .onDrop(of:[UTType.fileURL],isTargeted:$highlighted){ providers in
            for provider in providers {
                provider.loadDataRepresentation(forTypeIdentifier:UTType.fileURL.identifier){data,_ in
                    guard let data,let url=URL(dataRepresentation:data,relativeTo:nil),url.isFileURL else{return}
                    DispatchQueue.main.async{model.enqueue(url,device)}
                }
            }
            return !providers.isEmpty
        }
    }
}

private struct TransferLine:View {
    let row:TransferItem
    let model:Transfers
    private var state:String {
        guard row.status == "running" else { return row.transferLabel }
        return [row.percentage, row.transferLabel, row.rateLabel, model.remaining[row.id] ?? tr("正在估算剩余时间","Estimating time left")].joined(separator: "    ")
    }
    private var name:some View {
        HStack(spacing:6){
            Image(systemName:row.incoming ? "arrow.down.left":"arrow.up.right").foregroundStyle(.secondary)
            Text(row.name).lineLimit(1).truncationMode(.middle)
        }
    }
    var body:some View {
        HStack(spacing:12){
            VStack(alignment:.leading,spacing:5){
                if let url=row.localURL {
                    name.onDrag{NSItemProvider(object:url as NSURL)}.help(tr("拖到微信、Chrome 或 Safari","Drag into WeChat, Chrome or Safari"))
                }else{name}
                Text(row.peer+"    "+state).font(.caption).monospacedDigit().foregroundStyle(row.status=="failed" ? Color.orange:Color.secondary)
                if row.total>0 && !row.terminal {
                    ProgressView(value:row.fraction).controlSize(.small)
                } else if row.active {
                    ProgressView().progressViewStyle(.linear).controlSize(.small)
                }
            }.frame(maxWidth:.infinity,alignment:.leading)
            if let url=row.localURL {
                Button{NSWorkspace.shared.activateFileViewerSelecting([url])}label:{Image(systemName:"magnifyingglass")}.help(tr("在访达显示","Show in Finder"))
            }else if row.action != "macReceive" && !row.terminal && row.status != "saving" {
                if row.active {Button(tr("暂停","Pause")){model.control(row,"pause")}}
                else {Button(tr("继续","Resume")){model.control(row,"resume")}}
                Button(tr("取消","Cancel")){model.control(row,"cancel")}
            }
        }.controlSize(.small)
    }
}
struct FileTransfersView:View {
    @ObservedObject private var model=Transfers.shared
    private let tick=Timer.publish(every:0.55,on:.main,in:.common).autoconnect()
    @State private var more=false
    var body:some View {
        VStack(alignment:.leading,spacing:12){
            HStack {
                Label(tr("文件传输","File Transfers"),systemImage:"arrow.left.arrow.right").font(.title3.bold())
                Spacer()
                Button(tr("连接服务器…","Connect…")){model.connect()}
                Button{model.add()}label:{Label(tr("添加设备","Add Device"),systemImage:"plus")}
            }
            FinderTransferToggle()
#if !SHARE
            if DesktopDevices.hasDisplay || MiniStudioPanel.installed {
                DestinationRow(device:DeviceFolder(peer:DesktopDevices.hasDisplay ? "Mac mini":"MacBook Pro"),model:model)
            }
#endif
            Text(tr("将文件或文件夹拖到设备上，原件保留。","Drop files and folders onto a device to copy them."))
                .font(.callout).foregroundStyle(.secondary)
            ForEach(model.devices){device in DestinationRow(device:device,model:model)}
            if !model.issue.isEmpty{Text(model.issue).foregroundStyle(.orange).font(.callout)}
            if !model.rows.isEmpty {
                let visible=more ? model.rows : Array(model.rows.prefix(max(4,model.rows.filter{!$0.terminal}.count)))
                ForEach(visible){row in TransferLine(row:row,model:model)}
                HStack{
                    if model.rows.count>4{Button(more ? tr("收起","Less"):tr("显示全部","Show all")){more.toggle()}}
                    Spacer()
                    if model.rows.contains(where:{$0.terminal}){
                        Button(tr("清除已结束记录","Clear finished")){model.clear()}
                    }
                }.buttonStyle(.link).font(.callout)
            }
        }.onAppear{model.reload()}.onReceive(tick){_ in model.reload()}
    }
}
#endif
