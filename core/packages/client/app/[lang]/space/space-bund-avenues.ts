import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import { block, localFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { bundEastLamps, bundRoadLampThrow, bundWestLamps } from './space-bund-avenues-sites';

type Finish = ReturnType<typeof block>['finish'];

// Coordinates at each pole: +u along the kerb, +out away from traffic.
// Preserve smooth tube normals rather than recomputing them after batching.
function frame(g: CityGeometry, face: Face) {
  const origin = face(0, 0), along = face(1, 0);
  const heading = Math.atan2(along[2] - origin[2], along[0] - origin[0]);
  const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -heading);
  return (geo: THREE.BufferGeometry, m: THREE.Material, at: Vec3) => g.add(geo, m, face(...at), rotation);
}

// Sections are axial position and radius. Discs close only the exposed ends,
// avoiding collapsed triangles on the axis and hidden caps between sections.
function turned(profile: Plan, sides = 12) {
  return new THREE.LatheGeometry(profile.map(([y, r]) => new THREE.Vector2(r, y)), sides);
}

function cap(r: number, sides = 12) {
  return new THREE.CircleGeometry(r, sides).rotateX(-Math.PI / 2);
}

function casting(outline: Plan, thickness: number, bevel: number) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, {
    depth: thickness, steps: 1, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1,
  });
}

// On the west pavement the short columns carry the facade projectors.
// Signal masts use the same clamp, sometimes beneath a road lantern. Height
// is measured from the walk to the top of the projector assembly.
export function bundFloodlights(g: CityGeometry, finish: Finish) {
  const frameMetal = finish('Projector crossbars and collars', 0x32363a, .42, .49, .13);
  const aluminium = finish('Tilt yokes and die-cast housings', 0x969b9d, .44, .46, .084);
  const trim = finish('Recessed reflectors', 0x272d30, .43, .37, .12);
  const diffuser = finish('Projector optics', 0xbdb19b, .26, .21, 1.65);
  const diodes = finish('Warm facade LEDs', 0xffdda3, .14, .28, 5.45);

  return (face: Face, height: number, count: 2 | 4 | 6, stacked = false, rectangular = false) => {
    const add = frame(g, face);
    const rows = count === 6 && !stacked ? [4, 2] : Array<number>(count / 2).fill(2);
    rows.forEach((n, row) => {
      const y = height - .255 - row * .545;
      const rail = y - .204, width = n === 4 ? 1.62 : rectangular ? .96 : .796;
      const collar = rail < 5.66 ? .116 : .104;
      add(new THREE.CylinderGeometry(collar, collar, .097, 12), frameMetal, [0, rail, 0]);
      for (const offset of [-.033, .033]) {
        panel(g, face, [width, .022, .058], [0, rail + offset, .061], frameMetal);
      }
      for (const sign of [-1, 1]) {
        panel(g, face, [.024, .052, .052], [sign * (width / 2 - .012), rail, .061], frameMetal);
      }

      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * (n === 4 ? .394 : rectangular ? .57 : .49);
        // The centre pair on a wide truss sits in front of the column.
        // Lower tiers reach the entrance, upper tiers aim up the cornice.
        const out = n === 4 ? .169 : .068;
        const pitch = .66 + row * .283, pan = .46 * u;
        const point = (geo: THREE.BufferGeometry, m: THREE.Material) =>
          add(geo.rotateX(pitch).rotateY(pan), m, [u, y, out]);
        const pivot = (x: number, h: number, d = 0): Vec3 =>
          face(u + x * Math.cos(pan) + d * Math.sin(pan), y + h, out - x * Math.sin(pan) + d * Math.cos(pan));

        // Brackets turn with the pan angle, the can rotates between them.
        const fork = rectangular ? .183 : .143;
        g.beam(pivot(-fork, -.159), pivot(fork, -.159), .022, aluminium, .043);
        if (n === 4) g.beam(face(u, rail, .067), pivot(0, -.159), .025, frameMetal, .038);
        for (const sign of [-1, 1]) {
          g.beam(pivot(sign * fork, -.166), pivot(sign * fork, .012), .018, aluminium, .033);
          g.beam(pivot(sign * (fork - .04), 0), pivot(sign * (fork + .018), 0), .039, aluminium, .039, true);
        }

        // A slack cable turns back under the bracket, as on the short mast
        // at No. 24. Terminate it in the crossbar, clear of the optical face.
        const socket = rectangular ? -.066 : -.117;
        const lead = new THREE.CubicBezierCurve3(
          new THREE.Vector3(...pivot(0, socket * Math.cos(pitch), socket * Math.sin(pitch))),
          new THREE.Vector3(...pivot(0, -.151, -.188)),
          new THREE.Vector3(...pivot(-.12 * u, -.239, -.167)),
          new THREE.Vector3(...face(u * .8, rail - .033, .048)),
        );
        g.add(new THREE.TubeGeometry(lead, 7, .0051, 5, false), trim);

        if (rectangular) {
          // Two dark rectangular arrays flank the Nanjing Road crossing.
          point(new THREE.BoxGeometry(.334, .148, .232), frameMetal);
          point(new THREE.BoxGeometry(.349, .028, .249).translate(0, .078, 0), trim);
          point(new THREE.BoxGeometry(.307, .014, .201).translate(0, .094, 0), diffuser);
          for (let col = -2; col <= 2; col++) {
            point(new THREE.BoxGeometry(.018, .029, .206).translate(col * .063, -.078, 0), trim);
            for (let j = -1; j <= 1; j++) {
              point(cap(.019, 6).translate(col * .059, .104, j * .058), diodes);
            }
          }
          continue;
        }

        point(turned([[-.127, .063], [-.112, .082], [-.079, .099], [-.04, .107],
          [-.022, .107], [-.012, .115], [.077, .127]], 16), aluminium);
        point(cap(.063, 16).rotateZ(Math.PI).translate(0, -.127, 0), aluminium);
        point(new THREE.CylinderGeometry(.026, .019, .022, 8).translate(0, -.135, 0), trim);
        point(turned([[.077, .127], [.093, .134], [.102, .114], [.091, .109]], 16), trim);
        point(cap(.109, 16).translate(0, .091, 0), diffuser);
        // The flutes extend from the shoulder to the lip of the aluminium can.
        for (let k = -5; k <= 5; k++) {
          point(new THREE.BoxGeometry(.009, .078, .022)
            .translate(0, .031, -.124).rotateY(k * .248), aluminium);
        }
        for (let k = 0; k < 7; k++) {
          const angle = k * Math.PI / 3, r = k === 0 ? 0 : .065;
          point(cap(.022, 6).translate(r * Math.cos(angle), .094, r * Math.sin(angle)), diodes);
        }
      }
    });
  };
}

// Integrated masts have a short top sleeve. The single arm faces the road.
// On the lower river walk a matching arm reaches back over the pedestrian side.
export function bundRoadArms(g: CityGeometry, finish: Finish) {
  const metal = finish('Curved cantilevers and luminaires', 0x292f34, .41, .43, .14);
  const rim = finish('Luminaire bezels and joints', 0x495156, .55, .41, .13);
  const glass = finish('Prismatic road lenses', 0xb2b5ad, .18, .3, 1.88);
  const lamps = finish('Road LED modules', 0xffeaca, .12, .31, 8.6);
  const angle = .164, centre = .588, lens = .099;
  // The inclined underside sits farther out than the tray's upper face.
  const reach = bundRoadLampThrow - centre * Math.cos(angle) - lens * Math.sin(angle);
  return (face: Face, height: number, twin: boolean) => {
    const add = frame(g, face);
    const root = height - 1.26;
    add(turned([[-.073, .06], [-.055, .102], [.065, .102], [.089, .06]]), rim, [0, root, 0]);
    add(turned([[-.076, .057], [-.06, .078], [.022, .078], [.038, .064],
      [.049, .081], [.58, .081], [.599, .066]]), metal, [0, height - .59, 0]);
    add(cap(.066), rim, [0, height + .009, 0]);
    if (!twin) add(new THREE.CylinderGeometry(.031, .039, .126, 8)
      .rotateX(Math.PI / 2), metal, [0, root, .146]);
    for (const sign of twin ? [-1, 1] : [-1]) {
      const c = new THREE.CubicBezierCurve3(
        new THREE.Vector3(0, 0, .026 * sign),
        new THREE.Vector3(0, .032, .522 * sign),
        new THREE.Vector3(0, .836, .762 * sign),
        new THREE.Vector3(0, 1.004, 1.602 * sign),
      );
      add(new THREE.TubeGeometry(c, 16, .034, 8, false), metal, [0, root, 0]);
      add(new THREE.CylinderGeometry(.045, .045, .16, 8).rotateX(sign * 1.374),
        rim, [0, root + 1.004, 1.602 * sign]);

      // A shallow tapered driver tray opens into the rounded rectangular
      // optical head. Keep the visible LED banks just inside the lower lip.
      const head = (geo: THREE.BufferGeometry, m: THREE.Material) => {
        if (sign < 0) geo.rotateY(Math.PI);
        add(geo.rotateX(-sign * angle), m, [0, root + 1.046, reach * sign]);
      };
      head(casting([[-.05, 0], [-.129, .225], [-.142, .371], [-.142, .823], [-.115, .854],
        [.115, .854], [.142, .823], [.142, .371], [.129, .225], [.05, 0]], .056, .011)
        .rotateX(Math.PI / 2), metal);
      head(new THREE.BoxGeometry(.26, .022, .463).translate(0, -.073, centre), rim);
      head(new THREE.BoxGeometry(.224, .018, .426).translate(0, -.086, centre), glass);
      for (const x of [-.05, .05]) for (const d of [-1.5, -.5, .5, 1.5]) {
        head(new THREE.PlaneGeometry(.087, .08).rotateX(Math.PI / 2).translate(x, -lens, centre + d * .097), lamps);
      }
      for (let k = 0; k < 5; k++) {
        head(new THREE.BoxGeometry(.183, .014, .017).translate(0, .013, .256 + k * .041), metal);
      }
    }
  };
}

// The signal builder mounts its own gantries on these columns. Keep their
// service access on the pavement side and the origin at the walking level.
export function bundLampColumns(g: CityGeometry, finish: Finish, anchor: Point) {
  const pole = finish('Graphite steel columns', 0x242a30, .38, .46, .15);
  const sleeve = finish('Fluted service sleeves', 0x383e44, .47, .46, .12);
  const hatch = finish('Inspection covers', 0x191f24, .31, .53, .15);
  const fixings = finish('Stainless fasteners', 0x7e8483, .6, .36, .09);
  // Extrude the service channels as a single shell. Separate rails would
  // detach from the upper end of the taper when viewed from below.
  const flutes = new THREE.Shape();
  const groove: Plan = [[-.324, .09], [-.302, .105], [0, .106], [.302, .105], [.324, .09]];
  flutes.setFromPoints(Array.from({ length: 8 }, (_, i) => groove.map(([a, r]) => {
    const theta = i * Math.PI / 4 + a;
    return new THREE.Vector2(r * Math.sin(theta), -r * Math.cos(theta));
  })).flat());

  return (x: number, z: number, slope: number, east: boolean, height: number, tall: boolean, flange = false) => {
    const path = localFace(x - anchor[0], z - anchor[1], Math.atan2(1, slope) + (east ? Math.PI : 0));
    const face: Face = (u, y, out) => path(u, y + (east ? -.38 : -.44), out);
    const add = frame(g, face);
    const end = tall ? height - .6 : height;
    add(turned([[-.12, .116], [2.04, .116], [2.063, .121], [2.105, .121],
      [2.119, tall ? .086 : .095], [end - .087, .068], [end, .065]], 16), pole, [0, 0, 0]);
    if (tall) {
      add(new THREE.ExtrudeGeometry(flutes, { depth: 3.55, bevelEnabled: false })
        .rotateX(-Math.PI / 2), sleeve, [0, 2.106, 0]);
      add(turned([[-.029, .071], [-.015, .11], [.044, .11], [.096, .074]]), sleeve, [0, 5.655, 0]);
      for (const h of [2.215, 5.555]) {
        add(new THREE.CylinderGeometry(.007, .009, .009, 6).rotateX(Math.PI / 2), fixings, [0, h, .106]);
      }
      // The traffic-facing socket is blanked at No. 24. At No. 17 it
      // receives the cantilever for the Jiujiang Road direction sign.
      if (flange) {
        panel(g, face, [.212, .298, .096], [0, 5.315, -.112], pole);
        panel(g, face, [.352, .374, .033], [0, 5.315, -.168], sleeve);
        for (const u of [-.142, .142]) for (const h of [-.149, 0, .149]) {
          add(new THREE.CylinderGeometry(.017, .013, .023, 6).rotateX(-Math.PI / 2),
            hatch, [u, 5.315 + h, -.194]);
        }
      }
    } else {
      add(turned([[-.068, .061], [-.031, .082], [-.01, .082], [.008, .057]]), sleeve, [0, end, 0]);
      add(cap(.057), pole, [0, end + .008, 0]);
    }
    add(casting([[-.059, -.166], [-.033, -.201], [.033, -.201], [.059, -.166],
      [.059, .166], [.033, .201], [-.033, .201], [-.059, .166]], .039, .008),
      hatch, [0, .682, .098]);
    for (const h of [.528, .836]) {
      add(new THREE.CylinderGeometry(.009, .011, .012, 6).rotateX(Math.PI / 2), fixings, [0, h, .146]);
    }
    return face;
  };
}

export function bundAvenueLights(lots: Lot, material: MaterialFactory, _font: Font) {
  const anchor: Point = [-1238, 1560];
  const { g, finish, group } = block('Zhongshan East 1st Road', anchor, lots, material);
  g.group.position.y = 0;
  const column = bundLampColumns(g, finish, anchor);
  const floods = bundFloodlights(g, finish), arms = bundRoadArms(g, finish);
  for (const { x, z, slope, count, arm, stacked, flange } of bundWestLamps) {
    const level = count === 2 ? 4.94 : count === 4 ? 6.61 : 7.63;
    const face = column(x, z, slope, false, arm ? 9.65 : level, arm, flange);
    floods(face, level, count, stacked);
    if (arm) arms(face, 9.65, false);
  }
  for (const { x, z, slope } of bundEastLamps) {
    arms(column(x, z, slope, true, 9.65, true), 9.65, true);
  }
  return group();
}
