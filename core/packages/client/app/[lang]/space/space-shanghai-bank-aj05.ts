import { between, block, front, planPoint, scaled, type Plan, type Point } from './space-shanghai-block';
import { box, drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// CCTN site plan and 1F plan, south wing facing Yaoyuan Road. Three
// planted areas interrupted by the two entrances, with planting returning
// along the east end. The two highway edges follow OSM 1363028143.
// https://www.gooood.cn/shanghai-junkang-finacial-plaza-by-cctn-architectural-design.htm
// https://www.openstreetmap.org/relation/14895239
const datum: Point = [-3060,8929];
const grade = -.16;
const street = front([31.74,50.01],[-14.29,67.73]);
const tau = 2*Math.PI;
const ray = (angle: number, r = 34): Point =>
  [r*Math.cos(angle*tau/360),r*Math.sin(angle*tau/360)];
const kerb = (angle: number) => {
  const [x,z] = ray(angle,1);
  return ray(angle,81.4/(z+.3705*x));
};

// Take the notch out to the actual 1F sill, not the overhanging office
// floors. Only the two short arcs at the ends touch the central plaza.
function apron(): Plan {
  const [a,b,c,d,e,f] = scaled([[-6.7,30.9],[13.8,25],[25.83,35],
    [31.74,50.01],[-14.29,67.73],[-17.36,59.77]],1.038,[7,40]);
  const meet = (p: Point, q: Point) => {
    const u = q[0]-p[0], v = q[1]-p[1], s = p[0]*u+p[1]*v, l = u*u+v*v;
    return between(p,q,(Math.sqrt(s*s+l*(34*34-p[0]*p[0]-p[1]*p[1]))-s)/l);
  };
  const east = meet(b,c), west = meet(a,f);
  const azimuth = ([x,z]: Point) => Math.atan2(z,x)*360/tau;
  const path: Plan = [kerb(112),kerb(36)];
  for (let i = 36; i < azimuth(east); i++) path.push(ray(i));
  path.push(east,c,d,e,f,west);
  for (let i = Math.ceil(azimuth(west)); i <= 112; i++) path.push(ray(i));
  return path;
}

export const bankAJ05: ShanghaiSite = {
  key: 'bankAJ05', ways: [], requires: ['relation/14895239'],
  build(lots,material) {
    const {g,finish,group} = block('Junkang south shop gardens',datum,lots,material);
    const paving = exteriorFinish(finish('Stone forecourt',0xb8b3a5,.04,.81,.06),'court');
    const stone = new Members(g,exteriorFinish(finish('Pale granite coping',0xd0c9b9,.065,.76,.084),'cladding'));
    const inlay = new Members(g,finish('Dark grey borders',0x6a6b64,.12,.68,.046));
    const bronze = new Members(g,finish('Bronzed lamp standards',0x766451,.48,.5,.106));
    const lamp = new Members(g,finish('Recessed lights',0xffdfa8,.08,.44,1.77));
    const bark = new Members(g,finish('Dark trunks',0x514438,.03,.89,.024));
    const low = new Members(g,bedding(finish('Hedge and shade',0x2d5036,.012,.94,.033)));
    const mid = new Members(g,bedding(finish('Broad leaves',0x52783e,.01,.92,.043)));
    const high = new Members(g,bedding(finish('New growth',0x829945,.01,.92,.049)));
    g.extrude({points:apron()},-.43,.43+grade,paving);

    const strip = (m: Members, l: number, r: number, z: number, w: number, y = grade+.007) =>
      m.quad(street(l,y,z+w/2),street(r,y,z+w/2),street(r,y,z-w/2),street(l,y,z-w/2));
    // Two separate canopies already belong to G05. Meet their threshold
    // at local 0.305 m. Keep the central space between them for the hedge.
    for (const x of [-12.2,11.5]) {
      for (let j = 0; j < 3; j++) {
        const h = .305-j*.155, w = 5.47+j*.44, d = 1.15+j*.44;
        box(stone,street,x,(h+grade)/2,d,w,h-grade,.44);
        strip(inlay,x-w/2+.04,x+w/2-.04,d+.141,.046,h+.007);
        if (j === 0) box(stone,street,x,.245,.783,w,.12,.31);
        for (const s of [-1,1]) box(lamp,street,x+s*(w/2-.46),h-.069,d+.228,.44,.028,.017);
      }
      for (const sign of [-1,1]) {
        const u = x+sign*2.69;
        box(inlay,street,u,grade+.004,6.25,.136,.012,7.94);
        for (const d of [3.38,6.58,9.78]) {
          drum(bronze,street,u,d,grade,grade+.018,.157,.157,8);
          drum(lamp,street,u,d,grade+.018,grade+.027,.105,.105,8);
        }
      }
    }
    // Parallel stone joints keep a clear pedestrian band in front of the
    // entrances. The short transverse seams stop at the edges of the beds.
    for (const z of [10.39,10.66,14.52,14.76]) strip(inlay,-46,53,z,.079);
    for (let i = -10; i <= 11; i++) box(inlay,street,i*4.56,grade+.003,12.59,.035,.009,3.78);
    for (let i = 0; i < 3; i++) {
      const p = kerb(112), q = kerb(36), f = front(q,p);
      const len = Math.hypot(p[0]-q[0],p[1]-q[1]);
      box(i === 1 ? inlay : stone,f,0,grade-.046,-.079-.121*i,len-1.32,.139,.122);
    }

    let seed = 14895239;
    const random = () => {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      return seed / 4294967296;
    };
    // A branch bears a cluster with two irregular rims. Dark lower
    // leaves remain visible below the lighter upper whorl.
    function cluster(x: number, z: number, h: number, r: number, height: number, shade: Members, tip: Members) {
      const angle = random()*tau;
      const ring = (level: number, radius: number, turn: number) =>
        Array.from({length:5},(_,j) => {
          const a = angle+(j+turn+random()*.18)*tau/5;
          const d = radius*r*(.78+random()*.4);
          return street(x+d*Math.cos(a),h+height*(level+random()*.28),z+.93*d*Math.sin(a));
        });
      const lower = ring(height < .6 ? -.17 : -.47,1,0), upper = ring(.25,.84,.36);
      const bottom = street(x,h-height*.85,z), top = street(x+.12*r,h+height,z-.17*r);
      for (let j = 0; j < 5; j++) {
        const k = (j+1)%5;
        shade.triangle(bottom,lower[j],lower[k]);
        if (height < .6) {
          tip.triangle(top,lower[k],lower[j]);
          continue;
        }
        shade.triangle(lower[j],upper[j],lower[k]);
        (j%2 ? shade : tip).triangle(upper[j],upper[k],lower[k]);
        tip.triangle(top,upper[k],upper[j]);
      }
    }
    function tree(x: number, z: number, height: number, radius: number) {
      const angle = random()*tau;
      const fork = street(x+.11,height*.34,z+.12);
      bark.strut(street(x,grade,z),fork,.038*height,6);
      for (let j = 0; j < 5; j++) {
        const a = angle+2.4*j, d = (j === 4 ? .09 : .48+.17*random())*radius;
        const u = x+d*Math.cos(a), v = z+d*Math.sin(a);
        const y = height*(j === 4 ? .79 : .52+j*.035+random()*.1);
        const elbow = street(x+.52*(u-x),height*.46,z+.52*(v-z));
        bark.strut(fork,elbow,.019*height,4);
        bark.strut(elbow,street(u,y,v),.012*height,3);
        cluster(u,v,y,radius*(.48+.19*random()),height*.219,j < 3 ? low : mid,j > 2 ? high : mid);
      }
    }
    // Rounded planting beds follow the storefront in plan. The return
    // and curb gardens frame the passage beside the southeast wing.
    function bed(x: number, z: number, w: number, depth: number, radius: number, count: number) {
      function outline(offset: number) {
        const points: Plan = [];
        for (let corner = 0; corner < 4; corner++) {
          const u = x+(corner === 0 || corner === 3 ? 1 : -1)*(w/2-radius);
          const v = z+(corner < 2 ? 1 : -1)*(depth/2-radius);
          for (let i = 0; i <= 3; i++) {
            const a = (corner+i/3)*tau/4;
            points.push(planPoint(street,u+(radius+offset)*Math.cos(a),v+(radius+offset)*Math.sin(a)));
          }
        }
        return points;
      }
      const outer = outline(0), inner = outline(-.218);
      g.extrude({points:outer,holes:[inner]},grade-.014,.31,stone.material);
      g.extrude({points:inner},grade,.216,low.material);
      const rows = Math.max(1,Math.floor((depth-.37)/1.23));
      const columns = Math.max(1,Math.floor((w-.37)/1.36));
      for (let i = 0; i < rows; i++) for (let j = 0; j < columns; j++) {
        const u = x+((j+.5)/columns-.5)*(w-.82);
        const v = z+((i+.5)/rows-.5)*(depth-.82);
        const h = .18+.15*random();
        cluster(u,v,h,.64+.26*random(),h+.12,low,random()>.19 ? mid : high);
      }
      for (let i = 0; i < count; i++) {
        const t = (i+.5)/count-.5;
        const u = x+(w > depth ? t*w : .2), v = z+(w > depth ? .13 : t*depth);
        tree(u,v,5.15+random()*2.8,z > 14 ? 1.54 : 1.86+random()*.91);
      }
    }
    bed(-22.6,5.07,12.73,6.45,2.24,2);
    bed(-.42,5.11,15.21,6.29,1.67,3);
    bed(21.22,4.72,10.47,5.87,1.47,2);
    bed(28.36,-5.34,3.38,12.48,1.21,2);
    bed(42.7,2.8,7.63,9.61,1.52,2);
    bed(-37.66,16.09,19.2,2.16,.82,3);
    bed(-3.21,16.27,7.86,1.63,.71,0);
    bed(47.38,16.72,16.53,2.57,1.13,3);
    // Low granite seating ledges and shielded lights integrated in the
    // planter faces, away from the shop steps and street crossing.
    for (const x of [-22.6,-.42,21.22]) {
      const d = x > 12 ? 7.88 : 8.51;
      box(stone,street,x,.031,d,6.45,.386,.61);
      for (let j = 0; j < 4; j++) box(bronze,street,x,.251,d-.2+j*.132,6.48,.064,.11);
      box(lamp,street,x,.116,d+.312,5.94,.034,.029);
    }
    for (const x of [-33.36,-15.65,14.62,32.73,47.83]) {
      const d = 9.23;
      drum(bronze,street,x,d,grade,.27,.153,.104,6,false,false);
      drum(bronze,street,x,d,.27,3.72,.086,.061,6,false,false);
      drum(bronze,street,x,d,3.72,3.85,.066,.279,7,false,false);
      drum(lamp,street,x,d,3.85,4.16,.251,.27,7,false,false);
      drum(bronze,street,x,d,4.16,4.24,.313,.128,8);
    }
    for (const batch of [stone,inlay,bronze,lamp,bark,low,mid,high]) batch.flush();
    const result = group();
    result.userData.reconstruction = {
      source: 'CCTN Junkang Financial Plaza site plan and floor 1, OSM 1363028143 and relation/14895239',
      estimated: ['planter dimensions', 'paving joints', 'planting', 'stairs and lighting'],
    };
    return result;
  },
};
