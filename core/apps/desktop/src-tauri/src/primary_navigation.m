#import "../../../../packages/app-ui/apple/WebViewport.h"
#import <AppKit/AppKit.h>
#import <WebKit/WebKit.h>
#import <objc/runtime.h>
#include <stdbool.h>

static NSArray<NSString *> *NavigationIDs(void) {
    return @[@"timer", @"tools", @"chat", @"competition", @"account"];
}

API_AVAILABLE(macos(11.0))
static NSColor *NavigationAccent(id value) {
    if ([value isKindOfClass:NSString.class] && [value length] == 7 && [value hasPrefix:@"#"]) {
        NSScanner *scanner = [NSScanner scannerWithString:[value substringFromIndex:1]];
        unsigned int hex;
        if ([scanner scanHexInt:&hex] && scanner.isAtEnd) {
            return [NSColor colorWithSRGBRed:((hex >> 16) & 255) / 255.0 green:((hex >> 8) & 255) / 255.0
                                       blue:(hex & 255) / 255.0 alpha:1];
        }
    }
    return NSColor.controlAccentColor;
}

// Inactive controls remain visible over the video but must pass clicks through.
@interface CubeRootNavigationBackground : NSView
@property (nonatomic) BOOL interactive;
- (instancetype)initWithTabs:(NSSegmentedControl *)tabs;
@end

@implementation CubeRootNavigationBackground {
    NSView *_material;
}

- (instancetype)initWithTabs:(NSSegmentedControl *)tabs {
    self = [super initWithFrame:NSZeroRect];
    if (!self) return nil;
#if __MAC_OS_X_VERSION_MAX_ALLOWED >= 260000
    if (@available(macOS 26.0, *)) {
        NSGlassEffectView *glass = [[NSGlassEffectView alloc] initWithFrame:NSZeroRect];
        glass.style = NSGlassEffectViewStyleRegular;
        glass.contentView = tabs;
#if __MAC_OS_X_VERSION_MAX_ALLOWED >= 270000
        if (@available(macOS 27.0, *)) glass.effectIsInteractive = YES;
#endif
        _material = glass;
    } else
#endif
    {
        NSVisualEffectView *backdrop = [[NSVisualEffectView alloc] initWithFrame:NSZeroRect];
        backdrop.blendingMode = NSVisualEffectBlendingModeWithinWindow;
        backdrop.material = NSVisualEffectMaterialPopover;
        backdrop.state = NSVisualEffectStateActive;
        backdrop.wantsLayer = YES;
        backdrop.layer.masksToBounds = YES;
        [backdrop addSubview:tabs];
        _material = backdrop;
    }
    [self addSubview:_material];
    return self;
}

- (void)setFrameSize:(NSSize)size {
    [super setFrameSize:size];
    _material.frame = self.bounds;
#if __MAC_OS_X_VERSION_MAX_ALLOWED >= 260000
    if (@available(macOS 26.0, *)) {
        ((NSGlassEffectView *)_material).cornerRadius = size.height / 2;
        return;
    }
#endif
    _material.layer.cornerRadius = size.height / 2;
}

- (NSView *)hitTest:(NSPoint)point { return self.interactive ? [super hitTest:point] : nil; }
@end

@interface CubeRootNavigationSearch : NSButton
@end

@implementation CubeRootNavigationSearch
- (NSView *)hitTest:(NSPoint)point { return self.enabled ? [super hitTest:point] : nil; }
@end

API_AVAILABLE(macos(11.0))
@interface CubeRootPrimaryNavigation : NSObject
@property (nonatomic, weak) WKWebView *webView;
@property (nonatomic, strong) CubeRootNavigationBackground *background;
@property (nonatomic, strong) NSSegmentedControl *tabGroup;
@property (nonatomic, strong) NSButton *searchButton;
@property (nonatomic, strong) NSImage *searchIcon;
@property (nonatomic, strong) NSImage *closeIcon;
@property (nonatomic, strong) NSImage *accountSymbol;
@property (nonatomic, copy) NSString *accountAvatarURL;
@property (nonatomic, strong) NSURLSessionDataTask *avatarTask;
- (instancetype)initWithWebView:(WKWebView *)webView timerIcon:(NSImage *)timerIcon toolsIcon:(NSImage *)toolsIcon chatIcon:(NSImage *)chatIcon competitionIcon:(NSImage *)competitionIcon;
- (BOOL)render:(id)state;
@end

@implementation CubeRootPrimaryNavigation

- (instancetype)initWithWebView:(WKWebView *)webView timerIcon:(NSImage *)timerIcon toolsIcon:(NSImage *)toolsIcon chatIcon:(NSImage *)chatIcon competitionIcon:(NSImage *)competitionIcon {
    self = [super init];
    if (!self) return nil;
    _webView = webView;
    NSImageSymbolConfiguration *tabSymbol = [NSImageSymbolConfiguration configurationWithPointSize:15 weight:NSFontWeightMedium];
    NSArray<NSImage *> *icons = @[timerIcon,
        toolsIcon, chatIcon, competitionIcon,
        [[NSImage imageWithSystemSymbolName:@"person.crop.circle" accessibilityDescription:nil] imageWithSymbolConfiguration:tabSymbol]];
    _accountSymbol = icons[[NavigationIDs() indexOfObject:@"account"]];
    _tabGroup = [[NSSegmentedControl alloc] initWithFrame:NSZeroRect];
    _background = [[CubeRootNavigationBackground alloc] initWithTabs:_tabGroup];
    _tabGroup.segmentCount = icons.count;
    _tabGroup.trackingMode = NSSegmentSwitchTrackingSelectOne;
    _tabGroup.segmentDistribution = NSSegmentDistributionFill;
    _tabGroup.controlSize = NSControlSizeLarge;
    _tabGroup.target = self;
    _tabGroup.action = @selector(switchTab:);
    for (NSInteger index = 0; index < (NSInteger)icons.count; index++) {
        [_tabGroup setImage:icons[index] forSegment:index];
    }

    NSImageSymbolConfiguration *searchSymbol = [NSImageSymbolConfiguration configurationWithPointSize:18 weight:NSFontWeightMedium];
    _searchIcon = [[NSImage imageWithSystemSymbolName:@"magnifyingglass" accessibilityDescription:nil] imageWithSymbolConfiguration:searchSymbol];
    _closeIcon = [[NSImage imageWithSystemSymbolName:@"xmark" accessibilityDescription:nil] imageWithSymbolConfiguration:searchSymbol];
    _searchButton = [CubeRootNavigationSearch buttonWithImage:_searchIcon target:self action:@selector(toggleSearch:)];
    _searchButton.controlSize = NSControlSizeLarge;
#if __MAC_OS_X_VERSION_MAX_ALLOWED >= 260000
    if (@available(macOS 26.0, *)) {
        _tabGroup.borderShape = NSControlBorderShapeCapsule;
        _searchButton.bezelStyle = NSBezelStyleGlass;
        _searchButton.borderShape = NSControlBorderShapeCircle;
        _searchButton.controlSize = NSControlSizeExtraLarge;
    }
#endif
#if __MAC_OS_X_VERSION_MAX_ALLOWED >= 270000
    if (@available(macOS 27.0, *)) {
        _tabGroup.role = NSSegmentedControlRoleTabs;
    }
#endif
    return self;
}

- (void)hide {
    self.background.hidden = YES;
    self.tabGroup.enabled = NO;
    self.searchButton.hidden = YES;
    self.searchButton.enabled = NO;
}

- (void)updateAccountAvatar:(NSString *)value {
    NSString *url = [value isKindOfClass:NSString.class] && [value.lowercaseString hasPrefix:@"https://"] ? value : nil;
    if (self.accountAvatarURL == url || [self.accountAvatarURL isEqualToString:url]) return;
    [self.avatarTask cancel];
    self.accountAvatarURL = url;
    NSInteger account = [NavigationIDs() indexOfObject:@"account"];
    self.accountSymbol.accessibilityDescription = [self.tabGroup toolTipForSegment:account];
    [self.tabGroup setImage:self.accountSymbol forSegment:account];
    NSURL *source = url ? [NSURL URLWithString:url] : nil;
    if (!source) return;
    self.avatarTask = [NSURLSession.sharedSession dataTaskWithURL:source completionHandler:^(NSData *data, NSURLResponse *response, NSError *error) {
        if (error || ![response isKindOfClass:NSHTTPURLResponse.class]) return;
        NSInteger status = ((NSHTTPURLResponse *)response).statusCode;
        if (status < 200 || status >= 300 || !data.length) return;
        dispatch_async(dispatch_get_main_queue(), ^{
            if (![self.accountAvatarURL isEqualToString:url]) return;
            NSImage *image = [[NSImage alloc] initWithData:data];
            CGFloat side = MIN(image.size.width, image.size.height);
            if (side <= 0) return;
            NSRect crop = NSMakeRect((image.size.width - side) / 2, (image.size.height - side) / 2, side, side);
            NSImage *avatar = [NSImage imageWithSize:NSMakeSize(20, 20) flipped:NO drawingHandler:^BOOL(NSRect bounds) {
                [[NSBezierPath bezierPathWithOvalInRect:bounds] addClip];
                [image drawInRect:bounds fromRect:crop operation:NSCompositingOperationSourceOver fraction:1];
                return YES;
            }];
            avatar.accessibilityDescription = [self.tabGroup toolTipForSegment:account];
            [self.tabGroup setImage:avatar forSegment:account];
        });
    }];
    [self.avatarTask resume];
}

- (BOOL)render:(id)value {
    if (value == NSNull.null) {
        [self hide];
        return YES;
    }
    if (![value isKindOfClass:NSDictionary.class]) {
        [self hide];
        return NO;
    }
    NSDictionary *state = value;
    WKWebView *webView = self.webView;
    NSView *parent = webView.superview;
    NSArray<NSString *> *ids = NavigationIDs();
    NSArray *items = state[@"items"];
    NSDictionary *search = state[@"search"];
    NSNumber *viewportHeight = state[@"viewportHeight"];
    NSUInteger selected = [ids indexOfObject:state[@"selected"] ?: NSNull.null];
    NSRect capsuleFrame, searchFrame;
    if (!parent || selected == NSNotFound || [state[@"vertical"] isEqual:@YES]
        || ![viewportHeight isKindOfClass:NSNumber.class] || !isfinite(viewportHeight.doubleValue) || viewportHeight.doubleValue <= 0
        || ![items isKindOfClass:NSArray.class] || items.count != ids.count
        || !CRNavigationFrame(webView, viewportHeight.doubleValue, state[@"frame"], &capsuleFrame)
        || (search && (![search isKindOfClass:NSDictionary.class] || ![search[@"label"] isKindOfClass:NSString.class]
                       || !CRNavigationFrame(webView, viewportHeight.doubleValue, search[@"frame"], &searchFrame)))) {
        [self hide];
        return NO;
    }
    NSString *presentation = [state[@"presentation"] isKindOfClass:NSString.class] ? state[@"presentation"] : nil;
    BOOL covered = [presentation isEqualToString:@"covered"];
    BOOL inactive = [presentation isEqualToString:@"inactive"];
    BOOL interactive = !covered && !inactive;
    self.tabGroup.enabled = interactive;
    self.background.interactive = interactive;
    self.background.accessibilityHidden = !interactive;
    self.tabGroup.selectedSegmentBezelColor = NavigationAccent(state[@"accent"]);
    BOOL showLabels = NSWidth(capsuleFrame) >= 480;
    for (NSUInteger index = 0; index < items.count; index++) {
        NSDictionary *item = items[index];
        if (![item isKindOfClass:NSDictionary.class] || ![ids[index] isEqual:item[@"id"]]
            || ![item[@"label"] isKindOfClass:NSString.class]) {
            [self hide];
            return NO;
        }
        NSString *label = item[@"label"];
        [self.tabGroup setLabel:showLabels ? label : @"" forSegment:index];
        [self.tabGroup setToolTip:label forSegment:index];
        [self.tabGroup imageForSegment:index].accessibilityDescription = label;
        [self.tabGroup setEnabled:interactive && ![item[@"disabled"] isEqual:@YES] forSegment:index];
    }

    [self updateAccountAvatar:state[@"accountAvatar"]];

    if (self.background.superview != parent) {
        [parent addSubview:self.background positioned:NSWindowAbove relativeTo:webView];
        [parent addSubview:self.searchButton positioned:NSWindowAbove relativeTo:self.background];
    }

    NSAppearance *appearance = [NSAppearance appearanceNamed:[state[@"dark"] isEqual:@YES] ? NSAppearanceNameDarkAqua : NSAppearanceNameAqua];
    self.background.appearance = appearance;
    // Prefer full labels in the largest system size that fits.
#if __MAC_OS_X_VERSION_MAX_ALLOWED >= 260000
    if (@available(macOS 26.0, *)) {
        self.tabGroup.controlSize = NSControlSizeExtraLarge;
        if (showLabels && self.tabGroup.intrinsicContentSize.width > NSWidth(capsuleFrame)) {
            self.tabGroup.controlSize = NSControlSizeLarge;
        }
    }
#endif
    if (showLabels && self.tabGroup.intrinsicContentSize.width > NSWidth(capsuleFrame)) {
        for (NSInteger index = 0; index < self.tabGroup.segmentCount; index++) {
            [self.tabGroup setLabel:@"" forSegment:index];
        }
    }
    // The system track is translucent. Blur scrolling content underneath
    // without drawing or positioning the selected segment ourselves.
    CGFloat height = MIN(self.tabGroup.intrinsicContentSize.height, NSHeight(capsuleFrame));
    self.background.frame = NSInsetRect(capsuleFrame, 0, (NSHeight(capsuleFrame) - height) / 2);
    self.tabGroup.frame = self.background.bounds;
    if (self.tabGroup.selectedSegment != (NSInteger)selected) self.tabGroup.selectedSegment = selected;
    self.background.hidden = covered;

    self.searchButton.hidden = covered || search == nil;
    self.searchButton.enabled = interactive && search != nil;
    self.searchButton.accessibilityHidden = !self.searchButton.enabled;
    if (search) {
        BOOL expanded = [search[@"expanded"] isEqual:@YES];
        self.searchButton.appearance = appearance;
        self.searchButton.frame = searchFrame;
        self.searchButton.image = expanded ? self.closeIcon : self.searchIcon;
        self.searchButton.accessibilityLabel = search[@"label"];
        self.searchButton.accessibilityExpanded = expanded;
        self.searchButton.toolTip = search[@"label"];
    }
    return YES;
}

- (void)sendAction:(NSString *)action {
    // All action IDs are constants from this adapter. Only the local main document receives them.
    NSString *script = [NSString stringWithFormat:@"window.dispatchEvent(new CustomEvent('cuberoot:mac-primary-navigation', {detail: '%@'}))", action];
    [self.webView evaluateJavaScript:script completionHandler:nil];
}

- (void)switchTab:(NSSegmentedControl *)sender {
    NSInteger index = sender.selectedSegment;
    NSArray<NSString *> *ids = NavigationIDs();
    if (!sender.enabled || index < 0 || index >= (NSInteger)ids.count || ![sender isEnabledForSegment:index]) return;
    NSEventType event = NSApp.currentEvent.type;
    if (index == 0 && (event == NSEventTypeLeftMouseUp || event == NSEventTypeLeftMouseDown)) {
        [self.webView.window makeFirstResponder:self.webView];
    }
    [self sendAction:ids[index]];
}

- (void)toggleSearch:(NSButton *)sender {
    if (!sender.enabled) return;
    [self sendAction:@"search"];
}

@end

bool cuberoot_render_primary_navigation(void *pointer, const char *json, const uint8_t *timerSvg, size_t timerSvgLen,
                                        const uint8_t *toolsSvg, size_t toolsSvgLen,
                                        const uint8_t *chatPng, size_t chatPngLen,
                                        const uint8_t *competitionSvg, size_t competitionSvgLen) {
    if (@available(macOS 11.0, *)) {
        WKWebView *webView = (__bridge WKWebView *)pointer;
        NSData *data = [[NSString stringWithUTF8String:json] dataUsingEncoding:NSUTF8StringEncoding];
        id state = [NSJSONSerialization JSONObjectWithData:data options:NSJSONReadingFragmentsAllowed error:nil];
        static char navigationKey;
        CubeRootPrimaryNavigation *navigation = objc_getAssociatedObject(webView, &navigationKey);
        if (!navigation && state == NSNull.null) return true;
        if (!navigation) {
            NSImage *timerIcon = [[NSImage alloc] initWithData:[NSData dataWithBytes:timerSvg length:timerSvgLen]];
            NSImage *toolsIcon = [[NSImage alloc] initWithData:[NSData dataWithBytes:toolsSvg length:toolsSvgLen]];
            NSImage *chatIcon = [[NSImage alloc] initWithData:[NSData dataWithBytes:chatPng length:chatPngLen]];
            NSImage *competitionIcon = [[NSImage alloc] initWithData:[NSData dataWithBytes:competitionSvg length:competitionSvgLen]];
            if (!timerIcon || !toolsIcon || !chatIcon || !competitionIcon) return false;
            competitionIcon.template = YES;
            competitionIcon.size = NSMakeSize(18, 18);
            toolsIcon.template = YES;
            toolsIcon.size = NSMakeSize(18, 18);
            chatIcon.template = NO;
            chatIcon.size = NSMakeSize(20, 20);
            timerIcon.template = YES;
            navigation = [[CubeRootPrimaryNavigation alloc] initWithWebView:webView timerIcon:timerIcon toolsIcon:toolsIcon chatIcon:chatIcon competitionIcon:competitionIcon];
            objc_setAssociatedObject(webView, &navigationKey, navigation, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
        }
        return [navigation render:state];
    }
    return false;
}
