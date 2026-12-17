import { Vector3 } from 'three';
import { phillipsHead, resin, suspension } from '../speedTuning';
import type { FactoryHardware } from '../turnFeel';
import { GRAPHITE, MAGNET, Mold, POM, SEAM, STEEL, turn, Y } from '../nxn/speedMold';

// The four faces of one tetrahedral orbit have through screws. The
// opposite four use floating guides with opposed magnets (CN222623629U).
function threaded(n: Vector3, hw: FtoHardware) {
  if (!hw.core) return true;
  return n.y > .9 || (n.y < 0 && n.y > -.9);
}

export type FtoHardware = ReturnType<typeof ftoHardware>;

export function ftoHardware(factory?: FactoryHardware) {
  const dayan = factory?.id === 'fto-dayan', qiyi = factory?.id === 'fto-qiyi';
  const neo = factory?.id === 'fto-galaxy-neo', shengshou = factory?.id === 'fto-shengshou';
  const clear = neo && factory?.edition === 'clear';
  const s = factory?.surface;
  const primary = s?.frame !== undefined || s?.frameClear ? resin.frame :
    clear ? resin.transparent : dayan || shengshou || (neo && factory?.edition === 'primary')
    ? resin.ivory : factory ? resin.black : GRAPHITE;
  return {
    factory, dayan, qiyi, neo, shengshou, clear, primary,
    core: !factory || factory.mechanism === 'core',
    magnetic: !factory || factory.mechanism !== 'plain',
    hub: s?.core !== undefined || s?.coreClear ? resin.core :
      dayan ? resin.red : factory ? primary : POM,
  };
}

export function ftoHub(normals: Vector3[], octa: Vector3[], hw: FtoHardware) {
  const m = new Mold();
  let prev: number[] = [];
  for (let i = 0; i <= 28; i++) {
    const a = i * Math.PI / 28;
    const row = Array.from({ length: 48 }, (_, j) => {
      const n = new Vector3(Math.sin(a), -Math.cos(a), 0).applyAxisAngle(Y, j * Math.PI / 24);
      return m.vertex(n.clone().multiplyScalar(hw.core ? 6.07 : 4.32), n, hw.hub, .83);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  if (hw.core) turn(m, Y, GRAPHITE, [[-.054, 6.09], [.054, 6.09]], 48);
  if (hw.dayan || hw.neo) for (const dir of octa) {
    const n = dir.clone().normalize();
    turn(m, n, hw.hub, [[5.54, 1.91], [6.44, 1.88], [6.67, 1.61], [6.67, 1.24]], 20);
    turn(m, n, resin.nickel, [[6.53, 1.26], [6.72, 1.18], [6.72, 0]], 20, undefined, .91);
  }
  for (const n of normals) {
    if (hw.shengshou) {
      // SengSo photos 04 and 10. The tapped hole is in the pale plastic
      // boss itself, without a metal insert or a circular shoulder.
      turn(m, n, hw.hub, [[2.85, 2.81], [4.57, 2.81], [4.76, 2.58], [8.87, 2.58],
        [9.08, 2.41], [9.08, 1.13], [8.91, 1.07], [7.66, 1.07]], 24);
      turn(m, n, SEAM, [[7.66, 1.07], [7.66, 0]], 20);
      continue;
    }
    turn(m, n, hw.hub, [[3.27, 2.55], [6.16, 2.55], [6.46, 2.27], [8.91, 2.27],
      [9.1, 2.08], [9.1, 1.72], [8.85, 1.59], [7.61, 1.59]]);
    if (hw.qiyi) {
      // QY3181 photos 07 and 09. A flared web joins adjacent green
      // sockets. The metal shank goes straight into a drilled boss.
      for (const adjacent of normals) {
        if (Math.abs(n.dot(adjacent) - 1 / 3) > .001 || normals.indexOf(n) > normals.indexOf(adjacent)) continue;
        const mid = n.clone().add(adjacent).normalize();
        const side = n.clone().cross(adjacent).setLength(.28);
        const outline = [n.clone().multiplyScalar(3.86), n.clone().multiplyScalar(7.64),
          mid.clone().multiplyScalar(6.14), adjacent.clone().multiplyScalar(7.64), adjacent.clone().multiplyScalar(3.86)];
        const front = outline.map(p => m.vertex(p.clone().add(side), side.clone().normalize(), hw.hub, .9));
        const back = outline.map(p => m.vertex(p.clone().sub(side), side.clone().negate().normalize(), hw.hub, .9));
        m.link(front, back);
        for (let i = 1; i < front.length - 1; i++) {
          m.triangle(front[0], front[i], front[i + 1]);
          m.triangle(back[0], back[i + 1], back[i]);
        }
      }
      turn(m, n, hw.hub, [[8.18, 1.59], [9.08, 1.59], [9.08, 1.09], [8.17, 1.09]], 20);
      turn(m, n, SEAM, [[7.72, 1.6], [7.72, 0]], 20);
    } else if (threaded(n, hw)) {
      turn(m, n, STEEL, [[8.18, 1.59], [8.96, 1.59], [8.96, 1.1], [8.17, 1.1]]);
      turn(m, n, SEAM, [[7.72, 1.6], [7.72, 0]]);
    } else {
      turn(m, n, MAGNET, [[8.22, 1.58], [9.04, 1.58], [9.16, 1.46], [9.16, 0]]);
    }
  }
  return m.build();
}

// A closed, rounded triangular ring curved over the ball. Stay inside a
// 35° cone even at the lobes: opposing guides can turn independently.
function guide(m: Mold, material: number, n: Vector3, lobes: Vector3[], r: number, reach: number, width: number) {
  const path = lobes.flatMap(d => Array.from({ length: 11 }, (_, i) => ({
    center: d.clone().multiplyScalar(reach),
    dir: d.clone().applyAxisAngle(n, (i - 5) * Math.PI / 15),
  })));
  const profile = [[r, .75], [r, width - .2], [r + .2, width], [r + 1.12, width],
    [r + 1.32, width - .2], [r + 1.32, .75], [r + 1.14, .57], [r + .18, .57], [r, .75]];
  for (let i = 1; i < profile.length; i++) {
    const [r0, w0] = profile[i - 1], [r1, w1] = profile[i];
    const row = (radius: number, w: number) => path.map(({ center, dir }) => {
      const p = center.clone().addScaledVector(dir, w);
      p.addScaledVector(n, Math.sqrt(radius ** 2 - p.lengthSq()));
      const normal = dir.clone().multiplyScalar(r1 - r0).addScaledVector(p, (w0 - w1) / radius).normalize();
      return m.vertex(p, normal, material, .74);
    });
    m.link(row(r0, w0), row(r1, w1));
  }
}

export function ftoScrew(n: Vector3, hw: FtoHardware) {
  if (!hw.factory?.controls.screw || !threaded(n, hw)) return;
  const m = new Mold();
  phillipsHead(m, n, 18.94, 2.08);
  if (hw.shengshou) {
    turn(m, n, STEEL, [[7.95, 0], [7.95, .92], [8.21, 1.06], [17.99, 1.06]], 20);
    suspension(m, n, 13.89, 17.79, 1.8, false, .19, 5);
  }
  return m.build();
}

// The SengSo guide is a solid three-lobed crown with concave sides.
// Lay its rolled perimeter on a sphere and leave a recessed screw seat.
function sengsoGuide(m: Mold, n: Vector3, first: Vector3, material: number) {
  const path = Array.from({ length: 60 }, (_, i) => {
    const angle = i * Math.PI / 30;
    const reach = 8.08 + 3.22 * Math.cos(3 * angle) + .48 * Math.cos(6 * angle);
    return { ray: first.clone().applyAxisAngle(n, angle), reach };
  });
  // Radius, distance from the spindle, fraction of the scalloped edge.
  const rows = [[15.52, 2.1, 0], [15.52, 2.83, 0], [15.52, -.75, 1],
    [15.71, -.52, 1], [17.35, -.14, 1], [18.07, 0, 1], [18.41, -.19, 1],
    [18.63, -.52, 1], [18.63, 3.17, 0], [18.63, 2.4, 0], [18.51, 2.19, 0],
    [18.03, 2.19, 0], [17.9, 2.1, 0], [15.52, 2.1, 0]].map(([radius, width, outer]) =>
    path.map(({ ray, reach }) => {
      const r = width + reach * outer;
      return ray.clone().multiplyScalar(r).addScaledVector(n, Math.sqrt(radius * radius - r * r));
    }));
  for (let j = 1; j < rows.length; j++) {
    const a = rows[j - 1], b = rows[j];
    const vertices = (row: Vector3[]) => row.map((p, i) => {
      const tangent = row[(i + 1) % row.length].clone().sub(row[(i + row.length - 1) % row.length]);
      const normal = tangent.cross(b[i].clone().sub(a[i])).normalize();
      return m.vertex(p, normal, material, j < 4 ? .64 : .88);
    });
    m.link(vertices(a), vertices(b));
  }
}

export function ftoLock(n: Vector3, octa: Vector3[], hw: FtoHardware) {
  const m = new Mold();
  const lobes = octa.filter(v => n.dot(v) > .99).map(v => v.clone().projectOnPlane(n).normalize());
  // Keep the rounded path in winding order around the axis.
  if (lobes[0].clone().cross(lobes[1]).dot(n) < 0) lobes.reverse();
  if (hw.shengshou) {
    // White and grey retainers in 06, 08 and 10. Photographs only
    // expose a subset of the eight arms, so the order is approximate.
    const guide = hw.magnetic && (n.y < -.9 || n.y > 0 && n.y < .9) ? resin.grey : resin.white;
    sengsoGuide(m, n, lobes[0], guide);
    turn(m, n, guide, [[9.18, 1.12], [9.18, 2.51], [9.37, 2.74], [13.86, 2.74],
      [14.17, 3.23], [15.7, 3.23], [15.7, 2.1], [13.82, 2.1], [13.82, 1.12], [9.18, 1.12]], 24);
    return m.build();
  }
  guide(m, hw.primary, n, lobes, 14.24, 5.16, hw.dayan ? 3.11 : 2.82);
  guide(m, hw.primary, n, lobes, 17.05, 6.23, hw.qiyi ? 3.37 : 3.24);
  for (const d of lobes) {
    const lug = d.clone().multiplyScalar(6.23);
    turn(m, n, hw.primary, [[12.91, 0], [12.91, 1.67], [13.06, 1.94], [17.2, 1.94],
      [17.42, 1.7], [17.42, 1.24], [17.23, 1.07], [16.9, 1.07]], 20, lug);
    turn(m, n, SEAM, [[16.96, 1.1], [16.96, 0]], 20, lug);
    turn(m, d, hw.primary, [[2.21, .91], [5.06, .91]], 16, n.clone().multiplyScalar(16.62));
  }
  turn(m, n, hw.primary, [[13.71, 1.26], [13.71, 2.38], [14.08, 2.69], [17.13, 2.69],
    [17.43, 2.95], [18.11, 2.95], [18.38, 2.7], [18.38, 2.24], [17.9, 2.24], [17.9, 1.1]]);
  if (threaded(n, hw)) {
    // The shank seats inside the hub's steel bushing (1.10 mm bore).
    turn(m, n, STEEL, [[7.95, 0], [7.95, .92], [8.21, 1.06], [17.99, 1.06]], 20);
    if (hw.factory) suspension(m, n, 9.14, 13.69, 2.18, false, .18, 5);
    if (!hw.factory?.controls.screw) phillipsHead(m, n, 18.94, 2.08);
  } else {
    turn(m, n, MAGNET, [[9.33, 0], [9.33, 1.47], [9.46, 1.58], [10.17, 1.58]], 24);
    turn(m, n, hw.primary, [[9.48, 1.57], [9.48, 1.91], [9.65, 2.09], [11.81, 2.09],
      [12.14, 1.7], [14.14, 1.7], [14.14, 0]]);
    turn(m, n, SEAM, [[17.87, 0], [17.87, 2.13], [18.14, 2.13], [18.34, 1.92], [18.34, 0]]);
  }
  return m.build();
}
