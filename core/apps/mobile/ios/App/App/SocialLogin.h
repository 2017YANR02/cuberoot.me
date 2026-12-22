#import <UIKit/UIKit.h>
NS_ASSUME_NONNULL_BEGIN
typedef void (^CRSocialResult)(NSString * _Nullable, NSString * _Nullable, BOOL);
void CRSocialLogin(NSString *provider, NSString *appId, NSString *state, UIViewController *controller, CRSocialResult result);
BOOL CRSocialURL(NSURL *url);
BOOL CRSocialActivity(NSUserActivity *activity);
NS_ASSUME_NONNULL_END
