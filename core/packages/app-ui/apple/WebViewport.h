#pragma once
#import <WebKit/WebKit.h>

static inline BOOL CRNavigationFrame(WKWebView *webView, CGFloat viewportHeight, id value, NSRect *result) {
    if (![value isKindOfClass:NSDictionary.class]) return NO;
    NSDictionary *frame = value;
    for (NSString *key in @[@"x", @"y", @"width", @"height"]) {
        if (![frame[key] isKindOfClass:NSNumber.class] || !isfinite([frame[key] doubleValue])) return NO;
    }
    NSRect rect = NSMakeRect([frame[@"x"] doubleValue], [frame[@"y"] doubleValue],
                             [frame[@"width"] doubleValue], [frame[@"height"] doubleValue]);
    if (NSIsEmptyRect(rect)) return NO;
    // The WKWebView can extend under the title bar; DOM coordinates start at the viewport.
    CGFloat bottom = viewportHeight - NSMaxY(rect);
    rect.origin.y = webView.isFlipped ? NSHeight(webView.bounds) - bottom - NSHeight(rect) : bottom;
    *result = [webView convertRect:rect toView:webView.superview];
    return YES;
}
