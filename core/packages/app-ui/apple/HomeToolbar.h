#import <WebKit/WebKit.h>

/// Install once per Apple app WebView. The adapter runs only in WebKit's isolated world.
void CubeRootInstallHomeToolbar(WKWebView * _Nonnull view, NSString * _Nonnull script)
    API_AVAILABLE(macos(11.0), ios(15.0));

#if TARGET_OS_IOS
@class UIAction;
/// Optional, app-owned action inside the Tools menu, never exposed to web content.
void CubeRootSetHomeMenuAction(WKWebView * _Nonnull view, UIAction * _Nullable action);
#endif
