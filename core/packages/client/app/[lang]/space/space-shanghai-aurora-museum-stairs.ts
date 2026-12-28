import * as THREE from 'three';
import { ribbon, wall, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { levels, well, type Atelier } from './space-shanghai-aurora-museum-kit';

const { x: cx, z: cz, inner, outer } = well;
function corner(radius: number, a: number, y: number): Vec3 {
  return [cx + radius * Math.cos(a), y, cz + radius * Math.sin(a)];
}
function arc(r: number, start = 0, end = Math.PI/2, n = 36): Plan {
  return Array.from({length:n+1}, (_,i) => {
    const [x,,z] = corner(r,start+(end-start)*i/n,0);
    return [x,z];
  });
}

// Leave the landing and the third- to sixth-floor void in the actual slabs.
// A separate three-arm marble stair connects visitor services to level two.
export function structure(k: Atelier) {
  const { g, m, box, slab, solid } = k;
  const ground: Plan = [[-14.85,-6.3],[14.85,-6.3],[14.85,4.92],[10.74,4.92],[10.74,15.23],[-14.85,15.23]];
  const entrance: Plan = [[-14.87,-6.3],[14.89,-6.3],[14.89,15.24],[-14.87,15.24]];
  const feature: Plan = [[5.23,-3.84],[12.93,-3.84],[12.93,3.27],[5.23,3.27]];
  const upper: Plan = [[-11.06,-6.32],[11.78,-6.32],[11.78,cz],[cx,cz],[cx,14.12],[-11.06,14.12]];
  solid(ground,levels[0],.17,m.limestone);
  g.extrude({points:entrance,holes:[feature]},levels[1]-.25,.168,m.alabaster);
  g.extrude({points:entrance,holes:[feature]},levels[1]-.08,.08,m.slate);
  const vault: Plan = [[5.98,-2.74],[9.98,-2.74],[9.98,3.08],[5.98,3.08]];
  for (const y of levels.slice(2)) {
    const room = {points:upper,holes:y===levels[3]?[vault]:[]};
    g.extrude(room,y-.28,.188,m.ash);
    g.extrude(room,y-.09,.09,m.slate);
  }
  vaultedGallery(k);
  // Roof of the light well is continuous. Its lower edge follows the
  // quarter-circle stair cheek rather than a square shaft.
  const crown: Plan = [[-11.03,-6.34],[11.79,-6.34], ...arc(outer+.088), [-11.03,14.12]];
  solid(crown,25.72,.22,m.ash);

  // Public side of the service spine and the back wall of the gallery.
  box(0,2,-6.2,29.72,3.76,.19,m.alabaster);
  box(-14.77,2,4.53,.18,3.75,21.44,m.alabaster);
  box(14.75,2,-.63,.2,3.76,11.11,m.alabaster);
  box(12.75,2,4.79,4.2,3.76,.2,m.alabaster);
  box(10.64,2,10,.18,3.76,10.44,m.alabaster);
  box(-2.1,2,15.12,25.54,3.76,.18,m.alabaster);
  box(.04,5.91,-6.125,29.71,3.78,.21,m.ash);
  box(-14.68,5.91,4.53,.26,3.78,21.42,m.ash);
  box(14.78,5.91,4.57,.2,3.78,21.37,m.ash);
  box(-1.52,5.91,15.08,26.5,3.78,.22,m.ash);
  slab(-14.79,-11.05,-6.26,15.11,7.84,.15,m.ash);
  slab(11.75,14.88,-6.26,15.16,7.85,.164,m.ash);
  slab(-11.05,5.79,14.11,15.11,7.86,.21,m.ash);
  // The broadest part of the entrance floor runs behind the retained
  // corner of the portal. This column line is outside the fan opening.
  for (const [x,z] of [[-8.03,.39],[-1.73,.39],[4.14,.39],[-8.03,7.49],[-1.73,7.49]]) {
    box(x,5.92,z,.48,3.81,.48,m.ash);
    box(x,4.092,z,.505,.144,.505,m.ink);
  }
  for(let i=2;i<6;i++) {
    const y=levels[i], high=i===5?25.53:levels[i+1]-.27, h=high-y;
    box(.35,y+h/2,-6.17,22.78,h,.22,m.ash);
    box(-10.96,y+h/2,3.94,.22,h,20.31,m.ash);
    box(11.69,y+h/2,.94,.17,h,14.44,m.ash);
    for(const x of [-10.834,11.588]) {
      const run=x>0?14.14:20.07;
      box(x,y+.064,run/2-6.02,.034,.128,run,m.ink);
      box(x,y+h-.143,run/2-6.02,.056,.039,run,m.cove);
    }
    if(i<4) {
      box(-2.63,y+h/2,14.017,16.88,h,.17,m.ash);
      box(-2.65,y+.072,13.919,16.86,.144,.032,m.basalt);
      box(-2.65,high-.145,13.87,16.86,.058,.098,m.cove);
    }
    for(const x of [-8.05,-1.55,4.33]) {
      box(x,y+h/2,.72,.44,h,.44,m.teal);
      box(x,y+.07,.72,.463,.14,.464,m.basalt);
    }
  }
  // Linear louvres, perimeter slots and paired projector heads. All
  // fixtures are geometry; no extra runtime light or texture is required.
  for(let i=1;i<6;i++) {
    const low = levels[i], top = i===5?25.5:levels[i+1]-.29;
    const short = i===1;
    for (const z of [-3.7, .11, 4.46, 6.56, 10.57]) {
      const end=z>8?5.65:(i===2||i===3)&&z===.11?5.70:11.45;
      if(i===4&&z>8)continue;
      const start=short?-14.43:-10.71;
      const middle=(start+end)/2;
      box(middle,top-.045,z,end-start,.074,.125,m.ink);
      for(let x=start+1.43;x<end-.45;x+=3.05) {
        box(x,top-.12,z,.08,.109,.069,m.steel);
        box(x,top-.19,z,.28,.1,.116,m.basalt);
        box(x,top-.246,z,.196,.012,.078,m.track);
      }
    }
    for(let j=0;j<18;j++){
      const z=5.26+j*.155;
      box(.27,top-.017,z,22.45,.028,.034,m.alabaster);
    }
    for (const x of [-8.52,-5.99,-3.46,-.93,1.6,4.13]) {
      const end=i===4?7.52:13.8;
      box(x,low+.0015,(end-5.82)/2,.008,.003,end+5.82,m.basalt);
    }
    for (const z of [-4.55,-2.02,.51,3.04,5.57,8.1,10.63,13.16]) {
      if(i===4 && z>8)continue;
      const end=z>8?5.74:i===1&&z>-3.84&&z<3.27?5.20:i===3&&z>-2.74&&z<3.08?5.91:11.58;
      box((end-10.81)/2,low+.0026,z,end+10.81,.0037,.008,m.basalt);
    }
  }
}

// One ninety-degree flight per storey, not a full-turn helix. Each is
// split by the wider, level fan landing visible in the overhead photograph.
export function fans(k: Atelier) {
  const { g,m,box,beam,solid }=k;
  const cheek=arc(outer+.055,0,Math.PI/2,52);
  wall(g,cheek.slice().reverse(),levels[1]-.022,25.56,m.alabaster,undefined,false);
  wall(g,arc(outer+.21,0,Math.PI/2,52),levels[1]-.08,25.56,m.ash,undefined,false);
  const chain=(r:number,y:number)=>cheek.map((_,j)=>corner(r,j*Math.PI/104,y));
  ribbon(g,chain(outer+.04,25.48),chain(outer-.22,25.48),m.cove);
  for(let i=0;i<4;i++) {
    const y=levels[i+1], top=levels[i+2], step=(top-y)/24;
    const run=(Math.PI/2-.218)/24;
    const angles = Array.from({length:26},(_,j)=>j<=12?run*j:run*(j-1)+.218);
    const elevation=(j:number)=>y+step*(j<=12 ? j : j-1);
    const line=(r:number,h:number)=>angles.map((a,j)=>corner(r,a,elevation(j)+h));
    // A folded stone stringer and a continuous sloped soffit are visible
    // from below. Their height remains independent of the nosing thickness.
    ribbon(g,line(inner,-.236),line(outer+.01,-.236),m.ash);
    ribbon(g,line(inner,.025),line(inner,-.236),m.limestone);
    ribbon(g,line(inner-.014,.081),line(inner-.014,.016),m.ink);
    ribbon(g,line(outer-.018,.043),line(outer-.018,-.125),m.alabaster);
    for(let j=0;j<25;j++){
      const a=angles[j], b=angles[j+1], h=elevation(j+1);
      const edge=(start:number,end:number,r0:number,r1:number,n=1):Plan=>
        [...arc(r1,start,end,n),...arc(r0,end,start,n)];
      solid(edge(a,b,inner+.008,outer+.003,j===12?5:1),h,.197,m.limestone);
      // Thin twin grip strips leave an uninterrupted walking surface.
      if(j!==12) for(const off of [.005,.011]) {
        const grip=(r:number)=>[corner(r,a+off,h+.0026),corner(r,a+off+.0021,h+.0026)];
        ribbon(g,grip(outer-.085),grip(inner+.11),m.basalt);
      }
      const count=j===12?10:3;
      for(let n=0;n<count;n++) {
        const t=(n+.5)/count, angle=a+(b-a)*t, crest=elevation(j)+t*(elevation(j+1)-elevation(j));
        const [x,,z]=corner(inner+.043,angle,0);
        const lo=h-.094, hi=crest+1.046;
        g.add(new THREE.CylinderGeometry(.012,.012,hi-lo,4,1,true),m.ink,[x,(lo+hi)/2,z]);
      }
      // Bright handrail and the independent wall-side grab rail.
      for (const [r,rise,w,mat] of [[inner+.043,1.058,.043,m.steel],[outer-.075,.945,.034,m.steel]] as const) {
        const n=j===12?5:1;
        for(let t=0;t<n;t++) {
          const grip=(f:number)=>corner(r,a+(b-a)*f,elevation(j)+(h-elevation(j))*f+rise);
          beam(grip(t/n),grip((t+1)/n),w,mat,w);
        }
      }
      if(j%4===1) {
        const mount=elevation(j)+.906;
        beam(corner(outer-.078,a,mount),corner(outer+.066,a,mount),.031,m.steel);
        const [x,,z]=corner(outer+.019,(a+b)/2,0);
        box(x,h+.24,z,.074,.066,.078,m.track);
      }
    }
    // The clear gap always corresponds to the actual ascending or
    // descending flight. From above, straight and curved rails align.
    const floor=levels[i+2];
    for(const axial of [false,true]) {
      const span=axial && i===3?outer:inner;
      const point=(d:number,h:number):Vec3=>axial?[cx+d,floor+h,cz-.034]:[cx-.034,floor+h,cz+d];
      beam(point(0,1.053),point(span,1.053),.044,m.steel);
      beam(point(0,.061),point(span,.061),.052,m.ink);
      const n=Math.ceil(span/.086);
      for(let t=0;t<n;t++){
        const [x,,z]=point((t+.5)*span/n,0);
        g.add(new THREE.CylinderGeometry(.012,.012,1.036,4,1,true),m.ink,[x,floor+.539,z]);
      }
    }
  }
  // Low ring around the base of the open shaft, visible from all landings.
  for(const [r,h,rise,mat] of [[inner-.12,.055,.01,m.basalt],[inner-.18,.027,.013,m.track]] as const){
    const a=chain(r,levels[1]+rise),b=chain(r-h,levels[1]+rise);
    ribbon(g,a,b,mat);
  }
  // The crown light is a quarter disc, recessed behind a fluted edge.
  const crown: Plan = [[cx,cz], ...arc(inner+.14)];
  solid(crown,25.484,.085,m.cove);
  for(let j=1;j<22;j++) {
    const a=j*Math.PI/44;
    beam(corner(inner+.19,a,25.28),corner(outer-.08,a,25.28),.045,m.ash,.056);
  }
}

// The double-height vault between the jade and ceramic galleries was
// documented at opening. Its span here follows the available column bay.
// https://www.gvm.com.tw/article/16549
function vaultedGallery(k: Atelier) {
  const {m,g,box,beam,panel} = k;
  const y=levels[3];
  const vault=(z:number,dy=0):Vec3[]=>Array.from({length:29},(_,i)=>{
    const a=Math.PI*i/28;
    return [7.98+2.6*Math.cos(a),y+2.384+1.077*Math.sin(a)+dy,z];
  });
  ribbon(g,vault(-3.081),vault(3.41),m.limestone);
  for(const z of [-3.064,-1.46,.157,1.768,3.393]){
    const line=vault(z,-.02);
    for(let i=1;i<line.length;i++)beam(line[i-1],line[i],.043,z< -3||z>3?m.bronze:m.ash,.052);
  }
  for(const s of [-1,1]){
    const x=7.98+s*2.046,z=.17+s*2.954;
    box(7.98+s*2.6,y+2.384,.164,.063,.058,6.513,m.track);
    for(const h of [.081,1.135]){
      box(x,y+h,.17,.064,.058,5.966,m.bronze);
      box(7.98,y+h,z,4.033,.057,.063,m.bronze);
    }
    for(let i=0;i<4;i++) {
      panel([x,y+.611,.17+(i-1.5)*1.468],1.464,1.025,Math.PI/2,m.pane);
      panel([7.98+(i-1.5)*1.017,y+.611,z],1.013,1.025,0,m.pane);
    }
    for(const h of [-.211,-.029]){
      box(x-s*.053,y+h,.17,.022,.042,5.836,m.ink);
      box(7.98,y+h,z-s*.053,3.982,.042,.024,m.ink);
    }
    for(let i=-2;i<=2;i++)box(x,y+.577,.17+1.469*i,.029,1.147,.038,m.ink);
    for(let i=-1;i<=1;i++)box(7.98+1.017*i,y+.577,z,.038,1.147,.029,m.ink);
  }
}
