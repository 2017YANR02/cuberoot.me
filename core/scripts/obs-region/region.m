// Native OBS 33 module. Small ABI subset from the matching libobs and frontend headers.
// The frontend owns recording, audio, encoder, output and file finalization.
#import <AppKit/AppKit.h>
#import <CoreGraphics/CoreGraphics.h>
#include <stdbool.h>
#import <Carbon/Carbon.h>
typedef struct {
    const char *graphics;
    uint32_t fpsNum,fpsDen,baseW,baseH,outW,outH,format,adapter;
    bool gpu;
    uint32_t color,range,scale;
} VideoInfo;
typedef struct {int left,top,right,bottom;} Crop;
extern uint32_t obs_get_version(void);
extern void blog(int,const char *,...);
extern bool obs_video_active(void), obs_frontend_recording_active(void), obs_frontend_streaming_active(void);
extern bool obs_frontend_replay_buffer_active(void), obs_frontend_virtualcam_active(void);
extern void obs_frontend_add_event_callback(void (*)(int,void *),void *);
extern void obs_frontend_add_tools_menu_item(const char *,void (*)(void *),void *);
extern void obs_frontend_recording_start(void), obs_frontend_recording_stop(void);
extern void *obs_frontend_get_profile_config(void);
extern const char *config_get_string(void *,const char *,const char *);
extern void *obs_data_create_from_json(const char *), *obs_data_get_array(void *,const char *);
extern void obs_frontend_defer_save_begin(void), obs_frontend_defer_save_end(void), obs_frontend_save(void);
extern bool obs_get_video_info(VideoInfo *);
extern int obs_reset_video(VideoInfo *);
extern void *obs_get_output_source(uint32_t);
extern void obs_set_output_source(uint32_t,void *);
extern void *obs_scene_create_private(const char *), *obs_scene_get_source(void *), *obs_scene_add(void *,void *);
extern void obs_scene_release(void *), obs_sceneitem_set_crop(void *,const Crop *);
extern void *obs_source_create_private(const char *,const char *,void *);
extern const char *obs_source_get_id(void *);
extern bool obs_source_muted(void *);
extern void obs_source_set_muted(void *,bool),obs_source_set_audio_mixers(void *,uint32_t);
extern uint32_t obs_source_get_audio_mixers(void *);
extern int obs_source_get_monitoring_type(void *);
extern float obs_source_get_volume(void *);
extern void obs_source_release(void *), obs_source_inc_showing(void *), obs_source_dec_showing(void *);
extern uint32_t obs_source_get_width(void *), obs_source_get_height(void *);
extern void *obs_data_create(void), *obs_data_array_create(void), *obs_data_array_item(void *,size_t);
extern void obs_data_release(void *), obs_data_array_release(void *), obs_data_set_string(void *,const char *,const char *);
extern size_t obs_data_array_count(void *), obs_data_array_push_back(void *,void *);
extern bool obs_data_get_bool(void *,const char *);
extern const char *obs_data_get_string(void *,const char *);
extern void obs_enum_hotkeys(bool (*)(void *,size_t,void *),void *);
extern const char *obs_hotkey_get_name(void *);
extern size_t obs_hotkey_register_frontend(const char *,const char *,void (*)(void *,size_t,void *,bool),void *);
extern void *obs_hotkey_save(size_t);
extern void obs_hotkey_load(size_t,void *);
enum { RecordingStopped=7, Exit=17, FinishedLoading=26, ScriptingShutdown=36 };
static void *scene,*source,*original;
static VideoInfo previous;
static BOOL resized,prepared,closing;
static NSUInteger generation;
static NSMutableArray<NSPanel *> *panels;
static NSRunningApplication *front;
static id keys;
static size_t startKey=SIZE_MAX,regionKey=SIZE_MAX;
static void *originalKeys;
// The region scene has its own screen_capture source. Global OBS inputs
// remain connected across the scene swap and must be restored after each take.
static BOOL useMic, useDesktop;
static NSString *textForUI(NSString *zh,NSString *en){
    return [NSLocale.preferredLanguages.firstObject hasPrefix:@"zh"]?zh:en;
}
typedef struct {void *src; bool wasMuted; bool appliedMute;} AudioOverride;
static AudioOverride overrides[6];
static void restoreAudio(void){
    for(int i=0;i<6;i++){
        AudioOverride *o=&overrides[i];
        if(!o->src)continue;
        if(obs_source_muted(o->src)==o->appliedMute)
            obs_source_set_muted(o->src,o->wasMuted);
        obs_source_release(o->src);
        *o=(AudioOverride){0};
    }
}
static BOOL isMic(void *src){
    const char *kind=obs_source_get_id(src);
    return kind && !strcmp(kind,"coreaudio_input_capture");
}
static BOOL hasMic(void){
    for(int i=1;i<=6;i++){
        void *src=obs_get_output_source(i);
        if(!src)continue;
        BOOL mic=isMic(src);
        obs_source_release(src);
        if(mic)return YES;
    }
    return NO;
}
static NSString *routeAudio(void){
    BOOL found=NO;
    // Silence desktop audio at the actual cropped source, independent of the
    // visible screen source in the user's original OBS scene.
    obs_source_set_muted(source,!useDesktop);
    if(!useDesktop)obs_source_set_audio_mixers(source,0);
    if(useDesktop && !(obs_source_get_audio_mixers(source)&1))
        obs_source_set_audio_mixers(source,obs_source_get_audio_mixers(source)|1);
    if(useDesktop && !(obs_source_get_audio_mixers(source)&1))
        return textForUI(@"无法接入桌面音频。请检查 OBS 的屏幕采集权限，或关闭桌面音频后再录制。",
                         @"Desktop audio unavailable. Check screen capture access or turn desktop audio off.");
    for(int i=1;i<=6;i++){
        void *src=obs_get_output_source(i);
        if(!src)continue;
        BOOL mic=isMic(src);
        bool muted=obs_source_muted(src);
        // Use the first configured global mic. Never unmute other inputs.
        bool next=mic ? (!useMic || (found && muted)) : (!useDesktop || muted);
        if(mic && !found && useMic && (obs_source_get_volume(src)<=0 ||
           !(obs_source_get_audio_mixers(src)&1) || obs_source_get_monitoring_type(src)==1)){
            obs_source_release(src);
            return textForUI(@"请检查 OBS 的麦克风音量和音轨 1，或关闭麦克风后再录制。",
                             @"Check microphone volume and track 1 in OBS or turn the microphone off.");
        }
        if(mic)found=YES;
        if(next!=muted){
            overrides[i-1]=(AudioOverride){src,muted,next};
            obs_source_set_muted(src,next);
        }else obs_source_release(src);
    }
    if(useMic&&!found)return textForUI(@"请在 OBS 的音频设置中添加麦克风，或关闭麦克风后再录制。",
                                       @"Add a microphone in OBS audio settings or turn the microphone off.");
    blog(300,"[CubeRoot] Region audio mic=%d desktop=%d",(int)useMic,(int)useDesktop);
    return nil;
}
static BOOL busy(void) {
    return obs_video_active() || obs_frontend_recording_active() || obs_frontend_streaming_active()
        || obs_frontend_replay_buffer_active() || obs_frontend_virtualcam_active();
}
static void dismiss(void) {
    if(keys){[NSEvent removeMonitor:keys];keys=nil;}
    for(NSPanel *panel in panels)[panel orderOut:nil];
    panels=nil;
    if(front && front.processIdentifier!=getpid()) [front activateWithOptions:0];
    front=nil;
}
static void restore(void) {
    if(!source)return;
    if(!closing && busy()){
        NSUInteger token=generation;
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,150*NSEC_PER_MSEC),dispatch_get_main_queue(),^{
            if(!closing && token==generation)restore();
        });
        return;
    }
    generation++;
    restoreAudio();
    if(original && prepared)obs_set_output_source(0,original);
    if(resized && !busy() && obs_reset_video(&previous)!=0)blog(100,"[CubeRoot] Could not restore canvas");
    if(original)obs_source_release(original);
    if(scene)obs_scene_release(scene);
    obs_source_dec_showing(source);
    obs_source_release(source);
    original=scene=source=NULL;
    if(resized && !closing){
        obs_frontend_defer_save_end();
        obs_frontend_save();
    }
    resized=prepared=NO;
    blog(300,"[CubeRoot] Region cleared");
}
static void fail(const char *why) {
    blog(200,"[CubeRoot] %s",why);
    restore();
    NSBeep();
}
// OBS suppresses most frontend events during deferred saving. Observe the
// entire recording, including a stop from the standard OBS controls.
static void watchRecording(NSUInteger token,double startupDeadline,BOOL started) {
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,150*NSEC_PER_MSEC),dispatch_get_main_queue(),^{
        if(closing || token!=generation || !source)return;
        BOOL active=obs_frontend_recording_active();
        if(!active && (started || NSProcessInfo.processInfo.systemUptime>=startupDeadline)){
            restore();
            return;
        }
        watchRecording(token,startupDeadline,started||active);
    });
}
static void prepare(CGDirectDisplayID display,NSRect area,NSUInteger token,int tries) {
    if(closing || generation!=token || !source)return;
    if(busy() || !CGDisplayIsActive(display)){fail("Output already active or display disconnected");return;}
    int w=obs_source_get_width(source), h=obs_source_get_height(source);
    if((!w || !h) && tries>0){
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,50*NSEC_PER_MSEC),dispatch_get_main_queue(),^{
            prepare(display,area,token,tries-1);
        });
        return;
    }
    int x=ceil(area.origin.x*w-1e-6), y=ceil(area.origin.y*h-1e-6);
    int width=((int)floor(NSMaxX(area)*w+1e-6)-x)&~3, height=((int)floor(NSMaxY(area)*h+1e-6)-y)&~1;
    if(width<32||height<32||x<0||y<0||x+width>w||y+height>h){fail("Invalid region or no screen frames");return;}
    if(!obs_get_video_info(&previous) || !(original=obs_get_output_source(0))){fail("Missing canvas");return;}
    VideoInfo next=previous;
    next.baseW=next.outW=width;
    next.baseH=next.outH=height;
    // Never persist temporary canvas dimensions or the private source to the scene collection.
    obs_frontend_defer_save_begin();
    resized=YES;
    if(obs_reset_video(&next)!=0){fail("Cannot set recording size");return;}
    scene=obs_scene_create_private("CubeRoot Region");
    void *item=scene?obs_scene_add(scene,source):NULL;
    if(!item){fail("Cannot prepare region scene");return;}
    Crop crop={x,y,w-x-width,h-y-height};
    obs_sceneitem_set_crop(item,&crop);
    NSString *issue=routeAudio();
    if(issue){
        restore();
        NSAlert *alert=[NSAlert new];
        alert.messageText=textForUI(@"无法按所选音频录制",@"Audio unavailable");
        alert.informativeText=issue;
        [alert runModal];
        return;
    }
    obs_set_output_source(0,obs_scene_get_source(scene));
    prepared=YES;
    blog(300,"[CubeRoot] Region %dx%d from %dx%d",width,height,w,h);
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,130*NSEC_PER_MSEC),dispatch_get_main_queue(),^{
        if(closing || token!=generation)return;
        if(busy() || !CGDisplayIsActive(display)){fail("Display or output changed");return;}
        obs_frontend_recording_start();
        watchRecording(token,NSProcessInfo.processInfo.systemUptime+4,NO);
    });
}
static void record(CGDirectDisplayID display, NSRect area) {
    if(closing||source||busy()||!CGDisplayIsActive(display))return;
    CFUUIDRef u=CGDisplayCreateUUIDFromDisplayID(display);
    if(!u)return;
    NSString *uuid=CFBridgingRelease(CFUUIDCreateString(NULL,u));
    CFRelease(u);
    void *data=obs_data_create();
    obs_data_set_string(data,"display_uuid",uuid.UTF8String);
    source=obs_source_create_private("screen_capture","CubeRoot Region Screen",data);
    obs_data_release(data);
    if(!source){fail("macOS screen capture unavailable");return;}
    obs_source_inc_showing(source);
    prepare(display,area,++generation,60);
}
@interface CubeRootAreaPanel : NSPanel
@end
@implementation CubeRootAreaPanel
-(BOOL)canBecomeKeyWindow{return YES;}
-(void)cancelOperation:(id)sender{dismiss();}
@end
@interface CubeRootAreaView : NSView
@property(strong) NSSwitch *mic,*desktop;
@property(strong) NSStackView *bar;
-(void)installBar;
@property NSPoint anchor;
@property NSRect selection;
@property BOOL dragging;
@property CGDirectDisplayID displayID;
@end
@implementation CubeRootAreaView
-(NSSwitch *)audioSwitch:(NSString *)name value:(BOOL)on {
    NSSwitch *toggle=[NSSwitch new];
    toggle.controlSize=NSControlSizeSmall;
    [toggle setAccessibilityLabel:name];
    toggle.target=self;toggle.action=@selector(changeAudio:);
    toggle.state=on?NSControlStateValueOn:NSControlStateValueOff;
    [toggle sizeToFit];
    return toggle;
}
-(void)changeAudio:(NSSwitch *)sender {
    if(sender==self.mic)useMic=sender.state==NSControlStateValueOn;
    else if(sender==self.desktop)useDesktop=sender.state==NSControlStateValueOn;
    for(NSPanel *panel in panels){
        CubeRootAreaView *view=(CubeRootAreaView *)panel.contentView;
        view.mic.state=useMic?NSControlStateValueOn:NSControlStateValueOff;
        view.desktop.state=useDesktop?NSControlStateValueOn:NSControlStateValueOff;
    }
}
-(NSTextField *)caption:(NSString *)string {
    NSTextField *label=[NSTextField labelWithString:string];
    label.font=[NSFont systemFontOfSize:13 weight:NSFontWeightMedium];
    label.textColor=NSColor.whiteColor;
    [label sizeToFit];
    return label;
}
-(void)installBar {
    NSString *micName=textForUI(@"麦克风",@"Microphone");
    NSString *deskName=textForUI(@"桌面音频",@"Desktop audio");
    self.mic=[self audioSwitch:micName value:useMic];
    self.desktop=[self audioSwitch:deskName value:useDesktop];
    if(!useMic){
        self.mic.enabled=NO;
        micName=textForUI(@"麦克风未配置",@"No microphone");
    }
    NSTextField *hint=[self caption:textForUI(@"拖动框选   ·   Esc 取消",@"Drag to select   ·   Esc to cancel")];
    hint.textColor=[NSColor colorWithWhite:1 alpha:.75];
    NSStackView *stack=[NSStackView stackViewWithViews:@[hint,[self caption:micName],self.mic,[self caption:deskName],self.desktop]];
    stack.orientation=NSUserInterfaceLayoutOrientationHorizontal;
    stack.alignment=NSLayoutAttributeCenterY;
    stack.spacing=8;
    [stack setCustomSpacing:24 afterView:hint];
    [stack setCustomSpacing:20 afterView:self.mic];
    stack.edgeInsets=NSEdgeInsetsMake(10,16,10,16);
    stack.appearance=[NSAppearance appearanceNamed:NSAppearanceNameDarkAqua];
    stack.wantsLayer=YES;
    stack.layer.backgroundColor=[NSColor colorWithWhite:.09 alpha:.94].CGColor;
    stack.layer.cornerRadius=12;
    self.bar=stack;
    [self addSubview:stack];
    stack.translatesAutoresizingMaskIntoConstraints=NO;
    [NSLayoutConstraint activateConstraints:@[
        [stack.centerXAnchor constraintEqualToAnchor:self.centerXAnchor],
        [stack.topAnchor constraintEqualToAnchor:self.topAnchor constant:52]
    ]];
}
-(BOOL)acceptsFirstMouse:(NSEvent *)event{return YES;}
-(BOOL)acceptsFirstResponder{return YES;}
-(void)resetCursorRects{
    [self addCursorRect:self.bounds cursor:NSCursor.crosshairCursor];
    if(!self.bar.hidden)[self addCursorRect:self.bar.frame cursor:NSCursor.arrowCursor];
}
-(void)mouseDown:(NSEvent *)event {
    self.anchor=[self convertPoint:event.locationInWindow fromView:nil];
    self.dragging=YES;
    self.bar.hidden=YES;
    self.selection=NSZeroRect;
    [self setNeedsDisplay:YES];
}
-(void)mouseDragged:(NSEvent *)event {
    if(!self.dragging)return;
    NSPoint a=self.anchor, b=[self convertPoint:event.locationInWindow fromView:nil];
    self.selection=NSIntersectionRect(self.bounds,NSMakeRect(MIN(a.x,b.x),MIN(a.y,b.y),fabs(b.x-a.x),fabs(b.y-a.y)));
    [self setNeedsDisplay:YES];
}
-(void)mouseUp:(NSEvent *)event {
    if(!self.dragging)return;
    [self mouseDragged:event];
    self.dragging=NO;
    NSRect r=self.selection,b=self.bounds;
    if(r.size.width<32 || r.size.height<32){self.bar.hidden=NO;self.selection=NSZeroRect;[self setNeedsDisplay:YES];return;}
    NSRect area=NSMakeRect(r.origin.x/b.size.width,1-NSMaxY(r)/b.size.height,r.size.width/b.size.width,r.size.height/b.size.height);
    CGDirectDisplayID display=self.displayID;
    dismiss();
    dispatch_async(dispatch_get_main_queue(),^{record(display,area);});
}
-(void)rightMouseDown:(NSEvent *)event{dismiss();}
-(void)drawRect:(NSRect)dirty {
    [[NSColor colorWithWhite:0 alpha:.38]setFill];
    NSRectFillUsingOperation(self.bounds,NSCompositingOperationCopy);
    NSRect r=self.selection;
    if(NSIsEmptyRect(r))return;
    NSString *label;
    NSPoint pos=NSMakePoint(NSMidX(self.bounds),NSMaxY(self.bounds)-76);
    {
        [[NSColor colorWithWhite:0 alpha:.002]setFill];
        NSRectFillUsingOperation(r,NSCompositingOperationCopy);
        [NSColor.whiteColor setStroke];NSFrameRectWithWidth(r,1.5);
        NSRect px=[self convertRectToBacking:r];
        label=[NSString stringWithFormat:@"%d × %d    ·    松开开始录制",((int)px.size.width)&~3,((int)px.size.height)&~1];
        pos=NSMakePoint(NSMidX(r),NSMaxY(r)+14);
    }
    NSDictionary *attrs=@{NSFontAttributeName:[NSFont systemFontOfSize:14 weight:NSFontWeightSemibold],NSForegroundColorAttributeName:NSColor.whiteColor};
    NSSize size=[label sizeWithAttributes:attrs];
    pos.x=MAX(20,MIN(self.bounds.size.width-size.width-20,pos.x-size.width/2));
    pos.y=MIN(self.bounds.size.height-size.height-18,pos.y);
    [[NSColor colorWithWhite:0.09 alpha:.89]setFill];
    [[NSBezierPath bezierPathWithRoundedRect:NSInsetRect((NSRect){pos,size},-14,-8) xRadius:10 yRadius:10]fill];
    [label drawAtPoint:pos withAttributes:attrs];
}
@end
static void selectRegion(void *unused){
    dispatch_async(dispatch_get_main_queue(),^{
        if(closing || panels || source || busy())return;
        useMic=hasMic();useDesktop=YES;
        front=NSWorkspace.sharedWorkspace.frontmostApplication;
        panels=[NSMutableArray array];
        for(NSScreen *screen in NSScreen.screens){
            NSPanel *p=[[CubeRootAreaPanel alloc] initWithContentRect:screen.frame styleMask:NSWindowStyleMaskBorderless|NSWindowStyleMaskNonactivatingPanel backing:NSBackingStoreBuffered defer:NO];
            p.title=@"CubeRoot 区域录屏";
            p.releasedWhenClosed=NO;
            p.backgroundColor=NSColor.clearColor;
            p.opaque=NO;p.hasShadow=NO;p.hidesOnDeactivate=NO;
            p.level=NSScreenSaverWindowLevel;
            p.collectionBehavior=NSWindowCollectionBehaviorCanJoinAllSpaces|NSWindowCollectionBehaviorFullScreenAuxiliary;
            CubeRootAreaView *view=[[CubeRootAreaView alloc]initWithFrame:p.contentView.bounds];
            view.displayID=[screen.deviceDescription[@"NSScreenNumber"] unsignedIntValue];
            p.contentView=view;
            [view installBar];
            [panels addObject:p];
            [p orderFrontRegardless];
            [p makeFirstResponder:view];
            if(NSPointInRect(NSEvent.mouseLocation,screen.frame))[p makeKeyWindow];
        }
        keys=[NSEvent addLocalMonitorForEventsMatchingMask:NSEventMaskKeyDown handler:^NSEvent *(NSEvent *e){
            if(e.keyCode==53){dismiss();return nil;}return e;
        }];
        blog(300,"[CubeRoot] Select a region");
    });
}
// Only a fresh launch from our shortcut may request a selection. An ordinary
// launch, a later restart or a restored OBS session must never start recording.
static BOOL coldSelection;
static void hotkey(void *data,size_t id,void *key,bool pressed){
    if(!pressed)return;
    dispatch_async(dispatch_get_main_queue(),^{
        static double lastPress;
        double time=NSProcessInfo.processInfo.systemUptime;
        if(closing||panels||coldSelection||time-lastPress<.25)return;
        lastPress=time;
        if(source){
            if(prepared && obs_frontend_recording_active()){
                blog(300,"[CubeRoot] Stop region recording");
                obs_frontend_recording_stop();
            }
            return;
        }
        selectRegion(NULL);
    });
}
// OBS's background binding observes the key without consuming the text input.
// Reserve exactly Option-Z while it is bound to this plugin. Route both reports
// through one action (the native OBS binding can still fire on key-down).
static EventHotKeyRef systemShortcut;
static EventHandlerRef shortcutHandler;
static NSTimer *shortcutTimer;
static BOOL shortcutDown;
static OSStatus systemKey(EventHandlerCallRef next,EventRef e,void *context){
    EventHotKeyID key;
    if(GetEventParameter(e,kEventParamDirectObject,typeEventHotKeyID,NULL,sizeof(key),NULL,&key)!=noErr||
       key.signature!='CRrg'||key.id!=1)return eventNotHandledErr;
    if(GetEventKind(e)==kEventHotKeyReleased){shortcutDown=NO;return noErr;}
    if(!shortcutDown&&systemShortcut)hotkey(NULL,regionKey,NULL,true);
    shortcutDown=YES;
    return noErr;
}
static void refreshShortcut(void){
    if(closing||!shortcutHandler)return;
    void *bindings=obs_hotkey_save(regionKey);
    BOOL match=NO;
    for(size_t i=0;bindings&&i<obs_data_array_count(bindings);i++){
        void *key=obs_data_array_item(bindings,i);
        match=obs_data_get_bool(key,"alt")&&!obs_data_get_bool(key,"control")&&
              !obs_data_get_bool(key,"shift")&&!obs_data_get_bool(key,"command")&&
              strcmp(obs_data_get_string(key,"key"),"OBS_KEY_Z")==0;
        obs_data_release(key);
        if(match)break;
    }
    if(bindings)obs_data_array_release(bindings);
    if(!match&&systemShortcut){
        UnregisterEventHotKey(systemShortcut);systemShortcut=NULL;shortcutDown=NO;
    }else if(match&&!systemShortcut){
        EventHotKeyID key={'CRrg',1};
        OSStatus err=RegisterEventHotKey(kVK_ANSI_Z,optionKey,key,GetApplicationEventTarget(),0,&systemShortcut);
        if(err!=noErr){systemShortcut=NULL;return;}
        blog(300,"[CubeRoot] Option-Z reserved for region toggle");
    }
}
static void startShortcut(void){
    if(closing||shortcutHandler)return;
    const EventTypeSpec keys[]={{kEventClassKeyboard,kEventHotKeyPressed},{kEventClassKeyboard,kEventHotKeyReleased}};
    if(InstallApplicationEventHandler(systemKey,2,keys,NULL,&shortcutHandler)!=noErr)return;
    refreshShortcut();
    shortcutTimer=[NSTimer scheduledTimerWithTimeInterval:1 repeats:YES block:^(NSTimer *timer){refreshShortcut();}];
    shortcutTimer.tolerance=.2;
}
static void stopShortcut(void){
    [shortcutTimer invalidate];shortcutTimer=nil;
    if(systemShortcut){UnregisterEventHotKey(systemShortcut);systemShortcut=NULL;}
    if(shortcutHandler){RemoveEventHandler(shortcutHandler);shortcutHandler=NULL;}
    shortcutDown=NO;
}
static bool findStart(void *data,size_t id,void *key){
    if(strcmp(obs_hotkey_get_name(key),"OBSBasic.StartRecording")==0)startKey=id;
    return true;
}
// Honour an explicit plugin shortcut, including a deliberately empty binding.
// Borrow legacy Control-R only as a fallback for profiles without a setting.
static void bindRegion(void){
    if(originalKeys)return;
    void *profile=obs_frontend_get_profile_config();
    const char *json=profile?config_get_string(profile,"Hotkeys","CubeRoot.Region"):NULL;
    BOOL configured=NO;
    if(json&&*json){
        void *settings=obs_data_create_from_json(json);
        void *bindings=settings?obs_data_get_array(settings,"bindings"):NULL;
        if(bindings){
            obs_hotkey_load(regionKey,bindings);
            configured=YES;
            blog(300,"[CubeRoot] Region toggle loaded from profile (%zu bindings)",obs_data_array_count(bindings));
            obs_data_array_release(bindings);
        }
        if(settings)obs_data_release(settings);
    }
    obs_enum_hotkeys(findStart,NULL);
    if(startKey==SIZE_MAX)return;
    void *all=obs_hotkey_save(startKey), *other=obs_data_array_create(), *region=obs_data_array_create();
    for(size_t i=0;all && i<obs_data_array_count(all);i++){
        void *key=obs_data_array_item(all,i);
        bool matched=obs_data_get_bool(key,"control") && !obs_data_get_bool(key,"alt")
            && !obs_data_get_bool(key,"shift") && !obs_data_get_bool(key,"command")
            && strcmp(obs_data_get_string(key,"key"),"OBS_KEY_R")==0;
        obs_data_array_push_back(matched?region:other,key);
        obs_data_release(key);
    }
    if(obs_data_array_count(region)){
        originalKeys=all;
        obs_hotkey_load(startKey,other);
        if(!configured){
            obs_hotkey_load(regionKey,region);
            blog(300,"[CubeRoot] Control-R assigned to region toggle");
        }
    }else if(all)obs_data_array_release(all);
    obs_data_array_release(other);obs_data_array_release(region);
}
static void event(int e,void *data){
    if(e==FinishedLoading){
        bindRegion();
        startShortcut();
        if(coldSelection){
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW,250*NSEC_PER_MSEC),dispatch_get_main_queue(),^{
                if(!coldSelection)return;
                coldSelection=NO;
                if(closing||panels||source||busy()||NSApp.modalWindow)return;
                for(NSWindow *win in NSApp.windows){
                    if(win.visible && !win.attachedSheet && (win.styleMask&NSWindowStyleMaskMiniaturizable)
                       && win.level==NSNormalWindowLevel && ![win isKindOfClass:NSPanel.class]){
                        [win miniaturize:nil];
                    }
                }
                blog(300,"[CubeRoot] Shortcut launch ready");
                selectRegion(NULL);
            });
        }
    }
    if(e==RecordingStopped && source)dispatch_async(dispatch_get_main_queue(),^{if(!closing)restore();});
    if((e==ScriptingShutdown||e==Exit)&&!closing){
        closing=YES;
        stopShortcut();
        dismiss();
        restore();
        if(originalKeys){
            obs_hotkey_load(startKey,originalKeys);
            obs_data_array_release(originalKeys);originalKeys=NULL;
        }
    }
}
static void *module;
void obs_module_set_pointer(void *pointer){module=pointer;}
void *obs_current_module(void){return module;}
uint32_t obs_module_ver(void){return obs_get_version();}
const char *obs_module_name(void){return "CubeRoot Region";}
const char *obs_module_description(void){return "Drag to record a region of a macOS display.";}
bool obs_module_load(void){
    if((obs_get_version()>>24)!=33)return false;
    const char *request=getenv("CUBEROOT_REGION_ONCE");
    if(request){
        double age=NSDate.date.timeIntervalSince1970-strtod(request,NULL);
        coldSelection=age>=0 && age<45;
        unsetenv("CUBEROOT_REGION_ONCE");
    }
    regionKey=obs_hotkey_register_frontend("CubeRoot.Region","CubeRoot · 框选录制 / 停止",hotkey,NULL);
    if(regionKey==SIZE_MAX)return false;
    obs_frontend_add_tools_menu_item("CubeRoot · 框选区域录制",selectRegion,NULL);
    obs_frontend_add_event_callback(event,NULL);
    return true;
}
