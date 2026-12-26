import assert from 'node:assert/strict';
import { type Fixture } from './auth-clients.mts';
import { Expectation, Scenario, methods } from './auth-scenario.mts';
import { journeys } from './auth-journeys.mts';
import { randomWalk } from './auth-random.mts';

export type Plan = { id: string; title: string; run: (s: Scenario) => Promise<void> };
export type Result = { id: string; title: string; steps: string[]; issue?: string; replay: string };

const pairs: Plan[] = methods.flatMap(from => methods.map(to => ({
  id: from + '-' + to, title: '注册 ' + from + ' → ' + to + ' → 原方式',
  async run(s: Scenario) {
    const account = await s.create(from);
    const uid = account.user.uid;
    if (from !== to) await s.link(to, account);
    await s.fixture.advanceCooldown();
    await s.login(to, uid);
    if (to !== from) await s.login(from, uid);
    assert.deepEqual(await s.owners(uid), [...new Set([from,to])].sort());
    assert.deepEqual(await s.fixture.users(), [uid]);
  },
})));

const plans = [...pairs, ...journeys];
export const matrixCatalog = plans.map(({ id, title }, index) => ({ id, title, pair: index < pairs.length }));

export async function runScenarios(fixture: Fixture, mode: 'matrix' | 'random', args: string[]) {
  const length = Number(args[1] ?? 100);
  // Two stable regressions and one daily walk, reproducible on any machine.
  const daily = Math.floor(Date.now() / 86400000);
  const seeds = args[0] ? [Number(args[0])] : [19, 83, daily];
  const walks: Plan[] = seeds.map(seed => ({
    id: 'seed-' + seed, title: '连续操作 ' + length + ' 步，种子 ' + seed,
    run: s => randomWalk(s, seed, length),
  }));
  const cases = mode === 'random' ? walks : !args.length ? plans : args.map(id => {
    const plan = plans.find(p => p.id === id);
    assert.ok(plan, 'Unknown case');
    return plan;
  });
  assert.ok(cases.length > 0 && new Set(cases.map(p => p.id)).size === cases.length, 'Unknown or duplicate case');
  let failed = 0;
  for (const plan of cases) {
    fixture.newNetwork();
    const scenario = new Scenario(fixture);
    const result: Result = { id: plan.id, title: plan.title, steps: scenario.trace,
      replay: 'pnpm test:auth ' + (mode === 'matrix' ? 'matrix ' + plan.id : 'random ' + plan.id.slice(5) + ' ' + length) };
    try {
      await fixture.reset();
      await plan.run(scenario);
    } catch (error) {
      failed++;
      const at = error instanceof Error && error.stack?.match(/auth-[\w-]+\.[mt]+s:\d+:\d+/)?.[0];
      result.issue = (error instanceof Expectation ? error.message
        : error instanceof assert.AssertionError ? '断言失败' : '场景未完成') + (at ? ' (' + at + ')' : '');
      if (mode === 'random') {
        const last = scenario.trace.findLast(v => /^#\d+ /.test(v));
        if (last) result.replay = result.replay.replace(/ \d+$/, ' ' + last.split(' ')[0].slice(1));
      }
    }
    console.log('SCENARIO', JSON.stringify(result));
  }
  console.log('METRIC scenarios', cases.length);
  console.log('METRIC failures', failed);
  if (failed) process.exitCode = 1;
}
