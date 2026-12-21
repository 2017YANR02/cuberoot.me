import {
  TIMER_AUDIO_NOTE_ATTACK_MS,
  TIMER_AUDIO_NOTE_GAIN,
  type TimerAudioNote,
} from '@cuberoot/shared/timer/sound-feedback';

export type Cue = { ms: number; tone: TimerAudioNote; volume: number };

// Schedule relative to a shared hardware clock. Never squeeze late notes together.
export function queueAudio(at: number, cues: Cue[], onSilent: () => void) {
  let ctx: AudioContext | null = null;
  let deadline: number | undefined;
  function stop() {
    window.clearTimeout(deadline);
    if (ctx) ctx.onstatechange = null;
    if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {});
    ctx = null;
  }
  function silent() {
    if (!ctx) return;
    stop();
    onSilent();
  }
  try {
    const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Audio) throw new Error();
    const audio = ctx = new Audio();
    // Some browsers leave resume() pending. Give the player time to see
    // the visual alternative before the first cue, even in that case.
    deadline = window.setTimeout(silent, Math.max(0, Math.min(1000, at - performance.now() - 200)));
    void audio.resume().then(() => {
      if (!ctx) return;
      window.clearTimeout(deadline);
      if (audio.state !== 'running') return silent();
      audio.onstatechange = () => { if (audio.state !== 'running') silent(); };
      const start = audio.currentTime + (at - performance.now()) / 1000;
      if (start <= audio.currentTime) return silent();
      const note = (cue: TimerAudioNote, when: number, volume: number) => {
        if (when < audio.currentTime) return;
        const tone = audio.createOscillator();
        const gain = audio.createGain();
        tone.frequency.value = cue.freq;
        gain.gain.setValueAtTime(0, when);
        gain.gain.linearRampToValueAtTime(volume * TIMER_AUDIO_NOTE_GAIN, when + TIMER_AUDIO_NOTE_ATTACK_MS / 1000);
        gain.gain.linearRampToValueAtTime(0, when + cue.ms / 1000);
        tone.connect(gain).connect(audio.destination);
        tone.start(when);
        tone.stop(when + cue.ms / 1000);
      };
      for (const cue of cues) note(cue.tone, start + cue.ms / 1000, cue.volume);
    }).catch(silent);
  } catch {
    stop();
    onSilent();
  }
  return stop;
}
