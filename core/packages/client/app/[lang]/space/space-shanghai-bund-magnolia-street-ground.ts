import type { Material } from 'three';
import { length, offsetPoint, localFace, type Face, type Point } from './space-shanghai-block';
import { both, lane, pavement, point, Axis, type Road, type Street } from './space-shanghai-bund-magnolia-street-kit';
import { cityLanes, cycleLane, islands, plazaLanes, type Surfaces } from './space-shanghai-bund-magnolia-street-survey';
import type { Vec3 } from './space-state';

type Crossing = [road:Road,station:number,from:number,to:number,width:number];
const crossings:Crossing[]=[
  ['daming',11.3,-6.55,6.55,4.5],['daming',135.95,-6.55,6.55,6.1],
  ['lushun',10.9,-4.68,4.68,4.4],['lushun',192,-4.68,4.68,4.6],
  ['changzhi',204,-21.26,5.5,4.75],['changzhi',226.6,-21.38,5.5,4.75],
  ['changzhi',405.6,-21.56,5.5,5.4],['changzhi',425.8,-21.38,5.5,5.25],
  ['changzhi',615.4,-21.93,5.5,5.2],
];
const secondary:Crossing[]=[
  ['lushunNorth',214.3,-4.5,4.5,4.1],['shangqiu',27.1,-4.5,4.5,3.85],
  ['xian',193,-4.5,4.5,3.42],['xian',19.6,-4.5,4.5,3.48],
  ['shangqiu',137,-4.5,4.5,3.74],['lushunNorth',177,-4.5,4.5,3.58],
  ['hanyang',142,-4.5,4.5,3.41],['tangshan',15.3,-4.5,4.5,3.5],
];

type Ramp = {x:number; z:number; c:number; s:number; half:number};
function ramps(k:Street) {
  const gates:Ramp[]=[];
  function cut(axis:Axis,s:number,d:number,w:number) {
    const a=axis.angle(s), [x,z]=axis.at(s,d);
    gates.push({ x,z,c:Math.cos(a),s:Math.sin(a),half:w*.5 });
  }
  for(const [name,s,a,b,w] of [...crossings,...secondary]) {
    cut(k.road(name),s,a,w);
    cut(k.road(name),s,b,w);
  }
  // Gap in the tree line opposite the red W and the entrance to the
  // southern service drive. Do not run a raised kerb across either mouth.
  for (const s of [61.02,142.6]) cut(k.road('lushun'),s,-4.68,7.1);
  cut(k.road('lushun'),120.59,4.68,6.6);
  return (x:number,z:number)=>{
    let f=1;
    for (const g of gates) {
      const dx=x-g.x,dz=z-g.z;
      if(Math.abs(dx)>6||Math.abs(dz)>6)continue;
      const across=Math.abs(dx*g.c+dz*g.s), run=Math.abs(dz*g.c-dx*g.s);
      f=Math.min(f,Math.max((run-.16)/1.71,(across-g.half+.48)/1.42,0));
    }
    return .043+(pavement-.043)*f;
  };
}

// A scan-converted surface keeps the kerb ramps, facade voids and walkable
// strips in a single finish. Long diagonal ears spanning an entire block
// are expensive for the pedestrian collision index and for local light UVs.
function surface(k:Street,areas:Surfaces,mat:Material,grade:(x:number,z:number)=>number,walking=false,spacing=13.7) {
  const {local,batch,m}=k, cap=batch(mat);
  const stride=walking?(k.north?2.82:2.28):spacing;
  for (const outline of areas) {
    const edges:{a:Point;b:Point}[]=[],rows=new Set<number>();
    for (const ring of outline) {
      const coords=ring.map(([x,z])=>local([x,z]));
      const loop=[coords[coords.length-1],...coords,coords[0],coords[1]];
      function mitre(i:number,w:number) {
        const v=offsetPoint(loop,i+1,w);
        return length(v,coords[i])<w*2.7?v:coords[i];
      }
      for (let j=0;j<coords.length;j++) {
        const l=(j+1)%coords.length, a=coords[j], b=coords[l];
        rows.add(a[1]);
        if (a[1]!==b[1]) edges.push({a,b});
        if (!walking) continue;
        const n=Math.ceil(length(a,b)/.628), kerb=ring[j][2]===1;
        const ca=mitre(j,.179), cb=mitre(l,.179);
        const at=(p:Point,q:Point,i:number,dy:number):Vec3=>{
          const x=p[0]+i*(q[0]-p[0])/n,z=p[1]+i*(q[1]-p[1])/n;
          return [x,grade(x,z)+dy,z];
        };
        const body=batch(kerb?m.kerb:m.pavingBand);
        const lift=kerb?.009:0;
        // Only the ramps change grade. Merge level kerbs between them
        // into straight sections instead of tiling the buried side walls.
        for(let i=0;i<n;) {
          const p=at(a,b,i,lift);
          let j=i+1;
          while(j<n&&j<i+23&&at(a,b,j,lift)[1]===p[1]&&at(a,b,j+1,lift)[1]===p[1])j++;
          const q=at(a,b,j,lift);
          const u:Vec3=[p[0],.003,p[2]],v:Vec3=[q[0],.003,q[2]];
          body.quad(u,p,q,v);
          if(kerb) {
            const t=at(ca,cb,i,lift),w=at(ca,cb,j,lift);
            if (Math.hypot(p[0]-t[0],p[2]-t[2])>.012) body.triangle(p,t,q);
            if (Math.hypot(w[0]-q[0],w[2]-q[2])>.012) body.triangle(t,w,q);
          }
          i=j;
        }
      }
    }
    const levels=[...rows].sort((a,b)=>a-b);
    for(let i=1;i<levels.length;i++) {
      const lo=levels[i-1],hi=levels[i],mid=(lo+hi)*.5;
      if (hi-lo<.0001) continue;
      const spans=edges.filter(({a,b})=>a[1]<mid!==b[1]<mid).map(({a,b})=>
        (z:number)=>a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]));
      spans.sort((a,b)=>a(mid)-b(mid));
      for(let j=0;j<spans.length;j+=2) {
        const left=spans[j],right=spans[j+1];
        const count=Math.max(1,Math.ceil(Math.max(
          Math.hypot(hi-lo,left(hi)-left(lo)),Math.hypot(hi-lo,right(hi)-right(lo)))/stride));
        for(let r=0;r<count;r++) {
          const a=lo+(hi-lo)*r/count,b=lo+(hi-lo)*(r+1)/count;
          const u=left(a),v=left(b),w=right(a)-u,d=right(b)-v;
          const n=Math.max(1,Math.ceil(Math.max(w,d)/stride));
          const p=(x:number,z:number):Vec3=>[x,grade(x,z),z];
          for(let t=0;t<n;t++) {
            const A=p(u+w*t/n,a), C=p(v+d*(t+1)/n,b);
            if (d*(b-a)/n>.000002) cap.triangle(A,p(v+d*t/n,b),C);
            if (w*(b-a)/n>.000002) cap.triangle(A,C,p(u+w*(t+1)/n,a));
          }
        }
      }
    }
  }
}

// Distances are measured perpendicular to the mitered way. The same frame
// places the grates, trees, signs, zebra lines and interrupted lane paint.
export function band(k:Street,axis:Axis,start:number,end:number,d:number,width:number,mat:Material,y=lane+.009) {
  const stations=axis.stations(start,end);
  const p=(i:number,side:number)=>point(axis.at(stations[i],d+side*width/2),y);
  for(let i=1;i<stations.length;i++) k.batch(mat).quad(p(i-1,-1),p(i-1,1),p(i,1),p(i,-1));
}
export function patch(k:Street,f:Face,u:number,v:number,w:number,d:number,y:number,mat:Material) {
  const at=(a:number,b:number)=>f(u+a*w/2,y,v+b*d/2);
  k.batch(mat).quad(at(-1,-1),at(-1,1),at(1,1),at(1,-1));
}

function zebras(k:Street) {
  const {m,road}=k;
  for (const [key,s,a,b,w] of k.north?secondary:crossings) {
    const f=road(key).face(s);
    const n=Math.floor((b-a)/.944);
    for(let j=0;j<n;j++) patch(k,f,0,(a+b)/2+(j-(n-1)*.5)*.944,w,.487,lane+.011,m.white);
    if(k.north) continue;
    for(const side of both) {
      const half=key==='changzhi'?11:(b-a)/2;
      const at=side>0?b:a;
      patch(k,f,-side*(w/2+1.64),at-side*half/2,.342,half-.6,lane+.012,m.white);
    }
  }
}

function laneLines(k:Street) {
  const {m,road}=k;
  function paint(line:Axis,start:number,end:number,d:number,colour:Material,width=.14,dashed=false) {
    if(!dashed) { band(k,line,start,end,d,width,colour); return; }
    for(let t=start+.67;t<end-1;t+=9.13) band(k,line,t,Math.min(t+3.74,end),d,width,colour);
  }
  const line=road(k.north?'westbound':'changzhi');
  const stretches=k.north?[[88,126],[148,201],[238,399],[441,608]]:[[76,197],[234,398],[434,607]];
  for(const [a,b] of stretches) {
    for(const side of both) {
      paint(line,a,b,side*5.17,m.white);
      paint(line,a,b,side*1.759,m.white,.127,true);
    }
  }
  if(k.north)return;
  const d=road('daming'),l=road('lushun');
  for(const [a,b] of [[18,129],[143,344]]) {
    for(const side of both) {
      paint(d,a,b,side*3.921,m.white,.134,true);
      paint(d,a,b,side*.476,m.yellow,.126);
      if(side===-1&&a<24)continue;
      paint(d,a,b,side*6.192,m.white);
    }
  }
  paint(d,18,31,-6.192,m.white);
  paint(d,33,88,-6.192,m.white,.147,true);
  paint(d,90,129,-6.192,m.white);
  for(const side of both) {
    paint(l,17,185,side*4.36,m.white);
    // Short paired lines mark the reversible central lane. The traffic
    // tracks and their travel directions are owned by the existing city.
    for (let s=17;s<183;s+=4.85) for(const shift of [-.131,.131]) {
      paint(l,s,s+2.85,side*1.45+shift,m.yellow,.109);
    }
  }
}

function guides(k:Street) {
  const {m,road}=k;
  function run(axis:Axis,s:number,t:number,d:number) {
    band(k,axis,s,t,d,.331,m.yellow,pavement+.012);
    for (const j of [-1,0,1]) band(k,axis,s,t,d+.083*j,.033,m.kerb,pavement+.017);
  }
  if(k.north) {
    const north=road('westbound');
    for (const [s,t] of [[146,197],[285,396],[493,600]])run(north,s,t,-8.62);
    run(north,247.5,270.5,-12.381);
    return;
  }
  const south=road('changzhi');
  for (const [s,t] of [[86,195],[236,397],[434,604]]) run(south,s,t,9.46);
  for(const [s,t] of [[20,52],[70,134],[152,184]])run(road('lushun'),s,t,-7.45);
  for(const [s,t] of [[18,31],[91,126],[146,338]])run(road('daming'),s,t,-9.61);
  for(const [s,t] of [[16,83],[100,127],[144,335]])run(road('daming'),s,t,9.92);
}

// The cycle lane dips behind the boarding island. Across the waiting area
// it has the shallow 1.5 percent cross-fall of the 2025 accessibility works.
function busBypass(k:Street) {
  const {m}=k,axis=k.road('westbound');
  const [x0,z0]=axis.at(259),t=axis.angle(259),u=Math.cos(t),v=Math.sin(t);
  const grade=(x:number,z:number)=>{
    const s=259+(x-x0)*u+(z-z0)*v,d=(x-x0)*v-(z-z0)*u;
    const ramp=Math.min(1,Math.max(0,(s-234)/12.7),Math.max(0,(283.41-s)/12.7));
    return lane+ramp*(.146+.015*Math.max(0,Math.min(2.245,d-8.78)));
  };
  surface(k,cycleLane,m.cycle,grade,false,.89);
  const mark=k.batch(m.white);
  function bicycle(s:number) {
    const p=(a:number,b:number):Vec3=>{
      const [x,z]=axis.at(s+a,-9.87+b);
      return [x,grade(x,z)+.006,z];
    };
    for(const dx of [-.434,.434]) {
      const wheel=(j:number,r:number)=>p(dx+Math.sin(j*Math.PI/6)*r,.177+Math.cos(j*Math.PI/6)*r);
      for(let j=0;j<12;j++)mark.quad(wheel(j,.273),wheel(j+1,.273),wheel(j+1,.218),wheel(j,.218));
    }
    function line(x:number,z:number,a:number,b:number) {
      const w=.03/Math.hypot(x-a,z-b),dx=w*(b-z),dz=w*(x-a);
      mark.quad(p(x+dx,z+dz),p(x-dx,z-dz),p(a-dx,b-dz),p(a+dx,b+dz));
    }
    line(-.435,.18,-.284,-.377);line(-.284,-.377,-.496,-.399);
    line(-.308,-.217,.219,-.217);line(-.308,-.217,.035,.144);
    line(.035,.144,.229,-.37);line(.035,.144,.434,.177);
    line(.434,.177,.175,-.227);line(.116,-.367,.312,-.367);
  }
  for(const s of [249.51,268.52]) {
    for(let j=0;j<5;j++) {
      const d=-10.775+j*.438,[x,z]=axis.at(s,d);
      patch(k,localFace(x,z,t),0,0,2.985,.246,grade(x,z)+.008,m.white);
    }
    for(const d of [-11.33,-8.431]) {
      patch(k,axis.face(s,d),0,0,2.986,.352,pavement+.008,m.yellow);
      for(let j=0;j<9;j++)patch(k,axis.face(s,d),(j-4)*.315,0,.256,.208,pavement+.011,m.kerb);
    }
  }
  bicycle(254.116);bicycle(263.519);
}

// Warning tiles sit above the sloped edge of the ramp. This leaves the
// landing open for wheelchairs and puts the warning underfoot before it.
function approach(k:Street) {
  const {m}=k;
  for (const [key,s,a,b,w] of crossings) {
    const axis=k.road(key),f=axis.face(s);
    for(const side of both) {
      if((side<0&&key==='changzhi')!==k.north)continue;
      const d=(side<0?a:b)+side*2.194;
      const [x,,z]=f(0,0,d);
      const marker=localFace(x,z,axis.angle(s));
      const width=Math.min(3.52,w-.7);
      if(!k.fits(marker,width/2,.242))continue;
      patch(k,marker,0,0,width,.456,pavement+.008,m.yellow);
      const n=Math.floor(width/.267);
      for(let i=0;i<n;i++) {
        const u=(i-(n-1)/2)*.264;
        patch(k,marker,u,0,.181,.292,pavement+.011,m.kerb);
      }
    }
  }
}

function markings(k:Street) {
  const {m,road}=k,stroke=k.batch(m.white);
  function straight(axis:Axis,s:number,d:number,bearing:number) {
    const f=axis.face(s,d,bearing);
    patch(k,f,-.67,0,3.256,.204,lane+.014,m.white);
    stroke.triangle(f(.953,lane+.014,-.523),f(.953,lane+.014,.523),f(2.37,lane+.014,0));
  }
  const n=road('westbound'),c=road('changzhi');
  if(k.north) {
    for(const s of [254,452])for(const d of [-3.45,0,3.45])straight(n,s,d,Math.PI);
    return;
  }
  for(const s of [181.5,385.1,592.72])for(const d of [0,3.45])straight(c,s,d,0);
  const d=road('daming'),l=road('lushun');
  for(const sign of both) {
    for(const offset of [2.207,5.046])straight(d,135.95-sign*21.642,sign*offset,sign>0?0:Math.PI);
    straight(l,sign>0?170.34:32.566,sign*2.97,sign>0?0:Math.PI);
  }
  // Eastbound left-turn waiting area at Lüshun. Its end line stops short
  // of the opposing carriageway. Only the dashed sides turn with the queue.
  const left=new Axis([[207.49,-3.57],[211.62,-3.57],[213.94,-3.82],[215.64,-4.66],
    [216.75,-6.08],[217.13,-7.617]].map(([s,d])=>c.at(s,d)));
  for(const sign of both)for(let i=0;i<6;i++)band(k,left,i*2.06,i*2.06+1.014,sign*1.355,.125,m.white);
  const p=c.at(217.13,-7.617);
  patch(k,localFace(...p,c.angle(217.13)+.194),0,0,2.81,.238,lane+.013,m.white);
  for(const s of [185.96,211.022]) {
    const f=c.face(s,-3.532);
    patch(k,f,-.726,0,3.203,.195,lane+.015,m.white);
    patch(k,f,.768,-.193,.213,.189,lane+.015,m.white);
    stroke.triangle(f(.27,lane+.015,-.284),f(1.23,lane+.015,-.284),f(.756,lane+.015,-1.184));
  }
  // Drainage grilles occupy only the gutter outside the white edge line.
  for(const sign of both) {
    for(let s=22.21;s<334;s+=25.14) {
      if((sign<0&&s>31&&s<91)||Math.abs(s-135.95)<7)continue;
      const f=d.face(s,sign*6.388);
      patch(k,f,0,0,.822,.217,lane+.008,m.rubber);
      for(let i=-3;i<=3;i++)patch(k,f,i*.109,0,.048,.207,lane+.013,m.iron);
    }
  }
}

export function streetGround(k:Street) {
  const {m,north}=k;
  surface(k,north?cityLanes:plazaLanes,m.asphalt,()=>lane);
  surface(k,k.paving,m.paving,ramps(k),true);
  if(north) {
    busBypass(k);
    for (const [rim] of islands) {
      const ring=rim.map(([x,z])=>k.local([x,z]));
      k.g.extrude({points:ring},.007,.186,m.kerb);
      const closed=[ring[ring.length-1],...ring,ring[0],ring[1]];
      const inset=ring.map((_,i)=>offsetPoint(closed,i+1,.216));
      k.g.extrude({points:inset},.182,.183,m.hedge);
    }
  }
  laneLines(k);
  zebras(k);
  guides(k);
  approach(k);
  markings(k);
}
