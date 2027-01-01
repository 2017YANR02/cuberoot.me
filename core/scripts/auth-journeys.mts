import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { device, miniChoice, phoneToMiniAndApp } from './auth-clients.mts';
import { miniRuntime, checkHandoff } from './auth-native.mts';
import { address, phone, pin, type Scenario, type Session } from './auth-scenario.mts';
import type { Plan } from './auth-matrix.mts';

export const journeys: Plan[] = [];
function test(id: string, title: string, run: Plan['run']) {
  journeys.push({ id, title, run });
}

test('web-mini-app', '手机注册 → 微信确认 → App → 工具页', async s => {
  const a = await s.create('phone');
  await s.marker(a);
  s.step('微信确认原手机号，App 登录并进行网页会话交接');
  await phoneToMiniAndApp(s.fixture, phone, a.user.uid);
  const mini = await miniRuntime('wechat');
  const session = await mini().loginWithMiniProgram();
  assert.equal(session.user.uid, a.user.uid);
  await s.verifyMarker(session);
  assert.deepEqual(await s.owners(a.user.uid), ['phone','wechat']);
});
test('mini-web', '微信注册 → 网站手机号 → 微信网页授权', async s => {
  const load = await miniRuntime('wechat');
  const app = load();
  s.step('微信先验证手机号，确认前不建号');
  const choice = await miniChoice(app, true);
  assert.deepEqual(await s.fixture.users(), []);
  const a = await app.completeMiniProgramIdentity(choice.ticket, 'create', { isCurrent: () => true });
  const uid = a.user.uid!;
  await s.login('phone', uid);
  const web = await s.request('social/wechat', await s.social('wechat', s.fixture.mini.union));
  await s.same(web, uid);
  await checkHandoff((await load().createWebSessionTicket(a)).ticket, uid, false);
  assert.deepEqual(await s.fixture.users(), [uid]);
});
test('wechat-phone-moved', '微信确认前原手机号已换绑', async s => {
  const a = await s.create('phone');
  const b = await s.create('email');
  const app = (await miniRuntime('wechat'))();
  const pending = await miniChoice(app, true);
  assert.equal(pending.phoneAccount?.id, a.user.uid);
  assert.deepEqual(await s.owners(a.user.uid), ['phone']);
  s.step('A 更换号码，B 绑定原号码');
  await s.request('phone/replace', await s.otp('phone','13800000002',a), a);
  await s.fixture.advanceCooldown();
  await s.request('link/phone/verify', await s.otp('phone',phone,b), b);
  s.step('拒绝旧确认，双方均未绑定微信');
  await assert.rejects(app.completeMiniProgramIdentity(pending.ticket, 'link_verified_phone',
    { expectedUid: a.user.uid, isCurrent: () => true }), { code: 'ACCOUNT_CHANGED' });
  assert.deepEqual(await s.owners(a.user.uid), ['phone']);
  assert.deepEqual(await s.owners(b.user.uid), ['email','phone']);
  assert.equal(app.getStoredSession(), null);
});
test('wechat-no-union', '微信取消确认、缺少 UnionID 后重试', async s => {
  const a = await s.create('phone');
  const app = (await miniRuntime('wechat'))();
  await miniChoice(app,true);
  s.step('取消后重新授权，平台未返回 UnionID');
  s.fixture.mini.union = '';
  await assert.rejects(app.loginWithMiniProgram(), { code:'WECHAT_UNIONID_REQUIRED' });
  assert.deepEqual(await s.owners(a.user.uid), ['phone']);
  assert.equal(app.getStoredSession(), null);
  s.fixture.mini.union = 'test-union';
  assert.equal((await miniChoice(app,true)).phoneAccount?.id, a.user.uid);
});
for (const approved of [true,false]) {
  test('wechat-browser-' + (approved ? 'allow' : 'deny'), '浏览器 → 微信小程序' + (approved ? '确认' : '拒绝') + ' → 原浏览器', async s => {
    const a = await s.create('wechat');
    s.fixture.mini.union = 'wechat-1';
    const mini = await (await miniRuntime('wechat'))().loginWithMiniProgram();
    const base = 'wechat/browser-session/';
    const { ticket, urlLink } = await s.request(base+'start', { existingOnly:true });
    const approval = new URL(urlLink).searchParams.get('browserLogin');
    assert.ok(approval);
    await s.request(base+'exchange', { ticket }, undefined, 202);
    s.step('仅原浏览器可领取一次已确认的会话');
    await s.request(base+'approve', { approval, approved }, mini);
    const res = await s.request(base+'exchange', { ticket }, undefined, approved ? 200 : 401);
    if (approved) await s.same(res, a.user.uid);
    else assert.ok(!res.token);
    await s.request(base+'exchange', { ticket }, undefined, 401);
  });
}
for (const target of ['wechat','douyin'] as const) {
  test(target+'-link-code', target + ' 小程序通过绑定码接续网站旧号', async s => {
    const a = await s.create('email');
    const app = (await miniRuntime(target))();
    const { ticket } = await miniChoice(app, target === 'wechat');
    const { linkCode } = await s.request('identity/link-code', { expectedUid:a.user.uid }, a);
    s.step('核对绑定码指向的 UID，确认后再次登录');
    const { id } = await app.previewIdentityLinkCode(ticket, linkCode);
    assert.equal(id, a.user.uid);
    assert.deepEqual(await s.owners(id), ['email']);
    const bound = await app.completeMiniProgramIdentity(ticket, 'link_with_code', { linkCode, expectedUid:id, isCurrent: () => true });
    assert.equal(bound.user.uid, id);
    app.clearStoredSession();
    assert.equal((await app.loginWithMiniProgram()).user.uid, id);
    assert.deepEqual(await s.fixture.users(), [id]);
  });
}

test('apple-native-web', 'Apple 原生注册 → 网站登录 → 另一台原生设备', async s => {
  s.step('Apple 原生确认创建，网站验证同一个主体');
  const native = () => s.provider.apple('apple-1', pin(), true);
  const { pending } = await s.request('apple/native', native(), undefined, 409);
  const a = await s.request('identity/complete', { action:'create', ticket:pending.ticket, acceptedPolicies:true });
  await s.login('apple', a.user.uid);
  await s.same(await s.request('apple/native', native()), a.user.uid);
  s.step('新 Apple 身份返回同一邮箱，仍需明确选择');
  await s.pending('apple',2);
  assert.deepEqual(await s.fixture.users(), [a.user.uid]);
});
test('google-email-claim', 'Google 同邮箱不自动合并，过期断言无效', async s => {
  const a = await s.create('email');
  await s.request('google', { assertion:s.provider.google('google-1', address, true) }, undefined, 401);
  await s.pending('google');
  assert.deepEqual(await s.owners(a.user.uid), ['email']);
  await s.link('google', a);
  await s.login('google',a.user.uid);
});
test('oauth-switch', '绑定途中浏览器从 A 切换为 B', async s => {
  const a = await s.create('phone'), b = await s.create('email');
  for (const method of ['wechat','douyin','alipay'] as const) {
    s.step(method + ' 发起绑定，切换账号后确认');
    const grant = await s.social(method, 'candidate', undefined, a);
    await s.request('link/social/'+method, grant, b, 400);
    assert.deepEqual(await s.owners(b.user.uid), ['email']);
    await s.request('link/social/'+method, grant, a);
  }
  assert.deepEqual(await s.owners(a.user.uid), ['alipay','douyin','phone','wechat']);
});
test('douyin-legacy', '抖音旧 UnionID → 补齐 AlliedID → 新 App 和小程序', async s => {
  s.step('网站暂未提供 AlliedID，创建旧账号');
  const { pending } = await s.request('social/douyin', await s.social('douyin','old',null), undefined,409);
  const a = await s.request('identity/complete',{ action:'create', ticket:pending.ticket, acceptedPolicies:true });
  await s.marker(a);
  s.step('原网站返回同一 UnionID 及新 AlliedID');
  await s.same(await s.request('social/douyin',await s.social('douyin','old','stable')),a.user.uid);
  s.step('移动端 UnionID 不同，AlliedID 一致');
  const mobile = await s.request('native-social/douyin',{ platform:'ios',code:s.provider.code('douyin','new','stable') });
  await s.same(mobile,a.user.uid);
  s.fixture.mini.allied = 'stable';
  const mini = await (await miniRuntime('douyin'))().loginWithMiniProgram();
  assert.equal(mini.user.uid,a.user.uid);
  await s.verifyMarker(mobile);
  await s.same(await s.request('social/douyin',await s.social('douyin','old',null)),a.user.uid);
  await s.request('unlink', { provider:'douyin' },a,409);
  assert.deepEqual(await s.fixture.users(),[a.user.uid]);
});
test('douyin-fallback', '抖音首次注册后第二次登录缺少 AlliedID', async s => {
  const a = await s.create('douyin');
  s.step('同一网站、同一 UnionID，第二次 AlliedID 暂不可用');
  const aliases = await s.sql`SELECT provider_uid FROM auth_identities WHERE provider='douyin' ORDER BY provider_uid`;
  assert.deepEqual(aliases.map(r => r.provider_uid),['allied:group-1','douyin-1']);
  await s.same(await s.request('social/douyin',await s.social('douyin','douyin-1',null)),a.user.uid);
  assert.deepEqual(await s.fixture.users(),[a.user.uid]);
});
test('douyin-allied-only','旧账号只保存 AlliedID，恢复完整授权后补齐 UnionID',async s => {
  const a = await s.create('douyin');
  await s.marker(a);
  await s.sql`DELETE FROM auth_identities WHERE provider='douyin' AND provider_uid='douyin-1'`;
  const missing = await s.request('social/douyin',await s.social('douyin','douyin-1',null),undefined,409);
  assert.equal(missing.code,'ACCOUNT_CHOICE_REQUIRED');
  assert.ok(!missing.token);
  await s.login('douyin',a.user.uid);
  const next = await s.request('social/douyin',await s.social('douyin','douyin-1',null));
  await s.same(next,a.user.uid);
  await s.verifyMarker(next);
  assert.deepEqual(await s.fixture.users(),[a.user.uid]);
});
test('douyin-link-fallback','抖音首次绑定已有账号，缺少任一标识仍能回到原账号',async s => {
  const a = await s.create('email');
  await s.link('douyin',a);
  await s.same(await s.request('social/douyin',await s.social('douyin','douyin-1',null)),a.user.uid);
  await s.same(await s.request('social/douyin',await s.social('douyin','different','group-1')),a.user.uid);
  await s.request('unlink',{provider:'douyin',providerUid:'douyin-1'},a);
  assert.deepEqual(await s.owners(a.user.uid),['email']);
});
test('douyin-pending-conflict','两个待确认请求共用抖音标识，后确认时拒绝部分绑定',async s => {
  const a = await s.create('email');
  const stale = await s.request('social/douyin',await s.social('douyin','new-subject','group-1'),undefined,409);
  assert.deepEqual(Object.keys(stale.pending).sort(),['expiresInSeconds','provider','ticket']);
  const b = await s.create('douyin');
  for (const action of ['link','create']) {
    const denied = await s.request('identity/complete',{ticket:stale.pending.ticket,action,
      ...(action==='link' ? {expectedUid:a.user.uid} : {acceptedPolicies:true})},action==='link'?a:undefined,409);
    assert.equal(denied.code,'IDENTITY_CONFLICT');
    assert.deepEqual(await s.fixture.users(),[a.user.uid,b.user.uid]);
    assert.deepEqual(await s.owners(a.user.uid),['email']);
    assert.equal((await s.sql`SELECT 1 FROM auth_identities WHERE provider_uid='new-subject'`).length,0);
  }
  await s.login('douyin',b.user.uid);
});
test('douyin-mini-fallback','抖音小程序首次绑定后只返回原应用 OpenID',async s => {
  const a = await s.create('phone');
  const app = (await miniRuntime('douyin'))();
  const choice = await miniChoice(app,false);
  await s.request('identity/complete',{action:'link',ticket:choice.ticket,expectedUid:a.user.uid},a);
  s.fixture.mini.allied = '';
  const session = await (await miniRuntime('douyin'))().loginWithMiniProgram();
  assert.equal(session.user.uid,a.user.uid);
  assert.deepEqual(await s.fixture.users(),[a.user.uid]);
});
test('douyin-no-match', '新应用缺少共同标识时保留旧账号', async s => {
  const a = await s.create('douyin');
  s.step('原生端未取得 AlliedID，或新标识完全不同');
  await s.request('native-social/douyin',{platform:'android',code:s.provider.code('douyin','another',null)},undefined,401);
  const choice = await s.request('native-social/douyin',{platform:'android',code:s.provider.code('douyin','another','another')},undefined,409);
  assert.equal(choice.code,'ACCOUNT_CHOICE_REQUIRED');
  assert.ok(!choice.token);
  await s.login('douyin',a.user.uid);
  assert.deepEqual(await s.fixture.users(),[a.user.uid]);
});
test('douyin-conflict', '抖音两个标识分属 A 和 B 时拒绝关联', async s => {
  const a = await s.create('douyin'), b = await s.create('douyin',2);
  await s.login('douyin', a.user.uid);
  await s.login('douyin', b.user.uid,2);
  const identities = () => s.sql`SELECT user_id, provider_uid FROM auth_identities ORDER BY id`;
  const before = await identities();
  s.step('冲突回调不产生部分绑定');
  const result = await s.request('social/douyin',await s.social('douyin','douyin-1','group-2'),undefined,409);
  assert.equal(result.code,'IDENTITY_CONFLICT');
  assert.deepEqual(await identities(),before);
});
for (const platform of ['ios','android','huawei','harmony']) {
  test('native-'+platform, platform + ' 模拟启用原生微信、抖音能力', async s => {
    const settings = (await s.request('providers')).nativeSocial[platform];
    for (const method of ['wechat','douyin'] as const) {
      const allowed = method === 'wechat' || platform !== 'harmony';
      assert.equal(Boolean(settings[method]), allowed);
      s.step(method + (allowed ? ' 同一账号' : ' 未开放'));
      const code = s.provider.code(method,method+'-1','group-1');
      if (!allowed) await s.request('native-social/'+method, { code,platform },undefined,503);
      else {
        const a = await s.create(method);
        await s.same(await s.request('native-social/'+method,{code,platform}),a.user.uid);
      }
    }
  });
}

// The host opens a URL but the test never visits it. Read only the application
// parameters and deliver a ticket issued by the real API after user confirmation.
async function callback(s: Scenario, host: ReturnType<typeof device>, account: Session) {
  const params = host.browser();
  const { ticket } = await s.request('mobile-session/ticket', {
    expectedUid: account.user.uid, codeChallenge: params.get('code_challenge'),
  }, account);
  const url = new URL(params.get('callback_url')!);
  url.searchParams.set('ticket', ticket);
  url.searchParams.set('state', params.get('state')!);
  return url.href;
}
for (const appId of ['me.cuberoot.app','me.cuberoot.app.huawei']) {
  test('handoff-' + (appId.endsWith('huawei') ? 'huawei' : 'default'), appId + ' 浏览器确认 → 冷启动回跳 → 工具页', async s => {
    const a = await s.create('alipay'), b = await s.create('wca');
    const host = device(appId);
    await host.reboot().start('zh','alipay');
    s.step('浏览器已换号，拒绝签发给错误账号');
    await s.request('mobile-session/ticket', {
      codeChallenge:host.browser().get('code_challenge'), expectedUid: a.user.uid,
    }, b, 409);
    const url = await callback(s,host,a);
    s.step('冷启后重复回跳只建立一次会话');
    const app = host.reboot();
    const [one,two] = await Promise.all([app.finish(url),app.finish(url)]);
    assert.equal(one?.user.uid, a.user.uid);
    assert.equal(two?.user.uid, a.user.uid);
    assert.equal(await app.finish(url), null);
    assert.equal((await host.reboot().restore())?.user.uid,a.user.uid);
    await checkHandoff((await app.issueWebSessionTicket()).ticket,a.user.uid,false);
  });
}
test('late-return', '取消原方式或切换到 B 后迟到的 App 回跳', async s => {
  const a = await s.create('google'), b = await s.create('email');
  const host = device(), app = host.reboot();
  await app.start('en','google');
  const old = await callback(s,host,a);
  await app.start('zh','wca');
  s.step('切换方式后旧回跳被拒绝');
  await assert.rejects(app.finish(old), /mismatch/);
  assert.equal(await app.restore(),null);
  await app.installCredentialSession(b,() => true);
  s.step('B 已登录，旧回跳不可覆盖 B');
  await assert.rejects(app.finish(old), /unavailable/);
  assert.equal((await host.reboot().restore())?.user.uid,b.user.uid);
});
test('expired-return', '浏览器返回时 App 授权已过期', async s => {
  const a = await s.create('wca'), host = device(), app = host.reboot();
  await app.start('zh','wca');
  const url = await callback(s,host,a);
  host.advance(11 * 60 * 1000);
  s.step('本地超时后清理请求，重启仍未登录');
  await assert.rejects(app.finish(url), /expired/);
  assert.equal(await host.reboot().restore(),null);
});
test('ticket-race', '两个网页并发领取同一票据', async s => {
  const a = await s.create('phone');
  const { ticket } = await s.request('web-session/ticket',{},a);
  const exchange = () => s.request('web-session/exchange',{ticket},undefined,[200,401]);
  s.step('仅一个页面可以成功，重试不能产生第二个会话');
  const results = await Promise.all([exchange(),exchange()]);
  const accepted = results.filter(result => result.token);
  assert.equal(accepted.length,1);
  await s.same(accepted[0],a.user.uid);
  await s.request('web-session/exchange',{ticket},undefined,401);
});
test('switch-data', '客户端切换账号后成绩、备份和会员隔离', async s => {
  const a = await s.create('apple'), b = await s.create('google');
  await s.marker(a);
  assert.deepEqual(await s.sync(a,true),[['fixture-solve',12345]]);
  s.step('B 不可见 A 数据，拒绝已换号的增量请求');
  assert.deepEqual(await s.sync(b),[]);
  assert.equal((await s.request('timer/backup',undefined,b)).exists,false);
  await s.request('timer/sync',{uid:a.user.uid,cursor:'0',entries:[]},b,403);
  await s.verifyMarker(await s.login('apple',a.user.uid));
});
for (const kind of ['email','phone'] as const) {
  const target = kind === 'email' ? address : phone;
  test(kind+'-codes',kind+' 重发、过期、错误、一次性核销',async s => {
    const path = kind + '/verify';
    const old = await s.otp(kind,target);
    s.step('冷却期拒绝重发，过期码无效');
    await s.request(kind+'/send',{[kind]:target},undefined,429);
    await s.sql`UPDATE auth_codes SET created_at=NOW()-interval '11 minutes', expires_at=NOW()-interval '1 minute'`;
    await s.request(path,old,undefined,401);
    const late = await s.otp(kind,target);
    await s.sql`UPDATE auth_codes SET created_at=NOW()-interval '61 seconds'`;
    const current = await s.otp(kind,target);
    s.step('旧码迟到，最新码只核销一次');
    // A legitimate random collision yields the same digits. An unrelated wrong value still has to fail.
    const wrong = late.code === current.code ? { ...late, code:current.code === '000000' ? '000001' : '000000' } : late;
    await s.request(path,wrong,undefined,401);
    const accepted = await s.request(path,current,undefined,409);
    assert.equal(accepted.code,'ACCOUNT_CHOICE_REQUIRED');
    await s.request(path,current,undefined,401);
    assert.deepEqual(await s.fixture.users(),[]);
  });
  test(kind+'-reset',kind+' 找回密码后旧密码失效',async s => {
    const a = await s.create(kind);
    const password = pin();
    await s.request('password/set',{password},a);
    await s.same(await s.request(kind+'/password',{[kind]:target,password}),a.user.uid);
    await s.link(kind === 'email' ? 'phone' : 'email',a);
    s.step('绑定另一种登录方式后共用原密码');
    const byPhone = await s.request('phone/password',{phone:'+86 '+phone,password});
    await s.same(byPhone,a.user.uid);
    await s.same(await s.request('email/password',{email:address,password}),a.user.uid);
    await s.request('password/set',{password:pin()},byPhone,401);
    await s.fixture.advanceCooldown();
    s.step('跨端找回，旧密码失效');
    const grant = await s.request(kind+'/verify',await s.otp(kind,target,undefined,kind === 'phone' ? 'password_reset' : undefined));
    const next = pin();
    await s.request('password/set',{password:next},grant);
    await s.request('email/password',{email:address,password},undefined,401);
    await s.request('phone/password',{phone,password},undefined,401);
    await s.same(await s.request('email/password',{email:address,password:next}),a.user.uid);
    const current = await s.request('phone/password',{phone,password:next});
    await s.same(current,a.user.uid);
    if (kind === 'phone') {
      s.step('解绑手机号后，只有邮箱能继续用密码登录');
      await s.request('unlink',{provider:'phone'},current);
      await s.request('phone/password',{phone,password:next},undefined,401);
      await s.same(await s.request('email/password',{email:address,password:next}),a.user.uid);
    } else {
      s.step('移除密码后两种方式都不能使用旧密码');
      await s.request('password/remove',{currentPassword:next},current);
      await s.request('phone/password',{phone,password:next},undefined,401);
      await s.request('email/password',{email:address,password:next},undefined,401);
    }
    assert.deepEqual(await s.fixture.users(),[a.user.uid]);
  });
}
test('registration-race', '两个独立客户端同时确认注册同一邮箱', async s => {
  const first = await s.pending('email');
  await s.fixture.advanceCooldown();
  const second = await s.pending('email');
  const complete = (ticket:string) => s.request('identity/complete',{ ticket,action:'create',acceptedPolicies:true },undefined,[200,409]);
  s.step('并发确认只能创建一个 UID');
  const results = await Promise.all([complete(first),complete(second)]);
  const ids = await s.fixture.users();
  assert.equal(ids.length,1);
  assert.equal(results.filter(r => r.isNew).length,1);
  for (const result of results) if (result.token) await s.same(result,ids[0]);
  await s.fixture.advanceCooldown();
  await s.login('email',ids[0]);
});
test('choice-replay','注册确认过期或重复提交', async s => {
  const first = await s.pending('google');
  s.step('超时或重复确认均不能新建账号');
  await s.sql`UPDATE auth_identity_pending SET expires_at=now()-interval '1 minute'`;
  await s.request('identity/complete',{ticket:first,action:'create',acceptedPolicies:true},undefined,401);
  assert.deepEqual(await s.fixture.users(),[]);
  const ticket = await s.pending('google');
  const body = {ticket,action:'create',acceptedPolicies:true};
  const a = await s.request('identity/complete',body);
  await s.request('identity/complete',body,undefined,401);
  assert.deepEqual(await s.fixture.users(),[a.user.uid]);
});
test('unlink-race','并发解绑后至少保留一种可用登录方式', async s => {
  const a = await s.create('email');
  await s.request('unlink',{provider:'email'},a,409);
  await s.link('phone',a);
  s.step('两个设备同时解绑手机号和邮箱');
  const results = await Promise.all(['email','phone'].map(provider => s.request('unlink',{provider},a,[200,409])));
  assert.equal(results.filter(r=>r.ok).length,1);
  const left = await s.owners(a.user.uid);
  assert.equal(left.length,1);
  assert.ok(left[0] === 'phone' || left[0] === 'email');
  await s.fixture.advanceCooldown();
  await s.login(left[0],a.user.uid);
});
test('wca-no-id','未取得 WCA ID 不创建账号',async s => {
  s.step('平台账号没有 WCA ID');
  const result = await s.request('exchange',{accessToken:s.provider.code('wca','')},undefined,400);
  assert.equal(result.code,'WCA_ID_REQUIRED');
  assert.deepEqual(await s.fixture.users(),[]);
});
test('wca-transfer','手机号用户绑定 WCA 后保留历史数据',async s => {
  const a = await s.create('phone');
  await s.marker(a);
  const key = 'u' + a.user.uid;
  await s.sql`INSERT INTO pb_profiles(owner_key,is_public) VALUES (${key},false)`;
  await s.sql`INSERT INTO pb_records(owner_key,event_id,record_type,set_size,result_value,happened_on)
    VALUES (${key},'333','single',1,1200,CURRENT_DATE)`;
  await s.link('wca',a);
  const linked = await s.login('wca',a.user.uid);
  assert.equal(linked.user.wcaId,'2020TEST01');
  await s.verifyMarker(linked);
  await s.verifyMarker({ ...linked, token: a.token });
  const [pb] = await s.sql`SELECT owner_key, is_public, result_value FROM pb_profiles JOIN pb_records USING (owner_key)`;
  assert.deepEqual([pb.owner_key,pb.is_public,pb.result_value],['2020TEST01',false,1200]);
  await s.request('unlink',{provider:'wca'},linked);
  const [restored] = await s.sql`SELECT owner_key, is_public, result_value FROM pb_profiles JOIN pb_records USING (owner_key)`;
  assert.deepEqual([restored.owner_key,restored.is_public,restored.result_value],[key,false,1200]);
});
test('wca-legacy-relink','旧版绑定遗留的 UID 数据在再次核验同一 WCA 后恢复',async s => {
  const a = await s.create('email');
  await s.marker(a);
  const wca = '2020TEST01';
  // Reproduce the old mirror-only binding, with the original data still under u<uid>.
  await s.sql`UPDATE app_users SET wca_id=${wca} WHERE id=${a.user.uid}`;
  await s.sql`INSERT INTO auth_identities(user_id,provider,provider_uid) VALUES (${a.user.uid},'wca',${wca})`;
  const current = await s.login('wca',a.user.uid);
  assert.equal((await s.sql`SELECT wca_id FROM timer_backups`)[0].wca_id,'u'+a.user.uid);
  const link = () => s.request('link/wca',{accessToken:s.provider.code('wca',wca),expectedUid:a.user.uid},a);
  await s.verifyMarker(await link());
  await s.verifyMarker(await link());
  await s.verifyMarker(current);
  assert.equal((await s.sql`SELECT 1 FROM auth_identities WHERE provider='wca'`).length,1);
});
test('wca-unlink','已有 WCA 的账号解绑后保留历史数据',async s => {
  const a = await s.create('wca');
  await s.link('phone',a);
  await s.marker(a);
  const legacy = { token: s.provider.code('wca','2020TEST01') };
  assert.equal((await s.request('timer/backup',undefined,legacy)).blob,'fixture-snapshot');
  await s.request('unlink',{provider:'wca'},a);
  await s.request('timer/backup',undefined,legacy,401);
  await s.fixture.advanceCooldown();
  const updated = await s.login('phone',a.user.uid);
  assert.ok(!updated.user.wcaId);
  await s.verifyMarker(updated);
  s.step('解绑前的会话跟随原 UID，WCA 后续新账号看不到旧资料');
  const next = await s.create('wca');
  assert.notEqual(next.user.uid, a.user.uid);
  assert.deepEqual(await s.sync(next),[]);
  await s.request('timer/backup',undefined,legacy,401);
  await s.verifyMarker({ ...updated, token: a.token });
});
for (const action of ['link','unlink'] as const) {
  test('wca-conflict-'+action, 'WCA '+action+' 遇到两份备份时整体回滚', async s => {
    const a = await s.create('email');
    if (action === 'unlink') await s.link('wca',a);
    const current = action === 'unlink' ? await s.login('wca',a.user.uid) : a;
    const other = action === 'unlink' ? 'u'+a.user.uid : '2020TEST01';
    await s.marker(current);
    await s.sql`INSERT INTO timer_backups(wca_id,blob,byte_size,updated_at) VALUES (${other},'other',5,1)`;
    if (action === 'link') {
      const ticket = await s.pending('wca');
      const denied = await s.request('identity/complete',{action,ticket,expectedUid:a.user.uid},a,409);
      assert.equal(denied.error,'data_conflict');
    } else {
      await s.request('unlink',{provider:'wca'},current,409);
    }
    assert.deepEqual(await s.owners(a.user.uid),action === 'link' ? ['email'] : ['email','wca']);
    assert.equal((await s.sql`SELECT blob FROM timer_backups WHERE wca_id=${other}`)[0]?.blob,'other');
    await s.verifyMarker(current);
    await s.fixture.advanceCooldown();
    await s.verifyMarker(await s.login('email',a.user.uid));
  });
}

async function shareReplay(s: Scenario, uid: number, id: string) {
  await s.sql`INSERT INTO timer_replay_shares (id,user_id,solve,byte_size,created_at)
    VALUES (${id},${uid},'solve',5,1)`;
}
test('merge-data','两端合并账号后旧登录方式和数据转到保留账号',async s => {
  const a = await s.create('email'), b = await s.create('phone');
  await s.marker(b);
  await shareReplay(s,b.user.uid,'from-b');
  await shareReplay(s,a.user.uid,'from-a');
  s.step('A 生成合并码，B 提交确认');
  const {code} = await s.request('account/merge/code',{expectedUid:a.user.uid},a);
  await s.request('account/merge',{code,expectedSourceUid:a.user.uid},b,409);
  const merged = await s.request('account/merge',{code,expectedSourceUid:b.user.uid},b).catch(async error => {
    await s.verifyMarker(b);
    assert.deepEqual(await s.owners(a.user.uid), ['email']);
    assert.deepEqual(await s.owners(b.user.uid), ['phone']);
    s.step('合并失败后确认两账号的身份和被合并方数据未变');
    throw error;
  });
  await s.same(merged,a.user.uid);
  const shares = await s.sql`SELECT id,user_id,solve FROM timer_replay_shares ORDER BY id`;
  assert.deepEqual(shares.map(r => [r.id,Number(r.user_id),r.solve]),
    [['from-a',a.user.uid,'solve'],['from-b',a.user.uid,'solve']]);
  await s.request('me',undefined,b,401);
  await s.fixture.advanceCooldown();
  await s.verifyMarker(await s.login('phone',a.user.uid));
  assert.deepEqual(await s.owners(a.user.uid),['email','phone']);
  assert.deepEqual(await s.owners(b.user.uid),[]);
});
test('merge-wca-legacy','合并保留旧 WCA 登录及绑定前的 UID 备份',async s => {
  const target = await s.create('email'), source = await s.create('wca');
  await s.marker(source);
  await s.sql`UPDATE timer_backups SET wca_id=${'u'+source.user.uid}`;
  const {code} = await s.request('account/merge/code',{expectedUid:target.user.uid},target);
  const merged = await s.request('account/merge',{code,expectedSourceUid:source.user.uid},source);
  await s.same(merged,target.user.uid);
  await s.verifyMarker(await s.login('wca',target.user.uid));
  await s.fixture.advanceCooldown();
  await s.verifyMarker(await s.login('email',target.user.uid));
  await s.request('me',undefined,source,401);
});
test('merge-data-conflict','合并出现数据冲突，两边原登录和记录都不变',async s => {
  const a = await s.create('email'), b = await s.create('phone');
  await s.marker(b);
  await shareReplay(s,b.user.uid,'from-b');
  await s.request('timer/backup',{blob:'different',solveCount:1},a);
  const {code} = await s.request('account/merge/code',{expectedUid:a.user.uid},a);
  const result = await s.request('account/merge',{code,expectedSourceUid:b.user.uid},b,409);
  assert.equal(result.error,'data_conflict');
  assert.equal(Number((await s.sql`SELECT user_id FROM timer_replay_shares`)[0].user_id),b.user.uid);
  await s.fixture.advanceCooldown();
  await s.verifyMarker(await s.login('phone',b.user.uid));
  const kept = await s.login('email',a.user.uid);
  assert.equal((await s.request('timer/backup',undefined,kept)).blob,'different');
  assert.deepEqual(await s.sync(kept),[]);
});
test('merge-conflict','双方各有邮箱时拒绝合并并保留双方数据',async s => {
  const a = await s.create('email'), b = await s.create('email',2);
  await s.marker(b);
  const {code} = await s.request('account/merge/code',{expectedUid:a.user.uid},a);
  const result = await s.request('account/merge',{code,expectedSourceUid:b.user.uid},b,409);
  assert.equal(result.error,'credential_conflict');
  await s.verifyMarker(b);
  assert.deepEqual(await s.sync(a),[]);
});
test('delete-restore','离线恢复、网站注销、App 联网清理与重新注册',async s => {
  const a = await s.create('email'), host = device();
  await s.marker(a);
  const other = await s.create('phone');
  await shareReplay(s,a.user.uid,'delete');
  await shareReplay(s,other.user.uid,'keep');
  await host.reboot().installCredentialSession(a,()=>true);
  s.step('离线重启仍保留原账号');
  host.setNetwork('offline');
  assert.equal((await host.reboot().restore())?.user.uid,a.user.uid);
  await s.request('account/delete',{confirm:'wrong'},a,400);
  s.step('确认注销，联网后旧会话失效');
  await s.request('account/delete',{confirm:address},a).catch(async error => {
    await s.same(a,a.user.uid);
    assert.deepEqual(await s.owners(a.user.uid),['email']);
    await s.verifyMarker(a);
    s.step('注销失败后确认会话、账号身份和原数据可用');
    throw error;
  });
  host.setNetwork('online');
  await s.request('me',undefined,a,401);
  assert.equal(await host.reboot().restore(),null);
  assert.equal(await host.reboot().restore(),null);
  assert.equal((await s.sql`SELECT 1 FROM timer_sync`).length,0);
  const shares = await s.sql`SELECT id,user_id FROM timer_replay_shares`;
  assert.deepEqual(shares.map(r => [r.id,Number(r.user_id)]),[['keep',other.user.uid]]);
  await s.same(other,other.user.uid);
  assert.deepEqual(await s.owners(a.user.uid),[]);
  const next = await s.create('email');
  assert.notEqual(next.user.uid,a.user.uid);
  assert.deepEqual(await s.sync(next),[]);
});

test('one-account-many-devices', '同一账号跨手机号、微信、Google、Apple 和桌面浏览器', async s => {
  const first = await s.create('phone');
  const uid = first.user.uid;
  await s.marker(first);
  await phoneToMiniAndApp(s.fixture,phone,uid);
  await s.link('google',first);
  const android = device(), ios = device(), desktop = device();
  const google = await s.login('google',uid);
  await android.reboot().installCredentialSession(google,() => true);
  s.step('在已有账号上确认新的 Apple 身份');
  const native = s.provider.apple('apple-1',pin(),true);
  const { pending } = await s.request('apple/native',native,undefined,409);
  const apple = await s.request('identity/complete',{ ticket:pending.ticket,action:'link',expectedUid:uid },google);
  await ios.reboot().installCredentialSession(apple,()=>true);
  s.fixture.newNetwork();
  s.step('独立浏览器用 Apple 复登并回跳至桌面');
  const web = await s.login('apple',uid);
  await desktop.reboot().start('zh','apple');
  const desktopSession = await desktop.reboot().finish(await callback(s,desktop,web));
  assert.equal(desktopSession?.user.uid,uid);
  await ios.reboot().logout();
  assert.equal(await ios.reboot().restore(),null);
  for (const host of [android,desktop]) {
    const session = await host.reboot().restore();
    assert.ok(session);
    assert.equal(session.user.uid,uid);
    await s.verifyMarker(session);
  }
  assert.deepEqual(await s.owners(uid),['apple','google','phone','wechat']);
  assert.deepEqual(await s.fixture.users(),[uid]);
});

for (const provider of ['wca','apple','wechat','douyin','alipay','google','qq'] as const) {
  test('app-link-' + provider, 'App 授权 ' + provider + ' → 浏览器有其他账号 → 原 App 确认 → 两种方式重登', async s => {
    const a = await s.create('email'), b = await s.create('phone');
    await s.marker(a);
    const expectedUid = a.user.uid;
    const { browser, claim } = await s.request('app-link/start', {
      provider, expectedUid, returnScheme: 'me.cuberoot.app.huawei', language: 'zh', autoReturn: true,
    }, a);
    const codeVerifier = pin();
    const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
    const { state, url } = await s.request('app-link/open', { browser, codeChallenge });
    if (url) assert.equal(new URL(url).searchParams.get('state'), state);
    await s.request('app-link/open', { browser, codeChallenge }, undefined, 400);
    const target = await s.request('app-link/target', { state, browser }, b);
    assert.equal(target.uid, expectedUid);
    assert.equal(target.provider, provider);
    assert.equal(target.returnScheme, 'me.cuberoot.app.huawei');
    assert.equal(target.autoReturn, true);
    assert.equal(target.language, 'zh');
    const body = provider === 'wca' ? { accessToken: s.provider.code('wca', '2020TEST01') }
      : provider === 'apple' ? { code: s.provider.apple('apple-1', state.split('.')[0], false).code, codeVerifier }
      : provider === 'google' ? { assertion: s.provider.google('google-1', address) }
      : { code: s.provider.code(provider, provider + '-1', 'group-1') };
    const proof = { state, ...body, browser: ['wca','google','apple'].includes(provider) ? browser : undefined };
    s.step('浏览器只提交授权，拒绝替换目标和重复使用，原账号暂不写入');
    if (proof.browser) await s.request('app-link/verify', { ...proof, browser: pin() }, undefined, 400);
    const { receipt } = await s.request('app-link/verify', proof, b);
    assert.match(receipt, /^[\w-]{43}$/);
    await s.request('app-link/verify', proof, undefined, 400);
    assert.deepEqual(await s.owners(expectedUid), ['email']);
    assert.deepEqual(await s.owners(b.user.uid), ['phone']);
    await s.request('app-link/confirm', { claim, expectedUid }, b, 409);
    await s.request('app-link/confirm', { claim, expectedUid: b.user.uid }, b, 401);
    await s.request('app-link/confirm', { claim: browser, expectedUid }, a, 401);
    s.step('浏览器授权不能单独完成绑定，必须由原账号带回本次回执');
    for (const invalid of [undefined, pin(), browser]) {
      const attempt = { claim, expectedUid, receipt: invalid };
      const pending = await s.request('app-link/status', attempt, a);
      assert.equal(pending.ready, false);
      assert.equal(pending.label, '');
      await s.request('app-link/confirm', attempt, a, 401);
    }
    const confirmation = { claim, expectedUid, receipt };
    await s.request('app-link/confirm', { ...confirmation, expectedUid: b.user.uid }, b, 401);
    const ready = await s.request('app-link/status', confirmation, a);
    assert.equal(ready.ready, true);
    if (provider === 'wca') assert.equal(ready.label, '2020TEST01');
    await s.request('app-link/confirm', { claim, expectedUid }, undefined, 401);
    assert.deepEqual(await s.request('app-link/confirm', confirmation, a), { ok: true });
    await s.request('app-link/confirm', confirmation, a, 401);
    const refreshed = await s.request('me', undefined, a);
    await s.verifyMarker({ ...a, user: refreshed.user });
    assert.deepEqual(await s.owners(expectedUid), ['email', provider].sort());
    await s.fixture.advanceCooldown();
    if (provider !== 'qq') await s.verifyMarker(await s.login(provider, expectedUid));
    else {
      const { url } = await s.request('social/authorize?provider=qq&intent=login');
      await s.same(await s.request('social/qq', { state: new URL(url).searchParams.get('state'),
        code: s.provider.code('qq', 'qq-1') }), expectedUid);
    }
    await s.verifyMarker(await s.login('email', expectedUid));
    assert.deepEqual(await s.fixture.users(), [expectedUid, b.user.uid]);
  });
}

test('app-link-safety', 'App 绑定取消、过期、无 WCA ID 及已被占用时保护双方已有数据', async s => {
  const a = await s.create('email'), b = await s.create('wca');
  await s.marker(a);
  const expectedUid = a.user.uid;
  const start = async () => {
    const { browser, claim } = await s.request('app-link/start', { provider: 'wca', expectedUid }, a);
    const { state } = await s.request('app-link/open', { browser });
    return { body: { browser, state, accessToken: s.provider.code('wca','2020TEST01') }, app: { claim, expectedUid } };
  };
  const cancelled = await start();
  await s.request('app-link/cancel', cancelled.app, a);
  await s.request('app-link/verify', cancelled.body, undefined, 400);
  const declined = await start();
  await s.request('app-link/decline', { state: declined.body.state, browser: declined.body.browser });
  assert.equal((await s.request('app-link/status', declined.app, a)).declined, true);
  await s.request('app-link/verify', declined.body, undefined, 400);
  const expired = await start();
  await s.sql`UPDATE auth_app_links SET expires_at = NOW() - INTERVAL '1 minute'`;
  await s.request('app-link/verify', expired.body, undefined, 400);
  const conflict = await start();
  const missing = await s.request('app-link/verify', { ...conflict.body, accessToken: s.provider.code('wca','') }, undefined, 400);
  assert.equal(missing.code, 'WCA_ID_REQUIRED');
  await s.request('app-link/verify', conflict.body);
  await s.request('app-link/confirm', conflict.app, a, 409);
  await s.verifyMarker(a);
  await s.login('wca', b.user.uid);
  assert.deepEqual(await s.owners(expectedUid), ['email']);
});

test('app-link-native', 'App 原生授权只绑定当前账号，原登录方式和数据仍可用', async s => {
  const a = await s.create('email'), b = await s.create('phone');
  await s.marker(a);
  for (const provider of ['apple','google','wechat','douyin'] as const) {
    const body = provider === 'apple' ? s.provider.apple('apple-1', pin(), true)
      : provider === 'google' ? { assertion: s.provider.google('google-1',address) }
      : { platform: 'ios', code: s.provider.code(provider, provider + '-1', 'group-1') };
    const path = 'link/' + (provider === 'apple' ? 'apple/native' : provider === 'google' ? 'google' : 'native-social/' + provider);
    await s.request(path, { ...body, expectedUid: a.user.uid }, b, 409);
    const result = await s.request(path, { ...body, expectedUid: a.user.uid }, a);
    assert.ok(result.ok && !result.token && !result.pending);
    await s.verifyMarker(await s.login(provider, a.user.uid));
  }
  await s.fixture.advanceCooldown();
  await s.verifyMarker(await s.login('email', a.user.uid));
  assert.deepEqual(await s.owners(b.user.uid), ['phone']);
  assert.deepEqual(await s.fixture.users(), [a.user.uid, b.user.uid]);
});
