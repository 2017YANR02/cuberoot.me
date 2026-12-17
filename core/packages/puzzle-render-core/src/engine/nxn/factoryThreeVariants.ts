import { Vector2, Vector3 } from 'three';
import type { FactoryHardware } from '../turnFeel';
import { AO, aolongCore, aolongV6, moyuCenter } from './aolong';
import { AOF, aolongCornerFoot, aolongEdgeFoot, aolongPad } from './aolongFeet';
import { F, InsertMold, sphere } from './factoryThreeCore';
import { factoryPad } from './factoryThreeFeet';
import { linkedCorner, linkedEdge, linkedPad } from './factoryThreeLinked';
import { boss, centerMechanism, ganCornerFoot, ganEdgeFoot, GES, relief } from './gan16';
import { gan16ui, smartGanCenter, smartGanStub } from './gan16ui';
import type { HardwareMold, HardwarePalette } from './hardwareMold';
import { camLevel } from './maglevMechanism';
import { boardPalette, circle, coil, contactSeats, cornerAxis, EC, moyuContactSeats, padPlane, sheet, smartCore } from './smartCore';
import { gan16Core } from './speedCubeGeometry';
import { type Mold, PAD, POM, turn, Z } from './speedMold';
import { superAolong, superParts } from './superAolong';
import { keyedMoYuAdjuster } from './weilong';

/** GAN16 booklet pp 3, 12. The standard version keeps the same 8 corner
 * rods and 12 edge rods, but omits 4x6 centre and 2x12 edge magnets.
 * Only the MAX-L envelope grows to 57 mm. */
export function gan16Variant(hw: FactoryHardware): HardwareMold {
  return {
    palette: {}, ganRods: true, ganCenter: true, core: gan16Core,
    ...(hw.edition === 'standard' && {
      center(m: Mold) { centerMechanism(m, 'cross', false); },
      edgeFoot(m: Mold) { ganEdgeFoot(m, undefined, 'gan16', false); },
    }),
  };
}

const leads: HardwarePalette = {
  [F.wire]: [0xc4c3cb, 'metal'], [F.sleeve]: [0x2a292c, 'rubber'], [F.contact]: [0xd5a94b, 'metal'],
};

function thrust(m: Mold, id: number, z: number, r: number, bore: number) {
  turn(m, Z, id, [[z, bore], [z, r - .07], [z + .044, r], [z + .107, r],
    [z + .15, r - .07], [z + .15, bore], [z, bore]], 40);
}

// Strefa 36489, 36474 and 37382. Each clear capsule surrounds a small
// silver face. The tinted sleeve is red at a corner and yellow at an edge.
const i4Pad: NonNullable<HardwareMold['pad']> = (m, w, plane, lo, hi, edge) => {
  const { outline, normal, point } = padPlane(w, plane, lo, hi, edge);
  const seat = new Vector2(23.11, 23.11), o = point(seat);
  sheet(m, PAD, outline, [circle(seat, 2.66, 36)], point, normal, .58);
  turn(m, normal, POM, [[0,2.66],[-.06,2.58],[-.18,2.53],[-1.98,2.53]], 36, o);
  turn(m, normal, edge ? F.edgeSeat : F.cornerSeat, [[-1.98,2.46],[-.38,2.46],
    [-.21,2.29],[-.21,1.7],[-.3,1.61],[-1.93,1.61]], 36, o, .82);
  turn(m, normal, F.clip, [[-1.9,0],[-1.9,1.37],[-.28,1.37],[-.19,1.28],[-.19,0]], 36, o, .88);
  turn(m, normal, F.lens, [[-1.94,2.52],[-.16,2.52],[-.052,2.43],[.01,2.29],
    [.01,1.63],[-.08,1.52],[-.13,1.4],[-.12,0]], 36, o, .89);
};

/** The i4 PowerPod takes a white-up orientation. Only the yellow cap is
 * perforated. The Leap substitutes a wire spring for both opposing rings. */
export function i4(hw: FactoryHardware): HardwareMold {
  const leap = hw.edition === 'leap';
  const yellow = hw.edition === 'minions';
  // White cap removed at BV1P1u563Esg 02:21. The pale central nut,
  // golden compression ring and banana-yellow cup are distinct pieces.
  const trim: HardwarePalette = yellow ? {
    [GES.travel]: [0xfffcf1, 'plastic'], [GES.innerInk]: [0x6d6357, 'ink'],
    [GES.tension]: [0xe8b526, 'plastic'], [GES.outerInk]: [0x73501f, 'ink'],
    [GES.ramp]: [0xf7df6e, 'plastic'], [GES.springSeat]: [0xffda32, 'plastic'],
    [F.trim]: [0xffd82f, 'plastic'],
  } : {};
  const inserts = (id: number) => {
    if (leap && (id === GES.lowerRing || id === GES.upperRing)) return;
    return id;
  };
  return {
    ...gan16ui,
    palette: {
      ...gan16ui.palette, ...leads, ...trim,
      // The yellow mould has dark blue and teal capsules (external 4).
      [F.cornerSeat]: [yellow ? 0x0f245f : 0xd4573b, 'plastic'],
      [F.edgeSeat]: [yellow ? 0x125255 : 0xc4bc36, 'plastic'],
      [F.clip]: [yellow ? 0x457492 : 0xd1cfca, 'metal'],
      [F.lens]: [yellow ? 0x638cba : 0xeceeed, 'clear'],
    },
    // 48 side magnets, eight corner posts and eight core poles. No
    // centre-to-edge pairs. The MagLev stack is separate from these 64.
    pad: i4Pad,
    cornerFoot(m) { ganCornerFoot(m, smartGanStub, true, 'open'); },
    edgeFoot(m) { ganEdgeFoot(m, smartGanStub, 'gan16-ui', false, 'open'); },
    center(m, charging) {
      smartGanCenter(leap ? new InsertMold(m, inserts) : m, false);
      if (yellow && !charging) {
        // Four small recessed latch sockets on the five non-charging
        // faces. Only the bottom cover receives the brass contacts.
        for (const x of [-5.82, 5.82]) for (const y of [-5.82, 5.82]) {
          turn(m, Z, F.trim, [[24.82, 1.13], [25.01, 1.13], [25.07, 1.04],
            [25.07, .76], [25.03, .68], [24.84, .68]], 24, new Vector3(x, y, 0));
        }
      }
      if (!leap) return;
      thrust(m, GES.lowerRing, 19.78, 4.65, 2.28);
      thrust(m, GES.upperRing, 22.12, 4.65, 2.28);
      coil(m, F.wire, 20.08, 21.97, 3.58, .142, 3.36);
    },
    chargingSeat(m) { contactSeats(m, 5.82, F.sleeve, F.contact); },
    pose(kind, s, spread, gap, move, moveCoil) {
      gan16ui.pose!(kind, s, spread, gap, move, moveCoil);
      if (kind !== 'center') return;
      const l = Math.max(0, (spread - .32) / .68);
      if (leap) moveCoil(F.wire, 10.8 * l + .25 * gap + .071 * camLevel(s.tension, 12), 12.3 * l + .45 * gap);
      move(F.sleeve, 3.5 * l + .08 * gap);
      move(F.contact, 3.5 * l + .08 * gap);
    },
  };
}

function spring(m: Mold) {
  thrust(m, AO.lower, 21.25, 4.02, 2.48);
  thrust(m, AO.upper, 23.85, 4.02, 1.83);
  coil(m, F.wire, 21.556, 23.694, 3.08, .154, 4.25);
}

const clearHub: HardwarePalette = {
  [F.socket]: [0xe3e2e3, 'clear'], [F.ball]: [0xe8e4df, 'clear'],
  [F.pin]: [0x8d817e, 'metal'], [F.pole]: [0xc9b07e, 'metal'],
};

// ZiiCube MY-AoLong-V5-Ai, green and red centre wells. The spring
// keeper is pale yellow and has two key sockets. Its upper washer
// is separate from the white rotating collar. The MagLev keeper
// has two opposite arrow ribs as well as the pair of key sockets.
function v5Retainer(m: Mold, spring: boolean) {
  const cap = F.cap;
  const h = spring ? 24.69 : 24.94;
  turn(m, Z, cap, [[22.96,1.42],[22.96,1.72],[24.04,1.72],[24.04,3.98],
    [24.13,4.13],[h-.12,4.13],[h,4.02],[h,1.51],[h-.1,1.39],[22.96,1.42]], 56);
  // Rounded tool sockets with recessed floors. The key in the centre
  // is attached to the smart core, not to the moving follower.
  for (const s of [-1,1]) {
    const ctr = new Vector3(2.94*s, 0, 0);
    const slot = Array.from({ length: 20 }, (_, j) => {
      const a = j*Math.PI/10;
      return ctr.clone().add(new Vector3(.72*Math.sin(a), .55*Math.cos(a), 0));
    });
    relief(m, cap, slot, [[h-.04,.05,-.6],[h+.29,0,0],[h+.37,-.08,1.57],
      [h+.37,-.17,1.57],[h+.27,-.24,Math.PI],[h-.02,-.24,Math.PI]]);
    if (!spring) {
      const head = [[-.46,2.11],[-.46,3.12],[-.72,3.12],[0,3.86],[.72,3.12],[.46,3.12],[.46,2.11]];
      boss(m, cap, head.map(([x,y]) => new Vector3(x*s,y*s,0)), [[h-.03,0,0],[h+.12,0,0],[h+.18,-.055,1.57]]);
    }
  }
}

// Maru 3435 and 3436 show the same spring assembly, pink corner
// capsules and yellow edge capsules. The 8-magnet 3437 is blue/green.
const v6SpringPaint: HardwarePalette = {
  [AO.cup]: [0xfffbf0, 'plastic'], [AO.cap]: [0x9fd0f5, 'plastic'],
  [AOF.corner]: [0xf79aac, 'plastic'], [AOF.edge]: [0xe3ef50, 'plastic'],
  [F.cornerSeat]: [0xb92642, 'plastic'], [F.edgeSeat]: [0x99a526, 'plastic'],
};
const v6SpringPad: NonNullable<HardwareMold['pad']> = (m, w, plane, lo, hi, edge) => {
  const collar = edge ? F.edgeSeat : F.cornerSeat;
  aolongPad(new InsertMold(m, id => id === AOF.collar ? collar : id), w, plane, lo, hi, edge);
};

/** The V6 has a carbon spider. The V5 AI instead has an encoder ball,
 * with a hollow end on each corner post on both 48-magnet trims. */
export function aolong(hw: FactoryHardware): HardwareMold {
  const base = hw.edition !== '8m';
  const smart = hw.id === '333-aolong-v5-ai';
  const smartPaint: HardwarePalette = smart ? {
    ...boardPalette,
    [F.dial]: [base ? 0xf9f7f0 : 0x9fe4bf, 'plastic'],
    [F.cap]: [base ? 0xf5ecaa : 0xa2e7c5, 'plastic'],
  } : {};
  const parts = smart ? { ...AO, cap: F.cap, cup: F.dial } : AO;
  const blank = (m: Mold) => new InsertMold(m, id => id === AOF.magnet ? POM : id);
  return {
    ...aolongV6,
    ...(smart ? { bodySurface: F.shell, padSurface: F.shell, pad: factoryPad(hw) } : base && { pad: v6SpringPad }),
    palette: {
      ...clearHub, ...leads, ...smartPaint, ...(!smart && base && v6SpringPaint),
      [F.shell]: [hw.surface?.frame ?? 0xf5f0e4, 'plastic'],
      [F.lens]: [0xdfecf5, 'clear'], [F.clip]: [0xbebfc2, 'metal'],
      [F.trim]: [0xeae7d8, 'plastic'],
    },
    core(m) {
      if (smart) {
        smartCore(m, 'aolong-v5', !base);
        return;
      }
      aolongCore(new InsertMold(m, id => id === AO.carbon ? id : undefined));
      if (!base) sphere(m, 8, 9.15);
    },
    moyu: base ? { ...parts, coil: F.wire } : parts,
    center(m, charging) {
      moyuCenter(m, {
        parts, shell: smart ? F.shell : POM, charging, spring: base ? spring : undefined,
        retainer: smart ? m => v5Retainer(m, base) : undefined,
      });
    },
    chargingSeat(m) { moyuContactSeats(m, F.sleeve, F.contact); },
    cornerFoot(m) {
      if (!smart || !base) return aolongCornerFoot(base ? blank(m) : m);
      aolongCornerFoot(new InsertMold(m, id => id === AOF.magnet ? undefined : id));
      turn(m, cornerAxis, POM, [[12.12,1.37],[12.33,1.28],[14.19,1.28],
        [14.39,1.16],[14.46,.91],[14.46,0]], 36, undefined, .21);
    },
    // The 8-magnet V5 AI adds twelve repelling feet. Its two spring
    // editions and the V6 8-magnet mould have no edge-to-core magnets.
    edgeFoot(m) { aolongEdgeFoot(smart && !base ? m : blank(m)); },
    pose(kind, _s, spread, gap, move) {
      if (!smart || kind !== 'center') return;
      const lift = 4.3 * Math.max(0, (spread - .22) / .78) + .21 * gap;
      move(F.sleeve, lift);
      move(F.contact, lift);
    },
  };
}

/** CN117065315B. All three side magnets in a corner are on the same
 * carrier as the axial slug. On the mechanical editions the ball also
 * presents 12 opposite poles to the edge tips. */
export function linkedMoYu(hw: FactoryHardware): HardwareMold {
  const pb = hw.id === '333-pb-wr';
  const clear = hw.surface?.frameClear ?? (hw.edition === '18th' || hw.edition === '19th');
  // The 19th anniversary AI accessory bag (frame 104) also contains
  // white followers and pale blue locks. The electronic hub stays in place.
  const wire = hw.edition === 'spring' ||
    (hw.id === '333-super-aolong-ai' && hw.edition === '19th' && hw.mechanism === 'core');
  const base = superAolong(wire);
  // The PB centre well is a deeper blue than the running surfaces
  // on the corner and edge housings (exploded plates 28 and 29).
  const adjuster = keyedMoYuAdjuster({ shell: pb ? F.trim : superParts.skin, smart: hw.smart, wire });
  const tint = hw.surface?.frame ?? (pb ? 0x94b5e1 : 0xf4f1eb);
  const globe = hw.surface?.core ?? 0xe8e4df;
  const shaft = typeof hw.surface?.shaft === 'number' ? hw.surface.shaft : 0xe2e1df;
  const finish = clear ? 'clear' : 'plastic';
  return {
    ...base, ...adjuster, wellSurface: superParts.rail,
    palette: {
      ...base.palette, ...clearHub, ...adjuster.palette,
      [F.ball]: [globe, 'clear'], [EC.lens]: [globe, 'clear'],
      [F.trim]: [0x5575b2, 'plastic'],
      [superParts.skin]: [tint, finish], [superParts.rail]: [pb ? 0x8baad5 : tint, finish],
      [superParts.dial]: [pb ? 0x486296 : 0x9dceef, 'plastic'],
      [superParts.script]: [pb ? 0xfff8eb : 0x294973, 'ink'],
      [superParts.stem]: [pb ? 0x35467e : 0x9ecdeb, 'plastic'],
      [F.shaft]: [shaft, 'clear'],
      [F.pole]: [0xc7c5c2, 'metal'], [F.pin]: [0xbcbec4, 'metal'],
    },
    pad: linkedPad, cornerRelief: 24.12, cornerBore: 1.46, cornerFoot: linkedCorner, edgeFoot: linkedEdge,
    core(m) {
      if (hw.id === '333-super-weilong-v2-ai') smartCore(m, 'super-weilong');
      else if (hw.smart) base.core(m);
      else {
        // PB WR uses a carbon spider. The Super AoLong and Super
        // WeiLong V2 expose clear spindles through the ball shell.
        aolongCore(new InsertMold(m, id => id === AO.carbon ? pb ? id : F.shaft : undefined));
        sphere(m, 20, 9.25);
      }
    },
  };
}
