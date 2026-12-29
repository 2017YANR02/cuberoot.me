import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { block, front, length, onFace, panel, ribbon, type Face, type Lot, type Plan } from './space-shanghai-block';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { pavilion, rectangle } from './space-shanghai-pier-lounge';
import { shipDoor } from './space-shanghai-star';
import { Members } from './space-shanghai-tower-members';
import { lift, member, spanDeck } from './space-shanghai-walkway';
import plan from './space-shanghai-pearl-pier-plan.json';

// 东方明珠游船码头，滨江大道 2852 号。与 cruiseTerminal 共用浮趸轮廓及两座引桥放样。
// https://www.meet-in-shanghai.net/cn/huangpu-river-cruise-terminal/oriental-pearl-tourist-pier-921568/
// https://www.gooood.cn/waiting-lounge-of-oriental-pearl-cruise-dock-by-atelier-z.htm
// https://sdj.alighting.com/Design/show/3855.html
// 照片用于核对引桥、膜顶和导光栏板。五金、护舷断面、磨损与救生设施布置按常见
// 浮码头构造估算，并非现场测绘。尺寸单位为米，局部甲板 +1.80，上海之星吃水线 +0.15。
const deck = 1.8;
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t,
];

export function pearlPierEastDetail(_lots: Lot, material: MaterialFactory): THREE.Group {
  const g = new CityGeometry();
  g.group.name = 'Oriental Pearl pier | berth fittings';
  const rubber = material(0x25292a, .03, .87);
  const tread = material(0x424c50, .12, .81);
  const paint = material(0x2d4252, .36, .55);
  const wet = material(0x223630, .12, .36);
  const steel = material(0x88979e, .71, .4);
  const bright = material(0xc8d4d4, .77, .26);
  const amber = material(0xe7a438, .11, .53);
  const ivory = material(0xf8f3db, .09, .49);
  const orange = material(0xf0501a, .04, .56);
  const fibre = material(0xbca178, .02, .87);
  const lamp = material(0xb8e7f6, .13, .29, 1.25);

  function tube(points: Vec3[], radius: number, segments: number, m: THREE.Material) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    g.add(new THREE.TubeGeometry(curve, segments, radius, 6), m);
  }

  // The shell, three rubbing strips, rectangular fender backs and twin bitts
  // already exist. Fit half-round rubber and retainers onto each existing back.
  const board = plan.pier as Plan;
  for (const [j, a] of board.entries()) {
    const b = board[(j + 1) % board.length];
    const w = length(a, b), f = front(b, a);
    const bays = Math.max(1, Math.round(w / 5.912));
    panel(g, f, [w, .37, .03], [0, .079, .004], wet);
    panel(g, f, [w, .036, .068], [0, 1.74, .027], paint);
    for (let k = 0; k < bays; k++) {
      const u = ((k + .5) / bays - .5) * w;
      // Keep the flat backing clear of the outboard contact surface.
      const nose = new THREE.CylinderGeometry(.166, .166, 1.19, 8, 1, false, -Math.PI / 2, Math.PI);
      onFace(g, f, nose.translate(u, .816, .142), rubber);
      for (const s of [-1, 1]) {
        panel(g, f, [.038, 1.238, .045], [u + s * .193, .817, .128], steel);
        for (const y of [.33, .804, 1.296]) {
          panel(g, f, [.061, .056, .041], [u + s * .193, y, .162], bright);
        }
      }
      // Weld at the bay boundary and short wet marks around the drains.
      const seam = u - w / bays / 2 + .04;
      panel(g, f, [.024, 1.272, .024], [seam, .88, .006], paint);
      const stain = .14 + .12 * Math.sin(1.73 * k + j);
      panel(g, f, [.12, .327 + stain, .028], [seam + .131, .353 + stain / 2, .009], wet);
      panel(g, f, [.154, .101, .068], [seam + .131, .557 + stain, .029], steel);
      panel(g, f, [.113, .064, .02], [seam + .131, .557 + stain, .063], rubber);

      // The existing Shanghai Star boarding break has no mooring post.
      if (j === 4 && Math.abs(u + 15.323) < 1.672) continue;
      panel(g, f, [.86, .049, .318], [u, deck + .023, -.343], steel);
      for (const s of [-1, 1]) {
        panel(g, f, [.064, .114, .208], [u + s * .45, deck + .272, -.343], amber);
        for (const d of [-.451, -.235]) {
          panel(g, f, [.051, .023, .051], [u + s * .377, deck + .057, d], paint);
        }
      }
      if (j === 4 && [1, 14, 18, 19, 23].includes(k)) {
        // Figure-eight turns run under the horns, with a loose end on deck.
        const line: Vec3[] = [];
        for (let i = 0; i <= 32; i++) {
          const t = i * Math.PI / 8;
          line.push(f(u + .39 * Math.cos(t), 1.983 - i * .0037, -.343 + .126 * Math.sin(2 * t)));
        }
        line.push(f(u + .439, 1.842, -.488), f(u + .68, 1.815, -.626), f(u + .914, 1.815, -.569));
        tube(line, .015, 49, fibre);
      }
    }
  }

  // A rescue station clips onto the existing guard, with four retroreflective
  // wraps and slack grab lines. Split the torus into sectors to avoid z-fighting.
  function ring(f: Face, u: number) {
    const h = 2.5, d = .167;
    const point = (theta: number, radius: number, out = d): Vec3 =>
      f(u + Math.cos(theta) * radius, h + Math.sin(theta) * radius, out);
    for (let i = 0; i < 4; i++) {
      const t = i * Math.PI / 2;
      for (const [offset, arc, n, m] of [[-.145, .29, 2, ivory], [.145, Math.PI / 2 - .29, 6, orange]] as const) {
        const part = new THREE.TorusGeometry(.293, .065, 7, n, arc);
        onFace(g, f, part.rotateZ(t + offset).translate(u, h, d), m);
      }
      tube([point(t, .34), point(t + .37, .402), point(t + .8, .408),
        point(t + 1.18, .402), point(t + Math.PI / 2, .34)], .011, 8, ivory);
    }
    for (const s of [-1, 1]) {
      panel(g, f, [.054, .369, .048], [u + s * .165, 2.694, .066], steel);
      panel(g, f, [.054, .052, .225], [u + s * .165, 2.86, .058], steel);
      panel(g, f, [.054, .036, .185], [u + s * .165, 2.693, .135], bright);
    }
  }

  function ladder(f: Face, u: number) {
    for (const s of [-1, 1]) {
      const at = (y: number, d: number) => f(u + s * .271, y, d);
      g.beam(at(-.296, .334), at(2.29, .334), .052, bright, .052, true);
      tube([at(2.29, .334), at(2.431, .276), at(2.45, .147), at(2.377, .058), at(1.804, .058)], .026, 13, amber);
      panel(g, f, [.125, .049, .232], [u + s * .271, 1.814, -.007], steel);
      for (const y of [.429, 1.561]) {
        const base = y < 1 ? .106 : .157;
        panel(g, f, [.155, .175, .057], [u + s * .271, y, base + .025], paint);
        member(g, steel, at(y, base), at(y, .333), .062);
        for (const sign of [-1, 1]) {
          panel(g, f, [.033, .033, .024], [u + s * .271, y + sign * .059, base + .059], bright);
        }
      }
    }
    for (let i = 0; i < 8; i++) {
      const h = 1.741 - i * .264;
      panel(g, f, [.546, .041, .092], [u, h, .335], i < 2 ? amber : steel);
      panel(g, f, [.464, .008, .057], [u, h + .022, .335], tread);
    }
  }
  const berth = front(board[5], board[4]);
  for (const u of [-68, .4, 35.35, 62]) ring(berth, u);
  for (const u of [-69.72, 1.56, 33.95, 63.53]) ladder(berth, u);
  ring(front(board[2], board[1]), 1.16);

  // Interpolate both edges independently, retaining the original slope and
  // skew even at the moving hinge. Keep every tread below the hinge cover.
  for (const [[a, b], [c, d]] of plan.gangways as Vec3[][][]) {
    const at = (t: number, s: number, h: number) => lift(mix(mix(a, b, t), mix(c, d, t), s), h);
    const length3 = new THREE.Vector3(...a).distanceTo(new THREE.Vector3(...b));
    const steps = Math.round(length3 / .32);
    const plate = (s: number) => [at(.69 / length3, s, .009), at(1 - .24 / length3, s, .009)];
    spanDeck(g, steel, plate(.068), plate(.498), .011);
    spanDeck(g, steel, plate(.502), plate(.932), .011);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (t * length3 < .69) continue;
      member(g, tread, at(t, .073, .009), at(t, .927, .009), .061, .016);
    }
    for (const s of [.061, .939]) {
      member(g, amber, at(0, s, .007), at(1, s, .007), .064, .012);
    }
    // Hinged cover bridges the fixed end of the pontoon and the sloping ramp.
    const wing = (s: number): Vec3[] => [
      lift(at(-.61 / length3, s, 0), .016 + .61 * (b[1] - a[1]) / length3),
      at(.004 - .157 / length3, s, .15), at(.004 + .157 / length3, s, .15),
      at(.69 / length3, s, .012),
    ];
    spanDeck(g, steel, wing(.057), wing(.943), .026);
    for (const t of [0, 1]) {
      const edge = t === 0 ? .004 : .996;
      const rise = t === 0 ? .133 : .034;
      if (t === 1) member(g, steel, at(edge, .057, rise), at(edge, .943, rise), .319, .036);
      for (let i = 0; i < 13; i++) {
        const s = .084 + i * .069;
        member(g, i % 2 === 0 ? amber : rubber, at(edge, s, rise + .022), at(edge, s + .066, rise + .022), .091, .009);
      }
    }
    for (const s of [0, 1]) {
      const side = s === 0 ? -1 : 1;
      const pos = (t: number, offset: number, h: number) => at(t, s + side * offset, h);
      // Lower inner handrail and its saddles, outer side girder diagonals,
      // white marker lenses and stepped bearing caps.
      member(g, bright, pos(0, -.037, .807), pos(1, -.037, .807), .045, .045, true);
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        member(g, steel, pos(t, 0, .781), pos(t, -.037, .781), .031);
        panelMarker(pos(t, .039, -.346), pos(t, .062, -.346));
        if (i < 12) {
          member(g, steel, pos(t, .049, i % 2 ? -.079 : -.426), pos((i + 1) / 12, .049, i % 2 ? -.426 : -.079), .066, .073);
        }
      }
      for (const [from, to, size, m] of [[.016, .063, .354, paint], [.063, .079, .263, steel], [.079, .088, .144, amber]] as const) {
        g.beam(pos(0, from, -.031), pos(0, to, -.031), size, m, size, true);
      }
    }
  }
  function panelMarker(a: Vec3, b: Vec3) {
    g.beam(a, b, .101, paint, .101, true);
    g.beam(b, mix(a, b, 1.41), .069, lamp, .069, true);
  }

  const result = g.finish();
  for (const mesh of result.children as THREE.Mesh[]) {
    mesh.geometry.translate(plan.anchor[0], -.65, plan.anchor[1]);
  }
  return result;
}

const membraneId = 'lujiazui-20261219/authored/pudong/pearlPier/Oriental Pearl Cruise Terminal lit membrane';
const treated = new WeakSet<THREE.Material>();

// The lighting designer describes a water pattern projected onto the
// fabric, separately from its illuminated edge and the acrylic guides.
// https://sdj.alighting.com/Design/show/3855.html
// Only this mesh uses the matching finish in both Blender packages.
// Keep it on the original surface as the stream swaps in the close mesh.
export function applyPearlMembrane(mesh: THREE.Mesh, night: { value: number }, finishes: (() => void)[]) {
  if (mesh.userData.spaceId !== membraneId) return;
  const m = mesh.material;
  if (!(m instanceof THREE.MeshStandardMaterial) || m.userData.spaceMaterialId !== membraneId ||
    m.userData.spaceShaderKey !== 'shanghai-illumination-uniform-v1' ||
    !(m.userData.spaceIllumination>0) || treated.has(m)) return;
  treated.add(m);
  finishes.push(() => {
    const compile = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (shader,renderer) => {
      compile.call(m,shader,renderer);
      shader.uniforms.cityNight = night;
      const varying = 'varying vec3 pierWash;\n';
      shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        pierWash = vec3(dot(position.xz,vec2(.7388,-.674))*.177,
          dot(position.xz-vec2(-74.2479,12.7002),vec2(.674,.7388))/7.21,-normal.y);`);
      // Match lightGuide's phase. Blend unresolved ripples towards their
      // mean. Retain the original daylight, upper surface and edge strips.
      shader.fragmentShader = varying + shader.fragmentShader.replace('#include <lights_fragment_begin>', `
        float s = pierWash.x;
        float phase = 2.731*s+.83*sin(4.1*s)-pierWash.y*5.21;
        float wave = mix(pow(.5+.5*cos(phase),3.),.3125,smoothstep(.34,1.2,fwidth(phase)));
        vec3 guide = mix(vec3(.072,.104,.538),vec3(.044,.641,.775),.5+.5*sin(s));
        vec3 water = mix(diffuse,guide,.74)+vec3(.15,.29,.34)*wave;
        totalEmissiveRadiance += cityNight*cityIllumination*smoothstep(.3,.9,pierWash.z)*(water-diffuse);
        #include <lights_fragment_begin>`);
    };
    m.customProgramCacheKey = () => key+'-pearl-pier-wash-v1';
    m.needsUpdate = true;
  });
}

// The panel sections, clips, wash strength and recess depths are estimates.
function guideChannels(g: CityGeometry, trim: Members, gasket: Members) {
  function line(a: Vec3, b: Vec3, h: number) {
    // Retain the existing handrail, acrylic and 1.813 m post schedule.
    // Both shoes meet the edge of the original sheet, even on a sloping ramp.
    const slot = (m: Members, y: number, width: number, depth: number) =>
      m.strut(lift(a,y),lift(b,y),width,4,depth);
    slot(trim,.166,.072,.036);
    slot(gasket,.19,.045,.016);
    slot(trim,h-.086,.069,.043);
    const run = Math.hypot(b[0]-a[0],b[2]-a[2]);
    const count = Math.ceil(run/1.813);
    const at = (t: number) => lift(mix(a,b,t),h*.65);
    for (let i=1; i<count; ++i) {
      const t = i/count;
      member(g,trim.material,at(t-.087/run),at(t+.087/run),.107,.074);
    }
  }
  for (const sides of plan.gangways as Vec3[][][])
    for (const [a,b] of sides) line(a,b,1.122);
  for (const [i,[a,b]] of (plan.railLines as Plan[]).entries()) {
    const start: Vec3 = [a[0],deck,a[1]], end: Vec3 = [b[0],deck,b[1]];
    if (i===4) {
      // Keep the existing 2.154 m opening to Shanghai Star.
      const landing = (s: number) => pavilion(s,deck,-43.556+.00159*s);
      line(start,landing(shipDoor+1.077),1.1);
      line(landing(shipDoor-1.077),end,1.1);
    } else line(start,end,1.1);
  }
}

function canopyEdges(g: CityGeometry, trim: Members, gasket: Members) {
  const spans = plan.span as Vec3[][][];
  for (const [i,[left,right]] of spans.entries()) {
    const [edge,centre] = i===0 ? [left,right] : [right,left];
    const width = Math.hypot(edge[0][0]-centre[0][0],edge[0][2]-centre[0][2]);
    const fold = (inset: number, drop: number) =>
      edge.map((p,j) => lift(mix(p,centre[j],inset/width),-drop));
    // Fold the lower lip of the original 76 mm light housing back to the
    // membrane. The existing exposed diffuser is above this dark gasket.
    const lip = fold(-.034,.111), back = fold(.134,.111);
    const face = (a: Vec3[], b: Vec3[], m: Members) =>
      i===0 ? ribbon(g,a,b,m.material) : ribbon(g,b,a,m.material);
    face(lip,fold(-.034,.056),gasket);
    face(back,lip,trim);
    face(fold(.134,.031),back,trim);
    face(fold(width-.069,.08),fold(width,.145),trim);
  }
}

// The waiting lounge has a thin steel roof with six tension rods at its
// corners and long-side midpoints. Keep the three folded walls, glass,
// recessed entrance, lettering, ceiling lights and service island intact.
// https://and-structure.com/ch/project-86
// https://www.gooood.cn/waiting-lounge-of-oriental-pearl-cruise-dock-by-atelier-z.htm
function loungeEdges(trim: Members, gasket: Members, zinc: Members) {
  const floor = 2.31, ceiling = 5.33;
  const roof = rectangle(0,18,3,12);
  for (const [j,a] of roof.entries()) {
    const b = roof[(j+1)%roof.length], w = length(a,b)/2;
    const f = front(a,b);
    const strip = (m: Members, h: number, d: number, k: number, e: number) =>
      m.quad(f(-w,ceiling+h,d),f(w,ceiling+h,d),f(w,ceiling+k,e),f(-w,ceiling+k,e));
    strip(zinc,-.009,.012,.047,.012);
    strip(zinc,.047,.012,.058,-.006);
    strip(trim,-.008,-.032,-.009,.012);
    strip(gasket,-.007,-.068,-.008,-.032);
  }
  for (const u of [.47,9,17.53]) for (const d of [3.468,11.532]) {
    // The last pair has only 33 mm to the glass. Split the middle pair
    // either side of the jamb on u=9, leaving its existing seals clear.
    const split = u===9, radius = u===17.53 ? .03 : split ? .053 : .087;
    const neck = Math.min(.04,radius-.003);
    for (const sign of [-1,1]) {
      const y = sign>0 ? floor : ceiling;
      for (const side of split ? [0,Math.PI] : [0]) {
        const n = split ? 4 : 8;
        const section = (i: number) => {
          const point = (r: number,h: number) => {
            const a = split ? side+(2*i/n-1)*Math.acos(.014/r) : i*2*Math.PI/n;
            return pavilion(u+r*Math.cos(a),y+sign*h,d+r*Math.sin(a));
          };
          return [point(radius,-.002),point(radius,.019),point(neck,.047),point(neck,.109),point(.021,.12)];
        };
        // Close each half against the jamb. The cut is visible from the entry.
        const first = section(0), end = split ? n+1 : n;
        let prev = first;
        for (let i=1; i<=end; ++i) {
          const next = i===end ? first : section(i);
          const [a,b] = sign>0 ? [prev,next] : [next,prev];
          for (const [k,m] of [gasket,trim,zinc,trim].entries()) m.quad(a[k],a[k+1],b[k+1],b[k]);
          prev = next;
        }
      }
    }
  }
}

// Both the terminal and the old berth fittings are already in the city.
// Use the berth plan's local coordinates throughout, including the lights.
export const pearlBerthDetail: ShanghaiSite = {
  key: 'pearlBerthDetail',
  ways: [],
  requires: plan.ways,
  build(lots, material) {
    const { g,finish,group } = block('Pearl pier channels and roof fittings',
      [plan.anchor[0],plan.anchor[1]],lots,material);
    const trim = new Members(g,finish('Brushed steel',0xbac4c7,.62,.32,.147));
    const gasket = new Members(g,finish('Glazing seals',0x414c55,.21,.54,.046));
    const zinc = new Members(g,finish('White metal',0xe2e3de,.29,.4,.174));
    guideChannels(g,trim,gasket);
    canopyEdges(g,trim,gasket);
    loungeEdges(trim,gasket,zinc);
    trim.flush();
    gasket.flush();
    zinc.flush();
    const result = group();
    // At waterline near planes, opposite ends of the berth can share a
    // depth value with their own roof and rail trims. Keep depth writes on.
    for (const part of result.children) {
      part.castShadow = false;
      part.renderOrder = 1;
    }
    return result;
  },
};
