import * as THREE from 'three';
import { onFace, roundedPlan, type Face, type Plan } from './space-shanghai-block';
import { bay, both, type Gallery, type Paint } from './space-shanghai-bund01-studio';

// The paired summer programme put contemporary glass on 2F and historic
// single-colour porcelain on 3F. These study pieces were modelled for the
// room, without photographs, borrowed artwork meshes or film projections.
// https://www.shanghai.gov.cn/nw4411/20260721/a6d8f856a7f0422dba7c36ce59cd44cd.html
// https://www.jfdaily.com/sgh/detail?id=4043941
export function plinth(k: Gallery, f: Face, w: number, h: number, d: number) {
  const { m, box } = k;
  box(m.shadow, 0, .051, 0, w - .124, .113, d - .113, f);
  box(m.white, 0, (h + .079) * .5, 0, w, h - .121, d, f);
  box(m.trim, 0, h - .012, 0, w + .004, .024, d + .003, f);
  const x = -.5 * w + .279, z = .5 * d + .009;
  box(m.stone, x, h - .147, z, .291, .139, .024, f);
  for (const [i, width] of [.162,.119,.214,.179].entries()) {
    box(i === 0 ? m.iron : m.nickel, x - .112 + width / 2,
      h - .111 - i * .022, z + .015, width, i === 0 ? .008 : .003, .004, f);
  }
}

export function turnGlass(k: Gallery, f: Face, mat: Paint, x: number, y: number, z: number,
  profile: Plan, segments: number, ribs = 0, lean = 0) {
  const points = profile.map(([r,h]) => new THREE.Vector2(r,h));
  const piece = new THREE.LatheGeometry(points, segments);
  if (ribs || lean) {
    const p = piece.attributes.position;
    const extent = Math.max(...profile.map(([,h]) => h));
    for (let j = 0; j < p.count; j++) {
      const u = p.getX(j), v = p.getZ(j), h = p.getY(j);
      const angle = Math.atan2(u,v);
      const w = 1 + (ribs ? .059 * Math.sin(ribs * angle + h * 3.5) : 0);
      p.setXYZ(j, u * w + lean * (h / extent) ** 2,
        h + (ribs ? .012 * Math.sin(angle * 3) * (h / extent) ** 4 : 0), v * w);
    }
  }
  onFace(k.g, f, piece.translate(x,y,z), mat);
}

function stemware(k: Gallery) {
  const { m } = k;
  const f = k.edge(37.363, 13.669, Math.PI / 2);
  plinth(k, f, 4.107, .753, .821);
  const colours = [m.gold, m.lake, m.mist, m.ink, m.clear];
  for (const [i, colour] of colours.entries()) {
    const x = (i - 2) * .782, y = .753;
    const foot = i === 3 ? .196 : .165;
    const height = [.59,.645,.626,.612,.679][i];
    turnGlass(k, f, colour, x, y, 0, [
      [.004,0], [foot,0], [foot + .014,.011], [foot,.028], [.119,.055], [.068,.115],
      [.043,.175], [.024,.221], [.021,.25],
    ], 20);
    const neck = [m.ink, m.chalk, m.lake, m.gold, m.chalk][i];
    if (i === 1 || i === 4) {
      // Two drawn strands meet again under the bowl.
      for (const s of both) {
        const curve = new THREE.CatmullRomCurve3(bay(9).map(j => new THREE.Vector3(
          x + s * .073 * Math.sin(j * Math.PI / 4), y + .22 + j * (height - .22) / 8,
          s * .041 * Math.cos(j * Math.PI / 4))));
        onFace(k.g, f, new THREE.TubeGeometry(curve, 14, .017, 6, false), neck);
      }
    } else {
      turnGlass(k, f, neck, x, y + .217, 0, [
        [.024,.001], [.058,.026], [.061,.048], [.033,.119], [.029,.179],
        [.067,.234], [.062,.252], [.028,.27], [.023,height - .211],
      ], 16, i === 0 ? 6 : 0);
    }
    for (const [rise, radius] of [[.228, .052], [height - .021,.064]]) {
      turnGlass(k, f, i === 1 ? m.lake : m.chalk, x, y + rise, 0,
        [[.018,-.048], [radius,-.028], [radius + .008,.004], [radius,.036], [.014,.05]], 16);
    }
    const lip = [.23,.213,.184,.188,.241][i], rise = [.447,.389,.414,.431,.398][i];
    turnGlass(k, f, colour, x, y + height, 0, [
      [.014,0], [.069,.017], [.106,.047], [.132,.102], [.135,.211],
      [lip - .035,rise - .051], [lip,rise], [lip - .006,rise + .008],
      [lip - .023,rise - .004], [.123,.219], [.114,.119], [.096,.072], [.019,.024],
    ], 24, i === 1 ? 5 : 0, (2 - i) * .019);
  }
}

// Thirty small vessels sit on individual metal cantilevers rather than a
// continuous shelf. Each one has a hollow mouth, raised foot and fine stem.
function collection(k: Gallery) {
  const { box, m } = k, f = k.edge(26.115, 18.553, -Math.PI / 2);
  for (const row of bay(3)) for (const col of bay(10)) {
    const x = (col - 4.5) * .401, y = .721 + row * .633;
    box(m.nickel, x, y, .177, .358, .026, .364, f);
    box(m.walnut, x, y - .059, .024, .233, .129, .047, f);
    const w = .068 + .025 * Math.sin(1.717 * (row * 10 + col)), h = .298 + .049 * Math.cos(col + row * 1.75);
    turnGlass(k, f, m.clear, x, y + .013, .197, [
      [.007,0], [.086,0], [.081,.021], [.019,.042], [.014,.119],
      [w,.172], [w * 1.14,h - .041], [w,h],
    ], 9);
    turnGlass(k, f, col % 5 === 1 ? m.gold : m.chalk, x, y + .013, .197,
      [[w + .003,h - .007], [w + .002,h + .003], [w - .009,h + .003]], 9);
  }
  box(m.stone, 2.312, 1.287, .021, .244, .164, .025, f);
  for (const i of bay(4)) box(m.iron, 2.307, 1.324 - i * .024, .038, i ? .158 : .099, .004, .006, f);
}

function colouredStack(k: Gallery) {
  const { g, m } = k, x = 28.91, z = 31.517;
  const colours = [m.clay, m.ink, m.gold, m.lake, m.chalk, m.ink, m.clay, m.mist, m.gold];
  const f = k.edge(x, z, .109);
  plinth(k, f, 1.771, .242, 1.463);
  for (const [i, colour] of colours.entries()) {
    const skew = Math.sin(i * .937);
    const shape = roundedPlan(k.edge(x + .087 * skew, z, .141 + .082 * skew), .652, .397, 10, 20);
    const y = k.frame(0, .242 + .247 * i, 0)[1];
    g.extrude({points: shape}, y, .243, colour);
    const lip = roundedPlan(k.edge(x + .087 * skew, z, .141 + .082 * skew), .633, .369, 10, 20);
    g.extrude({points: lip}, y + .239, .009, m.chalk);
  }
}

// A sheet of gathered, folded colour is an abstract study. Its alternating
// fins sit on a continuous base and crown, leaving the aisle free on all sides.
function gathering(k: Gallery) {
  const { m, box } = k;
  const f = k.edge(5.235, 13.811, .174);
  plinth(k, f, 1.738, .781, 1.181);
  box(m.walnut, 0, .797, 0, 1.28, .044, .716, f);
  for (let i = 0; i < 41; i++) {
    const x = (i - 20) * .032;
    const z = .116 * Math.sin(i * .31);
    const h = .667 + .532 * Math.cos(x * 2.98) + .148 * Math.sin(i * .47);
    const a = f(x * .841,.818,z);
    const b = f(x, .818 + h, z + .128 * Math.sin(i * .153));
    k.g.beam(a, b, .024, i % 5 === 0 ? m.gold : m.clay, .148);
    k.g.beam([b[0],b[1] - .012,b[2]], [b[0],b[1] + .012,b[2]], .015, m.chalk, .028);
  }
}

function spectrum(k: Gallery, f: Face, w: number) {
  const { m, box } = k;
  // Independent plates carry a gradation of frit colours over a solid
  // backing. Front and side strips use different finishes at grazing angles.
  box(m.trim, 0, 1.761, .041, w + .237, 2.083, .074, f);
  const colours = [m.ink,m.lake,m.mist,m.gold,m.clay,m.chalk];
  for (let i = 0; i < 37; ++i) {
    const x = (i - 18) * w / 37, width = .9 * w / 37;
    const y = 1.717 + .173 * Math.cos(i * .451);
    const h = 1.11 + .311 * Math.sin(i * .719);
    const d = .132 + .041 * Math.cos(i * .336);
    box(colours[Math.floor(i / 6) % 6], x, y, d, width, h, d, f);
    box(m.chalk, x + width * .366, y, d * 1.5 + .003, width * .092, h - .014, .01, f);
  }
}

function foldedPanels(k: Gallery) {
  const { m, box, pane } = k;
  for (const [x, z, angle] of [[13.572, 29.532, .073],[7.027, 27.54, -.107],[31.434, 3.374, 1.41]]) {
    const f = k.edge(x, z, angle);
    plinth(k, f, 2.147, .512, .884);
    for (let j = 0; j < 9; ++j) {
      const tx = (j - 4) * .193, tz = .113 * Math.sin(j);
      const h = 1.084 + .39 * Math.cos(j * .72);
      box(m.nickel, tx, .541, tz, .134, .072, .244, f);
      const plane: Face = (u, y, d = 0) => f(tx + u * .803 - d * .596, y, tz + u * .596 + d * .803);
      pane(m.clear, plane, 0, .543 + h / 2, 0, .294, h);
      const colour = [m.lake,m.clay,m.ink,m.gold][j % 4];
      for (const side of both) box(colour, side * .144, .544 + h / 2, 0, .016, h, .015, plane);
      box(colour, 0, .546 + h, 0, .303, .019, .021, plane);
      box(colour, 0, .737 + h * .29, 0, .29, .112, .026, plane);
    }
  }
}

export function summerGlass(k: Gallery) {
  stemware(k);
  collection(k);
  gathering(k);
  colouredStack(k);
  foldedPanels(k);
  spectrum(k, k.edge(19.364, 27.843, 0), 4.057);
  spectrum(k, k.edge(10.052, 24.164, Math.PI / 2), 2.849);
  spectrum(k, k.edge(29.079, 5.747, -Math.PI / 2), 3.424);
}
