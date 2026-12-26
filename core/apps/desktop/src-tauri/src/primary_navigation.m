#import "../../../../packages/app-ui/apple/WebViewport.h"
#import <AppKit/AppKit.h>
#import <WebKit/WebKit.h>
#import <objc/runtime.h>
#include <stdbool.h>

#if __MAC_OS_X_VERSION_MAX_ALLOWED >= 260000

static NSArray<NSString *> *NavigationIDs(void) {
    return @[@"timer", @"tools", @"chat", @"competition", @"account"];
}

API_AVAILABLE(macos(26.0))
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

// Let clicks at the edge of the decorative lens pass through.
API_AVAILABLE(macos(26.0))
@interface CubeRootNavigationLens : NSGlassEffectView
@end

@implementation CubeRootNavigationLens
- (NSView *)hitTest:(NSPoint)point { return nil; }
@end

// Pass pointer hits through to the underlying WebView whenever the bar is inactive.
API_AVAILABLE(macos(26.0))
@interface CubeRootNavigationGroup : NSView
@property (nonatomic) BOOL interactive;
@end

@implementation CubeRootNavigationGroup
- (NSView *)hitTest:(NSPoint)point { return self.interactive ? [super hitTest:point] : nil; }
@end

API_AVAILABLE(macos(26.0))
@interface CubeRootNavigationCapsule : NSGlassEffectView
@property (nonatomic) BOOL interactive;
@end

@implementation CubeRootNavigationCapsule
- (NSView *)hitTest:(NSPoint)point { return self.interactive ? [super hitTest:point] : nil; }
@end

API_AVAILABLE(macos(26.0))
@interface CubeRootPrimaryNavigation : NSObject
@property (nonatomic, weak) WKWebView *webView;
@property (nonatomic, strong) CubeRootNavigationGroup *tabGroup;
@property (nonatomic, strong) NSGlassEffectView *capsule;
@property (nonatomic, strong) NSGlassEffectView *selection;
@property (nonatomic, copy) NSArray<NSButton *> *tabs;
@property (nonatomic, strong) CubeRootNavigationCapsule *searchCapsule;
@property (nonatomic, strong) NSButton *searchButton;
@property (nonatomic, strong) NSImage *searchIcon;
@property (nonatomic, strong) NSImage *closeIcon;
@property (nonatomic, strong) NSImage *accountSymbol;
@property (nonatomic, copy) NSString *accountAvatarURL;
@property (nonatomic, strong) NSURLSessionDataTask *avatarTask;
@property (nonatomic) NSInteger selectedSegment;
@property (nonatomic) NSInteger pressedSegment;
@property (nonatomic) CGFloat pressCenterOffset;
@property (nonatomic) CGFloat pressedCenter;
@property (nonatomic) CGFloat pressStartY;
@property (nonatomic) BOOL trackingLens;
@property (nonatomic) NSRect selectionTarget;
@property (nonatomic) CGFloat verticalDrag;
@property (nonatomic, strong) NSShadow *liftShadow;
@property (nonatomic, strong) NSColor *accent;
- (instancetype)initWithWebView:(WKWebView *)webView timerIcon:(NSImage *)timerIcon toolsIcon:(NSImage *)toolsIcon chatIcon:(NSImage *)chatIcon competitionIcon:(NSImage *)competitionIcon;
- (BOOL)render:(id)state;
@end

@implementation CubeRootPrimaryNavigation

- (instancetype)initWithWebView:(WKWebView *)webView timerIcon:(NSImage *)timerIcon toolsIcon:(NSImage *)toolsIcon chatIcon:(NSImage *)chatIcon competitionIcon:(NSImage *)competitionIcon {
    self = [super init];
    if (!self) return nil;
    _webView = webView;
    _pressedSegment = -1;
    _tabGroup = [[CubeRootNavigationGroup alloc] initWithFrame:NSZeroRect];
    _tabGroup.interactive = YES;
    _tabGroup.accessibilityElement = YES;
    _tabGroup.accessibilityRole = NSAccessibilityTabGroupRole;
    _capsule = [[NSGlassEffectView alloc] initWithFrame:NSZeroRect];
    _capsule.contentView = [[NSView alloc] initWithFrame:NSZeroRect];
    [_tabGroup addSubview:_capsule];
    _tabGroup.wantsLayer = YES;
    _tabGroup.clipsToBounds = NO;
    _liftShadow = [[NSShadow alloc] init];
    _liftShadow.shadowColor = NSColor.shadowColor;
    _liftShadow.shadowOffset = NSMakeSize(0, -3);
    _liftShadow.shadowBlurRadius = 5;
    _selection = [[CubeRootNavigationLens alloc] initWithFrame:NSZeroRect];
    _selection.style = NSGlassEffectViewStyleClear;
    _selection.contentView = [[NSView alloc] initWithFrame:NSZeroRect];
    // Composite the glass over the rail, then draw the native button labels in front.
    [_tabGroup addSubview:_selection];

    NSImageSymbolConfiguration *tabSymbol = [NSImageSymbolConfiguration configurationWithPointSize:15 weight:NSFontWeightMedium];
    NSArray<NSImage *> *icons = @[timerIcon,
        toolsIcon, chatIcon, competitionIcon,
        [[NSImage imageWithSystemSymbolName:@"person.crop.circle" accessibilityDescription:nil] imageWithSymbolConfiguration:tabSymbol]];
    NSMutableArray<NSButton *> *tabs = [NSMutableArray arrayWithCapacity:icons.count];
    for (NSInteger index = 0; index < (NSInteger)icons.count; index++) {
        NSButton *tab = [NSButton buttonWithTitle:@"" image:icons[index]
                                          target:self action:@selector(switchTab:)];
        tab.bordered = NO;
        tab.imagePosition = NSImageLeading;
        tab.imageHugsTitle = YES;
        tab.font = [NSFont systemFontOfSize:NSFont.systemFontSize weight:NSFontWeightMedium];
        tab.tag = index;
        tab.accessibilityRole = NSAccessibilityRadioButtonRole;
        tab.accessibilityChildren = @[];
        [tab addTarget:self action:@selector(pressTab:) forControlEvents:NSControlEventTrackingBegan];
        [tab addTarget:self action:@selector(dragTab:) forControlEvents:NSControlEventTrackingInside
            | NSControlEventTrackingOutside | NSControlEventTrackingEntered | NSControlEventTrackingExited];
        [tab addTarget:self action:@selector(releaseTab:) forControlEvents:
            NSControlEventTrackingEndedInside | NSControlEventTrackingEndedOutside];
        [tab addTarget:self action:@selector(cancelTab:) forControlEvents:NSControlEventTrackingCancelled];
        [_tabGroup addSubview:tab];
        [tabs addObject:tab];
    }
    _accountSymbol = icons[[NavigationIDs() indexOfObject:@"account"]];
    _tabs = [tabs copy];
    _tabGroup.accessibilityTabs = _tabs;
    _tabGroup.accessibilityChildren = _tabs;

    NSImageSymbolConfiguration *searchSymbol = [NSImageSymbolConfiguration configurationWithPointSize:18 weight:NSFontWeightMedium];
    _searchIcon = [[NSImage imageWithSystemSymbolName:@"magnifyingglass" accessibilityDescription:nil] imageWithSymbolConfiguration:searchSymbol];
    _closeIcon = [[NSImage imageWithSystemSymbolName:@"xmark" accessibilityDescription:nil] imageWithSymbolConfiguration:searchSymbol];
    _searchButton = [NSButton buttonWithImage:_searchIcon target:self action:@selector(toggleSearch:)];
    _searchButton.bordered = NO;
    _searchCapsule = [[CubeRootNavigationCapsule alloc] initWithFrame:NSZeroRect];
    _searchCapsule.interactive = YES;
    _searchCapsule.contentView = _searchButton;

#if __MAC_OS_X_VERSION_MAX_ALLOWED >= 270000
    if (@available(macOS 27.0, *)) {
        _capsule.effectIsInteractive = YES;
        _searchCapsule.effectIsInteractive = YES;
    }
#endif
    return self;
}

- (void)hide {
    self.tabGroup.hidden = YES;
    self.tabGroup.interactive = NO;
    self.selectionTarget = NSZeroRect;
    self.pressedSegment = -1;
    self.searchCapsule.hidden = YES;
    self.searchCapsule.interactive = NO;
}

- (NSRect)tabFrame:(NSInteger)index {
    CGFloat width = (NSWidth(self.tabGroup.bounds) - 10) / self.tabs.count;
    return NSMakeRect(5 + width * index, 4, width, NSHeight(self.tabGroup.bounds) - 8);
}

- (void)layoutSelectionAnimated:(BOOL)animated {
    BOOL reduceMotion = NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceMotion;
    BOOL tracking = self.pressedSegment >= 0 && self.trackingLens;
    NSInteger index = tracking ? self.pressedSegment : self.selectedSegment;
    NSRect frame = [self tabFrame:index];
    BOOL raised = tracking && !reduceMotion;
    self.selection.shadow = raised ? self.liftShadow : nil;
    self.selection.tintColor = raised ? nil : [self.accent colorWithAlphaComponent:0.20];
    if (tracking) {
        if (raised) {
            frame = NSInsetRect(frame, -NSWidth(frame) * 0.10, -6);
            frame.origin.y += 5 + self.verticalDrag;
        }
        CGFloat left = self.pressedCenter - NSWidth(frame) / 2;
        CGFloat edge = raised ? -4 : 2;
        frame.origin.x = MAX(edge, MIN(left, NSWidth(self.tabGroup.bounds) - NSWidth(frame) - edge));
    }
    // Repeated web layout updates must leave an in-flight slide to the same target alone.
    if (NSEqualRects(self.selectionTarget, frame)) return;
    self.selectionTarget = frame;
    CGFloat radius = NSHeight(frame) / 2;
    if (animated && !reduceMotion) {
        [NSAnimationContext runAnimationGroup:^(NSAnimationContext *context) {
            context.duration = 0.24;
            context.allowsImplicitAnimation = YES;
            self.selection.animator.frame = frame;
            self.selection.cornerRadius = radius;
        }];
    } else {
        self.selection.frame = frame;
        self.selection.cornerRadius = radius;
    }
}

- (void)updateAccountAvatar:(NSString *)value {
    NSString *url = [value isKindOfClass:NSString.class] && [value.lowercaseString hasPrefix:@"https://"] ? value : nil;
    if (self.accountAvatarURL == url || [self.accountAvatarURL isEqualToString:url]) return;
    [self.avatarTask cancel];
    self.accountAvatarURL = url;
    NSButton *tab = self.tabs[[NavigationIDs() indexOfObject:@"account"]];
    tab.image = self.accountSymbol;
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
            tab.image = [NSImage imageWithSize:NSMakeSize(20, 20) flipped:NO drawingHandler:^BOOL(NSRect bounds) {
                [[NSBezierPath bezierPathWithOvalInRect:bounds] addClip];
                [image drawInRect:bounds fromRect:crop operation:NSCompositingOperationSourceOver fraction:1];
                return YES;
            }];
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
    NSColor *accent = NavigationAccent(state[@"accent"]);
    for (NSUInteger index = 0; index < items.count; index++) {
        NSDictionary *item = items[index];
        if (![item isKindOfClass:NSDictionary.class] || ![ids[index] isEqual:item[@"id"]]
            || ![item[@"label"] isKindOfClass:NSString.class]) {
            [self hide];
            return NO;
        }
        NSString *label = item[@"label"];
        NSButton *tab = self.tabs[index];
        tab.title = NSWidth(capsuleFrame) >= 480 ? label : @"";
        tab.toolTip = label;
        tab.accessibilityLabel = label;
        tab.accessibilityElement = interactive;
        tab.enabled = interactive && ![item[@"disabled"] isEqual:@YES];
        tab.contentTintColor = index == selected && ![ids[index] isEqual:@"competition"] && ![ids[index] isEqual:@"chat"] ? accent : nil;
        tab.accessibilityValue = @(index == selected);
    }

    [self updateAccountAvatar:state[@"accountAvatar"]];

    if (self.tabGroup.superview != parent) {
        [parent addSubview:self.tabGroup positioned:NSWindowAbove relativeTo:webView];
        [parent addSubview:self.searchCapsule positioned:NSWindowAbove relativeTo:self.tabGroup];
    }

    NSAppearance *appearance = [NSAppearance appearanceNamed:[state[@"dark"] isEqual:@YES] ? NSAppearanceNameDarkAqua : NSAppearanceNameAqua];
    self.tabGroup.appearance = appearance;
    BOOL animateSelection = !covered && !self.tabGroup.hidden && !NSIsEmptyRect(self.selection.frame)
        && self.selectedSegment != (NSInteger)selected && NSEqualSizes(self.tabGroup.frame.size, capsuleFrame.size);
    self.tabGroup.frame = capsuleFrame;
    self.capsule.frame = self.tabGroup.bounds;
    self.capsule.cornerRadius = NSHeight(capsuleFrame) / 2;
    self.capsule.contentView.frame = self.capsule.bounds;
    self.accent = accent;
    self.selectedSegment = (NSInteger)selected;
    if (!interactive) self.pressedSegment = -1;
    for (NSButton *tab in self.tabs) tab.frame = [self tabFrame:tab.tag];
    [self layoutSelectionAnimated:animateSelection];
    self.tabGroup.interactive = interactive;
    self.tabGroup.accessibilityElement = interactive;
    self.tabGroup.accessibilityChildren = interactive ? self.tabs : @[];
    self.tabGroup.hidden = covered;

    self.searchCapsule.interactive = interactive && search != nil;
    self.searchCapsule.hidden = covered || search == nil;
    self.searchButton.enabled = interactive && search != nil;
    self.searchButton.accessibilityElement = interactive && search != nil;
    if (search) {
        BOOL expanded = [search[@"expanded"] isEqual:@YES];
        self.searchCapsule.appearance = appearance;
        self.searchCapsule.frame = searchFrame;
        self.searchCapsule.cornerRadius = NSHeight(searchFrame) / 2;
        self.searchButton.frame = self.searchCapsule.bounds;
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

- (void)pressTab:(NSButton *)sender {
    if (!self.tabGroup.interactive) return;
    NSPoint point = [self.tabGroup convertPoint:NSApp.currentEvent.locationInWindow fromView:nil];
    self.pressedSegment = sender.tag;
    self.trackingLens = sender.tag == self.selectedSegment;
    self.pressStartY = point.y;
    self.verticalDrag = 0;
    self.pressedCenter = NSMidX([self tabFrame:sender.tag]);
    self.pressCenterOffset = self.pressedCenter - point.x;
    [self layoutSelectionAnimated:YES];
}

- (void)dragTab:(NSButton *)sender {
    if (self.pressedSegment != sender.tag) return;
    NSPoint point = [self.tabGroup convertPoint:NSApp.currentEvent.locationInWindow fromView:nil];
    CGFloat center = point.x + self.pressCenterOffset;
    if (!self.trackingLens && hypot(center - NSMidX([self tabFrame:sender.tag]), point.y - self.pressStartY) < 3) return;
    self.trackingLens = YES;
    self.pressedCenter = center;
    self.verticalDrag = 4 * tanh((point.y - self.pressStartY) / 12);
    [self layoutSelectionAnimated:NO];
}

- (void)cancelTab:(NSButton *)sender {
    self.pressedSegment = -1;
    [self layoutSelectionAnimated:YES];
}

- (void)releaseTab:(NSButton *)sender {
    if (self.pressedSegment != sender.tag) return;
    NSPoint point = [self.tabGroup convertPoint:NSApp.currentEvent.locationInWindow fromView:nil];
    self.pressedSegment = -1;
    // Settle directly on the drop target, including when the web view is still switching pages.
    for (NSButton *tab in self.tabs) {
        if (tab.enabled && NSPointInRect(point, tab.frame)) {
            self.selectedSegment = tab.tag;
            [self layoutSelectionAnimated:YES];
            if (tab != sender) [self switchTab:tab];
            return;
        }
    }
    [self layoutSelectionAnimated:YES];
}

- (void)switchTab:(NSButton *)sender {
    if (!self.tabGroup.interactive) return;
    NSInteger index = sender.tag;
    NSArray<NSString *> *ids = NavigationIDs();
    if (index < 0 || index >= (NSInteger)ids.count || !sender.enabled) return;
    NSEventType event = NSApp.currentEvent.type;
    if (index == 0 && (event == NSEventTypeLeftMouseUp || event == NSEventTypeLeftMouseDown)) {
        [self.webView.window makeFirstResponder:self.webView];
    }
    [self sendAction:ids[index]];
}

- (void)toggleSearch:(NSButton *)sender {
    if (!self.searchCapsule.interactive || !sender.enabled) return;
    [self sendAction:@"search"];
}

@end

#endif

bool cuberoot_render_primary_navigation(void *pointer, const char *json, const uint8_t *timerSvg, size_t timerSvgLen,
                                        const uint8_t *toolsSvg, size_t toolsSvgLen,
                                        const uint8_t *chatPng, size_t chatPngLen,
                                        const uint8_t *competitionSvg, size_t competitionSvgLen) {
#if __MAC_OS_X_VERSION_MAX_ALLOWED >= 260000
    if (@available(macOS 26.0, *)) {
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
#endif
    return false;
}
