import { ivyScrambleToRlub } from '@cuberoot/puzzle-solvers/ivy';
import type { NativeSeededScrambleRequest } from './native-timer-random-scramble';
import type { NativeTimerSettings } from './native-timer';
import type { TimerStoreSettings } from '@cuberoot/shared/timer/persistence';
import {
  createNativeWcaRandomScramble, nativeTimerProjectScrambleAvailable,
} from './native-timer-random-scramble';
import { generateNativeTimerScramble, type NativeTimerEvent } from './native-timer-projects';

export function createNativeTimerScrambleSource() {
  const provider = createNativeWcaRandomScramble();
  let controller: AbortController | undefined;
  return {
    generate(event: NativeTimerEvent, scramble222Mode: TimerStoreSettings['scramble222Mode'], cnMode?: TimerStoreSettings['cnMode'], ivyMode?: NativeTimerSettings['ivyMode']): string | Promise<string> {
      if (nativeTimerProjectScrambleAvailable(event)) {
        controller = new AbortController();
        const result = provider.generateProject({ event, scramble222Mode, cnMode }, controller.signal);
        return event === 'ivy' && ivyMode === 'rlub' ? result.then(ivyScrambleToRlub) : result;
      }
      // Older native hosts retain already-available project algorithms. A
      // failed Worker request is surfaced and never enters this branch.
      const result = generateNativeTimerScramble(event, scramble222Mode);
      return event === 'ivy' && ivyMode === 'rlub' ? ivyScrambleToRlub(result) : result;
    },
    generateSeeded(request: NativeSeededScrambleRequest, ivyMode?: NativeTimerSettings['ivyMode']) {
      controller = new AbortController();
      const result = provider.generateSeeded(request, controller.signal);
      return request.event === 'ivy' && ivyMode === 'rlub' ? result.then(ivyScrambleToRlub) : result;
    },
    cancel() {
      controller?.abort();
      controller = undefined;
    },
    release() {
      controller?.abort();
      controller = undefined;
      provider.dispose();
    },
  };
}
