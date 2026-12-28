import * as THREE from 'three';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import site from './space-shanghai-jingan-site.json';

// Front elevation reference, showing the close square lattice, stone arches,
// recessed eight-spoke wheels and four ridge panels. Dimensions are estimated
// against the existing gate piers and the original 9 gallery bays.
// https://www.viewofchina.com/chinese-buddhist-temples/
// https://www.viewofchina.com/wp-content/uploads/2018/05/temple-gate.jpg
function palette(make: MaterialFactory) {
  const finish = (label: string, color: number, metal: number, rough: number, light: number) => {
    const material = make(color, metal, rough, light);
    material.name = 'Jingan tracery ' + label;
    return material;
  };
  return {
    cedar: finish('cedar', 0x9d502c, .04, .53, .19),
    red: finish('lacquer', 0x73351f, .09, .48, .17),
    wood: finish('lattice', 0x412218, .04, .63, .08),
    screen: finish('silk', 0x966449, .03, .75, .67),
    stone: finish('ashlar', 0xd3c0a8, .01, .81, .13),
    edge: finish('limestone', 0xe1d2bc, .03, .67, .21),
    cut: finish('carving', 0xa88e71, .02, .78, .11),
    dark: finish('patina', 0x423a30, .49, .54, .16),
    copper: finish('bronze', 0x9c7241, .47, .41, .38),
    gold: finish('gilt', 0xe1af50, .54, .33, .68),
  };
}
type Palette = ReturnType<typeof palette>;
const signs = [-1, 1];

function screens(g: CityGeometry, m: Palette) {
  // Recess the transom and set woven screens just inside the projecting
  // mullions. The narrow strips cross on separate planes like joined timber.
  const bars = new Members(g, m.wood);
  function bay(x: number, z: number, pitch: number, base: number, h: number, gate: boolean) {
    const cy = base + .52 * h, w = pitch - .32;
    if (gate) {
      g.box([w + .13, .67, .14], [x, base + h * .9, z - .19], m.cedar);
      g.box([w + .05, .48, .094], [x, base + .85, z - .162], m.red);
      g.box([w, h * .619, .021], [x, cy, z - .169], m.screen);
    }
    const height = h * .62;
    for (const s of signs) {
      g.box([w + .18, .108, .15], [x, cy + s * height / 2, z - .207], m.cedar);
      g.box([.112, height, .141], [x + s * w / 2, cy, z - .205], m.red);
    }
    const cols = gate ? 15 : 10, rows = gate ? 22 : Math.ceil(height / .22);
    for (let i = 1; i < cols; i++) {
      const u = x - w / 2 + w * i / cols;
      if ([-.3, 0, .3].some(t => Math.abs(u - x - t * pitch) < .055)) continue;
      bars.strut([u, cy - height / 2, z - .177], [u, cy + height / 2, z - .177], .046);
    }
    for (let i = 1; i < rows; i++) {
      const y = cy - height / 2 + height * i / rows;
      if ([.3, .65].some(t => Math.abs(y - base - t * h) < .091)) continue;
      bars.strut([x - w / 2, y, z - .199], [x + w / 2, y, z - .199], .044);
    }
    if (gate) for (const d of [-1, 1]) {
      g.box([.105, height + .12, .118], [x + d * pitch * .15, cy, z - .201], m.cedar);
    }
  }
  for (let i = -4; i <= 4; i++) {
    bay(i * 26.4 / 9, -37.2, 26.4 / 9, 6.47, 6.83, true);
    bay(i * 27.3 / 9, 1.79, 27.3 / 9, 16.46, 2.63, false);
  }
  for (const s of signs) for (let i = -1; i <= 1; i++) bay(s * 11.95 + i * 5.86 / 3, -.37, 5.86 / 3, 4.92, 4.86, false);
  bars.flush();
  for (const y of [7.78, 12.24, 12.99]) {
    g.box([26.67, .139, .31], [0, y, -37.36], m.red);
    g.box([26.69, .033, .026], [0, y + .025, -37.523], m.copper);
  }
  for (const x of [-14,-10,-6,-2,2,6,10,14]) {
    for (const [y, r] of [[6.63,.4],[6.84,.36],[12.34,.32],[12.49,.38]]) {
      g.add(new THREE.CylinderGeometry(r * .97, r, .14, 12), y < 7 ? m.edge : m.copper, [x,y,-38.35]);
    }
    g.box([.96,.19,1.12],[x,12.64,-38.54],m.cedar);
    for (const s of signs) g.beam([x+s*.2,12.42,-38.48],[x+s*.81,13.08,-38.51],.16,m.red,.19);
  }
}

// Intrados and radiating voussoirs follow the same curved section. Keep
// the lower 3.2 m of each passage completely clear for the folded leaves.
function arch(g: CityGeometry, m: Palette, x: number, radius: number) {
  const body = new Members(g,m.stone), band = new Members(g,m.edge), shadow = new Members(g,m.cut);
  const count = 24;
  const point = (i: number, d: number, z: number): Vec3 => {
    const a = Math.PI * i / count;
    return [x - (radius + d) * Math.cos(a), 3.22 + (1.15 + d) * Math.sin(a), z];
  };
  for (let i = 0; i < count; i++) {
    const a = point(i,0,-39.105), b = point(i+1,0,-39.105);
    const c = point(i+1,0,-38.49), d = point(i,0,-38.49);
    body.quad(a,[a[0],4.63,a[2]],[b[0],4.63,b[2]],b);
    body.quad(c,[c[0],4.63,c[2]],[d[0],4.63,d[2]],d);
    shadow.quad(a,b,c,d);
    for (const [inner,outer,z] of [[-.055,.006,-39.225],[.006,.21,-39.19],[.21,.263,-39.225]]) {
      const p = point(i,inner,z), q = point(i,outer,z), r = point(i+1,outer,z), t = point(i+1,inner,z);
      const strip = outer === .21 ? body : band;
      strip.quad(p,q,r,t);
      if (strip === band) {
        const inside = inner < 0 ? -39.09 : -39.19;
        const outside = outer > .21 ? -39.09 : -39.19;
        strip.quad(point(i,inner,inside),p,t,point(i+1,inner,inside));
        strip.quad(q,point(i,outer,outside),point(i+1,outer,outside),r);
      }
    }
    if (i % 2 === 1) {
      shadow.strut(point(i,.015,-39.191),point(i,.204,-39.191),.022);
      const pos=point(i-.5,.109,-39.192);
      g.add(new THREE.CylinderGeometry(.043,.078,.049,6).rotateX(-Math.PI/2),m.edge,pos);
    }
  }
  body.flush(); band.flush(); shadow.flush();
  for (const s of signs) {
    g.box([.318,.136,.34],[x+s*(radius+.104),3.22,-39.065],m.edge);
    g.box([.379,.39,.35],[x+s*(radius+.104),.195,-39.061],m.stone);
  }
}

function masonry(g: CityGeometry, m: Palette, s: number) {
  const x = s * 11.85, y = 2.74;
  // Broken joints in the stone facing. The dark backing plate stops just
  // behind the original bronze wheel, retaining all eight spokes.
  for (let i = 0; i < 10; i++) {
    const h = .563, v = (i + .5) * h;
    for (let j = -3; j <= 3; j++) {
      const u = j * 1.45 + (i%2)*.725;
      const left = Math.max(-2.873,u-.716), right = Math.min(3.15,u+.716);
      if (right-left < .04) continue;
      g.box([right-left,h-.017,.052],[x+s*(left+right)/2,v,-38.841],m.stone);
    }
  }
  for (const [v,h,d] of [[.19,.38,.17],[.46,.15,.24],[.61,.16,.136],[4.99,.19,.18],[5.41,.14,.23]]) {
    g.box([6.07,h,d],[s*11.99,v,-38.81-d/2],m.edge);
  }
  for (let i=0;i<5;i++) {
    g.box([5.16,.37,.096],[s*(17.6+i*5.2),.185,-38.868],m.cut);
    g.box([5.08,.095,.12],[s*(17.6+i*5.2),.39,-38.877],m.edge);
    g.box([.29,3.42,.19],[s*(15.09+i*5.2),2.01,-38.895],m.edge);
    const u = s * (17.6 + i * 5.2);
    for (let k=0;k<6;k++) {
      g.box([4.97,.018,.025],[u,.49+k*.537,-38.838],m.cut);
      for (const t of [-1,0,1]) {
        g.box([.018,.519,.03],[u+1.46*t+(k%2-.5)*.724,.7585+k*.537,-38.837],m.cut);
      }
    }
    g.box([5.11,.159,.32],[u,3.618,-38.896],m.edge);
  }
  const at = (a: number, r: number, z: number): Vec3 => [x + Math.cos(a)*r,y + Math.sin(a)*r,z];
  g.add(new THREE.CylinderGeometry(1.285,1.36,.063,32).rotateX(-Math.PI/2),m.dark,[x,y,-38.886]);
  for (const [r,w,z] of [[1.47,.052,-38.884],[1.28,.137,-38.945],[1.09,.046,-39.014],[.91,.035,-38.956],[.29,.055,-39.017]]) {
    g.add(new THREE.TorusGeometry(r,w,6,32),r===1.28?m.dark:r===1.47?m.edge:m.copper,[x,y,z]);
  }
  g.add(new THREE.CylinderGeometry(.203,.32,.24,12).rotateX(-Math.PI/2),m.copper,[x,y,-38.991]);
  for (let i=0;i<8;i++) {
    const a = i*Math.PI/4;
    g.beam(at(a,.26,-38.981),at(a,.95,-38.981),.067,m.copper);
    for (const t of signs) g.beam(at(a,.53,-38.982),at(a+t*.133,.83,-38.982),.063,m.copper);
  }
  for (let i=0;i<32;i++) {
    g.add(new THREE.CylinderGeometry(.034,.072,.079,6).rotateX(-Math.PI/2),m.copper,at(Math.PI*i/16,1.28,-39.08));
  }
}

// Stepped ridge courses and the gilded upturned tail at each end. Reliefs
// are abstract bosses, without attempting to invent any ridge lettering.
function ridge(g: CityGeometry, m: Palette) {
  const z = -31.75;
  g.box([16.95,.61,.47],[0,18.67,z],m.copper);
  for (const y of [18.47,18.59,18.79,18.91,19.01]) g.box([17.12,.05,.55],[0,y,z],m.gold);
  for (const x of [-5.17,-1.72,1.72,5.17]) {
    g.box([.8,.8,.65],[x,18.7,z],m.gold);
    g.box([.603,.592,.143],[x,18.7,z-.343],m.dark);
    g.add(new THREE.TorusGeometry(.168,.046,5,12),m.gold,[x,18.7,z-.414]);
    g.add(new THREE.CylinderGeometry(.06,.096,.075,6).rotateX(-Math.PI/2),m.gold,[x,18.7,z-.438]);
  }
  for (const s of signs) {
    const spine: Vec3[] = [[8.05,18.38],[8.55,18.63],[8.91,19.08],[8.77,19.55],[8.35,19.84],[8.23,20.33]].map(([x,y])=>[s*x,y,z]);
    const radii = [.43,.5,.42,.33,.205,.027];
    for (let i=1;i<spine.length;i++) {
      const a = new THREE.Vector3(...spine[i-1]), b = new THREE.Vector3(...spine[i]);
      const taper = new THREE.CylinderGeometry(radii[i],radii[i-1],a.distanceTo(b)+.059,8);
      const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());
      g.add(taper,m.gold,a.lerp(b,.5).toArray(),rotation);
    }
    for (const [x,y,r] of [[8.59,18.63,.33],[8.88,19.14,.22],[8.75,19.51,.156]]) {
      g.add(new THREE.TorusGeometry(r,.072,5,12),m.gold,[s*x,y,z-r-.09]);
    }
    g.beam([s*8.77,18.71,z],[s*9.42,19.42,z],.212,m.gold,.29);
    g.beam([s*8.44,18.55,z],[s*9.12,18.22,z],.33,m.copper,.34);
  }
}

export const jinganTracery: ShanghaiSite = {
  key: 'jinganTracery',
  ways: [],
  build: (_lots, material) => {
    const g = new CityGeometry(), m = palette(material);
    g.group.name = "Jing'an Temple carved screens and stone arches";
    g.group.position.set(site.anchor[0], -.44, site.anchor[1]);
    screens(g, m);
    arch(g, m, 0, 2.32);
    for (const s of signs) {
      arch(g, m, s * 7.1, 1.6);
      masonry(g, m, s);
    }
    ridge(g, m);
    const group = g.finish();
    const [[x0,z0], [x1,z1]] = site.frontage;
    const rotation = new THREE.Matrix4().makeRotationY(Math.atan2(z1 - z0, x0 - x1));
    for (const mesh of group.children as THREE.Mesh[]) mesh.geometry.applyMatrix4(rotation);
    return group;
  },
};
