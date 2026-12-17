import * as T from 'three';
import type { Frame } from '../framing';
import type { Collection } from './collection';
import { paper, type RetailPlan } from './plan';

export function puzzleShot(clock: boolean): [number, number, number, number] {
  return clock ? [0, 16, 1.44, 1.44] : [32, 29, 2.18, 2.19];
}

// Project the measured swept volume onto the camera axes. A lid may
// travel behind the puzzle, and the egg and split cases open quite differently.
// Reserve a perspective margin toward the near side at the studio's 25° FOV.
function caseFrame(s: Collection, time: number, yaw: number, pitch: number): Frame {
  const sweep = s.storage!.footprint.clone().translate(s.station);
  return sweptFrame(sweep, time, yaw, pitch);
}

function sweptFrame(sweep: T.Box3, time: number, yaw: number, pitch: number): Frame {
  const center = sweep.getCenter(new T.Vector3());
  const { x, y, z } = sweep.getSize(new T.Vector3());
  const azimuth = T.MathUtils.degToRad(yaw);
  const elevation = T.MathUtils.degToRad(pitch);
  const sa = Math.abs(Math.sin(azimuth)), ca = Math.abs(Math.cos(azimuth));
  const se = Math.sin(elevation), ce = Math.cos(elevation);
  const ground = x * sa + z * ca;
  const near = (ground * ce + y * se) * Math.tan(T.MathUtils.degToRad(12.5));
  return [time, center.x, center.y, center.z, yaw, pitch,
    (x * ca + z * sa + near) * 1.07, (y * ce + ground * se + near) * 1.07];
}

export function shots(s: Collection, plan: RetailPlan): Frame[] {
  const { width: w, height: h, depth: d } = s.carton.size;
  const slotX = s.carton.insert ? -s.carton.insert.x : s.carton.size.slotX;
  const slotZ = s.carton.insert?.z ?? s.carton.size.slotZ;
  const { rack, landing, station, storage, clock } = s;
  const span = w + h * .55 + d * .22;
  const rise = h + d * 1.27 + w * .23;
  const { insert } = s.carton;
  const left = Math.min(-w / 2, storage ? station.x + storage.footprint.min.x : landing.x - .53);
  const right = Math.max(rack.max.x, w / 2, landing.x + .53);
  const front = Math.max(s.rowZ + .62, rack.max.z);
  const { header } = s.carton;
  // Resize may occur with the pack still upright. Measure the sliding
  // phase in its own flat pose, independently of the last rendered frame.
  if (header) s.carton.stand(s.root, 0);
  const back = -d / 2 - header;
  const cx = (left + right) / 2;
  const cz = (back + front) / 2;
  const lay: Frame = [plan.layTime, cx, h / 2, cz, 0, 88,
    (right - left) * 1.165 + .12, (front - back) * 1.19 + .13];
  // The lid, sleeve or folded wings stay in frame until the next action.
  // Measure once when the shot list is built, never in the playback loop.
  const { display, slide, lengthwise, hinged } = s.carton;
  const opening = plan.clear - plan.open;
  function revealBox(progress: number, yaw: number, pitch: number) {
    s.carton.open(T.MathUtils.smoothstep(progress, 0, 1));
    const bounds = new T.Box3().setFromObject(s.carton.root);
    return sweptFrame(bounds, plan.open + progress * opening, yaw, pitch);
  }
  const frontView: Frame[] = header ? [
    [0, 0, (d + header) * .46, 0, 24, 16, span * 1.12, (d + header + h * .32) * 1.17],
    [.39, 0, (d + header) * .46, 0, 20, 15, span * 1.12, (d + header + h * .32) * 1.17],
    [(plan.open + .39) / 2, 0, (d + header + h) * .35, -header * .28, 6, 39, span * 1.32, rise + header],
  ] : [
    [0, 0, h * .53, 0, display ? 13 : 18, display ? 29 : 65, span * 1.03, rise * .94],
    [.59, 0, h * .53, 0, display ? 9 : 13, display ? 33 : 70, span, rise * .88],
  ];
  const view: Frame[] = [
    ...frontView,
    [plan.open, 0, h * .54, -header * .5, -9, 64, span * 1.14, rise * 1.02 + header],
    [plan.open + opening * .46, slide && !lengthwise ? -.29 * w : 0, h * (slide ? .57 : .98),
      -d * (lengthwise ? .33 : .22), -23, 41, span * 1.76, rise * 1.46],
    revealBox(.73, -14, hinged ? 52 : 56),
    revealBox(1, -6, 73),
  ];
  s.carton.open(0);
  if (!rack.isEmpty()) {
    // Follow the lifting hands, then hold a legible, unclipped view of the
    // complete group. A seek and normal playback use the same camera.
    function reveal(group: T.Box3, t: number, stop: number, flat: boolean) {
      if (group.isEmpty()) return;
      const center = group.getCenter(new T.Vector3());
      const size = group.getSize(new T.Vector3());
      const target: Frame = [stop - .43, center.x, center.y, center.z,
        flat ? 0 : 9, flat ? 83 : 65,
        Math.max(1.76, size.x * 1.22 + (flat ? 0 : size.z * .24)),
        Math.max(1.27, size.z * 1.29 + size.y * .62 + (flat ? 0 : .2 * size.x))];
      const body = Math.max(rise, size.z * 1.2 + h);
      view.push([t + .55, center.x / 2, h * .8, center.z / 2, 1, 69,
        (group.max.x + w / 2) * 1.24, body + Math.abs(center.z) * .84]);
      view.push(target);
    }
    reveal(s.literature, plan.literature, plan.accessories, true);
    reveal(s.equipment, plan.accessories, plan.sorted, false);
    if (!plan.below) view.push([plan.take + .24, slotX, h * .8, slotZ, -15, 54, span * 1.29, rise * 1.29]);
  }
  if (storage) {
    const mid = station.z - slotZ;
    view.push([plan.take + .78, (slotX + station.x) / 2, h * .84, (station.z + slotZ) / 2,
      -23, 38, Math.max(4.35, mid + 1.63), Math.max(4.41, mid + 1.21)]);
    view.push([plan.unlock, station.x, .65, station.z, -28, 31, 2.56, 2.46]);
    if (!storage.part.openTop) view.push(caseFrame(s, plan.unlock + .72, -32, 31));
    view.push(caseFrame(s, plan.caseEnd - .13, -22, 45));
    if (insert) {
      view.push([plan.caseEnd + .72, (station.x + insert.x) / 2, h * .7, (station.z + insert.z) / 2,
        -8, 63, w * 1.12, mid + 2.18]);
      view.push([plan.lift, insert.x, insert.puzzleY, insert.z, -12, 66, 2.69, 2.6]);
    }
  }
  const startZ = insert ? insert.z : storage ? station.z : slotZ;
  const startX = insert ? insert.x : storage ? station.x : slotX;
  const travel = Math.max(3.12, Math.abs(landing.z - startZ) + 2.2);
  const midY = storage && !insert ? 1.44 : h + .46;
  view.push([plan.lift + .47, startX, midY, startZ, clock ? -9 : -25, 35, 3.12, 3.12],
    [plan.lift + .94, (startX + landing.x) / 2, midY, (startZ + landing.z) / 2, 2, 38, 3.25, travel],
    [plan.lift + 1.36, landing.x, midY, landing.z, 19, 27, 3.41, 3.28],
    [plan.settle, landing.x, landing.y, landing.z, 29, 34, 2.64, 2.64]);
  view.push(lay, [plan.pickEnd, ...lay.slice(1)] as Frame);
  view.push([plan.duration - .05, landing.x, landing.y + s.rise, s.rowZ, ...puzzleShot(clock)]);
  return view.sort((a, b) => a[0] - b[0]);
}

export function inspection(s: Collection, focus: string, aim: T.Vector3): [number, number, number, number] {
  if (focus === 'cube') {
    aim.set(0, 0, 0);
    return puzzleShot(s.clock);
  }
  const item = s.parts.find(p => p.part.id === focus);
  const target = item?.root ?? (focus === 'carton-base' ? s.carton.base : focus === 'carton-lid' ? s.carton.cover : s.carton.root);
  const bounds = new T.Box3().setFromObject(target, true);
  bounds.getCenter(aim);
  const { x, y, z } = bounds.getSize(new T.Vector3());
  const flat = item && paper(item.part);
  if (flat) return [0, 89, x * 1.24, (z + y * .16) * 1.31];
  const yaw = item ? -23 : 17, pitch = item ? (y < .39 ? 61 : 32) : 61;
  return [yaw, pitch, (x + z * .44) * 1.29, (Math.max(y, z) + .55 * Math.min(y, z) + x * .33) * 1.28];
}
