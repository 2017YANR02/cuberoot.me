import { isNetBattleRoomCode } from './net-battle';
import { timerEventIdFromSelector } from './event-catalog';
import { decodeTimerPracticeSearch } from '../practice/timer-practice-url';
import { isRetiredAlgTrainer, resolveTrainingTarget, type TrainingTarget } from './training-catalog';

export interface PracticeDestination {
  target: TrainingTarget | null;
  params: URLSearchParams;
  route: string;
  mode: 'local' | 'online' | 'reference' | 'solo' | 'net' | 'battle' | 'solver';
}

/** Accept canonical timer URLs and direct links from the library. Never infer training from an /alg prefix. */
export function practiceDestination(url: URL): PracticeDestination | null {
  const path = url.pathname.replace(/^\/(zh|en)(?=\/|$)/, '').replace(/\/$/, '');
  const hosted = path === '/timer';
  const params = hosted ? decodeTimerPracticeSearch(url.searchParams) : new URLSearchParams();
  const target = resolveTrainingTarget(hosted ? params.get('training') ?? '' : path);
  const route = path + url.search + url.hash;
  if (!target) {
    const only = (...fields: string[]) => [...url.searchParams.keys()].every(k =>
      ['lang', 'embed'].includes(k) || k.startsWith('utm_') || (fields.includes(k) && url.searchParams.getAll(k).length === 1));
    if (hosted && only('players', 'room')) {
      const players = params.get('players');
      if (players === 'net' && (!params.has('room') || isNetBattleRoomCode(params.get('room')))) {
        return { target, params, route, mode: 'net' };
      }
      if (!params.has('room') && (players === '2' || players === '3' || players === '4')) {
        return { target, params, route, mode: 'battle' };
      }
    }
    if (hosted && params.get('hints') === 'true' && params.get('scramble')?.trim()
      && only('hints', 'scramble', 'stage', 'subset', 'bottom', 'optimal', 'compId', 'statisticsScramble')) {
      return { target, params, route, mode: 'solver' };
    }
    // The assistant stores a one-use, user-bound intent in the embedded site origin.
    if (hosted && params.get('coachSession') && only('coachSession', 'event', 'source')) {
      return { target, params, route, mode: 'online' };
    }
    if (hosted && (['stage', 'practice'].includes(params.get('assess') ?? '') || params.has('lessonTask')
      || params.has('smartCubeTask') || params.get('training') === 'home')) return { target, params, route, mode: 'online' };
    if (hosted && !url.hash && (url.searchParams.has('content') || url.searchParams.has('event'))
      && [...url.searchParams.keys()].every(k => ['content', 'event', 'source', 'scramble222'].includes(k))
      && (!params.has('source') || ['random', 'real', 'wca', 'manual'].includes(params.get('source')!))
      && !params.has('training') && timerEventIdFromSelector(params.get('event') ?? '')) {
      return { target, params, route, mode: 'solo' };
    }
    return null;
  }
  if (!hosted) {
    params.set('training', target.path);
    for (const [key, value] of url.searchParams) params.append(key.startsWith('training') ? key : 'train.' + key, value);
  }
  const { kind } = target;
  const exercise = (hosted && (kind === 'lsll' || kind === 'lsll-group')) || isRetiredAlgTrainer(target.path) || kind === 'recognize' || kind === 'predict'
    || kind === 'color-positions' || kind === 'color-relations' || kind === 'legacy'
    || (kind === 'notation' && params.get('train.train') === 'true')
    || kind === 'progress' || kind === 'progress-cases';
  if (kind === 'lsll-case' || kind === 'lsll-route') {
    return hosted ? { target, params, mode: 'reference', route } : null;
  }
  if (!exercise) {
    if (!hosted) return null;
    const query = new URLSearchParams();
    for (const [key, value] of params) if (key.startsWith('train.') && key !== 'train.mode') query.append(key.slice(6), value);
    return { target, params, mode: 'reference', route: target.path + (query.size ? '?' + query : '') + url.hash };
  }
  // Replay, assignments and progress drills depend on context stored by the web origin.
  const specialized = ['train.share', 'train.drill', 'train.replayPractice',
    'trainingAssignment', 'train.practice'].some(key => params.has(key));
  const local = !specialized && ['alg-select', 'alg-run', 'recognize', 'lsll', 'lsll-group'].includes(kind);
  return { target, params, mode: local ? 'local' : 'online',
    route: hosted ? route : '/timer?' + params + url.hash };
}
