import * as THREE from 'three';
import { localFace, panel, type Point } from './space-shanghai-block';
import { back, bank, deck, ferryStart, gates, ground, river, roadStart, stations, street } from './space-shanghai-bund-riverside-south-survey';
import type { Quay } from './space-shanghai-bund-riverside-south-kit';
import { entranceGarden } from './space-shanghai-bund-riverside-south-garden';

const underside=deck-.38;
export const lowEye=95;
const entries=[lowEye,157,224,287,354];
const gateCentres=gates.map(([a,b])=>(a+b)/2);

// Flood shutters park on the inside, next to (not across) the openings.
// Recess the fixed daylight strips between the diaphragm wall piers.
function floodSide(q:Quay) {
  const {m}=q;
  const stops=stations(roadStart,ferryStart,[...gates.flat(),...bank.map(p=>p[0])]);
  for (let j=1;j<stops.length;j++) {
    const a=stops[j-1],b=stops[j];
    const gate=gates.findIndex(([p,r])=>a>=p && b<=r);
    const n=Math.ceil((b-a)/8.52);
    const at=(u:number,d=0):Point=>[u,river(u)+d];
    const solid=(x:number,z:number,y:number,h:number)=>{
      q.wall(m.granite,at(x),at(z),y,h);
      q.wall(m.ash,at(z,.354),at(x,.354),y,h);
    };
    const ledge=(x:number,z:number,y:number,up:boolean)=>{
      const l=up?x:z, r=up?z:x;
      m.iron.quad([l,y,river(l)],[l,y,river(l)+.354],[r,y,river(r)+.354],[r,y,river(r)]);
    };
    if(gate>=0) {
      solid(a,b,3.077,underside);
      ledge(a,b,3.077,false);
      for(const [u,dir] of [[a,-1],[b,1]]) {
        const v=river(u);
        q.box(m.iron,u,1.661,v+.173,.163,2.925,.567);
        q.box(m.slate,u+dir*1.689,1.617,v+.721,3.146,2.829,.176);
        for (let k=0;k<4;k++) q.box(m.iron,u+dir*(.29+k*.881),1.615,v+.826,.065,2.741,.077);
        q.box(m.red,u,1.394,v+.474,.172,.124,.034);
        q.box(m.brass,u,2.245,v+.471,.177,.082,.035);
      }
      continue;
    }
    for(let k=0;k<n;k++) {
      const x=a+(b-a)*k/n, z=a+(b-a)*(k+1)/n;
      if(z-x<4) {
        solid(x,z,ground,underside);
        continue;
      }
      const l=x+1.155, r=z-1.155;
      solid(x,z,ground,1.128);
      solid(x,z,2.41,underside);
      solid(x,l,1.128,2.41);
      solid(r,z,1.128,2.41);
      ledge(l,r,1.128,true);
      ledge(l,r,2.41,false);
      q.wall(m.iron,at(l),at(l,.354),1.128,2.41);
      q.wall(m.iron,at(r,.354),at(r),1.128,2.41);
      q.wall(m.glass,at(l,.153),at(r,.153),1.128,2.41);
      for(let i=0;i<=3;i++) {
        const u=l+(r-l)*i/3;
        const v=river(u)+.144;
        m.iron.strut([u,1.125,v],[u,2.411,v],.153,4,.067);
      }
    }
  }
}

function approach(q:Quay) {
  const {m}=q;
  const side=(u:number,d=0):Point=>[u,street(u)-.134+d];
  const edge=stations(roadStart,ferryStart,[...back.map(p=>p[0]),
    ...entries.flatMap((u,i)=>[u-(i?2.05:7),u+(i?2.05:7)])]);
  for (let j=1;j<edge.length;j++) {
    const a=edge[j-1],b=edge[j],mid=(a+b)/2;
    if (entries.some((v,i)=>Math.abs(mid-v)<(i?2.05:7))) continue;
    const n=Math.ceil((b-a)/3.16);
    const mesh=mid<62 || mid>388;
    q.wall(m.iron,side(b),side(a),3.047,underside);
    q.wall(m.slate,side(a,-.102),side(b,-.102),3.047,underside);
    if (mesh) {
      q.wall(m.slate,side(b,-.061),side(a,-.061),ground,3.047);
      q.wall(m.ash,side(a,-.128),side(b,-.128),ground,3.047);
      for (let k=0;k<15;k++) {
        const y=.349+.177*k;
        m.iron.strut([a,y,street(a)-.148],[b,y,street(b)-.148],.092,4,.058);
      }
    } else {
      q.wall(m.glass,side(b,-.075),side(a,-.075),ground,3.047);
      for (const y of [.277,2.47,3.04]) m.iron.strut([a,y,street(a)-.168],[b,y,street(b)-.168],.094);
    }
    for(let k=1;k<=n;k++) {
      const u=a+(b-a)*k/n;
      const beam=k%3===0;
      const v=street(u)-.19;
      (beam?m.slate:m.iron).strut([u,ground,v],[u,underside,v],beam?.34:.192,4,beam?.245:.088);
    }
  }
  for(const u of entries.slice(1)) {
    const y=street(u);
    q.box(m.iron,u,3.339,y-.227,4.128,.571,.421,-.069);
    q.box(m.warm,u,3.037,y-.129,3.99,.03,.103,-.069);
    for (const d of [-2.05,2.05]) q.box(m.iron,u+d,1.635,street(u+d)-.149,.101,2.913,.317);
  }

  // Waimā Road 99, photographed from the west. The upper curtain wall
  // of the broad wave continues above the transom of the entrance.
  const f=localFace(lowEye,street(lowEye)-.099,Math.atan2(street(100)-street(90),10));
  const trim=(u:number,y:number,z:number,w:number,h:number,d:number,b:typeof m.iron)=>
    panel(q.g,f,[w,h,d],[u,y,z],b.material);
  trim(0,3.168,0,14.128,.904,.522,m.iron);
  trim(0,2.697,.112,9.83,.072,.236,m.stainless);
  trim(0,2.649,.176,9.73,.029,.15,m.warm);
  const baseline=(u:number):Point=>[f(u,0,.273)[0],f(u,0,.273)[2]];
  q.sign(m.brass,'3号游船码头',baseline(-1.582),baseline(1.582),3.308,.433);
  q.sign(m.brass,'SHILIUPU PIER No.3',baseline(-1.812),baseline(.475),2.914,.153);
  q.sign(m.brass,'99',baseline(1.194),baseline(1.547),2.92,.184);
  for(const dir of [-1,1]) {
    const l=dir*1.49,r=dir*7.02;
    m.glass.quad(f(l,ground,.019),f(l,2.67,.019),f(r,2.67,.019),f(r,ground,.019));
    for(let i=0;i<=4;i++) trim(l+(r-l)*i/4,1.427,.029,.048,2.47,.112,m.stainless);
    trim(dir*4.25,1.34,.049,5.494,.071,.046,m.red);
    trim(dir*1.727,1.305,.15,.037,.614,.059,m.brass);
    for(const y of [1.039,1.577]) trim(dir*1.727,y,.081,.029,.039,.139,m.brass);
    for(const x of [2.39,4.155,5.92,7.685]) {
      q.g.add(new THREE.SphereGeometry(.282,9,6),m.ash.material,f(dir*x,ground+.254,2.211));
    }
  }
}

function seats(q:Quay,u:number,v:number) {
  const {m,box}=q;
  box(m.stainless,u,.633,v,3.289,.078,.146);
  for(const t of [-1.135,1.135]) box(m.iron,u+t,.414,v,.102,.461,.473);
  for(let i=-2;i<=2;i++) {
    const x=u+i*.64;
    box(m.oak,x,.717,v,.601,.111,.473);
    box(m.oak,x,.972,v+.221,.591,.387,.081);
  }
}

// Group the service cores away from the river windows. The public aisle
// behind the seats stays continuous, as does the street gallery under the
// rooflights. Wide transverse gaps serve each of the five access doors.
function serviceCores(q:Quay) {
  const {m}=q;
  const along=(u:number):Point=>[u,river(u)+11.18];
  const rear=(u:number):Point=>[u,street(u)-6.27];
  const details=[...back,...bank].map(p=>p[0]);
  for(const [a,b] of [[45.2,77.4],[114.6,149.5],[164.7,216.5],[231.4,279.1]]) {
    const cuts=stations(a,b,details,5.51);
    for(let i=1;i<cuts.length;i++) {
      const x=cuts[i-1],z=cuts[i];
      for (const [l,r] of [[along(x),along(z)],[rear(z),rear(x)]]) {
        q.wall(m.slate,l,r,ground,.419);
        q.wall(m.ash,l,r,.419,2.682);
        q.wall(m.iron,l,r,2.682,underside);
        const d=l[0]<r[0]?-.013:.013;
        q.wall(m.amber,[l[0],l[1]+d],[r[0],r[1]+d],2.704,2.742);
        q.wall(m.iron,[l[0],l[1]+d],[l[0]-Math.sign(d)*.039,l[1]+d],ground,2.686);
      }
    }
    for (const [l,r] of [[rear(a),along(a)],[along(b),rear(b)]]) {
      q.wall(m.slate,l,r,ground,.419);
      q.wall(m.oak,l,r,.419,2.682);
      q.wall(m.iron,l,r,2.682,underside);
      const x=l[0]+(l[0]===a?-.031:.031);
      for(let i=0;i<6;i++) {
        const v=l[1]+(r[1]-l[1])*(i+.51)/6;
        m.brass.strut([x,.426,v],[x,2.682,v],.041);
      }
    }
  }
}

function waiting(q:Quay) {
  const {m}=q;
  for(let j=0;j<gateCentres.length;j++) {
    const u=gateCentres[j],z=river(u);
    q.box(m.iron,u,2.946,z+3.18,2.36,.67,.109);
    q.sign(m.white,String(j+1),[u-.132,z+3.239],[u+.132,z+3.239],2.95,.47);
    for(const t of [-.88,.88]) q.box(m.stainless,u+t,3.435,z+3.18,.035,.36,.038);
    for(const d of [-2.36,-1.208,1.208,2.36]) {
      q.box(m.stainless,u+d,.682,z+3.744,.246,.953,1.16);
      q.box(m.iron,u+d,1.168,z+3.744,.261,.09,1.18);
      q.box(m.blue,u+d,1.218,z+4.091,.179,.02,.211);
      q.box(m.white,u+d,1.106,z+4.327,.107,.051,.023);
    }
    for (const sign of [-1,1]) {
      const x=u+sign*2.746,y=ground+.005;
      m.slate.quad([x,y,z+.72],[x,y,z+7.76],[x+.085,y,z+7.76],[x+.085,y,z+.72]);
      seats(q,u+sign*7.051,z+4.21);
      seats(q,u+sign*10.852,z+4.21);
      if (j<4) seats(q,u+sign*9.162,z+7.116);
    }
  }
  // The waiting zone runs along the water. Reserve a deeper, unbroken
  // lobby behind it and a clear lane between all five pairs of gate piers.
  for(let j=0;j<42;j++) {
    const u=36.87+j*9.821;
    const x=river(u),w=street(u),depth=w-x;
    q.box(m.slate,u,3.506,(x+w)*.5,.268,.232,depth-.388);
    // Keep the line behind the seats clear as the two rows of columns
    // merge. Centring this support would obstruct the route to gate 5.
    const zs=depth>23?[7.981,depth-7.1]:[Math.min(7.981,depth*.525)];
    if(!gateCentres.some(d=>Math.abs(u-d)<4.38) && !entries.some(d=>Math.abs(u-d)<4.96)) {
      for(const z of zs) {
        m.ash.strut([u,ground,x+z],[u,underside,x+z],.492,4,.473);
        q.box(m.slate,u,.3945,x+z,.499,.369,.518);
      }
    }
    for(const d of depth>23?[2.21,12.14,depth-3.8]:[2.21,depth-3.6]) {
      // Light troughs sit immediately below the exposed transverse beams.
      const a=u-1.745,b=u+1.745,v=x+d;
      m.slate.quad([a,3.386,v-.131],[b,3.386,v-.131],[b,3.386,v+.131],[a,3.386,v+.131]);
      m.warm.quad([a,3.369,v-.072],[b,3.369,v-.072],[b,3.369,v+.072],[a,3.369,v+.072]);
    }
  }
  const u=lowEye+6.624, v=street(lowEye)-7;
  q.box(m.oak,u,.668,v,6.103,.942,1.148);
  q.box(m.ash,u,1.165,v,6.201,.112,1.218);
  q.box(m.amber,u,.48,v+.589,5.787,.03,.035);
  for(let j=-1;j<=1;j++) {
    q.box(m.iron,u+j*1.845,1.515,v,.619,.352,.104);
    q.box(m.stainless,u+j*1.845,1.302,v,.074,.233,.063);
  }
}

export function terminal(q:Quay) {
  floodSide(q);
  approach(q);
  entranceGarden(q);
  serviceCores(q);
  waiting(q);
  const a:Point=[ferryStart,river(ferryStart)],b:Point=[ferryStart,street(ferryStart)];
  q.wall(q.m.ash,b,a,ground,underside);
  // A tall wayfinding blade beside the entrance, outside both traffic lanes.
  const x=lowEye-8.02, v=street(x)+.732;
  q.box(q.m.iron,x,ground+1.974,v,1.284,3.994,.31);
  q.box(q.m.amber,x+.54,ground+2.36,v+.16,.059,2.81,.035);
  q.sign(q.m.white,'3',[x-.354,v+.169],[x+.051,v+.169],3.412,.693);
}
