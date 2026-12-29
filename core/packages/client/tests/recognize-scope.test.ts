// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sessionStoreFor } from '@/lib/session-store';
import { PLL_SET, RECOGNIZE_SETS } from '@/lib/recognize-sets';
import { caseToKey } from '@/lib/pll-helpers';

const store = sessionStoreFor('pll');
const state = () => store.getState();
const queueKeys = () => state().queue.map(caseToKey);

describe('PLL recognition scope', () => {
  beforeEach(() => {
    localStorage.clear();
    store.setState(store.getInitialState());
  });

  it('keeps the original pair and records the question once when help is pressed again', () => {
    state().setSelectedKeys(['Ua/']);
    state().resumePlay();
    state().submitAnswer('T');
    state().giveUpOnCase();
    expect(state().mistake).toBe('T');
    expect(state().results).toHaveLength(1);
    expect(PLL_SET.answerLabel?.('Ua')).toBe('Ua');
    state().submitAnswer('Ua');
    expect(state().gameState).toBe('evaluationDone');
  });

  it('uses selected case/orientation pairs on initial load and restart', () => {
    expect(state().setSelectedKeys(['T/y', 'Ua/', 'T/y', 'T/invalid'])).toBe(true);
    expect(queueKeys().sort()).toEqual(['T/y', 'Ua/']);
    state().resumePlay();
    state().submitAnswer(state().currentCase()!.name);
    state().restartEvaluation();
    expect(queueKeys().sort()).toEqual(['T/y', 'Ua/']);
    store.setState({ queue: [], results: [] });
    state().setInitial();
    expect(queueKeys().sort()).toEqual(['T/y', 'Ua/']);
  });

  it('finishes when pausing a final missed case and never resumes an empty queue', () => {
    state().resumePlay();
    expect(state().gameState).toBe('paused');
    state().setSelectedKeys(['H/']);
    state().resumePlay();
    state().submitAnswer('T');
    state().pausePlay();
    expect(state().gameState).toBe('evaluationDone');
    expect(state().mistake).toBe('');
    expect(state().queue).toHaveLength(0);
    store.setState({ gameState: 'paused' });
    state().resumePlay();
    expect(state().gameState).toBe('evaluationDone');
    expect(state().results).toHaveLength(1);
  });

  it('keeps personalized repetitions within the selected directions', () => {
    state().setSelectedKeys(['T/y', 'Ua/']);
    state().resumePlay();
    state().submitAnswer('wrong');
    state().submitAnswer(state().currentCase()!.name);
    state().submitAnswer(state().currentCase()!.name);
    expect(state().gameState).toBe('evaluationDone');
    state().startPersonalized();
    expect(new Set(queueKeys())).toEqual(new Set(['T/y', 'Ua/']));
    expect(state().queue.length).toBeGreaterThan(2);
  });

  it('persists scope and supports legacy sessions without a scope', async () => {
    state().setSelectedKeys(['Ga/y2']);
    const saved = localStorage.getItem(PLL_SET.storageKey)!;
    store.setState(store.getInitialState());
    localStorage.setItem(PLL_SET.storageKey, saved);
    await store.persist.rehydrate();
    expect(state().selectedKeys).toEqual(['Ga/y2']);
    state().restartEvaluation();
    expect(queueKeys()).toEqual(['Ga/y2']);

    store.setState(store.getInitialState());
    localStorage.setItem(PLL_SET.storageKey, JSON.stringify({ state: { queue: [], results: [] }, version: 0 }));
    await store.persist.rehydrate();
    state().setInitial();
    expect(state().selectedKeys).toBeNull();
    expect(new Set(queueKeys())).toEqual(new Set(PLL_SET.allKeys()));
  });

  it('rejects empty/invalid selections without discarding a running session', () => {
    state().setSelectedKeys(['T/y']);
    state().resumePlay();
    const before = state();
    expect(state().setSelectedKeys([])).toBe(false);
    expect(state().setSelectedKeys(['H/y2'])).toBe(false);
    expect(state()).toBe(before);
  });

  it('restores all orientations and leaves OLL independent', () => {
    const oll = sessionStoreFor('oll').getState();
    state().setSelectedKeys(['T/y']);
    state().setSelectedKeys(PLL_SET.allKeys());
    expect(state().selectedKeys).toBeNull();
    expect(state().queue).toHaveLength(73);
    expect(sessionStoreFor('oll').getState()).toBe(oll);
  });
});

describe('personalized recognition for sampled and fixed-orientation sets', () => {
  it.each(['zbll', '1lll', 'zbls', 'ollcp', 'pbl'] as const)('samples %s only after applying the full-bank selection', id => {
    const set = RECOGNIZE_SETS[id];
    const session = sessionStoreFor(id);
    const bank = Array.from({ length: 180 }, (_, n) => `group/${n}/`);
    const catalog = vi.spyOn(set, 'allKeys').mockImplementation(() => [...bank]);
    try {
      const actions = session.getState();
      const chosen = bank.slice(100);
      expect(actions.setSelectedKeys(chosen)).toBe(true);
      for (let round = 0; round < 2; round++) {
        const keys = session.getState().queue.map(caseToKey);
        expect(keys).toHaveLength(60);
        expect(new Set(keys).size).toBe(60);
        expect(keys.every(key => chosen.includes(key))).toBe(true);
        actions.restartEvaluation();
      }
      expect(actions.setSelectedKeys(chosen.slice(-2))).toBe(true);
      expect(new Set(session.getState().queue.map(caseToKey))).toEqual(new Set(chosen.slice(-2)));
    } finally {
      catalog.mockRestore();
      session.setState(session.getInitialState());
    }
  });

  it.each(['zbll', '1lll', 'coll', 'ell', 'sq1-shape'] as const)('replays the actual %s round without drawing a new sample', id => {
    const set = RECOGNIZE_SETS[id];
    const session = sessionStoreFor(id);
    const keys = Array.from({ length: 60 }, (_, n) => `sample/${n}/`);
    const draw = vi.spyOn(set, 'allKeys').mockReturnValueOnce(keys).mockReturnValue(['other/']);
    try {
      session.setState(session.getInitialState());
      const actions = session.getState();
      actions.restartEvaluation();
      actions.resumePlay();
      const missed = new Set<string>();
      for (let i = 0; i < keys.length; i++) {
        const question = actions.currentCase()!;
        if (i < 9) {
          missed.add(caseToKey(question));
          actions.giveUpOnCase();
        }
        actions.submitAnswer(set.answerFor?.(question.name) ?? question.name);
      }
      expect(session.getState().gameState).toBe('evaluationDone');
      actions.startPersonalized();
      const queue = session.getState().queue;
      expect(draw).toHaveBeenCalledTimes(1);
      expect(new Set(queue.map(caseToKey))).toEqual(new Set(keys));
      expect(queue.every(c => c.dTurn === '' && c.rotation === '' && c.crossColor === 'w' && Number.isInteger(c.colorShift))).toBe(true);
      for (const key of missed) expect(queue.filter(c => caseToKey(c) === key)).toHaveLength(4);
    } finally {
      draw.mockRestore();
      session.setState(session.getInitialState());
    }
  });
});
