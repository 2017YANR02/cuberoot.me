import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, length, localFace, onFace, panel, planPoint, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// The rectangular school wing on the south side of the new court, inside
// https://www.openstreetmap.org/way/1365541840 . The school across Lintong
// Road and the rounded three-storey corner pavilion are separate buildings.
// https://www.jfdaily.com/sgh/detail?id=1758999 (court side, June 2026)
// https://www.oldkids.cn/blog/view.php?bid=1569018 (end wall behind the gate)
// Three levels, six broad bays, staggered landing lights, roof rail and
// planting are visible. Heights, yard window spacing and doors are estimates.
const way = 496407713;
type Opening = { x: number; sill: number; w: number; h: number; lit: boolean; door?: boolean };

export const bankU07: ShanghaiSite = {
  key: 'bankU07',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Huoshan Road school court wing', [739.3, -365.7], lots, material);
    const p = outline(way);
    // Survey order starts at the south corner, then runs northeast
    // along the yard. The measured centre defines the four elevations.
    const w = length(p[0], p[1]) - .52, d = length(p[0], p[3]) - 1.03;
    const axis = localFace(0, 0, Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]));
    const corner = (u: number, v: number) => planPoint(axis, u * w / 2, v * d / 2);
    const a = corner(-1, 1), b = corner(1, 1), c = corner(1, -1), e = corner(-1, -1);
    const yard = front(b, a), gate = front(c, b), court = front(e, c), west = front(a, e);
    const white = exteriorFinish(finish('white render', 0xe8e7e0, .018, .84, .095), 'dash');
    const edge = finish('mineral coping', 0xb4b9ba, .11, .63, .063);
    const base = finish('warm grey plinth', 0x908678, .034, .76, .067);
    const joinery = new Members(g, finish('graphite sash', 0x2b363e, .4, .32, .027));
    const silver = new Members(g, finish('steel screens', 0x889396, .52, .37, .073));
    const dark = heritageFinish(finish('dark glazing', 0x364f61, .31, .245, .018), 'window');
    const lamp = heritageFinish(finish('lit landings', 0x9a8d75, .17, .345, 1.23), 'window');
    const terrace = exteriorFinish(finish('flat roof paving', 0xa9a598, .034, .81, .039), 'terrace');
    const leaf = finish('roof planters', 0x637e47, .02, .85, .052);
    const levels = [-.215, 3.37, 6.79];
    const roof = 10.27;
    // The footprint includes the wall projections. Keep even the condenser
    // brackets and sun breakers behind its edges on the basketball court.
    g.extrude({ points: p }, -.445, .24, base);
    panel(g, axis, [w - .39, roof + .216, d - .39], [0, roof / 2 - .121, 0], white);

    function windows(face: Face, span: number, list: Opening[]) {
      const wall = new THREE.Shape();
      const rect = (path: THREE.Path, x: number, y: number, width: number, height: number) => {
        path.moveTo(x, y);
        path.lineTo(x + width, y);
        path.lineTo(x + width, y + height);
        path.lineTo(x, y + height);
        path.closePath();
      };
      rect(wall, -span / 2, -.27, span, roof + .27);
      // Stop the plinth either side of the door so the full 2.88 m frame
      // clears the low perimeter step on both entrances.
      let start = -span / 2;
      const plinth = (right: number) => {
        panel(g, face, [right - start, .56, .203], [(start + right) / 2, .056, -.082], base);
      };
      for (const { x, sill, w: width, h, lit, door } of list) {
        const hole = new THREE.Path(), left = x - width / 2, right = x + width / 2;
        rect(hole, left, sill, width, h);
        wall.holes.push(hole);
        panel(g, face, [width + .042, h + .036, .052], [x, sill + h / 2, -.189], lit ? lamp : dark);
        const top = sill + h, transom = top - (door ? .445 : .468);
        const vertical = (s: number, lo: number, hi: number, width: number) =>
          joinery.strut(face(s, lo, -.145), face(s, hi, -.145), width);
        const across = (y: number, height: number) =>
          joinery.strut(face(left - .004, y, -.147), face(right + .004, y, -.147), .053, 4, height);
        for (const s of [left + .022, right - .022]) vertical(s, sill, top, .062);
        for (const y of [sill + .019, transom, top - .019]) across(y, .054);
        if (width > 1.62) {
          vertical(x, sill, top, .069);
          if (!door) {
            for (const sign of [-1, 1]) vertical(x + sign * width / 4, sill, transom, .039);
          }
        }
        if (door) {
          plinth(left);
          start = right;
          panel(g, face, [width, .048, .24], [x, sill - .018, -.096], edge);
          // The glazed door is recessed and the landing is flush with the
          // threshold. There are no railings across the finished opening.
          panel(g, face, [width + .05, .32, .084], [x, sill + .153, -.124], edge);
          for (const sign of [-1, 1]) {
            panel(g, face, [.042, .416, .142], [x + sign * .115, sill + 1.06, -.095], silver.material);
          }
        } else {
          panel(g, face, [width + .13, .078, .286], [x, sill - .026, -.045], edge);
        }
      }
      plinth(span / 2);
      // The plaster is physically cut through to the windows. The faces
      // behind the solid inner shell are invisible and can be discarded.
      const skin = new THREE.ExtrudeGeometry(wall, { depth: .224, bevelEnabled: false });
      const n = skin.attributes.normal, indices: number[] = [];
      for (let i = 0; i < n.count; i += 3) {
        if (n.getZ(i) > -.99) indices.push(i, i + 1, i + 2);
      }
      skin.setIndex(indices);
      onFace(g, face, skin.translate(0, 0, -.224), white);
    }

    const broad = [-5.74, -3.02, -.3, 2.42, 5.14, 7.86];
    const north: Opening[] = [], south: Opening[] = [], end: Opening[] = [], side: Opening[] = [];
    for (const [i, floor] of levels.entries()) {
      const sill = floor + .823;
      for (const [j, x] of broad.entries()) {
        north.push({ x, sill, w: 1.99, h: 1.99, lit: i === 1 && j < 3 });
        south.push({ x: -x, sill, w: 2.01, h: 1.992, lit: i === 0 && j >= 3 });
      }
      for (const x of [-12.14, -10.29]) {
        north.push({ x, sill: sill + .31, w: .69, h: 1.48, lit: false });
      }
      north.push({ x: 11.56, sill, w: 1.095, h: 2.03, lit: i === 0 });
      side.push({ x: .31, sill, w: 1.01, h: 2.012, lit: false });
      if (i > 0) {
        north.push({ x: -7.98, sill: floor - .77, w: 1.43, h: 1.55, lit: true });
        south.push({ x: 10.42, sill, w: 2.07, h: 2.01, lit: i === 2 });
        end.push({ x: -.5, sill, w: 2.42, h: 1.99, lit: i === 1 });
      } else {
        south.push({ x: 10.42, sill: -.195, w: 2.48, h: 2.88, door: true, lit: true });
        end.push({ x: -.5, sill: -.195, w: 2.39, h: 2.88, door: true, lit: true });
      }
      south.push({ x: -11.37, sill, w: 1.21, h: 2.02, lit: false });
    }
    windows(court, w, north);
    windows(yard, w, south);
    windows(gate, d - .436, end);
    windows(west, d - .436, side);

    // Two floor joints wrap around to the blank return, then stop at the
    // paired fins of the east stair. The landing windows cross both joints.
    for (const floor of levels.slice(1)) {
      panel(g, court, [w / 2 - 8.72, .042, .026], [-w / 4 - 4.36, floor, .003], edge);
      panel(g, court, [w / 2 + 7.24, .042, .026], [w / 4 - 3.62, floor, .003], edge);
      for (const face of [gate, west]) {
        panel(g, face, [d, .039, .02], [0, floor, .002], edge);
      }
      panel(g, yard, [w, .164, .218], [0, floor, .067], edge);
    }
    for (const sign of [-1, 1]) {
      for (const x of [1.66, 1.925]) {
        panel(g, gate, [.168, 10.694, .201], [sign * x - .5, 5.272, .078], edge);
      }
    }
    // A louvred apron between the projecting white ribs on the inner
    // elevation, with a clear zone above the ground-floor doors.
    for (let i = 0; i <= broad.length; i++) {
      const x = -broad[0] + 1.36 - i * 2.72;
      panel(g, yard, [.23, 10.98, .425], [x, 5.396, .187], white);
    }
    for (const y of [3.31, 6.73, 10.15]) {
      for (let i = 0; i < 5; i++) {
        silver.strut(yard(-9.31, y - .26 + .12 * i, .344), yard(7.18, y - .26 + .12 * i, .344), .083, 4, .061);
      }
    }
    for (const [face, x, out] of [[yard, 10.42, .43], [gate, -.5, .206]] as const) {
      panel(g, face, [3.33, .174, out + .03], [x, 2.863, out / 2 - .01], edge);
    }

    // The court photograph shows one pair of low condensers and a second
    // pair by the right pier, with individual units above their positions.
    function cooler(x: number, y: number) {
      panel(g, court, [.926, .624, .341], [x, y, .198], edge);
      for (const dx of [-.311, .311]) {
        panel(g, court, [.048, .073, .408], [x + dx, y - .318, .198], silver.material);
      }
      const point = (i: number, r: number, z: number) => court(x - .081 + r * Math.cos(i * Math.PI / 6),
        y + r * Math.sin(i * Math.PI / 6), z);
      for (let i = 0; i < 12; i++) {
        joinery.triangle(point(0, 0, .371), point(i, .254, .371), point(i + 1, .254, .371));
        silver.quad(point(i, .211, .375), point(i, .254, .375), point(i + 1, .254, .375), point(i + 1, .211, .375));
      }
      for (let i = -2; i <= 2; i++) {
        const dx = Math.sqrt(.254 ** 2 - (.089 * i) ** 2);
        silver.strut(court(x - .081 - dx, y + .089 * i, .375), court(x - .081 + dx, y + .089 * i, .375), .018);
      }
    }
    for (const x of [.331, 8.44]) {
      cooler(x, 6.944);
      cooler(x, 3.486);
      cooler(x - 1.062, 3.486);
    }

    // The flat planted roof is bounded by metal rail panels set between
    // short square posts. Keep the top open to the sky.
    panel(g, axis, [w + .242, .224, d + .245], [0, roof + .012, 0], edge);
    const paving = new THREE.BoxGeometry(w - .423, .066, d - .43);
    const uv = paving.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w - .423), uv.getY(i) * (d - .43));
    onFace(g, axis, paving.translate(0, roof + .14, 0), terrace);
    function parapet(face: Face, length: number, count: number, ends: boolean) {
      const pitch = length / count;
      panel(g, face, [length + .205, .237, .225], [0, roof + .23, -.106], white);
      for (let i = ends ? 0 : 1; i <= count - (ends ? 0 : 1); i++) {
        panel(g, face, [.204, 1.178, .206], [i * pitch - length / 2, roof + .758, -.106], white);
      }
      for (const y of [.416, 1.158, 1.266]) {
        silver.strut(face(-length / 2, roof + y, -.103), face(length / 2, roof + y, -.103), .047);
      }
      for (let i = 0; i < count; i++) {
        for (let k = 1; k < 10; k++) {
          const x = (i + k / 10) * pitch - length / 2;
          silver.strut(face(x, roof + .394, -.103), face(x, roof + 1.186, -.103), .027);
        }
      }
    }
    for (const face of [court, yard]) parapet(face, w - .212, 10, true);
    for (const face of [gate, west]) parapet(face, d - .212, 5, false);
    for (let i = 0; i < 6; i++) {
      const start = -10 + 3.61 * i;
      panel(g, court, [3.36, .40, .906], [start, roof + .36, -1.085], edge);
      const height = [.426, .688, .608, .792, .602, .508][i];
      for (let j = 0; j < 5; j++) {
        const radius = .459 + .053 * Math.sin(8 * i + 3 * j);
        const hedge = new THREE.IcosahedronGeometry(radius, 0).scale(1.124, height / .408, 1);
        onFace(g, court, hedge.translate(start + (j - 2) * .633, roof + .764, -1.068), leaf);
      }
    }
    silver.flush();
    joinery.flush();
    return group();
  },
};
