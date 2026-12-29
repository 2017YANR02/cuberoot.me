#import "SocialLogin.h"

#if CR_SOCIAL
#import "WXApi.h"
#import <DouyinOpenSDK/DouyinOpenSDKAuth.h>
#import <DouyinOpenSDK/DouyinOpenSDKApplicationDelegate.h>

@interface CRLogin : NSObject <WXApiDelegate>
@property(nonatomic, copy) CRSocialResult result;
@property(nonatomic, copy) NSString *state;
@property(nonatomic) BOOL wechat;
@property(nonatomic) BOOL leftForSocial;
@property(nonatomic, strong) DouyinOpenSDKAuthRequest *request;
@end

static CRLogin *pending;

@implementation CRLogin
- (void)finish:(NSString *)code state:(NSString *)state cancelled:(BOOL)cancelled {
    if (self != pending) return;
    [NSNotificationCenter.defaultCenter removeObserver:self];
    [NSObject cancelPreviousPerformRequestsWithTarget:self];
    CRSocialResult callback = self.result;
    self.request = nil;
    pending = nil;
    callback(code, state, cancelled);
}
- (void)enteredBackground:(NSNotification *)notification {
    [NSObject cancelPreviousPerformRequestsWithTarget:self];
    self.leftForSocial = YES;
}
- (void)cancelUnansweredLogin {
    [self finish:nil state:nil cancelled:YES];
}
- (void)becameActive:(NSNotification *)notification {
    if (!self.leftForSocial || self != pending) return;
    self.leftForSocial = NO;
    // The SDK URL can arrive after activation. Match Android and Harmony's grace period.
    [self performSelector:@selector(cancelUnansweredLogin) withObject:nil afterDelay:1.2
                  inModes:@[NSRunLoopCommonModes]];
}
- (void)onResp:(BaseResp *)resp {
    if (![resp isKindOfClass:SendAuthResp.class]) return;
    SendAuthResp *auth = (SendAuthResp *)resp;
    if (auth.state && ![self.state isEqualToString:auth.state]) return;
    [self finish:auth.code state:auth.state cancelled:auth.errCode != 0];
}
@end
#endif

void CRSocialLogin(NSString *provider, NSString *appId, NSString *state, UIViewController *controller, CRSocialResult result) {
#if CR_SOCIAL
    BOOL wechat = [provider isEqualToString:@"wechat"];
    NSString *registered = [NSBundle.mainBundle objectForInfoDictionaryKey:wechat ? @"CRWechatID" : @"CRDouyinID"];
    if (pending || ![registered isEqualToString:appId]) { result(nil, nil, NO); return; }
    CRLogin *login = [CRLogin new];
    login.result = result;
    login.state = state;
    login.wechat = wechat;
    pending = login;
    UIWindowScene *scene = controller.view.window.windowScene;
    NSNotificationCenter *center = NSNotificationCenter.defaultCenter;
    [center addObserver:login selector:@selector(enteredBackground:)
                   name:scene ? UISceneDidEnterBackgroundNotification : UIApplicationDidEnterBackgroundNotification object:scene];
    [center addObserver:login selector:@selector(becameActive:)
                   name:scene ? UISceneDidActivateNotification : UIApplicationDidBecomeActiveNotification object:scene];
    __weak CRLogin *weakLogin = login;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 120 * NSEC_PER_SEC), dispatch_get_main_queue(), ^{
        [weakLogin finish:nil state:nil cancelled:YES];
    });
    if (wechat) {
        if ([WXApi registerApp:appId universalLink:@"https://cuberoot.me/auth/wechat/ios/"] && [WXApi isWXAppInstalled]) {
            SendAuthReq *req = [SendAuthReq new];
            req.scope = @"snsapi_userinfo";
            req.state = state;
            [WXApi sendReq:req completion:^(BOOL sent) {
                if (!sent) [weakLogin finish:nil state:nil cancelled:NO];
            }];
            return;
        }
    } else {
        DouyinOpenSDKApplicationDelegate *delegate = DouyinOpenSDKApplicationDelegate.sharedInstance;
        delegate.openAutoTracker = NO;
        if ([delegate registerAppId:appId]) {
            [delegate application:UIApplication.sharedApplication didFinishLaunchingWithOptions:nil];
            login.request = [DouyinOpenSDKAuthRequest new];
            login.request.permissions = [NSOrderedSet orderedSetWithObject:@"user_info"];
            login.request.state = state;
            if ([login.request sendAuthRequestViewController:controller completeBlock:^(DouyinOpenSDKAuthResponse *resp) {
                [weakLogin finish:resp.code state:resp.state cancelled:!resp.isSucceed];
            }]) return;
        }
    }
    [login finish:nil state:nil cancelled:NO];
#else
    result(nil, nil, NO);
#endif
}

BOOL CRSocialURL(NSURL *url) {
#if CR_SOCIAL
    if (pending.wechat) return [WXApi handleOpenURL:url delegate:pending];
    if (pending) return [DouyinOpenSDKApplicationDelegate.sharedInstance application:UIApplication.sharedApplication openURL:url sourceApplication:nil annotation:nil];
#endif
    return NO;
}
BOOL CRSocialActivity(NSUserActivity *activity) {
#if CR_SOCIAL
    if (pending.wechat) return [WXApi handleOpenUniversalLink:activity delegate:pending];
#endif
    return NO;
}
