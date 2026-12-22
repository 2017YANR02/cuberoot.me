// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { bindPractice, migratePractice } from './practice-data';
import { useTrainerStore } from '@cuberoot/timer-ui/practice/trainer-store';
import { sessionStoreFor } from '@cuberoot/timer-ui/practice/session-store';
import { useAlgSrs } from '@cuberoot/timer-ui/practice/alg-srs-store';
import type { AlgCase } from '@cuberoot/shared/alg';

it('imports old solves, selections, SRS and recognition once, then keeps profiles isolated', async () => {
  const key = 'Adj|A';
  const item = { name: 'A', subgroup: 'Adj', sticker: { kind: 'raw', tag: '', attrs: {} }, setup: 'R', algs: [[{ alg: "R'" }]] } as AlgCase;
  const history = ['+2', 'DNF'].map((penalty, at) => ({ key, setup: 'R', timeMs: 750, at, penalty }));
  localStorage.setItem('guest:practice:3x3/pll', JSON.stringify(history));
  localStorage.setItem('guest/3x3/pll:selection', JSON.stringify([key]));
  localStorage.setItem('guest:srs:recs:3x3/pll', JSON.stringify({ [key]: { iv: 2, t: 100 } }));
  localStorage.setItem('guest:recognize:pll', JSON.stringify([{ item: { name: 'Aa' }, value: 'Ab', expected: 'Aa', elapsed: 300, at: 500 }]));
  function open(owner: string) {
    bindPractice(owner, '');
    const release = useTrainerStore.getState().activateSessionScope();
    useTrainerStore.getState().loadSession('3x3', 'pll', [item]);
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    return release;
  }
  const release = open('guest');
  const state = useTrainerStore.getState();
  expect(state.selected).toEqual([key]);
  expect(state.solves).toMatchObject([{ ms: 750, penalty: '+2', i: 0 }, { ms: 750, penalty: 'DNF', i: 1 }]);
  expect(useAlgSrs.getState().recs[key].iv).toBe(2);
  const recognition = sessionStoreFor('pll');
  await recognition.persist.rehydrate();
  expect(recognition.getState().results[0]).toMatchObject({ mistake: 'Ab', pllCase: { name: 'Aa' } });
  state.deleteSolve(1);
  release();
  migratePractice('guest', localStorage);
  const releaseOther = open('2');
  expect(useTrainerStore.getState().solves).toEqual([]);
  expect(useAlgSrs.getState().recs).toEqual({});
  expect(sessionStoreFor('pll').getState().results).toEqual([]);
  releaseOther();
  const cleanup = open('guest');
  expect(useTrainerStore.getState().solves).toHaveLength(1);
  expect(JSON.parse(localStorage.getItem('guest:practice:3x3/pll')!)).toEqual(history);
  cleanup();
});
