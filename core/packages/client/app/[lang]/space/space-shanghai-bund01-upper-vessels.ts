import * as THREE from 'three';
import { onFace, ribbon, type Face, type Plan } from './space-shanghai-block';
import { bay, type Gallery, type Paint } from './space-shanghai-bund01-studio';
import { turnGlass } from './space-shanghai-bund01-glass';

// Profiles are in metres. The opening and base rings are never collapsed
// into zero-radius rows. The museum illustrations give us silhouette ratios,
// not accurate dimensions or the exhibition vitrines' measured scale.
// https://www.jfdaily.com/sgh/detail?id=4026733
export type Vessel = 'celadon' | 'pomegranate' | 'gourd' | 'gilt' | 'turquoise' |
  'yellow' | 'red' | 'bowl' | 'plate' | 'bottle' | 'jar';

function threeHandles(k: Gallery, f: Face, glaze: Paint) {
  // Yongzheng celadon three-handled zun. Three attachment loops rise from
  // the shoulder on radial, vertical planes. The outer lip turns back in.
  turnGlass(k, f, glaze, 0, 0, 0, [
    [.004,.007],[.081,.007],[.083,.001],[.091,.001],[.093,.005],[.088,.014],
    [.117,.026],[.139,.042],[.147,.057],[.147,.068],[.144,.076],
    [.139,.092],[.122,.115],[.091,.146],[.057,.173],[.043,.187],
    [.041,.198],[.046,.207],[.057,.212],[.057,.217],[.052,.219],
    [.047,.215],[.037,.205],[.036,.188],[.055,.168],
  ], 24);
  for (const t of bay(3)) {
    const ring = new THREE.TorusGeometry(.0114,.0049,6,12).rotateY(Math.PI / 2);
    ring.translate(0,.163,.079).rotateY(t * Math.PI * 2 / 3);
    onFace(k.g, f, ring, glaze);
  }
}

function lobed(k: Gallery, f: Face, mat: Paint, path: Plan, n: number, petals: number,
  adjust: (rise: number) => [number, number]) {
  const piece = new THREE.LatheGeometry(path.map(v => new THREE.Vector2(...v)), n);
  const p = piece.attributes.position;
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
    const [dr, dy] = adjust(y);
    const phase = Math.cos(petals * Math.atan2(x,z));
    p.setXYZ(j, x * (1 + dr * phase), y + dy * phase, z * (1 + dr * phase));
  }
  onFace(k.g, f, piece, mat);
}

function gourd(k: Gallery, f: Face) {
  // The lower and upper bulbs both have a softly trefoil section. It is
  // most pronounced at the upper shoulder where the three spouts separate.
  const { ink, chalk } = k.m;
  const path: Plan = [
    [.006,0],[.044,0],[.059,.005],[.078,.021],[.091,.044],
    [.097,.071],[.095,.094],[.089,.115],[.081,.128],[.065,.139],
    [.051,.146],[.047,.152],[.048,.168],[.06,.183],[.067,.201],
    [.069,.223],[.066,.241],[.06,.258],[.051,.27],[.047,.28],
    [.04,.286],[.017,.29],[.002,.292],
  ];
  lobed(k, f, ink, path, 30, 3, h => [.023 + .129 * Math.max(0,(h - .219) / .073), 0]);
  for (const j of bay(3)) {
    const a = 2 * j * Math.PI / 3;
    const x = .026 * Math.sin(a), z = .026 * Math.cos(a);
    const neck: Face = (u,y,v = 0) => f(x + u, y, z + v);
    turnGlass(k, neck, ink, 0,0,0, [
      [.032,.249],[.028,.263],[.022,.275],[.018,.288],[.016,.303],
      [.015,.336],[.014,.339],[.011,.337],[.011,.302],[.009,.284],
    ], 15);
    turnGlass(k, neck, chalk, 0,0,0, [[.015,.336],[.0145,.34],[.011,.34],[.01,.337]], 15);
  }
}

function pomegranate(k: Gallery, f: Face) {
  const { chalk } = k.m;
  const profile: Plan = [
    [.004,.001],[.043,0],[.06,.008],[.076,.024],[.087,.043],[.093,.064],
    [.094,.085],[.091,.106],[.081,.127],[.065,.143],[.044,.153],
    [.033,.161],[.029,.178],[.03,.192],[.035,.202],[.046,.207],
    [.045,.212],[.037,.212],[.028,.201],[.025,.186],[.026,.162],
  ];
  lobed(k,f,chalk,profile,30,5,h => {
    const rim = Math.max(0,(h - .192) / .02);
    return [.085 * rim,.0035 * rim];
  });
  // Etched lines on the most visible part of the shoulder indicate the
  // crackle glaze. Bend the branches around the same curved section.
  const trace = ceramicLine(k,f,profile,30,k.m.shadow);
  for (const col of bay(18)) for (const row of bay(7)) {
    const node = (j: number, i: number) => {
      const u = j % 18, t = 2 * Math.PI * j / 18 + .086 * Math.sin(u * 1.17 + i * 2.27);
      const h = .028 + .016 * i + .0046 * Math.cos(u * 1.72 + i * 1.8);
      return [t,h] as const;
    };
    const a = node(col,row);
    const destinations = (col + row) % 2 ? [node(col,row + 1)] : [node(col,row + 1),node(col + 1,row)];
    for (const [t,h] of destinations) {
      const n = Math.abs(t - a[0]) > .239 ? 4 : 2;
      trace(bay(n + 1).map(j => [
        a[0] + (t - a[0]) * j / n,
        a[1] + (h - a[1]) * j / n + .001 * Math.sin(j * Math.PI / n) * Math.cos(row + col),
      ]),.00031,.00013);
    }
  }
}

function alongProfile(path: Plan, h: number) {
  for (let j = 1; j < path.length; j++) {
    const [a,lo] = path[j - 1], [b,hi] = path[j];
    if (h >= lo && h < hi) return a + (b - a) * (h - lo) / (hi - lo);
  }
  throw Error('Ornament outside ceramic profile');
}

// Raised ornament follows the polygonal wall at its actual radius. Two
// narrow strips meet on a ridge so side lighting can reveal the relief.
function ceramicLine(k: Gallery, f: Face, profile: Plan, segments: number, mat: Paint) {
  const half = Math.PI / segments;
  const surface = (t: number, h: number, lift: number) => {
    const sector = t / (2 * half), local = 2 * half * (sector - Math.floor(sector) - .5);
    const r = alongProfile(profile,h) * Math.cos(half) / Math.cos(local) + lift + .00042;
    return f(r * Math.sin(t),h,r * Math.cos(t));
  };
  return (points: Plan, width: number, height: number) => {
    const strip = (side: number) => points.map(([t,h], j) => {
      const a = points[Math.max(0,j - 1)], b = points[Math.min(points.length - 1,j + 1)];
      const r = alongProfile(profile,h), dx = (b[0] - a[0]) * r, dy = b[1] - a[1];
      const factor = side * width / Math.hypot(dx,dy);
      return surface(t - dy * factor / r, h + dx * factor, side ? 0 : height);
    });
    const ridge = strip(0);
    ribbon(k.g,strip(1),ridge,mat);
    ribbon(k.g,ridge,strip(-1),mat);
  };
}

function turquoise(k: Gallery, f: Face) {
  const profile: Plan = [
    [.005,0],[.067,0],[.069,.008],[.07,.024],[.076,.043],[.091,.063],
    [.11,.092],[.124,.122],[.128,.152],[.129,.18],[.122,.204],[.107,.223],
    [.088,.236],[.059,.247],[.047,.254],[.04,.265],[.038,.297],[.041,.309],
    [.06,.311],[.063,.32],[.059,.328],[.033,.326],[.031,.317],[.032,.287],
  ];
  lobed(k,f,k.m.lake,profile,32,8,h => [h > .305 ? .043 : 0, h > .305 ? .0017 : 0]);
  // Shallow raised rosettes run around the belly. Each stroke follows the
  // vessel wall, including the widening from lower shoulder to equator.
  const trace = ceramicLine(k,f,profile,32,k.m.lake);
  for (const i of bay(6)) {
    const axis = i * Math.PI / 3;
    const loop = (n: number, offset: number, h: number, count: number) => {
      trace(bay(n + 1).map(j => {
        const phi = 2 * Math.PI * j / n;
        const r = offset * (1 + .254 * Math.cos(phi * count));
        const t = axis + r * Math.cos(phi) / .124, y = h + r * Math.sin(phi);
        return [t,y];
      }),.00192,.0027);
    };
    loop(48,.032,.153,8);
    loop(24,.014,.153,6);
    for (const side of [-1,1]) {
      trace(bay(27).map(j => {
        const phi = j * Math.PI * 2.75 / 26, r = 1 - j / 31;
        return [axis + side * (.312 - .294 * r * Math.cos(phi)), .208 + .025 * r * Math.sin(phi)];
      }),.0021,.0028);
      trace(bay(22).map(j => {
        const phi = j * Math.PI * 2.19 / 21, r = 1 - j / 26;
        return [axis + side * (.33 - .291 * r * Math.cos(phi)), .096 - .019 * r * Math.sin(phi)];
      }),.0021,.0024);
    }
  }
  for (const i of bay(30)) {
    const axis = i * Math.PI / 15;
    trace(bay(11).map(j => {
      const phi = j * Math.PI / 10;
      return [axis + .073 * Math.cos(phi),.008 + .029 * Math.sin(phi)];
    }),.0012,.0016);
  }
}

export function vessel(k: Gallery, f: Face, kind: Vessel, glaze?: Paint) {
  const { m } = k;
  const turn = (mat: Paint, path: Plan, n = 18) => turnGlass(k, f, mat, 0, 0, 0, path, n);
  const cap = (mat: Paint, r: number, y: number, n: number) => {
    const centre = new THREE.CircleGeometry(r,n,-Math.PI / 2);
    onFace(k.g,f,centre.rotateX(-Math.PI / 2).translate(0,y,0),mat);
  };
  switch (kind) {
    case 'celadon': return threeHandles(k,f,m.mist);
    case 'gourd': return gourd(k,f);
    case 'turquoise': return turquoise(k,f);
    case 'pomegranate': return pomegranate(k,f);
    case 'gilt':
      cap(m.chalk,.002,.027,24);
      turn(m.brass, [
        [.004,.005],[.052,.004],[.054,0],[.06,0],[.062,.023],[.086,.031],
        [.109,.042],[.127,.056],[.137,.071],[.143,.093],[.143,.095],[.138,.095],
      ],24);
      return turn(m.chalk, [
        [.138,.095],[.134,.079],[.124,.062],[.104,.046],[.085,.036],[.059,.029],[.002,.027],
      ],24);
    case 'yellow':
      return turn(m.gold, [
        [.003,.003],[.063,.003],[.071,0],[.076,.003],[.076,.016],[.067,.021],
        [.061,.029],[.059,.069],[.069,.082],[.08,.105],[.082,.124],[.077,.142],
        [.059,.159],[.06,.183],[.065,.215],[.077,.252],[.091,.272],[.109,.286],
        [.124,.292],[.124,.295],[.113,.295],[.097,.286],[.081,.267],[.064,.223],[.053,.178],[.054,.159],
      ],22);
    case 'red':
      cap(m.clay,.005,.018,40);
      turn(m.clay, [
        [.002,.004],[.081,.004],[.085,0],[.091,.002],[.093,.016],[.113,.023],
        [.127,.033],[.139,.049],[.149,.06],[.146,.061],[.131,.046],[.117,.032],
        [.102,.024],[.081,.019],[.005,.018],
      ],40);
      return turn(m.chalk, [[.149,.06],[.15,.062],[.147,.063],[.146,.061]],40);
    case 'bottle':
      return turn(glaze ?? m.ink, [
        [.002,0],[.047,0],[.058,.007],[.073,.037],[.074,.076],[.062,.104],
        [.026,.137],[.019,.151],[.018,.268],[.022,.277],[.014,.277],[.013,.245],
      ],15);
    case 'plate':
      cap(glaze ?? m.mist,.003,.017,16);
      return turn(glaze ?? m.mist, [
        [.003,.001],[.089,0],[.091,.013],[.125,.019],[.147,.037],[.148,.042],
        [.14,.042],[.115,.024],[.089,.019],[.003,.017],
      ],16);
    case 'bowl':
      cap(glaze ?? m.clay,.001,.021,16);
      return turn(glaze ?? m.clay, [
        [.005,0],[.046,0],[.049,.012],[.066,.027],[.078,.044],[.091,.081],
        [.085,.081],[.073,.046],[.057,.026],[.001,.021],
      ],16);
    case 'jar':
      return turn(glaze ?? m.lake, [
        [.005,.001],[.062,0],[.072,.023],[.087,.063],[.097,.117],[.096,.156],
        [.086,.178],[.057,.201],[.054,.219],[.058,.231],[.05,.232],[.048,.211],
      ],16);
  }
}
