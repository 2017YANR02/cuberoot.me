import * as THREE from 'three';
import { between, block, front, length, offsetPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { floorY, ground, hotel, pair } from './space-shanghai-kempinski-lobby-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Clipped greenery at the covered arrival court:
// https://www.kempinski.com/cn/grand-kempinski-hotel-shanghai/press-room/earthcheck4
// https://dynamic-media-cdn.tripadvisor.com/media/photo-o/31/80/c7/5f/caption.jpg
// Pot profile, colours and paired spacing are estimates scaled to the
// existing 4.66 m pedestrian bay between the first two revolving doors.
export const kempinskiFinish: ShanghaiSite = {
  key: 'kempinskiFinish', ways: [], requires: [967281056],
  build(lots, material) {
    const { g, finish, group } = block('Grand Kempinski entrance planters', hotel.anchor as Point, lots, material);
    const stone = finish('flared stoneware', 0xb7a18a, .06, .41, .14);
    const umber = finish('dark foot and planting bed', 0x46372b, .07, .68, .076);
    const green = finish('clipped foliage', 0x294f2f, .01, .8, .19);
    const tips = finish('leaf tips', 0x456939, .01, .73, .23);
    const entrance = front(ground.base[5] as Point, ground.base[4] as Point);
    const profile = [
      [.235, .026], [.286, .049], [.295, .134], [.398, .486], [.405, .538],
      [.427, .55], [.426, .605], [.392, .625], [.36, .621], [.355, .54],
    ].map(([r, h]) => new THREE.Vector2(r, h));
    for (const side of pair) {
      const [x, , z] = entrance(side * 2.18, 0, 1.66);
      const at = (h: number): Vec3 => [x, floorY + h, z];
      // The foot reaches the original grade beneath the lobby paving.
      g.add(new THREE.CylinderGeometry(.264, .245, floorY + .06, 16), umber, at(.02 - floorY / 2));
      g.add(new THREE.LatheGeometry(profile, 16), stone, at(0));
      g.add(new THREE.CylinderGeometry(.37, .364, .048, 16), umber, at(.557));
      g.add(new THREE.CylinderGeometry(.049, .066, .21, 10), umber, at(.661));
      g.add(new THREE.SphereGeometry(1, 16, 10).scale(.397, .34, .397), green, at(.95));
      // Stagger small overlapping shoots around the clipped crown.
      for (let i = 0; i < 43; i++) {
        const a = i * 2.39996 + side * .8, t = -.65 + 1.64 * (i + .5) / 43;
        const r = .369 * Math.sqrt(1 - t * t);
        const shoot = new THREE.IcosahedronGeometry(.091 + .018 * Math.sin(i * 2.3), 0);
        const colour = Math.sin(a * 3 + side) + t * .7 > .72 ? tips : green;
        g.add(shoot.scale(.88, .8, 1.07).rotateY(-a), colour,
          [x + r * Math.cos(a), floorY + .95 + .313 * t, z + r * Math.sin(a)]);
      }
    }
    return group();
  },
};

// The entrance side has fine silver uprights and a tapering light ladder
// over the dark setback. The curved sail carries separate horizontal lights.
// https://meetingplus.cn/css/hotel/images/download/Kempinski_sh.pdf#page=10
// https://www.sinoptic.ch/textes/publications/TheBridge/201954.pdf#page=31
// Estimate the lens lengths from the projected widths of 21 visible bands.
export const kempinskiFacadeDetail: ShanghaiSite = {
  key: 'kempinskiFacadeDetail',
  ways: [],
  requires: hotel.ways,
  build(lots, material) {
    const { g, finish, group } = block('Grand Kempinski facade', hotel.anchor as Point, lots, material);
    const rooms = hotel.parts.find(p => p.id === 'kh-rooms')!;
    const plan = rooms.base as Plan;
    const trim = (id: string) => hotel.trim.find(t => t.id === id)!;
    const casing = new Members(g, finish('recessed aluminium', trim('kh-core-jambs').color, .46, .39, .058));
    const silver = new Members(g, finish('silver flanges', 0xbcd4e4, .32, .32, .082));
    const opal = new Members(g, finish('ice blue diffusers', 0x5fa1ff, .21, .31, 1.64));
    // The entrance lens and the boat camera can quantise the highlights
    // and the original backing to one depth step near the far cutoff.
    for (const m of [silver.material, opal.material]) {
      m.polygonOffset = true;
      m.polygonOffsetUnits = -1;
    }

    // A solid light fitting. Adjacent runs share a mitred section and the
    // diffuser replaces the exposed face of the casing, even in daylight.
    function channel(path: Plan, y: number, heel: number, face: number, half: number, lit: 'all' | 'centre' | 'none' = 'all') {
      const rings = path.map((_, i): Vec3[] => {
        const [x, z] = offsetPoint(path, i, heel), [u, v] = offsetPoint(path, i, face);
        return [[x, y - half - .023, z], [u, y - half, v],
          [u, y + half, v], [x, y + half + .023, z]];
      });
      for (let i = 1; i < rings.length; i++) {
        const a = rings[i - 1], b = rings[i];
        casing.quad(a[0], b[0], b[1], a[1]);
        const lens = lit === 'all' || (lit === 'centre' && i === 2);
        (lens ? opal : casing).quad(a[1], b[1], b[2], a[2]);
        casing.quad(a[2], b[2], b[3], a[3]);
        casing.quad(a[3], b[3], b[0], a[0]);
      }
      const first = rings[0], last = rings[rings.length - 1];
      casing.quad(first[0], first[1], first[2], first[3]);
      casing.quad(last[3], last[2], last[1], last[0]);
    }

    const [sill, roof] = rooms.y;
    function upright(at: Face, low: number, high: number, reach: number, half: number) {
      const cross = (u: number, h: number) => [
        at(u - .031, h, .024), at(u - half, h, reach),
        at(u + half, h, reach), at(u + .031, h, .024),
      ];
      const a = cross(low, sill), b = cross(high, roof);
      casing.quad(a[0], a[1], b[1], b[0]);
      silver.quad(a[1], a[2], b[2], b[1]);
      casing.quad(a[2], a[3], b[3], b[2]);
      casing.quad(a[3], a[0], b[0], b[3]);
      casing.quad(a[3], a[2], a[1], a[0]);
      silver.quad(b[0], b[1], b[2], b[3]);
    }

    // Follow the original pane pitch and solid jambs on the two exposed
    // elevations. Keep the suite openings on bays 35 to 37 untouched.
    for (const i of [15, 16, 19, 20]) {
      const [, , panes, jamb] = rooms.front[i];
      const a = plan[i], b = plan[i + 1], span = length(a, b), at = front(b, a);
      const margin = Number(jamb), pitch = (span - 2 * margin) / Number(panes);
      for (let j = 1; j < Number(panes); j++) {
        const u = margin + j * pitch - span / 2;
        upright(at, u, u, .227, j % 3 === 2 ? .083 : .057);
      }
      if (i === 15 || i === 19) upright(at, span / 2, span / 2, .256, .074);
    }

    // In the street photograph these lights are straight even at steep
    // angles. Span the two jambs of the 5.29 m recess, leaving its glazing
    // visible between the crossbars. The light tapers from 3.68 to 0.62 m.
    const a = plan[17], b = plan[19], span = length(a, b);
    const halfWidth = (y: number) => (4.765 - .04038 * y) / 2;
    for (const h of rooms.slices.slice(1, -2)) {
      const d = halfWidth(h) / span;
      channel([a, between(a, b, .5 - d), between(a, b, .5 + d), b], h, -.063, .21, .078, 'centre');
    }
    // The guides start on the podium roof. Tie their tops into the same
    // two jambs above the last lit storey, clear of the existing parapet.
    channel([a, b], roof - .1, -.063, .21, .075, 'none');
    for (const side of pair) {
      const edge = (h: number) => side * (halfWidth(h) + .071);
      upright(front(b, a), edge(sill), edge(roof), .314, .059);
    }

    // Start beyond the corner stile so the boxes stay clear of the sight
    // line from the entrance street to the lettering on the sail.
    const edge = length(plan[15], plan[16]), inset = trim('kh-core-jambs').size[1];
    const strip = [inset, inset + 2.69].map(u => between(plan[15], plan[16], u / edge));
    for (const h of rooms.slices.slice(1, -1)) channel(strip, h, .026, .331, .071);
    const sign = hotel.signs[0];
    for (const line of trim('kh-stem-aluminium').lines) {
      const h = line[0][1];
      if (h >= sign.center[1] - sign.size[1] / 2) continue;
      channel(line.map(([x, , z]): Point => [x, z]), h, .022, .164, .065);
    }
    casing.flush();
    silver.flush();
    opal.flush();
    return group();
  },
};
