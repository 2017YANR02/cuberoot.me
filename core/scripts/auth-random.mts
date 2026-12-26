import assert from 'node:assert/strict';
import { device } from './auth-clients.mts';
import { checkHandoff } from './auth-native.mts';
import type { Scenario } from './auth-scenario.mts';

// Random operations have an independent expected state per local store. The seed
// controls only actions, never credential randomness or external dependencies.
export async function randomWalk(s: Scenario, seed: number, length: number) {
  let state = seed;
  const pick = (limit: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * limit);
  };
  const users = [await s.create('google', 1), await s.create('apple', 2)];
  await s.link('wechat', users[0]);
  await s.link('alipay', users[1], 2);
  const devices = [device(), device('me.cuberoot.app.huawei'), device()].map(client =>
    ({ client, app: client.reboot(), current: -1 }));
  const actions = ['原方式登录', '已绑定方式登录', '重启', '离线恢复', '退出', '网页交接', '取消保存', '恢复'];
  for (let i = 1; i <= length; i++) {
    // Independent simulated network windows keep load testing separate from the state machine.
    if (i % 6 === 1) s.fixture.newNetwork();
    const n = pick(devices.length), d = devices[n], user = pick(2);
    const action = pick(actions.length);
    const op = d.current < 0 && action > 1 ? user : action;
    s.step('#' + i + ' 设备' + (n+1) + ' ' + actions[op] + (op < 2 ? (user ? ' B' : ' A') : ''));
    const target = users[user].user.uid;
    switch (op) {
      case 0: case 1: {
        const method = user ? (op ? 'alipay' : 'apple') : (op ? 'wechat' : 'google');
        const session = await s.login(method, target, user + 1);
        assert.equal((await d.app.installCredentialSession(session, () => true))?.user.uid, target);
        d.current = user;
        break;
      }
      case 2: d.app = d.client.reboot(); break;
      case 3:
        d.client.setNetwork('offline');
        assert.equal((await d.app.restore())?.user.uid, users[d.current].user.uid);
        d.client.setNetwork('online');
        break;
      case 4: await d.app.logout(); d.current = -1; break;
      case 5: await checkHandoff((await d.app.issueWebSessionTicket()).ticket, users[d.current].user.uid, false); break;
      case 6: assert.equal(await d.app.installCredentialSession(users[1-d.current], () => false), null); break;
      case 7: await d.app.restore(); break;
    }
    for (const { app, current } of devices) {
      const stored = await app.restore();
      if (current === -1) assert.equal(stored, null);
      else assert.equal(stored?.user.uid, users[current].user.uid);
    }
    assert.deepEqual(await s.fixture.users(), users.map(u => u.user.uid));
    assert.deepEqual(await s.owners(users[0].user.uid), ['google', 'wechat']);
    assert.deepEqual(await s.owners(users[1].user.uid), ['alipay', 'apple']);
  }
}
