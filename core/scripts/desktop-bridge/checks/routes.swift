import AppKit
import IOKit

// Stand-ins for the workbench UI. Compile with the production RouteModel.
enum DesktopComputer: String, CaseIterable, Codable {
    case book, mini, windows
    var routeName: String { rawValue }
}
func localized(_ zh:String, _ en:String) -> String { en }

@main struct Routes {
    // Check the live child registry IDs with in-memory events. Never post
    // a click, move the pointer, or depend on remembered IDs after sleep.
    static func checkTouchSenders() {
        let hardware=RouteHardware()
        var iterator:io_iterator_t=0
        precondition(IOServiceGetMatchingServices(kIOMainPortDefault,IOServiceMatching("AppleMultitouchDevice"),&iterator)==KERN_SUCCESS)
        defer {IOObjectRelease(iterator)}
        var checked=[String]()
        while true {
            let entry=IOIteratorNext(iterator)
            if entry==0 {break}
            defer {IOObjectRelease(entry)}
            guard let name=IORegistryEntryCreateCFProperty(entry,"Product" as CFString,kCFAllocatorDefault,0)?.takeRetainedValue() as? String else {continue}
            let expected:RoutingSlot
            switch name {
            case "Apple Internal Keyboard / Trackpad": expected = .bookPad
            case "Magic Trackpad": expected = .magicPad
            case "Magic Mouse": expected = .magicMouse
            default: continue
            }
            var id:UInt64=0
            precondition(IORegistryEntryGetRegistryEntryID(entry,&id)==KERN_SUCCESS)
            let event=CGEvent(mouseEventSource:nil,mouseType:.mouseMoved,mouseCursorPosition:.zero,mouseButton:.left)!
            event.setIntegerValueField(CGEventField(rawValue:87)!,value:Int64(bitPattern:id))
            precondition(hardware.slot(event,keyboard:false)==expected,"Unrecognized multitouch sender: " + name)
            precondition(hardware.slot(event,keyboard:true)==nil)
            checked.append(expected.rawValue)
        }
        print(checked.isEmpty ? "SKIP no supported multitouch devices attached" : "PASS multitouch sender IDs " + checked.joined(separator:", "))
    }
    static func main() {
        checkTouchSenders()
        let inputs = RoutingSlot.allCases.filter { !$0.audio }
        let hosts = DesktopComputer.allCases
        var graph = RoutingGraph()
        for host in hosts {
            graph[host] = RouteInventory(inputs:inputs.filter { $0.computer==host }, speakers:[],
                                         standard:"-", unlocked:true, accessible:true)
        }
        var pairs=0, loops=0
        for slot in inputs {
            for host in hosts {
                precondition(slot.pinned(to:host) == ((host == .book && (slot == .bookPad || slot == .bookKeys)) || (host == .windows && (slot == .winPad || slot == .winKeys))))
                var active=graph
                let choice=active.inputChoice(slot,to:host)!
                precondition(active.inputProblem(slot,to:host)==nil)
                if choice.source != host {active[slot]=RouteSession(choice:choice, token:"test", ready:true)}
                precondition(active.destinations(slot)==(slot.builtIn ? [.book,host] : [host]))
                for other in inputs where other != slot {
                    for target in hosts {
                        let conflict=host != slot.computer && target != other.computer &&
                            ((host == .windows && other.computer == .windows) ||
                             (slot.computer == .windows && target == .windows))
                        precondition(active.inputProblem(other,to:target)==(conflict ? "input-loop" : nil))
                        if conflict {loops+=1}
                        pairs+=1
                    }
                }
            }
        }
        for slot in [RoutingSlot.bookPad,.bookKeys,.winPad,.winKeys] {
            let pair=slot.pair!
            for host in hosts {
                let choices=graph.edit([slot],host:host)!
                precondition(choices.map(\.slot)==pair && graph.plan(choices)==choices)
                precondition(graph.groupProblem(choices)==nil)
                for c in choices {precondition(c.destinations==(slot.builtIn ? [.book,host] : [host]))}
            }
            var broken=graph
            broken[slot.computer]?.inputs.removeAll {$0 == pair.last!}
            precondition(broken.groupProblem(graph.edit([slot],host:.mini)!)=="offline")
        }
        let legacyBook=[RouteSelection(slot:.bookPad,source:.book,target:.mini),
                        RouteSelection(slot:.bookKeys,source:.book,target:.windows)]
        let legacyWin=[RouteSelection(slot:.winKeys,source:.windows,target:.book),
                       RouteSelection(slot:.winPad,source:.windows,target:.mini)]
        for records in [legacyBook+legacyWin, legacyWin.reversed()+legacyBook.reversed()] {
            let book=graph.scenePair(.bookPad,records:records)
            let win=graph.scenePair(.winPad,records:records)
            precondition(book.count==2 && book.allSatisfy {$0.destinations==Set(hosts)})
            precondition(win.count==2 && win.allSatisfy {$0.destinations==[.windows]})
        }
        let bundle=graph.edit(RoutingSlot.wireless,host:.windows)!
        precondition(bundle.count==3 && graph.groupProblem(bundle)==nil)
        precondition(bundle.allSatisfy {$0.destinations == [.windows] && $0.slot != .mxMouse})
        precondition(graph.groupProblem(bundle + graph.edit([.winPad],host:.mini)!)=="input-loop")
        var partial=graph
        partial[.mini]?.inputs.removeAll {$0 == .magicKeys}
        precondition(partial.edit(RoutingSlot.wireless,host:.book)==nil)
        print("PASS both laptop pairs, legacy conflicts, missing hardware, whole Magic set and feedback prevention")
        var shared=graph
        let pointers=inputs.filter(\.canRoam)
        precondition(Set(pointers)==[.mxMouse,.magicMouse,.magicPad,.bookPad])
        for slot in pointers {
            for host in [DesktopComputer.book,.mini,.windows] where host != slot.computer {
                let choice=shared.adding(slot,to:host)!
                precondition(shared.problem(choice)==nil && choice.target == .book)
                shared[slot]=RouteSession(choice:choice,token:slot.rawValue,ready:true)
            }
            precondition(shared.destinations(slot)==Set(hosts))
            precondition(shared.waiting(slot,on:.mini) && shared.waiting(slot,on:.windows))
        }
        shared[.book]?.miniSurface=true
        shared[.book]?.windowsSurface=true
        precondition(shared.usesMiniSurface && shared.inputProblem(.winPad,to:.book)=="input-loop")
        var following=shared
        for slot in [RoutingSlot.mxMouse,.magicPad,.magicMouse] {
            precondition(following.canFollow(slot))
            following.followPointer=slot
            for host in hosts {
                let choice=following.followChoice(token:slot.rawValue,host:host)
                if host == .mini {precondition(choice==nil)}
                else {precondition(choice?.slot == .magicKeys && choice?.destinations == [host])}
            }
            precondition(following.followChoice(token:"expired",host:.windows)==nil)
            following[slot]?.choice.screens=[.book,.mini]
            precondition(following.followChoice(token:slot.rawValue,host:.windows)==nil)
            following[slot]?.ready=false
            precondition(following.followChoice(token:slot.rawValue,host:.book)==nil)
            following=shared
        }
        precondition(!following.canFollow(.bookPad) && following.followChoice(token:"mxMouse",host:.windows)==nil)
        print("PASS opt-in keyboard follows only selected live pointer and permitted host")
        let restored:RoutingGraph?=RouteWire.decode(RouteWire.encode(shared))
        precondition(restored==shared)
        for slot in pointers {
            for host in [DesktopComputer.windows,.mini] {
                var reduced=shared
                precondition(!shared.waiting(slot,on:host))
                let next=reduced.removing(slot,from:host)!
                reduced[slot]?.choice=next
                precondition(reduced.destinations(slot)==Set(hosts).subtracting([host]))
                for other in pointers where other != slot {precondition(reduced[other]==shared[other])}
                if slot.builtIn {
                    precondition(reduced.removing(slot,from:.book)==nil)
                } else {
                    let single=reduced.removing(slot,from:.book)!
                    precondition(single.screens==nil && single.target != host && single.target != .book)
                }
            }
        }
        for slot in [RoutingSlot.bookKeys,.bookPad] {
            for first in [DesktopComputer.windows,.mini] {
                let second:DesktopComputer = first == .mini ? .windows : .mini
                var active=graph
                let old=RouteSelection(slot:slot,source:.book,target:first)
                let restored:RouteSelection=RouteWire.decode(RouteWire.encode(old))!
                precondition(active.problem(restored)=="input")
                let safe=restored.preservingBook
                precondition(safe==active.adding(slot,to:first) && safe.destinations==[.book,first])
                precondition(active.problem(safe)==nil && safe.preservingBook==safe)
                active[slot]=RouteSession(choice:safe,token:"old")
                precondition(!active.waiting(slot,on:.book) && active.waiting(slot,on:first))
                precondition(active.removing(slot,from:.book)==nil)
                let both=active.adding(slot,to:second)!
                active[slot]?.choice=both
                precondition(active.destinations(slot)==Set(hosts) && active.removing(slot,from:.book)==nil)
                precondition(active.problem(both)==nil && active.usesMiniSurface == false)
                active[slot]?.ready=true
                precondition(active.usesMiniSurface && active.hasMiniPointer == (slot == .bookPad))
                precondition(active.adding(slot,to:.book)==both)
                precondition(active[slot]?.choice.target == (slot == .bookKeys ? .windows : .book))
                for host in [first,second] {
                    let remaining=active.removing(slot,from:host)!
                    precondition(remaining.destinations.contains(.book) && active.problem(remaining)==nil)
                    active[slot]?.choice=remaining
                }
                precondition(active[slot]?.choice.screens==nil && active.destinations(slot)==[.book])
                active[slot]=nil
                active[.windows]=nil
                active[.mini]=nil
                precondition(active.destinations(slot)==[.book] && active.removing(slot,from:.book)==nil)
            }
        }
        let remote=DesktopPointerStatus(phase:"off",pointer:"remote",time:10)
        precondition(remote.ownsKeyboard(at:10.2) && !remote.ownsKeyboard(at:12))
        precondition(!DesktopPointerStatus(phase:"off",pointer:"left",time:10).ownsKeyboard(at:10))
        precondition(!DesktopPointerStatus(phase:"live",pointer:"remote",time:10).ownsKeyboard(at:10))
        print("PASS built-in keyboard and trackpad stay on Pro across legacy scenes, multi-select, removal and disconnect")
        let proposed=shared[.mxMouse]!.choice
        shared[.windows]?.viewer=true
        precondition(shared.problem(proposed)=="viewer")
        shared[.windows]=nil
        precondition(shared.problem(proposed)=="offline")
        print("PASS four shared pointers, three hosts, per-link removal, readiness, wire round trip and input isolation")
        for viewer in [DesktopComputer.book,.mini] {
            var watching=graph
            watching[.windows]?.viewer=true
            watching[.windows]?.viewerInput=viewer
            let alternate:DesktopComputer = viewer == .book ? .mini : .book
            for slot in [RoutingSlot.winPad,.winKeys] {
                let other:RoutingSlot = slot == .winPad ? .winKeys : .winPad
                precondition(watching.target(slot)==viewer)
                precondition(watching.inputProblem(slot,to:.windows)=="viewer")
                for c in watching.edit([slot],host:alternate)! {watching[c.slot]=RouteSession(choice:c,token:"test",ready:true)}
                precondition(watching.target(slot)==alternate && watching.target(other)==alternate)
                precondition(watching.inputChoice(slot,to:viewer)?.target == .windows)
                watching[slot]=nil;watching[other]=nil
                precondition(watching.target(slot)==viewer)
            }
            for slot in inputs where slot.computer != .windows {
                precondition(watching.inputProblem(slot,to:.windows)=="viewer")
            }
        }
        graph[.book]?.unlocked=false
        precondition(graph.inputProblem(.winPad,to:.book)=="locked")
        graph[.windows]=nil
        precondition(graph.inputProblem(.winPad,to:.book)=="offline")
        print("PASS routing: \(inputs.count*hosts.count) choices, \(pairs) pairs including \(loops) blocked loops, viewer overrides, lock and disconnect")
    }
}
