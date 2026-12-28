import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { canopyFinish } from './space-bund-esplanade-lights-finish';
import { galleryLight } from './space-shanghai-jinmao-light';
import { regentGlass } from './space-shanghai-glass';
import { waitanyuanFinish } from './space-bund-waitanyuan-finish';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export const DEG = Math.PI / 180;
export const level = { floor: .21, concourse: 6.71, terrace: 23.21, dining: 24.21, eave: 27.56, roof: 40.21 };
export const bridgeAngle=5;
export const centre: Point = [-992, 6946];
const yaw = 40 * DEG;
export type Skin = THREE.Material;
export type Curve = (angle: number) => Vec3;
export const radial = (a: number, r: number, y: number): Vec3 => [r*Math.cos(DEG*a),y,r*Math.sin(DEG*a)];
export const ellipse = (a: number, rx: number, rz: number, p = 2) =>
  (Math.abs(Math.cos(DEG*a)/rx)**p + Math.abs(Math.sin(DEG*a)/rz)**p)**(-1/p);
export const lift = (v: Vec3, y: number): Vec3 => [v[0],y,v[2]];
export const mix = (v: Vec3, w: Vec3, t: number): Vec3 =>
  [v[0]+(w[0]-v[0])*t,v[1]+(w[1]-v[1])*t,v[2]+(w[2]-v[2])*t];
export const span = (a: Vec3, b: Vec3) => Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export const inSector = (a: number, centre: number, half: number) =>
  Math.abs((a-centre+540)%360-180) < half;

// The long direction of the Shibo Avenue frontage runs NE. In this frame
// the plan has a pinched NW side and a broad wing at the Celebration Square
// end. Preserve those shoulders from way/137230485, filtering the survey
// chords before fitting the published 206 x 165 metre span.
function survey(plan: Plan) {
  const c=Math.cos(yaw), s=Math.sin(yaw);
  const local=plan.map(([x,z]):Point=>[x*c-z*s,x*s+z*c]);
  const radii=Array.from({length:360},(_,i)=>{
    const u=Math.cos(i*DEG), v=Math.sin(i*DEG);
    for (let j=0;j<local.length;j++) {
      const [x,z]=local[j], [a,b]=local[(j+1)%local.length];
      const dx=a-x, dz=b-z, det=u*dz-v*dx;
      if (Math.abs(det)<1e-8) continue;
      const d=(x*dz-z*dx)/det, t=(v*x-u*z)/det;
      if (d>0 && t>=-1e-8 && t<=1+1e-8) return d;
    }
    throw Error('Expo arena footprint no longer encloses the site centre');
  });
  const kernel=Array.from({length:35},(_,i)=>1+Math.cos((i-17)*Math.PI/18));
  const smooth=radii.map((_,a)=>kernel.reduce((sum,w,i)=>sum+w*radii[(a+i+343)%360],0)/18);
  const width=(d:number)=>{
    const q=smooth.map((r,i)=>r*Math.cos((i-d)*DEG));
    return Math.max(...q)-Math.min(...q);
  };
  const sx=206/width(0), sz=165/width(90);
  return (a:number)=>{
    const t=(a%360+360)%360, i=Math.floor(t);
    const d=smooth[i]+(smooth[(i+1)%360]-smooth[i])*(t-i);
    return d*Math.hypot(sx*Math.cos(DEG*t),sz*Math.sin(DEG*t));
  };
}

export function arenaKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site=block('Mercedes-Benz Arena Shanghai',centre,lots,material);
  const {g,finish}=site, radius=survey(site.outline(137230485));
  const rim=(a:number,y:number,inset=0)=>radial(a,radius(a)-inset,y);
  const m={
    pearl:finish('pearlescent honeycomb roof',0xd6dce2,.34,.371,.139),
    silver:canopyFinish(finish('satin aluminium soffit',0xcad3e2,.25,.41,.177),'fan'),
    event:exteriorFinish(finish('performance floor',0x464856,.109,.361,.168),'terrace'),
    lining:finish('gallery felt',0x303446,.038,.75,.178),
    shade:finish('panel recesses',0x454c59,.23,.54,.064),
    trim:finish('brushed edges',0xb7c2c9,.57,.28,.165),
    chalk:finish('white structural steel',0xe1e5e5,.23,.37,.214),
    graphite:finish('steel and ceiling grids',0x292e3a,.37,.5,.074),
    black:finish('acoustic lining',0x161824,.032,.89,.17),
    grass:waitanyuanFinish(finish('sloping turf',0x47672e,.011,.93,.073),'lawn'),
    paving:exteriorFinish(finish('granite flags',0xafaead,.058,.62,.145),'terrace'),
    floor:exteriorFinish(finish('concourse stone',0xb8b5ae,.058,.46,.274),'promenade'),
    wall:exteriorFinish(finish('fitted metal wall panels',0x8d969e,.26,.45,.192),'aluminium'),
    glass:regentGlass(finish('clear balustrades and doors',0x9dbecc,.12,.13,.02)),
    teal:finish('fritted canopy glass',0x78a3b3,.36,.25,.214),
    bronze:finish('bar and suite counters',0xad774e,.32,.33,.24),
    cream:finish('lounge and corridor linings',0xe9d7bc,.12,.61,.346),
    seat:finish('indigo seat backs',0x244075,.083,.59,.333),
    seatTop:finish('upholstered seat pans',0x344e88,.055,.62,.27),
    tread:finish('concrete seating platforms',0x555863,.09,.79,.19),
    lamp:galleryLight(finish('warm track lighting',0xffd69b,.12,.24,1.43)),
    white:finish('lit inscriptions and rail',0xf8fbff,.09,.28,1.89),
    ice:galleryLight(finish('edge lighting',0x66baff,.09,.32,1.52)),
    blue:galleryLight(finish('video displays',0x264df7,.083,.26,1.93)),
    rose:galleryLight(finish('stage light',0xeb3681,.062,.26,1.74)),
    amber:finish('gold LED ribbon',0xffab49,.07,.26,1.73),
  };
  for (const mat of [m.graphite,m.shade,m.lining,m.wall,m.black,m.teal,m.lamp,m.white,m.ice,m.chalk,m.seat,m.blue,m.rose,m.amber,m.trim,m.cream,m.tread]) {
    mat.side=THREE.DoubleSide;
  }

  // Large, thin assemblies (cladding, railing glass and the seating bowl)
  // are accumulated as triangles, not tens of thousands of BoxGeometries.
  const batches=new Map<Skin,{pos:number[];uv:number[]}>();
  function tri(mat:Skin,a:Vec3,b:Vec3,c:Vec3) {
    let batch=batches.get(mat);
    if (!batch) { batch={pos:[],uv:[]}; batches.set(mat,batch); }
    batch.pos.push(...a,...b,...c);
    if (mat===m.silver) {
      // Project twelve broad pools onto the actual curved soffit. The UV
      // pair is the signed offset and optical depth for the canopy wash.
      for (const [x,y,z] of [a,b,c]) {
        const az=Math.atan2(z,x),depth=(y-15.03)/6.8;
        batch.uv.push(.348*Math.sin(6*az+.23*depth),.532+.63*depth*depth+.052*Math.cos(3*az));
      }
      return;
    }
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    // Metre-scale UVs. Keep the ground grid continuous across ring seams.
    if (Math.abs(uy)+Math.abs(vy)<1e-6) batch.uv.push(a[0],a[2],b[0],b[2],c[0],c[2]);
    else {
      const width=Math.hypot(ux,uy,uz);
      batch.uv.push(0,0,width,0,(ux*vx+uy*vy+uz*vz)/width,
        Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/width);
    }
  }
  function quad(mat:Skin,a:Vec3,b:Vec3,c:Vec3,d:Vec3) {
    tri(mat,a,b,d); tri(mat,d,b,c);
  }
  // With increasing polar angle: outer to inner faces up, low to high
  // faces out. Keeping this winding also gives the walker a real floor.
  function band(mat:Skin,lo:Curve,hi:Curve,step=2,from=0,to=360) {
    const n=Math.round((to-from)/step);
    for(let i=0;i<n;i++) {
      const a=from+i*(to-from)/n,b=from+(i+1)*(to-from)/n;
      quad(mat,lo(a),hi(a),hi(b),lo(b));
    }
  }
  function box(mat:Skin,x:number,y:number,z:number,w:number,h:number,d:number) {
    g.box([w,h,d],[x,y,z],mat);
  }
  const beam=(mat:Skin,a:Vec3,b:Vec3,w:number,d=w)=>g.beam(a,b,w,mat,d);
  function complete(){
    for (const [mat,{pos,uv}] of batches) {
      const geom=new THREE.BufferGeometry();
      geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geom.computeVertexNormals();
      g.add(geom,mat);
    }
    batches.clear();
    const group=site.group();
    for(const mesh of group.children as THREE.Mesh[]) mesh.geometry.rotateY(yaw);
    return group;
  }
  return {g,m,font,radius,rim,tri,quad,band,box,beam,complete};
}
export type Arena = ReturnType<typeof arenaKit>;
