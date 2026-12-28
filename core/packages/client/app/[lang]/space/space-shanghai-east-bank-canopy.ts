import * as THREE from 'three';
import { localFace, panel, type Lot } from './space-shanghai-block';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// 滨江大道公园，国际会议中心江侧。区绿化管理部门 2026 年 1 月的四处临迁清单
// 涉及三角枫、女贞、乌桕与灌木地被，不能据此推定逐株位置或迁回情况。
// https://www.pudong.gov.cn/zwgk/14482.gkml_ywl_lhlygl/2026/22/350020.html
// https://www.shanghai.gov.cn/nw4411/20241016/3647ad6d753041bd85e20e435c0b75be.html
// 下列树姿、株距、花境、木座椅和夜间标识为区域参考下的尺度估算。
// 原点与方向取 northQuays 石材下层步道第 25 段内沿，距起点 0–68.71 m。
// +d 朝江，原铺装 0–3.4 m，栏杆在 4.2 m。36 m 后草坡贴近，花境收窄。
const heading = Math.atan2(63.053, -27.301);
const bank = localFace(-725.333, 1273.768, heading);
const path = .55, soil = .746, circle = Math.PI * 2;
type Finish = THREE.Material;

export function eastBankCanopy(_lots: Lot, material: MaterialFactory) {
  const g = new CityGeometry();
  g.group.name = 'Binjiang Avenue | Convention Center lower walk';
  const finish = (name: string, color: number, metal = .025, rough = .82, light = 0) => {
    const m = material(color, metal, rough, light);
    m.name = 'East bank canopy / ' + name;
    return m;
  };
  const granite = finish('Flamed granite', 0xbcb6a9);
  const reveal = finish('Recessed joint', 0x635f53);
  const iron = finish('Graphite steel', 0x434c4a, .63, .43);
  const cap = finish('Brushed caps', 0x969c95, .79, .34);
  const guide = finish('Recessed diffuser', 0xffdfa4, .06, .39, 1.2);
  const timber = [finish('Oiled ash', 0xaf7745), finish('Ash heartwood', 0x98633d)];
  const earth = finish('Composted bark', 0x514135);
  const wood = finish('Trunks and roots', 0x6c5949);
  const green = [finish('Evergreen', 0x345b39), finish('Outer branches', 0x517440),
    finish('New shoots', 0x779d4b), finish('Sun tips', 0x9ab95e)];
  const grass = [finish('Sedges', 0x647f46), finish('Rushes', 0x91a963)];
  const petals = [finish('Lavender spikes', 0xa68fc3), finish('Ivory flowers', 0xf8e7bf)];
  let seed = 71118583;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const box = (m: Finish, u: number, y: number, d: number, w: number, h: number, depth: number) =>
    panel(g, bank, [w,h,depth], [u,y,d], m);
  const rod = (m: Finish, a: Vec3, b: Vec3, base: number, tip: number, sides = 6) => {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const axis = end.clone().sub(start);
    const geo = new THREE.CylinderGeometry(tip, base, axis.length(), sides, 1, sides<9);
    g.add(geo, m, start.lerp(end,.5).toArray(),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), axis.normalize()));
  };

  // Folded leaves and curving blades share one vertex buffer per finish.
  // Explicit reverse winding keeps the underside when baking to glTF.
  const blades = new Map<Finish, number[]>();
  function leaf(m: Finish, u: number, y: number, d: number, angle: number,
    reach: number, height: number, sag: number, width: number) {
    const x = Math.cos(angle), z = Math.sin(angle);
    const side = (w: number) => bank(u + x*reach*.48 - z*w, y + height*.63 + sag, d + z*reach*.48 + x*w);
    const a = bank(u,y,d), b = side(-width), c = side(width);
    const end = bank(u + x*reach, y + height, d + z*reach);
    const arr = blades.get(m) ?? [];
    arr.push(...a,...b,...c, ...b,...end,...c, ...a,...c,...b, ...b,...c,...end);
    blades.set(m, arr);
  }
  // A rough crown core supports silhouette leaves. Perturb by direction
  // rather than by vertex index so that neighbouring faces stay welded.
  function crown(u: number, y: number, d: number, r: number, h: number, tone: number, tree: boolean) {
    const body = new THREE.IcosahedronGeometry(1, tree ? 1 : 0);
    const pos = body.getAttribute('position'), phase = rand()*circle;
    const radial = (x: number, z: number) => 1 + .16*Math.sin(x*4.6+phase)*Math.cos(z*6.1-phase);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), k = radial(x,z);
      pos.setXYZ(i, x*k*r, pos.getY(i)*k*h, z*k*r*.88);
    }
    body.computeVertexNormals();
    const normals = body.getAttribute('normal'), normal = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      normal.set(pos.getX(i)/(r*r),pos.getY(i)/(h*h),pos.getZ(i)/(.88*r)**2).normalize();
      normal.multiplyScalar(1.48).add(new THREE.Vector3().fromBufferAttribute(normals,i)).normalize();
      normals.setXYZ(i,normal.x,normal.y,normal.z);
    }
    body.rotateY(-heading);
    g.add(body, green[tone], bank(u,y,d));
    for (let i = 0; i < (tree ? 38 : 8); i++) {
      const angle = phase + i*2.4, v = rand()*1.85-.9, t = Math.sqrt(1-v*v);
      const x = t*Math.cos(angle), z = t*Math.sin(angle), k = radial(x,z)*.76;
      leaf(green[tone + (rand() < .74 ? 1 : 0)], u + r*x*k,y + h*v*k,d + r*z*k*.88,
        angle, r*t*(.32+rand()*.19), h*(v*.42+.08), .047, r*(.055+rand()*.047));
    }
    // Small, partly hanging sprays break the lower outline where it
    // silhouettes against the sky at eye level. Keep roots inside the core.
    if (!tree) return;
    for (let i = 0; i < 9; i++) {
      const a = phase + i*2.4, x = Math.cos(a), z = Math.sin(a);
      const t = .76 + .27*Math.cos(a*2.5);
      const s = u+x*r*t, level = y-h*(.34+.32*Math.sin(a*3)), out = d+z*r*t*.82;
      const rootU = u+x*r*.34, rootY = y-h*.22, rootD = d+z*r*.34;
      rod(wood,bank(rootU,rootY,rootD),bank(s,level,out),.012,.004,4);
      for (let j = 0; j < 6; j++) {
        const f = .089*j, turn = j%2 ? .93 : -.93;
        leaf(green[tone+j%2],s+(rootU-s)*f,level+(rootY-level)*f,out+(rootD-out)*f,
          a+turn,.165+.055*Math.cos(a+j),.076*Math.sin(a+j)-.046,.057,.049);
      }
    }
  }
  function sapling(u: number, d: number, height: number, spread: number, tone: number) {
    const phase = rand()*circle, lean = (rand()-.5)*.48;
    const base = bank(u, soil-.05, d), elbow = bank(u-.06,soil+1.04,d+.03);
    const fork = bank(u+lean,soil+1.87,d-.08);
    rod(wood, base, elbow, .143,.093,9);
    rod(wood, elbow, fork, .096,.084,9);
    for (let i = 0; i < 6; i++) {
      const a = phase + circle*i/6;
      rod(wood, bank(u,soil+.23,d),bank(u+.35*Math.cos(a),soil-.024,d+.35*Math.sin(a)),.063,.021);
    }
    for (let i = 0; i < 6; i++) {
      const a = phase + 2.4*i, x = Math.cos(a), z = Math.sin(a);
      const reach = spread*(i === 5 ? .22 : .75+rand()*.25);
      const top = soil + height*(.59+.07*i+.05*rand());
      const knee = bank(u+lean+x*reach*.54,soil+1.94+(top-soil-2)*.59,d+z*reach*.37);
      rod(wood, fork, knee, .066,.039);
      for (const turn of [-1,1]) {
        const s = u+x*reach-z*.33*turn, t = d+z*reach*.83+x*.33*turn;
        const y = top+turn*.23;
        rod(wood, knee, bank(s,y,t), .04,.013);
        crown(s,y,t,spread*(.45+rand()*.24), .51+rand()*.45, Math.min(2,tone+(i>3?1:0)), true);
      }
    }
    // Perforated split grate leaves a central opening for the root flare.
    for (const side of [-1,1]) {
      box(iron,u,soil+.012,d+side*.56,1.16,.032,.042);
      box(iron,u+side*.56,soil+.012,d,.042,.032,1.08);
      for (let i = -8; i <= 8; i++) {
        const off = i*.063, bore = Math.sqrt(Math.max(0,.27**2-off**2));
        box(iron,u+off,soil+.014,d+side*(.54+bore)/2,.035,.018,.54-bore);
      }
    }
  }
  function bed(from: number, to: number, depth: number, trees: number[]) {
    const w = to-from, middle = (from+to)/2, front = .19, mid = front-depth/2;
    box(earth,middle,(soil-.86)/2,mid,w-.11,soil+.86,depth-.13);
    for (const edge of [front-.042, front-depth+.042]) {
      box(granite,middle,.546,edge,w,.468,.084);
      box(reveal,middle,.783,edge,w,.008,.084);
      box(granite,middle,.811,edge,w+.028,.05,.103);
    }
    for (const side of [-1,1]) {
      box(granite,middle+side*(w-.084)/2,.566,mid,.084,.54,depth-.168);
    }
    for (const station of trees) {
      sapling(station,mid,4.56+rand()*1.42,1.42+rand()*.43,rand()>.55?1:0);
    }
    for (let s = from+.22; s < to-.2; s += .232+rand()*.128) {
      if (trees.some(t => Math.abs(s-t)<.66)) continue;
      if (depth>1) {
        const r = .31+rand()*.23;
        crown(s,soil+.15,mid-.2+rand()*.47,r,r*(.72+rand()*.47),Math.floor(rand()*2),false);
      }
      const d = front-.16-rand()*.13, h = .24 + .22*rand();
      for (let j = 0; j < 10; j++) {
        const a = j*2.4, r = rand()*.23+.065;
        leaf(grass[j%2],s,soil,d,a,r,h*(1.2-r*2),.13,.012+.014*rand());
      }
      if (Math.sin(s*1.66)+rand()>.71) {
        const top = bank(s+.05,soil+h+.12,d);
        rod(green[1],bank(s,soil,d),top,.007,.003,4);
        for (let j = 0; j < 6; j++) {
          leaf(petals[Math.floor(s/3)%2],s+.05,soil+h+.12-j*.018,d,j*2.4,.047,.051,.016,.019);
        }
      }
    }
  }
  bed(1.2,11.1,1.91,[4.9]);
  bed(12.8,22.3,2.05,[14.72]);
  bed(23.3,33.1,1.75,[24.65,30.78]);
  bed(39.2,48.6,.48,[]);
  bed(51.6,65.9,.48,[]);

  // River-facing 1.92 m seats. Keep all feet, slats and low-level
  // optics inside the first 0.82 m, off the continuous walking line.
  function seat(u: number) {
    for (const side of [-1,1]) {
      const s = u+side*.698;
      box(iron,s,path+.025,.52,.113,.05,.46);
      box(iron,s,path+.184,.52,.078,.31,.12);
      box(iron,s,path+.355,.52,.069,.06,.46);
      g.beam(bank(s,path+.36,.29),bank(s,path+.821,.213),.038,iron);
      for (const d of [.343,.697]) box(cap,s,path+.056,d,.037,.012,.037);
      g.beam(bank(s,path+.394,.67),bank(s,path+.624,.65),.032,iron);
      box(timber[1],s,path+.635,.465,.061,.034,.41);
    }
    box(iron,u,path+.308,.52,1.58,.07,.069);
    for (let j = 0; j < 6; j++) {
      box(timber[j%2],u,path+.416,.343+.074*j,1.92,.063,.067);
      for (const side of [-1,1]) {
        g.add(new THREE.CylinderGeometry(.007,.007,.003,6),cap,bank(u+side*.698,path+.448,.343+.074*j));
      }
    }
    for (let j = 0; j < 4; j++) box(timber[(j+1)%2],u,path+.533+.086*j,.293-j*.014,1.92,.078,.039);
    box(guide,u,path+.317,.557,1.27,.016,.009);
  }
  for (const u of [8.4,19.2,43.62,59.3]) seat(u);
  for (const u of [2.05,10.68,17.1,25.61,32.52,40.05,48,55.9,65.2]) {
    box(iron,u,path+.304,.295,.106,.608,.114);
    box(cap,u,path+.032,.295,.146,.064,.153);
    box(guide,u,path+.535,.353,.086,.057,.01);
    box(iron,u,path+.574,.365,.108,.019,.048);
    box(cap,u,path+.614,.295,.112,.012,.121);
  }
  // Saw cuts in the original honed stone. No second pavement plane.
  for (let u = 1.2; u < 68; u += 1.2) {
    box(reveal,u,path+.001,.96,.008,.004,1.52);
    box(reveal,u+.6,path+.001,2.545,.008,.004,1.63);
  }
  box(reveal,34.35,path+.001,1.725,68.54,.004,.009);
  for (const [m,vertices] of blades) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(vertices.length/3*2),2));
    geo.computeVertexNormals();
    g.add(geo,m);
  }
  return g.finish();
}
