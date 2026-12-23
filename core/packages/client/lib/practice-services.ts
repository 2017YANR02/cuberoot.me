'use client';

import './practice-text';
import { configurePracticeServices } from '@cuberoot/timer-ui/practice/services';
import { resetLsllProgressOnce } from '@cuberoot/timer-ui/practice/trainer-marks';
import { getAuthUser, getSessionToken } from './auth-store';
import { assistantOwner } from './assistant-conversations';
import { linkedReplayPractice } from './replay-training-session';
import { petReact } from './deskpet';
import { persistItem } from './safe-storage';
import { sessionFetch } from './session-fetch';
import { apiUrl } from './api-base';
import { authHeaders, handleApi } from './admin-api';

configurePracticeServices({
  prefix: '', owner: () => assistantOwner(getAuthUser()), token: () => getSessionToken(),
  api: path => apiUrl(path), asset: path => path, save: (k,v) => persistItem(k,v),
  headers: json => authHeaders(json), response: r => handleApi(r), request: (url, init) => sessionFetch(url, init),
  replay: (...args) => linkedReplayPractice(...args), react: event => petReact(event),
});
resetLsllProgressOnce();
