#import "HomeMenu.h"
#import <TargetConditionals.h>

#if TARGET_OS_OSX
#import <AppKit/AppKit.h>
@interface CRHomeMenu () <NSTableViewDataSource, NSTableViewDelegate>
@property(nonatomic, strong) NSPanel *panel;
@property(nonatomic, strong) NSTableView *table;
@property(nonatomic, strong) NSButton *closeButton;
#else
#import <UIKit/UIKit.h>
#import <objc/runtime.h>
static char homeMenuActionKey;
UIAction *CRHomeMenuAction(WKWebView *view) {
    return objc_getAssociatedObject(view, &homeMenuActionKey);
}
void CubeRootSetHomeMenuAction(WKWebView *view, UIAction *action) {
    objc_setAssociatedObject(view, &homeMenuActionKey, action, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
}
@interface CRHomeMenu () <UITableViewDataSource, UITableViewDelegate, UIAdaptivePresentationControllerDelegate>
@property(nonatomic, strong) UINavigationController *navigation;
@property(nonatomic, strong) UITableView *table;
@property(nonatomic, strong) UIAction *trackpad;
#endif
@property(nonatomic, copy) NSDictionary *menu;
@property(nonatomic, copy) CRImage *(^image)(NSDictionary *);
@property(nonatomic, copy) void (^select)(NSString *);
@end

@implementation CRHomeMenu
- (instancetype)initWithSelection:(void (^)(NSString *))select image:(CRImage *(^)(NSDictionary *))image {
    if ((self = [super init])) {
        _select = [select copy];
        _image = [image copy];
    }
    return self;
}

- (void)close {
    NSString *key = self.menu[@"close"][@"id"];
    if (key) self.select(key);
}

#if TARGET_OS_OSX
- (NSInteger)numberOfRowsInTableView:(NSTableView *)tableView { return [self.menu[@"rows"] count]; }

- (void)choose:(NSButton *)button { self.select(button.identifier); }

- (NSView *)tableView:(NSTableView *)tableView viewForTableColumn:(NSTableColumn *)column row:(NSInteger)index {
    NSDictionary *row = self.menu[@"rows"][index];
    NSButton *button = [NSButton buttonWithTitle:row[@"label"] target:self action:@selector(choose:)];
    button.identifier = row[@"id"];
    button.bordered = NO;
    button.alignment = NSTextAlignmentLeft;
    button.enabled = ![row[@"disabled"] boolValue];
    NSString *symbol = row[@"expanded"] ? ([row[@"expanded"] boolValue] ? @"chevron.down" : @"chevron.right") : nil;
    button.image = symbol ? [NSImage imageWithSystemSymbolName:symbol accessibilityDescription:nil] : self.image(row);
    if (button.image) button.imagePosition = NSImageLeading;
    button.contentTintColor = CRHomeTint(row[@"tint"]);
    [button setAccessibilityExpanded:[row[@"expanded"] boolValue]];
    NSStackView *cell = [NSStackView stackViewWithViews:@[button]];
    cell.edgeInsets = NSEdgeInsetsMake(0, [row[@"child"] boolValue] ? 28 : 8, 0, 8);
    return cell;
}

- (BOOL)show:(NSDictionary *)menu inWebView:(WKWebView *)webView dark:(BOOL)dark {
    NSWindow *window = webView.window;
    if (!window || (window.attachedSheet && window.attachedSheet != self.panel)) return NO;
    if (!self.panel) {
        self.table = [NSTableView new];
        self.table.headerView = nil;
        self.table.rowHeight = 32;
        self.table.selectionHighlightStyle = NSTableViewSelectionHighlightStyleNone;
        self.table.delegate = self;
        self.table.dataSource = self;
        [self.table addTableColumn:[[NSTableColumn alloc] initWithIdentifier:@"item"]];
        NSScrollView *scroll = [NSScrollView new];
        scroll.hasVerticalScroller = YES;
        scroll.documentView = self.table;
        self.closeButton = [NSButton buttonWithTitle:menu[@"close"][@"label"] target:self action:@selector(close)];
        self.closeButton.keyEquivalent = @"\033";
        NSStackView *stack = [NSStackView stackViewWithViews:@[scroll, self.closeButton]];
        stack.orientation = NSUserInterfaceLayoutOrientationVertical;
        stack.edgeInsets = NSEdgeInsetsMake(8, 12, 12, 12);
        self.panel = [[NSPanel alloc] initWithContentRect:NSMakeRect(0, 0, 440, MIN(520, window.contentView.bounds.size.height * 0.8))
            styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskResizable backing:NSBackingStoreBuffered defer:NO];
        self.panel.contentView = stack;
        [scroll.widthAnchor constraintEqualToAnchor:stack.widthAnchor constant:-24].active = YES;
        [window beginSheet:self.panel completionHandler:nil];
    }
    self.panel.appearance = [NSAppearance appearanceNamed:dark ? NSAppearanceNameDarkAqua : NSAppearanceNameAqua];
    self.panel.title = menu[@"title"];
    self.closeButton.title = menu[@"close"][@"label"];
    if (![self.menu isEqual:menu]) { self.menu = menu; [self.table reloadData]; }
    return YES;
}

- (void)dismiss {
    [self.panel.sheetParent endSheet:self.panel];
    self.panel = nil;
    self.table = nil;
    self.menu = nil;
}
#else
- (NSInteger)tableView:(UITableView *)tableView numberOfRowsInSection:(NSInteger)section { return [self.menu[@"rows"] count]; }

- (UITableViewCell *)tableView:(UITableView *)tableView cellForRowAtIndexPath:(NSIndexPath *)path {
    UITableViewCell *cell = [tableView dequeueReusableCellWithIdentifier:@"item" forIndexPath:path];
    NSDictionary *row = self.menu[@"rows"][path.row];
    UIListContentConfiguration *content = cell.defaultContentConfiguration;
    content.text = row[@"label"];
    content.textProperties.numberOfLines = 0;
    content.image = [row[@"trackpad"] boolValue] ? [UIImage systemImageNamed:@"rectangle.and.hand.point.up.left"] : self.image(row);
    content.imageProperties.tintColor = CRHomeTint(row[@"tint"]);
    BOOL disabled = [row[@"disabled"] boolValue];
    if (disabled) content.textProperties.color = UIColor.tertiaryLabelColor;
    cell.contentConfiguration = content;
    cell.indentationLevel = [row[@"child"] boolValue] ? 1 : 0;
    cell.accessoryView = row[@"expanded"] ? [[UIImageView alloc] initWithImage:[UIImage systemImageNamed:
        [row[@"expanded"] boolValue] ? @"chevron.down" : @"chevron.right"]] : nil;
    cell.accessibilityTraits = UIAccessibilityTraitButton | (disabled ? UIAccessibilityTraitNotEnabled : 0)
        | ([row[@"selected"] boolValue] ? UIAccessibilityTraitSelected : 0);
    cell.accessibilityIdentifier = row[@"id"];
    cell.userInteractionEnabled = !disabled;
    return cell;
}

- (void)tableView:(UITableView *)tableView didSelectRowAtIndexPath:(NSIndexPath *)path {
    [tableView deselectRowAtIndexPath:path animated:YES];
    NSDictionary *row = self.menu[@"rows"][path.row];
    if (self.trackpad && [row[@"trackpad"] boolValue]) {
        UIAction *action = self.trackpad;
        [self.navigation dismissViewControllerAnimated:YES completion:^{
            [[UIControl new] sendAction:action];
        }];
        self.navigation = nil;
        [self close];
        return;
    }
    self.select(row[@"id"]);
}

- (void)presentationControllerDidDismiss:(UIPresentationController *)presentationController {
    // A swipe dismissal ends the presentation. Drop the stale controllers so the menu can present again.
    NSString *key = self.menu[@"close"][@"id"];
    self.navigation = nil;
    self.table = nil;
    self.menu = nil;
    if (key) self.select(key);
}

- (BOOL)show:(NSDictionary *)menu inWebView:(WKWebView *)webView dark:(BOOL)dark {
    if (!self.navigation) {
        UIResponder *parent = webView;
        while (parent && ![parent isKindOfClass:UIViewController.class]) parent = parent.nextResponder;
        UIViewController *presenter = (UIViewController *)parent;
        if (!webView.window || !presenter || presenter.presentedViewController) return NO;
        UITableViewController *page = [[UITableViewController alloc] initWithStyle:UITableViewStyleInsetGrouped];
        self.table = page.tableView;
        self.table.delegate = self;
        self.table.dataSource = self;
        [self.table registerClass:UITableViewCell.class forCellReuseIdentifier:@"item"];
        page.navigationItem.rightBarButtonItem = [[UIBarButtonItem alloc] initWithBarButtonSystemItem:UIBarButtonSystemItemClose
            target:self action:@selector(close)];
        self.trackpad = CRHomeMenuAction(webView);
        self.navigation = [[UINavigationController alloc] initWithRootViewController:page];
        self.navigation.modalPresentationStyle = UIModalPresentationPageSheet;
        self.navigation.presentationController.delegate = self;
        [presenter presentViewController:self.navigation animated:YES completion:nil];
    }
    self.navigation.overrideUserInterfaceStyle = dark ? UIUserInterfaceStyleDark : UIUserInterfaceStyleLight;
    UINavigationItem *header = self.navigation.topViewController.navigationItem;
    header.title = menu[@"title"];
    header.rightBarButtonItem.accessibilityLabel = menu[@"close"][@"label"];
    if (![self.menu isEqual:menu]) { self.menu = menu; [self.table reloadData]; }
    return YES;
}

- (void)dismiss {
    [self.navigation dismissViewControllerAnimated:YES completion:nil];
    self.navigation = nil;
    self.table = nil;
    self.menu = nil;
}
#endif
@end
