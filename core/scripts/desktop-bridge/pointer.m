// Independent Windows uses mouse only. Mini keyboard routing is enabled only across the edge. The parent grants short leases while the selected destination is responsive.
#import <ApplicationServices/ApplicationServices.h>
#import <Foundation/Foundation.h>
#include <fcntl.h>
#include <unistd.h>
#include <errno.h>
#include <poll.h>
#include <dlfcn.h>

static CFMachPortRef tap, miniKeys;
static int side,buttons;
static bool mini;
static int clickCount=1;
static const char *names[]={"left","right","top","bottom"};
static CGRect origin;
static CGPoint pos;
static bool remote;
static double pulse,cooldown;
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
    snprintf(line,sizeof line,"%s\n",remote?"remote":names[side]);sendLine(line);
}
static void move(int v,int h){
    char line[96];
    if(mini){
        snprintf(line,sizeof line,"m %d %d %d %d %d %d\n",(int)pos.x,(int)pos.y,buttons,v,h,clickCount);
    }else snprintf(line,sizeof line,"m %d %d %d %d %d\n",(int)pos.x,(int)pos.y,buttons,v,h);sendLine(line);
}
static CGPoint landingPoint(void){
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
    CGWarpMouseCursorPosition(landingPoint());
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
    CGRect r=CGDisplayBounds(id);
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
    origin=r;
    pos=CGPointMake(side==0?1908:side==1?11:x*1919/(w-1),side==2?1068:side==3?11:y*1079/(h-1));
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
        BOOL crossing=side==0?x>=1920:side==1?x<0:side==2?y>=1080:y<0;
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
            dragSend([NSString stringWithFormat:@"edge %d",side]);return NULL;
        }
    }}
    move(MAX(-1200,MIN(1200,v)),MAX(-1200,MIN(1200,h)));return NULL;
}
static bool safe(void){
    CGDirectDisplayID ids[32];uint32_t count;
    if(CGGetActiveDisplayList(32,ids,&count)!=0||!count||count>=32)return false;
    for(int i=0;i<count;i++){
        CGDirectDisplayID id=ids[i];
        if(CGDisplayIsAsleep(id)||CGDisplayIsInMirrorSet(id)||
           (CGDisplayVendorNumber(id)==0x4567&&CGDisplayModelNumber(id)==877&&CGDisplaySerialNumber(id)==121207))return false;
    }
    NSDictionary *s=CFBridgingRelease(CGSessionCopyCurrentDictionary());
    return s && [s[@"kCGSSessionOnConsoleKey"] boolValue] && ![s[@"CGSSessionScreenIsLocked"] boolValue];
}
// Use the saved side for this exact group of Mac displays, independent of display IDs.
static int savedSide(void){
    CGDirectDisplayID ids[32];uint32_t count;
    if(CGGetActiveDisplayList(32,ids,&count)!=0||!count||count>=32)return 0;
    NSMutableArray *keys=[NSMutableArray arrayWithObject:@"CROSS-1920x1080"];
    for(int i=0;i<count;i++){
        CGDirectDisplayID d=ids[i];CGRect r=CGDisplayBounds(d);
        [keys addObject:[NSString stringWithFormat:@"%u-%u-%u-%dx%d",CGDisplayVendorNumber(d),CGDisplayModelNumber(d),CGDisplaySerialNumber(d),(int)r.size.width,(int)r.size.height]];
    }
    NSString *key=[[keys sortedArrayUsingSelector:@selector(compare:)] componentsJoinedByString:@"|"];
    NSData *data=[NSData dataWithContentsOfFile:@"arrangements.json"];
    if(!data)return 0;
    NSDictionary *layout=[NSJSONSerialization JSONObjectWithData:data options:0 error:nil][key];
    NSArray *p=layout[keys[0]];
    if(p.count!=2)return 0;
    CGFloat x=[p[0] doubleValue],y=[p[1] doubleValue];
    CGFloat best=0;int edge=0;
    for(int i=0;i<count;i++){
        NSArray *q=layout[keys[i+1]];if(q.count!=2)continue;
        CGRect r=CGDisplayBounds(ids[i]);double left=[q[0] doubleValue],top=[q[1] doubleValue];
        double right=left+r.size.width,bottom=top+r.size.height;
        double height=MIN(y+1080,bottom)-MAX(y,top),width=MIN(x+1920,right)-MAX(x,left);
        if(height>best&&(x+1920==left||x==right)){best=height;edge=x==right?1:0;}
        if(width>best&&(y+1080==top||y==bottom)){best=width;edge=y==bottom?3:2;}
    }
    return edge;
}
int main(int argc,char **argv){@autoreleasepool{
    if(argc==2&&!strcmp(argv[1],"--cursor-guard"))return cursorGuard();
    mini=argc==2&&!strcmp(argv[1],"--mini");
    if(argc!=1&&!mini)return 1;
    [NSApplication sharedApplication];
    [NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];
    copies=[NSOperationQueue new];copies.maxConcurrentOperationCount=12; // Register a full drag. transfer.py limits active copies.
    pending=[NSMutableDictionary dictionary];
    side=savedSide();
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
