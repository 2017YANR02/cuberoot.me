#import <AppKit/AppKit.h>
#include <assert.h>
static uint32_t n=3;
static uint32_t ids[]={1,2,3}, fakeVendor[]={0,1552,1552,1633775724},fakeModel[]={0,44610,41065,1766875492},serial[]={0,101,102,103};
static CGRect rects[]={{{0,0},{0,0}},{{0,0},{2560,1440}},{{373,1440},{1736,1133}},{{-762,1133},{1135,789}}};
static CGError activeList(uint32_t max, CGDirectDisplayID *out,uint32_t *count){*count=n;memcpy(out,ids,n*sizeof *ids);return 0;}
static CGPoint warped;
static CGError warp(CGPoint p){warped=p;return 0;}
#define CGGetActiveDisplayList activeList
#define CGDisplayVendorNumber(i) fakeVendor[i]
#define CGDisplayModelNumber(i) fakeModel[i]
#define CGDisplaySerialNumber(i) serial[i]
#define CGDisplayBounds(i) rects[i]
#define CGDisplayIsAsleep(i) false
#define CGDisplayIsInMirrorSet(i) false
static bool controlPressed,escapePressed;
#define CGEventSourceKeyState(source,key) (escapePressed && (key)==53)
#define CGEventSourceFlagsState(source) (controlPressed ? kCGEventFlagMaskControl : 0)
#define CGWarpMouseCursorPosition warp
static CGError atPoint(CGPoint p,uint32_t max,CGDirectDisplayID *out,uint32_t *count){
 *count=0; for(int i=0;i<n;i++)if(CGRectContainsPoint(rects[ids[i]],p)){*out=ids[i];*count=1;break;}return 0;
}
#define CGGetDisplaysWithPoint atPoint
#define CGMainDisplayID() 1
#include <poll.h>
static int replyFromGuard(struct pollfd *,nfds_t,int);
#define poll replyFromGuard
#define main pointer_main
#include <pointer.m>
#undef main
#undef poll

// Simulate the guard at the point where the tap waits for the hide.
static bool acknowledge;
static uint8_t lastRequest;
static int replyFromGuard(struct pollfd *fds,nfds_t count,int timeout){
    assert(count==1&&fds->fd==hideReply.fileHandleForReading.fileDescriptor);
    assert(!remote&&timeout>0&&timeout<=6);
    uint8_t requests[64];
    ssize_t size=read(lease.fileHandleForReading.fileDescriptor,requests,sizeof requests);
    if(size>0){
        lastRequest=requests[size-1];
        assert(lastRequest>1);
        if(acknowledge)assert(write(hideReply.fileHandleForWriting.fileDescriptor,&lastRequest,1)==1);
    }
    return poll(fds,count,0);
}
static void verifyHideBeforeEntry(void){
    lease=[NSPipe pipe];hideReply=[NSPipe pipe];
    int fd=lease.fileHandleForReading.fileDescriptor;
    fcntl(fd,F_SETFL,O_NONBLOCK);
    CGPoint edge=CGPointMake(373,1940);
    assert(!enter(edge,-2,0)&&!remote);
    uint8_t release;
    assert(read(fd,&release,1)==1&&release==0);
    // A late acknowledgement from the failed crossing must not unlock the next one.
    assert(write(hideReply.fileHandleForWriting.fileDescriptor,&lastRequest,1)==1);
    assert(!enter(edge,-2,0)&&!remote);
    assert(read(fd,&release,1)==1&&release==0);
    acknowledge=true;
}
static void verifyPair(void){
    assert(safe());assert(passageCount==2);
    assert(passageFor(1)->side==3&&passageFor(2)->side==0&&!passageFor(3));
    assert(passages[preferred].side==0&&passageFor(1)->bounds.size.width==373);
}
static PadSample swipeSample(int n,float x,float y){
    PadSample p={.n=n};
    for(int i=0;i<n;i++)p.touches[i]=(PadContact){.x=x+i*.05,.y=y,.path=i+1,.state=4};
    return p;
}
static void verifyDesktopSwipe(void){
    for(int i=2;i<=4;i++){
        PadSwipe s={0};
        assert(!swipeStep(&s,swipeSample(i,.25,.2)));
        int half=swipeStep(&s,swipeSample(i,.40,.2));
        assert(half==(i>2?PadCenter+48:0));
        assert(swipeStep(&s,swipeSample(i,.40,.2))==half);
        assert(swipeStep(&s,swipeSample(i,.25,.2))==(i>2?PadCenter:0));
        assert(swipeStep(&s,swipeSample(0,0,0))==(i>2?PadEnd:0));
        assert(!swipeStep(&s,swipeSample(i,.65,.2)));
        assert(swipeStep(&s,swipeSample(i,.5,.2))==(i>2?PadCenter-48:0));
        assert(swipeStep(&s,swipeSample(0,0,0))==(i>2?PadEnd:0));
        assert(!swipeStep(&s,swipeSample(i,.45,.3)));
        assert(!swipeStep(&s,swipeSample(i,.43,.65)));
        assert(!swipeStep(&s,swipeSample(i,.2,.65)));
    }
}
static void verifySplitEdge(void){
    n=3;fakeVendor[3]=0x4567;fakeModel[3]=877;serial[3]=121207;
    rects[2].origin.x=251;
    rects[3]=CGRectMake(-1920,790,1920,1080);
    refreshExtension();
    assert(passageCount==2&&passageFor(1)->split&&passageFor(2)->split);
    assert(passageFor(1)->gap==0&&passageFor(2)->gap==251&&passageFor(2)->start==650);
    CGEventRef e=CGEventCreateMouseEvent(NULL,kCGEventMouseMoved,CGPointZero,0);
    CGEventSetFlags(e,0);
    for(int y=790;y<=1870;y++)for(int right=0;right<=1;right++){
        CGPoint p=CGPointMake(right?-0.015625:251,y);
        warped=CGPointZero;
        CGEventSetLocation(e,p);
        CGEventSetIntegerValueField(e,kCGMouseEventDeltaX,right?4:-4);
        crossExtension(NULL,kCGEventMouseMoved,e,NULL);
        if(y>=1440&&y<1870)p.x=right?254:-4;
        assert(CGPointEqualToPoint(CGEventGetLocation(e),p));
        assert(CGPointEqualToPoint(warped,y>=1440&&y<1870?p:CGPointZero));
    }
    // A local desktop does not tear down the virtual display. The same
    // motion must be native again as soon as the receiver stops renewing.
    for(int y=1000;y<=1640;y+=640){
        CGPoint entry=CGPointMake(y<1440?-4:251,y);
        CGEventSetLocation(e,entry);
        CGEventSetIntegerValueField(e,kCGMouseEventDeltaX,-4);
        localUntil=now()+1;
        assert(!crossExtension(NULL,kCGEventMouseMoved,e,NULL)&&remote);
        assert(CGPointEqualToPoint(pos,CGPointMake(1916,y-790)));
        CGEventRef excluded=CGEventCreateCopy(e);
        CGEventSetIntegerValueField(excluded,kCGEventSourceUserData,0x4352505402LL);
        assert(crossExtension(NULL,kCGEventMouseMoved,excluded,NULL)==excluded&&!remote);
        CFRelease(excluded);
        assert(!crossExtension(NULL,kCGEventMouseMoved,e,NULL)&&remote);
        localUntil=0;
        assert(crossExtension(NULL,kCGEventMouseMoved,e,NULL)==e&&!remote);
    }
    // Independent Windows uses the same segments, even after macOS
    // relocates the built-in panel when the virtual display goes away.
    n=2;rects[2].origin.x=373;passageCount=0;
    addFacing(1,rects[1],rects[3]);
    addFacing(2,CGRectMake(251,1440,1736,1133),rects[3]);
    finishPassages();
    for(int pro=0;pro<=1;pro++){
        pulse=now();cooldown=0;
        assert(enter(CGPointMake(pro?373:0,pro?1640:900),-4,0));
        assert(pos.y==(pro?850:110));
        pos=CGPointMake(1919,pro?110:850);
        CGEventSetIntegerValueField(e,kCGMouseEventDeltaX,1);
        CGEventSetIntegerValueField(e,kCGMouseEventDeltaY,0);
        handle(NULL,kCGEventMouseMoved,e,NULL);
        assert(!remote&&CGPointEqualToPoint(warped,CGPointMake(pro?18:391,pro?900:1640)));
        // The very next sample can continue inward or reverse across the edge.
        CGEventSetLocation(e,CGPointMake(warped.x+4,warped.y));
        CGEventSetIntegerValueField(e,kCGMouseEventDeltaX,4);
        assert(handle(NULL,kCGEventMouseMoved,e,NULL)==e&&!remote);
        CGEventSetLocation(e,CGPointMake(warped.x-18,warped.y));
        CGEventSetIntegerValueField(e,kCGMouseEventDeltaX,-24);
        assert(!handle(NULL,kCGEventMouseMoved,e,NULL)&&remote);
        leave();
    }
    CFRelease(e);
}
int main(){@autoreleasepool{
    verifyPair();
    current=*passageFor(2);remote=true;pos=CGPointMake(1919,1079);buttons=1;
    n=2;verifyPair();assert(!remote&&!buttons);
    n=1;ids[0]=2;assert(safe()&&passageCount==1&&passageFor(2)->side==0);
    ids[0]=1;assert(safe()&&passageCount==1&&passageFor(1)->side==3);
    n=3;verifyPair();
    rects[3].size.width=1160;verifyPair();
    n=2;verifyPair();
    for(int start=1;start<=2;start++)for(int end=1;end<=2;end++)for(int i=0;i<3;i++){
        pulse=now();remote=true;current=*passageFor(start);
        pos=CGPointMake(end==2?1919:i*959.5,end==1?0:i*539.5);
        CGEventRef e=CGEventCreateMouseEvent(NULL,kCGEventMouseMoved,CGPointMake(0,200),0);
        CGEventSetIntegerValueField(e,kCGMouseEventDeltaX,end==2?1:0);
        CGEventSetIntegerValueField(e,kCGMouseEventDeltaY,end==1?-1:0);
        assert(handle(NULL,kCGEventMouseMoved,e,NULL)==NULL);
        assert(!remote&&current.display==end&&CGRectContainsPoint(current.bounds,warped)); CFRelease(e);
    }
    assert(!enter(CGPointMake(2559,720),1,0));
    assert(!enter(CGPointMake(1500,1439),0,1));
    verifyHideBeforeEntry();
    assert(enter(CGPointMake(373,1940),-2,0));leave();
    assert(enter(CGPointMake(188,1439),0,2));leave();
    pulse=now();cooldown=0;localActivity=false;
    for(int step=0;step<3;step++){
        CGEventRef scoped=CGEventCreateMouseEvent(NULL,kCGEventMouseMoved,CGPointMake(373,1940),0);
        CGEventSetFlags(scoped,0);
        CGEventSetIntegerValueField(scoped,kCGMouseEventDeltaX,-4);
        CGEventSetIntegerValueField(scoped,kCGEventSourceUserData,step==1?0x4352505403LL:0x4352505402LL);
        CGEventRef result=handle(NULL,kCGEventMouseMoved,scoped,NULL);
        assert(result==(step==0?scoped:NULL)&&remote==(step==1));
        if(step==0)assert(localActivity);
        CFRelease(scoped);
    }
    for(int i=0;i<3;i++){
        pulse=now();remote=true;buttons=1;escapePressed=controlPressed=i==0;
        if(i==1)pulse-=2;
        CGEventRef e=CGEventCreateMouseEvent(NULL,kCGEventMouseMoved,CGPointMake(0,200),0);
        if(i==2){
            buttons=0;
            CGEventSetIntegerValueField(e,kCGMouseEventDeltaX,1);
            CGEventSetIntegerValueField(e,kCGMouseEventDeltaY,-1);
            pos=CGPointMake(1919,0);
        }
        handle(NULL,kCGEventMouseMoved,e,NULL);
        assert(!remote&&!buttons);CFRelease(e);
    }
    pulse=now();remote=true;buttons=0;controlPressed=true;escapePressed=false;
    CGEventRef z=CGEventCreateKeyboardEvent(NULL,6,true);
    CGEventSetFlags(z,kCGEventFlagMaskControl);
    // A connected Mac extension alone must never intercept a Mac screenshot.
    extensionID=3;localUntil=now()+1;
    assert(crossExtension(NULL,kCGEventKeyDown,z,NULL)==z);
    captureEnabled=true;remote=false;
    assert(crossExtension(NULL,kCGEventKeyDown,z,NULL)==z);
    remote=true;localUntil=now()-1;
    assert(crossExtension(NULL,kCGEventKeyDown,z,NULL)==z);
    localUntil=now()+1;
    assert(crossExtension(NULL,kCGEventKeyDown,z,NULL)==NULL&&captureKeyDown);
    CGEventSetIntegerValueField(z,kCGKeyboardEventAutorepeat,1);
    assert(crossExtension(NULL,kCGEventKeyDown,z,NULL)==NULL);
    assert(crossExtension(NULL,kCGEventKeyUp,z,NULL)==NULL&&!captureKeyDown);
    CGEventSetIntegerValueField(z,kCGKeyboardEventAutorepeat,0);
    extensionID=0;localUntil=0;captureEnabled=false;
    assert(!returnChord()&&remoteKey(NULL,kCGEventKeyDown,z,NULL)==NULL&&remote&&captureKeyDown);
    CGEventSetIntegerValueField(z,kCGKeyboardEventAutorepeat,1);
    assert(remoteKey(NULL,kCGEventKeyDown,z,NULL)==NULL&&remote);
    CGEventSetFlags(z,0);
    assert(remoteKey(NULL,kCGEventKeyUp,z,NULL)==NULL&&!captureKeyDown);
    CGEventSetIntegerValueField(z,kCGKeyboardEventAutorepeat,0);
    CGEventSetFlags(z,kCGEventFlagMaskCommand);
    assert(remoteKey(NULL,kCGEventKeyDown,z,NULL)==z);
    // A pointer alone must not redirect a normal paste. Only a matching
    // image acknowledgement can grant it, and repeats must be swallowed.
    CGEventSetIntegerValueField(z,kCGKeyboardEventKeycode,9);
    assert(remoteKey(NULL,kCGEventKeyDown,z,NULL)==z);
    uint32_t version=(uint32_t)NSPasteboard.generalPasteboard.changeCount;
    command([NSString stringWithFormat:@"image %u",version+1]);
    assert(remoteKey(NULL,kCGEventKeyDown,z,NULL)==z);
    if(version){
        command([NSString stringWithFormat:@"image %u",version]);
        assert(remoteKey(NULL,kCGEventKeyDown,z,NULL)==NULL&&pasteKeyDown);
        CGEventSetIntegerValueField(z,kCGKeyboardEventAutorepeat,1);
        assert(remoteKey(NULL,kCGEventKeyDown,z,NULL)==NULL);
        command(@"image 0");
        assert(remoteKey(NULL,kCGEventKeyUp,z,NULL)==NULL&&!pasteKeyDown);
        CGEventSetIntegerValueField(z,kCGKeyboardEventAutorepeat,0);
        assert(remoteKey(NULL,kCGEventKeyDown,z,NULL)==z);
    }
    CGEventSetIntegerValueField(z,kCGKeyboardEventKeycode,6);
    CGEventSetFlags(z,kCGEventFlagMaskControl|kCGEventFlagMaskShift);
    assert(remoteKey(NULL,kCGEventKeyDown,z,NULL)==z);
    CGEventSetFlags(z,kCGEventFlagMaskControl);
    mini=true;
    CGEventSetIntegerValueField(z,kCGKeyboardEventKeycode,59);
    assert(remoteKey(NULL,kCGEventFlagsChanged,z,NULL)==NULL&&remote);
    CGEventSetIntegerValueField(z,kCGKeyboardEventKeycode,6);
    assert(remoteKey(NULL,kCGEventKeyDown,z,NULL)==NULL&&remote&&!captureKeyDown);
    CGEventSetIntegerValueField(z,kCGKeyboardEventKeycode,53);
    assert(remoteKey(NULL,kCGEventKeyDown,z,NULL)==NULL&&!remote);
    assert(remoteKey(NULL,kCGEventKeyDown,z,NULL)==z);
    CFRelease(z);controlPressed=mini=false;
    verifyDesktopSwipe();
    verifySplitEdge();
    printf("PASS desktop swipes, hide before handoff, split edge in both modes, profiles, change during capture, both entries, 12 return paths, native seam, Ctrl+Z, image paste, Ctrl+Esc, timeout and corner\n");
}}
