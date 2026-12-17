#import <WebKit/WebKit.h>
#import <TargetConditionals.h>
#if TARGET_OS_OSX
#import <AppKit/AppKit.h>
typedef NSImage CRImage;
typedef NSColor CRColor;
#else
#import <UIKit/UIKit.h>
typedef UIImage CRImage;
typedef UIColor CRColor;
UIAction *CRHomeMenuAction(WKWebView *view);
#endif

static inline CRColor *CRHomeTint(NSArray *rgb) {
    if (rgb.count != 3) return nil;
    return [CRColor colorWithRed:[rgb[0] doubleValue]/255 green:[rgb[1] doubleValue]/255 blue:[rgb[2] doubleValue]/255 alpha:1];
}

/// Native presentation of the currently visible rows in the website's homepage drawer.
@interface CRHomeMenu : NSObject
- (instancetype)initWithSelection:(void (^)(NSString *))select image:(CRImage *(^)(NSDictionary *))image;
- (BOOL)show:(NSDictionary *)menu inWebView:(WKWebView *)webView dark:(BOOL)dark;
- (void)dismiss;
@end
