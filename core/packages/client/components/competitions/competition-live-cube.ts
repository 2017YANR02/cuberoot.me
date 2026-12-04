import { useRef } from 'react';
import { COMPETITION_WATCH_LIVE_PATH } from '@cuberoot/shared/timer';
import type { Solve333 } from '@cuberoot/shared/smart-cube/anchor';
import { useNetBattleLiveCube } from '@cuberoot/timer-ui';
import { websocketApiUrl } from '@/lib/api-base';
import type { CompetitionWatchCube } from '@/lib/online-competition-api';

export const solveCompetitionCubeAnchor: Solve333 = async state => {
  const { solve333 } = await import('@/app/[lang]/timer/_lib/scramble/kociemba/random_state');
  return solve333(state);
};

export function useCompetitionWatchCube(live?: CompetitionWatchCube | null) {
  const lease = useRef<CompetitionWatchCube | null>(null);
  const expiry = Number(lease.current?.credentials.playerToken.split('_', 1)[0]) * 1000;
  if (!live || lease.current?.roomId !== live.roomId || lease.current.round !== live.round || expiry <= Date.now() + 10_000) {
    lease.current = live ?? null;
  }
  return useNetBattleLiveCube({
    code: live?.roomId ?? null, credentials: lease.current?.credentials ?? null, round: live?.round ?? 1,
    localConnected: false, localFacelets: null, readOnly: true, solve: solveCompetitionCubeAnchor,
    websocketUrl: websocketApiUrl(COMPETITION_WATCH_LIVE_PATH),
  }).players;
}
