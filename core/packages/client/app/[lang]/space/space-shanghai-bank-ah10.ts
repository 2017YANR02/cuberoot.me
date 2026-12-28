import { block, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Northern entrance to Yaohua's former nursery. The canopy opens on the
// western side of the red track before the last dense stand near the river.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214321/439039
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214322/439039
// https://www.thepaper.cn/newsDetail_forward_14174600
// Shore from OSM 71118319 / 298135192. The runners' path 730658599
// straightens here while bikeway 441860473 veers inland. The two surveys
// have distinct alignments. Continue AA10's sections at the southern seam.
const bank: Plan = [[-3349.8,8755.9],[-3295.4,8893.2]];
const cycle: Plan = [[-3270.4,8766.4],[-3250.9,8803.7],[-3218.2,8861.8]];
const lane: Plan = [[-3290.554,8780],[-3289,8784.67],[-3282.86,8829.58],[-3282.55,8860]];
const centre: Point = [-3280,8820];
const point = (x: number,y: number,z: number): Vec3 => [x-centre[0],y,z-centre[1]];
function east(line: Plan, z: number) {
  const i = line.findIndex((p,j) => j>0 && p[1]>=z);
  const [x0,z0] = line[i-1], [x1,z1] = line[i];
  return x0 + (x1-x0)*(z-z0)/(z1-z0);
}
const shore = (z: number) => east(bank,z);
const track = (z: number) => east(lane,z);

// Distances east of the water. Match the orchard breaks and the wedges
// of high shade in imagery. Individual stem positions and heights estimated.
const stands = [
  [8785,13,21,30,38,56,64,71],
  [8791,15,24,32,42,53,61,69],
  [8797,13,21,29,38,54,63,73],
  [8804,14,22,31,40,55,65,72],
  [8811,16,24,34,52,61,71],
  [8818,13,20,33,49,57,67,74],
  [8825,13,22,34,47,54,64,77],
  [8832,14,21,30,46,53,60,76],
  [8839,13,20,28,40,48,56,62,76],
  [8846,14,22,39,49,58,73,81],
  [8854,13,21,36,43,53,61,74,82],
];

export const bankAH10: ShanghaiSite = {
  key: 'bankAH10', ways: [],
  build(lots, material) {
    const {g,finish,group} = block('Yaohua nursery approach',centre,lots,material);
    const coping = new Members(g, exteriorFinish(finish('Light granite coping',0xcecbc0,.012,.83,.044),'ashlar'));
    const ash = new Members(g, exteriorFinish(finish('Cast concrete',0x91887d,.015,.9,.032),'cladding'));
    const trackBed = new Members(g, exteriorFinish(finish('Red running strip',0xb26062,.018,.91,.038),'tarmac'));
    const wood = new Members(g, finish('Cycle asphalt and posts',0x373b34,.034,.86,.029));
    const lamp = new Members(g, finish('Warm lenses',0xffdfac,.09,.44,2.31));
    const meadow = new Members(g, bedding(finish('Grassy verge',0x80a552,.006,.95,.062)));
    const lower = new Members(g, bedding(finish('Evergreen understory',0x2e5838,.004,.92,.042)));
    const upper = new Members(g, bedding(finish('Broadleaf growth',0x4b793f,.005,.87,.054)));
    const leaf = new Members(g, plantMaterial(finish('Twig sprays',0xb4cd8b,.006,.9)));
    let seed = 398145;
    function random() {
      seed = (Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }

    // Keep the footing behind the waterline and project the upper wall
    // over it. The mapped low walk lies under the crest.
    function section(z: number,u: number,y: number) {
      return point(shore(z)+u*1.07,y,z);
    }
    const bends = [8780,8860];
    for (let i=1; i<bends.length; i++) {
      const z0=bends[i-1],z1=bends[i];
      function course(m: Members,u: number,h: number,v: number,k: number,end=z1) {
        m.quad(section(z0,u,h),section(end,u,h),section(end,v,k),section(z0,v,k),
          u,z0-8780,u+Math.hypot(v-u,k-h),end-8780);
      }
      // The recessed AH09 footing flares to the deeper AA10 wall toe.
      const join=z1-1.6;
      course(ash,.021,-.395,.021,.196,join);
      course(ash,.021,.196,-.295,.303,join);
      ash.quad(section(join,.021,-.395),section(z1,-.295,-1.23),
        section(z1,-.295,.196),section(join,.021,.196));
      ash.quad(section(join,.021,.196),section(z1,-.295,.196),
        section(z1,-.295,.303),section(join,-.295,.303));
      course(ash,-.295,.303,-.295,2.695);
      course(wood,-.306,.317,-.306,.453);
      course(wood,-.309,2.512,-.309,2.621);
      course(ash,-.295,2.695,-.34,2.695);
      course(coping,-.34,2.695,-.34,2.985);
      course(coping,-.34,2.985,.34,2.985);
      course(coping,.34,2.985,.34,2.72);
      course(coping,.34,2.72,4.14,2.72);
      course(meadow,4.14,2.72,11.5/1.07,-.18);
      course(meadow,11.5/1.07,-.18,11.5/1.07,-.39);
      // The dark rails are set on the wall cap, clear of the walk.
      for (const h of [3.31,3.62,3.96]) {
        const r = h>3.9 ? .037 : .0175;
        const left=-.00355-r, right=-.00355+r;
        // Clear the projecting half of AA10's mitre on the inland side.
        const rail=(u:number,y:number,v:number,t:number)=>{
          const tip=(d:number,k:number)=>section(z1-(d>0 ? .369*r : 0),d,k);
          wood.quad(section(z0,u,y),tip(u,y),tip(v,t),section(z0,v,t));
        };
        rail(left,h-r,left,h+r);
        rail(left,h+r,right,h+r);
        rail(right,h+r,right,h-r);
        rail(right,h-r,left,h-r);
      }
      const bays=Math.round((z1-z0)/2.72);
      for (let j=0;j<bays;j++) {
        const z=z0+(z1-z0)*(j+.5)/bays;
        wood.strut(section(z,-.00355,2.976),section(z,-.00355,3.96),.062);
        if (j%4===1) {
          wood.strut(section(z,-.299,.43),section(z,-.299,2.69),.03);
          ash.strut(section(z,.34,2.727),section(z,4.14,2.727),.023);
        }
      }
    }

    // Offset the runner lane from the measured riverside line, maintaining
    // the open margin between the red lane and the existing bicycle path.
    const cuts = [...new Set([...bends,...lane.map(p=>p[1]),...cycle.slice(1,-1).map(p=>p[1])])].sort((a,b)=>a-b);
    function strip(m: Members,z0: number,z1: number,left: (z: number)=>number,right: (z: number)=>number,h: number) {
      m.quad(point(left(z0),h,z0),point(left(z1),h,z1),point(right(z1),h,z1),point(right(z0),h,z0),
        0,z0-8780,right(z0)-left(z0),z1-8780);
    }
    function marking(a:number,b:number,u:number,r:number,h:number) {
      const edge=(z:number)=>east(cycle,z)+u;
      strip(coping,a,b,z=>edge(z)-r,z=>edge(z)+r,h);
      const p=(z:number,d:number,y:number)=>point(edge(z)+d,y,z);
      for(const s of [-1,1]) {
        const z0=s<0?a:b,z1=s<0?b:a;
        coping.quad(p(z0,s*r,.046),p(z1,s*r,.046),p(z1,s*r,h),p(z0,s*r,h));
      }
    }
    for (let j=1;j<cuts.length;j++) {
      const a=cuts[j-1],b=cuts[j];
      strip(meadow,a,b,z=>shore(z)+11.12,z=>track(z)-1.49,-.053);
      strip(meadow,a,b,z=>track(z)+1.49,z=>east(cycle,z)-2.53,-.053);
      strip(wood,a,b,z=>east(cycle,z)-2.55,z=>east(cycle,z)+2.55,.047);
      strip(trackBed,a,b,z=>track(z)-1.425,z=>track(z)+1.425,.036);
      trackBed.quad(point(track(a)-1.425,-.38,a),point(track(b)-1.425,-.38,b),
        point(track(b)-1.425,.036,b),point(track(a)-1.425,.036,a));
      for (const sign of [-1,1]) {
        const side = (m: Members,x0: number,x1: number,h: number) => {
          const p=point(x0,-.38,a), q=point(x1,-.38,b), u=point(x0,h,a), v=point(x1,h,b);
          if (sign<0) m.quad(p,q,v,u);
          else m.quad(q,p,u,v);
        };
        side(wood,east(cycle,a)+2.55*sign,east(cycle,b)+2.55*sign,.047);
        side(coping,track(a)+1.5*sign,track(b)+1.5*sign,.036);
        marking(a,b,2.4*sign,.04,.057);
        strip(coping,a,b,z=>track(z)+1.4625*sign-.0375,z=>track(z)+1.4625*sign+.0375,.036);
      }
    }
    for (let z=8781.8;z<8858.5;z+=3.6) {
      marking(z,z+1.35,0,.054,.066);
    }
    function light(x: number,z: number,base: number,h: number) {
      const post = (dx:number,y:number)=>point(x+dx,y+base,z);
      wood.strut(post(0,-.15),post(0,h),.094,5);
      wood.strut(post(0,-.14),post(0,.3),.174,6);
      wood.strut(post(0,h),post(-.54,h+.11),.088);
      wood.strut(post(-.39,h+.08),post(-.94,h+.08),.204,4,.104);
      lamp.strut(post(-.43,h+.009),post(-.91,h+.009),.17,4,.054);
    }
    for (const z of [8795.1,8822,8848.9]) light(shore(z)+4.27,z,2.72,4.06);
    for (const z of [8793.7,8818.3,8842.9]) light(track(z)+2.2,z,-.05,3.26);

    // A spreading leader with two smaller side crowns gives a broken skyline.
    // Blend the normals of foliage even where spring shoots change finish.
    const normals=new Map<string,Vec3>();
    const id=(x:number,y:number,z:number)=>[Math.fround(x),Math.fround(y),Math.fround(z)].join('/');
    const sprayNormals: Vec3[]=[];
    function shoot(base:Vec3,a:number,l:number,rise:number,tilt:number) {
      const c=Math.cos(a),s=Math.sin(a), reach=Math.sqrt(1-rise*rise);
      const basis=(u:number,t:number):Vec3=>[
        base[0]+l*(c*reach*t-s*u),base[1]+l*(rise*t+tilt*u),base[2]+l*(s*reach*t+c*u),
      ];
      leaf.quad(basis(-.26,0),basis(-.26,1),basis(.26,1),basis(.26,0),.002,.995,.445,.005);
      sprayNormals.push([c*rise,reach,s*rise]);
    }
    function mass(x:number,y:number,z:number,r:number,h:number,n:number,top:Members,compact=false) {
      const spin=random()*6.28, stretch=.73+random()*.32;
      const base=point(x,y,z);
      const peak=point(x+r*(random()-.5)*.62,y+h,z+r*(random()-.5)*.68);
      const low:Vec3[]=[],high:Vec3[]=[];
      for(let j=0;j<n;j++) {
        const a=spin+j*6.28318530718/n;
        const u=r*(.69+.3*random()),v=r*(.51+random()*.36);
        low.push(point(x+u*Math.cos(a),y+h*(.19+random()*.29),z+u*Math.sin(a)*stretch));
        high.push(point(x+v*Math.cos(a+.26),y+h*(.56+random()*.28),z+v*Math.sin(a+.26)*stretch));
      }
      for(const p of [base,peak,...low,...high]) {
        const dx=(p[0]-base[0])/r,dy=(p[1]-base[1])/h*2-1,dz=(p[2]-base[2])/(r*stretch);
        const length=Math.hypot(dx,dy,dz);
        normals.set(id(...p),[dx/length,dy/length,dz/length]);
      }
      for(let j=0;j<n;j++) {
        const k=(j+1)%n;
        lower.triangle(base,low[j],low[k]);
        (random()<.62?lower:upper).quad(low[j],high[j],high[k],low[k]);
        (random()<.23?upper:top).triangle(high[j],peak,high[k]);
      }
      if(compact) return;
      for(let j=0;j<16;j++) {
        const a=spin+j*2.4;
        const t=(j+random())/16;
        const length=r*(.71+random()*.18),tilt=(random()-.5)*.47;
        if(j===2 || j===9) continue;
        // Start each cutout inside the actual face between the two rings.
        const index=Math.round((a-spin-.26*t)*n/(2*Math.PI))%n;
        const foot=low[index],tip=high[index];
        const p:Vec3=[
          base[0]+.77*(foot[0]*(1-t)+tip[0]*t-base[0]),
          foot[1]*(1-t)+tip[1]*t,
          base[2]+.77*(foot[2]*(1-t)+tip[2]*t-base[2]),
        ];
        shoot(p,a,length,.34+.51*t,tilt);
      }
    }
    for(const [row,...distances] of stands) {
      for(const d of distances) {
        const z=row+(random()-.5)*2.4;
        const x=shore(z)+d+(random()-.5)*1.7;
        if (Math.abs(x-track(z))<4.75 || x>east(cycle,z)-5.2) continue;
        const tall=(d>24 && d<63 && random()<.46);
        const h=(tall?11.55:8.25)+random()*2.93+.81*Math.cos((z-8841)*.114);
        const r=Math.min(tall ? 3.9 : 5.4,3.8+random()*1.97,(z-8780)*.61,(8860-z)*.61);
        const fork=point(x,h*.285,z),angle=random()*6.28;
        wood.strut(point(x,-.21,z),fork,h*.028,5);
        wood.strut(fork,point(x,h*.57,z),h*.021);
        const lightTop=random()<.27?meadow:upper;
        mass(x,.34*h,z,r,.66*h,6,lightTop);
        for(let j=0;j<2;j++) {
          const a=angle+j*2.56,wide=r*(.55+random()*.23);
          const u=x+Math.cos(a)*wide,v=z+Math.sin(a)*wide;
          const start=h*(.315+random()*.119);
          wood.strut(fork,point(u,start+.138*h,v),h*.016,3);
          mass(u,start,v,r*.55,h*(.33+random()*.175),5,j===0?upper:lightTop,true);
        }
      }
    }

    // Naturalised groundcover along the inner slope, with short bright
    // flushes near the two gaps on the red path. Keep all runner edges clear.
    for(const [z0,d,count] of [[8785,13,8],[8812,15,6],[8822,26,4],[8834,14,9],[8850,18,6],[8853,42,3]]) {
      for(let j=0;j<count;j++) {
        const z=z0+j*1.37+(random()-.5)*.69;
        const x=shore(z)+d+Math.sin(j*1.76)*1.09;
        const r=1.04+random()*.57,h=.89+random()*.94;
        mass(x,-.14,z,r,h,5,random()<.5?meadow:upper,true);
        for(let k=0;k<3;k++) {
          shoot(point(x,.21*h,z),k*2.094+random()*.6,r*.96,.56+.36*random(),.25);
        }
      }
    }
    for(let j=0;j<66;j++) {
      const z=8781+j*1.18;
      const u=6.6+Math.cos(j*.41)*.9+random()*2.72;
      const h=2.72-(u-4.14*1.07)*2.9/(11.5-4.14*1.07);
      for(let k=0;k<3;k++) {
        shoot(point(shore(z)+u,h-.11,z),k*2.094+random()*.75,.6+random()*.76,.84+random()*.14,.15);
      }
    }
    for (const m of [coping,ash,trackBed,wood,lamp]) m.flush();
    for (const m of [meadow,lower,upper]) m.flush(geo=>{
      const {position,normal}=geo.attributes;
      for(let i=0;i<position.count;i++) {
        const key=id(position.getX(i),position.getY(i),position.getZ(i));
        const value=normals.get(key);
        if(value) normal.setXYZ(i,...value);
      }
    });
    leaf.flush(geo=>{
      const normal=geo.attributes.normal;
      for(let i=0;i<normal.count;i++) normal.setXYZ(i,...sprayNormals[Math.floor(i/6)]);
    });
    return group();
  },
};
