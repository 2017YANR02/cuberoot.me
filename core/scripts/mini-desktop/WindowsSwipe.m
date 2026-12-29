#import <AppKit/AppKit.h>
#include <dlfcn.h>
#include <fcntl.h>
#include <unistd.h>

// The Studio host already knows which virtual display it is sending,
// including when it reuses a BetterDisplay output instead of creating one.
static CGDirectDisplayID extensionID;
static CGRect extensionBounds;
static double now(void){return NSProcessInfo.processInfo.systemUptime;}
#include "../desktop-bridge/desktop-swipe.h"

void MiniSetSwipeDisplay(CGDirectDisplayID display){
    CGRect bounds=display?CGDisplayBounds(display):CGRectZero;
    if(display==extensionID&&CGRectEqualToRect(bounds,extensionBounds))return;
    cancelSwipe();
    owner=NULL;
    extensionID=display;
    extensionBounds=bounds;
    if(!display){
        if(swipeLink.running)[swipeLink terminate];
        readyForSwipe=false;
        return;
    }
    static dispatch_once_t once;
    dispatch_once(&once,^{watchWindowsSwipes();});
}
