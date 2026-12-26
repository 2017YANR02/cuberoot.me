import { encodeTimerPracticeSearch } from '@cuberoot/shared/practice/timer-practice-url';
import { practiceOwner, practiceStorage } from '../services';

const key = () => 'lsll:last:' + practiceOwner();
const random = '/timer?content=lsll&source=random';

export function rememberLsll(scope?: string, mode = 'recap', draw?: string | null) {
  if (!scope) { practiceStorage.setItem(key(), ''); return; }
  const params = new URLSearchParams({training:'/alg/3x3/lsll/run', 'train.scope':scope, 'train.mode':mode});
  if (draw === 'train') params.set('train.draw', draw);
  practiceStorage.setItem(key(), params.toString());
  if (scope !== 'random' && !scope.startsWith('zbls')) practiceStorage.setItem(key() + ':selection', scope);
}

export function lastLsll() {
  try {
    const params = new URLSearchParams(practiceStorage.getItem(key()) || '');
    if (params.get('training') === '/alg/3x3/lsll/run') return '/timer?' + encodeTimerPracticeSearch(params);
  } catch { /* Storage is optional. */ }
  return random;
}

export function lastSelection() {
  try { return practiceStorage.getItem(key() + ':selection') || ''; }
  catch { return ''; }
}
