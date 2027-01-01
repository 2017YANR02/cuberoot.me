import { landing } from './space-shanghai-banks31-nanmatou-docks';
import { rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { elevatedFront, pitchedWing, shiboBeds } from './space-shanghai-banks31-nanmatou-nanpu-court';
import {
  nanmatouWalkKey, nanmatouWalkWay, plinthBottom, shiboAxis, shiboCourtKey, shiboCourtWay, shiboWings, siteAxis,
} from './space-shanghai-banks31-nanmatou-plan';
import { length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { lift, spanDeck } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

// East Bank, December 2018. The riverside public walk passes over the
// low quay. Keep the game's original 2 m path and the same 4.5% grade.
// A plain apron and two white railings take the place of a 12 m box.
export const quayWalkSite: ShanghaiSite = {
  key:nanmatouWalkKey, ways:[nanmatouWalkWay],
  build(lots,material) {
    const k = landing('Nanmatou high walk',lots,material,[0,0],[1,0],[255,5364]);
    const {g,frame,m} = k;
    g.extrude({points:k.outline(nanmatouWalkWay)},plinthBottom,-.064-plinthBottom,m.vault.material);
    const centre: Plan = [[261,5347.3],[257.8,5354.4],[255.2,5368.1],
      [252.5,5375.5],[249.43,5380.05]];
    const normal = ([x,z]: Point,[u,v]: Point): Point=>{
      const w = Math.hypot(u-x,v-z);
      return [(v-z)/w,(x-u)/w];
    };
    let distance = length([263.7,5341.4],centre[0]);
    const at = centre.map(([x,z],i)=>{
      const a = centre[Math.max(0,i-1)], b = centre[Math.min(i+1,centre.length-1)];
      if (i>0) distance+=length(a,centre[i]);
      const [nx,nz] = normal(a,b), y = .01+.045*distance;
      return (u: number,h: number) => frame(x+nx*u,y+h,z+nz*u);
    });
    const strip = (r: number,h: number) => at.map(f=>f(r,h));
    spanDeck(g,m.floor.material,strip(2.25,-.037),strip(-2.25,-.037),.369);
    for (const side of [-1,1]) {
      const edge = strip(side*2.16,-.04);
      m.white.chain(edge,.245,4,false,.351);
      m.white.chain(edge.map(p=>lift(p,1.146)),.107);
      m.trim.chain(edge.map(p=>lift(p,.182)),.069);
      for (let j=1;j<edge.length;j++) {
        const [x,y,z] = edge[j-1], [u,v,w] = edge[j];
        // Individual downlights are mounted inside the handrail. The
        // centre road surface remains the existing walk at its own grade.
        const span = Math.hypot(u-x,w-z), n = Math.ceil(span/.171);
        const lamps = Math.round(span/2.142);
        for (let i=0; i<lamps; i++) {
          const point = (off: number,h: number): Vec3 => {
            const t = (i+.5)/lamps+off/span;
            return [x+t*(u-x),y+t*(v-y)+h,z+t*(w-z)];
          };
          m.trim.strut(point(-.157,1.067),point(.157,1.067),.183,4,.102);
          m.light.strut(point(-.113,1.005),point(.113,1.005),.148,4,.073);
        }
        for (let i=0; i<n; i++) {
          const t = i/n, a: Vec3 = [x+t*(u-x),y+t*(v-y),z+t*(w-z)];
          m.white.strut(a,lift(a,1.146),i%5 ? .034 : .076);
        }
      }
      const end = edge[edge.length-1];
      m.white.strut(end,lift(end,1.146),.08);
    }
    for (const j of [1,2,3]) {
      const [x,y,z] = at[j](0,-.392);
      m.trim.strut([x,plinthBottom,z],[x,y,z],.502,8);
      m.white.strut(at[j](-1.8,-.479),at[j](1.8,-.479),.194);
    }
    // Stone cap and posts along the water, outside the sloping path.
    const a: Point = [255.92,5347.49], b: Point = [240.64,5379.21];
    const width = length(a,b);
    const pt = (i: number,y: number) => frame(a[0]+(b[0]-a[0])*i,y,a[1]+(b[1]-a[1])*i);
    m.floor.strut(pt(0,.059),pt(1,.059),.407,4,.269);
    for (let i=0; i<=Math.floor(width/3.14); i++) {
      const t = i/Math.floor(width/3.14);
      m.dark.strut(pt(t,.116),pt(t,.457),.253,7);
      m.edge.strut(pt(t,.435),pt(t,.491),.291,7);
    }
    return k.group();
  },
};

// The eastern outline includes an open paved court. Keep the appearance
// to the visible outer volumes, pale painted facades and the sloping roof.
export const shiboCourtSite: ShanghaiSite = {
  key:shiboCourtKey, ways:[shiboCourtWay],
  build(lots,material) {
    const point = siteAxis(shiboAxis);
    const parcel = {anchor:[384,5390] as Point,perimeter:rect(0,0,103,84).map(p=>point(...p))};
    const k = riverLot('Shibo Avenue court',lots,material,parcel,0,0x495962,0xedeae3,0x505964);
    const {box,m,slab,face,band} = k;
    const court: Plan = [[3.13,3.41],[96.42,3.41],[95.89,86.47],[3.03,80.31]];
    slab(m.stone,court,plinthBottom,.09);
    elevatedFront(k);
    for (const [i,[a,b,c,d,h,floors]] of shiboWings.entries()) {
      const ring = rect(a,b,c,d), pitch = (h-.62)/floors;
      slab(m.fascia,ring,.079,h);
      band(m.stone,ring,.111,.877,.167);
      band(m.trim,ring,h-.433,.466,.333);
      ring.forEach((start,j)=>{
        const end = ring[(j+1)%ring.length], w = length(start,end);
        const f = face(...start,...end);
        const n = Math.max(3,Math.floor(w/3.22)), step = (w-.74)/n;
        const hasDoor = j===(i===0?2:i===1?0:3);
        for (let l=0; l<n; l++) {
          const x = step*(l+.5-n/2), entrance = hasDoor && Math.abs(x)<2.77;
          const radius = step*(l%4===2 ? .29 : .356);
          const street = i===1 && j===2;
          for (let j=entrance?1:0; j<floors; j++) {
            const s = j*pitch+.88;
            sheet(m.skin,f,s,s+2.056,x-radius,x+radius,.088,2*l,j,2*l+2,j+1);
            sheet(m.trim,f,s-.13,s+.034,x-radius-.059,x+radius+.059,.152);
            sheet(m.fascia,f,s+.062,s+2.056,x-.043,x+.043,.121);
            sheet(m.fascia,f,s+1.613,s+1.677,x-radius,x+radius,.128);
            if (street&&j===0) {
              m.stone.strut(f(x-radius-.147,.642,.173),f(x+radius+.147,.642,.173),.279,4,.317);
              sheet(m.shade,f,s+2.154,s+2.293,x-radius-.187,x+radius+.187,.167);
            }
          }
        }
        if (hasDoor) k.door(f,5.58,1.67);
        if (i<2 && w>18) {
          for (const side of [-1,1]) {
            const x = side*(w/2-.333);
            m.trim.strut(f(x,.243,.184),f(x,h-.182,.184),.131,6);
            for (let s=1; s<floors; s++) {
              const y = s*pitch;
              m.shade.strut(f(x,y,.187),f(x,y+.099,.187),.182,6);
            }
          }
        }
      });
      if (i<2) {
        pitchedWing(k,a,b,c,d,h,i===0);
        band(m.fascia,ring,h-.897,.113,.186);
        band(m.stone,ring,pitch-.286,.219,.121);
        band(m.fascia,ring,pitch-.103,.126,.177);
      } else {
        const roof = rect(a+.57,b+.57,c-.57,d-.57);
        slab(m.stone,roof,h-.236,h+.047);
        const x = (a+c)/2, z = (b+d)/2;
        box(m.fascia,x,z,h+.815,6.44,11.82,1.617);
        box(m.trim,x,z,h+1.639,6.77,12.06,.151);
      }
    }
    for (const [x,z,w,d] of shiboBeds) {
      box(m.fascia,x,z,.171,w,d,.224);
      box(m.bed,x,z,.332,w-.37,d-.34,.271);
    }
    return k.group();
  },
};
