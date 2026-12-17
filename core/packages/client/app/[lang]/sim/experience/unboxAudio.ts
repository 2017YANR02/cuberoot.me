/** Short, original foley. The reference recording stays in the local research
 * archive. Time codes match the contact points in unboxScene, in seconds. */
type Kind = 'board' | 'paper' | 'slide' | 'seat' | 'latch' | 'hinge' | 'tap';
export type Cue = [time: number, kind: Kind, length: number, amplitude: number, pitch: number];

export function cues(edition: string): Cue[] {
  const tall = edition === 'amyth' || edition === 'aqualis';
  const long = edition === 'max-l';
  const track: Cue[] = [
    [1.23, 'board', .161, tall ? .158 : .355, 1.01],
    [1.246, 'board', .089, tall ? .043 : .076, .81],
    [1.26, 'slide', tall ? .48 : .74, .191, tall ? 1.12 : .95],
    [tall ? 1.67 : 1.91, 'board', .117, .235, 1.57],
    [2.75, 'paper', .347, .18, .91],
    [3.42, 'paper', .28, .109, 1.1],
    [3.94, 'slide', .55, .18, 1.1],
    [4.41, 'board', .079, .2, 1.74],
    [5.34, 'paper', .61, .185, .78],
    [5.56, 'seat', .17, .33, .856],
    [6.48, 'paper', .115, .118, 1.21],
    [6.55, 'tap', .104, .152, 1.18],
    [6.68, 'tap', .133, .21, .89],
    [7.045, 'latch', .107, .22, .93],
    [7.119, 'latch', .088, .141, 1.15],
    [7.12, 'hinge', .69, .075, 1.07],
    [7.983, 'tap', .069, .125, 1.14],
    [8, 'seat', .15, .24, 1.14],
    [8.22, 'slide', .31, .163, 1.37],
    [8.37, 'tap', .071, .155, 1.032],
    [9.69, 'latch', .086, .248, long ? 1.24 : 1.075],
    [9.73, 'hinge', .26, .1, 1.17],
    [10.053, 'seat', .154, .37, .78],
    [10.089, 'tap', .077, .164, .87],
    [11.99, 'hinge', .31, .08, .93],
    [12.285, 'latch', .091, .286, .89],
    [12.332, 'seat', .148, .248, 1.12],
  ];
  if (!tall) track.push([4.59, 'paper', .322, .19, .88], [4.68, 'board', .12, .19, 1.18]);
  if (long) track.push([10.49, 'tap', .112, .28, 1.08], [10.54, 'slide', .251, .148, .95]);
  else track.push([11.41, 'seat', .127, .25, 1.185], [11.46, 'tap', .089, .164, 1.32]);
  return track.sort((a, b) => a[0] - b[0]);
}

// Relative resonances of the closed box. The 180 / 280 Hz pair and
// high-frequency plastic transients were checked against the MAX footage.
const boardLevels = [.25, .7, .32, .24, .168];
const modes = {
  board: [184, 282, 422, 608, 891],
  seat: [204, 378, 635, 1202, 1888],
  tap: [506, 924, 1018, 1725, 2614],
  latch: [1113, 1679, 1862, 3037, 4183],
};

/** A few damped shell modes, plus grain moving across paper or plastic. */
export function foley([time, kind, length, gain, pitch]: Cue, rate: number) {
  const size = Math.ceil(length * rate);
  const pcm = new Float32Array(size + Math.ceil(rate * .125));
  const rub = kind === 'paper' || kind === 'slide' || kind === 'hinge';
  const impact = !rub && modes[kind];
  const h = kind === 'hinge' || kind === 'latch';
  const colour = (kind === 'slide' ? .22 : h ? .7 : .47) * pitch;
  const heavy = kind === 'board' && pitch < 1.25;
  let state = Math.round(time * 172912);
  const random = () => {
    state = Math.imul(1664525, state) + 1013904223 | 0;
    return state / 2147483648;
  };
  let lastHigh = 0, l = 0, b = 0, grain = 0, scrape = 0, peak = 0, body = 0, air = 0;
  for (let i = 0; i < size; i++) {
    const t = i / rate;
    const u = t / length;
    grain += .012 * (random() - grain);
    const raw = random();
    l += colour * (raw - l);
    b += .087 * (l - b);
    scrape += .19 * (b - scrape);
    const burst = (l - b) * .56 + (b - scrape) * 1.64;
    let out = 0;
    if (impact) {
      const attack = Math.min(t * 3200, 1);
      const transient = burst - (h ? .63 : 0) * lastHigh;
      lastHigh += .26 * (burst - lastHigh);
      out = transient * (1.68 * Math.exp(-u * 27) + .96 * Math.exp(-u * 7));
      if (kind === 'board') out *= heavy ? .93 : 1.17;
      for (let n = 0; n < impact.length; n++) {
        const omega = 2 * Math.PI * impact[n] * pitch;
        const resonance = heavy ? boardLevels[n] : .265 - n * .028;
        out += Math.sin(omega * (t + .00012 * attack)) * Math.exp(-t * (49 + n * 13) - .93 * u) * resonance;
      }
      out *= attack * (1 - u);
    } else {
      const rubSpeed = (kind === 'slide' ? 3.96 : 8.61) * pitch;
      const envelope = Math.sin(Math.PI * u);
      const motion = .54 + .19 * Math.sin(2 * Math.PI * t * rubSpeed + 1.8 * Math.sin(15 * u)) + .22 * Math.sin(u * 7.7);
      const rasp = Math.min(2.2, .46 + Math.abs(grain) * 6.5);
      out = (burst * .36 + scrape) * Math.pow(envelope, .78) * motion * rasp;
      if (h) out *= .51 + .26 * Math.sin(39 * u + 1.8 * Math.sin(9 * u));
    }
    air += (out - air) * (rub ? .19 : h ? .47 : heavy ? .216 : .35);
    body += (air - body) * (rub ? .1 : heavy ? .091 : .18);
    pcm[i] = body + (air - body) * (h ? .81 : heavy ? .65 : .63);
  }
  // Short tabletop and room reflections. Work backwards through each
  // delay to avoid a metallic feedback ring on the cardboard hits.
  for (const [seconds, weight] of [[.0027, .39], [.0073, -.34], [.0131, .25], [.0177, .19], [.0251, -.14], [.0351, .146], [.0517, -.089], [.0691, .059]]) {
    const lag = Math.round(seconds * rate);
    for (let i = pcm.length - 1; i >= lag; i--) pcm[i] += weight * .7 * pcm[i - lag];
  }
  for (const v of pcm) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < pcm.length; i++) pcm[i] *= gain * (rub ? .215 : .93) / (peak || 1);
  return pcm;
}

export function createUnboxAudio(edition: string, events = cues(edition)) {
  const live = new Set<AudioBufferSourceNode>();
  let context: AudioContext | undefined;

  function resume() {
    if (typeof AudioContext === 'undefined') return;
    try {
      context ??= new AudioContext({ latencyHint: 'interactive' });
      if (context.state === 'suspended') void context.resume().catch(() => {});
    } catch { /* The visual sequence also works with audio disabled. */ }
  }

  function emit(event: Cue, rate: number, delay = 0) {
    if (!context) return;
    const pcm = foley(event, context.sampleRate);
    const buffer = context.createBuffer(1, pcm.length, context.sampleRate);
    buffer.copyToChannel(pcm, 0);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = Math.pow(rate, .32);
    source.connect(context.destination);
    source.onended = () => { live.delete(source); source.disconnect(); };
    live.add(source);
    source.start(context.currentTime + delay);
  }
  function advance(previous: number, now: number, rate: number) {
    if (!context || context.state !== 'running') return;
    for (const event of events) {
      if (event[0] <= previous || event[0] > now || now - event[0] > .125 * rate) continue;
      emit(event, rate);
    }
  }
  function handle(part: string, action: 'open' | 'flip' | 'page', value: number, duration: number) {
    stop();
    resume();
    if (part === 'slipCover') {
      emit([3.94, 'slide', .29, .117, 1.12], 1);
      emit([8, 'seat', .121, .18, value ? 1.14 : .86], 1, duration);
    } else if (part === 'caseBase') {
      emit([7.12, 'hinge', .39, .12, .99], 1);
      emit([7.045, 'latch', .09, .255, value ? .88 : .98], 1, value ? 0 : duration * .92);
      emit([8, 'seat', .126, .22, value ? 1.08 : .92], 1, duration);
    } else if (part === 'accessoryBox') {
      emit([4.59, 'paper', .34, .18, .87], 1);
      emit([4.68, 'board', .1, .16, 1.12], 1, value ? 0 : duration * .86);
    } else if (part === 'magneticBit') {
      // Break contact at the start of opening. Reseat the magnetic end cap
      // at the end of closing, with the bit lightly touching its holder.
      emit([7.045, 'latch', .067, .133, value ? 1.41 : 1.21], 1, value ? 0 : duration * .93);
      emit([6.55, 'tap', .065, .081, 1.47], 1, duration * (value ? .78 : .36));
    } else if (part === 'tool' || part === 'rodsInsert') {
      emit([6.55, 'tap', .087, .11, part === 'tool' ? 1.28 : .86], 1, duration * .87);
    } else if (part === 'tray') {
      emit([3.94, 'slide', .28, .135, 1.03], 1);
      emit([1.23, 'board', .12, .132, .96], 1, duration * .92);
    } else if (part === 'manual' && action === 'open') {
      for (let i = 0; i < 5; i++) {
        emit([2.75 + i * .09, 'paper', .21, .095, .92 + i * .067], 1, duration * i * .18);
        if (!duration) break;
      }
    } else if (action !== 'page') {
      emit([3.42, 'paper', part === 'manual' ? .49 : .32, .17, value ? 1.1 : .93], 1);
    }
  }
  function stop() {
    for (const source of live) { source.stop(); source.disconnect(); }
    live.clear();
  }
  function dispose() {
    stop();
    if (context) void context.close().catch(() => {});
    context = undefined;
  }
  return { resume, advance, handle, stop, dispose };
}
