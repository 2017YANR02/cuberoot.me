import { hasSpareFeet, type FactoryHardware, type HardwareModel } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import type { Detent } from './maglevDials';

// GAN16 adjustment tutorial fjetzY_-gKk, 92.18 and 92.90 s (travel),
// 121.99 and 141.01 s (tension). A light scrape precedes a distinct
// click. Use the short impulse and decaying shell modes, without speech,
// room noise or sampled audio. Other hubs are material-based approximations.
const rate = 32000;
const modes = [
  // Hz, bandwidth, travel, tension
  [1850, 320, .215, .077], [2190, 280, .314, .109], [3220, 465, .524, .254],
  [4060, 596, .28, .403], [4810, 330, .20, .61], [5780, 390, .687, .683],
  [6240, 405, .973, .931], [6620, 524, .30, .52], [7190, 396, .442, .667],
  [8230, 880, .154, .166], [9140, 1270, .092, .14], [10890, 1450, .07, .105],
];

// KewbzUK iws0Df7cTdo, 71.898 s and 172.797–173.656 s. The small
// six-stop gear rings higher. Keep spoken countdowns out of the synthesis.
const magDriveModes = [
  [1380, 345, .28, .12], [2040, 308, .11, .24], [3020, 300, .48, .17],
  [3380, 418, .25, .1], [4060, 371, .27, .38], [4830, 460, .14, .44],
  [5300, 390, .34, .79], [5810, 431, .28, .33], [6130, 287, .84, .18],
  [7130, 465, .29, .12], [7740, 521, .24, .11], [8650, 712, .26, .15],
  [9870, 513, .36, .15], [11340, 1060, .22, .09],
];

// Twelve G3 travel/tension detents and three bayonet locks in 8vRhCUPB6Jk.
// The inner clutch pings around 6.5 kHz. The outer wheel gives a broader,
// lower double hit. The corner rod snaps once, sharper than either dial.
const mfgModes = [
  // Hz, bandwidth, travel, tension, rod
  [1730, 360, .05, .03, .021], [2650, 485, .076, .042, .036],
  [3610, 600, .101, .089, .047], [4390, 450, .33, .128, .105],
  [4970, 475, .25, .14, .165], [5820, 575, .61, .349, .102],
  [6470, 361, .44, .985, .47], [7280, 410, .28, .34, 1.04],
  [8080, 840, .26, .22, .2], [8890, 526, .492, .183, .16],
  [9470, 660, .342, .28, .32], [10850, 925, .417, .507, .45],
  [11700, 1230, .482, .511, .57], [12960, 1700, .82, .88, .65],
];

// WeiLong V11 20M. Four successive clicks at 442.58–443.48 s in
// n94YFemAWi4. The tool obscures the direction. Use the same tooth
// spectrum on both drives and vary the loading beneath the follower.
const weiLongModes = [
  [1670,280,.17,.17], [2270,423,.15,.15], [3160,436,.24,.24],
  [4510,602,.17,.17], [5360,501,.33,.33], [5860,344,.37,.37],
  [6390,438,.31,.31], [7570,655,.31,.31], [8490,407,.818,.818],
  [9030,408,.75,.75], [9640,485,.66,.66], [10500,720,.48,.48],
  [11700,1060,.72,.72], [13000,1220,.625,.625],
];

const voicing: Record<HardwareModel | 'gan16', readonly [number, number]> = {
  // Relative pitch and amplitude of the lower housing resonances.
  gan16: [1, 1], gan17: [1, 1], 'gan16-ui': [.942, .86],
  'aolong-v6': [.842, 1.7], 'weilong-v11': [1, 1], 'super-aolong-ai': [.816, 1.36],
  'mfg-large': [1, 1], 'mfg-compact': [1.015, .98], 'tornado-v4-ai': [1.068, .95],
};

function clickBuffer(ctx: BaseAudioContext, key: Detent, model?: HardwareModel, factory?: FactoryHardware) {
  const [frequency, resonance] = voicing[model ?? 'gan16'];
  // A longer shaft and heavier shell lower the pitch and strengthen the
  // low resonances. Keep the measured legacy hub profiles unchanged.
  const scale = factory
    ? Math.min(1.23, Math.max(.89, Math.pow((factory.mm ?? 56) / 56, .36)
      * Math.pow((factory.grams ?? 74) / 74, .12))) : 1;
  const tone = frequency / scale * (factory?.design ? key === 'travel' ? .86 : 1.055 : 1);
  const body = resonance * scale * (factory?.smart ? .86 : 1);
  const latch = key === 'magnet' || key === 'edgeMagnet';
  const mfg = model === 'mfg-large' || model === 'mfg-compact';
  const result = ctx.createBuffer(1, Math.round(.081 * rate), rate);
  const out = result.getChannelData(0);
  const drive = new Float32Array(result.length);
  const burst = (delay: number, duration: number, amp: number) => {
    const start = Math.round(rate * delay * .001);
    const decay = Math.exp(-1000 / (rate * duration));
    for (let i = start; i < drive.length; i++) {
      drive[i] += (2 * Math.random() - 1) * amp;
      amp *= decay;
    }
  };
  const seat = latch ? 3 : 4 + Math.random() * 3;
  const weilong = model === 'weilong-v11';
  const gan17 = model === 'gan17' && !latch;
  if (weilong) {
    burst(0, .39, .004);
    burst(seat, .72, 1);
    burst(seat + .98, .57, .39);
    burst(seat + 11.3 + Math.random() * 2, 1.85, key === 'tension' ? .075 : .09);
    burst(seat, 29, .06);
  } else if (gan17) {
    burst(.4, 1.5, .102);
    burst(seat, 1.68, 1);
    burst(seat + .89, .94, .48);
    burst(seat + 9 + Math.random() * 3.2, 2.18, key === 'travel' ? .074 : .16);
    burst(seat, 19, .128);
  } else if (mfg) {
    const outer = key === 'travel';
    burst(0, .6, .018);
    burst(seat, outer ? 1.34 : .98, 1);
    burst(seat + 1.1, 1.22, outer ? .38 : .28);
    burst(seat + 7.9 + Math.random(), 1.29, outer ? .312 : .217);
    burst(seat + 13 + Math.random() * 2.3, 2.54, outer ? .18 : .14);
    burst(seat, 29, .087);
  } else if ((!model || model === 'gan16-ui') && key === 'tension') {
    burst(0, 2.03, .285);
    burst(seat, 1.29, 1);
    burst(seat + .95, 1.6, .47);
    burst(seat + 4.8 + Math.random() * 2.1, 2.12, .264);
    burst(seat, 24, .117);
  } else {
    burst(0, 1.22, (key === 'tension' ? .051 : .316) * (.73 + .49 * Math.random()));
    burst(seat, 1.04 + .46 * Math.random(), 1);
    burst(seat + .81, 1.2, .32);
    burst(seat, 22, .088);
    burst(seat + 4 + Math.random() * 4, 1.85, latch ? .19 : .092);
  }
  // A hard, repeatable pawl contact on top of the irregular rub. Its
  // broadband attack stops one random grain from missing the main note.
  const attack = Math.round(seat * rate / 1000);
  drive[attack] += 1.89;
  drive[attack + 2] -= .63;
  const resonances = mfg ? mfgModes : weilong ? weiLongModes : gan17 ? magDriveModes : modes;
  for (const [hz, width, travel, tension, lock] of resonances) {
    const w = 2 * Math.PI * hz * tone / rate;
    const a = Math.sin(w) * width / (2 * hz);
    const p = 2 * Math.cos(w) / (1 + a), q = (1 - a) / (1 + a);
    const weight = latch ? lock ?? travel : key === 'tension' ? tension : travel;
    const gain = weight * (hz < 4500 ? body : 1) * Math.sqrt(a) / (1 + a);
    let y1 = 0, y2 = 0;
    for (let i = 0; i < out.length; i++) {
      const y = p * y1 - q * y2 + gain * (drive[i] - (i < 2 ? 0 : drive[i - 2]));
      out[i] += y;
      y2 = y1;
      y1 = y;
    }
  }
  let energy = 0, peak = .00001;
  for (let i = 0; i < out.length; i++) {
    peak = Math.max(peak, Math.abs(out[i]));
    energy += out[i] * out[i];
  }
  // A single sharp peak shouldn't flatten the following resonance.
  peak = .45 * peak + .55 * Math.sqrt(energy / 9.35);
  for (let i = 0; i < out.length; i++) out[i] *= Math.min(1, (out.length - i) / 120) / peak;
  return result;
}

export class DetentSound {
  private readonly banks = new Map<Detent, AudioBuffer[]>();
  private next = 0;

  constructor(private readonly bus: GainNode, private readonly model?: HardwareModel,
              private factory?: FactoryHardware) {}

  retuneDesign(factory: FactoryHardware) {
    if (factory.mm !== this.factory?.mm || factory.grams !== this.factory?.grams) this.banks.clear();
    this.factory = factory;
  }

  play(key: Detent, steps: number) {
    const ctx = this.bus.context;
    const bank = this.banks.get(key) ?? [];
    this.banks.set(key, bank);
    const replace = (this.factory?.id === 'clock-estar' && key === 'magnet')
      || (hasSpareFeet(this.factory) && key === 'edgeMagnet')
      || (this.factory?.id === '333-zhanchi-v5' && key === 'edgeMagnet')
      || (this.factory?.id === 'pyram-bell-v2' && key === 'edgeMagnet')
      || (key === 'tension' && (this.factory?.id === '222-gan251-m'
        || this.factory?.id === 'pyram-gan' || (!!this.factory && !this.factory.controls.travel && this.factory.controls.screw)));
    // Interchangeable nuts and inserts seat once even when skipping options.
    const count = replace && steps ? 1 : Math.abs(steps);
    if (!count) return;
    // A dropped frame or reduced motion can pass several teeth at once.
    // Preserve their order without playing an entire second turn afterwards.
    const spacing = Math.min(.027, .135 / count);
    this.next = Math.max(ctx.currentTime, this.next);
    for (let i = 0; i < count; i++) {
      if (bank.length < 5) bank.push(clickBuffer(ctx, key, this.model, this.factory));
      const source = ctx.createBufferSource();
      const level = ctx.createGain();
      const index = bank.length < 5 ? bank.length - 1 : 1 + Math.floor(Math.random() * 4);
      source.buffer = bank[index];
      [bank[0], bank[index]] = [bank[index], bank[0]];
      const latch = key === 'magnet' || key === 'edgeMagnet';
      const mfg = this.model === 'mfg-large' || this.model === 'mfg-compact';
      const pitch = replace ? .7 : latch && !mfg ? .78 : 1;
      source.playbackRate.value = pitch * (steps < 0 ? .95 : .985) + Math.random() * .04;
      // A lighter touch on the outer ring is audible in the
      // Cuboss clip. Level differences are estimates across recordings.
      const gan = !this.factory && (!this.model || this.model === 'gan16-ui');
      const gain = mfg ? key === 'edgeMagnet' ? .094 : key === 'travel' ? .27 : .227
        : key === 'tension' ? (gan ? .174 : .3) : .235;
      level.gain.value = gain * (mfg || this.model === 'weilong-v11' ? .86 + .25 * Math.random() : .68 + .57 * Math.random());
      source.connect(level).connect(this.bus);
      source.start(this.next);
      this.next += spacing;
    }
  }
}
