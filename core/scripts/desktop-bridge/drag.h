// Finder file URLs leave through a narrow drop target. Incoming files are
// copied only after the user releases over the destination.
#import <AppKit/AppKit.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>

static BOOL outbound,inbound,trackingLeft;
static CGPoint dropPoint;
static double edgeSent;
static NSMutableDictionary<NSString *,NSURL *> *pending;
static NSArray<NSPanel *> *gates;
static NSArray<NSPanel *> *returnPanels;
static NSPanel *startWindow;
static NSOperationQueue *copies;
static void note(NSString *state){
    NSString *text=[NSString stringWithFormat:@"%.3f %@",NSDate.date.timeIntervalSince1970,state];
    [text writeToFile:@"drop-state" atomically:YES encoding:NSUTF8StringEncoding error:nil];
}
static void dragSend(NSString *s){
    NSData *data=[[s stringByAppendingString:@"\n"] dataUsingEncoding:NSASCIIStringEncoding];
    if(data.length&&data.length<=16001)sendLine([[s stringByAppendingString:@"\n"] UTF8String]);
}
static void edgesOff(void){
    for(NSPanel *w in returnPanels)[w orderOut:nil];
    returnPanels=nil;
    for(NSPanel *w in gates)[w orderOut:nil];
    gates=nil;
}
static void cancelOutbound(void){
    if(!outbound)return;
    outbound=NO;
    dragSend(@"cancel");
    dispatch_async(dispatch_get_main_queue(),^{note(@"cancel");});
}
static BOOL hexID(NSString *s){
    static NSCharacterSet *bad;
    if(!bad)bad=[[NSCharacterSet characterSetWithCharactersInString:@"0123456789abcdef"] invertedSet];
    return s.length==32&&[s rangeOfCharacterFromSet:bad].location==NSNotFound;
}
static NSError *copyFile(NSString *cmd,NSString *token,NSURL *file){
    NSTask *t=[NSTask new];
    t.executableURL=[NSURL fileURLWithPath:@"/usr/bin/python3"];
    t.arguments=@[@"transfer.py",cmd,token,file.path];
    t.standardInput=NSFileHandle.fileHandleWithNullDevice;
    t.standardOutput=NSFileHandle.fileHandleWithNullDevice;
    NSError *err=nil;
    if(![t launchAndReturnError:&err])return err;
    [t waitUntilExit];
    if(!t.terminationStatus)return nil;
    return [NSError errorWithDomain:@"CubeRoot" code:1 userInfo:@{NSLocalizedDescriptionKey:@"跨屏复制失败，请检查连接和目标文件夹。"}];
}
@interface CRGate : NSView<NSDraggingDestination>
@property(copy) NSString *first;
@property(copy) NSDictionary<NSString *, NSURL *> *batch;
@end
@implementation CRGate
-(NSDragOperation)draggingEntered:(id<NSDraggingInfo>)info {
    if(remote||inbound||control()||now()-pulse>1.1||!(info.draggingSourceOperationMask&NSDragOperationCopy))return NSDragOperationNone;
    NSArray<NSURL *> *items=[info.draggingPasteboard readObjectsForClasses:@[NSURL.class] options:@{NSPasteboardURLReadingFileURLsOnlyKey:@YES}];
    if(!items.count||items.count>12)return NSDragOperationNone;
    NSMutableArray *fields=[NSMutableArray array];
    NSMutableDictionary *batch=[NSMutableDictionary dictionary];
    for(NSURL *url in items){
        NSNumber *reg=nil,*dir=nil,*link=nil;
        if(!url.isFileURL||![url getResourceValue:&reg forKey:NSURLIsRegularFileKey error:nil]||
           ![url getResourceValue:&dir forKey:NSURLIsDirectoryKey error:nil]||(!reg.boolValue&&!dir.boolValue)||
           ![url getResourceValue:&link forKey:NSURLIsSymbolicLinkKey error:nil]||link.boolValue)return NSDragOperationNone;
        NSString *key=[NSUUID.UUID.UUIDString.lowercaseString stringByReplacingOccurrencesOfString:@"-" withString:@""];
        NSString *name=[[url.lastPathComponent dataUsingEncoding:NSUTF8StringEncoding] base64EncodedStringWithOptions:0];
        if(!fields.count)self.first=key;
        batch[key]=url;
        [fields addObject:[NSString stringWithFormat:@"%@:%@",key,name]];
    }
    NSPoint pt=[self.window convertPointToScreen:info.draggingLocation];
    NSScreen *screen=self.window.screen;
    if(!screen)return NSDragOperationNone;
    CGRect r=CGDisplayBounds([screen.deviceDescription[@"NSScreenNumber"] unsignedIntValue]);
    CGPoint p=CGPointMake(r.origin.x+pt.x-screen.frame.origin.x,r.origin.y+NSMaxY(screen.frame)-pt.y);
    if(side==0)p.x=CGRectGetMinX(r);
    if(side==1)p.x=CGRectGetMaxX(r)-1;
    if(side==2)p.y=CGRectGetMinY(r);
    if(side==3)p.y=CGRectGetMaxY(r)-1;
    dropPoint=p;
    if(!enter(p,side==0?-1:1,side==2?-1:1))return NSDragOperationNone;
    outbound=YES;
    self.batch=batch;note(@"toPC");
    dragSend([@"preview " stringByAppendingString:[fields componentsJoinedByString:@" "]]);
    return NSDragOperationCopy;
}
-(NSDragOperation)draggingUpdated:(id<NSDraggingInfo>)info {
    return outbound&&remote?NSDragOperationCopy:NSDragOperationNone;
}
-(BOOL)prepareForDragOperation:(id<NSDraggingInfo>)info{return outbound&&remote;}
-(BOOL)performDragOperation:(id<NSDraggingInfo>)info {
    if(!outbound||!remote||!self.first||control()||now()-pulse>1.1)return NO;
    note(@"pending");
    NSArray *tokens=self.batch.allKeys;
    [pending addEntriesFromDictionary:self.batch];
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,20*NSEC_PER_SEC),dispatch_get_main_queue(),^{[pending removeObjectsForKeys:tokens];});
    dragSend([@"drop " stringByAppendingString:self.first]);
    outbound=NO;trackingLeft=NO;
    dispatch_async(dispatch_get_main_queue(),^{edgesOff();});
    return YES;
}
-(void)draggingExited:(id<NSDraggingInfo>)info {
    if(outbound){cancelOutbound();leave();}
}
@end

static NSPanel *clearPanel(NSRect frame){
    NSPanel *w=[[NSPanel alloc]initWithContentRect:frame styleMask:NSWindowStyleMaskBorderless|NSWindowStyleMaskNonactivatingPanel backing:NSBackingStoreBuffered defer:NO];
    w.level=NSStatusWindowLevel+1;
    w.releasedWhenClosed=NO;w.opaque=NO;w.hasShadow=NO;w.hidesOnDeactivate=NO;
    w.backgroundColor=[NSColor colorWithWhite:.45 alpha:.018];
    w.collectionBehavior=NSWindowCollectionBehaviorCanJoinAllSpaces|NSWindowCollectionBehaviorFullScreenAuxiliary;
    return w;
}
// On the source side a release must never move the original into a folder
// underneath the pointer. Reject only the returning Finder drag. Keep the
// existing five-point edge above this target so it can be crossed again.
@interface CRReturn : NSView<NSDraggingDestination>
@end
@implementation CRReturn
-(NSDragOperation)draggingEntered:(id<NSDraggingInfo>)info{return NSDragOperationNone;}
-(NSDragOperation)draggingUpdated:(id<NSDraggingInfo>)info{return NSDragOperationNone;}
@end
static void protectReturn(void){
    if(returnPanels||!trackingLeft||!gates)return;
    NSMutableArray *panels=[NSMutableArray array];
    for(NSScreen *s in NSScreen.screens){
        NSPanel *w=clearPanel(s.frame);
        w.level=NSStatusWindowLevel;
        w.backgroundColor=[NSColor colorWithWhite:0 alpha:.005];
        CRReturn *v=[[CRReturn alloc]initWithFrame:w.contentView.bounds];
        [v registerForDraggedTypes:@[NSPasteboardTypeFileURL]];
        w.contentView=v;
        [panels addObject:w];[w orderFrontRegardless];
    }
    returnPanels=panels;
}
static void edgesOn(void){
    if(gates||remote||inbound||!trackingLeft)return;
    NSMutableArray *all=[NSMutableArray array];
    for(NSScreen *s in NSScreen.screens){
        NSRect f=s.frame;
        if(side<2){if(side==1)f.origin.x=NSMaxX(f)-5;f.size.width=5;f=NSInsetRect(f,0,12);}
        else {if(side==2)f.origin.y=NSMaxY(f)-5;f.size.height=5;f=NSInsetRect(f,12,0);}
        NSPanel *w=clearPanel(f);
        CRGate *v=[[CRGate alloc]initWithFrame:w.contentView.bounds];
        [v registerForDraggedTypes:@[NSPasteboardTypeFileURL]];
        w.contentView=v;
        [all addObject:w];[w orderFrontRegardless];
    }
    gates=all;
}
// AppKit's native drag session cannot reliably take over a mouse-down that
// originated in Explorer. Keep one visible, non-activating preview during handoff.
static NSArray *offeredFiles;
static NSString *originalOffer;
static NSURL *destination;
static double acceptedAt,nextFolder;
static NSPoint firstPoint;
static BOOL travelled;
static id attribute(AXUIElementRef obj,CFStringRef key){
    CFTypeRef value=NULL;
    if(!obj||AXUIElementCopyAttributeValue(obj,key,&value)!=kAXErrorSuccess)return nil;
    return CFBridgingRelease(value);
}
// An app drop needs a local, complete URL. Let the user start the native
// AppKit drag from a real mouse-down; never fabricate a paste or a send.
@interface CRLocalFiles : NSView<NSDraggingSource>
@property(copy) NSArray<NSURL *> *files;
@property(strong) NSEvent *down;
@end
@implementation CRLocalFiles
-(void)drawRect:(NSRect)rect {
    [[NSColor colorWithWhite:.11 alpha:.96] setFill];
    [[NSBezierPath bezierPathWithRoundedRect:self.bounds xRadius:11 yRadius:11]fill];
    NSURL *first=self.files.firstObject;
    if(!first)return;
    NSImage *icon=[NSWorkspace.sharedWorkspace iconForFile:first.path];
    [icon drawInRect:NSMakeRect(8,7,32,32)];
    NSString *name=self.files.count==1?first.lastPathComponent:[NSString stringWithFormat:@"%@  +%lu",first.lastPathComponent,(unsigned long)self.files.count-1];
    NSMutableParagraphStyle *style=[NSMutableParagraphStyle new];style.lineBreakMode=NSLineBreakByTruncatingMiddle;
    [name drawInRect:NSMakeRect(46,13,185,20) withAttributes:@{NSForegroundColorAttributeName:NSColor.whiteColor,NSFontAttributeName:[NSFont systemFontOfSize:13 weight:NSFontWeightMedium],NSParagraphStyleAttributeName:style}];
    [@"×" drawAtPoint:NSMakePoint(240,12) withAttributes:@{NSForegroundColorAttributeName:NSColor.lightGrayColor,NSFontAttributeName:[NSFont systemFontOfSize:18]}];
}
-(BOOL)mouseDownCanMoveWindow{return NO;}
-(BOOL)acceptsFirstMouse:(NSEvent *)e{return YES;}
-(void)mouseDown:(NSEvent *)e{
    if([self convertPoint:e.locationInWindow fromView:nil].x>230){[self.window close];return;}
    self.down=e;
}
-(void)mouseUp:(NSEvent *)e{self.down=nil;}
-(void)mouseDragged:(NSEvent *)e{
    if(!self.down)return;
    NSMutableArray *items=[NSMutableArray array];
    NSPoint p=[self convertPoint:e.locationInWindow fromView:nil];
    for(NSURL *url in self.files){
        NSDraggingItem *item=[[NSDraggingItem alloc]initWithPasteboardWriter:url];
        NSImage *icon=[NSWorkspace.sharedWorkspace iconForFile:url.path];
        [item setDraggingFrame:NSMakeRect(p.x-16+3.0*items.count,p.y-16,32,32) contents:icon];
        [items addObject:item];
    }
    self.down=nil;
    [self beginDraggingSessionWithItems:items event:e source:self];
}
-(NSDragOperation)draggingSession:(NSDraggingSession *)s sourceOperationMaskForDraggingContext:(NSDraggingContext)c{return NSDragOperationCopy;}
-(void)draggingSession:(NSDraggingSession *)s endedAtPoint:(NSPoint)p operation:(NSDragOperation)op{
    if(op!=NSDragOperationNone)[self.window close];
}
@end
static NSURL *appInbox(void){
    return [[NSFileManager.defaultManager URLsForDirectory:NSDownloadsDirectory inDomains:NSUserDomainMask].firstObject URLByAppendingPathComponent:@"CubeRoot" isDirectory:YES];
}
static void offerLocal(NSArray<NSURL *> *files,NSPoint p){
    if(!files.count)return;
    NSRect r=NSScreen.mainScreen.visibleFrame;
    for(NSScreen *s in NSScreen.screens)if(NSPointInRect(p,s.frame))r=s.visibleFrame;
    CGFloat x=MAX(NSMinX(r),MIN(p.x+12,NSMaxX(r)-266));
    CGFloat y=MAX(NSMinY(r),MIN(p.y-54,NSMaxY(r)-46));
    NSPanel *panel=clearPanel(NSMakeRect(x,y,266,46));
    CRLocalFiles *view=[[CRLocalFiles alloc]initWithFrame:panel.contentView.bounds];
    view.files=files;
    panel.backgroundColor=NSColor.clearColor;
    panel.contentView=view;
    [panel orderFrontRegardless];
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,180*NSEC_PER_SEC),dispatch_get_main_queue(),^{[panel close];});
}
// Only a completed local user drop can request the WeChat Paste shortcut.
// Store no conversation text, contact, keyboard input, or clipboard contents.
static id chatAttr(id el,CFStringRef key){return el?attribute((__bridge AXUIElementRef)el,key):nil;}
static BOOL isWeChat(NSString *name){
    return [name isEqual:@"com.tencent.xinWeChat"]||[name isEqual:@"com.tencent.WeChat"];
}
static BOOL chatRole(id element,NSString *role){
    return [chatAttr(element,kAXRoleAttribute) isEqual:role];
}
static BOOL elementRect(id el,CGRect *out){
    id pos=chatAttr(el,kAXPositionAttribute),size=chatAttr(el,kAXSizeAttribute);
    return pos&&size&&CFGetTypeID((__bridge CFTypeRef)pos)==AXValueGetTypeID()&&
        CFGetTypeID((__bridge CFTypeRef)size)==AXValueGetTypeID()&&
        AXValueGetValue((__bridge AXValueRef)pos,kAXValueCGPointType,&out->origin)&&
        AXValueGetValue((__bridge AXValueRef)size,kAXValueCGSizeType,&out->size);
}
static NSArray *chatActivity(void){
    // A change in any counter invalidates this user's earlier drop.
    NSMutableArray *values=[NSMutableArray array];
    CGEventType types[]={kCGEventLeftMouseDown,kCGEventRightMouseDown,kCGEventOtherMouseDown,
                         kCGEventScrollWheel,kCGEventKeyDown};
    for(int i=0;i<5;i++)[values addObject:@(CGEventSourceCounterForEventType(kCGEventSourceStateCombinedSessionState,types[i]))];
    return values;
}
static NSDictionary *chatTarget(NSPoint point){
    NSArray *activity=chatActivity();
    CGPoint p=CGPointMake(point.x,NSMaxY(NSScreen.screens.firstObject.frame)-point.y);
    AXUIElementRef sys=AXUIElementCreateSystemWide(),raw=NULL;
    AXUIElementSetMessagingTimeout(sys,.10);
    AXUIElementCopyElementAtPosition(sys,p.x,p.y,&raw);
    CFRelease(sys);
    if(!raw)return nil;
    pid_t pid=0;AXUIElementGetPid(raw,&pid);
    NSRunningApplication *running=[NSRunningApplication runningApplicationWithProcessIdentifier:pid];
    if(!isWeChat(running.bundleIdentifier)){CFRelease(raw);return nil;}
    AXUIElementSetMessagingTimeout(raw,.08);
    id hit=CFBridgingRelease(raw);
    id app=CFBridgingRelease(AXUIElementCreateApplication(pid));
    AXUIElementSetMessagingTimeout((__bridge AXUIElementRef)app,.08);
    id win=chatRole(hit,@"AXWindow")?hit:chatAttr(hit,kAXWindowAttribute);
    id focusedWindow=chatAttr(app,kAXFocusedWindowAttribute)?:chatAttr(app,kAXMainWindowAttribute);
    CGRect frame=CGRectZero;
    if(!win&&elementRect(focusedWindow,&frame)&&CGRectContainsPoint(frame,p))win=focusedWindow;
    id editor=nil;
    id cur=hit;
    for(int i=0;i<6&&cur&&![cur isEqual:win];i++){
        NSString *role=chatAttr(cur,kAXRoleAttribute);
        if([role isEqual:@"AXTextArea"]){editor=cur;break;}
        if([role isEqual:@"AXTextField"]||[role isEqual:@"AXButton"]||[role isEqual:@"AXLink"]||[role isEqual:@"AXMenuItem"]||
           [role isEqual:@"AXRow"]||[role isEqual:@"AXToolbar"]||[role isEqual:@"AXTable"]||
           [role isEqual:@"AXList"])break;
        id parent=chatAttr(cur,kAXParentAttribute);
        if(!parent||[parent isEqual:cur]||chatRole(parent,@"AXApplication"))break;
        cur=parent;
    }
    id focus=chatAttr(app,kAXFocusedUIElementAttribute);
    // This client exposes a real AXTextArea. Never infer a composer from
    // window geometry alone, or paste into a search field or history list.
    CGRect bounds;
    BOOL valid=editor&&win&&[win isEqual:focusedWindow]&&
        (!elementRect(editor,&bounds)||CGRectContainsPoint(bounds,p))&&
        ![chatAttr(win,kAXModalAttribute) boolValue]&&![chatAttr(win,CFSTR("AXSheets")) count]&&
        [activity isEqual:chatActivity()];
    if(valid&&![focus isEqual:editor]){
        AXUIElementSetAttributeValue((__bridge AXUIElementRef)editor,kAXFocusedAttribute,kCFBooleanTrue);
    }
    if(valid&&!running.active)[running activateWithOptions:0];
    return @{@"pid":@(pid),@"window":win?:NSNull.null,@"editor":editor?:NSNull.null,
             @"valid":@(valid),@"activity":activity};
}
static BOOL checkChatSelection(id element){
    id value=chatAttr(element,kAXSelectedTextRangeAttribute);
    if(!value)return YES; // Some editors do not expose a selection range.
    CFRange range;
    return CFGetTypeID((__bridge CFTypeRef)value)==AXValueGetTypeID()&&
        AXValueGetValue((__bridge AXValueRef)value,kAXValueTypeCFRange,&range)&&range.length==0;
}
static NSString *pasteInEditor(NSDictionary *target,NSInteger revision,double start){
    if(![target[@"valid"] boolValue])return @"target";
    pid_t pid=[target[@"pid"] intValue];
    NSRunningApplication *front=NSWorkspace.sharedWorkspace.frontmostApplication;
    if(front.processIdentifier!=pid||!isWeChat(front.bundleIdentifier))return @"background";
    id app=CFBridgingRelease(AXUIElementCreateApplication(pid));
    AXUIElementSetMessagingTimeout((__bridge AXUIElementRef)app,.08);
    id win=chatAttr(app,kAXFocusedWindowAttribute)?:chatAttr(app,kAXMainWindowAttribute);
    if(!win||![win isEqual:target[@"window"]]||[chatAttr(win,kAXModalAttribute) boolValue]||
       [chatAttr(win,CFSTR("AXSheets")) count])return @"window";
    id focus=chatAttr(app,kAXFocusedUIElementAttribute);
    if(!focus||![focus isEqual:target[@"editor"]]||!chatRole(focus,@"AXTextArea"))return @"focus";
    if(!checkChatSelection(focus))return @"selection";
    if(CGEventSourceFlagsState(kCGEventSourceStateCombinedSessionState)&
       (kCGEventFlagMaskControl|kCGEventFlagMaskAlternate|kCGEventFlagMaskCommand|kCGEventFlagMaskShift))return @"modifier";
    if(now()-start>60||remote||inbound||outbound||!front.active||
       ![target[@"activity"] isEqual:chatActivity()]||
       NSPasteboard.generalPasteboard.changeCount!=revision)return @"activity";
    // Process-directed Cmd+V only, with no global event, click or Return.
    CGEventRef down=CGEventCreateKeyboardEvent(NULL,9,true),up=CGEventCreateKeyboardEvent(NULL,9,false);
    if(!down||!up){if(down)CFRelease(down);if(up)CFRelease(up);return @"unavailable";}
    CGEventSetFlags(down,kCGEventFlagMaskCommand);CGEventSetFlags(up,kCGEventFlagMaskCommand);
    CGEventPostToPid(pid,down);CGEventPostToPid(pid,up);
    CFRelease(down);CFRelease(up);
    return nil;
}
static void deliverChat(NSArray<NSURL *> *urls,NSDictionary *target,NSInteger previous,double start,NSPoint point){
    NSPasteboard *pb=NSPasteboard.generalPasteboard;
    if(pb.changeCount!=previous){offerLocal(urls,point);return;}
    [pb clearContents];
    if(![pb writeObjects:urls]){offerLocal(urls,point);return;}
    NSString *reason=pasteInEditor(target,pb.changeCount,start);
    [(reason?:@"requested") writeToFile:@"chat-drop-state" atomically:YES encoding:NSUTF8StringEncoding error:nil];
    note(reason?@"clipboard":@"paste-requested");
    if(!reason)return;
    // The short-lived hint never covers the input or takes keyboard focus.
    NSPanel *hint=clearPanel(NSMakeRect(point.x-74,point.y+16,148,32));
    hint.ignoresMouseEvents=YES;hint.backgroundColor=NSColor.clearColor;
    NSView *view=hint.contentView;view.wantsLayer=YES;view.layer.cornerRadius=10;
    view.layer.backgroundColor=[NSColor colorWithWhite:.11 alpha:.95].CGColor;
    NSTextField *text=[NSTextField labelWithString:@"已复制文件   ⌘V"];
    text.frame=NSMakeRect(4,7,140,18);text.alignment=NSTextAlignmentCenter;text.textColor=NSColor.whiteColor;
    [view addSubview:text];[hint orderFrontRegardless];
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,2400*NSEC_PER_MSEC),dispatch_get_main_queue(),^{[hint close];});
}
static NSURL *folderAt(NSPoint point){
    NSURL *desktop=[NSFileManager.defaultManager URLsForDirectory:NSDesktopDirectory inDomains:NSUserDomainMask].firstObject;
    AXUIElementRef system=AXUIElementCreateSystemWide(),element=NULL;
    AXUIElementSetMessagingTimeout(system,.12);
    AXUIElementCopyElementAtPosition(system,point.x,NSMaxY(NSScreen.screens.firstObject.frame)-point.y,&element);
    CFRelease(system);
    if(!element)return desktop;
    pid_t pid=0;AXUIElementGetPid(element,&pid);
    NSString *app=[NSRunningApplication runningApplicationWithProcessIdentifier:pid].bundleIdentifier;
    if(app&&[@[@"com.apple.Safari",@"com.google.Chrome",@"com.tencent.xinWeChat",@"com.tencent.WeChat",@"com.apple.WebKit.WebContent"] containsObject:app]){
        CFRelease(element);return appInbox();
    }
    if(![app isEqual:@"com.apple.finder"]){
        CFRelease(element);return desktop;
    }
    AXUIElementSetMessagingTimeout(element,.12);
    id window=attribute(element,kAXWindowAttribute);
    CFRelease(element);
    if(!window)return desktop;
    id doc=attribute((__bridge AXUIElementRef)window,kAXDocumentAttribute);
    NSURL *url=[doc isKindOfClass:NSURL.class]?doc:([doc isKindOfClass:NSString.class]?[NSURL URLWithString:doc]:nil);
    BOOL directory=NO;
    if(url.isFileURL&&[NSFileManager.defaultManager fileExistsAtPath:url.path isDirectory:&directory]&&directory)return url;
    return desktop;
}
static void followIncoming(void){
    NSPoint point=NSEvent.mouseLocation;
    if(hypot(point.x-firstPoint.x,point.y-firstPoint.y)>9)travelled=YES;
    NSScreen *screen=NSScreen.mainScreen;
    for(NSScreen *s in NSScreen.screens)if(NSPointInRect(point,s.frame)){screen=s;break;}
    NSRect r=screen.frame;
    CGFloat w=startWindow.frame.size.width,h=startWindow.frame.size.height;
    CGFloat x=point.x+w+20<NSMaxX(r)?point.x+16:point.x-w-16;
    CGFloat y=point.y-h-12>NSMinY(r)?point.y-h-12:point.y+12;
    [startWindow setFrameOrigin:NSMakePoint(x,y)];
    if(now()>=nextFolder){
        nextFolder=now()+.13;
        destination=folderAt(point);
    }
}
static void finishIncoming(BOOL commit){
    if(!inbound)return;
    if(remote){dragSend(@"cancel");commit=NO;}
    originalOffer=nil;
    inbound=NO;cooldown=now()+.4;trackingLeft=NO;
    NSArray *batch=offeredFiles;offeredFiles=nil;
    [startWindow orderOut:nil];startWindow=nil;
    if(!commit||!travelled||control()||now()-pulse>1.1){
        note(@"cancel");return;
    }
    NSPoint landing=NSEvent.mouseLocation;
    NSURL *folder=folderAt(landing);
    if(!folder||![folder.path isEqual:destination.path]){note(@"cancel");NSBeep();return;}
    BOOL inApp=[folder.path isEqual:appInbox().path];
    NSDictionary *chat=inApp?chatTarget(landing):nil;
    NSInteger previous=chat?NSPasteboard.generalPasteboard.changeCount:0;
    double start=now();
    if(inApp&&![NSFileManager.defaultManager createDirectoryAtURL:folder withIntermediateDirectories:YES attributes:nil error:nil]){
        note(@"failed");NSBeep();return;
    }
    note(@"copy");
    for(NSArray *file in batch)dragSend([@"pull " stringByAppendingString:file[0]]);
    [copies addOperationWithBlock:^{
        BOOL failed=NO;
        NSMutableArray *locals=[NSMutableArray array];
        for(NSArray *file in batch){
            NSURL *url=[folder URLByAppendingPathComponent:file[1] isDirectory:NO];
            if(copyFile(@"pull",file[0],url))failed=YES;
            else if(inApp){
                NSString *record=[NSString stringWithFormat:@"Transfers/%@.json",file[0]];
                NSData *data=[NSData dataWithContentsOfFile:record];
                NSDictionary *meta=data?[NSJSONSerialization JSONObjectWithData:data options:0 error:nil]:nil;
                NSString *path=meta[@"result"];
                if(path.length)[locals addObject:[NSURL fileURLWithPath:path]];
            }
        }
        note(failed?@"failed":@"saved");
        if(locals.count)dispatch_async(dispatch_get_main_queue(),^{
            if(chat&&locals.count==batch.count)deliverChat(locals,chat,previous,start,landing);
            else offerLocal(locals,landing);
        });
        if(failed)dispatch_async(dispatch_get_main_queue(),^{NSBeep();});
    }];
}
// While back on Windows we send pointer motion and a preview only. Explorer
// has released its original drag, so never synthesize another button-down.
static BOOL returnWindows(CGPoint point,int dx,int dy){
    if(!inbound||remote||!originalOffer||!enter(point,dx,dy))return NO;
    [startWindow orderOut:nil];
    dragSend([@"preview " stringByAppendingString:originalOffer]);
    note(@"cancel");
    return YES;
}
static void resumeIncoming(void){
    dragSend(@"cancel");
    leave();
    firstPoint=NSEvent.mouseLocation;nextFolder=0;travelled=NO;
    followIncoming();[startWindow orderFrontRegardless];
    note(@"toMac");
}
static void acceptWindows(NSString *offer){
    if(!remote||outbound||inbound||buttons!=1||now()-edgeSent>1.5||control())return;
    NSMutableArray *items=[NSMutableArray array];
    for(NSString *item in [offer componentsSeparatedByString:@" "]){
        NSArray *pair=[item componentsSeparatedByString:@":"];
        if(pair.count!=2||!hexID(pair[0])||items.count>=12)return;
        NSData *data=[[NSData alloc]initWithBase64EncodedString:pair[1] options:0];
        if(!data)return;
        NSString *name=[[NSString alloc]initWithData:data encoding:NSUTF8StringEncoding];
        if(!name.length||![name.lastPathComponent isEqual:name]||[name isEqual:@"."]||[name isEqual:@".."]||
           [name rangeOfCharacterFromSet:NSCharacterSet.controlCharacterSet].location!=NSNotFound)return;
        [items addObject:@[pair[0],name]];
    }
    if(!items.count)return;
    leave();edgesOff();
    note(@"toMac");inbound=YES;trackingLeft=NO;offeredFiles=items;originalOffer=[offer copy];
    firstPoint=NSEvent.mouseLocation;acceptedAt=now();nextFolder=0;travelled=NO;
    startWindow=clearPanel(NSMakeRect(0,0,268,42));
    startWindow.ignoresMouseEvents=YES;
    startWindow.backgroundColor=NSColor.clearColor;
    NSView *v=startWindow.contentView;
    v.wantsLayer=YES;v.layer.cornerRadius=10;
    v.layer.backgroundColor=[NSColor colorWithWhite:.09 alpha:.94].CGColor;
    NSString *name=items.firstObject[1];
    NSImageView *iv=[[NSImageView alloc]initWithFrame:NSMakeRect(7,5,32,32)];
    UTType *type=[UTType typeWithFilenameExtension:name.pathExtension]?:UTTypeData;
    iv.image=[NSWorkspace.sharedWorkspace iconForContentType:type];
    iv.imageScaling=NSImageScaleProportionallyUpOrDown;
    [v addSubview:iv];
    NSTextField *title=[NSTextField labelWithString:items.count>1?[NSString stringWithFormat:@"%@  +%lu",name,(unsigned long)items.count-1]:name];
    title.textColor=NSColor.whiteColor;title.font=[NSFont systemFontOfSize:13 weight:NSFontWeightSemibold];
    CGFloat width=MIN(212,ceil(title.fittingSize.width)+3);
    [startWindow setContentSize:NSMakeSize(45+width+12,42)];
    title.frame=NSMakeRect(45,12,width,18);title.lineBreakMode=NSLineBreakByTruncatingMiddle;
    [v addSubview:title];
    followIncoming();[startWindow orderFrontRegardless];
}
static void command(NSString *s){
    if([s isEqual:@"."]){pulse=now();return;}
    if([s hasPrefix:@"offer "])acceptWindows([s substringFromIndex:6]);
    if([s hasPrefix:@"take "]){
        NSString *key=[s substringFromIndex:5];
        NSURL *url=pending[key];if(!url||!hexID(key))return;
        [pending removeObjectForKey:key];
        [copies addOperationWithBlock:^{
            note(@"copy");
            NSError *error=copyFile(@"push",key,url);
            note(error?@"failed":@"sent");
            if(error)dispatch_async(dispatch_get_main_queue(),^{NSBeep();});
        }];
    }
}
