import { riverFinish } from './space-bund-river-finish';
import { block, localFace, offsetPoint, type Plan } from './space-shanghai-block';
import { drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// OSM 298135192 / 71118319, with the old pumping station (862247024)
// left to bankQ06. The red track is a separate way from the cycle path.
// https://www.openstreetmap.org/way/730658599
// https://www.openstreetmap.org/way/441860473
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/53582/109760
// https://ghzyj.sh.gov.cn/nw2268/20230818/a9c04ab3cacf411795a891b91b12c1c7.html
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821124223432Q3&pos=1_4&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821111059825Q3&pos=0_0&z=1
// The groves north and east of the pump house open out over the detention
// tank site. Individual trunks, wall section and lamp spacing are estimated.
const north = 9283.8, bend = 9327.9, south = 9408;
const running: Plan = [[-3082.76,9280.79],[-3060.8,9326.27],[-3057.23,9348.24],
  [-3083.17,9401.21],[-3084.79,9409.98],[-3089.91,9458.1]];
const cycling: Plan = [[-3035.9,9279],[-3038.7,9302],[-3050.8,9343.7],
  [-3072,9384.3],[-3078.4,9399.1],[-3080.7,south],[-3082.7,9416.8]];
const spur: Plan = [[-3080.7,south],[-2984.5,9361.8]];
const at = (x: number, y: number, z: number): Vec3 => [x+3080,y,z-9340];
const bank = (z: number) => z <= bend ? -3149+11*(z-north)/44.1 : -3138+49.7*(z-bend)/174.2;
const inland = (z: number) => z < 9310.8 ? -3041.5+33.6*(z-9209.4)/101.4 :
  z < 9383.2 ? -3007.9+14.9*(z-9310.8)/72.4 : -2993+59.8*(z-9383.2)/376.1;
// Both ends are cut on a constant-z plane. AA07 uses x distances at the
// northern bend and AA08 measures perpendicular to the southern reach.
const shore = (z: number, d: number, y: number) => at(bank(z)+d*(1+
  (Math.hypot(1,49.7/174.2)-1)*Math.min(1,(z-north)/44.1)),y,z);

function finishes({g,finish}: ReturnType<typeof block>) {
  return {
    stone: new Members(g,exteriorFinish(finish('Flood wall and coping',0xa29e93,.04,.86,.064),'cladding')),
    slabs: new Members(g,riverFinish(finish('Paved walk',0x8b8784,.035,.81,.058),'esplanade')),
    dark: new Members(g,finish('Asphalt, bark and rails',0x373b34,.04,.83,.031)),
    track: new Members(g,exteriorFinish(finish('Rubber track',0x974e43,.01,.89,.06),'tarmac')),
    amber: new Members(g,finish('Lamp diffusers',0xffd59a,.04,.45,2.03)),
    shade: new Members(g,bedding(finish('Camphor shade',0x294d36,.012,.94,.025))),
    leaf: new Members(g,bedding(finish('Canopy',0x4a723c,.014,.93,.045))),
    green: new Members(g,bedding(finish('Young growth and grass',0x789449,.012,.94,.044))),
    spray: new Members(g,plantMaterial(finish('Outer shoots',0xa1c47b,.01,.91,.008))),
  };
}
type Finishes = ReturnType<typeof finishes>;

function quay(m: Finishes) {
  for (const [a,b] of [[north,bend],[bend,south]]) {
    const skin = (mat: Members, d: number, y: number, e: number, h: number) =>
      mat.quad(shore(a,d,y),shore(b,d,y),shore(b,e,h),shore(a,e,h));
    skin(m.stone,-.565,-1.23,-.565,.055);
    skin(m.dark,-.565,.055,-.565,.465);
    skin(m.stone,-.565,.465,-.565,2.695);
    skin(m.stone,-.65,2.695,-.65,2.985);
    skin(m.stone,-.65,2.985,.03,2.985);
    skin(m.stone,.03,2.985,.03,2.72);
    skin(m.stone,-.565,2.695,-.65,2.695);
    skin(m.slabs,.03,2.72,3.56,2.72);
    skin(m.stone,3.56,2.72,3.8,2.72);
    skin(m.green,3.8,2.72,11.5,-.18);
    for (const y of [3.27,3.77]) {
      skin(m.dark,-.31,y-.03,-.31,y+.03);
      skin(m.dark,-.31,y+.03,-.25,y+.03);
      skin(m.dark,-.25,y+.03,-.25,y-.03);
      skin(m.dark,-.25,y-.03,-.31,y-.03);
    }
    const count = Math.ceil((b-a)/2.26);
    for (let i=0;i<count;i++) {
      const z = a+(i+.5)*(b-a)/count;
      m.dark.strut(shore(z,-.28,2.96),shore(z,-.28,3.79),.063);
      if (i%2) continue;
      m.dark.quad(shore(z,-.576,.465),shore(z+.036,-.576,.465),
        shore(z+.036,-.576,2.695),shore(z,-.576,2.695));
    }
  }
  for (const z of [9294,9318,9342,9367,9394]) {
    const p = (d: number, y: number) => shore(z,d,y);
    m.dark.strut(p(3.5,2.7),p(3.5,3.13),.218,7);
    m.dark.chain([p(3.5,3.09),p(3.5,6.64),p(3.44,6.94),p(3.25,7.15),
      p(2.97,7.23),p(2.69,7.15),p(2.53,6.94),p(2.53,6.73)],.095,5);
    const [x,,s] = p(2.53,6.73), lamp = localFace(x,s,0);
    drum(m.dark,lamp,0,0,6.71,6.82,.244,.076,8,true);
    drum(m.amber,lamp,0,0,6.49,6.71,.149,.18,8,false,false);
    drum(m.dark,lamp,0,0,6.43,6.49,.094,.16,8,true,false);
    m.dark.strut(shore(z-.8,-.602,2.456),shore(z+.8,-.602,2.456),.19);
    m.amber.strut(shore(z-.71,-.719,2.456),shore(z+.71,-.719,2.456),.116);
  }
}

// The run narrows at the fork. Cut both paths at common stations so the
// west edge of the bike lane remains visible even where they almost touch.
function paths(m: Finishes) {
  function edge(plan: Plan, d: number, start: number) {
    const line = plan.map((_,i)=>offsetPoint(plan,i,d));
    return (z: number) => {
      if (z===north) return start;
      const i = line.findIndex(p=>p[1]>=z);
      const [a,b] = line[i-1], [x,y] = line[i];
      return a+(x-a)*(z-b)/(y-b);
    };
  }
  const left = edge(cycling,2.36,-3036.484-2.3774), right = edge(cycling,-2.36,-3036.484+2.3774);
  const outside = edge(running,1.825,-3081.31-2.0265), inside = edge(running,-1.825,-3081.31+2.0265);
  const stations = [north,9302,9326.27,9343.7,9347,9348.24,9350,9368,9384.3,9399.1,9401.21,south];
  for (let i=1;i<stations.length;i++) {
    const a = stations[i-1], b = stations[i];
    for (const bike of [false,true]) {
      const surface = bike ? m.dark : m.track, top = bike ? .047 : .07;
      const section = (z: number, t: number, h=top) => {
        const w = bike ? left(z) : outside(z);
        const e = bike ? right(z) : Math.min(inside(z),left(z)-.047);
        if (z===north && (t===.022 || t===.978)) {
          const line = bike ? .1 : .075;
          return at(t<.5 ? w+line : e-line,h,z);
        }
        return at(w+(e-w)*t,h,z);
      };
      for (const [u,v] of [[0,.022],[.022,.978],[.978,1]]) {
        (u===.022 ? surface : m.stone).quad(section(a,u),section(b,u),section(b,v),section(a,v));
      }
      surface.quad(section(a,0,-.12),section(b,0,-.12),section(b,0),section(a,0));
      surface.quad(section(b,1,-.12),section(a,1,-.12),section(a,1),section(b,1));
    }
    const count = Math.ceil(Math.hypot(b-a,left(b)-left(a))/1.114);
    for (let j=0;j<count;j++) {
      const z = a+(b-a)*(j+.5)/count, x = (left(z)+right(z))*.5;
      const dot = (k: number) => at(x+.076*Math.cos(k*Math.PI/3),.069,z+.076*Math.sin(k*Math.PI/3));
      for (let k=1;k<=4;k++) m.stone.triangle(dot(0),dot(k+1),dot(k));
    }
  }
}

function clearOf(plan: Plan, x: number, z: number, buffer: number) {
  for (let i=1;i<plan.length;i++) {
    const [a,b] = plan[i-1], dx = plan[i][0]-a, dz = plan[i][1]-b;
    const t = Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    if (Math.hypot(x-a-t*dx,z-b-t*dz)<buffer) return false;
  }
  return true;
}

function plantable(x: number, z: number, radius: number) {
  const r = radius*1.16;
  if (z<north+r || z>south-r || x<bank(z)+12+r || x>inland(z)-1-r) return false;
  if (Math.hypot(Math.max(0,-3108.6-x,x+3088),Math.max(0,9321.4-z,z-9342)) < r+1.3) return false;
  if (Math.hypot(x+3106.5,z-9284.9)<r+1.7) return false;
  return clearOf(running,x,z,r+1.95) && clearOf(cycling,x,z,r+2.5) && clearOf(spur,x,z,r+1.35);
}

function grove(m: Finishes) {
  let seed = 862247024;
  const random = () => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  const tau = Math.PI*2;
  // A single branch may span three batches. Record its normals before
  // splitting into materials so bright and shaded lobes join smoothly.
  const normals = new Map<string,Vec3>();
  const key = (x: number, y: number, z: number) => [Math.fround(x),Math.fround(y),Math.fround(z)].join('/');
  // Each crown has a high leader and two lower, offset branch masses.
  // The coarse volumes carry shade at river distance, while small cutout
  // sprigs break up the silhouette for viewers coming along the path.
  function cluster(x: number, y: number, z: number, r: number, h: number, sun: boolean) {
    const phase = random()*tau, ratio = .71+.29*random();
    const tip = at(x+(.5-random())*.55*r,y+h,z+(.5-random())*.48*r);
    const bottom = at(x,y,z);
    const low: Vec3[] = [], high: Vec3[] = [];
    for (let i=0;i<5;i++) {
      const a = phase+tau*i/5+.31*random(), size = (.79+.21*random())*r;
      low.push(at(x+Math.cos(a)*size,y+(.22+.22*random())*h,z+Math.sin(a)*size*ratio));
      high.push(at(x+Math.cos(a+.34)*size*.85,y+(.76+.16*random())*h,z+Math.sin(a+.34)*size*.85*ratio));
    }
    const [cx,cy,cz] = at(x,y+.47*h,z);
    for (const p of [tip,bottom,...low,...high]) {
      normals.set(key(...p),[(p[0]-cx)/r,(p[1]-cy)*2/h,(p[2]-cz)/(r*ratio)]);
    }
    for (let i=0;i<5;i++) {
      const j = (i+1)%5;
      m.shade.triangle(bottom,low[i],low[j]);
      (sun || random()>.56 ? m.leaf : m.shade).quad(low[i],high[i],high[j],low[j]);
      (sun && random()>.41 ? m.green : m.leaf).triangle(high[i],tip,high[j]);
    }
  }
  function tree(x: number, z: number, r: number, h: number) {
    const angle = tau*random(), tilt = random()*.6-.3;
    const fork = at(x+tilt,h*.34,z+.19);
    const sun = random()>.43;
    m.dark.strut(at(x,-.22,z),fork,.076*r,5);
    cluster(x+tilt,h*.39,z,.82*r,.61*h,sun);
    for (const side of [0,1]) {
      const t = angle+side*(2.34+random()*.96);
      const dx = x+.425*r*Math.cos(t), dz = z+.425*r*Math.sin(t);
      const lo = .22+.16*random();
      m.dark.strut(fork,at(dx,h*(lo+.25),dz),.049*r,3);
      cluster(dx,h*lo,dz,(.47+.18*random())*r,(.38+.18*random())*h,side===1 && sun);
    }
    for (let i=0;i<19;i++) {
      const a = i*2.39996+angle, dx = Math.cos(a), dz = Math.sin(a);
      const lift = .32+.47*random(), reach = Math.min(.91,1.61-lift*1.31);
      const width = r*(.102+.122*random()), rise = (.102+.15*random())*h;
      const p = (s: number, u: number) => at(x+(reach-.34+.36*u)*r*dx-s*width*dz,
        lift*h+rise*u,z+(reach-.34+.36*u)*r*dz+s*width*dx);
      m.spray.quad(p(-1,0),p(-1,1),p(1,1),p(1,0),.002,.995,.445,.005);
    }
    // Vary the low per-tree mound under the canopy. Its rim sinks into
    // the shared park surface at world y=-.75, hiding overlapping skirts.
    const centre = at(x,.07+.19*random(),z), rim: Vec3[] = [];
    for (let i=0;i<8;i++) {
      const a = angle+i*tau/8, d = r*(.77+.27*random());
      rim.push(at(x+d*Math.cos(a),-.13,z+d*Math.sin(a)));
    }
    for (let i=0;i<8;i++) m.shade.triangle(centre,rim[(i+1)%8],rim[i]);
  }

  // Position the stands independently so the small riverside group
  // survives even where the more extensive northern canopy is dense.
  const trunks: Plan = [];
  function stand(cx: number, cz: number, rx: number, rz: number, count: number, scale: number) {
    for (let i=0;i<count*35 && count>0;i++) {
      const angle = tau*random(), d = Math.sqrt(random());
      const z = cz+Math.sin(angle)*d*rz, x = cx+Math.cos(angle)*d*rx+(z-cz)*.24;
      const r = (3.62+2.02*random())*scale;
      if (!plantable(x,z,r) || trunks.some(([u,v]) => Math.hypot(x-u,z-v)<4.87*scale)) continue;
      trunks.push([x,z]);
      tree(x,z,r,r*(2.21+.91*random()));
      count--;
      i=-1;
    }
  }
  stand(-3115,9304,19,23,19,1.02);
  stand(-3088,9301,18,19,11,.98);
  stand(-3076,9330,10,25,9,.89);
  stand(-3053,9300,14,26,9,.94);
  stand(-3026,9323,23,35,16,1.05);
  stand(-3027,9358,18,20,9,.92);
  stand(-3113,9369,5.6,25,7,.76);
  stand(-3099,9395,8,14,5,.85);
  stand(-3040,9397,25,11,8,.84);
  // Broken drifts of lower growth, including the gap in front of the
  // pump-house windows. These keep the lower branches clear of the track.
  for (let i=0;i<72;i++) {
    const [u,v] = trunks[Math.floor(random()*trunks.length)];
    const a = tau*random(), d = 2.48+3.7*random();
    const x = u+d*Math.cos(a), z = v+d*Math.sin(a), r = 1.12+1.49*random();
    if (plantable(x,z,r)) cluster(x,-.23,z,r,.84+random()*1.57,random()>.35);
  }
  for (const z of [9320,9322,9323.4,9337.3,9339,9340.4,9343,9345]) {
    const x = bank(z)+15.8+random()*1.54;
    if (plantable(x,z,1.66)) cluster(x,-.2,z,1.66,1.1+.63*random(),true);
  }
  for (const foliage of [m.shade,m.leaf,m.green]) foliage.flush(geometry=>{
    const {position:p,normal:n} = geometry.attributes;
    for (let i=0;i<p.count;i++) {
      const v = normals.get(key(p.getX(i),p.getY(i),p.getZ(i)));
      if (!v) continue;
      const x = v[0]+.22*n.getX(i), y = v[1]+.22*n.getY(i), z = v[2]+.22*n.getZ(i);
      const len = Math.hypot(x,y,z);
      n.setXYZ(i,x/len,y/len,z/len);
    }
  });
}

export const bankAA06: ShanghaiSite = {
  key: 'bankAA06', ways: [],
  build(lots, material) {
    const site = block('Old Yaohua riverside grove',[-3080,9340],lots,material);
    const m = finishes(site);
    quay(m);
    paths(m);
    grove(m);
    for (const batch of [m.stone,m.slabs,m.dark,m.track,m.amber,m.spray]) batch.flush();
    return site.group();
  },
};
