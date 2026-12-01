#import <AppKit/AppKit.h>
#import <Security/Security.h>
#import <UserNotifications/UserNotifications.h>
#import <objc/runtime.h>

typedef void (*PushReply)(void *, const char *);
typedef void (*PushTap)(const char *);
static NSString *deviceToken;
static BOOL active;
static unsigned long generation;
static PushTap tap;
static BOOL registeredDelegate;

static NSString *environment(void) {
    SecTaskRef task = SecTaskCreateFromSelf(NULL);
    if (!task) return nil;
    id entitlement = CFBridgingRelease(SecTaskCopyValueForEntitlement(task, CFSTR("com.apple.developer.aps-environment"), NULL));
    CFRelease(task);
    if ([entitlement isEqual:@"development"]) return @"sandbox";
    if ([entitlement isEqual:@"production"]) return @"production";
    return nil;
}

static void registered(id self, SEL cmd, NSApplication *app, NSData *data) {
    (void)self; (void)cmd; (void)app;
    if (!active) return;
    NSMutableString *hex = [NSMutableString stringWithCapacity:data.length * 2];
    const unsigned char *bytes = data.bytes;
    for (NSUInteger i = 0; i < data.length; i++) [hex appendFormat:@"%02x", bytes[i]];
    deviceToken = hex;
}

static void registrationFailed(id self, SEL cmd, NSApplication *app, NSError *error) {
    (void)self; (void)cmd; (void)app; (void)error;
    deviceToken = nil;
}

API_AVAILABLE(macos(10.14))
@interface CubeRootNotificationDelegate : NSObject <UNUserNotificationCenterDelegate>
@end
@implementation CubeRootNotificationDelegate
- (void)userNotificationCenter:(UNUserNotificationCenter *)center
       willPresentNotification:(UNNotification *)notification
         withCompletionHandler:(void (^)(UNNotificationPresentationOptions))completion {
    if (@available(macOS 11.0, *)) completion(active ? (UNNotificationPresentationOptionBanner | UNNotificationPresentationOptionSound) : UNNotificationPresentationOptionNone);
    else {
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Wdeprecated-declarations"
        completion(active ? UNNotificationPresentationOptionAlert : UNNotificationPresentationOptionNone);
#pragma clang diagnostic pop
    }
}
- (void)userNotificationCenter:(UNUserNotificationCenter *)center
didReceiveNotificationResponse:(UNNotificationResponse *)response
         withCompletionHandler:(void (^)(void))completion {
    if ([response.actionIdentifier isEqual:UNNotificationDefaultActionIdentifier] && tap) {
        NSDictionary *info = response.notification.request.content.userInfo;
        NSMutableDictionary *fields = [NSMutableDictionary new];
        for (NSString *key in @[@"kind", @"notificationId", @"link", @"recipientUid"]) {
            if ([info[key] isKindOfClass:NSString.class]) fields[key] = info[key];
        }
        NSData *json = [NSJSONSerialization dataWithJSONObject:fields options:0 error:NULL];
        NSString *string = [[NSString alloc] initWithData:json encoding:NSUTF8StringEncoding];
        if (string) tap(string.UTF8String);
    }
    completion();
}
@end

void cuberoot_install_push_taps(PushTap callback) {
    if (@available(macOS 10.14, *)) {
        if (!environment() || ![NSBundle.mainBundle.bundlePath.pathExtension isEqual:@"app"]) return;
        static CubeRootNotificationDelegate *delegate;
        delegate = [CubeRootNotificationDelegate new];
        tap = callback;
        UNUserNotificationCenter.currentNotificationCenter.delegate = delegate;
    }
}

static void replyStatus(NSString *env, BOOL enabled, void *ctx, PushReply reply) {
    NSDictionary *result = @{@"provider": @"apns", @"environment": env ?: @"production",
      @"configured": @(env != nil && registeredDelegate), @"enabled": @(enabled),
      @"clientId": deviceToken ?: NSNull.null};
    NSData *json = [NSJSONSerialization dataWithJSONObject:result options:0 error:NULL];
    NSString *string = [[NSString alloc] initWithData:json encoding:NSUTF8StringEncoding];
    reply(ctx, string.UTF8String);
}

void cuberoot_desktop_push(int action, void *ctx, PushReply reply) {
    dispatch_async(dispatch_get_main_queue(), ^{
        NSString *env = environment();
        if (@available(macOS 10.14, *)) {
            if (!env || !tap) { replyStatus(nil, NO, ctx, reply); return; }
            if (!registeredDelegate && NSApp.delegate) {
                // Tao owns the NSApplication delegate. Add the two optional APNs
                // selectors without replacing the delegate or any existing method.
                Class cls = object_getClass(NSApp.delegate);
                SEL ok = @selector(application:didRegisterForRemoteNotificationsWithDeviceToken:);
                SEL fail = @selector(application:didFailToRegisterForRemoteNotificationsWithError:);
                if (![NSApp.delegate respondsToSelector:ok] && ![NSApp.delegate respondsToSelector:fail]) {
                    registeredDelegate = class_addMethod(cls, ok, (IMP)registered, "v@:@@")
                        && class_addMethod(cls, fail, (IMP)registrationFailed, "v@:@@");
                }
            }
            if (!registeredDelegate) { replyStatus(nil, NO, ctx, reply); return; }
            UNUserNotificationCenter *center = UNUserNotificationCenter.currentNotificationCenter;
            if (action == 2) {
                ++generation;
                active = NO;
                deviceToken = nil;
                [NSApp unregisterForRemoteNotifications];
                [center removeAllDeliveredNotifications];
                replyStatus(env, NO, ctx, reply);
            } else if (action == 1) {
                unsigned long request = ++generation;
                active = YES;
                [center requestAuthorizationWithOptions:(UNAuthorizationOptionAlert | UNAuthorizationOptionSound | UNAuthorizationOptionBadge)
                     completionHandler:^(BOOL granted, NSError *error) {
                    dispatch_async(dispatch_get_main_queue(), ^{
                        BOOL enabled = active && granted && !error && request == generation;
                        if (enabled) [NSApp registerForRemoteNotifications];
                        replyStatus(env, enabled, ctx, reply);
                    });
                }];
            } else {
                [center getNotificationSettingsWithCompletionHandler:^(UNNotificationSettings *settings) {
                    dispatch_async(dispatch_get_main_queue(), ^{
                        replyStatus(env, settings.authorizationStatus == UNAuthorizationStatusAuthorized
                            || settings.authorizationStatus == UNAuthorizationStatusProvisional, ctx, reply);
                    });
                }];
            }
        } else replyStatus(nil, NO, ctx, reply);
    });
}
