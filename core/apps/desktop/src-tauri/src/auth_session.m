#import <AppKit/AppKit.h>
#import <AuthenticationServices/AuthenticationServices.h>

API_AVAILABLE(macos(10.15))
@interface CubeRootAuthPresentation : NSObject <ASWebAuthenticationPresentationContextProviding>
@property(nonatomic, strong) NSWindow *window;
@end

@implementation CubeRootAuthPresentation
- (ASPresentationAnchor)presentationAnchorForWebAuthenticationSession:(ASWebAuthenticationSession *)session {
    return self.window;
}
@end

int cuberoot_open_auth_session(const char *href) {
    if (@available(macOS 10.15, *)) {
        static ASWebAuthenticationSession *active;
        static CubeRootAuthPresentation *presentation;
        if (active) return 1;
        NSWindow *window = NSApp.keyWindow ?: NSApp.mainWindow;
        if (!window) return -1;
        NSURL *url = [NSURL URLWithString:[NSString stringWithUTF8String:href]];
        presentation = [CubeRootAuthPresentation new];
        presentation.window = window;
        active = [[ASWebAuthenticationSession alloc] initWithURL:url callbackURLScheme:@"me.cuberoot.app"
            completionHandler:^(NSURL *callback, NSError *error) {
                dispatch_async(dispatch_get_main_queue(), ^{
                    active = nil;
                    presentation = nil;
                    // The system delivers this callback to the initiating app, even when
                    // a different installed CubeRoot handles ordinary links for the scheme.
                    if (!error && callback && [NSApp.delegate respondsToSelector:@selector(application:openURLs:)]) {
                        [NSApp.delegate application:NSApp openURLs:@[callback]];
                    }
                });
            }];
        active.presentationContextProvider = presentation;
        if ([active start]) return 1;
        active = nil;
        presentation = nil;
        return -1;
    }
    return 0;
}
