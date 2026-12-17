// Independent Windows uses mouse only. Mini keyboard routing is enabled only across the edge. The parent grants short leases while the selected destination is responsive.
#import <ApplicationServices/ApplicationServices.h>
#import <Foundation/Foundation.h>
#include <fcntl.h>
#include <unistd.h>
#include <errno.h>
#include <poll.h>
#include <dlfcn.h>

static CFMachPortRef tap, miniKeys;
static int buttons;
// One physical display can meet one side of the Windows rectangle. The
// short axis of bounds is clipped to the segment the two screens share.
typedef struct { CGDirectDisplayID display; int side; CGRect bounds; } Passage;
static Passage passages[32],current;
static int passageCount,preferred;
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
static NSPipe *lease;
static double renewAt;
static bool enableBackgroundCursor(void){
    // Process-local WindowServer property. If macOS stops supporting it, prefer
    // a duplicate pointer to changing the foreground application or hiding twice.
    int (*connection)(void)=dlsym(RTLD_DEFAULT,"CGSMainConnectionID");
    int (*setProperty)(int,int,CFStringRef,CFTypeRef)=dlsym(RTLD_DEFAULT,"CGSSetConnectionProperty");
    if(!connection||!setProperty)return false;
    (void)CGMainDisplayID();
    int cid=connection();
    return cid && setProperty(cid,cid,CFSTR("SetsCursorInBackground"),kCFBooleanTrue)==0;
}
static int cursorGuard(void){
    if(!enableBackgroundCursor())return 2;
    bool hidden=false;
    double deadline=0;
    struct pollfd input={.fd=STDIN_FILENO,.events=POLLIN};
    while(getppid()!=1){@autoreleasepool{
        int rc=poll(&input,1,hidden?40:500);
        if(rc<0&&errno==EINTR)continue;
        if(rc<0||(input.revents&(POLLHUP|POLLERR|POLLNVAL)))break;
        if(rc>0){
            char buf[128];
            ssize_t n=read(0,buf,sizeof buf);
            if(n<=0)break;
            deadline=buf[n-1]=='1'?now()+.42:0;
        }
        bool wanted=deadline>now();
        if(wanted&&!hidden){
            if(CGDisplayHideCursor(kCGDirectMainDisplay)!=kCGErrorSuccess)return 3;
            hidden=true;
        }else if(!wanted&&hidden){
            if(CGDisplayShowCursor(kCGDirectMainDisplay)!=kCGErrorSuccess)return 4;
            hidden=false;
        }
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
    guardTask.standardOutput=NSFileHandle.fileHandleWithNullDevice;
    if(![guardTask launchAndReturnError:nil]){
        lease=nil;return;
    }
    fcntl(lease.fileHandleForWriting.fileDescriptor,F_SETFL,O_NONBLOCK);
}
static void cursorLease(bool active){
    if(!lease)return;
    if(write(lease.fileHandleForWriting.fileDescriptor,active?"1":"0",1)!=1){
        [lease.fileHandleForWriting closeFile];lease=nil;
    }
    renewAt=now()+.08;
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
    if(side<2)x=side==0?CGRectGetMinX(origin)+18:CGRectGetMaxX(origin)-19;
    else y=side==2?CGRectGetMinY(origin)+18:CGRectGetMaxY(origin)-19;
    return CGPointMake(x,y);
}
static void releasePointer(void){
    if(!remote)return;
    remote=false;
    if(miniKeys)CGEventTapEnable(miniKeys,false);
    CGPoint target=landingPoint();
    CGDirectDisplayID id;uint32_t count=0;
    if(CGGetDisplaysWithPoint(target,1,&id,&count)!=kCGErrorSuccess||!count){
        CGRect main=CGDisplayBounds(CGMainDisplayID());
        target=CGPointMake(CGRectGetMidX(main),CGRectGetMidY(main));
    }
    CGWarpMouseCursorPosition(target);
    cursorLease(false);
    cooldown=now()+.35;
    buttons=0;
}
static void cancelOutbound(void);
static void leave(void){
    cancelOutbound();
    if(!remote)return;
    releasePointer();sendLine("release\n");state();
}
static bool control(void){
    return (CGEventSourceFlagsState(kCGEventSourceStateCombinedSessionState)&kCGEventFlagMaskControl)!=0;
}
// This separate tap stays disabled on the local desktop. Control is always
// reserved for returning home, including if the remote stops responding.
static CGEventRef miniKey(CGEventTapProxy proxy,CGEventType type,CGEventRef event,void *context){
    if(!remote)return event;
    if(type==kCGEventTapDisabledByTimeout || type==kCGEventTapDisabledByUserInput ||
       now()-pulse>1.15 || control()){
        leave();return event;
    }
    int code=(int)CGEventGetIntegerValueField(event,kCGKeyboardEventKeycode);
    if(code==59||code==62){leave();return event;}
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
        if(y<12||y>h-13)return false;
        if(side==0 ? x>1||dx>=0 : x<w-2||dx<=0)return false;
        outside.x+=side==0?-3:3;
    }else{
        if(x<12||x>w-13)return false;
        if(side==2 ? y>1||dy>=0 : y<h-2||dy<=0)return false;
        outside.y+=side==2?-3:3;
    }
    // A neighbouring physical Mac display always wins.
    if(CGGetDisplaysWithPoint(outside,1,&id,&count)!=kCGErrorSuccess||count)return false;
    if(mini){
        if(miniKeys)CGEventTapEnable(miniKeys,true);
        if(!miniKeys||!CGEventTapIsEnabled(miniKeys)){
            sendLine("keyboard\n");cooldown=now()+1;return false;
        }
    }
    current=*route;
    pos=CGPointMake(side==0?1908:side==1?11:x*1919/(w-1),side==2?1068:side==3?11:y*1079/(h-1));
    localActivity=false;
    remote=true;state();move(0,0);
    cursorLease(true);
    return true;
}
#include "drag.h"
static CGEventRef handle(CGEventTapProxy proxy,CGEventType t,CGEventRef e,void *ctx){
    if(t==kCGEventTapDisabledByTimeout||t==kCGEventTapDisabledByUserInput){
        if(inbound)finishIncoming(NO);
        leave();CGEventTapEnable(tap,true);return e;
    }
    double time=now();
    if(time-pulse>1.15||control()){if(inbound)finishIncoming(NO);leave();return e;}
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
            if(remote)finishIncoming(NO);
            else dispatch_async(dispatch_get_main_queue(),^{finishIncoming(YES);});
            return NULL;
        }
        if(t!=kCGEventMouseMoved&&t!=kCGEventLeftMouseDragged){
            if(t==kCGEventRightMouseDown||t==kCGEventLeftMouseDown)finishIncoming(NO);
            return NULL;
        }
        if(!remote)return returnWindows(CGEventGetLocation(e),dx,dy)?NULL:e;
    }
    if(!remote){
        if(!mini&&t==kCGEventLeftMouseDragged&&!trackingLeft){trackingLeft=YES;dispatch_async(dispatch_get_main_queue(),^{edgesOn();});}
        if(t==kCGEventLeftMouseUp||t==kCGEventMouseMoved)trackingLeft=NO;
        if(t!=kCGEventMouseMoved||time<cooldown||CGEventGetFlags(e)&(kCGEventFlagMaskCommand|kCGEventFlagMaskAlternate|kCGEventFlagMaskShift))return e;
        return enter(CGEventGetLocation(e),dx,dy)?NULL:e;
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
    default:{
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
            leave();return NULL;
        }
        pos=CGPointMake(clamp(x,1919),clamp(y,1079));
        if(!mini&&buttons==1&&crossing&&time-edgeSent>.18){
            edgeSent=time;move(0,0);
            dragSend([NSString stringWithFormat:@"edge %d",current.side]);return NULL;
        }
    }}
    move(MAX(-1200,MIN(1200,v)),MAX(-1200,MIN(1200,h)));return NULL;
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
        if(vendor!=0x6161706c||model!=0x69506164)[physical addObject:keys.lastObject];
    }
    NSData *data=[NSData dataWithContentsOfFile:@"arrangements.json"];
    NSDictionary *profiles=data?[NSJSONSerialization JSONObjectWithData:data options:0 error:nil]:nil;
    NSDictionary *layout=profiles[[[keys sortedArrayUsingSelector:@selector(compare:)] componentsJoinedByString:@"|"]];
    if(!layout&&physical.count<keys.count)
        layout=profiles[[[physical sortedArrayUsingSelector:@selector(compare:)] componentsJoinedByString:@"|"]];
    NSArray *p=layout[keys[0]];
    passageCount=preferred=0;
    CGFloat best=0;
    for(int i=0;p.count==2&&i<count;i++){
        if(![physical containsObject:keys[i+1]])continue;
        NSArray *q=layout[keys[i+1]];if(q.count!=2)continue;
        CGRect r=CGDisplayBounds(ids[i]);
        CGFloat x=[p[0] doubleValue]-[q[0] doubleValue],y=[p[1] doubleValue]-[q[1] doubleValue];
        CGFloat start,length;int edge;
        if(x+1920==0||x==r.size.width){
            edge=x<0?0:1;
            start=MAX(0,y);length=MIN(r.size.height,y+1080)-start;
            r.origin.y+=start;r.size.height=length;
        }else if(y+1080==0||y==r.size.height){
            edge=y<0?2:3;
            start=MAX(0,x);length=MIN(r.size.width,x+1920)-start;
            r.origin.x+=start;r.size.width=length;
        }else continue;
        if(length<=24)continue;
        // Only the status protocol needs a single direction.
        if(length>best){preferred=passageCount;best=length;}
        passages[passageCount++]=(Passage){ids[i],edge,r};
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
           (CGDisplayVendorNumber(id)==0x4567&&CGDisplayModelNumber(id)==877&&CGDisplaySerialNumber(id)==121207))return false;
        CGRect r=CGDisplayBounds(id);
        if(id!=previous[i]||!CGRectEqualToRect(r,bounds[i]))changed=true;
        previous[i]=id;bounds[i]=r;
    }
    NSDictionary *s=CFBridgingRelease(CGSessionCopyCurrentDictionary());
    if(!s||![s[@"kCGSSessionOnConsoleKey"] boolValue]||[s[@"CGSSessionScreenIsLocked"] boolValue])return false;
    if(changed){
        // The old crossing edge and landing coordinates belong to the old layout.
        if(previousCount){
            if(inbound)finishIncoming(NO);
            leave();trackingLeft=NO;edgesOff();
            cooldown=now()+.35;
        }
        loadPassages(ids,count);
        if(previousCount)state();
        previousCount=count;
    }
    return true;
}
int main(int argc,char **argv){@autoreleasepool{
    if(argc==2&&!strcmp(argv[1],"--cursor-guard"))return cursorGuard();
    mini=argc==2&&!strcmp(argv[1],"--mini");
    if(argc!=1&&!mini)return 1;
    [NSApplication sharedApplication];
    [NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];
    copies=[NSOperationQueue new];copies.maxConcurrentOperationCount=12; // Register a full drag. transfer.py limits active copies.
    pending=[NSMutableDictionary dictionary];
    signal(SIGPIPE,SIG_IGN);atexit(releasePointer);
    fcntl(0,F_SETFL,O_NONBLOCK);fcntl(1,F_SETFL,O_NONBLOCK);
    CGEventMask mask=CGEventMaskBit(kCGEventScrollWheel)|CGEventMaskBit(kCGEventOtherMouseDown)|CGEventMaskBit(kCGEventOtherMouseUp)|CGEventMaskBit(kCGEventOtherMouseDragged);
    for(int i=kCGEventLeftMouseDown;i<=kCGEventRightMouseDragged;i++)mask|=CGEventMaskBit(i);
    if(!AXIsProcessTrusted()||!safe())return 2;
    tap=CGEventTapCreate(kCGSessionEventTap,kCGHeadInsertEventTap,kCGEventTapOptionDefault,mask,handle,NULL);
    if(!tap)return 3;
    startGuard();
    CFRunLoopSourceRef source=CFMachPortCreateRunLoopSource(NULL,tap,0);
    CFRunLoopAddSource(CFRunLoopGetCurrent(),source,kCFRunLoopCommonModes);
    if(mini){
        CGEventMask keys=CGEventMaskBit(kCGEventKeyDown)|CGEventMaskBit(kCGEventKeyUp)|CGEventMaskBit(kCGEventFlagsChanged);
        miniKeys=CGEventTapCreate(kCGSessionEventTap,kCGHeadInsertEventTap,kCGEventTapOptionDefault,keys,miniKey,NULL);
        if(miniKeys){
            CGEventTapEnable(miniKeys,false);
            CFRunLoopSourceRef keySource=CFMachPortCreateRunLoopSource(NULL,miniKeys,0);
            CFRunLoopAddSource(CFRunLoopGetCurrent(),keySource,kCFRunLoopCommonModes);
            CFRelease(keySource);
        }
    }
    state();
    if(mini&&!miniKeys)sendLine("keyboard\n");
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
        if(remote&&(control()||(miniKeys&&!CGEventTapIsEnabled(miniKeys))||!CGEventTapIsEnabled(tap)||time-pulse>1.15))leave();
        if(remote&&time>=renewAt)cursorLease(true);
        if(!mini&&!remote&&!inbound&&!outbound&&localActivity&&pulse>0&&
           time-pulse<1.15&&time>=nextLocal&&CGEventTapIsEnabled(tap)){
            sendLine("release\n");
            localActivity=false;nextLocal=time+.35;
        }
        if(inbound){
            if(control()||time-pulse>1.15||time-acceptedAt>120)finishIncoming(NO);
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
