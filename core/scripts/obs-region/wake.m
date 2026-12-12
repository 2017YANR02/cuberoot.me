// Own just Option-Z, and only while OBS is closed. No event tap, keyboard
// monitoring, synthetic key presses or clipboard access.
#import <AppKit/AppKit.h>
#import <Carbon/Carbon.h>

static NSString *const identity=@"com.obsproject.obs-studio";
static NSURL *app;
static EventHotKeyRef registration;
static BOOL opening;
static BOOL running(void){
    return [NSRunningApplication runningApplicationsWithBundleIdentifier:identity].count>0;
}
static NSString *value(NSString *path, NSString *key){
    NSString *text=[NSString stringWithContentsOfFile:path encoding:NSUTF8StringEncoding error:nil];
    NSString *prefix=[key stringByAppendingString:@"="];
    for(NSString *line in [text componentsSeparatedByCharactersInSet:NSCharacterSet.newlineCharacterSet])
        if([line hasPrefix:prefix])return [line substringFromIndex:prefix.length];
    return nil;
}
static BOOL configured(void){
    NSString *root=[@"~/Library/Application Support/obs-studio" stringByExpandingTildeInPath];
    if(![NSFileManager.defaultManager isExecutableFileAtPath:[root stringByAppendingPathComponent:@"plugins/cuberoot-region.plugin/Contents/MacOS/cuberoot-region"]])return NO;
    NSString *profile=value([root stringByAppendingPathComponent:@"user.ini"],@"ProfileDir");
    if(!profile.length||![profile.lastPathComponent isEqual:profile]||[profile isEqual:@".."])return NO;
    NSString *ini=[NSString stringWithFormat:@"%@/basic/profiles/%@/basic.ini",root,profile];
    NSData *json=[value(ini,@"CubeRoot.Region") dataUsingEncoding:NSUTF8StringEncoding];
    if(!json)return NO;
    id settings=[NSJSONSerialization JSONObjectWithData:json options:0 error:nil];
    if(![settings isKindOfClass:NSDictionary.class]||![settings[@"bindings"] isKindOfClass:NSArray.class])return NO;
    for(id key in settings[@"bindings"]){
        if([key isKindOfClass:NSDictionary.class]&&[key[@"key"] isEqual:@"OBS_KEY_Z"]&&
           [key[@"alt"] isEqual:@YES]&&![key[@"control"] boolValue]&&
           ![key[@"command"] boolValue]&&![key[@"shift"] boolValue])return YES;
    }
    return NO;
}
static void refresh(void){
    BOOL needed=!opening&&!running()&&configured()&&
        [[[NSBundle bundleWithURL:app] bundleIdentifier] isEqual:identity];
    if(registration&&!needed){
        UnregisterEventHotKey(registration);registration=NULL;
        NSLog(@"OBS shortcut released");
    }else if(needed&&!registration){
        EventHotKeyID key={'CRoz',1};
        OSStatus result=RegisterEventHotKey(kVK_ANSI_Z,optionKey,key,GetApplicationEventTarget(),0,&registration);
        if(result!=noErr){registration=NULL;NSLog(@"Option-Z unavailable (%d)",(int)result);}
        else NSLog(@"Option-Z ready");
    }
}
static OSStatus pressed(EventHandlerCallRef next,EventRef event,void *data){
    EventHotKeyID key;
    if(GetEventParameter(event,kEventParamDirectObject,typeEventHotKeyID,NULL,sizeof(key),NULL,&key)!=noErr||
       key.signature!='CRoz'||key.id!=1)return eventNotHandledErr;
    if(opening||running()||!registration)return noErr;
    opening=YES;
    NSWorkspaceOpenConfiguration *options=[NSWorkspaceOpenConfiguration configuration];
    options.activates=NO;
    options.createsNewApplicationInstance=NO;
    options.environment=@{@"CUBEROOT_REGION_ONCE":[NSString stringWithFormat:@"%.3f",NSDate.date.timeIntervalSince1970]};
    NSLog(@"Opening OBS for region selection");
    [NSWorkspace.sharedWorkspace openApplicationAtURL:app configuration:options completionHandler:^(NSRunningApplication *result,NSError *error){
        dispatch_async(dispatch_get_main_queue(),^{
            if(error)NSLog(@"OBS launch failed (%ld)",(long)error.code);
            opening=NO;refresh();
        });
    }];
    return noErr;
}
int main(int argc,char **argv){@autoreleasepool{
    if(argc!=2)return 2;
    app=[NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[1]] isDirectory:YES];
    [NSApplication sharedApplication];
    [NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];
    EventTypeSpec event={kEventClassKeyboard,kEventHotKeyPressed};
    if(InstallApplicationEventHandler(pressed,1,&event,NULL,NULL)!=noErr)return 3;
    NSNotificationCenter *center=NSWorkspace.sharedWorkspace.notificationCenter;
    for(NSString *kind in @[NSWorkspaceDidLaunchApplicationNotification,NSWorkspaceDidTerminateApplicationNotification]){
        [center addObserverForName:kind object:nil queue:NSOperationQueue.mainQueue usingBlock:^(NSNotification *note){
            NSRunningApplication *target=note.userInfo[NSWorkspaceApplicationKey];
            if([target.bundleIdentifier isEqual:identity])refresh();
        }];
    }
    refresh();
    [NSTimer scheduledTimerWithTimeInterval:10 repeats:YES block:^(NSTimer *timer){refresh();}];
    [NSApp run];return 0;
}}
