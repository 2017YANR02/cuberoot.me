// Mini receives keyboard events across the edge. Independent Windows receives
// only capture and confirmed image paste actions here, never the keystrokes.
#import <ApplicationServices/ApplicationServices.h>
#import <AppKit/AppKit.h>
#include <fcntl.h>
#include <sys/stat.h>
#include <unistd.h>
#include <errno.h>
#include <poll.h>
#include <pthread/qos.h>
#include <dlfcn.h>

static CFMachPortRef tap, remoteKeys;
static int buttons;
static bool captureKeyDown,pasteKeyDown;
static uint32_t sharedImage;
// Clip a Mac edge to the part facing Windows. The saved and live Mac
// origins can differ when the PC is displaying its independent desktop.
typedef struct {
    CGDirectDisplayID display;
    int side;               // Mac edge: left, right, top, bottom
    CGRect bounds;          // live Mac coordinates
    CGFloat start, gap;     // along and perpendicular to the Windows edge
    bool split;
} Passage;
static Passage passages[32],current;
static int passageCount,preferred;
static CGFloat span(Passage p){return p.side<2?p.bounds.size.height:p.bounds.size.width;}
static bool sidecar(CGDirectDisplayID d){
    return CGDisplayVendorNumber(d)==0x6161706c&&CGDisplayModelNumber(d)==0x69506164;
}
static bool windowsDisplay(CGDirectDisplayID d){
    return CGDisplayVendorNumber(d)==0x4567&&CGDisplayModelNumber(d)==877&&CGDisplaySerialNumber(d)==121207;
}
static void addFacing(CGDirectDisplayID id,CGRect mac,CGRect win){
    CGFloat left=CGRectGetMinX(mac)-CGRectGetMaxX(win),right=CGRectGetMinX(win)-CGRectGetMaxX(mac);
    CGFloat top=CGRectGetMinY(mac)-CGRectGetMaxY(win),bottom=CGRectGetMinY(win)-CGRectGetMaxY(mac);
    int side=left>=0?0:right>=0?1:top>=0?2:bottom>=0?3:-1;
    if(side<0||passageCount>=32)return;
    CGFloat gap=side==0?left:side==1?right:side==2?top:bottom;
    bool vertical=side<2;
    CGFloat a=vertical?mac.origin.y:mac.origin.x,b=vertical?win.origin.y:win.origin.x;
    CGFloat low=MAX(a,b),high=MIN(vertical?CGRectGetMaxY(mac):CGRectGetMaxX(mac),
                                 vertical?CGRectGetMaxY(win):CGRectGetMaxX(win));
    if(high-low<=24)return;
    CGRect edge=CGDisplayBounds(id);
    if(vertical){edge.origin.y+=low-a;edge.size.height=high-low;}
    else {edge.origin.x+=low-a;edge.size.width=high-low;}
    passages[passageCount++]=(Passage){id,side,edge,low-b,gap,false};
}

// Bridge only a recessed continuation of a touching edge, never jump
// over a third display or take over a native Mac-to-Mac crossing.
static void finishPassages(void){
    int kept=0;
    preferred=0;
    for(int i=0;i<passageCount;i++){
        Passage *p=&passages[i];
        bool adjacent=false,blocked=false;
        for(int j=0;j<passageCount;j++){
            Passage q=passages[j];
            if(i==j||q.side!=p->side)continue;
            CGFloat overlap=MIN(p->start+span(*p),q.start+span(q))-MAX(p->start,q.start);
            if(overlap==0&&q.gap==0)adjacent=true;
            if(overlap>0&&q.gap<p->gap)blocked=true;
        }
        if(p->gap>0&&(!adjacent||blocked))p->display=0;
    }
    for(int i=0;i<passageCount;i++){
        if(!passages[i].display)continue;
        passages[kept]=passages[i];
        if(span(passages[kept])>span(passages[preferred]))preferred=kept;
        for(int j=0;j<kept;j++)if(passages[j].side==passages[kept].side)
            passages[j].split=passages[kept].split=true;
        kept++;
    }
    passageCount=kept;
}
static const Passage *passageFor(CGDirectDisplayID id){
    for(int i=0;i<passageCount;i++)if(passages[i].display==id)return &passages[i];
    return NULL;
}
static bool mini;
static int clickCount=1;
static const char *names[]={"left","right","top","bottom"};

static CGPoint pos;
static bool remote;
static double pulse,cooldown;
// Reassert local ownership on the first live heartbeat and after local motion.
// Never send local coordinates or keep reclaiming an idle Windows desktop.
static bool localActivity=true;
static double nextLocal;
static double now(void){return NSProcessInfo.processInfo.systemUptime;}
// A separate process owns exactly one hide/show pair. The pointer tap never hides
// the cursor itself. No focus switch, no input interception in this child.
static NSTask *guardTask;
static NSPipe *lease,*hideReply;
static double renewAt;
static bool enableBackgroundCursor(void){
    // Process-local WindowServer property. Keep the pointer local if hiding
    // would require changing the foreground application.
    int (*connection)(void)=dlsym(RTLD_DEFAULT,"CGSMainConnectionID");
    int (*setProperty)(int,int,CFStringRef,CFTypeRef)=dlsym(RTLD_DEFAULT,"CGSSetConnectionProperty");
    if(!connection||!setProperty)return false;
    (void)CGMainDisplayID();
    int cid=connection();
    return cid && setProperty(cid,cid,CFSTR("SetsCursorInBackground"),kCFBooleanTrue)==0;
}
static int cursorGuard(void){
    if(!enableBackgroundCursor())return 2;
    pthread_set_qos_class_self_np(QOS_CLASS_USER_INTERACTIVE,0);
    bool hidden=false;
    double deadline=0;
    struct pollfd input={.fd=STDIN_FILENO,.events=POLLIN};
    while(getppid()!=1){@autoreleasepool{
        int rc=poll(&input,1,hidden?40:500);
        if(rc<0&&errno==EINTR)continue;
        if(rc<0||(input.revents&(POLLHUP|POLLERR|POLLNVAL)))break;
        uint8_t request=0;
        if(rc>0){
            uint8_t buf[128];
            ssize_t n=read(0,buf,sizeof buf);
            if(n<=0)break;
            request=buf[n-1];
            deadline=request?now()+.42:0;
        }
        bool wanted=deadline>now();
        if(wanted&&!hidden){
            if(CGDisplayHideCursor(kCGDirectMainDisplay)!=kCGErrorSuccess)return 3;
            hidden=true;
        }else if(!wanted&&hidden){
            if(CGDisplayShowCursor(kCGDirectMainDisplay)!=kCGErrorSuccess)return 4;
            hidden=false;
        }
        // 0 releases the cursor, 1 renews an existing lease. Only a new
        // crossing needs a reply, after WindowServer accepted the hide.
        if(request>1&&hidden&&write(STDOUT_FILENO,&request,1)!=1)break;
    }}
    if(hidden)CGDisplayShowCursor(kCGDirectMainDisplay);
    return 0;
}
static void startGuard(void){
    guardTask=[NSTask new];
    guardTask.executableURL=NSBundle.mainBundle.executableURL;
    guardTask.arguments=@[@"--cursor-guard"];
    lease=[NSPipe pipe];
    guardTask.standardInput=lease;
    hideReply=[NSPipe pipe];
    guardTask.standardOutput=hideReply;
    if(![guardTask launchAndReturnError:nil]){
        lease=nil;return;
    }
    fcntl(lease.fileHandleForWriting.fileDescriptor,F_SETFL,O_NONBLOCK);
    fcntl(hideReply.fileHandleForReading.fileDescriptor,F_SETFL,O_NONBLOCK);
}
static bool cursorLease(uint8_t request){
    if(!lease)return false;
    if(write(lease.fileHandleForWriting.fileDescriptor,&request,1)!=1){
        [lease.fileHandleForWriting closeFile];lease=nil;
        return false;
    }
    renewAt=now()+.08;
    return true;
}
static bool hideForEntry(void){
    // Never wait for the network or for a screen refresh inside the tap.
    // If the guard is late, keep this sample local and retry at the edge.
    static uint8_t token=1;
    if(++token<2)token=2;
    if(!cursorLease(token))return false;
    struct pollfd reply={.fd=hideReply.fileHandleForReading.fileDescriptor,.events=POLLIN};
    double deadline=now()+.006;
    for(;;){
        int remaining=(int)ceil((deadline-now())*1000);
        if(remaining<=0||poll(&reply,1,remaining)<=0)break;
        uint8_t response;
        if(read(reply.fd,&response,1)!=1)break;
        if(response==token)return true;
    }
    cursorLease(0);
    return false;
}
static double clamp(double n,double max){return fmin(max,fmax(0,n));}
static void sendLine(const char *line){
    size_t size=strlen(line);
    if(write(1,line,size)!=size)exit(3);
}
static void state(void){
    char line[64];
    snprintf(line,sizeof line,"%s\n",remote?"remote":names[passages[preferred].side]);sendLine(line);
}
static void move(int v,int h){
    char line[96];
    if(mini){
        snprintf(line,sizeof line,"m %d %d %d %d %d %d\n",(int)pos.x,(int)pos.y,buttons,v,h,clickCount);
    }else snprintf(line,sizeof line,"m %d %d %d %d %d\n",(int)pos.x,(int)pos.y,buttons,v,h);sendLine(line);
}
static CGPoint landingPoint(void){
    CGRect origin=current.bounds;
    int side=current.side;
    double x=origin.origin.x+pos.x/1919*(origin.size.width-1);
    double y=origin.origin.y+pos.y/1079*(origin.size.height-1);
    if(current.split){
        if(side<2)y=origin.origin.y+clamp(pos.y-current.start,origin.size.height-1);
        else x=origin.origin.x+clamp(pos.x-current.start,origin.size.width-1);
    }
    if(side<2)x=side==0?CGRectGetMinX(origin)+18:CGRectGetMaxX(origin)-19;
    else y=side==2?CGRectGetMinY(origin)+18:CGRectGetMaxY(origin)-19;
    return CGPointMake(x,y);
}
static void releasePointer(void){
    if(!remote)return;
    remote=false;captureKeyDown=pasteKeyDown=false;
    if(remoteKeys)CGEventTapEnable(remoteKeys,false);
    CGPoint target=landingPoint();
    CGDirectDisplayID id;uint32_t count=0;
    if(CGGetDisplaysWithPoint(target,1,&id,&count)!=kCGErrorSuccess||!count){
        CGRect main=CGDisplayBounds(CGMainDisplayID());
        target=CGPointMake(CGRectGetMidX(main),CGRectGetMidY(main));
    }
    CGWarpMouseCursorPosition(target);
    cursorLease(0);
    cooldown=now()+.35;
    buttons=0;
}
static void cancelOutbound(void);
static void leave(void){
    cancelOutbound();
    if(!remote)return;
    releasePointer();sendLine("release\n");state();
}
// The workspace HID tap may consume Ctrl+Esc before this session tap.
static bool returnChord(void){
    return (CGEventSourceFlagsState(kCGEventSourceStateHIDSystemState)&kCGEventFlagMaskControl)
        && CGEventSourceKeyState(kCGEventSourceStateHIDSystemState,53);
}
// Enabled only while the pointer is remote. The workspace keyboard route
// consumes its own events upstream, so a chord has exactly one recipient.
static CGEventRef remoteKey(CGEventTapProxy proxy,CGEventType type,CGEventRef event,void *context){
    if(!remote)return event;
    if(type==kCGEventTapDisabledByTimeout || type==kCGEventTapDisabledByUserInput || now()-pulse>1.15){
        leave();return event;
    }
    int code=(int)CGEventGetIntegerValueField(event,kCGKeyboardEventKeycode);
    CGEventFlags flags=CGEventGetFlags(event);
    if(code==53&&type==kCGEventKeyDown&&(flags&kCGEventFlagMaskControl)){
        leave();return NULL;
    }
    if(!mini){
        if(code!=6&&code!=9)return event;
        bool *held=code==6?&captureKeyDown:&pasteKeyDown;
        if(type==kCGEventKeyUp&&*held){*held=false;return NULL;}
        if(type!=kCGEventKeyDown)return event;
        if(CGEventGetIntegerValueField(event,kCGKeyboardEventAutorepeat))return *held?NULL:event;
        CGEventFlags mods=flags&(kCGEventFlagMaskControl|kCGEventFlagMaskCommand|kCGEventFlagMaskAlternate|kCGEventFlagMaskShift);
        if(code==6&&mods==kCGEventFlagMaskControl){
            if(!buttons)sendLine("capture\n");
        }else if(code==9&&mods==kCGEventFlagMaskCommand&&sharedImage&&!buttons&&
                 (uint32_t)NSPasteboard.generalPasteboard.changeCount==sharedImage){
            char line[48];
            snprintf(line,sizeof line,"paste-image %u\n",sharedImage);
            sendLine(line);
        }else return event;
        *held=true;
        return NULL;
    }
    if(code<0||code>=128)return event;
    int phase=type==kCGEventFlagsChanged?2:type==kCGEventKeyDown?1:0;
    int repeat=phase==1&&CGEventGetIntegerValueField(event,kCGKeyboardEventAutorepeat)!=0;
    char line[80];
    snprintf(line,sizeof line,"k %d %d %llu %d\n",code,phase,(unsigned long long)CGEventGetFlags(event),repeat);
    sendLine(line);
    return NULL;
}
static bool enter(CGPoint p,int dx,int dy){
    CGDirectDisplayID id;uint32_t count;
    if(CGGetDisplaysWithPoint(p,1,&id,&count)!=kCGErrorSuccess || count!=1)return false;
    const Passage *route=passageFor(id);
    if(!route)return false;
    int side=route->side;
    CGRect r=route->bounds;
    double x=p.x-r.origin.x,y=p.y-r.origin.y,w=r.size.width,h=r.size.height;
    CGPoint outside=p;
    if(side<2){
        if(route->split ? (y<0||y>=h) : (y<12||y>h-13))return false;
        if(side==0 ? x>1||dx>=0 : x<w-2||dx<=0)return false;
        outside.x+=side==0?-3:3;
    }else{
        if(route->split ? (x<0||x>=w) : (x<12||x>w-13))return false;
        if(side==2 ? y>1||dy>=0 : y<h-2||dy<=0)return false;
        outside.y+=side==2?-3:3;
    }
    // A neighbouring physical Mac display always wins.
    if(CGGetDisplaysWithPoint(outside,1,&id,&count)!=kCGErrorSuccess||count)return false;
    if(remoteKeys)CGEventTapEnable(remoteKeys,true);
    if((mini&&!remoteKeys)||(remoteKeys&&!CGEventTapIsEnabled(remoteKeys))){
        sendLine("keyboard\n");cooldown=now()+1;return false;
    }
    if(!hideForEntry()){
        if(remoteKeys)CGEventTapEnable(remoteKeys,false);
        return false;
    }
    current=*route;
    double along=side<2?y:x;
    if(current.split)along+=current.start;
    else along*=side<2?1079/(h-1):1919/(w-1);
    pos=CGPointMake(side==0?1908:side==1?11:along,side==2?1068:side==3?11:along);
    localActivity=false;
    remote=true;state();move(0,0);
    return true;
}
#include "drag.h"
static bool buttonOrWheel(CGEventType t,CGEventRef e){
    int v=0,h=0;
    switch(t){
    case kCGEventLeftMouseDown:buttons|=1;break;
    case kCGEventLeftMouseUp:buttons&=~1;break;
    case kCGEventRightMouseDown:buttons|=2;break;
    case kCGEventRightMouseUp:buttons&=~2;break;
    case kCGEventOtherMouseDown:case kCGEventOtherMouseUp:
        if(CGEventGetIntegerValueField(e,kCGMouseEventButtonNumber)==2){
            if(t==kCGEventOtherMouseDown)buttons|=4;else buttons&=~4;
        }
        break;
    case kCGEventScrollWheel:{
        bool smooth=CGEventGetIntegerValueField(e,kCGScrollWheelEventIsContinuous);
        if(mini){
            v=(int)CGEventGetIntegerValueField(e,smooth?kCGScrollWheelEventPointDeltaAxis1:kCGScrollWheelEventDeltaAxis1)*(smooth?1:12);
            h=(int)CGEventGetIntegerValueField(e,smooth?kCGScrollWheelEventPointDeltaAxis2:kCGScrollWheelEventDeltaAxis2)*(smooth?1:12);
            break;
        }
        v=(int)CGEventGetIntegerValueField(e,smooth?kCGScrollWheelEventPointDeltaAxis1:kCGScrollWheelEventDeltaAxis1)*(smooth?4:120);
        h=-(int)CGEventGetIntegerValueField(e,smooth?kCGScrollWheelEventPointDeltaAxis2:kCGScrollWheelEventDeltaAxis2)*(smooth?4:120);
        break;
    }
    default:return false;
    }
    move(MAX(-1200,MIN(1200,v)),MAX(-1200,MIN(1200,h)));return true;
}
static CGEventRef handle(CGEventTapProxy proxy,CGEventType t,CGEventRef e,void *ctx){
    if(t==kCGEventTapDisabledByTimeout||t==kCGEventTapDisabledByUserInput){
        if(inbound)finishIncoming(NULL);
        leave();CGEventTapEnable(tap,true);return e;
    }
    double time=now();
    if(time-pulse>1.15||returnChord()){if(inbound)finishIncoming(NULL);leave();return e;}
    int dx=(int)CGEventGetIntegerValueField(e,kCGMouseEventDeltaX);
    int dy=(int)CGEventGetIntegerValueField(e,kCGMouseEventDeltaY);
    // Even Mac-only motion must retire a cursor woken by physical PC input.
    if(!mini&&!remote&&!inbound&&t==kCGEventMouseMoved&&(dx||dy))localActivity=true;
    // A Mac-only pointer must never inject into a Windows session opened
    // by another device. Finish a held gesture before changing ownership.
    int64_t scope=CGEventGetIntegerValueField(e,kCGEventSourceUserData);
    bool excluded=(scope&~3LL)==0x4352505400LL && !(scope&(mini?2:1));
    if(excluded&&!buttons&&!inbound&&!outbound){
        if(remote){leave();return NULL;}
        return e;
    }
    if(inbound){
        if(t==kCGEventLeftMouseUp){
            if(remote)finishIncoming(NULL);
            else {
                CGPoint release=CGEventGetLocation(e);
                dispatch_async(dispatch_get_main_queue(),^{finishIncoming(&release);});
            }
            return NULL;
        }
        if(t!=kCGEventMouseMoved&&t!=kCGEventLeftMouseDragged){
            if(t==kCGEventRightMouseDown||t==kCGEventLeftMouseDown)finishIncoming(NULL);
            return NULL;
        }
        if(!remote)return returnWindows(CGEventGetLocation(e),dx,dy)?NULL:e;
    }
    if(!remote){
        if(!mini&&t==kCGEventLeftMouseDragged&&!trackingLeft){trackingLeft=YES;dispatch_async(dispatch_get_main_queue(),^{edgesOn();});}
        if(t==kCGEventLeftMouseUp||t==kCGEventMouseMoved)trackingLeft=NO;
        if(t!=kCGEventMouseMoved||time<cooldown||CGEventGetFlags(e)&(kCGEventFlagMaskCommand|kCGEventFlagMaskAlternate|kCGEventFlagMaskShift))return e;
        CGPoint edge=CGEventGetLocation(e);
        if(!enter(edge,dx,dy))return e;
        // Consuming a fast crossing otherwise leaves the last local cursor
        // position several points inside the desktop. Commit the clipped
        // edge position while hidden, without posting a move to the viewer.
        CGWarpMouseCursorPosition(edge);
        return NULL;
    }
    if(outbound && t==kCGEventLeftMouseUp){
        trackingLeft=NO;
        CGEventSetLocation(e,dropPoint);
        // Let Finder finish the real file drag on our edge view. It is the
        // only place that can authorize a copy to the other computer.
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,500*NSEC_PER_MSEC),dispatch_get_main_queue(),^{
            if(outbound&&!trackingLeft){cancelOutbound();leave();edgesOff();}
        });
        return e;
    }
    if(mini&&(t==kCGEventLeftMouseDown||t==kCGEventRightMouseDown||t==kCGEventOtherMouseDown)){
        clickCount=(int)MAX(1,MIN(3,CGEventGetIntegerValueField(e,kCGMouseEventClickState)));
    }
    if(buttonOrWheel(t,e))return NULL;
    {
        double x=pos.x+dx,y=pos.y+dy;
        // A different exit can lead to a different screen than the entry.
        // At a corner keep the entry edge if both would match.
        int exitSide=-1;
        for(int i=0;i<passageCount;i++){
            int edge=passages[i].side;
            if(!(edge==0?x>=1920:edge==1?x<0:edge==2?y>=1080:y<0))continue;
            if(exitSide<0||i==preferred)exitSide=i;
            if(current.display==passages[i].display){exitSide=i;break;}
        }
        // Several screens can share one exit. Follow the crossing point,
        // even if the pointer originally entered from another Mac display.
        if(exitSide>=0&&passages[exitSide].split){
            int edge=passages[exitSide].side;
            CGFloat along=edge<2?y:x,best=CGFLOAT_MAX;
            for(int i=0;i<passageCount;i++){
                Passage p=passages[i];
                if(p.side!=edge)continue;
                CGFloat distance=MAX(0,MAX(p.start-along,along-(p.start+span(p)-1)));
                if(distance<best){best=distance;exitSide=i;}
            }
            if(edge<2)pos.y=clamp(y,1079);else pos.x=clamp(x,1919);
        }
        BOOL crossing=exitSide>=0;
        if(crossing&&(!buttons||(!mini&&buttons==1)))current=passages[exitSide];
        if(!buttons && crossing){
            if(inbound){resumeIncoming();return NULL;}
            if(outbound&&trackingLeft){
                // Finder still owns the original mouse-down. Let the real drag
                // continue inside the Mac instead of leaving it pinned to the edge.
                CGPoint landing=landingPoint();
                leave();
                CGEventSetLocation(e,landing);
                protectReturn();
                return e;
            }
            leave();
            // Normal motion lands inside the screen and enter() already
            // requires outward motion at the edge. Allow an immediate reversal.
            cooldown=0;
            return NULL;
        }
        pos=CGPointMake(clamp(x,1919),clamp(y,1079));
        if(!mini&&buttons==1&&crossing&&time-edgeSent>.18){
            edgeSent=time;move(0,0);
            dragSend([NSString stringWithFormat:@"edge %d",current.side]);return NULL;
        }
    }
    move(0,0);return NULL;
}
// Profiles use saved positions, but the Mac desktop may have a different
// origin while Windows is independent. Map each seam back to live coordinates.
static void loadPassages(const CGDirectDisplayID *ids,uint32_t count){
    NSMutableArray *keys=[NSMutableArray arrayWithObject:@"CROSS-1920x1080"];
    NSMutableArray *physical=[keys mutableCopy];
    for(int i=0;i<count;i++){
        CGDirectDisplayID d=ids[i];CGRect r=CGDisplayBounds(d);
        uint32_t vendor=CGDisplayVendorNumber(d),model=CGDisplayModelNumber(d);
        [keys addObject:[NSString stringWithFormat:@"%u-%u-%u-%dx%d",vendor,model,CGDisplaySerialNumber(d),(int)r.size.width,(int)r.size.height]];
        // Sidecar ('aapl' / 'iPad') may abut Windows on the opposite side.
        if(!sidecar(d))[physical addObject:keys.lastObject];
    }
    NSData *data=[NSData dataWithContentsOfFile:@"arrangements.json"];
    NSDictionary *profiles=data?[NSJSONSerialization JSONObjectWithData:data options:0 error:nil]:nil;
    NSDictionary *layout=profiles[[[keys sortedArrayUsingSelector:@selector(compare:)] componentsJoinedByString:@"|"]];
    if(!layout&&physical.count<keys.count)
        layout=profiles[[[physical sortedArrayUsingSelector:@selector(compare:)] componentsJoinedByString:@"|"]];
    NSArray *p=layout[keys[0]];
    passageCount=preferred=0;
    if(p.count==2){
        CGRect win=CGRectMake([p[0] doubleValue],[p[1] doubleValue],1920,1080);
        for(int i=0;i<count;i++){
            if(sidecar(ids[i]))continue;
            NSArray *q=layout[keys[i+1]];if(q.count!=2)continue;
            CGRect mac=CGDisplayBounds(ids[i]);
            mac.origin=CGPointMake([q[0] doubleValue],[q[1] doubleValue]);
            addFacing(ids[i],mac,win);
        }
        finishPassages();
    }
    if(!passageCount){
        for(int i=0;i<count;i++)if([physical containsObject:keys[i+1]]||physical.count==1)
            passages[passageCount++]=(Passage){ids[i],0,CGDisplayBounds(ids[i])};
    }
}
static bool safe(void){
    static CGDirectDisplayID previous[32];
    static CGRect bounds[32];
    static uint32_t previousCount;
    CGDirectDisplayID ids[32];uint32_t count;
    if(CGGetActiveDisplayList(32,ids,&count)!=0||!count||count>=32)return false;
    bool changed=count!=previousCount;
    for(int i=0;i<count;i++){
        CGDirectDisplayID id=ids[i];
        if(CGDisplayIsAsleep(id)||CGDisplayIsInMirrorSet(id)||
           windowsDisplay(id))return false;
        CGRect r=CGDisplayBounds(id);
        if(id!=previous[i]||!CGRectEqualToRect(r,bounds[i]))changed=true;
        previous[i]=id;bounds[i]=r;
    }
    NSDictionary *s=CFBridgingRelease(CGSessionCopyCurrentDictionary());
    if(!s||![s[@"kCGSSessionOnConsoleKey"] boolValue]||[s[@"CGSSessionScreenIsLocked"] boolValue])return false;
    // Moving an independent Windows tile only replaces the profile file.
    // Pick it up on the next idle heartbeat, without breaking an active drag.
    static ino_t profileInode;
    struct stat profile;
    ino_t inode=stat("arrangements.json",&profile)==0 ? profile.st_ino : 0;
    if(!changed&&inode!=profileInode&&!remote&&!buttons&&!trackingLeft&&!inbound&&!outbound)changed=true;
    if(changed){
        profileInode=inode;
        // The old crossing edge and landing coordinates belong to the old layout.
        if(previousCount){
            if(inbound)finishIncoming(NULL);
            leave();trackingLeft=NO;edgesOff();
            cooldown=now()+.35;
        }
        loadPassages(ids,count);
        if(previousCount)state();
        previousCount=count;
    }
    return true;
}
// In extended mode macOS already owns the whole desktop. Only fill gaps
// where two Mac screens share a Windows edge but one is inset.
static CGDirectDisplayID extensionID;
static CGRect extensionBounds;
#include "desktop-swipe.h"
static void refreshExtension(void){
    CGDirectDisplayID ids[32];
    uint32_t count=0;
    passageCount=0;
    extensionID=0;
    if(CGGetActiveDisplayList(32,ids,&count)!=kCGErrorSuccess||count<2||count>=32)return;
    for(int i=0;i<count;i++){
        CGDirectDisplayID d=ids[i];
        if(CGDisplayIsAsleep(d)||CGDisplayIsInMirrorSet(d))return;
        if(windowsDisplay(d))extensionID=d;
    }
    if(!extensionID)return;
    extensionBounds=CGDisplayBounds(extensionID);
    if(count<3)return;
    for(int i=0;i<count;i++)if(ids[i]!=extensionID&&!sidecar(ids[i]))
        addFacing(ids[i],CGDisplayBounds(ids[i]),extensionBounds);
    finishPassages();
    // A Sidecar or another screen inside the gap always has priority.
    for(int i=0;i<passageCount;i++){
        Passage *p=&passages[i];
        if(!p->gap)continue;
        CGRect gap=p->bounds;
        if(p->side<2){
            gap.origin.x=p->side==0?CGRectGetMaxX(extensionBounds):CGRectGetMaxX(gap);
            gap.size.width=p->gap;
        }else{
            gap.origin.y=p->side==2?CGRectGetMaxY(extensionBounds):CGRectGetMaxY(gap);
            gap.size.height=p->gap;
        }
        for(int j=0;j<count;j++)if(!CGRectIsEmpty(CGRectIntersection(gap,CGDisplayBounds(ids[j])))){
            p->gap=0;
            break;
        }
    }
}
// Keep the virtual display as the native position and swipe target while
// Windows is visible. Consume its clicks before a hidden Mac app sees them.
static double localUntil;
static void endLocalPointer(void){
    if(remote)sendLine("release\n");
    remote=false;buttons=0;
}
static CGEventRef localPointerEvent(CGEventType type,CGEventRef e){
    CGPoint p=CGEventGetLocation(e);
    int64_t scope=CGEventGetIntegerValueField(e,kCGEventSourceUserData);
    bool excluded=(scope&~3LL)==0x4352505400LL && !(scope&1);
    if(!extensionID||now()>=localUntil||returnChord()||
       (!buttons&&(excluded||!CGRectContainsPoint(extensionBounds,p)))){
        endLocalPointer();
        return e;
    }
    // A gesture begun in a Mac window must also finish there.
    if(!buttons&&(type==kCGEventLeftMouseDragged||type==kCGEventRightMouseDragged||
       type==kCGEventOtherMouseDragged||type==kCGEventLeftMouseUp||
       type==kCGEventRightMouseUp||type==kCGEventOtherMouseUp))return e;
    remote=true;
    pos=CGPointMake(clamp(p.x-extensionBounds.origin.x,1919),clamp(p.y-extensionBounds.origin.y,1079));
    if(!buttonOrWheel(type,e)){
        CGWarpMouseCursorPosition(CGPointMake(extensionBounds.origin.x+pos.x,extensionBounds.origin.y+pos.y));
        move(0,0);
    }
    return NULL;
}
static CGEventRef crossExtension(CGEventTapProxy proxy,CGEventType type,CGEventRef e,void *ctx){
    if(type==kCGEventTapDisabledByTimeout||type==kCGEventTapDisabledByUserInput){
        endLocalPointer();
        if(tap)CGEventTapEnable(tap,true);
        return e;
    }
    if(type!=kCGEventMouseMoved&&type!=kCGEventLeftMouseDragged&&
       type!=kCGEventRightMouseDragged&&type!=kCGEventOtherMouseDragged)return localPointerEvent(type,e);
    CGPoint pt=CGEventGetLocation(e);
    for(int i=0;i<passageCount;i++){
        Passage p=passages[i];
        if(!p.gap)continue;
        bool vertical=p.side<2;
        CGFloat along=vertical?pt.y:pt.x;
        CGFloat start=vertical?p.bounds.origin.y:p.bounds.origin.x;
        if(along<start||along>=start+span(p))continue;
        double delta=CGEventGetIntegerValueField(e,vertical?kCGMouseEventDeltaX:kCGMouseEventDeltaY);
        if(!delta)continue;
        CGFloat near=vertical?CGRectGetMinX(p.bounds):CGRectGetMinY(p.bounds);
        CGFloat far=vertical?CGRectGetMaxX(p.bounds):CGRectGetMaxY(p.bounds);
        CGFloat low=p.side%2?far:near-p.gap;
        CGFloat high=low+p.gap;
        CGFloat axis=vertical?pt.x:pt.y;
        // WindowServer can deliver the clipped edge or a point just inside
        // the empty strip. Ignore tangential motion and absolute jumps.
        if(delta>0 ? (axis<low-1||axis>=high||axis>low+delta)
                   : (axis>high||axis<low||axis<high+delta))continue;
        if(!CGRectEqualToRect(CGDisplayBounds(extensionID),extensionBounds))continue;
        CGPoint dest=pt;
        CGFloat landing=delta>0?high+3:low-4;
        if(vertical)dest.x=landing;else dest.y=landing;
        CGDirectDisplayID target=(delta>0)==(p.side%2==0)?p.display:extensionID;
        if(!CGRectContainsPoint(CGDisplayBounds(target),dest))continue;
        // Relative input advances from the system cursor, not the edited
        // event. Move both so the next hardware sample starts across the gap.
        if(CGWarpMouseCursorPosition(dest)!=kCGErrorSuccess)break;
        CGEventSetLocation(e,dest);
        break;
    }
    return localPointerEvent(type,e);
}
static void updateExtension(void){
    refreshExtension();
    bool needed=extensionID&&now()<localUntil;
    if(!needed)endLocalPointer();
    for(int i=0;i<passageCount;i++)if(passages[i].gap>0)needed=true;
    if(tap){
        if(CGEventTapIsEnabled(tap)!=needed)CGEventTapEnable(tap,needed);
        return;
    }
    if(!needed||!AXIsProcessTrusted())return;
    CGEventMask moves=CGEventMaskBit(kCGEventScrollWheel)|CGEventMaskBit(kCGEventOtherMouseDown)|
                      CGEventMaskBit(kCGEventOtherMouseUp)|CGEventMaskBit(kCGEventOtherMouseDragged);
    for(int i=kCGEventLeftMouseDown;i<=kCGEventRightMouseDragged;i++)moves|=CGEventMaskBit(i);
    tap=CGEventTapCreate(kCGSessionEventTap,kCGTailAppendEventTap,kCGEventTapOptionDefault,moves,crossExtension,NULL);
    if(!tap)return;
    CFRunLoopSourceRef source=CFMachPortCreateRunLoopSource(NULL,tap,0);
    CFRunLoopAddSource(CFRunLoopGetMain(),source,kCFRunLoopCommonModes);
    CFRelease(source);
}
static int runExtension(void){
    pid_t parent=getppid();
    fcntl(1,F_SETFL,O_NONBLOCK);
    dispatch_source_t input=dispatch_source_create(DISPATCH_SOURCE_TYPE_READ,0,0,dispatch_get_main_queue());
    dispatch_source_set_event_handler(input,^{
        char b[64];ssize_t n=read(0,b,sizeof b);
        if(n<=0)exit(0);
        localUntil=b[n-1]=='.'?now()+1.15:0;
        updateExtension();
    });
    dispatch_resume(input);
    updateExtension();
    watchWindowsSwipes();
    [NSTimer scheduledTimerWithTimeInterval:.4 repeats:YES block:^(NSTimer *timer){
        if(parent==1||getppid()!=parent)exit(0);
        @autoreleasepool{updateExtension();}
    }];
    CFRunLoopRun();
    dispatch_source_cancel(input);
    return 0;
}
int main(int argc,char **argv){@autoreleasepool{
    if(argc==2&&!strcmp(argv[1],"--cursor-guard"))return cursorGuard();
    // Both releasePointer and crossExtension warp the system cursor. Disable
    // the post-warp input pause in each helper, including independent mode.
    CGEventSourceSetLocalEventsSuppressionInterval(NULL,0);
    if(argc==2&&!strcmp(argv[1],"--extended"))return runExtension();
    mini=argc==2&&!strcmp(argv[1],"--mini");
    if(argc!=1&&!mini)return 1;
    [NSApplication sharedApplication];
    [NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];
    copies=[NSOperationQueue new];copies.maxConcurrentOperationCount=12; // Bound worker processes independently of queue registration and copy slots.
    pending=[NSMutableDictionary dictionary];
    signal(SIGPIPE,SIG_IGN);atexit(releasePointer);
    fcntl(0,F_SETFL,O_NONBLOCK);fcntl(1,F_SETFL,O_NONBLOCK);
    CGEventMask mask=CGEventMaskBit(kCGEventScrollWheel)|CGEventMaskBit(kCGEventOtherMouseDown)|CGEventMaskBit(kCGEventOtherMouseUp)|CGEventMaskBit(kCGEventOtherMouseDragged);
    for(int i=kCGEventLeftMouseDown;i<=kCGEventRightMouseDragged;i++)mask|=CGEventMaskBit(i);
    if(!AXIsProcessTrusted()||!safe())return 2;
    tap=CGEventTapCreate(kCGSessionEventTap,kCGHeadInsertEventTap,kCGEventTapOptionDefault,mask,handle,NULL);
    if(!tap)return 3;
    startGuard();
    if(!lease)return 3;
    CFRunLoopSourceRef source=CFMachPortCreateRunLoopSource(NULL,tap,0);
    CFRunLoopAddSource(CFRunLoopGetCurrent(),source,kCFRunLoopCommonModes);
    {
        CGEventMask keys=CGEventMaskBit(kCGEventKeyDown)|CGEventMaskBit(kCGEventKeyUp);
        if(mini)keys|=CGEventMaskBit(kCGEventFlagsChanged);
        remoteKeys=CGEventTapCreate(kCGSessionEventTap,kCGHeadInsertEventTap,kCGEventTapOptionDefault,keys,remoteKey,NULL);
        if(remoteKeys){
            CGEventTapEnable(remoteKeys,false);
            CFRunLoopSourceRef keySource=CFMachPortCreateRunLoopSource(NULL,remoteKeys,0);
            CFRunLoopAddSource(CFRunLoopGetCurrent(),keySource,kCFRunLoopCommonModes);
            CFRelease(keySource);
        }
    }
    state();
    if(!remoteKeys){sendLine("keyboard\n");return 3;}
    __block double nextCheck=0;
    double started=now();
    NSMutableData *lines=[NSMutableData data];
    NSTimer *timer=[NSTimer timerWithTimeInterval:.016 repeats:YES block:^(NSTimer *timer){
        char b[16384];ssize_t n=read(0,b,sizeof b);
        if(!n||(n<0&&errno!=EAGAIN&&errno!=EINTR))exit(0);
        if(n>0)[lines appendBytes:b length:n];
        if(lines.length>65536)exit(1);
        while(lines.length){
            const char *start=lines.bytes;
            const char *end=memchr(start,'\n',lines.length);
            if(!end)break;
            NSString *line=[[NSString alloc]initWithBytes:start length:end-start encoding:NSASCIIStringEncoding];
            [lines replaceBytesInRange:NSMakeRange(0,end-start+1) withBytes:NULL length:0];
            if(mini){
                if(![line isEqual:@"."])exit(1);
                pulse=now();
            }else if(line)command(line);
        }
        double time=now();
        if(time-MAX(started,pulse)>1.65)exit(0);
        if(time>=nextCheck){if(!safe())exit(0);nextCheck=time+.4;}
        if(remote&&(returnChord()||(remoteKeys&&!CGEventTapIsEnabled(remoteKeys))||!CGEventTapIsEnabled(tap)||time-pulse>1.15))leave();
        if(remote&&time>=renewAt)cursorLease(1);
        if(!lease||!guardTask.running){leave();exit(3);}
        if(!mini&&!remote&&!inbound&&!outbound&&localActivity&&pulse>0&&
           time-pulse<1.15&&time>=nextLocal&&CGEventTapIsEnabled(tap)){
            sendLine("release\n");
            localActivity=false;nextLocal=time+.35;
        }
        if(inbound){
            if(returnChord()||time-pulse>1.15||time-acceptedAt>120)finishIncoming(NULL);
            else if(!remote)followIncoming();
        }
        // A missed release must not leave a return target covering the desktop.
        if(returnPanels&&!outbound&&(!CGEventTapIsEnabled(tap)||
           !CGEventSourceButtonState(kCGEventSourceStateHIDSystemState,kCGMouseButtonLeft)))trackingLeft=NO;
        if(gates&&!trackingLeft&&!outbound)edgesOff();
    }];
    [NSRunLoop.mainRunLoop addTimer:timer forMode:NSRunLoopCommonModes];
    [NSApp run];return 0;
}}
