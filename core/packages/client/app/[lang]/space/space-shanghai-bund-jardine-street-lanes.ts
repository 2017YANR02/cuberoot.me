import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { origin, run, side, type Site } from './space-shanghai-bund-jardine-street-kit';

const top=.21;
function outside(site: Site) {
  const {g,m,plan,box,strip,cyl,local} = site;
  // Join the three actual end points of the old Bund pavement, not a
  // square cap at Z=1215. Then follow the six metre Yuanmingyuan carriageway.
  const corner = local(-1458.6014,1215);
  const returnEdge = local(-1458.129,1215.087);
  const wallEnd = local(-1455.9,1215);
  const rim: Plan = [corner,local(-1458.842,1216.302),[-10.724,13.42],[-10.942,14.526],[-11.014,15.094]];
  const border: Plan = [corner,returnEdge,wallEnd,[-5.077,-5.887],[-5.077,6.049],
    [-1.707,6.049],plan[2],plan[3],...rim.slice(1).reverse()];
  // The existing recessed west threshold ends 26.5 mm above these setts.
  g.extrude({points:border},-.072,.282,m.paving);
  g.extrude({points:[[-1.707,6.048],[9.197,6.048],plan[1],plan[2]]},.025,.184,m.sill);
  const roadX=(z: number)=>-7.968-(z+4.64)*.1527;
  const line=(z: number,d: number):Vec3=>[roadX(z)+d,top+.008,z];
  for(const d of [.18,.418])strip([line(-4.637,d+.034),line(14.433,d+.034)],[line(-4.637,d),line(14.433,d)],m.sill);
  for(const i of run(17)) {
    const z=-4.601+i*1.119;
    const a=line(z,.055),b=line(z+1.109,.055);
    g.beam([a[0],.174,a[2]],[b[0],.174,b[2]],.19,m.sill,.107);
  }
  // Small contrasting stones pick up the pattern across the older portico.
  for(const i of run(15)) {
    const z=-5.255+i*1.277;
    for(let x=-5.671;x>roadX(z)+1.24;x-=1.119) {
      box(origin,x,.211,z,.232,.012,.149,(i%2)?m.sill:m.reveal);
    }
  }
  for(const z of [-3.817,.316,4.884,9.431,13.34]) {
    const x=roadX(z)+.674;
    cyl([x,.255,z],.158,.098,m.sill);
    cyl([x,.598,z],.083,.641,m.dark,12,.099);
    for(const y of [.359,.855])cyl([x,y,z],.102,.037,m.brass);
    cyl([x,.925,z],.111,.069,m.bronze,12,.094);
  }
  // Drop the crossing below the granite kerb on the south side. Cut a
  // notch in the pavement, so that the incline has no flat slab underfoot.
  const a:Point=[-11.549,19.29],b:Point=[-1.384,20.918];
  const at=(x:number,d=0):Point=>[x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])+d];
  const left=-11.01,right=-8.067,depth=2.162;
  const southern:Plan=[a,local(-1462.927,1240.201),local(-1463.932,1247.6),
    local(-1460.8,1247.6),[-1.384,27.337],b,at(right),at(right,depth),at(left,depth),at(left)];
  g.extrude({points:southern},-.061,.271,m.paving);
  const row=(d:number,y:number):Vec3[]=>[left,right].map(x=>[x,y,at(x,d)[1]]);
  strip(row(0,.028),row(depth,top),m.paving);
  strip(row(0,-.056),row(0,.028),m.sill);
  for(const [p,q] of [[a,at(left)],[at(right),b]])
    g.beam([p[0],.171,p[1]],[q[0],.171,q[1]],.107,m.sill,.052);
  for(const j of run(9)) {
    const x=left+.196+j*.318;
    const p=at(x,depth+.224);
    box(origin,x,.203,p[1],.311,.029,.343,m.sill);
    for(const s of side)for(const t of side)
      cyl([x+s*.071,.221,p[1]+t*.078],.033,.013,m.brass,7,.041);
  }
  for(const j of run(4)) {
    const p=local(-1463.049-.173*j,1241.216+1.458*j);
    box(origin,p[0]+.339,.215,p[1],.256,.019,.931,m.sill);
  }
}

function parasol(site: Site, f: Face, u: number, d: number) {
  const {g,m,cyl,strip}=site;
  cyl(f(u,.473,d),.365,.123,m.sill);
  cyl(f(u,1.786,d),.044,2.641,m.bronze);
  const ring=(r: number,y: number)=>run(9).map(i=>f(u+r*Math.cos(i*Math.PI/4),
    y,d+r*Math.sin(i*Math.PI/4)));
  const a=ring(.164,3.099),b=ring(1.935,2.761),c=ring(1.928,2.62);
  strip(b,a,m.liner);
  strip(ring(.16,3.074),ring(1.929,2.737),m.liner);
  strip(c,b,m.liner);
  strip(a,ring(.023,3.174),m.bronze);
  cyl(f(u,3.187,d),.057,.097,m.brass,8);
  for(const i of run(8)) {
    g.beam(f(u,2.987,d),b[i],.025,m.bronze);
    const p=b[i];
    g.beam(f(u,2.378,d),[(p[0]+a[i][0])*.5,2.89,(p[2]+a[i][2])*.5],.031,m.dark);
  }
}

// Three west arches, staggered timber deck and the half-enclosed seating area
// in the 2016 terrace photographs. No assumption about the current operator.
function terrace(site: Site) {
  const {g,m,box,face,cyl} = site;
  const f=face(2);
  box(f,-3.291,.234,2.045,3.342,.058,4.097,m.boards);
  box(f,1.692,.313,2.045,6.594,.206,4.097,m.boards);
  for(const j of run(23)) {
    const d=.132+j*.175;
    box(f,-3.29,.264,d,3.316,.009,.012,m.bronze);
    box(f,1.694,.417,d,6.564,.009,.012,m.bronze);
  }
  for(const u of [-.151,2.851]) {
    box(f,u,1.177,2.053,2.354,.088,.892,m.oak);
    for(const s of side) {
      box(f,u+s*.944,.781,2.053,.119,.756,.761,m.boards);
      box(f,u,.857,2.053+s*.806,2.376,.088,.422,m.oak);
      for(const t of side)box(f,u+t*.976,.619,2.053+s*.806,.109,.427,.352,m.boards);
    }
    box(f,u,.802,2.053,1.911,.153,.112,m.oak);
  }
  parasol(site,f,2.856,2.05);
  for(const i of run(5)) {
    const p=i*1.51-1.287;
    box(f,p,.936,4.09,.062,1.071,.069,m.dark);
  }
  for(const y of [.538,1.038,1.458])box(f,1.73,y,4.088,6.119,.047,.058,m.dark);
  for(const s of side) {
    const u=s>0?4.765:-1.29;
    box(f,u,.688,3.621,.368,.564,.796,m.bronze);
    for(const i of run(5))g.add(new THREE.IcosahedronGeometry(.183,0)
      .scale(1.05,.948+.262*(i%2),1.13),m.green,f(u+.055*Math.sin(i*7),1.017,3.292+i*.164));
  }
  for(const p of [-4.576,-1.944]) {
    cyl(f(p,.524,1.041),.127,.514,m.dark,12,.156);
    cyl(f(p,.777,1.041),.144,.03,m.bronze);
  }
}

function rear(site: Site) {
  const {m,strip,box,plan,local,cyl} = site;
  // Replacement of service way 177993358 alone. The roadway immediately to
  // the west and the drive branching south are retained at world Y=-0.64.
  const service:Plan=[[-1465.5,1237.6],[-1443.9,1241.6],[-1427,1244.4],[-1424.2,1244.8],
    [-1420.4,1245.4],[-1413.8,1245.9],[-1370.9,1247.3],[-1357.1,1248.5],[-1345.6,1249.7]];
  const axis=service.map(([x,z])=>local(x,z));
  const face:Plan=[[-11.014,15.094],...plan.slice(3,12)];
  const edge:Plan=[[-11.549,19.29],[-1.384,20.918],...axis.slice(1).map(([x,z]):Point=>[x,z+1.984])];
  const stations = Array.from(new Set([...axis.slice(1,-1),...face.slice(1,-1),edge[1]].map(p=>p[0]))).sort((a,b)=>a-b);
  const zAt=(pts: Plan, x: number)=>{
    const i=pts.findIndex(([u])=>u>=x);
    const k=i===-1?pts.length-1:Math.max(1,i);
    const [x0,z0]=pts[k-1],[x1,z1]=pts[k];
    return z0+(z1-z0)*(x-x0)/(x1-x0);
  };
  // Crown the lane and mitre the north-side drain in a single shared
  // section. The building swings close to the centre line in the middle.
  const north:Plan=[face[0],...stations.map((x):Point=>[x,zAt(face,x)]),face[face.length-1]];
  const south:Plan=[edge[0],...stations.map((x):Point=>[x,zAt(edge,x)]),edge[edge.length-1]];
  const cross = north.map(([x,z],i) => {
    const [sx,sz]=south[i],center=zAt(axis,x);
    const w=Math.max(.419,Math.min(center-z-1.62,3.893));
    const q=(u:number,y:number):Vec3=>[x+(sx-x)*(u-z)/(sz-z),y,u];
    return [q(z,.169),q(z+w-.146,.131),q(z+w,.131),q(z+w,.041),q(z+w+.17,.041),
      q(center,.071),q(sz,.028),q(sz,-.091)];
  });
  for(const [k,mat] of [m.paving,m.sill,m.sill,m.reveal,m.drive,m.drive,m.sill].entries()) {
    strip(cross.map(v=>v[k]),cross.map(v=>v[k+1]),mat);
  }
  for(const i of [0,cross.length-1]) {
    const row=cross[i].slice(0,7),low=row.map(([x,,z]):Vec3=>[x,-.086,z]);
    for(const k of [0,1,3,4,5])strip(i?[row[k],row[k+1]]:[low[k],low[k+1]],
      i?[low[k],low[k+1]]:[row[k],row[k+1]],m.sill);
  }
  for (const i of [1,4,8,10,13,15]) {
    const p=cross[i][3];
    if(i<cross.length-1 && cross[i+1][3][0]-p[0]>.965) {
      const q=cross[i+1][3],f=localFace(p[0],p[2],Math.atan2(q[2]-p[2],q[0]-p[0]));
      box(f,.428,.042,.093,.649,.017,.139,m.dark);
      for(const j of run(10))box(f,.138+j*.065,.055,.093,.019,.017,.136,m.sill);
    }
  }
  for (const x of [-4.013,20.144,58.56,82.071]) {
    const z=zAt(axis,x)+.519;
    cyl([x,.063,z],.327,.024,m.bronze,16);
    cyl([x,.079,z],.287,.014,m.dark,16);
    for(const j of run(7)){
      const a=(j-3)*.069;
      box(origin,x+a,.09,z,.028,.018,2*Math.sqrt(.266*.266-a*a),m.roof);
    }
  }
  for(const x of [82.3,85.52,90.983,96.431,102.045]) {
    const z=zAt(face,x)+.72;
    cyl([x,.524,z],.079,.772,m.bronze,10,.093);
    cyl([x,.911,z],.096,.064,m.brass);
    cyl([x,.167,z],.141,.09,m.sill);
  }
  // Low service gate, set back from the junction and entirely within
  // the wider eastern setback. No barrier or fixtures span the walking lane.
  const screen=localFace(100.822,19.936,-.19);
  for(const sign of side)box(screen,sign*2.497,1.143,0,.138,2.034,.136,m.dark);
  for(const y of [.311,2.059])box(screen,0,y,.01,4.936,.073,.112,m.bronze);
  for(const t of run(17))box(screen,(t-8)*.277,1.185,.044,.036,1.739,.044,m.dark);
}

export function street(site: Site) {
  outside(site);
  terrace(site);
  rear(site);
}
