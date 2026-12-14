#pragma once
#import <AppKit/AppKit.h>
@interface CGVirtualDisplayDescriptor:NSObject
@property unsigned vendorID, productID, serialNum,maxPixelsWide,maxPixelsHigh;
@property CGSize sizeInMillimeters;
@property CGPoint whitePoint, redPrimary,greenPrimary,bluePrimary;
@property(copy) NSString *name;
@property(strong) dispatch_queue_t queue;
@end
@interface CGVirtualDisplaySettings:NSObject
@property unsigned hiDPI;
@property(copy) NSArray *modes;
@end
@interface CGVirtualDisplayMode:NSObject
-(id)initWithWidth:(unsigned)w height:(unsigned)h refreshRate:(double)r;
@end
@interface CGVirtualDisplay:NSObject
-(id)initWithDescriptor:(CGVirtualDisplayDescriptor*)d;
-(BOOL)applySettings:(CGVirtualDisplaySettings*)s;
@property(readonly) unsigned displayID;
@end
