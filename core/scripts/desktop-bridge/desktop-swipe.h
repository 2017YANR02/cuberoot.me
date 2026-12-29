// Only the extended Windows display needs this bridge. macOS resolves its
// normal desktop swipes locally and doesn't send them as scroll-wheel deltas.
// Read the contact frames passively; never synthesize clicks or seize the pad.
typedef struct {
    int frame;
    double time;
    int path,state,finger,hand;
    float x,y,vx,vy,pressure;
    int reserved;
    float angle,major,minor,absolute[4];
    int padding[2];
    float density;
} PadContact;
_Static_assert(sizeof(PadContact)==96,"MultitouchSupport contact ABI");
typedef struct {
    int n;
    PadContact touches[4];
} PadSample;
// The SSH pipe carries only horizontal displacement, never raw finger data.
// 1..241 is ±54 mm at 0.45 mm per step. Keep gesture state through a pause.
enum { PadCenter=121,PadBegin=250,PadEnd=251,PadCancel=252 };
typedef struct {
    PadSample start;
    float base;
    int position;
    bool moving,blocked;
} PadSwipe;
static int swipeStep(PadSwipe *s,PadSample frame){
    if(frame.n<3||frame.n>4){
        int end=s->moving?(frame.n>4?PadCancel:PadEnd):0;
        *s=(PadSwipe){.blocked=frame.n>4};
        return end;
    }
    if(s->blocked)return 0;
    if(s->start.n!=frame.n){
        s->base=s->moving?(s->position-PadCenter):0;
        s->start=frame;
        return 0;
    }
    float dx=0,dy=0,minX=1,maxX=-1;
    for(int i=0;i<frame.n;i++){
        PadContact p=frame.touches[i];
        int j=0;
        while(j<frame.n&&s->start.touches[j].path!=p.path)j++;
        if(j==frame.n){s->start.n=0;return 0;}
        float x=p.x-s->start.touches[j].x;
        minX=MIN(minX,x);maxX=MAX(maxX,x);
        dx+=x;dy+=fabsf(p.y-s->start.touches[j].y);
    }
    if(!s->moving){
        if(dy>.03*frame.n&&dy>fabsf(dx))s->blocked=true;
        if(s->blocked||fabsf(dx)<.016*frame.n||fabsf(dx)<1.35*dy||(minX<.005&&maxX>-.005))return 0;
    }
    int pos=PadCenter+(int)lroundf(s->base+dx/frame.n*320);
    s->moving=true;
    s->position=MAX(1,MIN(241,pos));
    return s->position;
}
static bool overWindows(void){
    if(!extensionID||!CGRectEqualToRect(CGDisplayBounds(extensionID),extensionBounds)||
        CGEventSourceButtonState(kCGEventSourceStateCombinedSessionState,kCGMouseButtonLeft)||
        CGEventSourceButtonState(kCGEventSourceStateCombinedSessionState,kCGMouseButtonRight))return false;
    CGEventRef e=CGEventCreate(NULL);
    if(!e)return false;
    CGPoint p=CGEventGetLocation(e);
    CFRelease(e);
    return CGRectContainsPoint(extensionBounds,p);
}
static NSTask *swipeLink;
static NSPipe *swipeInput,*swipeAck;
static bool readyForSwipe;
static double lastLaunch,lastSample,lastSent;
static PadSwipe gesture;
static void *owner;
static bool sendSwipe(uint8_t code){
    if(!readyForSwipe)return false;
    if(write(swipeInput.fileHandleForWriting.fileDescriptor,&code,1)==1){
        lastSent=now();
        return true;
    }
    readyForSwipe=false;
    if(swipeLink.running)[swipeLink terminate];
    return false;
}
static void cancelSwipe(void){
    if(gesture.moving)sendSwipe(PadCancel);
    gesture=(PadSwipe){.blocked=true};
}
static void pollSwipe(void){
    if(!extensionID){
        if(gesture.moving)cancelSwipe();
        owner=NULL;
        return;
    }
    if(!swipeLink.running){
        readyForSwipe=false;
        if(gesture.moving)cancelSwipe();
        if(now()-lastLaunch<3)return;
        lastLaunch=now();
        swipeInput=[NSPipe pipe];swipeAck=[NSPipe pipe];
        fcntl(swipeInput.fileHandleForWriting.fileDescriptor,F_SETFL,O_NONBLOCK);
        fcntl(swipeAck.fileHandleForReading.fileDescriptor,F_SETFL,O_NONBLOCK);
        swipeLink=[NSTask new];
        swipeLink.executableURL=[NSURL fileURLWithPath:@"/usr/bin/ssh"];
        swipeLink.arguments=@[@"-T",@"-oBatchMode=yes",@"-oConnectTimeout=3",@"-oServerAliveInterval=3",
            @"-oServerAliveCountMax=1",@"win",@"%LOCALAPPDATA%\\CubeRootCross\\CubeRootCross.exe swipe"];
        swipeLink.standardInput=swipeInput;
        swipeLink.standardOutput=swipeAck;
        swipeLink.standardError=NSFileHandle.fileHandleWithNullDevice;
        if(![swipeLink launchAndReturnError:nil])swipeLink=nil;
    }else if(!readyForSwipe){
        uint8_t ack;
        if(read(swipeAck.fileHandleForReading.fileDescriptor,&ack,1)==1&&ack==1)readyForSwipe=true;
        else if(now()-lastLaunch>8)[swipeLink terminate];
    }else if(gesture.moving){
        if(!overWindows()||now()-lastSample>12){cancelSwipe();owner=NULL;}
        else if(now()-lastSent>.06)sendSwipe(gesture.position);
    }
}
static void handlePad(void *device,PadSample sample){
    if(owner!=device){
        if(sample.n<3||owner)return;
        owner=device;gesture=(PadSwipe){0};
    }
    lastSample=now();
    if(sample.n<3)owner=NULL;
    // Do not commit a late lift after the cursor has left the extension.
    if(!gesture.blocked&&(!readyForSwipe||!overWindows()))cancelSwipe();
    bool wasMoving=gesture.moving;
    int old=gesture.position,code=swipeStep(&gesture,sample);
    if(!code)return;
    if(!wasMoving&&!sendSwipe(PadBegin)){cancelSwipe();return;}
    if(code!=old)sendSwipe(code);
}
static void padFrame(void *device,const PadContact *contacts,size_t count,double timestamp,size_t frame){
    if(count>16||(!contacts&&count))return;
    PadSample sample={0};
    for(size_t i=0;i<count;i++){
        PadContact p=contacts[i];
        if(p.state!=3&&p.state!=4)continue;
        if(!(p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1))return;
        if(sample.n<4)sample.touches[sample.n]=p;
        sample.n++;
    }
    // Skip ordinary mouse / one- and two-finger traffic after lift-off.
    static _Thread_local bool tracking;
    if(!tracking&&sample.n<3)return;
    tracking=sample.n>0;
    // Keep the device callback off the UI and network paths.
    dispatch_async(dispatch_get_main_queue(),^{
        handlePad(device,sample);
    });
}
static void watchWindowsSwipes(void){
    void *lib=dlopen("/System/Library/PrivateFrameworks/MultitouchSupport.framework/MultitouchSupport",RTLD_LAZY);
    if(!lib)return;
    CFArrayRef (*list)(void)=dlsym(lib,"MTDeviceCreateList");
    void (*observe)(void *,typeof(&padFrame))=dlsym(lib,"MTRegisterContactFrameCallback");
    int (*start)(void *,int)=dlsym(lib,"MTDeviceStart");
    if(!list||!observe||!start)return;
    static NSArray *devices;
    devices=CFBridgingRelease(list());
    int active=0;
    for(id device in devices){
        void *pad=(__bridge void *)device;
        observe(pad,padFrame);
        if(start(pad,0)==0)active++;
    }
    if(!active)return;
    signal(SIGPIPE,SIG_IGN);
    pollSwipe();
    [NSTimer scheduledTimerWithTimeInterval:.08 repeats:YES block:^(NSTimer *timer){
        @autoreleasepool{pollSwipe();}
    }];
}
