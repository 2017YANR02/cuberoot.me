import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

it('only cancels an unanswered iOS social request after returning to the initiating scene', () => {
  const ios = read('ios/App/App/SocialLogin.m');
  expect(ios).toMatch(/enteredBackground:\)[\s\S]*UISceneDidEnterBackgroundNotification[^;]*object:scene/);
  expect(ios).toMatch(/becameActive:\)[\s\S]*UISceneDidActivateNotification[^;]*object:scene/);
  expect(ios).toMatch(/enteredBackground:[^{]*\{\s*\[NSObject cancelPreviousPerformRequestsWithTarget:self\];\s*self.leftForSocial = YES/);
  expect(ios).toMatch(/if \(!self.leftForSocial \|\| self != pending\) return;[\s\S]*@selector\(cancelUnansweredLogin\) withObject:nil afterDelay:1\.2\b/);
  expect(ios).toMatch(/cancelUnansweredLogin \{\s*\[self finish:nil state:nil cancelled:YES\]/);
  expect(ios).toMatch(/if \(self != pending\) return;\s*\[NSNotificationCenter.defaultCenter removeObserver:self\];\s*\[NSObject cancelPreviousPerformRequestsWithTarget:self\]/);
});

it('retains the Android 1200 ms grace bound to the pending social request', () => {
  const android = read('android/app/src/main/java/me/cuberoot/app/NativeAuthPlugin.java');
  expect(android).toContain('CANCEL_GRACE_MS = 1200;');
  expect(android).toMatch(/handleOnPause\(\) \{\s*clearPendingCancel\(\);[\s\S]*leftForSocial = true/);
  expect(android).toMatch(/if \(!leftForSocial \|\| waiting == null\)[\s\S]*SocialCallback.cancelIfPending\(waiting\);[\s\S]*main.postDelayed\(cancel, CANCEL_GRACE_MS\)/);
});
