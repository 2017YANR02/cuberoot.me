import { round } from './vision';
export type Plan = {
  name: string;
  gap?: 'inspect' | 'confirm' | null;
  prior: string | null;
  calibrated: boolean;
  stabilize: boolean;
  commands: string[][];
};

// Width also controls the number of poses kept for the same state. Preserve
// retry order and the original measurements for the first two searches.
export function trials(fps: number, first: number, last: number, order: number): Plan[] {
  const names = ['standard', 'camera', 'timing', 'camera-compact', 'reopen', 'deferred', 'switches', 'rotation'];
  if (order === 5) names.splice(2, 0, 'standard-wide', 'edge', 'motion');
  if (order === 6) names.splice(1, 0, 'paired', 'grouped');
  if (order === 7) names.splice(0, 1, 'grouped', 'standard', 'paired');
  return names.map((name) => {
    const width = ['standard', 'camera-compact', 'grouped', 'paired'].includes(name)
      ? 26
      : name === 'edge'
        ? 28
        : name === 'timing'
          ? 24
          : 32;
    const flow = name === 'timing' ? 0.29 : name === 'motion' ? 0.34 : name === 'grouped' ? 0.28 : 0.18;
    const gain = name === 'timing' || name === 'grouped' ? 1.6 : name === 'motion' ? 2.1 : 1.7;
    const prior = name === 'switches' ? 'deferred' : name === 'rotation' ? 'switches' : null;
    const gap =
      order !== 5
        ? null
        : ['standard', 'standard-wide', 'timing'].includes(name)
          ? 'inspect'
          : ['edge', 'motion'].includes(name)
            ? 'confirm'
            : null;
    const commands = ['forward', 'reverse'].map((direction) => {
      const reverse = direction === 'reverse';
      const args = [
        '/job',
        '/frames',
        '/job/' + name + '/' + direction,
        direction,
        round(3.5 * fps),
        reverse ? first : last,
        width,
        fps,
        '-',
        flow,
        gain,
        first,
        last,
      ];
      if (['reopen', 'deferred', 'paired', 'grouped'].includes(name))
        args.push(0, 0, name === 'reopen' ? 'recover' : name);
      if (prior) args.push(0, 0, name, '/job/' + prior + '/' + direction);
      if (gap === 'confirm') args.push(0.43);
      if (name === 'timing') {
        args.push(0.4);
        if (reverse) args.push(Math.max(2, round(fps * 0.12)));
      }
      return args.map(String);
    });
    return {
      name,
      gap,
      prior,
      calibrated: name === 'camera' || name === 'camera-compact',
      commands,
      stabilize: order >= 6 && name !== 'standard' && !(order === 7 && name === 'grouped'),
    };
  });
}
