#import "../desktop-bridge/extension-pointer.h"
#import "../desktop-bridge/windows-keys.h"
#import "../desktop-bridge/virtual-display.h"

void MiniSetSwipeDisplay(CGDirectDisplayID display);

// Stable identities distinguish the login desktop from per-session outputs.
typedef NS_ENUM(unsigned, MiniOutput) {
    MiniOutputWindows = 878, MiniOutputStudio = 879, MiniOutputPrimary = 880
};

static inline unsigned MiniSerial(MiniOutput output) {
    return 121208 + (output - MiniOutputWindows);
}

static inline BOOL MiniMatches(CGDirectDisplayID id, MiniOutput output) {
    return CGDisplayVendorNumber(id) == 0x4567 && CGDisplayModelNumber(id) == output &&
           CGDisplaySerialNumber(id) == MiniSerial(output);
}

static inline BOOL MiniSystemDesktop(CGDirectDisplayID id) {
    // macOS "unkn"/"virt" placeholder when there is no display.
    return CGDisplayVendorNumber(id) == 0x756e6b6e && CGDisplayModelNumber(id) == 0x76697274 &&
           CGDisplaySerialNumber(id) == 0 && !CGDisplayIsBuiltin(id);
}

static inline CGVirtualDisplay * _Nullable MiniCreateOutput(MiniOutput output) {
    BOOL studio = output != MiniOutputWindows;
    CGVirtualDisplayDescriptor *d = [CGVirtualDisplayDescriptor new];
    d.name = output == MiniOutputPrimary ? @"CubeRoot Mini 5K" : studio ? @"Studio Display" : @"Alienware";
    d.vendorID = 0x4567; d.productID = output; d.serialNum = MiniSerial(output);
    d.maxPixelsWide = studio ? 5120 : 3840; d.maxPixelsHigh = studio ? 2880 : 2160;
    d.sizeInMillimeters = output == MiniOutputPrimary ? CGSizeMake(597, 336) : CGSizeMake(382, 215);
    d.whitePoint = CGPointMake(.3127,.329);
    d.redPrimary = CGPointMake(.64,.33);
    d.greenPrimary = CGPointMake(.30,.60);
    d.bluePrimary = CGPointMake(.15,.06);
    d.queue = dispatch_get_main_queue();
    CGVirtualDisplay *screen = [[CGVirtualDisplay alloc] initWithDescriptor:d];
    CGVirtualDisplaySettings *settings = [CGVirtualDisplaySettings new];
    settings.hiDPI = 1;
    settings.modes = @[[[CGVirtualDisplayMode alloc] initWithWidth:(studio ? 2560 : 1920) height:(studio ? 1440 : 1080) refreshRate:60]];
    return [screen applySettings:settings] ? screen : nil;
}

// Swift's instance property can't set the default (NULL) event source.
static inline void MiniAllowContinuousMotion(void) {
    CGEventSourceSetLocalEventsSuppressionInterval(NULL, 0);
}
