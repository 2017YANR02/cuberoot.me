import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, length, localFace, onFace, panel, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// The short west block is distinct from 700036315 to the east and the
// dark-roofed hall 700036317 across the service lane.
// https://www.openstreetmap.org/way/700036314
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107158/219519
// https://mt1.google.com/vt/lyrs=s&x=439038&y=214316&z=19
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/39465919/imgs/mobile_r.jpg
// Retain the flat grey roof, narrow raised band to the north, exposed
// brick-coloured west return and repeated openings on the lane. Three
// levels are inferred from the short projected wall against the adjacent
// four-level frontage. The other elevations and lighting are estimates.
const way = 700036314;

export const bankAC07: ShanghaiSite = {
  key: 'bankAC07',
  ways: [way],
  build(lots, material) {
    const { g, group, finish, outline } = block('Houtan west courtyard block', [-3334.825, 8490.4], lots, material);
    const lot = outline(way);
    const [nw, sw, se, ne] = lot;
    const heading = Math.atan2(se[1] - sw[1] + ne[1] - nw[1], se[0] - sw[0] + ne[0] - nw[0]);
    const span = Math.min(length(sw, se), length(nw, ne)) - .54;
    const depth = Math.min(length(nw, sw), length(ne, se)) - .77;
    const axis = localFace(0, 0, heading);
    const south: Face = (u, y, z = 0) => axis(u, y, depth / 2 + z);
    const north: Face = (u, y, z = 0) => axis(-u, y, -depth / 2 - z);
    const east: Face = (u, y, z = 0) => axis(span / 2 + z, y, -u);
    const west: Face = (u, y, z = 0) => axis(-span / 2 - z, y, u);
    const brick = exteriorFinish(finish('russet masonry', 0xa46451, .023, .806, .072), 'brick');
    const cream = exteriorFinish(finish('light render', 0xdacdb7, .016, .81, .11), 'dash');
    const stone = finish('grey aggregate', 0x867e73, .05, .774, .057);
    const deck = exteriorFinish(finish('roof membrane', 0x93918e, .16, .78, .042), 'tarmac');
    const steel = new Members(g, finish('gunmetal framing', 0x263338, .43, .311, .028));
    const silver = new Members(g, finish('zinc trim', 0xa1abae, .45, .359, .078));
    const shade = finish('shaded soffit', 0x53403a, .048, .79, .04);
    const glass = heritageFinish(finish('smoke glazing', 0x345064, .293, .24, .019), 'window');
    const warm = heritageFinish(finish('lit windows', 0x938672, .207, .348, 1.32), 'window');
    const floor = -.183, roof = 9.865, levels = [floor, 3.435, 6.61];

    // The land is at -1.002 m here, outside the raised park surface.
    // A single low step leads into the recesses from the service lane.
    g.extrude({ points: lot }, -.472, .282, stone);
    panel(g, axis, [span - 2.56, roof + .224, depth - 2.564], [0, roof / 2 - .126, 0], shade);
    panel(g, axis, [span + .094, .184, depth + .094], [0, roof - .021, 0], stone);
    type Bay = { x: number; width: number; recess: number; entry?: boolean };
    // One continuous outer face per wall. Perforate the wall first,
    // then return every opening to its own inset window or glazed doors.
    function elevation(face: Face, run: number, bays: Bay[], lane: boolean, end = false) {
      const shape = new THREE.Shape();
      function rect(path: THREE.Path, x: number, y: number, w: number, h: number) {
        path.moveTo(x, y);
        path.lineTo(x + w, y);
        path.lineTo(x + w, y + h);
        path.lineTo(x, y + h);
        path.closePath();
      }
      rect(shape, -run / 2, floor - .053, run, roof - floor);
      for (const [bay, { x, width, recess, entry }] of bays.entries()) {
        const a = x - width / 2, b = x + width / 2;
        for (const [level, y] of levels.entries()) {
          const door = entry && level === 0;
          const low = door ? floor : y + (lane ? .685 : .789);
          const high = level === 0 ? 2.859 : y + 2.574;
          const z = door ? -1.166 : -recess;
          const h = high - low;
          const hole = new THREE.Path();
          rect(hole, a, low, width, h);
          shape.holes.push(hole);
          // Solid cheeks, head and sill join the thin masonry skin to
          // the recessed sash. Insulate the side reveals from direct sun.
          for (const sign of [-1, 1]) {
            panel(g, face, [.11, h + .15, .089 - z],
              [x + sign * (width / 2 + .048), low + h / 2, (z - .103) / 2], lane ? stone : shade);
          }
          panel(g, face, [width + .118, .098, .1 - z], [x, high + .045, (z - .117) / 2], shade);
          panel(g, face, [width + .117, .136, .25 - z], [x, low - .06, z / 2], door ? stone : cream);
          const lit = door || (bay + level * 3 + (end ? 2 : lane ? 1 : 0)) % 7 < 2;
          panel(g, face, [width + .052, h + .03, .072], [x, low + h / 2, z - .018], lit ? warm : glass);
          const cross = (u: number, v: number, height: number, thickness: number) =>
            steel.strut(face(u, height, z + .039), face(v, height, z + .039), .074, 4, thickness);
          const cols = door ? 4 : Math.ceil(width / .995);
          const transom = high - (door ? .639 : .421);
          for (let j = 0; j <= cols; j++) {
            const u = a + (width - .056) * j / cols + .028;
            const t = j === 0 || j === cols || door ? .074 : .052;
            steel.strut(face(u, low, z + .04), face(u, high, z + .04), t);
          }
          cross(a, b, low + .02, .067);
          cross(a, b, transom, .058);
          cross(a, b, high - .021, .064);
          if (door) {
            panel(g, face, [width + .084, .184, .087], [x, low + .081, z + .047], silver.material);
            for (const sign of [-1, 1]) {
              const u = x + .136 * sign;
              silver.chain([face(u, .678, z), face(u, .678, z + .187),
                face(u, 1.355, z + .187), face(u, 1.355, z)], .043);
            }
            panel(g, face, [width * .64, .051, .116], [x, high - .014, z * .478], warm);
          } else if (lane && level > 0) {
            // Low guards are mounted inside the deep south openings.
            const bar = z + .307;
            silver.strut(face(a - .02, low + .621, bar), face(b + .02, low + .621, bar), .052);
            for (let j = 1; j <= 9; j++) {
              const u = a + width * j / 10;
              steel.strut(face(u, low, bar), face(u, low + .622, bar), .026);
            }
          }
        }
      }
      const skin = new THREE.ExtrudeGeometry(shape, { depth: .146, bevelEnabled: false });
      const normal = skin.attributes.normal;
      const indices: number[] = [];
      for (let k = 0; k < normal.count; k += 3) {
        if (normal.getZ(k) > -.99) indices.push(k, k + 1, k + 2);
      }
      skin.setIndex(indices);
      onFace(g, face, skin.translate(0, 0, -.146), brick);
      for (const y of levels.slice(1)) {
        panel(g, face, [run, lane ? .251 : .119, .122], [0, y - .014, .022], lane ? cream : stone);
        if (lane) panel(g, face, [run, .062, .212], [0, y - .16, .069], shade);
      }
      const door = bays.find(b => b.entry);
      const foot = (left: number, right: number) =>
        panel(g, face, [right - left, .504, .116], [(left + right) / 2, .019, -.015], stone);
      if (door) {
        foot(-run / 2, door.x - door.width / 2);
        foot(door.x + door.width / 2, run / 2);
      } else foot(-run / 2, run / 2);
    }

    const lane: Bay[] = [
      { x: -7.231, width: 3.48, recess: .704 },
      { x: -1.544, width: 4.732, recess: .91, entry: true },
      { x: 4.456, width: 4.62, recess: .817 },
      { x: 10.22, width: 3.318, recess: .692 },
    ];
    elevation(south, span, lane, true);
    elevation(north, span, Array.from({ length: 7 }, (_, i) =>
      ({ x: (i - 3) * 3.858, width: 2.175, recess: .216, entry: i === 3 })), false);
    elevation(west, depth - .286, [
      { x: -4.45, width: 1.215, recess: .287 }, { x: -2.295, width: 1.218, recess: .287 },
      { x: 3.379, width: 1.03, recess: .262 },
    ], false, true);
    elevation(east, depth - .286, [
      { x: -4.082, width: 2.306, recess: .44 }, { x: .16, width: 1.643, recess: .35 },
      { x: 4.235, width: 2.403, recess: .44 },
    ], false, true);

    // The masonry end pier is wider than its neighbours; leave it solid.
    for (const x of [-9.6, -4.759, 1.482, 7.626, 12.532]) {
      panel(g, south, [.412, roof + .16, .257], [x, roof / 2 - .087, .105], brick);
      panel(g, south, [.444, .496, .298], [x, .037, .124], stone);
    }
    panel(g, south, [5.352, .17, 1.292], [-1.544, 3.034, -.392], silver.material);
    panel(g, south, [5.41, .123, .139], [-1.544, 3.003, .221], steel.material);
    for (const x of [-3.692, .608]) {
      steel.strut(south(x, 3.047, .161), south(x, 3.591, -.043), .049);
    }
    for (const face of [east, west]) {
      for (const x of [-5.959, 5.959]) {
        silver.strut(face(x, -.156, .078), face(x, roof + .221, .078), .115, 8);
        for (let i = 0; i < 6; i++) {
          panel(g, face, [.146, .066, .181], [x, .374 + i * 1.778, .055], steel.material);
        }
      }
    }

    // A low parapet surrounds the main concrete roof. The long north
    // cover is a shallow mono-pitch; it does not add another floor.
    panel(g, axis, [span - .224, .143, depth - .261], [0, roof + .102, 0], deck);
    for (const face of [north, south, east, west]) {
      const run = face === north || face === south ? span + .049 : depth - .247;
      panel(g, face, [run, .495, .208], [0, roof + .264, -.071], brick);
      panel(g, face, [run + .074, .09, .272], [0, roof + .515, -.069], silver.material);
    }
    const strip = 3.992;
    panel(g, north, [span - .545, 1.202, strip], [0, roof + .744, -2.276], shade);
    const cap = new THREE.BoxGeometry(span - .302, .139, strip + .293).rotateX(.035);
    onFace(g, north, cap.translate(0, roof + 1.392, -2.276), stone);
    for (let i = -10; i <= 10; i++) {
      const seam = new THREE.BoxGeometry(.048, .058, strip + .204).rotateX(.035);
      onFace(g, north, seam.translate(i * 1.284, roof + 1.469, -2.276), silver.material);
    }
    for (let i = -3; i <= 3; i++) {
      const x = 3.63 * i;
      panel(g, north, [3.275, .639, .079], [x, roof + .929, -4.292], steel.material);
      for (let j = -1; j <= 1; j++) {
        panel(g, north, [3.342, .045, .204], [x, roof + .936 + j * .186, -4.312], silver.material);
      }
    }
    // Short capped vents and the two brighter roof hatches seen from above.
    for (const x of [3.07, 5.964, 8.675]) {
      for (const z of [-.732, 2.654]) {
        const h = x > 7 ? .541 : z < 0 ? .306 : .383;
        panel(g, axis, [.646, h, .686], [x, roof + .137 + h / 2, z], stone);
        panel(g, axis, [.553, .128, .579], [x, roof + h + .176, z], steel.material);
        panel(g, axis, [.75, .108, .813], [x, roof + h + .278, z], x > 7 ? cream : stone);
      }
    }
    for (const x of [-9.415, -4.364]) {
      panel(g, axis, [1.645, .19, .976], [x, roof + .24, 5.411], silver.material);
      panel(g, axis, [1.491, .059, .822], [x, roof + .351, 5.411], deck);
    }
    steel.flush();
    silver.flush();
    return group();
  },
};
