'use client';

import './practice-text';
import { configurePracticeServices } from '@cuberoot/timer-ui/practice/services';
import { resetAlgSrsProfile } from '@cuberoot/timer-ui/practice/alg-srs-store';
import { resetAlgSweepProfile } from '@cuberoot/timer-ui/practice/alg-sweep-store';
import { resetTrainerMarksProfile } from '@cuberoot/timer-ui/practice/trainer-marks';
import { resetPreferredAlgsProfile } from '@cuberoot/timer-ui/practice/alg-preferred-algs';
import { getAuthUser, getSessionToken, subscribeAuthUser } from './auth-store';
import { assistantOwner } from './assistant-conversations';
import { linkedReplayPractice } from './replay-training-session';
import { petReact } from './deskpet';
import { persistItem } from './safe-storage';
import { sessionFetch } from './session-fetch';
import { apiUrl } from './api-base';
import { authHeaders, handleApi } from './admin-api';

// Old keys carry no user ID. Never upload them to a guessed account. Preserve
// guest-only browsers, but quarantine legacy records on a signed-in upgrade.
let guestPrefix: string | undefined;
function progressPrefix() {
  const user = getAuthUser();
  if (guestPrefix === undefined) {
    const key = 'practice:legacy-owner';
    const fallback = user || getSessionToken() ? 'unknown' : 'guest';
    let legacy = fallback;
    try {
      legacy = localStorage.getItem(key) ?? fallback;
      persistItem(key, legacy);
    } catch { /* Restricted storage cannot expose a previous profile. */ }
    guestPrefix = legacy === 'guest' ? '' : 'practice:guest:';
    subscribeAuthUser((next, previous) => {
      if (assistantOwner(next) === assistantOwner(previous)) return;
      resetAlgSrsProfile();
      resetAlgSweepProfile();
      resetTrainerMarksProfile();
      resetPreferredAlgsProfile();
    });
  }
  if (user?.uid != null) return `practice:u${user.uid}:`;
  if (user?.wcaId) return `practice:wca:${user.wcaId}:`;
  return guestPrefix;
}

configurePracticeServices({
  progressPrefix,
  prefix: '', owner: () => assistantOwner(getAuthUser()), token: () => getAuthUser() ? getSessionToken() : '',
  api: path => apiUrl(path), asset: path => path, save: (k,v) => persistItem(k,v),
  headers: json => authHeaders(json), response: r => handleApi(r), request: (url, init) => sessionFetch(url, init),
  replay: (...args) => linkedReplayPractice(...args), react: event => petReact(event),
});
