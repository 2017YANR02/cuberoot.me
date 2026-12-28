import { between, block, length, type Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { box, drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Deheng Road south verge, between Yaolong Road and the Jiming Road bend.
// The aerial shows two planted strips, a recessed drive on the north side,
// and an unbuilt parcel behind a dark boundary to the south. Keep it open.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214331/439047
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214331/439048
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214330/439050
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214332/439047
// https://imagepphcloud.thepaper.cn/pph/image/225/203/116.jpg
// https://www.openstreetmap.org/way/169120740
// https://www.openstreetmap.org/way/1213514634
const anchor: Point = [-2680,9465];
const at = (x:number, y:number, z=0): Vec3 => [x-anchor[0],y,z-anchor[1]];
const pos = (p:Point, h:number) => at(p[0],h,p[1]);
const east = -2575, north = 9390, south = 9540;
const tau = Math.PI*2;

function distance(p:Point, a:Point, b:Point) {
  const dx=b[0]-a[0], dz=b[1]-a[1];
  const t=((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz || 1);
  return length(p,between(a,b,Math.max(0,Math.min(1,t))));
}

// Take both road centres from the same geometry as the traffic. Limit
// the clearance checks to segments around the junction, including paths.
function survey(roads:ShanghaiRoad[]) {
  const [a,b]=roads.find(r=>r.id===169120740)!.points;
  const [c,d]=roads.find(r=>r.id===1213514634)!.points;
  const deheng=(x:number) => a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0]);
  const yaolong=(z:number) => c[0]+(z-c[1])*(d[0]-c[0])/(d[1]-c[1]);
  const strips: { a:Point; b:Point; half:number }[]=[];
  for (const road of roads) {
    for (let i=1; i<road.points.length; i++) {
      const u=road.points[i-1], v=road.points[i];
      if (Math.min(u[0],v[0])>east+18 || Math.max(u[0],v[0])< -2803 ||
          Math.min(u[1],v[1])>south+18 || Math.max(u[1],v[1])<north-18) continue;
      strips.push({a:u,b:v,half:road.width/2});
    }
  }
  const gap=(p:Point) => Math.min(east-p[0],p[0]+2785,p[1]-north,south-p[1],
    ...strips.map(s=>distance(p,s.a,s.b)-s.half));
  return { deheng, yaolong, gap };
}

// The left and right sides are in travel order. Close the exposed edge
// down to the city ground so the raised paving has a visible kerb.
function strip(m:Members, a:Point, b:Point, c:Point, d:Point, h:number) {
  m.quad(pos(a,h),pos(b,h),pos(d,h),pos(c,h));
  m.quad(pos(a,h),pos(a,-.48),pos(b,-.48),pos(b,h));
  m.quad(pos(c,h),pos(d,h),pos(d,-.48),pos(c,-.48));
}

export const bankAI09: ShanghaiSite = {
  key: 'bankAI09', ways: [],
  build(lots,material,_font,roads) {
    const { g, finish, group }=block('Deheng Road west verge',anchor,lots,material);
    const { deheng, yaolong, gap }=survey(roads);
    const m={
      shadow: new Members(g,bedding(finish('Evergreen mass',0x254934,.01,.941,.013))),
      leaf: new Members(g,bedding(finish('Mature crowns',0x46723d,.006,.95,.021))),
      lime: new Members(g,bedding(finish('Light foliage',0x799748,.006,.91,.026))),
      tips: new Members(g,plantMaterial(finish('Leaf sprays',0xd9edb3,.006,.933,.017))),
      timber: new Members(g,finish('Plane tree bark',0x655643,.04,.87,.026)),
      rail: new Members(g,finish('Boundary posts',0x3c4742,.223,.673,.043)),
      paving: new Members(g,exteriorFinish(finish('Sidewalk granite',0xb6b1a3,.07,.7,.08),'terrace')),
      light: new Members(g,finish('Path lanterns',0xffd397,.078,.32,2.24)),
      turf: new Members(g,bedding(finish('Verge turf',0x718649,.02,.95,.028))),
    };
    let seed=169120740;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const jitter=()=>rand()*2-1;
    const main=(x:number,s:number):Point=>[x,deheng(x)+s];
    const turn=(z:number,s:number):Point=>[yaolong(z)+s,z];
    const path=.051, soil=.082, start=-2737, bend=9458;
    const lawn=(points:Point[])=>g.extrude({points:points.map(([x,z])=>[x-anchor[0],z-anchor[1]])},
      -.54,soil+.54,m.turf.material);
    // At the east cut the centreline + 6.6 / 10.2 / 22.6 m continues
    // into AI10. This preserves the current centreline through the bend.
    for (const [l,r,batch,h] of [[6.6,10.2,m.paving,path],[10.2,22.6,m.turf,soil]] as const) {
      strip(batch,main(start,r),main(east,r),main(start,l),main(east,l),h);
    }
    strip(m.paving,turn(bend,13.3),turn(south,13.3),turn(bend,16.9),turn(south,16.9),path);
    strip(m.turf,turn(bend,8.35),turn(south,8.35),turn(bend,13.3),turn(south,13.3),soil);
    const arc=(t:number,outer:boolean):Point=>{
      const p=main(start,outer ? 6.6 : 10.2), q=turn(bend,outer ? 13.3 : 16.9);
      const mid:Point=outer ? [-2753.07,9440.49] : [-2748.72,9443.2];
      return between(between(p,mid,t),between(mid,q,t),t);
    };
    for (let i=0; i<8; i++) {
      const a=i/8, b=(i+1)/8;
      strip(m.paving,arc(a,true),arc(b,true),arc(a,false),arc(b,false),path);
    }
    const corner:Point=[-2743.62,9453.41];
    // Carry the turf around the concave bend using its actual perimeter.
    lawn([main(start,22.6),corner,...Array.from({length:9},(_,i)=>arc(1-i/8,false))]);
    lawn([turn(bend,8.35),...Array.from({length:5},(_,i)=>arc(1-i/8,true)),turn(9448,8.35)]);
    // The apartment access interrupts the beds, but not the footway.
    const end=-2654.2;
    strip(m.paving,main(-2745,-6.6),main(-2610,-6.6),main(-2745,-10.2),main(-2610,-10.2),path);
    strip(m.turf,main(-2745,-10.2),main(end,-10.2),main(-2745,-21.87),[end,north+.15],soil);
    lawn([main(-2642,-10.2),main(-2612,-10.2),[-2612,north+.15],[-2642,north+.15]]);

    // Thin dark boundary visible against the vacant lot. Leave the corner
    // open to the road, and keep the maintenance track behind the fence.
    function fence(a:Point,b:Point) {
      const count=Math.ceil(length(a,b)/4.072);
      for (const y of [.315,1.491]) m.rail.strut(pos(a,y),pos(b,y),.087);
      for (let i=0; i<count; i++) {
        const p=between(a,b,i/count);
        m.rail.strut(pos(p,-.469),pos(p,1.604),.104);
      }
    }
    const hinge=main(start,22.41);
    fence(hinge,main(east-.12,22.41));
    fence(corner,hinge);
    fence(turn(south-.13,17.67),corner);

    type Crown={ x:number; z:number; y:number; width:number; height:number; vertices:number };
    const crowns=new Map<Members,Crown[]>([[m.shadow,[]],[m.leaf,[]],[m.lime,[]]]);
    function tuft(batch:Members, x:number, z:number, y:number, r:number, h:number, n:number) {
      const start=rand()*tau, lower:Vec3[]=[], upper:Vec3[]=[];
      const root=at(x,y-h,z), tip=at(x+.18*r*jitter(),y+h,z+.18*r*jitter());
      for (let j=0; j<n; j++) {
        const a=start+(j+.061*jitter())*tau/n, dx=r*Math.cos(a), dz=r*Math.sin(a);
        const u=.86+.126*jitter(), v=.76+.12*jitter();
        lower.push(at(x+u*dx,y-h*(.327+.16*jitter()),z+u*dz));
        upper.push(at(x+v*dx-.233*dz,y+h*(.456+.156*jitter()),z+v*dz+.233*dx));
      }
      for (let j=0; j<n; j++) {
        const k=(j+1)%n;
        batch.triangle(root,lower[j],lower[k]);
        batch.quad(lower[j],upper[j],upper[k],lower[k]);
        batch.triangle(tip,upper[k],upper[j]);
      }
      crowns.get(batch)!.push({ x:x-anchor[0], z:z-anchor[1], y, width:r, height:h, vertices:n*12 });
    }

    function tree(p:Point,h:number,r:number,street=false) {
      const [x,z]=p, limit=Math.min(r,gap(p)*.77);
      if (limit<1.52) return;
      const phase=rand()*tau, lean=jitter()*limit*.081;
      const fork=at(x+lean,h*.315,z);
      m.timber.strut(at(x,-.502,z),fork,h*.034,5);
      const broad=street || h>9.3;
      const tint=rand()<.29 ? m.lime : m.leaf;
      for (let k=0; k<(broad ? 3 : 2); k++) {
        const a=phase+k*2.39, radius=limit*(k===0 ? .819 : .626);
        const spread=k===0 ? .092 : .535;
        const u=x+Math.cos(a)*limit*spread, v=z+Math.sin(a)*limit*spread;
        const height=h*(k===0 ? .737 : .588+.067*jitter());
        m.timber.strut(fork,at(u,height,v),h*(k===0 ? .021 : .014),3);
        tuft(k===0 ? tint : k===1 ? m.shadow : m.leaf,u,v,height,radius,
          h*(k===0 ? .266 : .211),broad ? 6 : 5);
      }
      for (let k=0; k<(broad ? 8 : 5); k++) {
        const a=phase+2.37*k, dx=Math.cos(a), dz=Math.sin(a), y=.677+.164*jitter();
        const shoot=(s:number,t:number)=>at(x+limit*(dx*(.856+t*.19)-s*dz*.32),
          h*(y+t*.177),z+limit*(dz*(.856+t*.19)+s*dx*.32));
        m.tips.quad(shoot(-1,-1),shoot(-1,1),shoot(1,1),shoot(1,-1),.002,.995,.445,.005);
      }
    }
    // The south belt is dense in the west, thins around two utility gaps
    // and resumes in small groups east of the drive. The single row along
    // Yaolong is narrower, at the back of the existing eastern carriageway.
    const southRow=[
      [-2739.1,14.4],[-2733.5,16.2],[-2727.2,14.3],[-2722.1,17.9],[-2715.3,15.5],
      [-2707.9,14.6],[-2702.6,17.8],[-2694,15.3],[-2684.3,17.2],[-2678.1,14.2],
      [-2672.2,17.9],[-2666.6,14.6],[-2654.7,16.7],[-2646.7,15.8],[-2640,17.9],
      [-2632.3,14.8],[-2628,18.5],[-2621.9,14.5],[-2615,16.8],[-2609.1,14.9],
      [-2603,17.1],[-2593.1,14.3],[-2588,17.2],[-2580.4,14.6],
    ];
    for (const [x,d] of southRow) {
      tree(main(x,d),7.5+3.69*rand(),3.09+1.184*rand());
    }
    for (const x of [-2741,-2735,-2728.6,-2719.3,-2713.7,-2707.4,-2698.6,-2692.3,-2685.9,-2678.3,-2670.6,-2664]) {
      const p=main(x,-14.2-2.87*rand());
      tree(p,7.36+3.73*rand(),2.84+rand()*1.01);
    }
    for (let i=0; i<11; i++) {
      const z=9461+i*7.367+.488*jitter();
      tree(turn(z,10.756+.21*jitter()),8.9+rand()*2.93,3.39+.465*rand(),true);
    }
    for (let i=0; i<36; i++) {
      const x=-2736.21+4.46*i+.454*jitter(), d=i%3===1 ? 19.69 : 12.65;
      const p=main(x,d), r=1.48+rand()*.81;
      tuft(i%5===3 ? m.leaf : m.shadow,x,p[1],.465,r,.594+.21*rand(),5);
    }
    for (let i=0; i<13; i++) {
      const x=-2741+i*6.56;
      tuft(i%4===1 ? m.lime : m.leaf,x,deheng(x)-12.69,.321,1.838,.58,5);
    }
    for (let i=0; i<15; i++) {
      const p=turn(9460.7+i*5.369,10.84);
      tuft(i%3 ? m.shadow : m.leaf,p[0],p[1],.418,2.181,.645,5);
    }
    // Small crowns either side of the break for the parking drive.
    tree(main(-2638.5,-14.64),7.38,3.11);
    tree(main(-2630.1,-12.88),6.37,2.21);
    tree(turn(9454.4,10.223),8.63,2.56,true);
    tree(main(-2744.3,15.93),7.18,2.76);
    for (const [x,d] of [[-2732,19.7],[-2711.58,19.7],[-2689.4,18.38],
      [-2671.7,12.81],[-2636.5,19.2],[-2612.36,19.65],[-2597.7,18.91]]) {
      tree(main(x,d),5.48+rand()*1.66,2.526);
    }
    for (let i=0; i<10; i++) {
      const p=turn(9464.55+i*7.367,10.897);
      tuft(i%4===0 ? m.leaf : m.shadow,p[0],p[1],.621,1.557,1.157,5);
    }

    // Low warm diffusers under the tree line, offset onto the planted
    // side of the kerbs. Positions, spacing and colour are inferred.
    function lamp([x,z]:Point,dx:number,dz:number) {
      drum(m.rail,at,x,z,-.49,.332,.196,.153,5);
      drum(m.rail,at,x,z,.307,3.423,.083,.058,5);
      drum(m.light,at,x,z,3.423,3.828,.245,.336,6);
      drum(m.rail,at,x,z,3.828,3.982,.383,.153,6);
      // A cantilever keeps the luminous face out from under the crown
      // while the support and its footing stay entirely inside the bed.
      const head=(u:number,y:number,v=0)=>at(x+u*dx-v*dz,y,z+u*dz+v*dx);
      box(m.rail,head,.866,3.86,0,1.778,.118,.436);
      box(m.light,head,1.131,3.627,0,1.173,.351,.406);
    }
    for (const x of [-2736.6,-2711.5,-2687.74,-2662.3,-2637.11,-2612.4,-2585.3]) {
      lamp(main(x,10.91),-.227,-.974);
    }
    for (const x of [-2731.7,-2704.4,-2676.2]) lamp(main(x,-10.94),.227,.974);
    for (const z of [9465.2,9491.4,9516.9,9537.5]) lamp(turn(z,12.53),.988,-.156);

    for (const batch of Object.values(m)) {
      const list=crowns.get(batch);
      if (!list) { batch.flush(); continue; }
      batch.flush(geometry=>{
        const { position:p, normal:n }=geometry.attributes;
        let i=0;
        for (const l of list) {
          for (let j=0; j<l.vertices; j++,i++) {
            const x=(p.getX(i)-l.x)/l.width+.18*n.getX(i);
            const y=(p.getY(i)-l.y)/l.height+.18*n.getY(i);
            const z=(p.getZ(i)-l.z)/l.width+.18*n.getZ(i);
            const d=Math.hypot(x,y,z);
            n.setXYZ(i,x/d,y/d,z/d);
          }
        }
      });
    }
    return group();
  },
};
