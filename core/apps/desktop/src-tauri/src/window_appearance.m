#import <AppKit/AppKit.h>
#import <WebKit/WebKit.h>
#import <objc/runtime.h>
#include <stdbool.h>
#include <math.h>

static NSColor *CRWindowColorFromHex(const char *hexBg, BOOL dark) {
    if (hexBg) {
        NSString *value = [NSString stringWithUTF8String:hexBg];
        if ([value length] == 7 && [value hasPrefix:@"#"]) {
            NSScanner *scanner = [NSScanner scannerWithString:[value substringFromIndex:1]];
            unsigned int hex = 0;
            if ([scanner scanHexInt:&hex] && scanner.isAtEnd) {
                return [NSColor colorWithSRGBRed:((hex >> 16) & 255) / 255.0
                                           green:((hex >> 8) & 255) / 255.0
                                            blue:(hex & 255) / 255.0
                                           alpha:1.0];
            }
        }
    }
    return dark
        ? [NSColor colorWithSRGBRed:0x17 / 255.0 green:0x17 / 255.0 blue:0x17 / 255.0 alpha:1.0]
        : [NSColor colorWithSRGBRed:0xfa / 255.0 green:0xfa / 255.0 blue:0xfa / 255.0 alpha:1.0];
}

// Covers only the transparent top titlebar strip to the right of traffic lights
// so users can drag or double-click the titlebar while content extends underneath.
@interface CubeRootTitlebarDragView : NSView
@end

@implementation CubeRootTitlebarDragView

- (BOOL)mouseDownCanMoveWindow {
    return YES;
}

- (void)mouseDown:(NSEvent *)event {
    NSWindow *window = self.window;
    if (!window) return;
    if (event.clickCount == 2) {
        NSString *action = [[NSUserDefaults standardUserDefaults] stringForKey:@"AppleActionOnDoubleClick"];
        if ([action isEqualToString:@"Minimize"]) {
            [window miniaturize:nil];
        } else if (![action isEqualToString:@"None"]) {
            [window performZoom:nil];
        }
        return;
    }
    [window performWindowDragWithEvent:event];
}

@end

@interface CubeRootWindowChromeController : NSObject
@property (nonatomic, weak) NSWindow *window;
@property (nonatomic, weak) WKWebView *webView;
@property (nonatomic, strong) CubeRootTitlebarDragView *dragView;
@property (nonatomic) CGFloat lastInset;
- (instancetype)initWithWindow:(NSWindow *)window webView:(WKWebView *)webView;
- (void)syncChromeForceScript:(BOOL)force;
@end

@implementation CubeRootWindowChromeController

- (instancetype)initWithWindow:(NSWindow *)window webView:(WKWebView *)webView {
    self = [super init];
    if (!self) return nil;
    _window = window;
    _webView = webView;
    _lastInset = -1;
    _dragView = [[CubeRootTitlebarDragView alloc] initWithFrame:NSZeroRect];
    _dragView.autoresizingMask = NSViewWidthSizable | NSViewMinYMargin;

    NSNotificationCenter *center = [NSNotificationCenter defaultCenter];
    for (NSNotificationName name in @[
        NSWindowDidResizeNotification,
        NSWindowDidEnterFullScreenNotification,
        NSWindowDidExitFullScreenNotification,
        NSWindowDidChangeScreenNotification,
    ]) {
        [center addObserver:self selector:@selector(windowDidChange:) name:name object:window];
    }

    CGFloat initialInset = [self titlebarInset];
    NSString *scriptSource = [NSString stringWithFormat:
        @"document.documentElement.style.setProperty('--safe-area-inset-top', '%ldpx');",
        (long)llround(initialInset)];
    WKUserScript *userScript = [[WKUserScript alloc] initWithSource:scriptSource
                                                      injectionTime:WKUserScriptInjectionTimeAtDocumentStart
                                                   forMainFrameOnly:YES];
    [webView.configuration.userContentController addUserScript:userScript];

    [self syncChromeForceScript:YES];
    return self;
}

- (void)dealloc {
    [[NSNotificationCenter defaultCenter] removeObserver:self];
}

- (CGFloat)titlebarInset {
    NSWindow *window = self.window;
    if (!window) return 0;
    if ((window.styleMask & NSWindowStyleMaskFullScreen) != 0) return 0;
    CGFloat inset = NSHeight(window.frame) - NSHeight(window.contentLayoutRect);
    if (!isfinite(inset) || inset < 0) return 0;
    return round(inset);
}

- (void)windowDidChange:(NSNotification *)notification {
    (void)notification;
    [self syncChromeForceScript:NO];
}

- (void)syncChromeForceScript:(BOOL)force {
    NSWindow *window = self.window;
    WKWebView *webView = self.webView;
    NSView *content = window.contentView;
    if (!window || !webView || !content) return;

    CGFloat inset = [self titlebarInset];
    if (self.dragView.superview != content) {
        [content addSubview:self.dragView positioned:NSWindowAbove relativeTo:webView];
    }
    if (inset <= 1.0) {
        self.dragView.hidden = YES;
    } else {
        CGFloat leading = 78.0;
        CGFloat width = MAX(0.0, NSWidth(content.bounds) - leading);
        CGFloat y = content.isFlipped ? 0.0 : NSHeight(content.bounds) - inset;
        self.dragView.frame = NSMakeRect(leading, y, width, inset);
        self.dragView.hidden = width <= 0.0;
    }

    if (force || fabs(inset - self.lastInset) >= 0.5) {
        self.lastInset = inset;
        NSString *script = [NSString stringWithFormat:
            @"document.documentElement.style.setProperty('--safe-area-inset-top', '%ldpx');",
            (long)llround(inset)];
        [webView evaluateJavaScript:script completionHandler:nil];
    }
}

@end

void cuberoot_install_window_appearance(void *nsWindowPtr, void *wkWebViewPtr) {
    NSWindow *window = (__bridge NSWindow *)nsWindowPtr;
    WKWebView *webView = (__bridge WKWebView *)wkWebViewPtr;
    if (!window || !webView) return;

    window.styleMask |= NSWindowStyleMaskFullSizeContentView;
    window.titlebarAppearsTransparent = YES;
    window.titleVisibility = NSWindowTitleHidden;

    BOOL initialDark = NO;
    if (@available(macOS 10.14, *)) {
        NSAppearanceName match = [NSApp.effectiveAppearance bestMatchFromAppearancesWithNames:@[
            NSAppearanceNameAqua,
            NSAppearanceNameDarkAqua,
        ]];
        initialDark = [match isEqualToString:NSAppearanceNameDarkAqua];
    }
    NSColor *initialColor = CRWindowColorFromHex(NULL, initialDark);
    window.backgroundColor = initialColor;
    if (@available(macOS 12.0, *)) {
        webView.underPageBackgroundColor = initialColor;
    }

    static char kChromeControllerKey;
    CubeRootWindowChromeController *controller = objc_getAssociatedObject(window, &kChromeControllerKey);
    if (!controller) {
        controller = [[CubeRootWindowChromeController alloc] initWithWindow:window webView:webView];
        objc_setAssociatedObject(window, &kChromeControllerKey, controller, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    } else {
        [controller syncChromeForceScript:YES];
    }
}

void cuberoot_apply_window_appearance(void *nsWindowPtr, void *wkWebViewPtr, bool dark, const char *hexBg) {
    NSWindow *window = (__bridge NSWindow *)nsWindowPtr;
    WKWebView *webView = (__bridge WKWebView *)wkWebViewPtr;
    if (!window || !webView) return;

    if (@available(macOS 10.14, *)) {
        window.appearance = [NSAppearance appearanceNamed:dark ? NSAppearanceNameDarkAqua : NSAppearanceNameAqua];
    }
    NSColor *color = CRWindowColorFromHex(hexBg, dark);
    window.backgroundColor = color;
    if (@available(macOS 12.0, *)) {
        webView.underPageBackgroundColor = color;
    }
}
