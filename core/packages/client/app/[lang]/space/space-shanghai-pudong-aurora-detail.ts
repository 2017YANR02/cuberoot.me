import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, onFace, panel, ribbon, type Face, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Same OSM arc and local datum as waterfront.aurora and the exported shell.
const radius = 39.66;
const angle = (u: number) => 3.2685 - u / radius;
const river: Face = (u, y, out = 0) => [
  15.60435 + (radius + out) * Math.cos(angle(u)), y,
  3.73979 + (radius + out) * Math.sin(angle(u)),
];

// The stone podium and Roman columns are visible below the river glazing.
// https://www.bangonglouchuzu.com/lujiazui/99.html
// https://bkso.baidu.com/item/震旦国际大楼/0
// Use the arc fitted in waterfront.aurora and the bay axes in auroraBase.
// The moulding sections are estimates fitted to the existing shaft diameters,
// metal collars and projecting string courses, in metres.
export const auroraDetail: ShanghaiSite = {
  key: 'auroraPodiumStonework',
  ways: [],
  requires: [164970992, 520990198, 520990199, 520990200],
  build(lots, material) {
    const { g, finish, group } = block('Aurora Plaza river colonnade', [-365.25, 1875.75], lots, material);
    const stone = finish('cut stone', 0xd9ba93, .09, .71, .19);
    const pitch = 5.22;

    // The three northern bays meet the raised entrance and circular canopy.
    // Stop at the next pier. Sweep closed sections over the eight exposed bays
    // so both returns are solid even when viewed from the riverside path.
    function course(section: Point[]) {
      const shape = new THREE.Shape(section.map(([out, y]) => new THREE.Vector2(-out, y)));
      const mould = new THREE.ExtrudeGeometry(shape, { depth: 8 * pitch, steps: 24, bevelEnabled: false });
      onFace(g, river, mould.rotateY(Math.PI / 2).translate(-2.5 * pitch, 0, 0), stone);
    }
    course([
      [1.62, 3.23], [2.15, 3.23], [2.21, 3.28], [2.21, 3.37],
      [2.32, 3.47], [2.41, 3.47], [2.41, 3.57], [1.62, 3.57],
    ]);
    course([
      [1.62, 9.42], [2.16, 9.42], [2.28, 9.51], [2.28, 9.61],
      [2.54, 9.76], [2.61, 9.76], [2.61, 9.89], [1.62, 9.89],
    ]);

    // Bell and foot turn back inside the original taper at one end and the
    // champagne collar at the other. Retain the narrow exposed metal rings.
    for (let j = -2; j <= 4; j += 2) {
      const u = (j + .5) * pitch;
      const centre = river(u, 0, 2.21);
      const tangent = localFace(centre[0], centre[2], angle(u) - Math.PI / 2);
      const turned = (section: Point[]) => {
        const profile = section.map(([r, y]) => new THREE.Vector2(r, y));
        const ring = new THREE.LatheGeometry(profile, 16);
        ring.normalizeNormals();
        g.add(ring, stone, centre);
      };
      panel(g, tangent, [1.16, .16, 1.11], [0, 3.64, -.02], stone);
      turned([
        [.46, 3.89], [.49, 3.94], [.49, 3.99], [.45, 4.04],
        [.435, 4.13], [.46, 4.17], [.45, 4.21], [.39, 4.23],
      ]);
      turned([
        [.31, 8.32], [.38, 8.34], [.39, 8.39], [.36, 8.43],
        [.38, 8.53], [.48, 8.66], [.49, 8.73],
      ]);
      panel(g, tangent, [1.19, .18, 1.12], [0, 8.985, -.02], stone);
      panel(g, tangent, [1.04, .49, .65], [0, 9.302, -.085], stone);
    }
    return group();
  },
};

// Street view and the museum's river elevation:
// https://www.sothebys.com/zh-hant/museums/aurora-museum
// https://www.pdzdgjdl.cn/index.html
// https://www.bangonglouchuzu.com/lujiazui/99.html
// https://k.sina.cn/article_5044281310_12ca99fde0200088lt.html
// Section depths and colours are photographic estimates. The plaza, media
// screen, opal glazing, five-light windows and arch openings stay in the GLB.
export const auroraFacadeDetail: ShanghaiSite = {
  key: 'auroraFacadeDetail',
  ways: [],
  requires: auroraDetail.requires,
  build(lots, material) {
    const { g, finish, group } = block('Aurora Plaza facade details', [-365.25, 1875.75], lots, material);
    // The backing hides the rooms at these bands, but the neighbouring
    // skyline should continue through them as it does on the gold panes.
    const silver = architecturalGlass(finish('silver backing', 0xb2cce1, .42, .19, .015));
    silver.transparent = false;
    silver.depthWrite = true;
    silver.side = THREE.FrontSide;
    const bronze = finish('bronze caps', 0xb48d58, .39, .35, .092);
    const stone = heritageFinish(finish('honed granite', 0xccaa81, .07, .68, .065), 'trim');
    const glass = architecturalGlass(finish('guard glass', 0x89afbe, .16, .18, .001));
    glass.forceSinglePass = true;
    // At the 35 mm cruise near plane, a distant glass pane, spandrel and
    // cap can quantise to the same depth. Keep that order without pushing
    // the components any further out from the facade.
    silver.polygonOffset = bronze.polygonOffset = true;
    silver.polygonOffsetUnits = -1;
    bronze.polygonOffsetUnits = -2;

    // The pale blue spandrel occupies about 24% of each 4.1 m storey in
    // the road photograph. Use the existing transom as one of four joints.
    // The ribs continue over the folded edges but stop below the LED wall.
    const half = 1.461 * radius / 2;
    const arc = (y: number, d: number) => Array.from({ length: 21 }, (_, i) =>
      river((half - .19) * (i / 10 - 1), y, d));
    for (let floor = 0; floor < 15; floor++) {
      const y = 11.6 + floor * 4.1;
      const sill = arc(y + 2.06, .131), head = arc(y + 3.05, .138);
      ribbon(g, arc(y + 3.09, -.018), head, bronze);
      ribbon(g, head, sill, silver);
      ribbon(g, sill, arc(y + 2.02, -.018), bronze);
      ribbon(g, arc(y + 1.05, .097), arc(y + 1, .097), bronze);
    }
    for (let j = -19; j <= 19; j++)
      panel(g, river, [.052, 60.52, .216], [half * j / 20, 41.88, .082], bronze);

    // Seat the clear panels behind the existing 30 handrail segments.
    // The flutes wrap only the exposed fronts of the original tapered piers.
    const rail = (y: number) => Array.from({ length: 31 }, (_, i) => river(i * 58 / 30 - 29, y, 2.22));
    ribbon(g, rail(10.774), rail(10.174), glass);
    for (let j = -5; j <= 5; j++) {
      const u = j * 5.43, [x, , z] = river(u, 0, -.29);
      const pier = localFace(x, z, angle(u) - Math.PI / 2);
      const flutes = (y: number, r: number) => Array.from({ length: 17 }, (_, k) => {
        const t = (k - 8) * Math.PI / 16;
        const d = r + (k === 0 || k === 16 ? -.023 : k % 2 ? .036 : .007);
        return pier(d * Math.sin(t), y, d * Math.cos(t));
      });
      ribbon(g, flutes(11.433, .4), flutes(10.168, .43), silver);
    }

    // Use the north wing's own grid. The outer stone line is 17 m from
    // its centre and the opal box steps back by 2.04 m from this line.
    const plan = localFace(-8.75, -46.75, -28 * Math.PI / 180);
    const museum: Face = (u, y, d = 0) => plan(-17 - d, y, u);
    function cornice(section: Point[], start: number, end: number) {
      const profile = new THREE.Shape(section.map(([d, y]) => new THREE.Vector2(-d, y)));
      const part = new THREE.ExtrudeGeometry(profile, { depth: end - start, bevelEnabled: false });
      onFace(g, museum, part.rotateY(Math.PI / 2).translate(start, 0, 0), stone);
    }
    cornice([[-.07, 8.89], [.21, 8.89], [.34, 9.04], [.34, 9.22],
      [.47, 9.27], [.47, 9.33], [-.07, 9.33]], -16, 10.65);
    cornice([[-.09, 9.76], [.28, 9.76], [.29, 9.84], [.54, 10.01],
      [.73, 10.07], [.73, 10.22], [-.09, 10.22]], -16, 10.65);
    panel(g, museum, [26.65, .159, .27], [-2.675, 10.376, .571], bronze);

    // Half-round engaged columns between the segmental windows, with
    // stepped plinths and flared capitals tucked into the projecting course.
    const profile = [[.39, 3.61], [.39, 3.69], [.345, 3.74], [.354, 3.8], [.32, 3.86],
      [.291, 8.48], [.326, 8.51], [.326, 8.58], [.293, 8.61], [.362, 8.74],
      [.419, 8.79], [.419, 8.89]].map(([r, y]) => new THREE.Vector2(r, y));
    for (const u of [-9.6, -3.2, 3.2, 9.6]) {
      panel(g, museum, [.94, .24, .49], [u, 3.545, .205], stone);
      panel(g, museum, [.94, .122, .51], [u, 8.879, .211], stone);
      const shaft = new THREE.LatheGeometry(profile, 8, -Math.PI / 2, Math.PI);
      // heritageFinish reads the signed offset from a grazing light in
      // the UVs. Keep the wash local to the stone, away from the long lights.
      const p = shaft.getAttribute('position'), uv = shaft.getAttribute('uv');
      for (let i = 0; i < p.count; i++)
        uv.setXY(i, 256 + p.getX(i) * 1.14, 255.37 - (p.getY(i) - 3.61) * .61);
      onFace(g, museum, shaft.translate(u, 0, .01), stone);
    }
    // Circular rebates follow the same chord and rise as archedBay.
    function arch(halfWidth: number, crown: number, rise: number) {
      const r = (halfWidth ** 2 + rise ** 2) / (2 * rise);
      return { r, centre: crown - r, sweep: Math.asin(halfWidth / r) };
    }
    const bay = arch(1.48, 8.75, .39);
    for (const u of [-6.4, 0, 6.4]) {
      for (const sign of [-1, 1]) {
        panel(g, museum, [.058, 4.39, .13], [u + sign * 1.497, 6.165, .151], bronze);
        const a = Math.PI / 2 + (sign < 0 ? -bay.sweep : .046), b = a + bay.sweep - .046;
        const rim = new THREE.Shape();
        rim.absarc(0, 0, bay.r + .046, a, b, false);
        rim.absarc(0, 0, bay.r - .012, b, a, true);
        rim.closePath();
        onFace(g, museum, new THREE.ExtrudeGeometry(rim, { depth: .061, bevelEnabled: false, curveSegments: 3 })
          .translate(u, bay.centre, .155), bronze);
      }
      for (let i = -2; i <= 2; i++)
        panel(g, museum, [.065, 2.21, .117], [u + i * .54, 1.62, .173], bronze);
      for (const y of [.529, 2.163, 2.698])
        panel(g, museum, [2.24, .074, .144], [u, y, .185], bronze);
      panel(g, museum, [2.61, .15, .61], [u, .45, .175], stone);
    }

    // The curved transom over the shared entry has separate stone voussoirs.
    // Seat them on the existing arch and bring the central key forward.
    const entry = localFace(-18.1, -23.64, 1.16);
    const door = arch(4.81, 12.82, 1.85);
    const step = 2 * door.sweep / 15;
    for (let j = -7; j <= 7; j++) {
      const a = j * step;
      const wedge = new THREE.Shape([[-1, .12], [1, .12], [1, .65], [-1, .65]].map(([side, inset]) => {
        const t = a + side * (step / 2 - .0017);
        return new THREE.Vector2((door.r + inset) * Math.sin(t), door.centre + (door.r + inset) * Math.cos(t));
      }));
      const part = new THREE.ExtrudeGeometry(wedge, { depth: j ? .37 : .45, bevelEnabled: false });
      onFace(g, entry, part.translate(0, 0, -.04), stone);
    }

    // Terminate the pressure plates at the cafe and gallery lights.
    // Keep both caps behind the existing outer gaskets (d = -1.645)
    // so the edges stay clear even when seen obliquely from the cafe.
    for (let j = 0; j <= 5; j++) {
      const u = -8.055 + 3.93 * j;
      for (const [a, b] of [[13.66, 17.11], [18.99, 21.21], [23.09, 35.74]])
        panel(g, museum, [.049, b - a, .108], [u, (a + b) / 2, -2.012], silver);
    }
    for (const y of [18.05, 22.15]) {
      panel(g, museum, [19.78, .085, .40], [1.77, y + .979, -1.877], bronze);
      panel(g, museum, [19.78, .103, .43], [1.77, y - .989, -1.872], silver);
    }
    return group();
  },
};
