import { useCallback, useEffect, useRef, useState } from 'react';
import { keysToCases } from './pll-helpers';
import type { RecognizeSet } from './recognize-sets';
import { createRoomSession, evaluationKeys, type SessionStore } from './session-store';
import { claimRoomBatch, createRoom, getRoom, nextRoundRoom, type RoomInfo } from './trainer-room-api';
import { tr } from './messages';

type Room = RoomInfo & {
  store: ReturnType<typeof createRoomSession>;
  claimed: number;
  done: boolean;
};

export function useRecognitionRoom(recog: RecognizeSet, solo: SessionStore, active: boolean) {
  const [room, setRoom] = useState<Room | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pauseRequested = useRef(false);
  const request = useRef<symbol | null>(null);
  useEffect(() => () => { request.current = null; }, []);
  const leave = () => {
    request.current = null;
    setRoom(null);
    setBusy(false);
    setError('');
  };

  const load = useCallback(async (action: 'enter' | 'more' | 'next', code?: string) => {
    if (!active || request.current) return;
    const token = request.current = Symbol();
    const current = () => request.current === token;
    setBusy(true);
    setError('');
    try {
      let target = room;
      if (action === 'enter') {
        const info = code ? await getRoom(code) : await createRoom(
          'recognition', recog.id, 'shuffle', evaluationKeys(recog, solo.getState().selectedKeys),
        );
        if (!current()) return;
        if (info.puzzle !== 'recognition' || info.set !== recog.id) {
          setError(tr({ zh: '房间的训练项目不同', en: 'This room uses a different training set' }));
          return;
        }
        const store = createRoomSession(recog);
        store.setState({ allowedCrossColors: solo.getState().allowedCrossColors });
        target = { ...info, store, claimed: 0, done: false };
        setRoom(target);
      }
      if (!target) return;
      if (action === 'next') {
        const next = await nextRoundRoom(target.code, target.round);
        if (!current()) return;
        target = { ...target, ...next, claimed: 0, done: false };
        target.store.setState({ results: [], gameState: 'paused' });
        setRoom(target);
      }
      // Keep claims small so other participants can still take questions.
      let result = await claimRoomBatch(target.code, target.round, 3);
      if (!current()) return;
      if (result.kind === 'advanced') {
        target = { ...target, round: result.round, total: result.total, claimed: 0 };
        target.store.setState({ results: [] });
        setRoom(target);
        result = await claimRoomBatch(target.code, target.round, 3);
        if (!current()) return;
      }
      if (result.kind === 'done') {
        target.store.setState({ gameState: 'evaluationDone' });
        setRoom({ ...target, claimed: result.total, done: true });
        return;
      }
      if (result.kind !== 'cases' || !result.cases.length) throw Error('Missing assignments');
      const bank = new Set(recog.allKeys());
      const keys = result.cases.map(c => c.caseKey);
      if (!keys.every(key => bank.has(key))) throw Error('Unknown recognition case');
      const state = target.store.getState();
      target.store.setState({
        queue: keysToCases(keys, state.allowedCrossColors, recog.includeNoAuf, recog.turnOptions),
        currentRecognitionStarted: new Date().toISOString(),
        gameState: action === 'more' && state.results.length && !pauseRequested.current ? 'playing' : 'paused',
      });
      setRoom({ ...target, claimed: result.cases[result.cases.length - 1].index + 1 });
    } catch {
      if (current()) setError(tr({ zh: '房间请求失败，请重试', en: 'Room request failed. Try again.' }));
    } finally {
      if (current()) {
        request.current = null;
        setBusy(false);
      }
    }
  }, [active, room, recog, solo]);

  const useSession: Room['store'] = room?.store ?? solo;
  const phase = useSession(s => s.gameState);
  const pausePlay = useCallback(() => {
    pauseRequested.current = true;
    useSession.getState().pausePlay();
  }, [useSession]);
  const resumePlay = useCallback(() => {
    pauseRequested.current = false;
    useSession.getState().resumePlay();
  }, [useSession]);
  const exhausted = room && !room.done && phase === 'evaluationDone';
  useEffect(() => {
    if (exhausted && !busy && !error) void load('more');
  }, [exhausted, busy, error, load]);

  return { room, pausePlay, resumePlay, busy, error, leave, load, waiting: busy || !!exhausted };
}
