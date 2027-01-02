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
@class CRSegmentRow;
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
@property(nonatomic, strong) WKFrameInfo *segmentSource;
- (void)selectSegment:(NSString *)key index:(NSInteger)index choice:(NSString *)choice;
#if TARGET_OS_OSX
@property(nonatomic, copy) NSDictionary<NSString *, NSImage *> *icons;
@property(nonatomic, strong) NSView *bar;
@property(nonatomic, strong) NSStackView *buttons;
@property(nonatomic, strong) NSView *segmentClip;
@property(nonatomic, copy) NSDictionary<NSString *, NSControl *> *localControls;
@property(nonatomic, copy) NSDictionary<NSString *, NSDictionary *> *localGroups;
#else
@property(nonatomic, strong) UIToolbar *bar;
#if TARGET_OS_IOS
@property(nonatomic, copy) NSDictionary<NSString *, CRSegmentRow *> *segmentRows;
// Strong so the observed scroll view cannot be freed while this object still observes it.
@property(nonatomic, strong) UIScrollView *segmentScroll;
@property(nonatomic, strong) UIView *segmentClip;
- (void)changeSegment:(UISegmentedControl *)sender;
- (void)changeToggle:(UISwitch *)sender;
#endif
#endif
@end

static CRImage *CRAppearanceImage(NSDictionary *item) API_AVAILABLE(macos(11.0), ios(15.0)) {
    NSString *symbol = item[@"symbol"];
    CRColor *color = CRHomeTint(item[@"tint"]);
#if TARGET_OS_OSX
    if (symbol.length) return [NSImage imageWithSystemSymbolName:symbol accessibilityDescription:nil];
    if (!color) return nil;
    return [NSImage imageWithSize:NSMakeSize(16, 16) flipped:NO drawingHandler:^BOOL(NSRect rect) {
        NSBezierPath *circle = [NSBezierPath bezierPathWithOvalInRect:NSInsetRect(rect, 2, 2)];
        [color setFill];
        [circle fill];
        [NSColor.separatorColor setStroke];
        [circle stroke];
        return YES;
    }];
#else
    if (symbol.length) return [UIImage systemImageNamed:symbol];
    if (!color) return nil;
    UIGraphicsImageRenderer *renderer = [[UIGraphicsImageRenderer alloc] initWithSize:CGSizeMake(16, 16)];
    return [renderer imageWithActions:^(UIGraphicsImageRendererContext *context) {
        UIBezierPath *circle = [UIBezierPath bezierPathWithOvalInRect:CGRectMake(2, 2, 12, 12)];
        [color setFill];
        [circle fill];
        [UIColor.separatorColor setStroke];
        [circle stroke];
    }];
#endif
}

#if TARGET_OS_OSX
// Keep WebKit hit-testing outside the controls, including under the header.
@interface CRSegmentClip : NSView
@end
@implementation CRSegmentClip
- (BOOL)isFlipped { return self.superview.isFlipped; }
- (NSView *)hitTest:(NSPoint)point {
    if (!NSPointInRect(point, self.frame)) return nil;
    NSView *hit = [super hitTest:point];
    return hit == self ? nil : hit;
}
@end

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

#if TARGET_OS_IOS
// A long row (e.g. English results tabs on a phone) scrolls independently.
@interface CRSegmentRow : UIScrollView <UIGestureRecognizerDelegate>
@property(nonatomic, strong) UISegmentedControl *control;
@property(nonatomic, strong) UISwitch *toggle;
@property(nonatomic, strong) UIButton *menuButton;
@property(nonatomic) NSInteger menuIndex;
@property(nonatomic, strong) UITapGestureRecognizer *overflowTap;
@property(nonatomic, weak) UIScrollView *documentScroll;
@property(nonatomic, strong) UIPanGestureRecognizer *verticalPan;
@property(nonatomic, copy) NSArray<NSDictionary *> *items;
@property(nonatomic) CGRect documentBox;
@property(nonatomic) BOOL fixed;
@end
@implementation CRSegmentRow
- (void)layoutSubviews {
    [super layoutSubviews];
    CGRect bounds = self.bounds;
    CGFloat width = bounds.size.width;
    if (width <= 0 || self.contentSize.width <= width + 1) {
        self.layer.mask = nil;
        return;
    }
    // The mask follows the viewport, including during momentum and elastic overscroll.
    [CATransaction begin];
    [CATransaction setDisableActions:YES];
    CAGradientLayer *fade = (CAGradientLayer *)self.layer.mask;
    if (!fade) {
        fade = [CAGradientLayer layer];
        fade.startPoint = CGPointMake(0, 0.5);
        fade.endPoint = CGPointMake(1, 0.5);
        id clear = (__bridge id)UIColor.clearColor.CGColor;
        id solid = (__bridge id)UIColor.blackColor.CGColor;
        fade.colors = @[clear, solid, solid, clear];
        self.layer.mask = fade;
    }
    fade.frame = bounds;
    CGFloat edge = MIN(28, width / 4);
    CGFloat left = MAX(0, CGRectGetMinX(bounds));
    CGFloat right = MAX(0, self.contentSize.width - CGRectGetMaxX(bounds));
    fade.locations = @[@0, @(MIN(edge, left) / width), @(1 - MIN(edge, right) / width), @1];
    [CATransaction commit];
}

// The overlay is a sibling of the web scroller. A vertical gesture starting on
// a row should move the document, while horizontal gestures stay with the row.
- (BOOL)gestureRecognizerShouldBegin:(UIGestureRecognizer *)gesture {
    if (gesture != self.verticalPan) return [super gestureRecognizerShouldBegin:gesture];
    CGPoint velocity = [self.verticalPan velocityInView:self.superview];
    UIScrollView *scroll = self.documentScroll;
    return fabs(velocity.y) > fabs(velocity.x) && scroll.scrollEnabled &&
        scroll.contentSize.height > scroll.bounds.size.height;
}

- (void)panDocument:(UIPanGestureRecognizer *)pan {
    UIScrollView *scroll = self.documentScroll;
    if (!scroll || pan.state == UIGestureRecognizerStateCancelled) return;
    CGFloat delta = [pan translationInView:self.superview].y;
    [pan setTranslation:CGPointZero inView:self.superview];
    BOOL ended = pan.state == UIGestureRecognizerStateEnded;
    if (ended) delta += [pan velocityInView:self.superview].y * 0.15;
    CGFloat top = -scroll.adjustedContentInset.top;
    CGFloat bottom = scroll.contentSize.height + scroll.adjustedContentInset.bottom - scroll.bounds.size.height;
    CGPoint offset = scroll.contentOffset;
    offset.y = MAX(top, MIN(bottom, offset.y - delta));
    [scroll setContentOffset:offset animated:ended];
}

// UISegmentedControl tracks horizontal drags to change the selection. In
// overflow mode reserve dragging for scrolling and select on a completed tap.
- (UIView *)hitTest:(CGPoint)point withEvent:(UIEvent *)event {
    UIView *hit = [super hitTest:point withEvent:event];
    return hit && self.scrollEnabled ? self : hit;
}

- (void)tapSegment:(UITapGestureRecognizer *)tap {
    CGFloat slot = self.control.bounds.size.width / self.items.count;
    NSInteger index = floor([tap locationInView:self.control].x / slot);
    if (index < 0 || index >= self.items.count || ![self.control isEnabledForSegmentAtIndex:index]) return;
    self.control.selectedSegmentIndex = index;
    [self scrollRectToVisible:CGRectMake(slot * index, 0, slot, self.bounds.size.height) animated:YES];
    [self.control sendActionsForControlEvents:UIControlEventValueChanged];
}

- (void)configureMenu:(NSDictionary *)group target:(CRHomeToolbar *)target {
    NSArray *items = group[@"items"];
    NSInteger index = [group[@"selected"] integerValue];
    if (!self.menuButton) {
        self.menuButton = [UIButton buttonWithType:UIButtonTypeSystem];
        self.menuButton.showsMenuAsPrimaryAction = YES;
        [self addSubview:self.menuButton];
    }
    self.menuButton.frame = self.bounds;
    self.menuButton.accessibilityLabel = group[@"name"];
    if (self.menuIndex == index && [self.items isEqual:items]) return;

    self.menuIndex = index;
    self.items = items;
    NSMutableArray<UIAction *> *actions = [NSMutableArray array];
    NSString *key = group[@"id"];
    __weak CRHomeToolbar *owner = target;
    for (NSUInteger i = 0; i < items.count; i++) {
        NSDictionary *item = items[i];
        UIAction *action = [UIAction actionWithTitle:item[@"label"] image:CRAppearanceImage(item)
            identifier:nil handler:^(UIAction *action) {
                CRHomeToolbar *toolbar = owner;
                if (toolbar.segmentSource && [toolbar.segmentRows[key].items isEqual:items])
                    [toolbar selectSegment:key index:i choice:item[@"key"]];
            }];
        if (i == index) action.state = UIMenuElementStateOn;
        if ([item[@"disabled"] boolValue]) action.attributes = UIMenuElementAttributesDisabled;
        [actions addObject:action];
    }
    self.menuButton.menu = [UIMenu menuWithChildren:actions];
    UIButtonConfiguration *config;
#if __IPHONE_OS_VERSION_MAX_ALLOWED >= 260000
    if (@available(iOS 26.0, *)) config = UIButtonConfiguration.glassButtonConfiguration;
    else
#endif
        config = UIButtonConfiguration.grayButtonConfiguration;
    config.title = actions[index].title;
    config.image = actions[index].image;
    config.imagePadding = 5;
    config.baseForegroundColor = UIColor.labelColor;
    config.contentInsets = NSDirectionalEdgeInsetsMake(0, 6, 0, 6);
    if (@available(iOS 16.0, *)) config.indicator = UIButtonConfigurationIndicatorPopup;
    self.menuButton.configuration = config;
    self.menuButton.accessibilityValue = config.title;
    self.menuButton.titleLabel.adjustsFontSizeToFitWidth = YES;
    self.menuButton.titleLabel.minimumScaleFactor = 0.8;
}

- (void)configure:(NSDictionary *)group target:(CRHomeToolbar *)target {
    self.fixed = [group[@"fixed"] boolValue];
    if (self.documentScroll && !self.verticalPan) {
        self.verticalPan = [[UIPanGestureRecognizer alloc] initWithTarget:self action:@selector(panDocument:)];
        // Once UISegmentedControl starts tracking, it takes over the drag.
        // Resolve the direction first, then release taps and horizontal drags to it.
        self.verticalPan.delaysTouchesBegan = YES;
        self.verticalPan.maximumNumberOfTouches = 1;
        self.verticalPan.delegate = self;
        [self addGestureRecognizer:self.verticalPan];
    }
    self.verticalPan.enabled = self.documentScroll != nil;
    CGRect box = CGRectMake([group[@"x"] doubleValue], [group[@"y"] doubleValue],
                            [group[@"width"] doubleValue], [group[@"height"] doubleValue]);
    if (group[@"kind"]) {
        self.documentBox = box;
        self.frame = box;
        self.scrollEnabled = NO;
        if ([group[@"kind"] isEqual:@"menu"]) {
            [self configureMenu:group target:target];
        } else {
            if (!self.toggle) {
                self.toggle = [UISwitch new];
                self.toggle.accessibilityIdentifier = group[@"id"];
                [self.toggle addTarget:target action:@selector(changeToggle:) forControlEvents:UIControlEventValueChanged];
                [self addSubview:self.toggle];
            }
            self.items = group[@"items"];
            self.toggle.accessibilityLabel = group[@"name"];
            self.toggle.on = [group[@"selected"] boolValue];
            self.toggle.center = CGPointMake(CGRectGetMidX(self.bounds), CGRectGetMidY(self.bounds));
            self.clipsToBounds = NO;
        }
        return;
    }
    NSArray *items = group[@"items"];
    BOOL rebuild = ![self.items isEqual:items];
    if (rebuild) {
        [self.control removeFromSuperview];
        self.items = items;
        self.showsHorizontalScrollIndicator = NO;
        self.contentInsetAdjustmentBehavior = UIScrollViewContentInsetAdjustmentNever;
        self.control = [UISegmentedControl new];
        self.control.accessibilityIdentifier = group[@"id"];
        [self.control addTarget:target action:@selector(changeSegment:) forControlEvents:UIControlEventValueChanged];
        [self addSubview:self.control];
        for (NSUInteger i = 0; i < items.count; i++) {
            NSDictionary *item = items[i];
            NSString *symbol = item[@"symbol"];
            UIImage *image = symbol.length ? [UIImage systemImageNamed:symbol] : nil;
            if (image) {
                image.accessibilityLabel = item[@"label"];
                [self.control insertSegmentWithImage:image atIndex:i animated:NO];
            } else [self.control insertSegmentWithTitle:item[@"label"] atIndex:i animated:NO];
            [self.control setEnabled:![item[@"disabled"] boolValue] forSegmentAtIndex:i];
        }
    }
    self.control.accessibilityLabel = group[@"name"];
    CGFloat width = MAX(box.size.width, [group[@"contentWidth"] doubleValue]);
    // Let short titles give space to long ones before resorting to scrolling.
    self.control.apportionsSegmentWidthsByContent = width > box.size.width + 1;
    if (self.control.apportionsSegmentWidthsByContent) {
        if (self.control.intrinsicContentSize.width <= box.size.width) width = box.size.width;
        else self.control.apportionsSegmentWidthsByContent = NO;
    }
    NSInteger index = [group[@"selected"] integerValue];
    BOOL reveal = rebuild || self.control.selectedSegmentIndex != index ||
        self.contentSize.width != width || self.bounds.size.width != box.size.width;
    self.documentBox = box;
    self.frame = box;
    self.contentSize = CGSizeMake(width, box.size.height);
    self.scrollEnabled = width > box.size.width + 1;
    if (self.scrollEnabled && !self.overflowTap) {
        self.overflowTap = [[UITapGestureRecognizer alloc] initWithTarget:self action:@selector(tapSegment:)];
        [self addGestureRecognizer:self.overflowTap];
    }
    self.overflowTap.enabled = self.scrollEnabled;
    if (!self.scrollEnabled) self.contentOffset = CGPointZero;
    self.control.frame = CGRectMake(0, 0, width, box.size.height);
    self.control.selectedSegmentIndex = index;
    if (reveal && self.scrollEnabled && index >= 0) {
        CGFloat slot = width / items.count;
        CGFloat inset = MIN(28, MAX(0, (box.size.width - slot) / 2));
        CGRect target = CGRectInset(CGRectMake(slot * index, 0, slot, box.size.height), -inset, 0);
        [self scrollRectToVisible:CGRectIntersection(target, self.control.frame) animated:NO];
    }
}
@end

// Clip to the Tools viewport without intercepting touches on the results.
@interface CRSegmentClip : UIView
@end
@implementation CRSegmentClip
- (UIView *)hitTest:(CGPoint)point withEvent:(UIEvent *)event {
    UIView *hit = [super hitTest:point withEvent:event];
    return hit == self ? nil : hit;
}
@end
#endif

@implementation CRHomeToolbar
#if TARGET_OS_IOS
static char CRScrollContext;
- (void)dealloc {
    [self.segmentScroll removeObserver:self forKeyPath:@"contentOffset" context:&CRScrollContext];
}

- (void)hideSegments {
    [self.segmentScroll removeObserver:self forKeyPath:@"contentOffset" context:&CRScrollContext];
    self.segmentScroll = nil;
    self.segmentRows = nil;
    self.segmentSource = nil;
    [self.segmentClip removeFromSuperview];
    self.segmentClip = nil;
}

- (void)positionSegments {
    UIScrollView *scroll = self.segmentScroll;
    for (CRSegmentRow *row in self.segmentRows.allValues) {
        row.hidden = !row.fixed && (!scroll.window || scroll.hidden);
        if (!row.hidden) row.frame = row.fixed ? row.documentBox : [scroll convertRect:row.documentBox toView:self.segmentClip];
    }
}

- (void)observeValueForKeyPath:(NSString *)keyPath ofObject:(id)object change:(NSDictionary *)change context:(void *)context {
    if (context == &CRScrollContext) [self positionSegments];
    else [super observeValueForKeyPath:keyPath ofObject:object change:change context:context];
}

// Match an iframe or a scrolling panel by viewport, without WebKit class names.
- (UIScrollView *)segmentScroller:(CGRect)viewport {
    NSMutableArray<UIView *> *pending = [self.webView.scrollView.subviews mutableCopy];
    UIScrollView *match = nil;
    while (pending.count) {
        UIView *view = pending.lastObject;
        [pending removeLastObject];
        if (view.hidden || !view.alpha) continue;
        [pending addObjectsFromArray:view.subviews];
        if (![view isKindOfClass:UIScrollView.class]) continue;
        CGRect box = [view convertRect:view.bounds toView:self.webView];
        if (fabs(box.origin.x - viewport.origin.x) > 2 || fabs(box.origin.y - viewport.origin.y) > 2 ||
            fabs(box.size.width - viewport.size.width) > 2 || fabs(box.size.height - viewport.size.height) > 2) continue;
        if (match) return nil;
        match = (UIScrollView *)view;
    }
    return match;
}

- (BOOL)showSegments:(NSDictionary *)state inFrame:(WKFrameInfo *)frame {
    if (UIAccessibilityIsVoiceOverRunning()) return NO;
    NSArray *groups = state[@"segments"];
    CGRect viewport = CGRectMake([state[@"frameX"] doubleValue], [state[@"frameY"] doubleValue],
                                 [state[@"frameWidth"] doubleValue], [state[@"frameHeight"] doubleValue]);
    BOOL needsScroll = NO;
    for (NSDictionary *group in groups) {
        NSArray *items = group[@"items"];
        NSInteger selected = [group[@"selected"] integerValue];
        if (items.count < 2 || selected < 0 || selected >= items.count) return NO;
        if (![group[@"fixed"] boolValue]) needsScroll = YES;
    }
    UIScrollView *scroll = needsScroll ? [self segmentScroller:viewport] : nil;
    if (needsScroll && !scroll) return NO;
    if (scroll != self.segmentScroll) {
        [self hideSegments];
        self.segmentScroll = scroll;
        [scroll addObserver:self forKeyPath:@"contentOffset" options:0 context:&CRScrollContext];
    }
    self.segmentSource = frame;
    if (!self.segmentClip) {
        self.segmentClip = [CRSegmentClip new];
        self.segmentClip.clipsToBounds = YES;
    }
    NSDictionary *clip = state[@"clipBox"];
    CGRect bounds = clip ? CGRectMake([clip[@"x"] doubleValue], [clip[@"y"] doubleValue],
                                       [clip[@"width"] doubleValue], [clip[@"height"] doubleValue]) : viewport;
    self.segmentClip.frame = bounds;
    self.segmentClip.bounds = CGRectOffset(bounds, -viewport.origin.x, -viewport.origin.y);
    self.segmentClip.overrideUserInterfaceStyle = [state[@"dark"] boolValue] ? UIUserInterfaceStyleDark : UIUserInterfaceStyleLight;
    if (!self.segmentClip.superview) [self.webView addSubview:self.segmentClip];
    NSMutableDictionary *rows = [NSMutableDictionary dictionary];
    for (NSDictionary *group in groups) {
        NSString *key = group[@"id"];
        CRSegmentRow *row = self.segmentRows[key] ?: [CRSegmentRow new];
        NSDictionary *panel = group[@"scrollBox"];
        UIScrollView *container = [group[@"fixed"] boolValue] ? nil : scroll;
        if (panel) {
            CGRect rect = CGRectMake([panel[@"x"] doubleValue], [panel[@"y"] doubleValue],
                                     [panel[@"width"] doubleValue], [panel[@"height"] doubleValue]);
            container = [self segmentScroller:rect];
        }
        row.documentScroll = container;
        [row configure:group target:self];
        if (!row.superview) [self.segmentClip addSubview:row];
        rows[key] = row;
    }
    for (NSString *key in self.segmentRows) {
        if (!rows[key]) [self.segmentRows[key] removeFromSuperview];
    }
    self.segmentRows = rows;
    [self positionSegments];
    return YES;
}

- (void)changeToggle:(UISwitch *)sender {
    NSString *key = sender.accessibilityIdentifier;
    CRSegmentRow *row = self.segmentRows[key];
    if (row.toggle != sender || !self.segmentSource) return;
    NSInteger index = sender.on ? 1 : 0;
    [self selectSegment:key index:index choice:row.items[index][@"key"]];
}

- (void)changeSegment:(UISegmentedControl *)sender {
    NSInteger index = sender.selectedSegmentIndex;
    NSString *key = sender.accessibilityIdentifier;
    CRSegmentRow *row = self.segmentRows[key];
    if (row.control != sender || !self.segmentSource || index < 0 || index >= row.items.count) return;
    [self selectSegment:key index:index choice:row.items[index][@"key"]];
}
#elif TARGET_OS_OSX
- (void)hideSegments {
    for (NSControl *control in self.localControls.allValues) [control removeFromSuperview];
    [self.segmentClip removeFromSuperview];
    self.segmentClip = nil;
    self.localControls = nil;
    self.localGroups = nil;
    self.segmentSource = nil;
}

// AppKit uses viewport coordinates for local sign-in, settings and training controls.
- (BOOL)showSegments:(NSDictionary *)state inFrame:(WKFrameInfo *)frame {
    NSArray *groups = state[@"segments"];
    if (!groups.count || !self.webView.superview) return NO;
    NSRect clip = self.webView.frame;
    if (state[@"clipBox"] && !CRNavigationFrame(self.webView, [state[@"frameHeight"] doubleValue], state[@"clipBox"], &clip)) return NO;
    if (!self.segmentClip) {
        self.segmentClip = [CRSegmentClip new];
        if (@available(macOS 14.0, *)) self.segmentClip.clipsToBounds = YES;
        [self.webView.superview addSubview:self.segmentClip];
    }
    self.segmentClip.frame = clip;
    self.segmentClip.bounds = clip;
    NSMutableDictionary *controls = [NSMutableDictionary dictionary];
    NSMutableDictionary *models = [NSMutableDictionary dictionary];
    for (NSDictionary *group in groups) {
        NSString *key = group[@"id"];
        NSArray *items = group[@"items"];
        NSInteger selected = [group[@"selected"] integerValue];
        NSRect box;
        if (![group[@"fixed"] boolValue] || items.count < 2 || selected < 0 || (NSUInteger)selected >= items.count ||
            !CRNavigationFrame(self.webView, [state[@"frameHeight"] doubleValue], group, &box)) return NO;
        NSControl *control = self.localControls[key];
        BOOL rebuild = ![self.localGroups[key][@"items"] isEqual:items];
        if ([group[@"kind"] isEqual:@"menu"]) {
            NSPopUpButton *popup = (NSPopUpButton *)control ?: [[NSPopUpButton alloc] initWithFrame:NSZeroRect pullsDown:NO];
            if (rebuild) {
                [popup removeAllItems];
                popup.autoenablesItems = NO;
                for (NSDictionary *item in items) {
                    [popup addItemWithTitle:item[@"label"]];
                    popup.lastItem.image = CRAppearanceImage(item);
                    popup.lastItem.enabled = ![item[@"disabled"] boolValue];
                }
            }
            [popup selectItemAtIndex:selected];
            control = popup;
        } else if ([group[@"kind"] isEqual:@"toggle"]) {
            NSSwitch *toggle = (NSSwitch *)control ?: [NSSwitch new];
            toggle.state = selected ? NSControlStateValueOn : NSControlStateValueOff;
            control = toggle;
        } else {
            NSSegmentedControl *segments = (NSSegmentedControl *)control ?: [NSSegmentedControl new];
            if (rebuild) {
                segments.segmentCount = items.count;
                segments.trackingMode = NSSegmentSwitchTrackingSelectOne;
                for (NSUInteger i = 0; i < items.count; i++) {
                    [segments setLabel:items[i][@"label"] forSegment:i];
                    [segments setEnabled:![items[i][@"disabled"] boolValue] forSegment:i];
                }
            }
            segments.selectedSegment = selected;
            control = segments;
        }
        control.identifier = key;
        control.target = self;
        control.action = @selector(changeLocalControl:);
        control.accessibilityLabel = group[@"name"];
        control.appearance = [NSAppearance appearanceNamed:[state[@"dark"] boolValue] ? NSAppearanceNameDarkAqua : NSAppearanceNameAqua];
        NSSize size = control.intrinsicContentSize;
        if ([control isKindOfClass:NSSegmentedControl.class]) size.width = box.size.width;
        control.frame = NSMakeRect(NSMaxX(box) - size.width, NSMidY(box) - size.height / 2, size.width, size.height);
        controls[key] = control;
        models[key] = group;
    }
    for (NSString *key in self.localControls) {
        if (!controls[key]) [self.localControls[key] removeFromSuperview];
    }
    for (NSControl *control in controls.allValues) {
        if (!control.superview) [self.segmentClip addSubview:control];
    }
    self.segmentSource = frame;
    self.localGroups = models;
    self.localControls = controls;
    return YES;
}

- (void)changeLocalControl:(NSControl *)sender {
    NSString *key = sender.identifier;
    if (sender != self.localControls[key] || !self.segmentSource) return;
    NSInteger index;
    if ([sender isKindOfClass:NSPopUpButton.class]) index = [(NSPopUpButton *)sender indexOfSelectedItem];
    else if ([sender isKindOfClass:NSSwitch.class]) index = [(NSSwitch *)sender state] == NSControlStateValueOn;
    else index = [(NSSegmentedControl *)sender selectedSegment];
    NSArray *items = self.localGroups[key][@"items"];
    if (index < 0 || (NSUInteger)index >= items.count) return;
    [self selectSegment:key index:index choice:items[index][@"key"]];
}
#endif

- (void)selectSegment:(NSString *)key index:(NSInteger)index choice:(NSString *)choice {
    [self.webView callAsyncJavaScript:@"globalThis.cubeRootSelectSegment?.(key,index,choice)"
                            arguments:@{@"key": key, @"index": @(index), @"choice": choice}
                              inFrame:self.segmentSource inContentWorld:WKContentWorld.defaultClientWorld completionHandler:nil];
}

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

- (void)installToolbar {
#if TARGET_OS_OSX
    self.buttons = [NSStackView new];
    self.buttons.orientation = NSUserInterfaceLayoutOrientationHorizontal;
    self.buttons.spacing = 0;
    self.buttons.alignment = NSLayoutAttributeCenterY;
    self.bar = self.buttons;
#if __MAC_OS_X_VERSION_MAX_ALLOWED >= 260000
    if (@available(macOS 26.0, *)) {
        // AppKit merges adjacent glass buttons while the flexible space stays clear.
        NSGlassEffectContainerView *container = [NSGlassEffectContainerView new];
        container.spacing = 6;
        container.contentView = self.buttons;
        self.bar = container;
    }
#endif
    [self.webView.superview addSubview:self.bar];
#else
    // Let UIKit group the items around the flexible space and own their material.
    self.bar = [UIToolbar new];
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
#if TARGET_OS_OSX
    for (NSView *child in self.buttons.arrangedSubviews.copy) [child removeFromSuperview];
#else
    NSMutableArray *buttons = [NSMutableArray array];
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
        item.bezelStyle = NSBezelStyleToolbar;
#if __MAC_OS_X_VERSION_MAX_ALLOWED >= 260000
        if (@available(macOS 26.0, *)) item.bezelStyle = NSBezelStyleGlass;
#endif
        item.toolTip = label;
        [item setAccessibilityLabel:label];
        item.image = image;
        if (item.image || spec[@"image"]) item.imagePosition = NSImageOnly;
        [self.buttons addArrangedSubview:item];
        [item.widthAnchor constraintGreaterThanOrEqualToConstant:32].active = YES;
        if ([spec[@"leading"] boolValue]) {
            NSView *space = [NSView new];
            [space setContentHuggingPriority:NSLayoutPriorityDefaultLow - 1 forOrientation:NSLayoutConstraintOrientationHorizontal];
            [self.buttons addArrangedSubview:space];
        }
#else
        CRItem *item = [[UIBarButtonItem alloc] initWithImage:image style:UIBarButtonItemStylePlain target:self action:@selector(select:)];
        if (!image && !spec[@"image"]) item.title = label;
        item.accessibilityIdentifier = spec[@"id"];
        item.accessibilityLabel = label;
        [buttons addObject:item];
        if ([spec[@"leading"] boolValue]) {
            [buttons addObject:[UIBarButtonItem flexibleSpaceItem]];
        }
#endif
        item.enabled = ![spec[@"disabled"] boolValue];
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
        self.bar.hidden = !self.toolsVisible || !self.canRestoreToolbar;
#if TARGET_OS_IOS || TARGET_OS_OSX
        if (!self.toolsVisible && [state[@"segments"] isKindOfClass:NSArray.class]) {
            BOOL mounted = [self showSegments:state inFrame:frame];
            if (!mounted) [self hideSegments];
            reply(@(mounted), nil);
            return;
        }
        [self hideSegments];
#endif
        reply(@YES, nil);
        return;
    }
    if (!site || !self.toolsVisible || ![self.session isEqualToString:session] || epoch.integerValue != self.epoch) { reply(@NO, nil); return; }
#if TARGET_OS_IOS
    if ([state[@"segments"] isKindOfClass:NSArray.class]) {
        [self.menu dismiss];
        self.menu = nil;
        self.canRestoreToolbar = NO;
        self.bar.hidden = YES;
        BOOL mounted = [self showSegments:state inFrame:frame];
        if (!mounted) [self hideSegments];
        reply(@(mounted), nil);
        return;
    }
    [self hideSegments];
#endif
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
        self.bar.hidden = YES;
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
    if (!self.bar) [self installToolbar];
    self.source = frame;
    BOOL dark = [state[@"dark"] boolValue];
#if TARGET_OS_OSX
    if (!CRNavigationFrame(webView, [state[@"viewportHeight"] doubleValue], state, &rect)) { reply(@NO, nil); return; }
    self.bar.appearance = [NSAppearance appearanceNamed:dark ? NSAppearanceNameDarkAqua : NSAppearanceNameAqua];
#else
    self.bar.overrideUserInterfaceStyle = dark ? UIUserInterfaceStyleDark : UIUserInterfaceStyleLight;
#endif
    self.bar.frame = rect;
    self.canRestoreToolbar = YES;
    self.bar.hidden = NO;
    if (![self.items isEqual:state[@"items"]]) {
        self.items = state[@"items"];
        [self applyItems:self.items];
    }
    reply(@YES, nil);
}
@end

static CRHomeToolbar *CRInstallHomeToolbar(WKWebView *view, NSString *script) API_AVAILABLE(macos(11.0), ios(15.0)) {
#if TARGET_OS_IOS
    // Keep competition views on the web Glisse segmented control so modals
    // dim and dismiss without swapping between HTML and a UIKit overlay.
    script = [@"globalThis.cubeRootSegmentScope = 'timer+signin+appearance';\n" stringByAppendingString:script];
#elif TARGET_OS_OSX
    script = [@"globalThis.cubeRootSegmentScope = 'signin+appearance+trainer';\n" stringByAppendingString:script];
#endif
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
