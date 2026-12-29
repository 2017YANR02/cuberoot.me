import * as THREE from 'three';
import { between, block, front, length, localFace, offsetPoint, onFace, panel, planPoint, wall, type Face, type Plan } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { gardenTexture } from './space-shanghai-map-garden-finish';
import plan from './space-shanghai-map-plan.json';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// MAP describes the floor-supported upper panes as 134 mm thick, with
// seven plies and a 20 mm cavity. The ply split and metalwork are estimates.
// https://www.trueart.com/news/483774.html
// https://tempering.northglass.com/newsInfo/174.html
const [north, south] = plan.outline as Plan;
const river = front(south, north);
const outer = .034; // Original glassHalls optical surface.
const pitch = 3;
const halfWidth = 26.51; // Clear of the end piers at +/-26.514 m.

// Cross-section of the sill, in outward distance and height above the slab.
// The sloping flashing turns down beyond the existing 317.5 mm stone lip.
const sill = new THREE.Shape([
  [-.161, .012], [-.161, .057], [-.121, .057], [-.121, .043],
  [.056, .043], [.056, .082], [.079, .082], [.104, .064],
  [.349, .023], [.349, -.031], [.328, -.031], [.328, .005],
].map(([out, y]) => new THREE.Vector2(-out, y)));

export const mapDetail: ShanghaiSite = {
  key: 'museumMirrorGlazing',
  ways: [],
  requires: [803292747],
  build(lots, material) {
    const { g, finish, group } = block('MAP mirror hall glazing edges', [-680, 1464], lots, material);
    const alloy = finish('satin channels', 0x9fa4a6, .544, .274, .144);
    const rubber = finish('compression seals', 0x222327, .24, .518, .034);
    const edge = finish('polished glass edges', 0x659090, .28, .183, .063);

    for (const [base, head] of [[6.7, 12.7], [13.8, 25.8]]) {
      // Keep the existing panes, vertical seals, floor plates and mirror.
      // A continuous dark liner remains visible through the flashing joints.
      panel(g, river, [2 * halfWidth, .056, .17], [0, base + .061, -.03], rubber);
      panel(g, river, [2 * halfWidth, .044, .18], [0, head - .081, -.029], rubber);
      for (let bay = -9; bay < 9; bay++) {
        const a = Math.max(-halfWidth, bay * pitch) + .006;
        const b = Math.min(halfWidth, (bay + 1) * pitch) - .006;
        const flashing = new THREE.ExtrudeGeometry(sill, { depth: b - a, bevelEnabled: false });
        onFace(g, river, flashing.rotateY(Math.PI / 2).translate(a, base, 0), alloy);
        panel(g, river, [b - a, .091, .251], [(a + b) / 2, head - .036, -.033], alloy);
      }
      // Recess each polished edge into the sides of the original 21 mm
      // joint. No second transparent sheet across either hall. For 2F the
      // build-up is unknown, so follow the existing 132 mm seal in one piece.
      const upper = base === 13.8;
      const layers = upper ? 7 : 1;
      const ply = upper ? (.134 - .020) / layers : .132;
      for (let joint = -8; joint <= 8; joint++) {
        for (const side of [-1, 1]) {
          const point = (u: number, d: number) => planPoint(river, joint * pitch + side * u, d);
          for (let i = 0; i < layers; i++) {
            const d = outer - i * ply - (i >= 3 ? .020 : 0);
            const cut = [point(.010, d - ply), point(.014, d - ply + .002),
              point(.014, d - .002), point(.010, d)];
            wall(g, side > 0 ? cut : cut.reverse(), base + .087, head - .101, edge, undefined, false);
          }
        }
      }
    }
    return group();
  },
};

// Photograph 001, Chen Hao, and the installed LED wall at night:
// https://www.gooood.cn/museum-of-art-pudong-map-by-ateliers-jean-nouvel.htm
// https://www.lcjh.com/news_view-684.html
// The original floor, seven-ply glass, suspended lights, mirror and animated
// screen remain in place. Fit the channels into the gaps in glassHalls.
function mirrorHallFittings(steel: Members, dark: Members) {
  for (const [floor, ceiling] of [[6.7, 12.7], [13.8, 25.8]]) {
    // The existing lower retainer stops at d=-.161. The floor joints
    // finish .0375 m above the datum and run underneath this linear grille.
    const grille = (u: number, d: number) => river(u, floor + .041, d);
    dark.quad(grille(-26.53, -.384), grille(-26.53, -.169),
      grille(26.53, -.169), grille(26.53, -.384));
    for (let i = 0; i < 7; i++) {
      const d = -.375 + .033 * i;
      steel.strut(river(-26.53, floor + .047, d), river(26.53, floor + .047, d), .013, 4, .017);
    }
    // A second pair of tracks with short hangers in front of the mirror.
    // Keep clear of the last row of downlights and their reflected images.
    const track = (u: number, drop: number) => river(u, ceiling - drop, -4.946);
    for (const drop of [.204, .468])
      dark.strut(track(-26.53, drop), track(26.53, drop), .048, 4, .043);
    for (let j = -17; j <= 17; j++) {
      const u = j * pitch / 2;
      dark.strut(track(u, .118), track(u, .472), .028);
      if (j % 2 === 0)
        steel.strut(river(u, ceiling - .227, -4.996), river(u, ceiling - .227, -4.896), .074);
    }
  }
}

// West elevation and the clipped planting on the river walk:
// https://www.sohu.com/a/481293046_120244154
// https://prtimes.jp/main/html/rd/p/000000110.000061598.html
// Offset the existing inner handrail, quays.rails[123] stations 3–7,
// from [-266,1086] to MAP's local [-680,1464] frame. Only include the
// central stretch backed by quays.decks[19]. The public cycleway, outer
// rail, river landing and flower garden all have their own geometry.
const innerRail: Plan = [
  [-86.029, -22.470], [-87.796, -3.520], [-87.504, 5.843],
  [-86.720, 14.565], [-85.251, 23.178],
];

function railSection(path: Plan, i: number): Face {
  const a = path[i - 1], b = path[i], w = length(a, b);
  const c = offsetPoint(path, i - 1, 1), e = offsetPoint(path, i, 1);
  return (u, y, d = 0) => {
    const p = between(a, b, u / w);
    const q = between(c, e, u / w);
    return [p[0] + d * (q[0] - p[0]), y, p[1] + d * (q[1] - p[1])];
  };
}

function quayCoping(site: ReturnType<typeof block>) {
  const stone = site.finish('quay granite', 0xe0dfd9, .044, .76, .069);
  // The warm line in the evening view is a down-facing recess. Model
  // its falloff on the coping only, with no dynamic lights over the path.
  const compile = stone.onBeforeCompile;
  stone.customProgramCacheKey = () => 'map-quay-wash-v1';
  stone.onBeforeCompile = (shader, renderer) => {
    compile.call(stone, shader, renderer);
    const declaration = 'varying vec2 mapLedge;\n';
    shader.vertexShader = declaration + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nmapLedge=vec2(position.y,-normal.x);');
    shader.fragmentShader = declaration + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float spill = smoothstep(.71,.93,mapLedge.y)*(1.-smoothstep(4.212,4.248,mapLedge.x));
      totalEmissiveRadiance+=cityNight*spill*vec3(.526,.234,.077)*exp(-6.74*abs(mapLedge.x-4.216));
    `);
  };
  const cove = new Members(site.g, site.finish('shielded cove', 0xffd49c, .076, .46, 1.13));
  // The stone wraps the existing pickets and stops below the continuous
  // handrail at y=4.6535. Leave the steel top and the lane stripe exposed.
  const profile = new THREE.Shape([
    [-.209, 3.294], [.071, 3.294], [.071, 4.222], [.127, 4.254],
    [.127, 4.526], [.116, 4.533], [.116, 4.636], [-.209, 4.636],
  ].map(([d, y]) => new THREE.Vector2(-d, y)));
  for (let i = 1; i < innerRail.length; i++) {
    const face = railSection(innerRail, i);
    const w = length(innerRail[i - 1], innerRail[i]);
    const n = Math.round(w / 1.48);
    for (let j = 0; j < n; j++) {
      const trim = new THREE.ExtrudeGeometry(profile, { depth: w / n - .012, bevelEnabled: false });
      onFace(site.g, face, trim.rotateY(Math.PI / 2).translate(j * w / n + .006, 0, 0), stone);
    }
    cove.quad(face(0, 4.214, .07), face(w, 4.214, .07),
      face(w, 4.25, .114), face(0, 4.25, .114));
  }
  return { stone, cove };
}

// The MAP walk already meets westTunnel slab 10 at 7.36 m. Its stairs,
// landing posts and steel rail are in that separate Blender tile. Do not
// extend the 53 m bridge over the running track. Photos looking both ways:
// https://kedao.shanghaitech.edu.cn/2021/1109/c9262a119933/page.htm
// https://finance.sina.cn/2022-03-05/detail-imcwipih6742297.d.html
function bridgeFittings(site: ReturnType<typeof block>, steel: Members, dark: Members,
  { stone, cove }: ReturnType<typeof quayCoping>) {
  const [, b, c] = plan.span as Plan;
  const landing = front(b, c);
  const [, inner] = plan.parapets as Plan[];
  const trough = plan.trough as Plan;
  for (const side of [-1, 1]) {
    // Keep the planted strip on the south side, with the handrail
    // supported from its stone trough instead of the parapet behind it.
    const a = side < 0 ? inner[0] : trough[3];
    const tip = side < 0 ? inner[1] : trough[2];
    const edge = front(tip, a), w = length(a, tip);
    const point: Face = (s, y, d = 0) => {
      const [x, , z] = edge(s - w / 2, 0, d * side);
      const rise = .66 * Math.min(1, (between(a, tip, s / w)[1] - 30.24) / 27.934);
      return [x, 6.7 + rise + y, z];
    };
    // The first existing post on the landing projects 3.14 m back along
    // the north parapet. Return the grip to the wall before that post.
    const start = .52, end = w - (side < 0 ? 3.47 : .34), run = end - start;
    const offset = side < 0 ? .139 : .209;
    // A dark folded channel hides the diode on top. The narrow diffuser
    // faces the walking surface, with open space below the grip.
    steel.strut(point(start, .726, offset), point(end, .726, offset), .113, 4, .079);
    dark.strut(point(start, .679, offset - .021), point(end, .679, offset - .021), .061, 4, .026);
    cove.strut(point(start, .678, offset + .036), point(end, .678, offset + .036), .042, 4, .022);
    const count = Math.round(run / 2.45);
    for (let j = 0; j <= count; j++) {
      const s = start + run * j / count;
      steel.strut(point(s, .61, -.014), point(s, .61, offset), .044);
      steel.strut(point(s, .588, offset), point(s, .71, offset), .046);
    }
    const grip: Face = (s, y, d = 0) => point(s, y, side * d);
    for (const s of [start - .0565, end + .0565])
      panel(site.g, grip, [.113, .079, offset + .07],
        [s, .726, side * (offset + .043) * .5], steel.material);
  }
  // The incoming deck is up to 76 mm below the oblique
  // granite threshold. Bridge it with a tapered transition across the
  // walking width. Distances along the bridge are negative inland.
  const threshold: Face = (u, y, d = 0) => {
    const t = d - 3.58 + .171 * u;
    const h = 7.319 + .01005 * (u + 2.05) + .01239 * t;
    return landing(u, y + THREE.MathUtils.lerp(h, 7.36, (d + .72) / 1.44), t);
  };
  panel(site.g, threshold, [3.34, .104, 1.44], [.085, -.041, 0], stone);
  for (const d of [-.641, -.561, .56, .64])
    steel.strut(threshold(-1.567, .011, d), threshold(1.736, .011, d), .022, 4, .008);
  // Vent-plan rail 0, stations 0–2 translated from [-648,1579].
  // Keep the top rail exposed and the south return open to the stair.
  const rim: Plan = [[-70.412, 55.101], [-73.861, 56.494], [-72.090, 60.88]];
  for (let i = 1; i < rim.length; i++) {
    const edge = railSection(rim, i), bays = i === 1 ? 3 : 4;
    const pitch = length(rim[i - 1], rim[i]) / bays;
    for (let j = 0; j < bays; j++)
      panel(site.g, edge, [pitch - .012, 1.079, .183], [(j + .5) * pitch, 7.862, 0], stone);
  }
}

// Retain gardenWalk's existing 48 red, gold and green clumps. Its 25 cm
// wide planter needs smaller sprays than the beds in the courtyard.
function bridgeFlowers(site: ReturnType<typeof block>) {
  const m = site.finish('bridge flowers', 0xbec2bd, .01, .88, .012);
  if (!(m instanceof THREE.MeshStandardMaterial)) return;
  m.alphaTest = .34;
  m.alphaToCoverage = true;
  m.side = THREE.DoubleSide;
  // This atlas is separate from the streamed garden, whose texture can
  // be disposed on tile eviction. Allocate it only at the first close view.
  m.onBeforeRender = () => {
    m.onBeforeRender = () => {};
    let state = 51411;
    const map = gardenTexture(() => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
    if (map) {
      m.map = map;
      m.needsUpdate = true;
      m.addEventListener('dispose', () => map.dispose());
    } else m.visible = false;
  };
  const [a, b] = plan.trough as Plan;
  const axis = front(b, a), span = length(a, b);
  const leaves = new Members(site.g, m);
  function spray(tile: number, point: (u: number, v: number) => Vec3) {
    const i = tile % 4, j = Math.floor(tile / 4);
    leaves.quad(point(-.5, 0), point(-.5, 1), point(.5, 1), point(.5, 0),
      (i + .009) / 4, (j + .009) / 2, (i + .991) / 4, (j + .991) / 2);
  }
  for (let i = 0; i < 48; i++) {
    const t = (i + .5) / 48;
    const plant = (u: number, h: number, d: number): Vec3 => {
      const [x, y, z] = axis((t - .5) * span + u, 7.618 + .66 * t + h, d);
      return [x - .116, y, z - .086];
    };
    // Tilt the upper leaves down into the planter. Their roots and the
    // upright stems overlap even in a view level with the handrail.
    for (let j = -2; j <= 2; j++) {
      const r = Math.sin(4.32 * i + 1.68 * j);
      const h = .177 + .044 * r + (j ? 0 : .061);
      const at = j * span / 240;
      spray((i + j + 2) % 3, (u, v) => plant(at + .452 * u + .044 * r * v,
        h * (1 - v) - .067, .179 + .13 * u * r - .038 * v));
      spray(3, (u, v) => plant(at + .419 * u, (h + .038) * (1 - v) - .032 + .077 * u * r,
        .312 * v - .116 + .075 * u * r));
      if (j % 2 === 0)
        spray(1, (u, v) => plant(at + .104 * (1 - v) * r + .119 * u, h * (1 - v) - .032, .327 * u + .052));
    }
    if (i % 7 >= 4) continue;
    const tile = i % 7 < 2 ? 4 : 6;
    const roll = .071 * Math.sin(i * 1.48);
    spray(2, (u, v) => plant(.491 * u, .08 - .176 * v + roll * u, .241 - .039 * v));
    spray(tile, (u, v) => plant(.623 * u, .244 - .34 * v + roll * u, .22 - .047 * v));
    for (const side of [-1, 1]) {
      spray(tile + 1, (u, v) => plant(side * (.116 + .329 * u), .181 - .148 * u + roll * v,
        .328 * v - .116 + side * .039 * u));
      spray(tile, (u, v) => plant(side * (.216 - .139 * u), .211 - .307 * v + .085 * u, .33 * u + .058));
    }
  }
  leaves.flush();
  return m;
}

function quayPlanting(site: ReturnType<typeof block>, stems: Members) {
  // Invert the front photograph against the 57.3 m stone opening and
  // the shaft. Stations are fractions along the four rail segments. The
  // 1.96 m downhill offset and the heights on the slope are estimates.
  const locations = [
    [0, .245, 5.42], [0, .485, 5.86], [0, .723, 5.88], [0, .945, 5.61],
    [1, .355, 5.94], [1, .768, 6.21], [2, .132, 6.33], [2, .515, 6.42],
    [2, .974, 6.5], [3, .398, 6.67],
  ];
  const green = bedding(site.finish('clipped evergreen', 0x405535, .012, .91, .014));
  green.vertexColors = true;
  const leaves = plantMaterial(site.finish('hedge tips', 0xc6c6c8, 0, .84, .015));
  const tips = new Members(site.g, leaves);
  for (const [id, [i, t, top]] of locations.entries()) {
    const a = innerRail[i], b = innerRail[i + 1];
    const [u, v] = between(a, b, t);
    const yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const [x, , z] = localFace(u, v, yaw)(0, 0, -1.96);
    const width = 1.29 + .089 * Math.sin(11.7 * id), depth = 1.24;
    const height = (top - 2.37) / 2, y = 2.37 + height;
    stems.strut([x, 1.95, z], [x, y, z], .125, 6);
    const core = new THREE.SphereGeometry(1, 10, 6);
    const p = core.getAttribute('position'), colours: number[] = [];
    for (let j = 0; j < p.count; j++) {
      const xx = p.getX(j), yy = p.getY(j), zz = p.getZ(j);
      const r = .82 + .10 * Math.sin(xx * 28 + yy * 37 + zz * 15 + id);
      p.setXYZ(j, xx * r * width, height * Math.sign(yy) * Math.abs(yy) ** .7 * .91, zz * r * depth);
      const f = (.91 + .42 * yy) * (.74 + .21 * Math.sin(xx * 42 + zz * 15 + id));
      colours.push(f, f, f);
    }
    core.computeVertexNormals();
    core.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    site.g.add(core, green, [x, y, z]);
    // Spiral cut-out sprigs keep the silhouette irregular. Their texture
    // comes from the shared riverbank atlas, including mipmaps at distance.
    for (let j = 0; j < 84; j++) {
      const h = (j + .5) / 42 - 1, theta = 2.4 * j + 3.7 * id;
      const r = Math.sqrt(1 - h * h), c = Math.cos(theta), s = Math.sin(theta);
      const roll = 1.27 * Math.sin(1.51 * j + id);
      const angle = Math.sin(roll), along = Math.cos(roll);
      const cy = y + .948 * height * Math.sign(h) * Math.abs(h) ** .7;
      // Fan each sprig tangent to its own patch, including the crown.
      const sprig = (du: number, dv: number): Vec3 => {
        const a = along * du + angle * dv, b = along * dv - angle * du;
        const outward = .16 * dv - h * b;
        return [x + c * (width * r * .952 + outward) - s * a, cy + b * r,
          z + s * (depth * r * .952 + outward) + c * a];
      };
      tips.quad(sprig(-.39, -.56), sprig(-.39, .59),
        sprig(.39, .59), sprig(.39, -.56), .002, .995, .445, .005);
    }
  }
  tips.flush();
}

export const museumQuayDetail: ShanghaiSite = {
  key: 'museumQuayDetail',
  ways: [],
  requires: mapDetail.requires,
  build(lots, material) {
    const site = block('MAP mirror halls and riverside coping', [-680, 1464], lots, material);
    const steel = new Members(site.g, site.finish('anodised rails', 0x767e80, .51, .34, .098));
    const dark = new Members(site.g, site.finish('dark supports', 0x262a27, .084, .72, .025));
    mirrorHallFittings(steel, dark);
    const quay = quayCoping(site);
    bridgeFittings(site, steel, dark, quay);
    quay.cove.flush();
    const flowers = bridgeFlowers(site);
    quayPlanting(site, dark);
    steel.flush();
    dark.flush();
    const group = site.group();
    // The original planted volume already casts the shadow. Keep these
    // fine alpha-tested petals out of the depth pass.
    for (const child of group.children)
      if (child instanceof THREE.Mesh && child.material === flowers) child.castShadow = false;
    return group;
  },
};

// The original MAP stone shader uses vertical precast courses. The bridge
// paving in the two approach photographs follows the sloping deck instead.
// Attach only to the one existing white-stone mesh and use its local frame
// so the marks survive a streamed geometry swap without another floor.
const bridgeStone = 'lujiazui-20261219/authored/pudong/museumPudong/Museum of Art Pudong white unit stone';
const litBridges = new WeakSet<THREE.Material>();
export function applyMuseumBridge(mesh: THREE.Mesh, finishes: (() => void)[]) {
  if (mesh.userData.spaceId !== bridgeStone) return;
  const m = mesh.material;
  if (!(m instanceof THREE.MeshStandardMaterial) || m.userData.spaceMaterialId !== bridgeStone
    || m.userData.spaceShaderKey !== 'pudong-finish-map-v1' || litBridges.has(m)) return;
  litBridges.add(m);
  finishes.push(() => {
    const compile = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (shader, renderer) => {
      compile.call(m, shader, renderer);
      if (!shader.fragmentShader.includes('float kerbJoint(')) return;
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', `
        if (kerbP.z > 30.235 && kerbP.y > 6.58 && kerbP.y < 8.55) {
          vec2 across = vec2(.525025,.851077);
          vec2 delta = kerbP.xz - vec2(-72.2069,58.1774);
          float u = dot(delta,across), t = dot(delta,vec2(-across.y,across.x));
          float h = kerbP.y - (7.319 + .01005*(u+2.05) + .01239*t);
          float left = u + 1.83 + .00057*t, right = 1.83 + .01139*t - u;
          float grip = left < right ? smoothstep(-50.29,-49.34,t)*(1.-smoothstep(-3.85,-3.19,t))
            : smoothstep(-54.8,-53.96,t)*(1.-smoothstep(-1.12,-.34,t));
          float arrow = dot(kerbN.xz,across);
          vec3 warm = vec3(1.,.59,.263);
          if (abs(h)<.084 && left>-.04 && right>-.04 && kerbN.y>.93 && t<.01) {
            vec2 cell = vec2(t/1.226,3.*left/(left+right));
            float seam = max(kerbJoint(cell.x,.0035),kerbJoint(cell.y,.0036));
            float fine = 1.-smoothstep(.1,.49,max(fwidth(cell.x),fwidth(cell.y)));
            float tone = (kerbGrain(floor(cell))-.5)*fine;
            float edge = max(.0,min(left,right));
            float lit = exp(-3.15*edge);
            diffuseColor.rgb *= (.859+.112*tone-.472*seam)*(1.-.29*lit);
            totalEmissiveRadiance *= .38+.071*tone-.225*seam;
            totalEmissiveRadiance += cityNight*warm*.162*lit*grip;
          } else if ((abs(left)<.05 && arrow>.84)||(abs(right)<.05 && arrow<-.84)) {
            float wash = exp(-4.77*abs(.592-h))*(1.-smoothstep(.61,.71,h));
            totalEmissiveRadiance *= .579;
            totalEmissiveRadiance += cityNight*warm*.319*wash*grip;
          }
        }
        #include <lights_physical_fragment>`);
    };
    m.customProgramCacheKey = () => key + '-map-bridge-v1';
    m.needsUpdate = true;
  });
}
