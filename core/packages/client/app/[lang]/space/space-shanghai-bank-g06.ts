import { CylinderGeometry, Mesh } from 'three';
import { between, block, front, length, localFace, offsetPoint, sides, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { box, pane } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// IMP Shanghai, the low river block at Yaojiang and Yaoyuan roads.
// South shopfronts, two levels of glass sunshades and the turning parapet:
// https://vanshidc.com/loupan/shang-hai-huan-qiu-du-hui-plaza.html (exteriors 01–04)
// https://www.biwuke.com/Loupan/loupanxcnei/399.html (view from the south-east)
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214325/439043
// OSM gives the outer rectangle only. Heights, setbacks, plant and lighting are estimates.
const way = 1269024698;
const plaza = localFace(0, 0, 0);
const grade = .21, sill = .34, balcony = 6.03, roof = 11.17;

function inset(ring: Plan, d: number): Plan {
  const joined = [ring[ring.length - 1], ...ring, ring[0]];
  return ring.map((_, i) => offsetPoint(joined, i + 1, d));
}

// The two overhangs sweep towards the neighbouring office entrance at
// different radii. The glazed corner underneath has a straight diagonal.
function cornice(x: number, z: number, width: number): Plan {
  const ring: Plan = [[-x, -z], [x, -z]];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    ring.push([x - width * t, z - .49 * width * (1 - t) ** 2]);
  }
  ring.push([-x, z]);
  return ring;
}

export const bankG06: ShanghaiSite = {
  key: 'bankG06',
  ways: [way],
  build(lots, material) {
    const [nw, ne, se] = lots.get('way/' + way)!.points;
    const angle = Math.atan2(ne[1] - nw[1], ne[0] - nw[0]);
    const x = length(nw, ne) / 2, z = length(ne, se) / 2;
    const { g, finish, group } = block('IMP Shanghai riverside shops', between(nw, se, .5), lots, material);
    const silver = new Members(g, exteriorFinish(finish('Silver fascia', 0xced0cc, .37, .38, .072), 'aluminium'));
    const frame = new Members(g, finish('Steel returns', 0x344049, .42, .36, .044));
    const stone = new Members(g, exteriorFinish(finish('Court stone', 0xaaa8a1, .06, .68, .052), 'promenade'));
    const grille = new Members(g, exteriorFinish(finish('Louvre banks', 0x817b72, .29, .49, .05), 'louvre'));
    const shop = new Members(g, regentGlass(finish('Retail glass', 0x567f91, .2, .17)));
    const shade = new Members(g, architecturalGlass(finish('Cantilever glass', 0xadd6d6, .14, .19)));
    const oak = new Members(g, finish('Timber reveals', 0xb4825d, .06, .62, .19));
    const lamp = new Members(g, finish('Shop and cove lamps', 0xffdca7, .06, .33, 1.36));
    const hedge = new Members(g, finish('Terrace planting', 0x52623e, .01, .87, .044));
    shop.material.opacity = .46;
    shade.material.opacity = .58;

    const lower = cornice(x - 1.16, z - 1.21, 9.9);
    const upper = cornice(x - 4.02, z - 4.36, 7.6);
    const foot = inset(lower, -1.14);
    g.extrude({ points: foot }, -.42, grade + .42, stone.material);
    g.extrude({ points: inset(foot, 1.05) }, grade - .02, sill - grade + .02, silver.material);

    function deck(plan: Plan, underside: number, top: number, overhang: number) {
      const edge = inset(plan, -overhang);
      g.extrude({ points: plan }, underside, top - underside, silver.material);
      const balconyEdge = top === balcony;
      sides(plan, (a, b, side, span) => {
        const f = front(a, b), w = span / 2;
        const e = front(edge[side], edge[(side + 1) % plan.length]);
        const outer = length(edge[side], edge[(side + 1) % plan.length]) / 2;
        const y = top - .18;
        // Low-iron sunshade with a mitred joint and steel blade at every seam.
        shade.quad(f(-w, y), f(w, y), e(outer, y + .09), e(-outer, y + .09));
        frame.strut(e(-outer, y + .068), e(outer, y + .068), .044);
        const count = Math.max(1, Math.round(span / 1.57));
        for (let i = 0; i < count; i++) {
          const t = 2 * i / count - 1;
          frame.strut(f(w * t, y - .066), e(outer * t, y + .024), .074, 4, .14);
          if (balconyEdge) {
            silver.strut(f(w * t, top - .91, .032), f(w * t, top - .36, .032), .052);
          }
        }
        if (balconyEdge) {
          pane(frame, f, -w, w, top - .89, top - .38, .009);
          for (let j = 0; j < 7; j++) {
            const h = top - .86 + .072 * j;
            grille.quad(f(w, h, .048), f(w, h + .043, .014), f(-w, h + .043, .014), f(-w, h, .048));
          }
        }
        // Glass guards are behind the projecting fins, on top of the slab.
        pane(shop, f, -w, w, top, top + 1.03, -.11);
        silver.strut(f(-w, top + 1.05, -.11), f(w, top + 1.05, -.11), .066);
        for (let k = 0; k < count; k += 2) {
          const u = (2 * k / count - 1) * w;
          frame.strut(f(u, top, -.11), f(u, top + 1.04, -.11), .047);
        }
        if (side === plan.length - 2 || side === plan.length - 1) {
          lamp.strut(f(-w + .3, underside - .013, -.42), f(w - .3, underside - .013, -.42), .046);
        }
      });
    }
    deck(lower, 4.72, balcony, 1.14);
    deck(upper, 10.29, roof, 1.58);

    function storefront(plan: Plan, base: number, ceiling: number) {
      const upstairs = base === balcony;
      const height = ceiling - base;
      g.extrude({ points: inset(plan, 3.8) }, base - .025, height + .05, frame.material);
      sides(plan, (a, b, side, width) => {
        const f = front(a, b), half = width / 2;
        const count = Math.max(3, Math.round(width / 1.61));
        const pitch = width / count;
        const door = side === 2 ? -1 : Math.floor(count * (side === 3 ? .41 : .57));
        const split = base + (upstairs ? 1.08 : 2.85);
        for (const y of [base + .095, split, ceiling - .1]) {
          if (door < 0 || y > base + 2.82) {
            box(frame, f, 0, y, .026, width, .086, .15);
          } else {
            const left = door * pitch, right = width - left - pitch;
            box(frame, f, (left - width) / 2, y, .026, left, .086, .15);
            box(frame, f, (width - right) / 2, y, .026, right, .086, .15);
          }
        }
        for (let i = 0; i < count; i++) {
          const u = -half + i * pitch, v = u + pitch, mid = (u + v) / 2;
          const vent = upstairs && side !== 2 && i > 1 && i < count - 2 &&
            (side === 3 ? [2, 3, 4, 8, 9].includes(i % 12) : (i + side * 2) % 13 < 3);
          const entry = i === door;
          frame.strut(f(u, base, .01), f(u, ceiling, .01), i % 4 ? .06 : .136, 4, .135);
          if (entry) {
            const h = base + 2.8;
            pane(shop, f, u, v, h, ceiling);
            pane(shop, f, u, v, base, h, -.48);
            box(silver, f, mid, h, -.23, pitch, .116, .56);
            for (const at of [u, v]) box(silver, f, at, base + 1.4, -.228, .086, 2.8, .54);
            for (const at of [u, mid, v]) frame.strut(f(at, base, -.48), f(at, h, -.48), .066);
            for (const s of [-1, 1]) {
              box(silver, f, mid + s * .135, base + 1.2, -.413, .043, .89, .117);
            }
            box(lamp, f, mid, h - .073, -.23, .84 * pitch, .034, .095);
          } else if (vent) {
            pane(shop, f, u, v, base, split);
            pane(grille, f, u, v, split, ceiling, .035);
            for (let j = 0; j < 10; j++) {
              const y = split + .15 + j * .286;
              grille.quad(f(v, y, .122), f(v, y + .068, .04), f(u, y + .068, .04), f(u, y, .122));
            }
          } else {
            pane(shop, f, u, v, base, ceiling);
            if (!upstairs && i % 5 < 2) pane(grille, f, u, v, split, ceiling, -.044);
          }
          // Deep returns and different spans of occupied rooms. Keep the
          // recesses behind the doors free and the two corner bays open.
          if (i < 2 || i >= count - 2 || side === 2 || entry) continue;
          if (i % 4 === 0 && i !== door + 1) {
            box(i % 8 ? stone : oak, f, u, base + height / 2, -2.13, .17, height, 3.64);
          }
          const occupied = (Math.floor(i / 4) * 7 + side * 3 + (upstairs ? 5 : 0)) % 9;
          if (occupied > 5 || vent) continue;
          pane(occupied % 2 ? oak : stone, f, u, v, base + .15, ceiling - .36, -3.72);
          box(lamp, f, mid, ceiling - .48, -2.58, pitch * .83, .061, .183);
          if (i % 4 === 1 || i % 4 === 2) {
            box(oak, f, mid, base + .43, -1.67, pitch - .025, .86, .57);
            box(silver, f, mid, base + .89, -1.67, pitch, .06, .715);
            if (!upstairs) pane(lamp, f, u + .13, v - .13, base + .76, base + .8, -1.371);
          }
        }
      });
    }
    storefront([[-24.5, -27.4], [24.1, -27.4], [24.1, 22.8], [18.25, 27.5], [-24.5, 27.5]], sill, 4.72);
    storefront([[-20.6, -23.8], [20.1, -23.8], [20.1, 19.5], [15.4, 23.2], [-20.6, 23.2]], balcony, 10.29);

    // Open walk at the south-east corner and the stone-clad free pier.
    for (const [u, v] of [[-25.56, 28.76], [22.47, 26.32], [25.13, 16.52], [-25.5, -28.22]]) {
      box(silver, plaza, u, (sill + 4.72) / 2, v, .89, 4.72 - sill, .89);
      box(frame, plaza, u, sill + .099, v, .935, .195, .935);
    }
    box(silver, plaza, 19.83, 8.16, 23.21, .83, 4.26, .83);

    // The aerial shows a strip of roof plant to the east, a round white
    // element on the west and planting between them. Enclosures are inferred.
    box(silver, plaza, 12.6, roof + 1.79, 13.8, 8.3, 3.58, 9.2);
    box(frame, plaza, 12.6, roof + 3.62, 13.8, 8.54, .114, 9.44);
    const stair = localFace(12.6, 18.4, 0);
    pane(grille, stair, -4, 4, roof + .26, roof + 2.87, .025);
    for (const i of [-3, -2, -1, 0, 1, 2, 3]) {
      box(frame, stair, i * 1.25, roof + 1.566, .062, .053, 2.65, .091);
    }
    for (const v of [-17, -9.2, -1.4]) {
      box(grille, plaza, 12.6, roof + .88, v, 8.3, 1.76, 6.7);
      for (const u of [10.8, 14.4]) {
        for (const dz of [-1.52, 1.52]) {
          g.add(new CylinderGeometry(1.157, 1.24, .17, 12), frame.material, [u, roof + 1.845, v + dz]);
          for (let j = -2; j <= 2; j++) {
            const a = .39 * j, r = Math.sqrt(1.29 - a * a);
            silver.strut([u + a, roof + 1.943, v + dz - r], [u + a, roof + 1.943, v + dz + r], .034);
          }
        }
      }
    }
    g.add(new CylinderGeometry(4.32, 4.48, .59, 28), grille.material, [-14.15, roof + .295, -8.18]);
    g.add(new CylinderGeometry(4.15, 4.45, .18, 28), silver.material, [-14.15, roof + .68, -8.18]);
    for (const [u, v, w, d] of [[-3.04, -10, 2.1, 21], [-10.1, .65, 16.2, 1.46], [-13.2, 8.8, 13.68, 1.15]]) {
      box(stone, plaza, u, roof + .195, v, w, .39, d);
      box(hedge, plaza, u, roof + .635, v, w - .32, .54, d - .32);
    }
    for (const piece of [silver, frame, stone, grille, shop, shade, oak, lamp, hedge]) piece.flush();
    const out = group();
    for (const mesh of out.children) {
      if (mesh instanceof Mesh) mesh.geometry.rotateY(-angle);
    }
    return out;
  },
};
