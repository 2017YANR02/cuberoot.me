#import "../desktop-bridge/windows-keys.h"
#import "../desktop-bridge/virtual-display.h"

// The same virtual display API as the Pro's third screen. Keep the display
// alive exactly as long as this Mini session when BetterDisplay is absent.
static inline CGVirtualDisplay * _Nullable MiniCreateExtension(void) {
    CGVirtualDisplayDescriptor *d = [CGVirtualDisplayDescriptor new];
    d.name = @"Alienware";
    d.vendorID = 0x4567; d.productID = 878; d.serialNum = 121208;
    d.maxPixelsWide = 3840; d.maxPixelsHigh = 2160;
    d.sizeInMillimeters = CGSizeMake(382, 215);
    d.whitePoint = CGPointMake(.3127,.329);
    d.redPrimary = CGPointMake(.64,.33);
    d.greenPrimary = CGPointMake(.30,.60);
    d.bluePrimary = CGPointMake(.15,.06);
    d.queue = dispatch_get_main_queue();
    CGVirtualDisplay *screen = [[CGVirtualDisplay alloc] initWithDescriptor:d];
    CGVirtualDisplaySettings *settings = [CGVirtualDisplaySettings new];
    settings.hiDPI = 1;
    settings.modes = @[[[CGVirtualDisplayMode alloc] initWithWidth:1920 height:1080 refreshRate:60]];
    return [screen applySettings:settings] ? screen : nil;
}
