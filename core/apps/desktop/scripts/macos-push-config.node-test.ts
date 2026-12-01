import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pushEntitlements } from './macos-push-config.ts';

const aps = 'com.apple.developer.aps-environment';
const app = 'com.apple.application-identifier';
const team = 'com.apple.developer.team-identifier';
const fixture = { [team]: 'TEAM', [app]: 'TEAM.me.cuberoot.app', [aps]: 'development', unrelated: true };
test('combines only matching Mac entitlements and keeps the actual APNs environment', () => {
  const base = { [app]: fixture[app], 'com.apple.security.app-sandbox': true };
  assert.deepEqual(pushEntitlements('store', base, fixture), { ...base, [team]: 'TEAM', [aps]: 'development' });
  assert.throws(() => pushEntitlements('direct', {}, fixture));
  assert.throws(() => pushEntitlements('store', base, { ...fixture, [aps]: undefined }));
  assert.throws(() => pushEntitlements('store', base, { ...fixture, [app]: 'OTHER.me.cuberoot.app', [team]: 'OTHER' }));
  assert.equal(pushEntitlements('direct', {}, { ...fixture, [app]: 'TEAM.me.cuberoot.desktop', [aps]: 'production' })[aps], 'production');
});
