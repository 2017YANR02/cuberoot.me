import type { ColorClassifier } from './color-model';

type Pixels = Uint8Array | Uint8ClampedArray;
type Adjustment = { gain: number; cast: number };
const neutral: Adjustment = { gain: 1, cast: 0 };
const table = (gain: number) => Uint8ClampedArray.from({length:256}, (_, c) => (c+14)*gain-14);

/** Estimate a conservative per-frame color correction. Work on sparse
 * samples and three byte lookup tables. Never rewrite the source image or
 * the luminance used for edges. The classifier's RGB cache stays reusable. */
function estimateFrame(classify: ColorClassifier, data: Pixels, channels: 3 | 4): Adjustment {
  const score = classify.logEvidence;
  if (!score) return neutral;
  const stride = channels * (Math.floor(data.length / channels / 6000) | 1);
  const red = new Uint16Array(256), green = new Uint16Array(256), blue = new Uint16Array(256);
  let samples = 0;
  for (let i = 0; i < data.length; i += stride) {
    if (channels === 4 && data[i+3] <= 192) continue;
    red[data[i]]++; green[data[i+1]]++; blue[data[i+2]]++;
    ++samples;
  }
  if (samples < 128) return neutral;
  function high(hist: Uint16Array) {
    let target = samples * .003;
    for (let i = 255; i > 0; i--) if ((target -= hist[i]) <= 0) return i;
    return 0;
  }
  const R = high(red), G = high(green), B = high(blue);
  // Keep featureless darkness and missing channels out of the evidence test.
  // Dim and tinted clips can still contain recoverable colour information.
  if (G < 32 || Math.min(R,B) < 12) return neutral;
  const tinted = Math.min(R,B) < G * .65;
  const dim = 238/(G+14) > 1.32;
  if (dim || tinted) {
    // A flat dim wall has no colour reference. Large gains would turn
    // uninformative pixels into high-confidence white stickers.
    let shadow = 0;
    for (let i = 0; i < .7 * G; i++) shadow += green[i];
    if (shadow < samples * .02) return neutral;
  }
  // The pigment model already covers ordinary exposure and mild casts.
  // Leave these alone even when a pale hand fills most of the frame.
  if (G >= 210 && G <= 239 && Math.abs(R-B) < 24) return neutral;

  // Above the sRGB toe, multiplicative illumination acts on (value + 14).
  // Estimate the warm/cool cast from the mode of near-neutral highlights.
  // A single clipped channel can still leave the opposite ratio measurable.
  const counts = new Uint16Array(41), sums = new Float64Array(41);
  for (let i = 0; i < data.length; i += stride) {
    if (channels === 4 && data[i+3] <= 192) continue;
    const r = data[i], g = data[i+1], b = data[i+2];
    if (g < .90*G || g > 251 || (r >= 253 && b >= 253)) continue;
    const u = (r-g)/(g+14), v = (g-b)/(g+14);
    const cast = r >= 253 ? v : b >= 253 ? u : .5*(u+v);
    if (Math.abs(cast) > .16 || (r < 253 && b < 253 && Math.abs(u-v) > .045)) continue;
    const k = Math.round(cast*100)+20;
    counts[k]++; sums[k] += cast;
  }
  let mass = 0, cast = 0;
  for (let i=1; i<40; i++) {
    const n = counts[i-1]+counts[i]+counts[i+1];
    if (n > mass) { mass = n; cast = (sums[i-1]+sums[i]+sums[i+1])/n; }
  }
  const estimate = (R-B)/(2*(G+14));
  if (mass < 12) cast = Math.abs(estimate) > .045 ? estimate : 0;
  else if (Math.abs(cast-estimate) > .075) cast = 0;
  cast = Math.max(-.12, Math.min(.12, Math.abs(cast) < .025 ? 0 : cast));
  const exposure = G >= 210 && G <= 239 ? 1 : Math.min(1.32, 238/(G+14));
  if (cast === 0 && exposure === 1) return neutral;
  // Reject false casts from highlights on hands or a colorful background.
  // Compare each proposed transform with doing nothing under the same
  // trained density. Include the Jacobian of the RGB scale change.
  const step = channels * (Math.floor(data.length / channels / 96) | 1);
  const samplesRGB: number[] = [];
  for (let i=0; i<data.length; i+=step) {
    if (channels === 4 && data[i+3] <= 192) continue;
    const r=data[i], g=data[i+1], b=data[i+2];
    samplesRGB.push(r,g,b,score(r,g,b));
  }
  if (samplesRGB.length < 64) return neutral;
  let best = .12, result = neutral;
  const tryGain = (gain: number, temperature: number) => {
    const r = table(gain/(1+temperature)), g = table(gain), b = table(gain/(1-temperature));
    let value = 0;
    for (let i=0; i<samplesRGB.length; i+=4) {
      const diff = score(r[samplesRGB[i]],g[samplesRGB[i+1]],b[samplesRGB[i+2]]) - samplesRGB[i+3];
      value += Math.max(-3, Math.min(3, diff));
    }
    value = 4*value/samplesRGB.length + Math.log(gain**3/(1-temperature**2));
    if (value > best) {
      best = value;
      result = { gain, cast: temperature };
    }
  };
  if (dim || tinted) {
    const gain = dim ? Math.min(2.8, 238/(G+14)) : exposure;
    const tint = R >= 253 ? (G-B)/(G+14) : B >= 253 ? (R-G)/(G+14) : estimate;
    tryGain(gain, tinted ? Math.max(-.4, Math.min(.4, tint)) : cast);
  }
  tryGain(exposure,cast);
  if (cast && exposure !== 1) tryGain(exposure,0);
  if (Math.abs(estimate-cast) > .025 && Math.abs(estimate) < .13) tryGain(exposure,estimate);
  return result;
}

function corrected(classify: ColorClassifier, {gain,cast}: Adjustment): ColorClassifier {
  if (Math.abs(gain-1) + Math.abs(cast) < .001) return classify;
  const r = table(gain/(1+cast)), g = table(gain), b = table(gain/(1-cast));
  return (x,y,z) => classify(r[x],g[y],b[z]);
}

export function balanceColorModel(classify: ColorClassifier, data: Pixels, channels: 3 | 4 = 4) {
  return corrected(classify, estimateFrame(classify,data,channels));
}

/** One stream per clip. An isolated reflection or passing thumb must not
 * change the colors of subsequent frames. The median rejects spikes before
 * a time-based low-pass filter. Neither frames nor labels are retained. */
export function createVideoColorModel(classify: ColorClassifier) {
  const median = (x:number,y:number,z:number) => Math.max(Math.min(x,y), Math.min(Math.max(x,y),z));
  const recent: Adjustment[] = [];
  let smoothed: Adjustment | undefined, previous = NaN;
  return (data: Pixels, time: number, channels: 3 | 4 = 4) => {
    const dt = time - previous;
    previous = time;
    if (!(dt > 0 && dt < .6)) { recent.length = 0; smoothed = undefined; }
    const current = estimateFrame(classify,data,channels);
    recent.push(current);
    if (recent.length < 3) return corrected(classify,current);
    const [a,b,c] = recent;
    recent.shift();
    const gain = median(a.gain,b.gain,c.gain), cast = median(a.cast,b.cast,c.cast);
    const blend = 1 - Math.exp(-dt/.24);
    const step = (x:number,y:number,speed:number) => x + Math.max(-speed*dt,Math.min(speed*dt,(y-x)*blend));
    smoothed = smoothed
      ? { gain:step(smoothed.gain,gain,.36), cast:step(smoothed.cast,cast,.16) }
      : { gain,cast };
    return corrected(classify,smoothed);
  };
}
