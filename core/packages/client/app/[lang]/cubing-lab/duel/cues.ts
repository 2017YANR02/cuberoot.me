import { TIMER_AUDIO_CUES } from '@cuberoot/shared/timer/sound-feedback';
import { queueAudio, type Cue } from '../audio';
import { INSPECTION_MS, lanes, startDelayMs, type Race } from './race';

export function raceCues(race: Race) {
  const cues: Cue[] = [];
  const lead = race.inspect ? INSPECTION_MS : 0;
  for (const lane of lanes) {
    // One shared cue on a tie. Even a 0.01 s gap retains both exact starts.
    if (race.turn !== undefined ? race.turn !== lane : lane === 1 && race.delay[0] === race.delay[1]) continue;
    const ms = startDelayMs(race, lane);
    const tone = lane === 0 ? TIMER_AUDIO_CUES['inspection-start'][0] : TIMER_AUDIO_CUES['sync-countdown'][0];
    // A softer, longer note one octave down keeps a reveal distinct from a
    // start, including when the other player is starting that very instant.
    if (race.inspect) cues.push({ ms, tone: { freq: tone.freq / 2, ms: 250 }, volume: 0.24 });
    cues.push({ ms: ms + lead, tone, volume: 0.55 });
  }
  return { at: race.at - lead, cues: cues.sort((a, b) => a.ms - b.ms) };
}

export function queueCues(race: Race, onSilent: () => void) {
  const { at, cues } = raceCues(race);
  return queueAudio(at, cues, onSilent);
}
