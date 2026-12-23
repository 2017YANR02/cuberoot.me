// Finder file URLs leave through a narrow drop target. Incoming files are
// copied only after the user releases over the destination.
#import <AppKit/AppKit.h>
#import <QuickLookThumbnailing/QuickLookThumbnailing.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>

static BOOL outbound,inbound,trackingLeft;
static CGPoint dropPoint;
static double edgeSent;
static NSMutableDictionary<NSString *,NSArray *> *pending;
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
// The preview channel is limited to 16 KB. One small premultiplied BGRA
// thumbnail fits in a single message without decoding an untrusted image file.
enum { CRSide = 52, CRBytes = CRSide * CRSide * 4 };
static QLThumbnailGenerationRequest *thumbnailRequest;
static NSImageView *incomingIcon;

static void stopThumbnail(void){
    if(!thumbnailRequest)return;
    [QLThumbnailGenerator.sharedGenerator cancelRequest:thumbnailRequest];
    thumbnailRequest=nil;
}
static void sendThumbnail(NSURL *url,NSString *key){
    stopThumbnail();
    UTType *type=[UTType typeWithFilenameExtension:url.pathExtension];
    if(![type conformsToType:UTTypeImage]&&![type conformsToType:UTTypeMovie])return;
    QLThumbnailGenerationRequest *request=[[QLThumbnailGenerationRequest alloc]
        initWithFileAtURL:url size:CGSizeMake(CRSide,CRSide) scale:1
        representationTypes:QLThumbnailGenerationRequestRepresentationTypeThumbnail];
    thumbnailRequest=request;
    [QLThumbnailGenerator.sharedGenerator generateBestRepresentationForRequest:request
        completionHandler:^(QLThumbnailRepresentation *rep,NSError *error){
        CGImageRef image=rep.CGImage;
        if(!image||rep.type!=QLThumbnailRepresentationTypeThumbnail)return;
        NSMutableData *data=[NSMutableData dataWithLength:CRBytes];
        CGColorSpaceRef cs=CGColorSpaceCreateDeviceRGB();
        CGContextRef ctx=CGBitmapContextCreate(data.mutableBytes,CRSide,CRSide,8,4*CRSide,cs,
            kCGImageAlphaPremultipliedFirst|kCGBitmapByteOrder32Little);
        CGColorSpaceRelease(cs);
        if(!ctx)return;
        CGFloat w=CGImageGetWidth(image),h=CGImageGetHeight(image),scale=CRSide/MAX(w,h);
        CGContextDrawImage(ctx,CGRectMake((CRSide-w*scale)/2,(CRSide-h*scale)/2,w*scale,h*scale),image);
        CGContextRelease(ctx);
        NSString *payload=[data base64EncodedStringWithOptions:0];
        dispatch_async(dispatch_get_main_queue(),^{
            if(request!=thumbnailRequest||!outbound)return;
            thumbnailRequest=nil;
            // Pointer stdout is nonblocking. Each optional preview chunk must fit
            // PIPE_BUF atomically. Drop the thumbnail on backpressure, never the drag.
            for(NSUInteger i=0;i<payload.length;i+=448){
                NSString *part=[payload substringWithRange:NSMakeRange(i,MIN(448,payload.length-i))];
                NSString *line=[NSString stringWithFormat:@"preview icon:%@:%lu:%@\n",key,i,part];
                if(write(1,line.UTF8String,line.length)!=(ssize_t)line.length)break;
            }
        });
    }];
}
static void edgesOff(void){
    for(NSPanel *w in returnPanels)[w orderOut:nil];
    returnPanels=nil;
    for(NSPanel *w in gates)[w orderOut:nil];
    gates=nil;
}
static void cancelOutbound(void){
    if(!outbound)return;
    stopThumbnail();outbound=NO;
    dragSend(@"cancel");
    dispatch_async(dispatch_get_main_queue(),^{note(@"cancel");});
}
static BOOL hexID(NSString *s){
    static NSCharacterSet *bad;
    if(!bad)bad=[[NSCharacterSet characterSetWithCharactersInString:@"0123456789abcdef"] invertedSet];
    return s.length==32&&[s rangeOfCharacterFromSet:bad].location==NSNotFound;
}
// Publish at drop time, before waiting for a worker. The worker pool spans
// multiple drags, so its limit must never hide a later batch from the panel.
static NSBlockOperation *registerCopy(NSString *action,NSString *token,NSURL *file,NSString *group,void (^done)(BOOL)){
    NSString *path=[NSString stringWithFormat:@"Transfers/%@.json",token];
    NSDictionary *row=@{@"id":token,@"action":action,@"name":file.lastPathComponent,@"path":file.path,
        @"peer":@"Alienware M17 R4",@"done":@0,@"total":@0,@"result":@"",@"error":@"",@"speed":@0,
        @"pid":@(getpid()),@"updated":@(NSDate.date.timeIntervalSince1970),@"status":@"queued",
        @"batch":group,@"stream":@YES,@"named":@([action isEqual:@"pull"]),@"awaitingWorker":@YES};
    NSData *data=[NSJSONSerialization dataWithJSONObject:row options:0 error:nil];
    [NSFileManager.defaultManager createDirectoryAtPath:@"Transfers" withIntermediateDirectories:YES
        attributes:@{NSFilePosixPermissions:@0700} error:nil];
    if(![data writeToFile:path options:NSDataWritingWithoutOverwriting error:nil])return nil;
    NSBlockOperation *copy=[NSBlockOperation blockOperationWithBlock:^{
        NSTask *t=[NSTask new];
        t.executableURL=[NSURL fileURLWithPath:@"/usr/bin/python3"];
        t.arguments=@[@"transfer.py",@"start",token];
        t.standardInput=NSFileHandle.fileHandleWithNullDevice;
        t.standardOutput=NSFileHandle.fileHandleWithNullDevice;
        BOOL launched=[t launchAndReturnError:nil];
        if(launched)[t waitUntilExit];
        BOOL success=launched&&t.terminationStatus==0;
        if(!success&&[[NSData dataWithContentsOfFile:path] isEqual:data]){
            NSMutableDictionary *failed=[row mutableCopy];
            failed[@"status"]=@"failed";
            [failed removeObjectForKey:@"awaitingWorker"];
            [[NSJSONSerialization dataWithJSONObject:failed options:0 error:nil] writeToFile:path atomically:YES];
        }
        done(success);
    }];
    return copy;
}
@interface CRGate : NSView<NSDraggingDestination>
@property(copy) NSString *first;
@property(copy) NSDictionary<NSString *, NSURL *> *batch;
@end
@implementation CRGate
-(NSDragOperation)draggingEntered:(id<NSDraggingInfo>)info {
    if(remote||inbound||returnChord()||now()-pulse>1.1||!(info.draggingSourceOperationMask&NSDragOperationCopy))return NSDragOperationNone;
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
        [fields addObject:[NSString stringWithFormat:@"%@:%@:%@",key,name,dir.boolValue?@"D":@"F"]];
    }
    NSPoint pt=[self.window convertPointToScreen:info.draggingLocation];
    NSScreen *screen=self.window.screen;
    if(!screen)return NSDragOperationNone;
    CGDirectDisplayID id=[screen.deviceDescription[@"NSScreenNumber"] unsignedIntValue];
    const Passage *route=passageFor(id);
    if(!route)return NSDragOperationNone;
    int side=route->side;
    CGRect r=CGDisplayBounds(id);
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
    if([fields.firstObject hasSuffix:@":F"])sendThumbnail(items.firstObject,self.first);
    return NSDragOperationCopy;
}
-(NSDragOperation)draggingUpdated:(id<NSDraggingInfo>)info {
    return outbound&&remote?NSDragOperationCopy:NSDragOperationNone;
}
-(BOOL)prepareForDragOperation:(id<NSDraggingInfo>)info{return outbound&&remote;}
-(BOOL)performDragOperation:(id<NSDraggingInfo>)info {
    if(!outbound||!remote||!self.first||returnChord()||now()-pulse>1.1)return NO;
    note(@"pending");
    NSArray *tokens=self.batch.allKeys;
    for(NSString *key in tokens)pending[key]=@[self.batch[key],self.first];
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,20*NSEC_PER_SEC),dispatch_get_main_queue(),^{[pending removeObjectsForKeys:tokens];});
    dragSend([@"drop " stringByAppendingString:self.first]);
    stopThumbnail();outbound=NO;trackingLeft=NO;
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
        CGDirectDisplayID id=[s.deviceDescription[@"NSScreenNumber"] unsignedIntValue];
        const Passage *route=passageFor(id);
        if(!route)continue;
        int side=route->side;
        CGRect display=CGDisplayBounds(id);
        NSRect f=route->bounds;
        f.origin.x=NSMinX(s.frame)+CGRectGetMinX(route->bounds)-CGRectGetMinX(display);
        f.origin.y=NSMaxY(s.frame)-(CGRectGetMaxY(route->bounds)-CGRectGetMinY(display));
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
static double acceptedAt;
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
// Only a completed local user drop can request Paste in a supported chat.
// Store no conversation text, contact, keyboard input, or clipboard contents.
static id chatAttr(id el,CFStringRef key){return el?attribute((__bridge AXUIElementRef)el,key):nil;}
static BOOL isWeChat(NSString *name){
    return [name isEqual:@"com.tencent.xinWeChat"]||[name isEqual:@"com.tencent.WeChat"];
}
static BOOL isCodex(NSString *name){return [name isEqual:@"com.openai.codex"];}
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
// Electron also exposes address bars, embedded browser editors and search
// fields. Require the actual ProseMirror editor inside the Codex composer.
static BOOL composerBody(id element){
    for(NSString *cls in chatAttr(element,CFSTR("AXDOMClassList"))){
        if([cls hasPrefix:@"ComposerLayoutBody-"]||[cls hasPrefix:@"ComposerSurface-"])return YES;
    }
    return NO;
}
static BOOL codexComposer(id editor,CGRect *frame){
    if(!chatRole(editor,@"AXTextArea")||
       ![chatAttr(editor,CFSTR("AXDOMClassList")) containsObject:@"ProseMirror"])return NO;
    id parent=chatAttr(editor,kAXParentAttribute);
    for(int i=0;i<4&&parent&&!chatRole(parent,@"AXWebArea");i++){
        if(composerBody(parent))return !frame||elementRect(parent,frame);
        parent=chatAttr(parent,kAXParentAttribute);
    }
    return NO;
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
    BOOL codex=isCodex(running.bundleIdentifier);
    if(!codex&&!isWeChat(running.bundleIdentifier)){CFRelease(raw);return nil;}
    AXUIElementSetMessagingTimeout(raw,.08);
    id hit=CFBridgingRelease(raw);
    id app=CFBridgingRelease(AXUIElementCreateApplication(pid));
    AXUIElementSetMessagingTimeout((__bridge AXUIElementRef)app,.08);
    id win=chatRole(hit,@"AXWindow")?hit:chatAttr(hit,kAXWindowAttribute);
    id focusedWindow=chatAttr(app,kAXFocusedWindowAttribute)?:chatAttr(app,kAXMainWindowAttribute);
    CGRect frame=CGRectZero;
    if(!win&&elementRect(focusedWindow,&frame)&&CGRectContainsPoint(frame,p))win=focusedWindow;
    id editor=nil;
    BOOL blocked=NO;
    id cur=hit;
    for(int i=0;i<6&&cur&&![cur isEqual:win];i++){
        NSString *role=chatAttr(cur,kAXRoleAttribute);
        if([role isEqual:@"AXTextArea"]){editor=cur;break;}
        if([role isEqual:@"AXTextField"]||[role isEqual:@"AXButton"]||[role isEqual:@"AXLink"]||[role isEqual:@"AXMenuItem"]||
           [role isEqual:@"AXRow"]||[role isEqual:@"AXToolbar"]||[role isEqual:@"AXTable"]||
           [role isEqual:@"AXList"]||[role isEqual:@"AXComboBox"]){blocked=YES;break;}
        if(codex&&composerBody(cur)){
            for(id child in chatAttr(cur,kAXChildrenAttribute)){
                if(codexComposer(child,NULL)){editor=child;break;}
            }
            break;
        }
        id parent=chatAttr(cur,kAXParentAttribute);
        if(!parent||[parent isEqual:cur]||chatRole(parent,@"AXApplication"))break;
        cur=parent;
    }
    id focus=chatAttr(app,kAXFocusedUIElementAttribute);
    // Electron can hit a transparent overlay or the padding around the editor.
    // In that case only use a verified composer in this window at this point.
    CGRect bounds;
    BOOL inside=NO;
    if(codex){
        if(!editor&&!blocked)editor=focus;
        inside=editor&&codexComposer(editor,&bounds)&&CGRectContainsPoint(bounds,p)&&
            [chatAttr(editor,kAXWindowAttribute) isEqual:win];
    }else if(editor){
        inside=!elementRect(editor,&bounds)||CGRectContainsPoint(bounds,p);
    }
    BOOL valid=inside&&win&&(codex||[win isEqual:focusedWindow])&&
        ![chatAttr(win,kAXModalAttribute) boolValue]&&![chatAttr(win,CFSTR("AXSheets")) count]&&
        [activity isEqual:chatActivity()];
    if(valid&&codex&&![win isEqual:focusedWindow]){
        AXUIElementPerformAction((__bridge AXUIElementRef)win,kAXRaiseAction);
    }
    if(valid&&![focus isEqual:editor]){
        AXUIElementSetAttributeValue((__bridge AXUIElementRef)editor,kAXFocusedAttribute,kCFBooleanTrue);
    }
    if(valid&&!running.active)[running activateWithOptions:0];
    return @{@"pid":@(pid),@"window":win?:NSNull.null,@"editor":editor?:NSNull.null,
             @"valid":@(valid),@"activity":activity,@"codex":@(codex)};
}
static BOOL checkChatSelection(id element){
    id value=chatAttr(element,kAXSelectedTextRangeAttribute);
    if(!value)return YES; // Some editors do not expose a selection range.
    CFRange range;
    return CFGetTypeID((__bridge CFTypeRef)value)==AXValueGetTypeID()&&
        AXValueGetValue((__bridge AXValueRef)value,kAXValueTypeCFRange,&range)&&range.length==0;
}
static NSString *chatBlockReason(NSDictionary *target,NSInteger revision,double start){
    if(![target[@"valid"] boolValue])return @"target";
    pid_t pid=[target[@"pid"] intValue];
    NSRunningApplication *front=NSWorkspace.sharedWorkspace.frontmostApplication;
    BOOL codex=[target[@"codex"] boolValue];
    if(front.processIdentifier!=pid||!(codex?isCodex(front.bundleIdentifier):isWeChat(front.bundleIdentifier)))return @"background";
    id app=CFBridgingRelease(AXUIElementCreateApplication(pid));
    AXUIElementSetMessagingTimeout((__bridge AXUIElementRef)app,.08);
    id win=chatAttr(app,kAXFocusedWindowAttribute)?:chatAttr(app,kAXMainWindowAttribute);
    if(!win||![win isEqual:target[@"window"]]||[chatAttr(win,kAXModalAttribute) boolValue]||
       [chatAttr(win,CFSTR("AXSheets")) count])return @"window";
    id focus=chatAttr(app,kAXFocusedUIElementAttribute);
    if(!focus||![focus isEqual:target[@"editor"]]||!chatRole(focus,@"AXTextArea"))return @"focus";
    if(codex&&!codexComposer(focus,NULL))return @"editor";
    if(!checkChatSelection(focus))return @"selection";
    if(CGEventSourceFlagsState(kCGEventSourceStateCombinedSessionState)&
       (kCGEventFlagMaskControl|kCGEventFlagMaskAlternate|kCGEventFlagMaskCommand|kCGEventFlagMaskShift))return @"modifier";
    if(now()-start>60||remote||inbound||outbound||!front.active||
       ![target[@"activity"] isEqual:chatActivity()]||
       NSPasteboard.generalPasteboard.changeCount!=revision)return @"activity";
    return nil;
}
static NSString *pasteInEditor(NSDictionary *target,NSInteger revision,double start){
    NSString *reason=chatBlockReason(target,revision,start);
    if(reason)return reason;
    pid_t pid=[target[@"pid"] intValue];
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
    // A screenshot pasted into Chromium needs image bytes. A bare file URL
    // can paste the path as text. Preserve the file-list path for WeChat.
    BOOL codex=[target[@"codex"] boolValue];
    NSData *png=nil;
    if(codex){
        if(urls.count!=1||![urls.firstObject.pathExtension.lowercaseString isEqual:@"png"]||
           chatBlockReason(target,previous,start)){offerLocal(urls,point);return;}
        png=[NSData dataWithContentsOfURL:urls.firstObject options:NSDataReadingMappedIfSafe error:nil];
        if(png.length<8||memcmp(png.bytes,"\x89PNG\r\n\x1a\n",8)){offerLocal(urls,point);return;}
    }
    if(pb.changeCount!=previous){offerLocal(urls,point);return;}
    [pb clearContents];
    if(!(png?[pb setData:png forType:NSPasteboardTypePNG]:[pb writeObjects:urls])){offerLocal(urls,point);return;}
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
static NSURL *finderDirectory(id value){
    NSURL *url=[value isKindOfClass:NSURL.class]?value:
        ([value isKindOfClass:NSString.class]?[NSURL URLWithString:value]:nil);
    // Finder often supplies a file reference (file:///.file/id=...). Freeze
    // its path now, before appending any of the offered names.
    if(!url.isFileURL)return nil;
    url=url.filePathURL;
    BOOL directory=NO;
    return url.path.length&&[NSFileManager.defaultManager fileExistsAtPath:url.path isDirectory:&directory]&&directory?url:nil;
}
// The visible tab's path bar is a list directly inside a split group.
// Never walk the potentially huge file list or use a global window title.
// A selection can append another item after the current directory.
static NSURL *finderPathBar(id group,NSString *title,int depth){
    for(id child in chatAttr(group,kAXChildrenAttribute)){
        if(depth&&chatRole(child,@"AXSplitGroup")){
            NSURL *url=finderPathBar(child,title,depth-1);
            if(url)return url;
        }else if(chatRole(child,@"AXList")&&!chatAttr(child,kAXSubroleAttribute)){
            id match=nil;
            for(id part in chatAttr(child,kAXChildrenAttribute)){
                if(!chatRole(part,@"AXStaticText")||![chatAttr(part,kAXValueAttribute) isEqual:title])continue;
                if(match)return nil;
                match=part;
            }
            if(match)return finderDirectory(chatAttr(match,kAXURLAttribute));
        }
    }
    return nil;
}
static NSAppleEventDescriptor *finderObject(OSType kind,OSType form,NSAppleEventDescriptor *key,NSAppleEventDescriptor *parent){
    if(!parent)return nil;
    NSAppleEventDescriptor *object=[NSAppleEventDescriptor recordDescriptor];
    [object setDescriptor:[NSAppleEventDescriptor descriptorWithTypeCode:kind] forKeyword:keyAEDesiredClass];
    [object setDescriptor:[NSAppleEventDescriptor descriptorWithEnumCode:form] forKeyword:keyAEKeyForm];
    [object setDescriptor:key forKeyword:keyAEKeyData];
    [object setDescriptor:parent forKeyword:keyAEContainer];
    return [object coerceToDescriptorType:typeObjectSpecifier];
}
static NSURL *finderWindowDirectory(id window,NSInteger number,pid_t pid){
    NSURL *dir=finderDirectory(chatAttr(window,kAXDocumentAttribute));
    if(dir)return dir;
    NSString *title=chatAttr(window,kAXTitleAttribute);
    if(title.length)dir=finderPathBar(window,title,3);
    if(dir||number<=0)return dir;
    // Hidden path bar or ambiguous selection. Query only this on-screen
    // window ID, and only if Finder automation is already authorized.
    // Finder.sdef: URL of target of Finder window id <number>.
    NSAppleEventDescriptor *browser=finderObject('brow',formUniqueID,
        [NSAppleEventDescriptor descriptorWithInt32:(int32_t)number],[NSAppleEventDescriptor nullDescriptor]);
    NSAppleEventDescriptor *folder=finderObject(typeProperty,formPropertyID,
        [NSAppleEventDescriptor descriptorWithTypeCode:'fvtg'],browser);
    NSAppleEventDescriptor *url=finderObject(typeProperty,formPropertyID,
        [NSAppleEventDescriptor descriptorWithTypeCode:'pURL'],folder);
    if(!url)return nil;
    NSAppleEventDescriptor *query=[NSAppleEventDescriptor appleEventWithEventClass:kAECoreSuite eventID:kAEGetData
        targetDescriptor:[NSAppleEventDescriptor descriptorWithProcessIdentifier:pid]
        returnID:kAutoGenerateReturnID transactionID:kAnyTransactionID];
    [query setParamDescriptor:url forKeyword:keyDirectObject];
    NSAppleEventDescriptor *reply=[query sendEventWithOptions:NSAppleEventSendWaitForReply|NSAppleEventSendNeverInteract|kAEDoNotPromptForUserConsent
        timeout:.2 error:nil];
    return finderDirectory([reply paramDescriptorForKeyword:keyDirectObject].stringValue);
}
static NSURL *folderAt(NSPoint point,NSInteger number){
    AXUIElementRef system=AXUIElementCreateSystemWide(),element=NULL;
    AXUIElementSetMessagingTimeout(system,.12);
    AXUIElementCopyElementAtPosition(system,point.x,NSMaxY(NSScreen.screens.firstObject.frame)-point.y,&element);
    CFRelease(system);
    if(!element)return nil;
    id hit=CFBridgingRelease(element);
    pid_t pid=0;AXUIElementGetPid(element,&pid);
    NSString *app=[NSRunningApplication runningApplicationWithProcessIdentifier:pid].bundleIdentifier;
    if(app&&(isCodex(app)||isWeChat(app)||[@[@"com.apple.Safari",@"com.google.Chrome",@"com.apple.WebKit.WebContent"] containsObject:app]))return appInbox();
    if(![app isEqual:@"com.apple.finder"])return nil;
    AXUIElementSetMessagingTimeout(element,.12);
    id window=chatRole(hit,@"AXWindow")?hit:chatAttr(hit,kAXWindowAttribute);
    // Finder exposes its desktop as a top-level scroll area. A missing
    // window, unreadable directory or unrelated app is never a desktop hit.
    BOOL desktop=chatRole(window,@"AXScrollArea")&&chatRole(chatAttr(window,kAXParentAttribute),@"AXApplication");
    if(!desktop&&![chatAttr(window,kAXIdentifierAttribute) isEqual:@"FinderWindow"])return nil;
    id item=hit;
    for(int i=0;i<10&&item&&![item isEqual:window];i++,item=chatAttr(item,kAXParentAttribute)){
        if(chatRole(item,@"AXToolbar")||chatRole(item,@"AXTabGroup"))return nil;
        NSURL *dir=finderDirectory(chatAttr(item,kAXURLAttribute));
        if(dir)return dir;
        if(chatRole(item,@"AXScrollArea"))break;
    }
    if(desktop)return [NSFileManager.defaultManager URLsForDirectory:NSDesktopDirectory inDomains:NSUserDomainMask].firstObject;
    return finderWindowDirectory(window,number,pid);
}
static void followIncoming(void){
    NSPoint point=NSEvent.mouseLocation;
    if(hypot(point.x-firstPoint.x,point.y-firstPoint.y)>9)travelled=YES;
    NSScreen *screen=NSScreen.mainScreen;
    for(NSScreen *s in NSScreen.screens)if(NSPointInRect(point,s.frame)){screen=s;break;}
    NSRect r=screen.frame;
    CGFloat w=startWindow.frame.size.width,h=startWindow.frame.size.height;
    CGFloat x=MAX(NSMinX(r),MIN(point.x-w/2+10,NSMaxX(r)-w));
    CGFloat y=MAX(NSMinY(r),MIN(point.y-h+16,NSMaxY(r)-h));
    [startWindow setFrameOrigin:NSMakePoint(x,y)];
}
// Queue each top-level item separately. Only delivery to a chat needs the
// whole batch to finish, in selection order, regardless of completion order.
static void startCopies(NSArray *batch,NSURL *folder,BOOL inApp,NSDictionary *chat,
                        NSInteger previous,double start,NSPoint landing){
    note(@"copy");
    NSMutableSet *saved=[NSMutableSet set];
    NSBlockOperation *finish=[NSBlockOperation blockOperationWithBlock:^{
        BOOL failed=saved.count!=batch.count;
        NSMutableArray *locals=[NSMutableArray array];
        if(inApp)for(NSArray *file in batch){
            if(![saved containsObject:file[0]])continue;
            NSString *record=[NSString stringWithFormat:@"Transfers/%@.json",file[0]];
            NSData *data=[NSData dataWithContentsOfFile:record];
            NSDictionary *meta=data?[NSJSONSerialization JSONObjectWithData:data options:0 error:nil]:nil;
            NSString *path=meta[@"result"];
            if(path.length)[locals addObject:[NSURL fileURLWithPath:path]];
        }
        note(failed?@"failed":@"saved");
        if(locals.count)dispatch_async(dispatch_get_main_queue(),^{
            if(chat&&locals.count==batch.count)deliverChat(locals,chat,previous,start,landing);
            else offerLocal(locals,landing);
        });
        if(failed)dispatch_async(dispatch_get_main_queue(),^{NSBeep();});
    }];
    for(NSArray *file in batch){
        NSURL *url=[folder URLByAppendingPathComponent:file[1] isDirectory:NO];
        NSBlockOperation *copy=registerCopy(@"pull",file[0],url,batch.firstObject[0],^(BOOL success){
            if(success)@synchronized(saved){[saved addObject:file[0]];}
        });
        if(!copy)continue;
        dragSend([@"pull " stringByAppendingString:file[0]]);
        [finish addDependency:copy];
        [copies addOperation:copy];
    }
    [copies addOperation:finish];
}
static void finishIncoming(const CGPoint *release){
    if(!inbound)return;
    if(remote){dragSend(@"cancel");release=NULL;}
    originalOffer=nil;
    inbound=NO;cooldown=now()+.4;trackingLeft=NO;
    NSArray *batch=offeredFiles;offeredFiles=nil;
    [startWindow orderOut:nil];startWindow=nil;incomingIcon=nil;
    if(!release||!travelled||returnChord()||now()-pulse>1.1){
        note(@"cancel");return;
    }
    // Resolve once, with the preview gone, using the actual mouse-up event.
    NSPoint landing=NSMakePoint(release->x,NSMaxY(NSScreen.screens.firstObject.frame)-release->y);
    NSInteger number=[NSWindow windowNumberAtPoint:landing belowWindowWithWindowNumber:0];
    NSURL *folder=folderAt(landing,number);
    if(!folder||number!=[NSWindow windowNumberAtPoint:landing belowWindowWithWindowNumber:0]){
        note(@"cancel");NSBeep();return;
    }
    BOOL inApp=[folder.path isEqual:appInbox().path];
    NSDictionary *chat=inApp?chatTarget(landing):nil;
    NSInteger previous=chat?NSPasteboard.generalPasteboard.changeCount:0;
    double start=now();
    if(inApp&&![NSFileManager.defaultManager createDirectoryAtURL:folder withIntermediateDirectories:YES attributes:nil error:nil]){
        note(@"failed");NSBeep();return;
    }
    startCopies(batch,folder,inApp,chat,previous,start,landing);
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
    firstPoint=NSEvent.mouseLocation;travelled=NO;
    followIncoming();[startWindow orderFrontRegardless];
    note(@"toMac");
}
static NSDictionary *desktopStyle(void){
    return [NSUserDefaults.standardUserDefaults persistentDomainForName:@"com.apple.finder"][@"DesktopViewSettings"][@"IconViewSettings"];
}
static void receiveThumbnail(NSString *offer){
    if(!inbound||!incomingIcon||!startWindow)return;
    NSArray *parts=[offer componentsSeparatedByString:@":"];
    if(parts.count!=3||![parts[1] isEqual:offeredFiles.firstObject[0]]||
       [offeredFiles.firstObject[2] boolValue]||[desktopStyle()[@"showIconPreview"] isEqual:@NO])return;
    NSData *bytes=[[NSData alloc]initWithBase64EncodedString:parts[2] options:0];
    if(bytes.length!=CRBytes)return;
    CGDataProviderRef provider=CGDataProviderCreateWithCFData((__bridge CFDataRef)bytes);
    CGColorSpaceRef cs=CGColorSpaceCreateDeviceRGB();
    CGImageRef image=CGImageCreate(CRSide,CRSide,8,32,CRSide*4,cs,
        kCGImageAlphaPremultipliedFirst|kCGBitmapByteOrder32Little,provider,NULL,true,kCGRenderingIntentDefault);
    CGColorSpaceRelease(cs);CGDataProviderRelease(provider);
    if(!image)return;
    incomingIcon.image=[[NSImage alloc]initWithCGImage:image size:NSMakeSize(CRSide,CRSide)];
    CGImageRelease(image);
}
static NSView *previewItem(NSString *name,BOOL folder,NSUInteger count){
    NSDictionary *style=desktopStyle();
    CGFloat size=MIN(128,MAX(16,[(style[@"iconSize"]?:@64) doubleValue]));
    CGFloat fontSize=MIN(20,MAX(10,[(style[@"textSize"]?:@12) doubleValue]));
    BOOL below=![style[@"labelOnBottom"] isEqual:@NO];
    NSTextField *title=[NSTextField labelWithString:name];
    title.font=[NSFont systemFontOfSize:fontSize weight:NSFontWeightMedium];
    title.textColor=NSColor.whiteColor;
    title.alignment=below?NSTextAlignmentCenter:NSTextAlignmentLeft;
    CGFloat width=ceil(MIN(below?MAX(size+56,114):210,title.fittingSize.width+6));
    CGFloat height=ceil(title.fittingSize.height);
    if(below&&title.fittingSize.width>width){
        title.maximumNumberOfLines=2;title.cell.wraps=YES;height*=2;
    }
    title.lineBreakMode=NSLineBreakByTruncatingMiddle;
    CGFloat w=(below?MAX(width,size):size+6+width)+12;
    CGFloat h=(below?size+3+height:MAX(height,size))+12;
    NSView *view=[[NSView alloc]initWithFrame:NSMakeRect(0,0,w,h)];
    NSRect imageRect=NSMakeRect(below?floor((w-size)/2):6,h-size-6,size,size);
    NSImageView *icon=[[NSImageView alloc]initWithFrame:imageRect];
    UTType *type=folder?UTTypeFolder:([UTType typeWithFilenameExtension:name.pathExtension]?:UTTypeData);
    icon.image=[NSWorkspace.sharedWorkspace iconForContentType:type];
    icon.imageScaling=NSImageScaleProportionallyUpOrDown;
    [view addSubview:icon];
    if(count)incomingIcon=icon;
    title.frame=NSMakeRect(below?floor((w-width)/2):size+12,below?6:floor((h-height)/2),width,height);
    NSShadow *shadow=[NSShadow new];
    shadow.shadowColor=[NSColor.blackColor colorWithAlphaComponent:.95];
    shadow.shadowBlurRadius=3;shadow.shadowOffset=NSMakeSize(0,-1);
    title.shadow=shadow;
    [view addSubview:title];
    if(count>1){
        NSTextField *badge=[NSTextField labelWithString:[NSString stringWithFormat:@"%lu",count]];
        badge.font=[NSFont boldSystemFontOfSize:11];badge.textColor=NSColor.whiteColor;
        badge.alignment=NSTextAlignmentCenter;
        badge.frame=NSMakeRect(MIN(w-22,NSMaxX(imageRect)-14),h-21,21,17);
        badge.wantsLayer=YES;badge.layer.cornerRadius=8.5;
        badge.layer.backgroundColor=NSColor.systemRedColor.CGColor;
        [view addSubview:badge];
    }
    return view;
}
static NSPanel *incomingPreview(NSArray *items){
    NSMutableArray<NSView *> *tiles=[NSMutableArray array];
    CGFloat w=0,h=0;
    for(NSArray *file in items){
        NSView *tile=previewItem(file[1],[file[2] boolValue],tiles.count?0:items.count);
        w=MAX(w,tile.frame.size.width);h=MAX(h,tile.frame.size.height);
        [tiles addObject:tile];
    }
    NSUInteger columns=MIN(3,tiles.count),rows=(tiles.count+columns-1)/columns;
    NSPanel *panel=clearPanel(NSMakeRect(0,0,w*columns,h*rows));
    panel.ignoresMouseEvents=YES;
    panel.backgroundColor=NSColor.clearColor;
    for(NSUInteger i=0;i<tiles.count;i++){
        NSView *tile=tiles[i];
        [tile setFrameOrigin:NSMakePoint(i%columns*w+floor((w-tile.frame.size.width)/2),
                                         (rows-i/columns)*h-tile.frame.size.height)];
        [panel.contentView addSubview:tile];
    }
    return panel;
}
static void acceptWindows(NSString *offer){
    if([offer hasPrefix:@"icon:"]){receiveThumbnail(offer);return;}
    if(!remote||outbound||inbound||buttons!=1||now()-edgeSent>1.5||returnChord())return;
    NSMutableArray *items=[NSMutableArray array];
    for(NSString *item in [offer componentsSeparatedByString:@" "]){
        NSArray *pair=[item componentsSeparatedByString:@":"];
        if((pair.count!=2&&pair.count!=3)||(pair.count==3&&![@[@"D",@"F"] containsObject:pair[2]])||!hexID(pair[0])||items.count>=12)return;
        NSData *data=[[NSData alloc]initWithBase64EncodedString:pair[1] options:0];
        if(!data)return;
        NSString *name=[[NSString alloc]initWithData:data encoding:NSUTF8StringEncoding];
        if(!name.length||![name.lastPathComponent isEqual:name]||[name isEqual:@"."]||[name isEqual:@".."]||
           [name rangeOfCharacterFromSet:NSCharacterSet.controlCharacterSet].location!=NSNotFound)return;
        [items addObject:@[pair[0],name,@(pair.count==3&&[pair[2] isEqual:@"D"])]];
    }
    if(!items.count)return;
    leave();edgesOff();
    note(@"toMac");inbound=YES;trackingLeft=NO;offeredFiles=items;originalOffer=[offer copy];
    firstPoint=NSEvent.mouseLocation;acceptedAt=now();travelled=NO;
    startWindow=incomingPreview(items);
    followIncoming();[startWindow orderFrontRegardless];
}
static void command(NSString *s){
    if([s isEqual:@"."]){pulse=now();return;}
    if([s hasPrefix:@"image "]){sharedImage=(uint32_t)[s substringFromIndex:6].longLongValue;return;}
    if([s hasPrefix:@"offer "])acceptWindows([s substringFromIndex:6]);
    if([s hasPrefix:@"take "]){
        NSString *key=[s substringFromIndex:5];
        NSArray *item=pending[key];if(!item||!hexID(key))return;
        [pending removeObjectForKey:key];
        note(@"copy");
        void (^done)(BOOL)=^(BOOL success){
            note(success?@"sent":@"failed");
            if(!success)dispatch_async(dispatch_get_main_queue(),^{NSBeep();});
        };
        NSBlockOperation *copy=registerCopy(@"push",key,item[0],item[1],done);
        if(copy)[copies addOperation:copy];else done(NO);
    }
}
