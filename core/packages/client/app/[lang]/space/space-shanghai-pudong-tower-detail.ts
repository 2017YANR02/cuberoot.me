import {
  BoxGeometry, CircleGeometry, DoubleSide, InstancedMesh, Matrix4, PlaneGeometry,
  type BufferGeometry, type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { between, block, localFace, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { followPudongDetail } from './space-shanghai-pudong-detail-visibility';
import { belts, h, inset, section, tau, towerCentre, up, zones } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';

// Manntech describes the horizontal tubular tracks in zones 2–8 and the
// platform restraints every third floor. The sloping roof tracks are already
// part of towerCrown. Diameters, stand-offs and fixing pitches are estimates.
// https://www.manntech.com/manntechs-custom-facade-access-solution-befit-a-dynamic-complex-structure/
function guideRing(glass: Plan, height: number, rail: Members, brackets: Members) {
  // Offset each of the six sides from the glazing so the tube has continuous
  // mitres, including the two short returns at the recessed spiral seam.
  const offset = .27;
  const sides = Array.from({ length: 6 }, (_, i) => {
    const angle = tau * i / 6;
    const y = height + .065 * Math.sin(angle);
    return inset(glass, -offset - .065 * Math.cos(angle)).map(p => up(p, y));
  });
  for (const [k, a] of sides.entries()) {
    const b = sides[(k + 1) % sides.length];
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      rail.quad(a[i], b[i], b[j], a[j]);
    }
  }

  const back = inset(glass, -.022), axis = inset(glass, -offset);
  for (let i = 2; i < glass.length; i += 4) {
    brackets.strut(up(back[i], height), up(axis[i], height), .072, 4, .091);
  }
}

function restraints(glass: Plan, height: number, steel: Members, recess: Members) {
  // Centre the small tapered sockets on pressure caps rather than the pane.
  for (let i = 2; i < glass.length; i += 12) {
    const [a, b] = glass[i - 1], [c, d] = glass[i + 1];
    const face = localFace(...glass[i], Math.atan2(b - d, a - c));
    const corners = (w: number, depth: number) => [
      face(-w, height - w, depth), face(w, height - w, depth),
      face(w, height + w, depth), face(-w, height + w, depth),
    ];
    const base = corners(.032, .022), lip = corners(.056, .107);
    const bore = corners(.032, .107), seat = corners(.025, .071);
    for (let j = 0; j < 4; j++) {
      const n = (j + 1) % 4;
      steel.quad(base[j], base[n], lip[n], lip[j]);
      steel.quad(lip[j], lip[n], bore[n], bore[j]);
      recess.quad(bore[j], bore[n], seat[n], seat[j]);
    }
    recess.quad(seat[0], seat[1], seat[2], seat[3]);
  }
}

export const towerDetail: ShanghaiSite = {
  key: 'shanghaiTowerMaintenanceRails',
  ways: [],
  requires: [165792123],
  build(lots, material) {
    const { g, finish, group } = block('Shanghai Tower facade access', towerCentre, lots, material);
    const steel = new Members(g, finish('tubular tracks and sockets', 0xb9c1c0, .66, .26, .027));
    const graphite = new Members(g, finish('brackets and socket recesses', 0x4b575c, .53, .38, .012));
    // Match outerWall's upright panes. Sampling the twist at the rail itself
    // would put the rail behind the glass on the tighter bends.
    const glazing = (floor: number) => section((h[floor] + h[floor + 1]) / 2);
    for (const belt of belts) {
      if (!zones.some(zone => zone.last + 1 === belt.first)) continue;
      const y = (h[belt.first] + belt.slots[0][0]) / 2;
      guideRing(glazing(belt.first), y, steel, graphite);
    }
    for (const zone of zones) {
      for (let floor = zone.first + 2; floor <= zone.last; floor += 3) {
        restraints(glazing(floor), h[floor] + .37, steel, graphite);
      }
    }
    steel.flush();
    graphite.flush();
    return group();
  },
};

// Five stacks across each 32-bay opening. Interpolate the outer section and
// remove the chord sag before offsetting to the existing horizontal shaft.
// At the narrow blade ends even a straight chord can miss a plate by 3 mm.
function windStation(row: Plan, bay: number, height: number) {
  const i = Math.floor(bay), f = bay - i;
  const at = (n: number) => between(row[n], row[n + 1], f);
  const [ax, az] = at(i - 1), [x, z] = at(i), [cx, cz] = at(i + 1);
  const heading = Math.atan2(cz - az, cx - ax), sag = .5 * f * (1 - f);
  return new Matrix4().makeRotationY(-heading).setPosition(
    x - sag * (ax + cx - 2 * x) - 2.42 * Math.sin(heading), height,
    z - sag * (az + cz - 2 * z) + 2.42 * Math.cos(heading),
  );
}

function windParts(parts: BufferGeometry[], material: Material, count: number) {
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return new InstancedMesh(geometry, material, count);
}

// Windpods G1 dimensions and three staggered drums. Keep the installed 270
// shafts, scoops and mesh from towerCrown. Bearing sizes, folded deflectors
// and the small clearances around the aluminium discs are visual estimates.
// https://www.windpods.com/pdf/Windpods_Brochure.pdf#page=6
export const towerCrownDetail: ShanghaiSite = {
  key: 'towerCrownDetail',
  ways: [],
  requires: [165792123],
  build(lots, material, _font, _roads, _map, source) {
    const { g, finish, group } = block('Shanghai Tower wind banks', towerCentre, lots, material);
    const alloy = finish('rotor end discs', 0x96a6ac, .50, .51, .041);
    const frame = finish('bearing seats', 0x435259, .52, .42, .023);
    const fins = finish('wind deflectors', 0x879396, .51, .38, .032);
    alloy.side = fins.side = DoubleSide;
    const starts = [5, 52, 99], storeys = 3, columns = 5, rows = 6;
    const stacks = starts.length * storeys * columns, span = 2.53 / 3;
    const plates: CircleGeometry[] = [], brackets: BoxGeometry[] = [];
    for (const side of [-1, 1]) {
      brackets.push(new BoxGeometry(.092, .158, .19).translate(1.298 * side, 0, 0));
      for (const drum of [-1, 0, 1]) {
        // Leave extra room at the outer ends for the sloping frame.
        const margin = drum === side ? .0295 : .0185;
        const x = drum * span + side * (span / 2 - margin);
        plates.push(new CircleGeometry(.23, 12).rotateY(-Math.PI / 2).translate(x, 0, 0));
      }
    }
    const discs = windParts(plates, alloy, stacks * rows);
    const seats = windParts(brackets, frame, stacks * rows);
    seats.instanceMatrix = discs.instanceMatrix;
    // Adjacent units share the same deflector. Its lip faces the outer mesh.
    const slope = new PlaneGeometry(2.65, .33).rotateX(Math.PI / 2 + .19);
    const lip = new PlaneGeometry(2.65, .042).translate(0, .165 * Math.sin(.19) - .021, -.165 * Math.cos(.19));
    const vanes = windParts([slope, lip], fins, stacks * (rows + 1));

    let rotor = 0, vane = 0;
    for (let storey = 0; storey < storeys; storey++) {
      // Odd half-pitches index shafts. Even half-pitches index deflectors.
      for (let j = 0; j <= 2 * rows; j++) {
        const height = 565.502 + storey * 4.4 + j * .333;
        const ring = section(height);
        for (const first of starts) {
          for (let stack = 0; stack < columns; stack++) {
            const axis = windStation(ring, first + (stack + .5) * 32 / columns, height);
            if (j % 2) discs.setMatrixAt(rotor++, axis);
            else vanes.setMatrixAt(vane++, axis);
          }
        }
      }
    }
    const parts = [discs, seats, vanes];
    if (source === 'blender') {
      followPudongDetail(parts, 'lujiazui-20261219/root/132/2/Shanghai Tower stainless rods', 9057, 9213);
    }
    g.group.add(...parts);
    return group();
  },
};
