import { SpaceSoundMixer } from '../space-sound-mixer';

// Use the same two shore perspectives and wind recording as the river walk.
// A single mixer survives revisits. Leaving the harbour releases its voices.
export class Surf {
  private mixer?: SpaceSoundMixer;
  private playing = false;

  private mix = () => {
    const bus = this.mixer;
    if (!bus || !this.playing || document.hidden) return;
    bus.shelter(16400, 1);
    bus.loop('bank', .53, 1, -.22, 15400);
    bus.loop('wake', .21, .89, .39, 13400);
    bus.loop('wind', .083, 1, 0, 7200);
  };

  private visibility = () => {
    this.mixer?.level(this.playing && !document.hidden ? .88 : 0);
    this.mix();
  };

  async start() {
    const bus = this.mixer ??= new SpaceSoundMixer(this.mix);
    this.playing = true;
    document.addEventListener('visibilitychange', this.visibility);
    this.visibility();
    if (!document.hidden && bus.ctx.state !== 'running') {
      try {
        await bus.ctx.resume();
      } catch {
        this.stop();
        return false;
      }
    }
    return this.playing && bus.ctx.state === 'running';
  }

  stop() {
    this.playing = false;
    document.removeEventListener('visibilitychange', this.visibility);
    this.mixer?.level(0);
  }

  dispose() {
    this.stop();
    this.mixer?.dispose();
    this.mixer = undefined;
  }
}

