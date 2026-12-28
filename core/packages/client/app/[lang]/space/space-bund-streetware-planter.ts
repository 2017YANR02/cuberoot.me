import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { onFace, panel, ribbon, type block, type Face } from './space-shanghai-block';
import { flowerwallFinish } from './space-bund-flowerwall-finish';
import { heritageFinish } from './space-bund-heritage-finish';
import type { CityGeometry } from './space-shanghai-geometry';
import inscriptions from './space-shanghai-inscriptions.json';
import type { Vec3 } from './space-state';

type Finish = ReturnType<typeof block>['finish'];
const tau = 2 * Math.PI;
const inscriptionsOnPots = [
  inscriptions.bundPlanterFreedom, inscriptions.bundPlanterEquality, inscriptions.bundPlanterJustice,
];

// A sign painted on a 20 cm plate needs just its front contour. Extruding
// bevels this small loses their separation when the street is welded to 10 µm.
export function paintedSign(g: CityGeometry, face: Face, font: Font, text: string, at: Vec3,
  width: number, height: number, ink: THREE.Material) {
  const geometry = new THREE.ShapeGeometry(font.generateShapes(text, 1), height < .03 ? 1 : 2);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!, size = box.getSize(new THREE.Vector3());
  geometry.translate(-(box.min.x + box.max.x) / 2, -(box.min.y + box.max.y) / 2, 0);
  geometry.scale(width / size.x, height / size.y, 1).translate(...at);
  onFace(g, face, geometry, ink);
}

// Each second link turns through 90 degrees. The curve is fitted between
// the two eyelets so the links turn upwards as they approach the baskets.
function linkedChain(g: CityGeometry, f: Face, gap: number, y: number, iron: THREE.Material) {
  const sag = Math.min(.29, .174 * gap);
  const count = Math.max(3, Math.round(gap / .068));
  const xyz: number[] = [], uv: number[] = [];
  const path = (t: number) => new THREE.Vector3(...f((t - .5) * gap, y - 4 * t * (1 - t) * sag));
  for (let i = 0; i < count; i++) {
    const a = path(i / count), b = path((i + 1) / count);
    const axis = b.clone().sub(a).normalize();
    const mid = a.clone().lerp(b, .5);
    const across = new THREE.Vector3().crossVectors(axis, new THREE.Vector3(0, 1, 0))
      .normalize().applyAxisAngle(axis, i % 2 ? .79 : -.79);
    const normal = new THREE.Vector3().crossVectors(axis, across);
    const ring = Array.from({ length: 8 }, (_, j) => {
      const u = Math.cos(tau * (j + .5) / 8), v = Math.sin(tau * (j + .5) / 8);
      const point = mid.clone().addScaledVector(axis, u * (a.distanceTo(b) * .54 + .0085))
        .addScaledVector(across, .0185 * v);
      const out = axis.clone().multiplyScalar(u).addScaledVector(across, v);
      return Array.from({ length: 3 }, (_, k) => point.clone()
        .addScaledVector(out, .0058 * Math.cos(tau * k / 3)).addScaledVector(normal, .0058 * Math.sin(tau * k / 3)));
    });
    const add = (j: number, k: number) => {
      xyz.push(...ring[j % 8][k % 3].toArray());
      uv.push(j / 8, k / 3);
    };
    for (let j = 0; j < 8; j++) for (let k = 0; k < 3; k++) {
      add(j, k); add(j + 1, k); add(j, k + 1);
      add(j + 1, k); add(j + 1, k + 1); add(j, k + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  g.add(geometry, iron);
}

export function makePlanterKit(g: CityGeometry, finish: Finish, font: Font) {
  const metal = heritageFinish(finish('cast iron and chain', 0x53504d, .36, .47, .048), 'bronze');
  const white = finish('warm enamel', 0xeee6d0, .16, .49, .063);
  const crease = finish('enamel folds', 0xd6ccb5, .16, .55, .06);
  const shadow = finish('recesses', 0x575760, .21, .7, .038);
  const brass = finish('brushed brass', 0xbb9159, .62, .43, .078);
  const brown = finish('bronze lettering', 0x75502f, .48, .55, .058);
  const moss = flowerwallFinish(finish('dark foliage', 0x445824, .026, .9, .062),'boxwood');
  const jade = flowerwallFinish(finish('young leaves', 0x82983b, .012, .83, .061),'boxwood');
  const lilac = finish('pink flowers', 0xe693cf, .013, .84, .083);
  const red = finish('scarlet flowers', 0xcb3740, .016, .79, .086);
  const peach = finish('rose buds', 0xffbd94, .013, .79, .081);
  const cream = finish('pale petals', 0xffe9d1, .026, .86, .085);
  for (const m of [moss, jade, lilac, red, peach, cream]) m.side = THREE.DoubleSide;

  // Seasonal planting seen in the May 2025 photographs. A scalloped lower
  // canopy supports individual, tilted flower heads and spill-over shoots.
  function flowers(f: Face, seed: number, shape: 'enamel' | 'basket' | 'barrel' = 'enamel') {
    const warm = shape === 'basket', narrow = shape === 'barrel';
    const round = warm || narrow;
    const colors = new Map<THREE.Material, number[]>();
    const tri = (m: THREE.Material, a: Vec3, b: Vec3, c: Vec3) => {
      const positions = colors.get(m) ?? [];
      positions.push(...a, ...b, ...c);
      colors.set(m, positions);
    };
    let state = (seed + 37) * 7919;
    const random = () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
    const radial = (r: number, y: number, angle: number) => {
      const c = Math.cos(angle), s = Math.sin(angle);
      const k = round ? 1 : (c**4 + s**4) ** -.25;
      return f(r*k*c, y, r*k*s*(round ? 1 : .66));
    };
    const [cx,cy,cz] = f(0,0);
    const axis = f(1,0), heading = Math.atan2(axis[2]-cz,axis[0]-cx);
    const leaf = (base: Vec3, angle: number, l: number, rise: number) => {
      const [x,y,z] = base;
      const c = Math.cos(angle + heading), s = Math.sin(angle + heading), w = l * (.18 + .15 * random());
      const tip: Vec3 = [x + l*c, y + rise, z + l*s];
      const mid: Vec3 = [x + .55*l*c, y + .59*rise + .021, z + .55*l*s];
      const m = random() > .41 ? jade : moss;
      for (const side of [-1, 1]) {
        const rim: Vec3 = [mid[0] - side*w*s, mid[1] - .009+side*.008, mid[2] + side*w*c];
        tri(m, base, rim, tip);
      }
    };
    const bloom = (centre: Vec3, radius: number, petals: THREE.Material) => {
      const [x,y,z] = centre, phase = tau * random();
      const tilt = .13 + .42 * random();
      const point = (a: number, r: number, h: number): Vec3 => [
        x + radius*r*Math.cos(a), y + radius*(h + tilt*r*Math.sin(a-phase)), z + radius*r*Math.sin(a),
      ];
      for (let i = 0; i < 5; i++) {
        const a = phase + i * tau / 5;
        const lift = .21 * random() + .17;
        const a1 = point(a-.384, .934, lift), a2 = point(a+.384, .941, lift+.076);
        tri(petals, centre, point(a-.68, .673, .09), a1);
        tri(petals, centre, a1, a2);
        tri(petals, centre, a2, point(a+.68, .682, .12));
      }
      tri(petals === peach ? red : peach, point(0,.25,.21), point(2,.28,.22), point(4,.23,.28));
    };
    const n = narrow ? 16 : warm ? 18 : 22;
    const r = narrow ? .445 : warm ? .57 : .605;
    // Fit the planting to the opening. The smaller bronze tubs at No 17
    // have a tall spray of roses above a narrow ring of pink flowers.
    const leaves = narrow ? 78 : warm ? 100 : 136;
    const florets = narrow ? 23 : warm ? 29 : 33;
    const shoots = round ? 20 : 44, tips = narrow ? 7 : warm ? 9 : 11;
    const crown = (j: number, row: number) => {
      const a = tau * j / n;
      return radial(r * [.25, .67, .97, .85][row] + .023 * Math.sin(a*7+seed),
        [1.018, .954, .903, .861][row] + .02 * Math.sin(a*5-seed) + .011 * Math.cos(a*11), a);
    };
    for (let j = 0; j < n; j++) {
      tri(moss, f(0, 1.01), crown(j,0), crown(j+1,0));
      for (let k = 0; k < 3; k++) {
        const a = crown(j,k), b = crown(j+1,k), c = crown(j,k+1), d = crown(j+1,k+1);
        tri(moss, a,b,c); tri(moss, c,b,d);
      }
    }
    for (let i = 0; i < leaves; i++) {
      const a = i * 2.39996 + seed;
      const d = i%2 ? .19 + random() * (r - .24) : r - .071 * random();
      const base = radial(d, 1.012 - d*d*.31, a);
      leaf(base, a + random()*3, .083 + .084*random(), (i%2 ? .06 : -.085) + .081*random());
    }
    for (let j = 0; j < 4; j++) {
      const a = seed * 1.37 + j * 1.57, l = .1 + .34*random();
      let last = radial(r-.054, .929, a);
      for (let k = 1; k <= 6; k++) {
        const end = radial(r + .12 * Math.sin(k*.3), .932 - l*k/6, a + k*.018);
        tri(moss, last, end, [end[0]+.008, end[1]+.002, end[2]-.009]);
        leaf(end, a * .65 + (k%2 ? 1 : -1), .089, -.045-random()*.033);
        last = end;
      }
    }
    for (let i = 0; i < florets; i++) {
      const a = i * 2.39996 + seed, d = .09 + (narrow ? .289 : .382)*Math.sqrt((i+.5)/florets);
      const b = radial(d, 1.02 - d*d*.22 + .036*random(), a);
      bloom(b, .063 + .025*random(), warm ? red : i%7 ? lilac : cream);
    }
    const top = warm ? 1.129 : seed%3 === 1 ? 1.215 : 1.305;
    for (let i = 0; i < shoots; i++) {
      const a = i * 2.39996 + seed, h = 1.016 + (top-1.054) * Math.sqrt(i/shoots);
      const root = radial(.016 + random()*.053,h,a);
      tri(moss, f(0,.974), root, [root[0]-.007,root[1]-.021,root[2]+.014]);
      leaf(root, a + random()*.7, .095 + .052*random(), random()*.123 - .062);
    }
    for (let i = 0; i < tips; i++) {
      const a = i * 2.39996 + seed, d = .031 + .143 * Math.sqrt(i/tips);
      const head = radial(d, top - (warm ? .052 : .11)*(i/tips) + .056*random(), a);
      const p = radial(.04, 1.004, a);
      tri(moss, p, head, [p[0]+.014,p[1],p[2]-.018]);
      leaf([head[0],head[1]-.044,head[2]], a, .098, -.013);
      bloom(head, .058 + .017*random(), warm ? cream : i%3 ? peach : red);
    }
    for (const [m,positions] of colors) {
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      const uv = new Float32Array(positions.length / 3 * 2);
      geom.computeVertexNormals();
      const normals = geom.getAttribute('normal');
      // Project the foliage in metres on its dominant plane. The raised
      // flower beds share the riverfront boxwood's leaf texture and scale.
      for (let i=0; i<normals.count; i++) {
        const nx = Math.abs(normals.getX(i)), ny = Math.abs(normals.getY(i)), nz = Math.abs(normals.getZ(i));
        const x = positions[3*i]-cx, y = positions[3*i+1]-cy, z = positions[3*i+2]-cz;
        uv[i*2] = (nx>nz ? z : x) + seed*.23;
        uv[i*2+1] = ny>Math.max(nx,nz) ? (nx>nz ? x : z)+1.41 : y;
      }
      geom.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.add(geom, m);
    }
  }

  // Four dark rebates sweep up from the centre plaque. Side pockets
  // carry the eyelets and explain the stepped plan seen from the footway.
  function whitePot(f: Face, seed: number, text = inscriptionsOnPots[Math.abs(seed) % 3]) {
    const foot = new THREE.CylinderGeometry(.202,.606,.107,4,1,false,Math.PI/4).toNonIndexed();
    onFace(g,f,foot.translate(0,.066,0),metal);
    panel(g,f,[.889,.027,.889],[0,.007,0],metal);
    panel(g,f,[.287,.103,.287],[0,.156,0],metal);
    const body = new THREE.Shape().moveTo(-.465,.874).lineTo(-.465,.339)
      .quadraticCurveTo(-.22,.349,-.131,.166).lineTo(.131,.166)
      .quadraticCurveTo(.22,.349,.465,.339).lineTo(.465,.874).closePath();
    onFace(g,f,new THREE.ExtrudeGeometry(body,{ depth: .812, bevelEnabled: false, curveSegments: 5 })
      .translate(0,0,-.406), white);
    // Each wing is folded metal, with narrow highlight ridges on three faces.
    const rib = (front: Face, x: number, z: number) => {
      const edge = (h: number) => [front(x-.018,h,z-.003),front(x,h,z+.016),front(x+.018,h,z-.003)];
      const top = edge(.869), bottom = edge(.412);
      ribbon(g,top.slice(0,2),bottom.slice(0,2),white);
      ribbon(g,top.slice(1),bottom.slice(1),crease);
    };
    for (const side of [-1,1]) {
      panel(g,f,[.237,.468,.561],[.528*side,.639,0],white);
      const end: Face = (u,h,d=0) => f(side*d,h,-side*u);
      for (const z of [-.242,-.192,-.142,.142,.192,.242]) rib(end,z,.6465);
      panel(g,f,[.199,.032,.548],[side*.546,.88,0],brass);
      g.add(new THREE.SphereGeometry(.029,8,4),brass,f(.645*side,.602));
      const face: Face = (u,h,z=0) => f(side*u,h,side*z);
      for (const x of [.488,.531,.574,.617]) {
        rib(face,x,.2805);
        rib(face,-x,.2805);
      }
      panel(g,face,[.246,.72,.054],[0,.527,.426],brass);
      panel(g,face,[.224,.697,.059],[0,.527,.431],white);
      for (const y of [.224,.823]) panel(g,face,[.084,.008,.007],[0,y,.461],brass);
      for (let j=0; j<4; j++) for (const sign of [-1,1]) {
        const y = .186 + j * .135;
        const strip = new THREE.Shape().moveTo(sign*.122,y)
          .quadraticCurveTo(sign*.213,y+.214,sign*.425,y+.201)
          .lineTo(sign*.425,y+.253)
          .quadraticCurveTo(sign*.213,y+.26,sign*.122,y+.059).closePath();
        onFace(g,face,new THREE.ShapeGeometry(strip,6).translate(0,0,.4085),shadow);
      }
      [...text].forEach((c,j) => paintedSign(g,face,font,c,[0,.635-j*.218,.463],.098,.132,brown));
    }
    flowers(f,seed);
  }
  function chain(f: Face, span: number, inset = .65, height = .602) {
    linkedChain(g, f, span - 2 * inset, height, metal);
  }
  return { white: whitePot, flowers, chain, metal, enamel: white, shadow, brass, brown, lilac };
}
