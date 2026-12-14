import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import type { ReconSnapshot } from '@cuberoot/shared/recon-ground-truth';
import type { EventId, Solve } from '@cuberoot/shared/timer';
import { detectSolveMethod } from '@cuberoot/shared/timer/reconstruct/method-walk';

const RECON_EVENT_BY_TIMER_EVENT: Partial<Record<EventId, string>> = {
  '333': '3x3',
  '333ni': '3x3',
  '333mr': '3x3',
  sphere: '3x3',
  '333oh': 'oh',
  '333bld': '3bld',
  '333fm': 'fmc',
  '222': '2x2',
  '444': '4x4',
  '555': '5x5',
  '666': '6x6',
  '777': '7x7',
};

const RECON_METHOD_BY_DETECTED: Record<string, string> = {
  cfop: 'CFOP',
  roux: 'Roux',
  zz: 'ZZ',
  petrus: 'Petrus',
};

function encodeCubeDbUrlAlg(raw: string): string {
  if (!raw) return '';
  return raw.replace(/'/g, '-').replace(/ /g, '_');
}

function formatSeconds(ms: number): string {
  return (ms / 1000).toFixed(2);
}

/** True when a recorded timer solve can prefill /recon/submit meaningfully. */
export function canSubmitSmartCubeRecon(solve: Solve): boolean {
  return Boolean(
    solve.moves?.length
    && solve.scramble?.trim()
    && RECON_EVENT_BY_TIMER_EVENT[solve.event],
  );
}

/** Format a smart cube solve's reconstruction into editable multi-line recon text. */
export function formatSmartCubeReconSolution(
  solve: Solve,
  snapshot: ReconSnapshot | null,
): string {
  if (snapshot && snapshot.lines.length > 0) {
    const out: string[] = [];
    const insp = snapshot.inspection.trim();
    if (insp) out.push(`${insp} // inspection`);
    for (const line of snapshot.lines) {
      const moves = line.moves.join(' ').trim();
      const label = line.label?.trim() || '';
      const row = [moves, label ? `// ${label}` : ''].filter(Boolean).join(' ');
      if (row) out.push(row);
    }
    if (out.length > 0) return out.join('\n');
  }

  if (solve.reconstruction?.length) {
    const text = solve.reconstruction.map((line) => line.trim()).filter(Boolean).join('\n');
    if (text) return text;
  }

  if (solve.videoNotation?.result?.text?.trim()) {
    return solve.videoNotation.result.text.trim();
  }

  const moves = solve.moves ?? [];
  return moves.map((m) => m.m).join(' ');
}

export interface SmartCubeReconSubmitOptions {
  user?: { name?: string | null; wcaId?: string | null } | null;
}

/** Build a /recon/submit URL carrying scramble, segmented solution, time, date, cube, and solver. */
export function buildSmartCubeReconSubmitPath(
  solve: Solve,
  snapshot: ReconSnapshot | null,
  options?: SmartCubeReconSubmitOptions,
): string | null {
  if (!canSubmitSmartCubeRecon(solve)) return null;
  const reconEvent = RECON_EVENT_BY_TIMER_EVENT[solve.event]!;
  const solution = formatSmartCubeReconSolution(solve, snapshot);
  const moves = solve.moves ?? [];

  const params = new URLSearchParams();
  params.set('event', reconEvent);
  params.set('official', 'practice');

  const scr = encodeCubeDbUrlAlg(solve.scramble.trim());
  if (scr) params.set('scramble', scr);
  const alg = encodeCubeDbUrlAlg(solution.trim());
  if (alg) params.set('alg', alg);

  if (reconEvent === '3x3' || reconEvent === 'oh') {
    const detected = solve.videoNotation?.method ?? detectSolveMethod(solve.scramble, moves, 0);
    const method = RECON_METHOD_BY_DETECTED[detected];
    if (method) params.set('method', method);
  }

  if (Number.isFinite(solve.timeMs) && solve.timeMs > 0) {
    params.set('rawTime', formatSeconds(solve.timeMs));
    if (solve.penalty === 'DNF' || solve.penalty === 'DNS') {
      params.set('value', solve.penalty);
    } else if (solve.penalty === '+2') {
      params.set('value', formatSeconds(solve.timeMs + 2000));
    } else {
      params.set('value', formatSeconds(solve.timeMs));
    }
  }

  if (Number.isFinite(solve.ts) && solve.ts > 0) {
    params.set('date', toLocalIsoDate(new Date(solve.ts)));
  }

  const cubeModel = solve.device?.model?.trim();
  if (cubeModel) params.set('cube', cubeModel);

  const name = options?.user?.name?.trim();
  if (name) params.set('person', name);
  const wcaId = options?.user?.wcaId?.trim();
  if (wcaId && /^\d{4}[A-Z]{4}\d{2}$/.test(wcaId)) params.set('personId', wcaId);

  return `/recon/submit?${params.toString()}`;
}
