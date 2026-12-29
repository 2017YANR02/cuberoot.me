// Centre frequency and bandwidth are in Hz, tails in ms. The optional
// fifth column is for a lone stop heard outside a sequence of turns.
// Resonances fitted by ear and spectral comparison. Recordings stay offline.
// See docs/design/sim-realistic-puzzle-sources.md for the listening excerpts.
export type Timbre = {
  modes: readonly (readonly [hz: number, width: number, hit: number, slide: number, stop?: number])[];
  /** Relative softening of the contact crest in the recording. */
  flex?: number;
  /** Duration of the final loaded glide, in milliseconds. */
  contact: number;
  /** Fraction of the rail noise carried by continuous sliding. */
  glide?: number;
  /** Longer contact interval heard in an isolated stop, where available. */
  stop?: number;
  slide: number;
  impact: number;
  tail: number;
  aftershock: number;
  body: number;
  cutoff: number;
  /** Fraction of staggered, overlapping rail contacts. */
  roll?: number;
  /** Strength of the distinct inner foot knock under the sliding sound. */
  knock?: number;
  /** Geared wheel with a pinion instead of sliding cubie feet. */
  wheel?: boolean;
  /** Relative level of the lighter secondary contacts as the pieces seat. */
  settle?: number;
  /** Variation in striking force between turns at a similar speed. */
  variation?: number;
  /** Local changes in pressure along the sliding tracks, from 0 to 1. */
  texture?: number;
};

export const gan16Ui: Timbre = {
  settle: 0.52, variation: 0.51,
  contact: 12, slide: 1.55, impact: .81, tail: 11.3, aftershock: .27, body: 2.28, cutoff: 803,
  modes: [
    [978,222,.74,.51], [1570,236,.731,.548], [2120,390,.306,.278], [2630,380,.134,.151],
    [3240,480,.159,.186], [3850,410,.199,.199], [4660,530,.616,.501],
    [5500,550,.793,.771], [6110,433,.517,.56], [7020,650,.45,.39],
    [7850,820,.301,.242], [9170,1040,.159,.159], [10750,1210,.054,.069],
  ],
};

export const turnSampleRate = 32000;
const random = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

export function fillTurnGrain(out: Float32Array, contact: boolean, fast: boolean, tone: Timbre) {
  const length = out.length, sampleRate = turnSampleRate;
  const excitation = new Float32Array(length);
  // A loose cluster of small contacts, with a much sharper strike on seating.
  // Ring-down is independent of how long the player takes to finish the turn.
  const tap = (ms: number, level: number, decayMs: number) => {
    const start = Math.round(ms * sampleRate / 1000);
    const decay = Math.exp(-1000 / (sampleRate * decayMs));
    for (let i = start; i < length; i++) {
      excitation[i] += random(-1, 1) * level;
      level *= decay;
      if (level < .0001) break;
    }
  };
  // The pads touch before the detent seats. Give the short, harder strike
  // its own attack instead of stretching it together with the sliding noise.
  const strike = contact ? random(11, 19) : random(3, 17);
  const tail = tone.tail / 12;
  const roll = tone.roll ?? 0;
  const flex = tone.flex ?? 0;
  if (tone.wheel) {
    // The thumb wheel loads a stack of pinions. The first tooth hits
    // sharply and the remainder catch up with a slightly delayed clack.
    if (contact) {
      tap(strike - 7, .18, 3.4);
      tap(strike - 4, .35, 1.26);
      tap(strike, 1, random(1.62, 3.95));
      tap(strike + random(2, 8), random(.47, .91), 3.4);
      tap(strike + random(6, 13), random(.27, .72), 4.1);
      tap(strike + random(13, 23), random(.07, .27), 4.9);
      tap(strike + 13, .16, 10.1);
    } else {
      tap(1, .12, 4.3);
      tap(6, .21, 5.7);
      tap(14, .09, 9);
    }
  } else if (contact) {
    // The two sliding feet are still under load while the magnets pull
    // the face into place. Bridge the last bit of travel and drop the
    // pressure after the catch. The ridges pass the contact at slightly
    // different times on either track, breaking up the soft leading rub.
    const span = (fast ? tone.contact : tone.stop ?? tone.contact) * random(.81, 1.16);
    const load = Math.min(.74, span * .023);
    const begin = Math.max(0, strike - span * .84);
    const end = Math.max(strike + .76 * span, begin + 1.48 * span);
    const offset = random(0, 2 * Math.PI);
    const frequency = random(.67, 1.74);
    for (let i = Math.floor(begin * sampleRate / 1000); i < end * sampleRate / 1000; i++) {
      const t = i * 1000 / sampleRate;
      const x = Math.min((t - begin) / (.47 * span), (end - t) / (.54 * span), 1);
      const ridge = .76 + .26 * Math.sin(offset + frequency * t) + .17 * Math.sin(t * 2.18);
      excitation[i] += random(-1, 1) * Math.max(0, x) * ridge * load;
    }
    const scrape = tone.slide / tone.impact;
    tap(0, (fast ? .062 : .048) * scrape, 9.3);
    tap(strike - random(6, 11), (fast ? .18 : .122) * scrape, 3.7);
    // Adjacent rails load a little apart. A broad attack and a second
    // impulse can merge under pressure, or be heard as a short doublet.
    tap(strike - random(1, 4.2), random(.24, .63), random(1.05, 2.13));
    // The initial collision is a very short pressure impulse. A rougher,
    // independently decaying excitation follows as the two tracks slip.
    const impact = Math.round(strike * sampleRate / 1000);
    const impulse = random(1.31, 2.69) * (1 - .53 * load) * (1 - .67 * flex);
    excitation[impact] += impulse;
    excitation[impact + 1] += impulse * .54;
    excitation[impact + 3] -= impulse * .32;
    tap(strike, .94 - .6 * load, random(1.12, 2.15));
    tap(strike, .061 * scrape, tone.tail * 1.09);
    tap(strike + 6, random(.022, .039) * scrape, tone.tail * 2.16);
    tap(strike + random(2.6, 10.5), random(.4, 1.11) * tone.aftershock, random(.67, 2.18));
    tap(strike + random(6, 15), random(.08, fast ? .27 : .21), 1.68);
    if (Math.random() < .18 * tail) tap(strike + random(4, 11), random(.28, .63), random(1.1, 2.1));
    // A second, duller stop as the next corner seats after the first.
    // Its spacing is independent of the player's turn speed.
    if (Math.random() < (fast ? .33 : .51) * tail) {
      tap(strike + random(14, 34), random(.077, .224) * tone.slide, random(1.5, 3.2));
    }
    for (let i = 0; i < 6; i++) {
      const ms = random(2, fast ? 51 : 38);
      tap(strike + ms, random(.03, .244) * Math.exp(-ms / (18 * tail)), random(.55, 2.2));
    }
    // The lighter trailing edges separate as load comes off the last
    // track. Keep these taps aperiodic and independent of the next turn.
    const settle = (tone.settle ?? .28) * random(.66, 1.17);
    const late = random(10.4, 18.3);
    tap(strike + late * .62, .24 * settle, 7.1);
    tap(strike + late, random(.33, .68) * settle, random(1.2, 3.7));
    tap(strike + late + random(3, 11), random(.19, .44) * settle, 3.8);
    tap(strike + late + random(13, 24), random(.17, .42) * settle, 5.4);
    // A short stroke can still carry the pressure of the previous foot.
    // This rub starts earlier than the main attack and avoids a silent gap.
    tap(random(.6, 3.7), random(.085, .24) * settle, 11.3);
    tap(strike + late + random(25, 38), random(.06, .19) * settle, 6.8);
  } else if (!fast) {
    // Slow drags keep the same faces in contact. Crossfade the friction
    // over neighbouring frames so a slow quarter turn never sounds like
    // a series of detents. The final magnetic stop is still separate.
    const duration = Math.round(random(.051, .075) * sampleRate);
    const period = random(.0034, .0081) * sampleRate;
    const phase = random(0, Math.PI);
    for (let i = 0; i < duration; i++) {
      const envelope = Math.sin(Math.PI * i / duration);
      excitation[i] = random(-1, 1) * envelope * (.64 + .19 * Math.sin(i / period + phase));
    }
  } else {
    // A short scrape spreads the energy over several staggered contacts.
    // Keep the sharp snap exclusive to an actual alignment.
    tap(0, random(.065, .157), tone.tail * 1.61);
    tap(strike + random(5, 12), random(.091, .146), tone.tail * 1.23);
    const glide = tone.glide ?? 0;
    tap(strike, random(.29, .56) * (1 - glide), random(1.3, 2.6));
    // A pad travelling over a dry track can catch several times,
    // with the contact pressure falling off through the stroke.
    let ms = random(1, 6);
    const spacing = random(1.8, 5.1);
    for (let i = 0; i < 6; i++) {
      tap(ms, random(.052, .313) * Math.exp(-ms / (15 * tail)), random(.46, 2.26));
      ms += spacing * random(.73, 1.54);
    }
    if (glide) {
      // Adjacent sliding contacts overlap for a few tens of milliseconds.
      // Smooth both ends of a grain without smearing the separate impact.
      const phaseOffset = random(0, Math.PI);
      const span = Math.round(sampleRate * random(.032, .054));
      for (let i = 0; i < span; i++) {
        const t = i / span;
        const pressure = Math.sin(Math.PI * t);
        const texture = .26 + .08 * Math.sin(phaseOffset + 29 * t);
        excitation[i] = excitation[i] * (1 - glide * (1 - pressure))
          + random(-1, 1) * texture * pressure * glide;
      }
    }
  }

  if (roll && (contact || fast)) {
    // The following contacts overlap the end of the stroke, with the
    // spacing and pressure drifting as a finger rolls off the last edge.
    const gap = random(2.7, 6.5);
    const level = (contact ? .51 : .31) * roll;
    let ms = random(.1, 4.7);
    while (ms < 47 * tail) {
      tap(ms, level * random(.46, 1.38) * Math.exp(-ms / (28 * tail)), random(.66, 2.8));
      ms += gap * random(.71, 1.77);
    }
    tap(strike, roll * .078, 1.92 * tone.tail);
  }

  // An injection-moulded rail loads on a few small contact patches as
  // it flexes. Excite the shell in short, uneven bursts. Consecutive
  // impulses excited by the same foot have a common pressure envelope.
  if (!tone.wheel && (contact || fast)) {
    const roughness = tone.texture ?? .7;
    const fall = Math.exp(-1 / (random(.28, 1.15) * (1 - .52 * flex) * sampleRate / 1000));
    let strength = 0;
    let next = 0;
    const seat = Math.round(strike * sampleRate / 1000);
    for (let i = 0; i < length; ++i) {
      if (i === next || contact && i === seat) {
        strength = contact && i === seat ? 1.6 : random(.34, 2.16 + .9 * flex);
        next = i + Math.round(random(.52, 4.07 + 2.1 * flex) * sampleRate / 1000);
      }
      excitation[i] *= 1 + roughness * (strength - 1);
      strength *= fall;
    }
  }

  // A succession of hard contact points on the rails, sparse enough
  // to resolve individually between the friction noise and the stop.
  if (flex && (contact || fast)) {
    const level = flex * (contact ? 1.58 : .68);
    const span = (contact ? 68 : 49) * tail;
    const step = random(3.91, 8.13);
    const width = random(1.4, 3.1);
    for (let t = random(1, 5); t < span; t += step * random(.64, 1.48)) {
      const amp = random(.31, 1.4) * level * Math.exp(-t / span);
      const n = Math.round(sampleRate * t / 1000);
      const far = n + Math.round(sampleRate * random(.00044, .00163));
      excitation[n] += amp;
      excitation[n + 1] -= amp * .28;
      excitation[far] += amp / width;
    }
  }

  // Suppress the low rumble below the shell resonances. Do this once
  // per buffer so the audio graph can stay idle between turns.
  const pole = Math.exp(-2 * Math.PI * tone.cutoff / sampleRate);
  for (let pass = 0; pass < 2; pass++) {
    let low = 0;
    for (let i = 0; i < length; i++) {
      low += (1 - pole) * (excitation[i] - low);
      excitation[i] -= low;
    }
  }

  // Contact point and finger pressure shift the colour of a whole
  // strike together. The scrape rolls off sooner than the final click.
  const brightness = contact ? random(.72, 1.41) : random(.42, 1.02);
  const hold = tone.knock ? random(.57, 1.41) : 1;
  // Parallel two-pole bandpasses driven by the same irregular impacts.
  for (const [hz, width, hit, slide, stop = hit] of tone.modes) {
    const w = 2 * Math.PI * hz * random(.977, 1.023) / sampleRate;
    // Gripping the body damps the contact between the teeth less than
    // it damps the broad noise from the rubbing tracks.
    const damp = 1 - flex * (contact ? .26 : .18);
    const a = Math.sin(w) * width * damp * (contact ? 1.07 : 1.4) / (2 * hz);
    const p = 2 * Math.cos(w) / (1 + a), q = (1 - a) / (1 + a);
    // In isolated turns the lower shell modes are easier to distinguish.
    // Fast strings bring the higher, shorter rail resonance to the fore.
    const body = hz >= 2750 && hz < 4400;
    const shell = body ? (fast ? .96 : 1.12) : 1;
    const pressure = contact ? shell : (hz < 3600 ? 1.03 : 1);
    const colour = hz < 4400 ? 1 : brightness * hold;
    const drive = contact ? (fast ? hit : stop) : slide;
    const gain = drive * pressure * colour * random(.8, 1.2) * Math.sqrt(a) / (1 + a);
    // The upper partials are easiest to hear on the attack. The body
    // continues ringing after contact as finger pressure damps the edge.
    const bright = contact && hz > 6400;
    const crest = Math.round(strike * sampleRate / 1000);
    let y1 = 0, y2 = 0, upper = 1;
    for (let i = 0; i < length; i++) {
      const y = p * y1 - q * y2 + gain * (excitation[i] - (i >= 2 ? excitation[i - 2] : 0));
      if (bright && i > crest) upper += (.59 - upper) * .006;
      out[i] += y * upper;
      y2 = y1;
      y1 = y;
    }
  }
  // A few short, filtered returns from the neighbouring shells. Mix
  // backwards so the reflections never feed back into the dry strike.
  for (const [ms, gain] of [[random(.31, .74), .19], [random(1.2, 2.4), -.14],
    [random(3, 5), .21], [random(6, 11), -.13], [random(11, 14), .102],
    [random(16, 19), .076], [random(21, 27), -.065], [random(31, 39), .054],
    [random(47, 52), .041], [random(59, 67), -.022], [random(70, 84), .018]]) {
    const lag = Math.round(ms * sampleRate / 1000);
    const amount = (.355 + flex * .18) * gain;
    for (let i = length - 1; i > lag; i--) out[i] += amount * (out[i - lag] + out[i - lag - 1]);
  }
  // A cluster of weak, diffuse returns keeps the tail continuous
  // without sustaining the sharp upper harmonics of the magnet strike.
  let diffuse = 0;
  for (let i = 0; i < length; i++) {
    diffuse += .46 * (out[i] - diffuse);
    if (i + 926 < length) out[i + 926] += diffuse * .041;
    if (i + 1551 < length) out[i + 1551] -= diffuse * .024;
    if (i + 2077 < length) out[i + 2077] += diffuse * .014;
  }
  // Closely spaced reflections arrive through the hand and the nearby
  // plastic. A set of short, decorrelated delays broadens the decay
  // without an always-running reverb or a repeating echo in fast solves.
  const decay = tone.wheel ? .54 : .69 + .26 * (tone.settle ?? .28) + .52 * flex;
  for (const ms of [4.13, 7.81, 13.73, 22.53, 32.36, 41.74]) {
    const lag = Math.round(ms * sampleRate / 1000);
    const amount = (.149 - .00225 * ms) * decay;
    let reflected = 0;
    for (let i = 0; i + lag < length; ++i) {
      reflected += .71 * (out[i] - reflected);
      out[i + lag] += amount * reflected;
    }
  }
  let peak = 0;
  for (let i = 0; i < length; i++) {
    out[i] *= Math.min(1, i / 10, (length - 1 - i) / 140);
    peak = Math.max(peak, Math.abs(out[i]));
  }
  // Flexible tracks spread the pressure spike. Saturate the individual
  // resonating grain, before the lower-frequency shell knock is added.
  for (let i = 0; i < length; ++i) {
    const x = out[i] / peak;
    out[i] = flex ? x * (1 + .6 * flex) / Math.sqrt(1 + 8 * flex * x * x) : x;
  }
  // The short knock is transmitted through the shell and the player's
  // grip. Its low, heavily damped modes start with the main contact.
  const onset = Math.round(strike * sampleRate / 1000);
  const knock = tone.body * (contact ? random(.021, .057) : random(.004, .016));
  const fundamental = random(132, 195);
  for (let i = onset; i < length; i++) {
    const t = (i - onset) / sampleRate;
    const a = 2 * Math.PI * fundamental * t;
    out[i] += knock * (Math.sin(a) * Math.exp(-t * 128)
      + .72 * Math.sin(a * .48) * Math.exp(-t * 103)
      + .39 * Math.sin(a * 2.7) * Math.exp(-t * 205)
      + .26 * Math.sin(a * 4.3) * Math.exp(-t * 278));
  }
  if (tone.knock && (contact || fast)) {
    // Wider feet leave the rail in a cascade. Each foot excites the
    // hollow wall more briefly than the bass transmitted to the grip.
    const count = contact ? 3 : 2;
    const level = tone.knock * (contact ? .38 : .14) / hold;
    for (let k = 0; k < count; k++) {
      const amp = level * random(.45, 1.03) / (k + 1);
      const width = random(215, 360);
      const w = random(540, 1050) * 2 * Math.PI;
      const start = onset + Math.round(k * random(.004, .012) * sampleRate);
      for (let i = start; i < Math.min(length, start + .029 * sampleRate); i++) {
        const t = (i - start) / sampleRate;
        out[i] += amp * (Math.sin(t * w) + .63 * Math.sin(t * w * 1.64))
          * Math.exp(-width * t);
      }
    }
  }
}

// Smart cubes send completed turns. Combine the simulator's slide and landing
// into a single reusable sample, with the same 28 ms separation as instant().
export function speedCubeTurnSamples(fast: boolean) {
  const offset = Math.round(turnSampleRate * .028);
  const rub = new Float32Array(Math.round(turnSampleRate * .094));
  const hit = new Float32Array(Math.round(turnSampleRate * .146));
  fillTurnGrain(rub, false, fast, gan16Ui);
  fillTurnGrain(hit, true, fast, gan16Ui);
  const samples = new Float32Array(hit.length + offset);
  for (let i = 0; i < rub.length; i++) samples[i] = rub[i] * .175 * gan16Ui.slide;
  for (let i = 0; i < hit.length; i++) samples[i + offset] += hit[i] * .44 * gan16Ui.impact;
  return samples;
}
