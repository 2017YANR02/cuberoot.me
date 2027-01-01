import { COMPANY_ROOMS, companyRoomAt } from './space-state';
import { sampleX5Walkthrough, X5_WALKTHROUGH_DURATION } from './space-x5-walkthrough';
import type { SpaceSoundMixer } from './space-sound-mixer';

type Point = { x: number; y: number; z: number };
type Direction = Pick<Point, 'x' | 'z'>;
type Mixer = Pick<SpaceSoundMixer, 'loop' | 'play' | 'reverb'>;
export type ShoeContact = { step: number; speed: number };

// The two grilles in x5_coolers.py after x5_plan.transform and the room origin.
// Keep the compressor fixed in the world as the listener pans across the aisle.
export function officeField(mix: Mixer, eye: Point, right: Direction) {
  const zone = companyRoomAt(eye.x, eye.z);
  const enclosed = zone === COMPANY_ROOMS.office || zone === COMPANY_ROOMS.studio407;
  const hard = zone === COMPANY_ROOMS.foyer;
  const open = zone === COMPANY_ROOMS.lounge;
  const x = -18.76 - eye.x, z = 12.39 - eye.z;
  const distance = Math.hypot(x, .38 - eye.y, z);
  const pan = .85 * (x * right.x + z * right.z) / Math.max(1, distance);
  const near = 1 / (1 + (distance / 2.85) ** 2);
  const level = enclosed ? 0 : near * (open ? .32 : .095);
  // The return vent is a second, lower fan. Use the same local recording,
  // with independent phase, so a stationary listener does not hear a
  // repeated 13.4 s swell. Keep the fans fixed on opposite walls.
  const room = enclosed ? .21 : open ? .32 : .26;
  const across = .23 * right.z;
  mix.loop('x5-room', room * .78, 1, across, enclosed ? 4900 : 7900);
  mix.loop('x5-vent', room * .63, .884, -across, enclosed ? 1980 : 3200);
  mix.loop('x5-cooler', level, 1, pan, open ? 1100 + 5100 * near : 860);
  mix.reverb(hard ? .53 : open ? .39 : .16, open ? .052 : .031, hard ? .39 : open ? .27 : .16, open ? 4700 : 2400);
}

// Two sets of nine isolated left/right shoe contacts at half-second offsets.
// The same step number gives the same take after seeking or printing a movie.
export function officeFootfall(mix: Mixer, eye: Point, { step, speed }: ShoeContact) {
  const finish = companyRoomAt(eye.x, eye.z)?.finish;
  if (!finish) return;
  const soft = finish === 'carpet', stone = finish === 'stone';
  // Each stride through the nine takes is coprime to nine. Offset the
  // next permutation so its first four contacts never replay the last four.
  const group = Math.floor(step / 9) % 9;
  const take = ((5 + 3 * group) * (step % 9) + group * (3 * group + 1) / 2) % 9;
  const offset = (take + (soft ? 9 : 0)) * .5 + .032;
  const effort = Math.min(1, Math.max(0, (speed - .12) / 1.17)) ** .65;
  const rate = (stone ? 1.08 : .97) + .046 * Math.sin(step * 4.69) - .065 * (1 - effort);
  const gain = (soft ? .37 : stone ? .43 : .40) * (.41 + .59 * effort) * (1 + .094 * Math.cos(step * 2.59));
  const pan = step % 2 ? .14 : -.14;
  const cutoff = soft ? 4250 : stone ? 12400 : [1, 4, 6, 8].includes(take) ? 6950 : 9850;
  mix.play('x5-shoes', gain, rate, pan, cutoff * (.63 + .37 * effort), offset, .448);
  if (!soft) {
    // Early wall return. The diffuse late tail is shared with the room.
    mix.play('x5-shoes', gain * (stone ? .22 : .13), rate, -pan * 3, 3850, offset, .38, stone ? .019 : .027);
  }
}

// Integrate horizontal travel once, at a fixed cadence independent of render
// FPS. Standing pans and the vertical movement of the camera add no steps.
type TourContact = ShoeContact & { time: number };
let contacts: TourContact[] | undefined;
function tourContacts() {
  const out: TourContact[] = [];
  let previous = sampleX5Walkthrough(0).position, phase = .48;
  for (let i = 1; i <= X5_WALKTHROUGH_DURATION * 30; i++) {
    const t = i / 30, p = sampleX5Walkthrough(t).position;
    const metres = Math.hypot(p[0] - previous[0], p[2] - previous[2]);
    previous = p;
    if (metres * 30 < .12) continue;
    const stride = Math.min(.66, .32 + .28 * metres * 30);
    const advance = metres / stride;
    phase += advance;
    if (phase >= 1) {
      phase -= 1;
      out.push({ step: out.length, time: t - phase / (30 * advance), speed: metres * 30 });
    }
  }
  return out;
}

export function tourFootfall(from: number, to: number): ShoeContact | undefined {
  if (to <= from || to - from > .25) return;
  const events = contacts ??= tourContacts();
  return events.find(e => e.time > from && e.time <= to);
}
