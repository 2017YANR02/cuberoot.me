import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { SHANGHAI_BRIDGES, type ShanghaiRoad } from './space-shanghai-bridges';
import { block, lettering, localFace, panel, ribbon, type Point } from './space-shanghai-block';
import { gardenLanding, northJunction, parkLanding, southJunction, waibaiduApproaches, waibaiduDeck, waibaiduLevel, waibaiduWalk } from './space-bund-waibaidu-grade';
import { riverFinish } from './space-bund-river-finish';
import labels from './space-shanghai-inscriptions.json';
import type { Vec3 } from './space-state';

const spec = SHANGHAI_BRIDGES.waibaidu;
const axis = localFace(0, 0, -spec.angle);
const dist = (a:Point,b:Point) => Math.hypot(a[0]-b[0],a[1]-b[1]);
const same = (a:Point,b:Point) => a[0]===b[0] && a[1]===b[1];
const pair = [-1,1];
type Mat = THREE.Material;
type Section = (side:number,up?:number)=>Vec3;
type SectionAt = (run:number)=>Section;
type Meeting = { at: Point; radius:number; rim:Vec3[]; height:number };

// Each lane, raised sidewalk, bridge joint and retaining wall is measured
// from a single pair of sections. The same landings drive vehicle motion.
export function waibaiduRamps(site: ReturnType<typeof block>, font: Font, roads: ShanghaiRoad[]) {
  const {g,finish}=site;
  const asphalt=riverFinish(finish('inclined roadways',0x454749,.013,.945,.024),'road');
  const outer=riverFinish(finish('stone parapets',0xc2b7a8,.031,.779,.066),'granite');
  const base=riverFinish(finish('bridgehead walls',0x968d82,.019,.875,.063),'granite');
  const paving=riverFinish(finish('approach flagstones',0xc0b8ab,.047,.811,.051),'pavement');
  const line=finish('painted yellow',0xf3b633,.025,.822,.131);
  const zebra=finish('crossings',0xe6e0d4,.021,.744,.132);
  const pole=finish('road posts',0x43484b,.272,.562,.061);
  const chrome=finish('balusters',0x878985,.449,.445,.193);
  const enamel=finish('blue street plates',0x25608e,.141,.426,.364);
  const green=finish('green street plates',0x297263,.113,.47,.341);
  const cold=finish('street letters',0xf1eee2,.017,.582,.732);
  const incandescent=finish('road lamps',0xffdda3,.024,.34,2.198);
  const crossings: Meeting[] = [
    {at:northJunction,radius:8.714,rim:[],height:2.64},
    {at:southJunction,radius:4.03,rim:[],height:2.167},
  ];

  function tile(a:Section,b:Section,lo:number,hi:number,h:number,m:Mat,h1=h) {
    ribbon(g,[a(lo,h),b(lo,h1)],[a(hi,h),b(hi,h1)],m);
  }
  function wall(a:Vec3,b:Vec3,m:Mat,foot=-.81) {
    const bottom = ([x,,z]:Vec3): Vec3 => [x,foot,z];
    ribbon(g,[a,b],[bottom(a),bottom(b)],m);
  }
  function rail(at:SectionAt,start:number,stop:number,u:number,level:number) {
    if(stop<start+.381)return;
    const n=Math.ceil((stop-start)/2.608);
    for(const h of [.182,.792,.993])
      g.beam(at(start)(u,level+h),at(stop)(u,level+h),h>.9?.091:.051,chrome);
    for(let i=0;i<=n;i++) {
      const run=start+i*(stop-start)/n, edge=at(run);
      g.beam(edge(u,level),edge(u,level+1.061),.102,pole);
      g.box([.174,.152,.174],edge(u,level+.071),chrome);
      if(i<n)for(let j=1;j<12;j++) {
        const f=at(run+(stop-start)/n*j/12);
        g.beam(f(u,level+.182),f(u,level+.782),.027,chrome);
      }
    }
  }

  function fixtures(at:SectionAt,d:number,u:number) {
    const f=at(d), dir=u>0?1:-1;
    g.beam(f(u,.26),f(u,6.93),.139,pole,.139,true);
    g.beam(f(u,.24),f(u,1.37),.228,pole,.228,true);
    g.beam(f(u,6.54),f(u-dir*1.195,7.416),.088,pole,.088,true);
    g.beam(f(u,6.97),f(u-dir*1.195,7.416),.102,pole,.109,true);
    g.beam(f(u-dir*1.195,7.416),f(u-dir*1.964,7.416),.205,chrome,.33);
    g.beam(f(u-dir*1.247,7.316),f(u-dir*1.954,7.316),.057,incandescent,.233);
  }

  for(const road of roads) {
    if(road.id===undefined || !waibaiduApproaches.has(road.id))continue;
    const main=road.id===144968539 || road.id===144960887;
    const centre=road.points;
    const level=(p:Point)=>waibaiduLevel(road,p)??-.64;
    const edge=(a:Point,b:Point):Point => [(a[1]-b[1])/dist(a,b),(b[0]-a[0])/dist(a,b)];
    const cross=(j:number):Point => {
      if(j===0)return edge(centre[0],centre[1]);
      if(j===centre.length-1)return edge(centre[j-1],centre[j]);
      const p=edge(centre[j-1],centre[j]),q=edge(centre[j],centre[j+1]);
      const scale=1+p[0]*q[0]+p[1]*q[1];
      return [(p[0]+q[0])/scale,(p[1]+q[1])/scale];
    };
    const point=(j:number):Section => {
      const p=centre[j],y=level(p);
      if(main && y===waibaiduDeck) {
        const end=road.id===144968539?-1:1;
        return (u,h=0)=>axis(u,y+h,end*(spec.span+.88));
      }
      const [x,z]=cross(j);
      return (u,h=0)=>[p[0]-spec.x+x*u,y+h,p[1]-spec.z+z*u];
    };

    for(let i=1;i<centre.length;i++) {
      const p=centre[i-1],q=centre[i];
      if(level(p)===-.64 && level(q)===-.64)continue;
      const left=crossings.find(c=>same(c.at,p)), right=crossings.find(c=>same(c.at,q));
      const len=dist(p,q),begin=left?.radius??0,end=len-(right?.radius??0);
      const start=point(i-1),stop=point(i);
      const at:SectionAt = (d)=>(u,h=0)=>{
        const a=start(u,h),b=stop(u,h);
        return [a[0]+(b[0]-a[0])*d/len, a[1]+(b[1]-a[1])*d/len, a[2]+(b[2]-a[2])*d/len];
      };
      const a=at(begin),b=at(end);
      const width=road.width/2;
      const levelA=level(p)===-.64?.014:.002,levelB=level(q)===-.64?.014:.002;
      tile(a,b,-width,width,levelA,asphalt,levelB);
      left?.rim.push(a(-width,.002),a(width,.002));
      right?.rim.push(b(-width,.002),b(width,.002));
      const boulevard=road.id===1091862741 || road.id===1298040472;
      if((main || road.id===469632301 || road.id===177579659) && (left || right)) {
        for(const s of pair) tile(a,b,s*.161-.052,s*.161+.052,.026,line);
        const d=left ? begin+2.32:end-2.32;
        for(let k=-5;k<=5;k++) tile(at(d-1.497),at(d+1.497),k*.875-.207,k*.875+.207,.036,zebra);
        const stopLine=left?d+2.077:d-2.077;
        tile(at(stopLine-.096),at(stopLine+.096),left?-5.418:.298,left?-.298:5.418,.035,zebra);
      }
      for(const s of pair) {
        // The two carriageways fan into the same road immediately south
        // of the bridge. Keep this shared part clear of central kerbs.
        if (boulevard && s===-1) continue;
        if (road.id===177594557 && i===1 && s===-1) continue;
        const inner=s*width;
        const d=main?3.266:road.id===47270944?1.124:1.762;
        const h=main?waibaiduWalk-waibaiduDeck:.179;
        const outerEdge=inner+s*d;
        const lo=Math.min(inner,outerEdge),hi=Math.max(inner,outerEdge);
        const riseA=level(p)===-.64?.067:h, riseB=level(q)===-.64?.067:h;
        tile(a,b,lo,hi,riseA,paving,riseB);
        const lip=inner+s*.131;
        tile(a,b,lip-.125,lip+.125,riseA+.014,outer,riseB+.014);
        if(main || road.width>5)tile(a,b,inner-s*.226-.057,inner-s*.226+.057,.024,line);
        const A=a(outerEdge,riseA),B=b(outerEdge,riseB);
        const C=a(inner,riseA),D=b(inner,riseB);
        wall(s===1?A:B,s===1?B:A,base);
        wall(s===1?D:C,s===1?C:D,outer);
        if(left || level(p)===-.64)wall(a(lo,riseA),a(hi,riseA),outer);
        if(right || level(q)===-.64)wall(b(hi,riseB),b(lo,riseB),outer);
        if(main) {
          const inset=3.072, startRail=left?begin:inset;
          const stopRail=right?end:end-inset;
          const from=Math.max(begin,startRail);
          if (road.id===144960887) {
            // Branch to Huangpu Park to the east and the garden stair on the west.
            // Cut the guardrails at the two edges of each sloping pavement.
            const {x,north,south,deck}=s===1?parkLanding:gardenLanding;
            const low=s===1?8.72:22.3, high=s===1?13.36:26.62;
            rail(at,from,low,outerEdge-.142*s,h);
            rail(at,high,stopRail,outerEdge-.142*s,h);
            const a=at(high)(outerEdge,h),b=at(low)(outerEdge,h);
            const c:Vec3=[x-spec.x,deck,north-spec.z],d:Vec3=[x-spec.x,deck,south-spec.z];
            if(s===1){
              ribbon(g,[a,c],[b,d],paving);
              wall(a,c,base);wall(d,b,base);
            } else {
              ribbon(g,[b,d],[a,c],paving);
              wall(c,a,base);wall(b,d,base);
            }
            for (const [p,q] of [[a,c],[b,d]]) {
              const mark=(i:number,r:number):Vec3=>[p[0]+(q[0]-p[0])*i/3,p[1]+(q[1]-p[1])*i/3+r,p[2]+(q[2]-p[2])*i/3];
              for (let j=0;j<=3;j++) g.beam(mark(j,-.04),mark(j,1.02),.077,chrome);
              for (const r of [.2,.45,.7,1]) g.beam(mark(0,r),mark(3,r),r===1?.084:.041,chrome);
            }
          } else rail(at,from,stopRail,outerEdge-.142*s,h);
          const lightPosition=road.id===144960887 && s<0?19.27:left?end-6.709:begin+6.709;
          fixtures(at,lightPosition,outerEdge-.34*s);
          for(const e of [.38,1.182,1.93,2.68])
            g.beam(a(outerEdge,h-e),b(outerEdge,h-e),.092,outer,.096);
        }
      }
    }
  }

  // A triangular fan ends each incident ramp exactly at its shared
  // landing. This also fills the acute angle at South Suzhou Road.
  for(const c of crossings) {
    const [x,z]=[c.at[0]-spec.x,c.at[1]-spec.z];
    const rim=c.rim.sort((a,b)=>Math.atan2(a[2]-z,a[0]-x)-Math.atan2(b[2]-z,b[0]-x));
    if(!rim.length) continue;
    const vertices:number[]=[];
    for(let i=0;i<rim.length;i++) {
      const a=rim[i],b=rim[(i+1)%rim.length];
      vertices.push(x,c.height+.002,z,...b,...a);
      wall(b,a,base);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(vertices.length*2/3),2));
    geo.computeVertexNormals();
    g.add(geo,asphalt);
  }

  function sign(x:number,z:number,height:number,angle:number,text:string,english:string,m:Mat) {
    const f=localFace(x-spec.x,z-spec.z,angle);
    g.beam(f(0,-.744),f(0,height+3.72),.077,pole,.077,true);
    panel(g,f,[1.948,.562,.079],[0,height+3.323,.058],cold);
    panel(g,f,[1.901,.513,.025],[0,height+3.323,.106],m);
    lettering(g,f,font,text,[0,height+3.423,.122],1.428,.209,cold,.016);
    lettering(g,f,font,english,[0,height+3.1735,.124],1.369,.114,cold,.017);
  }
  sign(-1247.37,833.94,3.748,.255,labels.huangpu,'HUANGPU RD',enamel);
  sign(-1263.35,828.07,2.967,-1.34,labels.daming,'DAMING RD',green);
  sign(-1266.89,830.41,2.32,.18,labels.northSuzhou,'N SUZHOU RD',enamel);
}
