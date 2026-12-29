import { spaceHidden, watchSpaceWindow } from '../space-window';
import { SpaceSoundMixer } from '../space-sound-mixer';

// Use the same two shore perspectives and wind recording as the river walk.
// A single mixer survives revisits. Leaving the harbour releases its voices.
export class Surf {
  private mixer?: SpaceSoundMixer;
  private playing = false;
  private request = 0;
  private disposed = false;
  private stopWatchingWindow?: () => void;

  private mix = () => {
    const bus = this.mixer;
    if (!bus || !this.playing || spaceHidden()) return;
    bus.shelter(16400, 1);
    bus.loop('bank', .53, 1, -.22, 15400);
    bus.loop('wake', .21, .89, .39, 13400);
    bus.loop('wind', .083, 1, 0, 7200);
  };

  private visibility = () => {
    this.mixer?.level(this.playing && !spaceHidden() ? .88 : 0);
    this.mix();
  };

  async start() {
    if (this.disposed) return false;
    const request = ++this.request;
    const bus = this.mixer ??= new SpaceSoundMixer(this.mix);
    this.playing = true;
    this.stopWatchingWindow ??= watchSpaceWindow(this.visibility);
    this.visibility();
    if (!spaceHidden() && bus.ctx.state !== 'running') {
      try {
        await bus.ctx.resume();
      } catch {
        // An interrupted unlock may reject after a newer visit has started.
        if (request === this.request) this.stop();
        return false;
      }
    }
    if (request !== this.request) return false;
    if (bus.ctx.state !== 'running') this.stop();
    return this.playing;
  }

  stop() {
    if (!this.playing) return;
    this.request++;
    this.playing = false;
    this.stopWatchingWindow?.();
    this.stopWatchingWindow = undefined;
    this.mixer?.level(0);
  }

  dispose() {
    this.disposed = true;
    this.stop();
    this.mixer?.dispose();
    this.mixer = undefined;
  }
}

