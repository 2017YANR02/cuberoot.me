import { Vector3 } from 'three';
import { moyuCenter } from './aolong';
import { boss, radial, relief } from './gan16';
import type { HardwareMold } from './hardwareMold';
import { moyuTravel } from './moyuCam';
import { coil, moyuPorts } from './smartCore';
import { type Mold, SEAM, turn, Z } from './speedMold';
import { weiLongFeet } from './weilongFeet';
import { weiLongCore } from './weilongCore';
import { chargingSurfaces, weiLongSmart } from './weilongSmart';
import type { WeiLongVersion } from './weiLongVersions';

const dial = { gear: 230, number: 231, cup: 232, lower: 233, upper: 234, cap: 235, coil: 236, seam: 237, tensionTrack: 'v11' } as const;
const ivoryIndex = 238, recess = 239;
const spindle = 275, drive = 276;

// The blue retaining plug on the spring models sits above a steel
// compression spring. Both washers are independent of the ivory follower.
function spring(m: Mold) {
  coil(m, dial.coil, 21.28, 23.69, 3.09, .154, 4.23);
  for (const [id, z] of [[dial.lower, 20.99], [dial.upper, 23.846]]) {
    const bore = id === dial.lower ? 2.85 : 1.84;
    turn(m, Z, id, [[z,bore+.05],[z,3.86],[z+.034,3.95],[z+.103,3.95],
      [z+.13,3.86],[z+.13,bore+.05],[z+.1,bore],[z+.03,bore],[z,bore+.05]], 48);
  }
}

// WeiLong V11 teardown, ZiiCube 12, 17 and 21. A long coloured barb
// fills each slot. Follow the cup's fillet rather than cutting across it
// with a flat tongue. Surface 2 travels with the removable cap.
function lidCatch(m: Mold, angle: number, lip: number) {
  const out = radial(angle, 1), side = radial(angle + Math.PI / 2, 1);
  const origin = radial(angle, Math.SQRT2 * 2.9);
  // Height, distance from fillet centre, half span and normal elevation.
  const profile = [
    [lip + .19, 4.58, 1.18, 3.14], [24.98, 4.58, 1.23, 3.14],
    [24.82, 4.76, 1.28, -1.91], [24.82, 5.29, 1.29, -1.32],
    [25.04, 5.71, 1.4, -.51], [25.12, 5.79, 1.43, -.16],
    [25.49, 5.8, 1.43, .11], [25.58, 5.71, 1.37, 1.22],
    [25.58, 4.99, 1.24, 1.42], [25.66, 4.94, 1.2, .06],
    [lip + .19, 4.94, 1.18, 0],
  ];
  let last: number[] = [];
  const ends: number[][] = [[], []];
  for (const [z, radius, span, tilt] of profile) {
    const loop = Array.from({ length: 7 }, (_, j) => {
      const x = span * (j / 3 - 1);
      const arc = out.clone().multiplyScalar(Math.sqrt(radius * radius - x * x)).addScaledVector(side, x);
      const n = arc.clone().multiplyScalar(Math.cos(tilt) / radius).setZ(Math.sin(tilt));
      const p = origin.clone().add(arc).setZ(z);
      if (j === 0 || j === 6) {
        const normal = side.clone().multiplyScalar(j === 0 ? -1 : 1);
        ends[j / 6].push(m.vertex(p, normal, 2, .67));
      }
      return m.vertex(p, n, 2, .78);
    });
    if (last.length) m.link(last, loop, [false,false,false,false,false,false,true]);
    last = loop;
  }
  for (const end of ends) {
    for (let i = 2; i < end.length; i++) m.triangle(end[1], end[i], end[(i + 1) % end.length]);
  }
}

// On the non-charging faces the four contacts are absent. The circular
// recesses still show through the gaps around the wheel (ZiiCube AI 05).
function sockets(m: Mold) {
  const { offset } = moyuPorts;
  for (const x of [-offset,offset]) for (const y of [-offset,offset]) {
    const o = new Vector3(x,y,0);
    turn(m,Z,recess,[[19.29,.85],[19.74,.85],[19.8,.79],[19.8,.73],
      [19.72,.67],[19.38,.65],[19.35,0]],24,o,.35);
  }
}

// ZiiCube V11 22 and V11 AI 10 show the scalloped lower barrel and
// the two short rails flanking each keyway under the thin overhang.
function follower(m: Mold) {
  turn(m,Z,dial.cup,[[20.47,2.84],[20.47,5.05],[20.63,5.23],[22.12,5.23],
    [22.29,5.38],[22.29,6.01],[22.38,6.02],[23.96,6.02],[24.08,6.06]],80);
  const edge = [];
  for (const phase of [0,Math.PI]) {
    for (const [a,r] of [[-.147,6.4],[-.105,6.34],[-.092,6.12],[-.073,6.065],
      [.073,6.065],[.092,6.12],[.105,6.34],[.147,6.4]]) edge.push(radial(phase+a,r));
    for (const side of [-1,1]) {
      const a = phase + side * .148;
      const rail = [[-.054,5.95],[-.054,6.29],[-.039,6.39],[.039,6.39],[.054,6.29],[.054,5.95]]
        .map(([angle,r]) => radial(a+angle,r));
      boss(m,dial.cup,rail,[[22.83,-.105,-1.57],[22.94,0,0],[23.96,0,0],[24.095,.032,.98]]);
    }
    for (let i = 1; i < 32; i++) edge.push(radial(phase+.147+i*(Math.PI-.294)/32,6.4));
  }
  const base = edge.map(p => m.vertex(p.clone().setLength(6.06).setZ(24.08),Z.clone().negate(),dial.cup,.58));
  const outer = edge.map(p => m.vertex(p.clone().setZ(24.08),Z.clone().negate(),dial.cup,.6));
  m.link(base,outer);
  const lip = relief(m,dial.cup,edge,[[24.08,0,-.7],[24.16,0,0],[24.45,0,0],[24.58,-.1,1.57]]);
  const ring = edge.map(p => m.vertex(p.clone().setLength(4.98).setZ(24.58),Z,dial.cup,.77));
  m.link(lip,ring);
  turn(m,Z,dial.cup,[[24.58,4.98],[24.43,4.81],[23.04,4.81],[22.80,4.41],
    [21.10,4.41],[20.97,4.26],[20.97,2.84],[20.47,2.84]],64);
}

// The raised MOYU lettering has round shoulders on both sides of a
// stroke. Sweep one section along the bends so the highlights follow the
// moulded letter instead of breaking up at the joins.
function emboss(m: Mold, offset: number) {
  const paths = [
    [-1, [-.43,-.52, -.43,.52, 0,-.15, .43,.52, .43,-.52]],
    [1, [-.4,.46, 0,-.02, .4,.46]], [1, [0,-.02, 0,-.5]],
    [2, [-.36,.5, -.36,-.24, -.24,-.42, 0,-.49, .24,-.42, .36,-.24, .36,.5]],
  ] as const;
  for (const [quarter, path] of paths) {
    const a = offset + quarter * Math.PI / 2;
    const side = radial(a + Math.PI / 2, 1);
    const spine: Vector3[] = [];
    for (let i = 0; i < path.length; i += 2) {
      spine.push(radial(a, 3.02 + path[i+1] * 1.21).addScaledVector(side,path[i] * 1.21));
    }
    let prev: number[] = [];
    spine.forEach((p, i) => {
      const before = p.clone().sub(spine[i-1] ?? p).normalize();
      const after = (spine[i+1] ?? p).clone().sub(p).normalize();
      const tangent = before.clone().add(after).normalize();
      const across = tangent.clone().cross(Z);
      const width = 1 / Math.max(.54, tangent.dot(i ? before : after));
      const row = [[-.115,25.018,-1.48],[-.089,25.121,-.98],[-.041,25.168,-.37],
        [.041,25.168,.37],[.089,25.121,.98],[.115,25.018,1.48]].map(([x,z,tilt]) =>
        m.vertex(p.clone().addScaledVector(across,x * width).setZ(z),
          across.clone().multiplyScalar(Math.sin(tilt)).setZ(Math.cos(tilt)),dial.cap,.9));
      if (prev.length) m.link(prev,row,[false,false,false,false,false,true]);
      if (!i || i === spine.length-1) {
        for (let j = 2; j < row.length; j++) m.triangle(row[0],row[j-1],row[j]);
      }
      prev = row;
    });
  }
  turn(m,Z,dial.cap,[[25.018,.57],[25.119,.538],[25.165,.48],[25.165,.424],
    [25.12,.379],[25.018,.35]],24,radial(offset,3.04),.91);
}

function retainer(m: Mold, bolted = false) {
  const bore = bolted ? .91 : 1.28;
  turn(m, Z, dial.cap, [[22.84,bore],[22.84,1.73],[23.98,1.73],[23.98,4.54],
    [24.09,4.68],[24.41,4.68],[24.5,4.61],[24.5,4.56],[24.57,4.54],
    [24.85,4.54],[24.98,4.486],[25.03,4.36],[25.03,2.14]],64);
  if (bolted) {
    turn(m,Z,dial.cap,[[25.03,2.14],[25.03,1.93],[24.89,1.8],[24.89,bore],[22.84,bore]],64);
  } else {
    // The two opposed keyways are visible on the open white centre.
    // Keep a circular socket below them so the axle can still turn.
    const notch = Array.from({ length:64 }, (_,i) => {
      const angle = i * Math.PI / 32;
      const lift = Math.max(0, Math.min(1, (.54 - Math.abs(Math.sin(angle))) / .19));
      return radial(angle,bore + .338 * lift);
    });
    // The radial offsets are shared by the bevel and the top of the
    // plug. A normal-offset chamfer leaves fine gaps at the two keys.
    let prev: number[] = [];
    for (const [z,dr,tilt,fixed] of [[25.03,0,0,2.14],[25.03,.262,0],[24.955,.103,.75],
      [24.82,0,1.57],[24.46,0,1.57],[24.46,0,0],[24.46,0,0,bore]]) {
      const row = notch.map((p, i) => {
        const point = p.clone().setLength(fixed ?? p.length()+dr).setZ(z);
        const t = notch[(i+1)%64].clone().sub(notch[(i+63)%64]).normalize();
        const normal = t.cross(Z).multiplyScalar(Math.sin(tilt)).setZ(Math.cos(tilt));
        return m.vertex(point,normal,dial.cap,.85);
      });
      if (prev.length) m.link(prev,row);
      prev = row;
    }
    turn(m,Z,dial.cap,[[24.46,bore],[22.84,bore]],64);
  }
  // The narrow split stays with the axle lock during separation.
  turn(m,Z,dial.seam,[[24.43,4.75],[24.51,4.75],[24.51,4.56],[24.49,4.54]],64);
  emboss(m,bolted ? .7 * Math.PI : 0);
}

// Tribox inner.png and the open face at 202.5 s in k6JcapSxOKw. The
// shoulder screw seats in the blue plug. The hidden thread is estimated.
const pitch = .54, turns = 6;
function ferroRetainer(m: Mold) {
  retainer(m, true);
  turn(m, Z, spindle, [[5.82,0],[5.82,.5],[5.94,.63],[9.49,.63],
    [9.6,.73],[24.82,.73],[24.89,.84],[24.89,1.53],[24.94,1.66],
    [25.14,1.66],[25.33,1.61],[25.54,1.49],[25.67,1.28],[25.71,1.14]], 40);
  let prev: number[] = [];
  for (let i = 0; i <= turns * 20; i++) {
    const a = -i * Math.PI / 10, z = 6.11 + pitch * i / 20;
    const depth = Math.min(1, i / 12, (turns * 20 - i) / 12);
    const row = [[-.16,0,-1],[-.036,.175,-1],[.036,.175,1],[.16,0,1]].map(([h,r,s]) =>
      m.vertex(radial(a,.625 + r * depth,z+h),radial(a,1,s).normalize(),spindle,.76));
    if (prev.length) m.link(prev, row, [false,false,false,true]);
    prev = row;
  }
  // The four wings of the recessed cross narrow towards the floor.
  const slot: Vector3[] = [];
  for (let i = 0; i < 4; i++) {
    for (const [x,y] of [[0,1],[.15,1],[.2,.935],[.22,.49],[.25,.33],
      [.29,.29],[.33,.25],[.49,.22],[.935,.2],[1,.15]]) {
      slot.push(new Vector3(x,y,0).applyAxisAngle(Z,-i * Math.PI / 2));
    }
  }
  const crown = slot.map((_,i) => m.vertex(radial(i*Math.PI/20,1.14,25.71),Z,spindle,.9));
  const rim = slot.map(p => m.vertex(p.clone().setZ(25.71),Z,spindle,.86));
  m.link(crown,rim);
  const floor = relief(m,drive,slot.reverse(),[[25.71,0,1.33],[25.61,.09,.39],[25.24,.145,.12]]);
  const center = m.vertex(new Vector3(0,0,25.14),Z,drive,.3);
  floor.forEach((v,i) => m.triangle(v,floor[(i+1)%floor.length],center));
}

type DialColors = readonly [gear: number, ink: number, cup: number, cap: number];

/** The white spring follower and mint MagLev follower each carry two
 * keyways. The embossed lock is shared by the Super WeiLong V2 (Strefa
 * 33749 and 33228), Super AoLong and V11. Keep the axle with the hub. */
export function keyedMoYuAdjuster({ shell, wire, smart, bolted, lightIndex, colors }: {
  shell?: number;
  wire?: boolean;
  smart?: boolean;
  bolted?: boolean;
  lightIndex?: boolean;
  colors?: DialColors;
}): Pick<HardwareMold, 'palette' | 'moyu' | 'center'> {
  const [gear, ink, cup, cap] = colors ?? [0xe89251, 0x864423,
    wire ? 0xfffbef : 0x8ae0c0, wire ? 0xa6d5fa : 0x95e3c6];
  return {
    palette: {
      [dial.gear]: [gear, 'plastic'], [dial.number]: [ink, 'ink'],
      [dial.cup]: [cup, 'plastic'], [dial.cap]: [cap, 'plastic'],
      [dial.seam]: [0x192226, 'ink'], [ivoryIndex]: [0xfff6de, 'ink'], [recess]: [0x251f1c, 'plastic'],
      [dial.lower]: [0xc1bcb5, 'metal'], [dial.upper]: [0xc8c7c4, 'metal'], [dial.coil]: [0xafafb7, 'metal'],
    },
    moyu: wire ? dial : { ...dial, coil: undefined },
    center(m, charging) {
      moyuCenter(m, {
        charging, shell, parts: dial, spring: wire ? spring : undefined,
        // On the Ferrocore the narrow metal shank is exposed below the saucer.
        stemBase: bolted ? 13.56 : undefined,
        index: lightIndex ? ivoryIndex : SEAM,
        lidCatch, sockets: smart ? sockets : undefined, retainer: bolted ? ferroRetainer : retainer, follower,
      });
    },
  };
}

export function weiLong(v: WeiLongVersion): HardwareMold {
  const feet = weiLongFeet(v);
  const hub = v.ai ? weiLongSmart(v) : weiLongCore(v);
  const blueCup = v.picube && v.color === 'blue';
  const screwColors: HardwareMold['palette'] = v.ferrocore
    ? { [spindle]: [0xc0beb7, 'metal'], [drive]: [0x625b50, 'metal'] } : {};
  // Both PiCube suspension kits keep the body-coloured adjustment set.
  const colors: DialColors = v.ferrocore
    ? [0xdda878, 0x74472e, 0xfffaed, 0x9ac1e2]
    : v.color === 'pink' ? [0xffb7ca, 0x81324f, 0xffccdd, 0xffc5d6]
    : blueCup ? [0xbce4fb, 0x2a4869, 0xa2d6fa, 0x91cef4]
    : [0xd58250, 0x854321, v.spring ? 0xfff8e8 : 0x96dfc6, v.spring ? 0x90b9ed : 0x98dcc2];
  const adjuster = keyedMoYuAdjuster({
    shell: feet.bodySurface, wire: v.spring, smart: v.ai, bolted: v.ferrocore, colors,
    lightIndex: v.ferrocore || v.color === 'black' || (v.color === 'blue' && !blueCup),
  });
  return {
    ...feet, ...hub, ...adjuster,
    guided: v.guided, lining: feet.bodySurface,
    palette: { ...feet.palette, ...hub.palette, ...screwColors, ...adjuster.palette },
    pose(kind, settings, spread, gap, move) {
      if (kind !== 'center') return;
      if (v.ferrocore) {
        // The two ratchets do not turn the screw. It unthreads from the
        // ball during separation, then lifts clear of the blue retainer.
        const lift = Math.max(0, (spread - .22) / .78);
        const z = 20.75 * lift + .97 * gap + moyuTravel(settings.travel);
        const rotation = -2 * Math.PI * Math.min(turns, 21 * spread / pitch);
        move(spindle, z, rotation);
        move(drive, z, rotation);
        return;
      }
      if (!v.ai) return;
      const bridge = 4.3 * Math.max(0, (spread - .22) / .78) + .21 * gap;
      for (const id of chargingSurfaces) move(id, bridge);
    },
  };
}
