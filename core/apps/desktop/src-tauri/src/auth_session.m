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

typedef void (*CRAppleCompletion)(void *, const char *, const char *, int);

API_AVAILABLE(macos(10.15))
@interface CRAppleLogin : NSObject <ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding>
@property(nonatomic, strong) NSWindow *window;
@property(nonatomic, strong) ASAuthorizationController *controller;
@property(nonatomic) CRAppleCompletion callback;
@property(nonatomic) void *context;
@end

API_AVAILABLE(macos(10.15))
static CRAppleLogin *appleLogin;

@implementation CRAppleLogin
- (ASPresentationAnchor)presentationAnchorForAuthorizationController:(ASAuthorizationController *)controller {
    return self.window;
}

- (void)finish:(NSString *)token code:(NSString *)code cancelled:(BOOL)cancelled {
    if (appleLogin != self) return;
    self.callback(self.context, token.UTF8String, code.UTF8String, cancelled);
    appleLogin = nil;
}

- (void)authorizationController:(ASAuthorizationController *)controller didCompleteWithAuthorization:(ASAuthorization *)authorization {
    if (![authorization.credential isKindOfClass:ASAuthorizationAppleIDCredential.class]) {
        [self finish:nil code:nil cancelled:NO]; return;
    }
    ASAuthorizationAppleIDCredential *credential = (ASAuthorizationAppleIDCredential *)authorization.credential;
    NSString *token = [[NSString alloc] initWithData:credential.identityToken encoding:NSUTF8StringEncoding];
    NSString *code = [[NSString alloc] initWithData:credential.authorizationCode encoding:NSUTF8StringEncoding];
    [self finish:token code:code cancelled:NO];
}

- (void)authorizationController:(ASAuthorizationController *)controller didCompleteWithError:(NSError *)error {
    [self finish:nil code:nil cancelled:[error.domain isEqualToString:ASAuthorizationErrorDomain] && error.code == ASAuthorizationErrorCanceled];
}
@end

void cuberoot_apple_login(const char *nonce, void *context, CRAppleCompletion callback) {
    if (@available(macOS 10.15, *)) {
        NSWindow *window = NSApp.keyWindow ?: NSApp.mainWindow;
        if (window && !appleLogin && [NSBundle.mainBundle.bundleIdentifier isEqualToString:@"me.cuberoot.app"]) {
            ASAuthorizationAppleIDRequest *request = [[ASAuthorizationAppleIDProvider new] createRequest];
            request.requestedScopes = @[ASAuthorizationScopeEmail];
            request.nonce = [NSString stringWithUTF8String:nonce];
            appleLogin = [CRAppleLogin new];
            appleLogin.window = window;
            appleLogin.context = context;
            appleLogin.callback = callback;
            appleLogin.controller = [[ASAuthorizationController alloc] initWithAuthorizationRequests:@[request]];
            appleLogin.controller.delegate = appleLogin;
            appleLogin.controller.presentationContextProvider = appleLogin;
            [appleLogin.controller performRequests];
            return;
        }
    }
    callback(context, NULL, NULL, 0);
}
