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
    // Keep both A notes below both B notes. With a 15-second handicap,
    // one player's short start coincides with the other's long reveal.
    const pitch = lane === 0 ? 0.5 : 1;
    const reveal = TIMER_AUDIO_CUES['inspection-start'][0];
    const start = TIMER_AUDIO_CUES['sync-countdown'][0];
    if (race.inspect) cues.push({ ms, tone: { freq: reveal.freq * pitch, ms: 250 }, volume: 0.24 });
    cues.push({ ms: ms + lead, tone: { ...start, freq: start.freq * pitch }, volume: 0.55 });
  }
  return { at: race.at - lead, cues: cues.sort((a, b) => a.ms - b.ms) };
}

export function queueCues(race: Race, onSilent: () => void) {
  const { at, cues } = raceCues(race);
  return queueAudio(at, cues, onSilent);
}
