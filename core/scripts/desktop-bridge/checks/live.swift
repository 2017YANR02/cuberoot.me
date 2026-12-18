import Cocoa
import IOKit.hidsystem
import ScreenCaptureKit

struct Failure: Error, CustomStringConvertible {
    let description: String
    init(_ message: String) { description = message }
}

let dir = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/CubeRoot Devices")
let sharing = dir.appendingPathComponent("share-pointer")
let mode = dir.appendingPathComponent("mode")
let interrupt = DispatchSource.makeSignalSource(signal:SIGINT, queue:.global())
let cancelled = DispatchSemaphore(value:0)
func checkCancellation() throws {
    if cancelled.wait(timeout:.now()) == .success {throw Failure("Interrupted")}
}
func read(_ file: URL) -> String? { try? String(contentsOf: file, encoding: .utf8) }
func point() -> CGPoint { CGEvent(source: nil)!.location }
func state() -> String {
    guard let data = try? Data(contentsOf: dir.appendingPathComponent("status.json")),
          let record = try? JSONSerialization.jsonObject(with: data) as? [String:Any],
          let time = record["time"] as? Double, abs(time-Date().timeIntervalSince1970)<3 else { return "stale" }
    if let side=record["pointer"] as? String, !side.isEmpty {return side}
    return record["phase"] as? String ?? "?"
}
func waitFor(_ expected: String, seconds: Int = 4) throws {
    for _ in 0..<(seconds*40) {
        try checkCancellation()
        if state()==expected { return }
        usleep(25000)
    }
    throw Failure("Expected \(expected), got \(state())")
}
func idle() throws {
    try checkCancellation()
    let transfers=dir.appendingPathComponent("Transfers")
    if FileManager.default.fileExists(atPath:transfers.path) {
        for file in try FileManager.default.contentsOfDirectory(at:transfers,includingPropertiesForKeys:nil)
            where file.pathExtension=="json" {
            let item=try JSONSerialization.jsonObject(with:Data(contentsOf:file)) as? [String:Any]
            guard let status=item?["status"] as? String, ["complete","cancelled","failed","paused"].contains(status)
                else {throw Failure("Transfer in progress")}
        }
    }
    guard NSEvent.pressedMouseButtons == 0,
          CGEventSource.secondsSinceLastEventType(.hidSystemState, eventType: .leftMouseDragged)>1,
          !FileManager.default.fileExists(atPath: dir.appendingPathComponent("hold").path)
    else { throw Failure("Input or another operation is active") }
}
func move(_ p: CGPoint, _ dx: Int64, _ dy: Int64, scope: Int64? = nil) {
    let e = CGEvent(mouseEventSource: nil, mouseType: .mouseMoved, mouseCursorPosition: p, mouseButton: .left)!
    e.setIntegerValueField(.mouseEventDeltaX, value: dx)
    e.setIntegerValueField(.mouseEventDeltaY, value: dy)
    if let scope {e.setIntegerValueField(.eventSourceUserData,value:0x4352505400 | scope)}
    e.post(tap: .cghidEventTap)
}

// Capture just a small patch, without / with / without the system cursor.
// Count only changed bytes whose background is stable. Never save the image.
func macCursor() async throws -> Bool {
    let screens = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: true).displays
    let p = point()
    guard let screen = screens.first(where: { CGDisplayBounds($0.displayID).contains(p) }) else { throw Failure("No display") }
    let r = CGDisplayBounds(screen.displayID)
    let filter = SCContentFilter(display: screen, excludingWindows: [])
    let cfg = SCStreamConfiguration()
    cfg.sourceRect = CGRect(x:min(max(p.x-r.minX-28,0),r.width-68), y:min(max(p.y-r.minY-28,0),r.height-68), width:68,height:68)
    cfg.width=136; cfg.height=136; cfg.pixelFormat=kCVPixelFormatType_32BGRA
    var frames = [[UInt8]]()
    for cursor in [false,true,false] {
        cfg.showsCursor=cursor
        let image = try await SCScreenshotManager.captureImage(contentFilter:filter,configuration:cfg)
        guard let data=image.dataProvider?.data, point()==p else { throw Failure("Cursor moved during sample") }
        frames.append(Array(data as Data))
    }
    guard frames.allSatisfy({ $0.count==frames[0].count && !$0.isEmpty }) else { throw Failure("Invalid sample") }
    var changed=0, noise=0
    for i in frames[0].indices {
        if frames[0][i] != frames[2][i] { noise+=1 }
        else if abs(Int(frames[0][i])-Int(frames[1][i]))>20 { changed+=1 }
    }
    guard noise < frames[0].count/10, changed<20 || changed>80 else { throw Failure("Unstable sample") }
    return changed>80
}

@MainActor
struct Check {
    let probe: String
    var lastTick = -1
    mutating func wakeWindows() async throws {
        try idle()
        let before=try windowsCursor()
        let cmd=Process()
        cmd.executableURL=URL(fileURLWithPath:"/usr/bin/ssh")
        cmd.arguments=["-oBatchMode=yes","-oConnectTimeout=4","win",
                       "type nul > %LOCALAPPDATA%\\CubeRootCross\\\(probe)\\wake.test"]
        try cmd.run()
        cmd.waitUntilExit()
        guard cmd.terminationStatus==0 else {throw Failure("Windows probe failed")}
        usleep(250000)
        let after=try windowsCursor()
        guard after[1]==1,abs(after[2]-before[2])==6 else {throw Failure("Windows input did not wake")}
        print("PASS Windows local motion restores cursor")
        let p=point()
        move(p,1,0,scope:2)
        try await verify("Mac-only pointer resumes after Windows input","left",mac:true,win:false)
    }
    mutating func windowsCursor() throws -> [Int] {
        for _ in 0..<4 {
            let proc=Process(), output=Pipe()
            proc.executableURL=URL(fileURLWithPath:"/usr/bin/ssh")
            proc.arguments=["-oBatchMode=yes","-oConnectTimeout=4","-oServerAliveInterval=3","-oServerAliveCountMax=2",
                            "win","type %LOCALAPPDATA%\\CubeRootCross\\\(probe)\\sample.txt"]
            proc.standardOutput=output
            try proc.run()
            let data=output.fileHandleForReading.readDataToEndOfFile()
            proc.waitUntilExit()
            let values=String(decoding:data,as:UTF8.self).split(whereSeparator: { $0.isWhitespace }).compactMap { Int($0) }
            if proc.terminationStatus==0, values.count==4, values[0]>lastTick {
                lastTick=values[0]
                return values
            }
            usleep(100000)
        }
        throw Failure("No fresh sample from the Windows console")
    }
    mutating func verify(_ label:String, _ expected:String, mac:Bool, win:Bool, target:CGPoint?=nil) async throws {
        try waitFor(expected)
        usleep(220000)
        let visible = try await macCursor()
        let sample = try windowsCursor()
        let windows = sample[1]&1 != 0
        guard visible==mac, windows==win, state()==expected else {
            throw Failure("\(label) Mac=\(visible) Windows=\(windows) state=\(state())")
        }
        if let target, abs(CGFloat(sample[2])-target.x)>2 || abs(CGFloat(sample[3])-target.y)>2 {
            throw Failure("\(label) Windows position mismatch")
        }
        print("PASS \(label) Mac=\(visible) Windows=\(windows)")
    }
    mutating func reconnect() async throws {
        try idle()
        let original=read(sharing)
        guard original == nil || original == "1" else {throw Failure("Sharing changed")}
        func restore() throws {
            guard read(sharing)=="0" else {throw Failure("Sharing changed")}
            if let original {try Data(original.utf8).write(to:sharing,options:.atomic)}
            else {try FileManager.default.removeItem(at:sharing)}
        }
        try Data("0".utf8).write(to:sharing,options:original == nil ? .withoutOverwriting : .atomic)
        var restored=false
        defer {if !restored {try? restore()}}
        try await verify("independent desktops", "unavailable", mac:true, win:true)
        try restore()
        restored=true
        try await verify("reconnect", "left", mac:true, win:false)
    }
    mutating func changeDisplay() async throws {
        try idle()
        guard read(mode)=="off",state()=="left" else {throw Failure("Display is busy")}
        try Data("on".utf8).write(to:mode,options:.atomic)
        defer { if read(mode)=="on" {try? Data("off".utf8).write(to:mode,options:.atomic)} }
        try waitFor("live", seconds:15)
        usleep(2300000)
        try await verify("third display", "live",mac:true,win:false)
        guard read(mode)=="on" else {throw Failure("Display mode changed")}
        try Data("off".utf8).write(to:mode,options:.atomic)
        try waitFor("left",seconds:12)
        try await verify("third display to independent", "left",mac:true,win:false)
    }
    // Absolute Quartz moves can overwrite a stuck cursor. Feed relative motion
    // through the same system path for the crossing and the samples after it.
    func returnFromSplitEdge(_ row: Int, step: (Int32) throws -> Void) throws -> CGPoint {
        let edge:CGFloat=row<650 ? 0 : 373
        let start=ProcessInfo.processInfo.systemUptime
        var landed:TimeInterval?
        for _ in 0..<18 {
            try checkCancellation()
            guard NSEvent.pressedMouseButtons==0 else {throw Failure("Mouse button down")}
            try step(4)
            usleep(8000)
            let p=point(), now=ProcessInfo.processInfo.systemUptime
            guard abs(p.y-CGFloat(790+row))<2, p.x>=edge+17 else {continue}
            if landed==nil {landed=now}
            if let landed, p.x>=edge+26, now-landed<0.08, now-start<0.2 {
                usleep(50000)
                let end=point()
                guard abs(end.y-p.y)<2, end.x>=p.x, end.x<edge+110 else {throw Failure("Unexpected landing")}
                print("PASS continuous return at row \(row), moved 8 more points within \(Int((now-landed)*1000)) ms")
                return end
            }
        }
        throw Failure("Return stalled or wrong landing at row \(row): \(point())")
    }
    mutating func checkSplitEdge() async throws {
        let service=IOServiceGetMatchingService(kIOMainPortDefault, IOServiceMatching(kIOHIDSystemClass))
        guard service != 0 else {throw Failure("No HID service")}
        defer {IOObjectRelease(service)}
        var connection: io_connect_t=0
        guard IOServiceOpen(service,mach_task_self_,UInt32(kIOHIDParamConnectType),&connection)==KERN_SUCCESS
            else {throw Failure("Cannot test relative motion")}
        defer {IOServiceClose(connection)}
        func step(_ dx:Int32) throws {
            var data=NXEventData()
            data.mouseMove.dx=dx
            guard IOHIDPostEvent(connection,UInt32(NX_MOUSEMOVED),IOGPoint(x:Int16(dx),y:0),&data,
                UInt32(kNXEventDataVersion),0,UInt32(kIOHIDSetRelativeCursorPosition))==KERN_SUCCESS
                else {throw Failure("Relative motion failed")}
        }
        for (book,row) in [(true,1060),(false,20),(true,649),(false,650),
                           (true,110),(false,850),(true,850),(false,110)] {
            try idle()
            guard state()=="left" else {throw Failure("Another pointer is active")}
            let entry=book ? CGPoint(x:373,y:1640) : CGPoint(x:0,y:900)
            // Seed relative input inside the display. Otherwise the first HID
            // delta on return can include the entire warp from the last test.
            CGWarpMouseCursorPosition(CGPoint(x:entry.x+12,y:entry.y))
            usleep(300000)
            try step(-4)
            usleep(50000)
            guard point()==CGPoint(x:entry.x+8,y:entry.y),state()=="left"
                else {throw Failure("Could not establish relative input at the edge")}
            let offset=row-(book ? 850 : 110)
            let scope:Int64?=offset==0 ? 3 : nil
            move(entry,-5,0,scope:scope)
            try waitFor("remote")
            if offset != 0 {move(entry,0,Int64(offset))}
            try await verify(book ? "Pro to Windows" : "Studio to Windows","remote",mac:false,win:true,
                             target:CGPoint(x:1908,y:row))
            try idle()
            let p=try returnFromSplitEdge(row,step:step)
            try await verify(row<650 ? "Windows to Studio" : "Windows to Pro","left",mac:true,win:false)
            guard point()==p else {throw Failure("Pointer moved after landing at \(p)")}
        }
    }
    mutating func run() async throws {
        try idle()
        guard read(mode)=="off", state()=="left", (read(sharing) ?? "1")=="1", CGPreflightScreenCaptureAccess(), AXIsProcessTrusted(),
              NSScreen.screens.count==2, CGDisplayBounds(CGMainDisplayID())==CGRect(x:0,y:0,width:2560,height:1440),
              NSScreen.screens.contains(where:{ screen in
                  guard let id=screen.deviceDescription[.init("NSScreenNumber")] as? UInt32 else {return false}
                  return CGDisplayIsBuiltin(id) != 0 && CGDisplayBounds(id)==CGRect(x:373,y:1440,width:1736,height:1133)
              }) else {throw Failure("Requires independent Windows, enabled sharing, Studio above Pro and capture/input permissions")}
        let saved=point()
        defer {
            if state()=="remote" { move(point(),2100,0); usleep(120000) }
            if NSEvent.pressedMouseButtons==0 {CGWarpMouseCursorPosition(saved)}
        }
        // Wake a cursor hidden by typing and sample away from the Mini video.
        let start=CGPoint(x:420,y:1980)
        CGWarpMouseCursorPosition(start)
        move(start,1,0)
        try await verify("initial", "left", mac:true, win:false)
        for _ in 0..<2 {try await reconnect()}
        try await wakeWindows()
        if CommandLine.arguments.contains("--display") {for _ in 0..<2 {try await changeDisplay()}}
        try idle()
        let key="CROSS-1920x1080"
        let screens=NSScreen.screens.compactMap { screen -> String? in
            guard let id=screen.deviceDescription[.init("NSScreenNumber")] as? UInt32 else {return nil}
            let size=CGDisplayBounds(id).size
            return "\(CGDisplayVendorNumber(id))-\(CGDisplayModelNumber(id))-\(CGDisplaySerialNumber(id))-\(Int(size.width))x\(Int(size.height))"
        }
        let profiles=try JSONDecoder().decode([String:[String:[Int]]].self,from:Data(contentsOf:dir.appendingPathComponent("arrangements.json")))
        let windows=profiles[(screens+[key]).sorted().joined(separator:"|")]?[key]
        let split=windows==[-1920,790]
        guard split || windows==[-1547,1440] else {throw Failure("Unsupported Windows arrangement")}
        let edge=CGPoint(x:373,y:split ? 1640 : 1980)
        CGWarpMouseCursorPosition(edge)
        usleep(50000)
        move(edge,-5,0,scope:2)
        try await verify("Mac-only pointer stays on Pro","left",mac:true,win:false)
        if split {try await checkSplitEdge();return}
        // Relative deltas only. No clicks, selections, keyboard input or drops.
        for (book,right,offset) in [(true,true,-540),(true,true,539),(false,false,-959),(false,false,959),
                                    (true,false,0),(false,true,0),(true,true,0),(false,false,0)] {
            try idle()
            guard state()=="left" else {throw Failure("Another pointer is active")}
            let entry=book ? CGPoint(x:373,y:1980) : CGPoint(x:186,y:1439)
            CGWarpMouseCursorPosition(entry)
            usleep(50000)
            let scope:Int64? = offset == 0 ? 3 : nil
            move(entry,book ? -5 : 0,book ? 0 : 5,scope:scope)
            try waitFor("remote")
            if offset != 0 { move(entry,book ? 0 : Int64(offset),book ? Int64(offset) : 0) }
            let target=book ? CGPoint(x:1908,y:540+offset) : CGPoint(x:959+offset,y:11)
            try await verify(book ? "Pro to Windows" : "Studio to Windows","remote",mac:false,win:true,target:target)
            try idle()
            move(entry,right ? 1100 : 0,right ? 0 : -650,scope:scope)
            try waitFor("left")
            let p=point()
            guard right ? abs(p.x-391)<2 && p.y>=1440 : abs(p.y-1421)<2 && p.x<373 else {
                throw Failure("Wrong return edge for \(right ? "Pro" : "Studio") at \(p)")
            }
            try await verify(right ? "Windows to Pro" : "Windows to Studio","left",mac:true,win:false)
            guard point()==p else {throw Failure("Pointer moved after landing at \(p)")}
        }
    }
}
// Query coordinates only. The viewer must already be visible and controllable.
@MainActor func checkMini() throws {
    _ = NSApplication.shared
    try idle()
    guard state()=="left", AXIsProcessTrusted(), CGPreflightScreenCaptureAccess(),
          let windows=CGWindowListCopyWindowInfo([.optionOnScreenOnly,.excludeDesktopElements],0) as? [[String:Any]],
          let viewer=windows.first(where:{
              ($0[kCGWindowOwnerName as String] as? String) == "CubeRoot Dev" &&
              ($0[kCGWindowName as String] as? String)?.hasPrefix("Mac mini") == true
          }), let id=viewer[kCGWindowNumber as String] as? Int,
          let bounds=viewer[kCGWindowBounds as String] as? NSDictionary,
          let rect=CGRect(dictionaryRepresentation:bounds),rect.width>480,rect.height>270
    else {throw Failure("Show the Mini desktop on Studio and enable mouse sharing")}
    let studio=CGDisplayBounds(CGMainDisplayID())
    func sample() throws -> CGPoint {
        let proc=Process(),pipe=Pipe()
        proc.executableURL=URL(fileURLWithPath:"/usr/bin/ssh")
        proc.arguments=["-oBatchMode=yes","-oConnectTimeout=4","-oServerAliveInterval=3","-oServerAliveCountMax=2",
                        "mini","swift -e 'import CoreGraphics; let p=CGEvent(source:nil)!.location; print(p.x,p.y)'"]
        proc.standardOutput=pipe
        try proc.run()
        let data=pipe.fileHandleForReading.readDataToEndOfFile()
        proc.waitUntilExit()
        let xy=String(decoding:data,as:UTF8.self).split(whereSeparator:{$0.isWhitespace}).compactMap{Double($0)}
        guard proc.terminationStatus==0,xy.count==2 else {throw Failure("Cannot read Mini cursor")}
        return CGPoint(x:xy[0],y:xy[1])
    }
    let saved=point()
    var last=saved
    defer {if point()==last && NSEvent.pressedMouseButtons==0 {CGWarpMouseCursorPosition(saved)}}
    func probe(_ x:CGFloat, _ scope:Int64) throws -> CGPoint {
        let target=CGPoint(x:round(rect.midX+x),y:round(rect.midY))
        for offset in [-2,0] {
            try idle()
            let p=CGPoint(x:target.x+CGFloat(offset),y:target.y)
            guard point()==last, state()=="left", studio.contains(p),
                  NSWindow.windowNumber(at:CGPoint(x:p.x,y:studio.height-p.y),belowWindowWithWindowNumber:0)==id
            else {throw Failure("Mini picture covered or input in use")}
            move(p,2,0,scope:scope)
            last=p
            usleep(160000)
        }
        let result=try sample()
        guard point()==last else {throw Failure("Other pointer motion during Mini test")}
        return result
    }
    let a=try probe(-80,3)
    let b=try probe(80,3)
    guard b.x>a.x+30,abs(b.y-a.y)<3 else {throw Failure("Mini did not follow the shared pointer")}
    guard try probe(-80,1)==b else {throw Failure("Excluded input moved Mini")}
    try idle()
    let outside=CGPoint(x:round(rect.midX),y:round(rect.maxY+12))
    guard studio.contains(outside),point()==last else {throw Failure("Leave space below the Mini window")}
    move(outside,0,1,scope:3)
    last=outside
    usleep(180000)
    guard try sample()==b,point()==outside,state()=="left" else {throw Failure("Mini followed outside its picture")}
    print("PASS Mini follows shared motion only inside the picture and ignores excluded input")
}
@main struct Test {
    @MainActor static func main() async {
        signal(SIGINT,SIG_IGN)
        interrupt.setEventHandler { cancelled.signal() }
        interrupt.resume()
        setbuf(stdout,nil)
        if CommandLine.arguments.dropFirst()==["--mini"] {
            do {try checkMini();return} catch {print("FAIL",error);exit(1)}
        }
        guard CommandLine.arguments.count>=2,CommandLine.arguments[1].range(of:"^CubeRootProbe[a-f0-9]{32}$",options:.regularExpression) != nil else {exit(2)}
        do {
            var check=Check(probe:CommandLine.arguments[1])
            try await check.run()
        } catch {print("FAIL",error);exit(1)}
    }
}
