#import "HomeToolbar.h"
#import "HomeMenu.h"
#import <TargetConditionals.h>

#if TARGET_OS_OSX
#import <AppKit/AppKit.h>
#import "WebViewport.h"
typedef NSButton CRItem;
#else
#import <UIKit/UIKit.h>
typedef UIBarButtonItem CRItem;
#endif

API_AVAILABLE(macos(11.0), ios(15.0))
@interface CRHomeToolbar : NSObject <WKScriptMessageHandlerWithReply>
@property(nonatomic, weak) WKWebView *webView;
@property(nonatomic, strong) WKFrameInfo *source;
@property(nonatomic, copy) NSArray *items;
@property(nonatomic, strong) CRHomeMenu *menu;
@property(nonatomic, strong) NSCache<NSURL *, NSData *> *images;
@property(nonatomic, copy) NSString *session;
@property(nonatomic) NSInteger epoch;
@property(nonatomic) BOOL toolsVisible;
@property(nonatomic) BOOL canRestoreToolbar;
#if TARGET_OS_OSX
@property(nonatomic, copy) NSDictionary<NSString *, NSImage *> *icons;
@property(nonatomic, strong) NSView *surface;
@property(nonatomic, strong) NSStackView *bar;
#else
@property(nonatomic, strong) UIVisualEffectView *surface;
@property(nonatomic, strong) UIToolbar *bar;
#endif
@end

#if TARGET_OS_OSX
@interface CRSectionButton : NSButton
@property(nonatomic, copy) void (^hover)(NSString *);
@property(nonatomic, strong) NSTrackingArea *hoverArea;
@end
@implementation CRSectionButton
- (void)updateTrackingAreas {
    [super updateTrackingAreas];
    if (self.hoverArea) [self removeTrackingArea:self.hoverArea];
    self.hoverArea = [[NSTrackingArea alloc] initWithRect:NSZeroRect options:NSTrackingMouseEnteredAndExited | NSTrackingInVisibleRect | NSTrackingActiveInKeyWindow owner:self userInfo:nil];
    [self addTrackingArea:self.hoverArea];
}
- (void)mouseEntered:(NSEvent *)event { self.hover(@"pointerover"); }
- (void)mouseExited:(NSEvent *)event { self.hover(@"pointerout"); }
@end
#endif

@implementation CRHomeToolbar
- (void)select:(CRItem *)sender {
#if TARGET_OS_OSX
    NSString *key = sender.identifier;
#else
    NSString *key = sender.accessibilityIdentifier;
#endif
    [self activate:key pointer:nil];
}

- (void)activate:(NSString *)key pointer:(NSString *)pointer {
    if (!key || !self.source || (self.bar.hidden && !self.menu)) return;
    [self.webView callAsyncJavaScript:@"globalThis.cubeRootHomeToolbarSelect?.(id,pointer)"
                            arguments:@{@"id": key, @"pointer": pointer ?: NSNull.null} inFrame:self.source
                       inContentWorld:WKContentWorld.defaultClientWorld completionHandler:nil];
}

- (void)installSurface {
#if TARGET_OS_OSX
#if __MAC_OS_X_VERSION_MAX_ALLOWED >= 260000
    if (@available(macOS 26.0, *)) self.surface = [NSGlassEffectView new];
#endif
    if (!self.surface) self.surface = [NSVisualEffectView new];
    self.bar = [NSStackView new];
    self.bar.orientation = NSUserInterfaceLayoutOrientationHorizontal;
    self.bar.spacing = 0;
    self.bar.alignment = NSLayoutAttributeCenterY;
    // Buttons stay opaque when the scroll-dependent material is hidden.
    [self.webView.superview addSubview:self.surface];
    [self.webView.superview addSubview:self.bar];
#else
    self.surface = [[UIVisualEffectView alloc] initWithEffect:nil];
    self.surface.userInteractionEnabled = NO;
    self.surface.clipsToBounds = YES;
    self.bar = [UIToolbar new];
    UIToolbarAppearance *appearance = [UIToolbarAppearance new];
    [appearance configureWithTransparentBackground];
    self.bar.standardAppearance = appearance;
    self.bar.scrollEdgeAppearance = appearance;
    [self.webView addSubview:self.surface];
    [self.webView addSubview:self.bar];
#endif
}

- (CRImage *)artwork:(NSData *)data avatar:(BOOL)avatar {
    if (!data) return nil;
    CGFloat side = avatar ? 28 : 24;
    CGRect box = CGRectMake(0, 0, side, side);
#if TARGET_OS_OSX
    CRImage *source = [[NSImage alloc] initWithData:data];
#else
    CRImage *source = [UIImage imageWithData:data];
#endif
    if (source.size.width <= 0 || source.size.height <= 0) return nil;
    CGFloat scaleX = side / source.size.width, scaleY = side / source.size.height;
    CGFloat scale = avatar ? MAX(scaleX, scaleY) : MIN(scaleX, scaleY);
    CGSize size = CGSizeMake(source.size.width * scale, source.size.height * scale);
    CGRect target = CGRectMake((side - size.width) / 2, (side - size.height) / 2, size.width, size.height);
#if TARGET_OS_OSX
    return [NSImage imageWithSize:box.size flipped:NO drawingHandler:^BOOL(NSRect rect) {
        if (avatar) [[NSBezierPath bezierPathWithOvalInRect:rect] addClip];
        [source drawInRect:target];
        return YES;
    }];
#else
    UIGraphicsImageRenderer *renderer = [[UIGraphicsImageRenderer alloc] initWithSize:box.size];
    return [[renderer imageWithActions:^(UIGraphicsImageRendererContext *context) {
        if (avatar) [[UIBezierPath bezierPathWithOvalInRect:box] addClip];
        [source drawInRect:target];
    }] imageWithRenderingMode:UIImageRenderingModeAlwaysOriginal];
#endif
}

- (void)loadArtwork:(NSString *)address forItem:(CRItem *)item avatar:(BOOL)avatar {
    NSURL *url = [NSURL URLWithString:address];
    if (![url.scheme.lowercaseString isEqualToString:@"https"]) return;
    NSData *cached = [self.images objectForKey:url];
    if (cached) { item.image = [self artwork:cached avatar:avatar]; return; }
    __weak CRItem *weakItem = item;
    NSURLSessionDataTask *task = [NSURLSession.sharedSession dataTaskWithURL:url completionHandler:^(NSData *data, NSURLResponse *response, NSError *error) {
        if (error || !data.length || data.length > 8000000 || ![response.MIMEType hasPrefix:@"image/"]) return;
        dispatch_async(dispatch_get_main_queue(), ^{
            [self.images setObject:data forKey:url cost:data.length];
            if (weakItem) weakItem.image = [self artwork:data avatar:avatar];
        });
    }];
    [task resume];
}

- (CRImage *)imageForItem:(NSDictionary *)spec {
    if ([spec[@"avatar"] boolValue] && spec[@"image"]) {
        NSURL *url = [NSURL URLWithString:spec[@"image"]];
        CRImage *avatar = url ? [self artwork:[self.images objectForKey:url] avatar:YES] : nil;
        if (avatar) return avatar;
    }
    NSString *icon = spec[@"icon"];
    if (!icon.length) return nil;
#if TARGET_OS_OSX
    return self.icons[icon];
#else
    return [UIImage imageNamed:[@"home-toolbar-" stringByAppendingString:icon]];
#endif
}

- (void)applyItems:(NSArray *)items {
#if !TARGET_OS_OSX
    NSMutableArray *buttons = [NSMutableArray array];
#endif
#if TARGET_OS_OSX
    for (NSView *child in self.bar.arrangedSubviews.copy) [child removeFromSuperview];
#endif
    for (NSDictionary *spec in items) {
        NSString *label = spec[@"label"];
        CRImage *image = [self imageForItem:spec];
#if TARGET_OS_OSX
        CRItem *item = [NSButton buttonWithTitle:label target:self action:@selector(select:)];
        if ([spec[@"section"] boolValue]) {
            CRSectionButton *section = [CRSectionButton buttonWithTitle:label target:self action:@selector(select:)];
            NSString *key = spec[@"id"];
            __weak CRHomeToolbar *weakSelf = self;
            section.hover = ^(NSString *pointer) { [weakSelf activate:key pointer:pointer]; };
            section.state = [spec[@"selected"] boolValue] ? NSControlStateValueOn : NSControlStateValueOff;
            item = section;
        }
        item.identifier = spec[@"id"];
        item.bordered = NO;
        item.toolTip = label;
        [item setAccessibilityLabel:label];
        item.image = image;
        if (item.image || spec[@"image"]) item.imagePosition = NSImageOnly;
        [self.bar addArrangedSubview:item];
        [item.widthAnchor constraintGreaterThanOrEqualToConstant:32].active = YES;
        if ([spec[@"leading"] boolValue]) {
            NSView *space = [NSView new];
            [space setContentHuggingPriority:NSLayoutPriorityDefaultLow - 1 forOrientation:NSLayoutConstraintOrientationHorizontal];
            [self.bar addArrangedSubview:space];
        }
#else
        CRItem *item = [[UIBarButtonItem alloc] initWithImage:image style:UIBarButtonItemStylePlain target:self action:@selector(select:)];
        if (!image && !spec[@"image"]) item.title = label;
        item.accessibilityIdentifier = spec[@"id"];
        item.accessibilityLabel = label;
        if (@available(iOS 26.0, *)) item.hidesSharedBackground = YES;
        [buttons addObject:item];
        if ([spec[@"leading"] boolValue]) {
            [buttons addObject:[UIBarButtonItem flexibleSpaceItem]];
        }
#endif
        item.enabled = ![spec[@"disabled"] boolValue];
        CRColor *color = CRHomeTint(spec[@"tint"]);
        if (color) {
#if TARGET_OS_OSX
            item.contentTintColor = color;
#else
            item.tintColor = color;
#endif
        }
        if (spec[@"image"]) [self loadArtwork:spec[@"image"] forItem:item avatar:[spec[@"avatar"] boolValue]];
    }
#if !TARGET_OS_OSX
    [self.bar setItems:buttons animated:NO];
#endif
}

- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message
                 replyHandler:(void (^)(id, NSString *))reply {
    WKFrameInfo *frame = message.frameInfo;
    BOOL site = [frame.securityOrigin.protocol isEqualToString:@"https"] && [frame.securityOrigin.host isEqualToString:@"cuberoot.me"];
    NSDictionary *state = [message.body isKindOfClass:NSDictionary.class] ? message.body : nil;
    NSString *session = state[@"session"];
    NSNumber *epoch = state[@"epoch"];
    if (![session isKindOfClass:NSString.class] || ![epoch isKindOfClass:NSNumber.class]) { reply(@NO, nil); return; }
    if (frame.mainFrame) {
        if (![state[@"visible"] isKindOfClass:NSNumber.class]) { reply(@NO, nil); return; }
        if ([self.session isEqualToString:session]) {
            if (epoch.integerValue < self.epoch) { reply(@NO, nil); return; }
        } else {
            self.session = session;
            self.canRestoreToolbar = NO;
            self.source = nil;
        }
        self.epoch = epoch.integerValue;
        self.toolsVisible = [state[@"visible"] boolValue];
        if (!self.toolsVisible) {
            [self.menu dismiss];
            self.menu = nil;
        } else if (![state[@"reuse"] boolValue]) self.canRestoreToolbar = NO;
        self.surface.hidden = self.bar.hidden = !self.toolsVisible || !self.canRestoreToolbar;
        reply(@YES, nil);
        return;
    }
    if (!site || !self.toolsVisible || ![self.session isEqualToString:session] || epoch.integerValue != self.epoch) { reply(@NO, nil); return; }
#if !TARGET_OS_OSX
    if ([state[@"openTrackpad"] boolValue]) {
        UIAction *action = CRHomeMenuAction(message.webView);
        if (action && !self.bar.hidden && !self.menu) [[UIControl new] sendAction:action];
        reply(@(action != nil), nil);
        return;
    }
#endif
    if ([state[@"menu"] isKindOfClass:NSDictionary.class]) {
        self.source = frame;
        self.canRestoreToolbar = NO;
        self.bar.hidden = self.surface.hidden = YES;
        if (!self.menu) {
            __weak CRHomeToolbar *weakSelf = self;
            self.menu = [[CRHomeMenu alloc] initWithSelection:^(NSString *key) {
                [weakSelf activate:key pointer:nil];
            } image:^CRImage *(NSDictionary *row) {
                return [weakSelf imageForItem:row];
            }];
        }
        reply(@([self.menu show:state[@"menu"] inWebView:message.webView dark:[state[@"dark"] boolValue]]), nil);
        return;
    }
    [self.menu dismiss];
    self.menu = nil;
    if ([state[@"clear"] boolValue]) {
        self.surface.hidden = YES;
        self.bar.hidden = YES;
        self.source = nil;
        self.canRestoreToolbar = NO;
        reply(@NO, nil);
        return;
    }
    if (![state isKindOfClass:NSDictionary.class] || ![state[@"items"] isKindOfClass:NSArray.class]) { reply(@NO, nil); return; }
    WKWebView *webView = message.webView;
    CGRect rect = CGRectMake([state[@"x"] doubleValue], [state[@"y"] doubleValue], [state[@"width"] doubleValue], [state[@"height"] doubleValue]);
    if (!webView || CGRectIsEmpty(rect) || !webView.superview) { reply(@NO, nil); return; }
    if (!self.bar) [self installSurface];
    self.source = frame;
    BOOL dark = [state[@"dark"] boolValue], floating = [state[@"floating"] boolValue];
#if TARGET_OS_OSX
    if (!CRNavigationFrame(webView, [state[@"viewportHeight"] doubleValue], state, &rect)) { reply(@NO, nil); return; }
    self.bar.appearance = [NSAppearance appearanceNamed:dark ? NSAppearanceNameDarkAqua : NSAppearanceNameAqua];
    self.surface.appearance = self.bar.appearance;
    self.surface.wantsLayer = YES;
    self.surface.layer.cornerRadius = rect.size.height/2;
    self.surface.layer.masksToBounds = YES;
#if __MAC_OS_X_VERSION_MAX_ALLOWED >= 260000
    if (@available(macOS 26.0, *)) ((NSGlassEffectView *)self.surface).cornerRadius = rect.size.height/2;
#endif
    self.surface.alphaValue = floating ? 1 : 0;
#else
    self.surface.layer.cornerRadius = rect.size.height/2;
    self.surface.overrideUserInterfaceStyle = self.bar.overrideUserInterfaceStyle = dark ? UIUserInterfaceStyleDark : UIUserInterfaceStyleLight;
    if (floating && !self.surface.effect) {
        if (@available(iOS 26.0, *)) self.surface.effect = [UIGlassEffect effectWithStyle:UIGlassEffectStyleRegular];
        else self.surface.effect = [UIBlurEffect effectWithStyle:UIBlurEffectStyleSystemMaterial];
    } else if (!floating) self.surface.effect = nil;
#endif
    self.surface.frame = self.bar.frame = rect;
    self.canRestoreToolbar = YES;
    self.bar.hidden = self.surface.hidden = NO;
    if (![self.items isEqual:state[@"items"]]) {
        self.items = state[@"items"];
        [self applyItems:self.items];
    }
    reply(@YES, nil);
}
@end

static CRHomeToolbar *CRInstallHomeToolbar(WKWebView *view, NSString *script) API_AVAILABLE(macos(11.0), ios(15.0)) {
    WKContentWorld *world = WKContentWorld.defaultClientWorld;
    CRHomeToolbar *handler = [CRHomeToolbar new];
    handler.webView = view;
    handler.images = [NSCache new];
    handler.images.totalCostLimit = 8000000;
    WKUserContentController *controller = view.configuration.userContentController;
    [controller addScriptMessageHandlerWithReply:handler contentWorld:world name:@"cubeRootHomeToolbar"];
    WKUserScript *adapter = [[WKUserScript alloc] initWithSource:script injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:NO inContentWorld:world];
    [controller addUserScript:adapter];
    if (view.URL) [view evaluateJavaScript:script inFrame:nil inContentWorld:world completionHandler:nil];
    return handler;
}

void CubeRootInstallHomeToolbar(WKWebView *view, NSString *script) {
    CRInstallHomeToolbar(view, script);
}

#if TARGET_OS_OSX
void cuberoot_install_home_toolbar(void *pointer, const char *script, const unsigned char *bytes, size_t length) {
    if (@available(macOS 11.0, *)) {
        CRHomeToolbar *handler = CRInstallHomeToolbar((__bridge WKWebView *)pointer, [NSString stringWithUTF8String:script]);
        NSDictionary *catalog = [NSJSONSerialization JSONObjectWithData:[NSData dataWithBytes:bytes length:length] options:0 error:NULL];
        NSMutableDictionary *icons = [NSMutableDictionary new];
        for (NSString *key in catalog[@"paths"]) {
            NSString *path = catalog[@"paths"][key];
            NSString *svg = [NSString stringWithFormat:@"<svg xmlns='http://www.w3.org/2000/svg' width='%@' height='%@' viewBox='%@'><path d='%@'/></svg>",
                catalog[@"size"], catalog[@"size"], catalog[@"viewBox"], path];
            NSImage *image = [[NSImage alloc] initWithData:[svg dataUsingEncoding:NSUTF8StringEncoding]];
            image.template = YES;
            icons[key] = image;
        }
        handler.icons = icons;
    }
}
#endif
