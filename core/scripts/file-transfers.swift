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
private func tr(_ cn:String,_ en:String) -> String { Locale.preferredLanguages.first?.hasPrefix("zh") == true ? cn : en }
private func transferError(_ text:String)->NSError { NSError(domain:"CubeRoot.Transfer",code:1,userInfo:[NSLocalizedDescriptionKey:text]) }
struct DeviceFolder: Codable, Identifiable {
    let id:String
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
    var device:DeviceFolder?
    var fingerprint:String?
    var root:URL {transferRoot.appendingPathComponent(id)}
    var meta:URL {root.appendingPathExtension("json")}
    var control:URL {root.appendingPathExtension("control")}
    var terminal:Bool {status=="complete" || status=="cancelled"}
    var active:Bool {["queued","preparing","running","saving"].contains(status)}
    var localURL:URL? {
        guard status=="complete" else{return nil}
        return URL(fileURLWithPath:action=="push" ? path : result)
    }
    mutating func save(_ state:String) throws {
        status=state;updated=Date().timeIntervalSince1970;pid=getpid()
        try JSONEncoder().encode(self).write(to:meta,options:.atomic)
    }
}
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
        guard let device=item.device else {throw transferError("Missing destination")}
        let folder=try device.resolve()
        let src=URL(fileURLWithPath:item.path).standardizedFileURL
        let real=src.resolvingSymlinksInPath()
        guard folder.path != real.path,!folder.path.hasPrefix(real.path+"/") else {
            throw transferError(tr("不能复制到自身或子目录","Destination is inside source"))
        }
        let tmp=folder.appendingPathComponent(".cuberoot-"+item.id+".part")
        staging=tmp
        try check()
        let keys:Set<URLResourceKey>=[.isDirectoryKey,.isRegularFileKey,.isSymbolicLinkKey,.fileSizeKey,.contentModificationDateKey]
        var entries:[(URL,String,Int64,Date?)]=[]
        var hash=SHA256()
        item.total=0;item.done=0;item.speed=0
        func visit(_ url:URL,_ relative:String) throws {
            try check()
            let attr=try url.resourceValues(forKeys:keys)
            guard attr.isSymbolicLink != true,(attr.isRegularFile==true || attr.isDirectory==true) else {
                throw transferError(tr("不支持链接或特殊文件","Links and special files are unsupported")+" · "+url.lastPathComponent)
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
        let tree=entries[0].2<0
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
        }catch let signal as TransferStop{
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

private final class Transfers:ObservableObject {
    static let shared=Transfers()
    @Published var devices:[DeviceFolder]=[]
    @Published var rows:[TransferItem]=[]
    @Published var issue=""
    private var list:URL {transferRoot.appendingPathComponent("devices.config")}
    private let pool=OperationQueue()
    private var active=Set<String>()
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
            guard let data=try? Data(contentsOf:url),var row=try? JSONDecoder().decode(TransferItem.self,from:data),
                  row.id.count==32,row.id.allSatisfy({$0.isHexDigit}),row.meta.lastPathComponent==url.lastPathComponent else {continue}
            if row.active && !active.contains(row.id) && (row.pid<=0 || kill(row.pid,0) != 0 || (row.pid==getpid() && row.action=="folder")) {
                row.status="paused"
            }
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
        var row=TransferItem(id:UUID().uuidString.replacingOccurrences(of:"-",with:"").lowercased(),action:"folder",name:url.lastPathComponent,path:url.path,peer:d.name,device:d)
        do{try row.save("queued");run(row,"resume")}catch{issue=error.localizedDescription}
    }
    func run(_ row:TransferItem,_ command:String){
        guard !active.contains(row.id) else{return}
        active.insert(row.id)
        if command=="resume"{try? fm.removeItem(at:row.control)}
        let op=BlockOperation{
            if row.action=="folder" {FolderCopy(row).run()}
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
            Button(tr("选择文件…","Choose…")){model.pick(device)}
            Menu{
                Button(tr("在访达中打开","Open in Finder")){model.open(device)}
                Button(tr("重命名","Rename")){model.rename(device)}
                Button(tr("移除设备","Remove Device")){model.remove(device)}
            }label:{Image(systemName:"ellipsis.circle")}.menuStyle(.borderlessButton).fixedSize()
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
    private func bytes(_ b:Int64)->String {ByteCountFormatter.string(fromByteCount:b,countStyle:.file)}
    private var state:String {
        switch row.status {
        case "running": return "\(bytes(row.done)) / \(bytes(row.total))   ·   \(bytes(row.speed))/s"
        case "paused":return tr("已暂停","Paused")+" · "+bytes(row.done)
        case "preparing":return tr("正在准备或校验文件","Preparing or checking files")
        case "saving":return tr("正在保存","Saving")
        case "cancelled":return tr("已取消","Cancelled")
        case "complete":return tr("已复制","Copied")+" · "+bytes(row.total)
        case "failed":return row.error
        default:return tr("等待传输","Queued")
        }
    }
    private var name:some View {
        HStack(spacing:6){
            Image(systemName:row.action=="pull" ? "arrow.down.left":"arrow.up.right").foregroundStyle(.secondary)
            Text(row.name).lineLimit(1).truncationMode(.middle)
        }
    }
    var body:some View {
        HStack(spacing:12){
            VStack(alignment:.leading,spacing:5){
                if let url=row.localURL {
                    name.onDrag{NSItemProvider(object:url as NSURL)}.help(tr("拖到微信、Chrome 或 Safari","Drag into WeChat, Chrome or Safari"))
                }else{name}
                Text(row.peer+"   ·   "+state).font(.caption).monospacedDigit().foregroundStyle(row.status=="failed" ? Color.orange:Color.secondary)
                if row.total>0 && !row.terminal {
                    ProgressView(value:min(1,Double(row.done)/Double(row.total))).controlSize(.small)
                }
            }.frame(maxWidth:.infinity,alignment:.leading)
            if let url=row.localURL {
                Button{NSWorkspace.shared.activateFileViewerSelecting([url])}label:{Image(systemName:"magnifyingglass")}.help(tr("在访达显示","Show in Finder"))
            }else if !row.terminal && row.status != "saving" {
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
            Text(model.devices.isEmpty ?
                 tr("选择另一台 Mac 的共享或同步文件夹，添加后即可将文件拖到设备上。","Choose a mounted share or synced folder, then drag files onto the device.") :
                 tr("将文件或文件夹拖到设备上，原件保留。","Drop files and folders onto a device to copy them."))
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
