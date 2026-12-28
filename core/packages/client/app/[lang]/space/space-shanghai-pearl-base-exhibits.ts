import * as THREE from 'three';
import { localFace, wordmark, type Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { band, deg, faceAt, foyer, polar, TAU, trim, type LowerKit } from './space-shanghai-pearl-base-kit';
import { start, end } from './space-shanghai-pearl-base-cinema';

const y = foyer;
const left = 12*deg, right = 32*deg;
const ceiling = 81.12, wall = 19.354;
const lobby = 22*deg;

// Two light locks bridge the change from the low ceiling over the
// entrance and exhibits to the double-curved projection surface.
function aperture({m,box}: LowerKit, a: number) {
  const f = localFace(0,0,a);
  const out = a===start ? -.052 : .052;
  box(m.acoustic,f,[4.703,2.953,.091],[17.52,82.063,out]);
  box(m.lining,f,[.27,2.595,.153],[15.252,79.295,out]);
  box(m.lining,f,[2.68,2.595,.153],[18.518,79.295,out]);
  for(const r of [15.39,17.174]) {
    box(m.gunmetal,f,[.049,2.595,.211],[r,79.295,out]);
    box(m.aqua,f,[.027,2.38,.016],[r,79.287,out*3.1]);
  }
  box(m.nickel,f,[1.833,.079,.213],[16.281,80.565,out]);
  box(m.cold,f,[1.722,.02,.071],[16.28,80.52,out]);
  // The curtain widens above the radius of the floor.
  box(m.lining,f,[.383,3.446,.091],[20.034,82.095,out]);
}

function foyerWalls(k: LowerKit) {
  const {m,box} = k;
  // The chamber is completely internal. Preserve the small round openings
  // and all three inclined shafts of the original model behind the lining.
  band(m.belt,[[19.65,y],[3.125,y]],144);
  band(m.lining,[[3.125,ceiling],[15.217,ceiling]],72);
  band(m.acoustic,[[15.204,y],[15.204,ceiling]],12,right,start);
  band(m.acoustic,[[15.204,y],[15.204,ceiling]],16,end,TAU+left);
  band(m.panel,[[7.18,y],[7.18,ceiling]],6,left,right);
  for (const a of [left,right]) {
    const f = localFace(0,0,a);
    box(m.panel,f,[8.036,3.134,.114],[11.191,79.557,0]);
    box(m.nickel,f,[8.036,.174,.129],[11.191,78.087,0]);
    box(m.glow,f,[7.362,.049,.131],[11.301,80.938,0]);
  }
  // A continuous outward route from the landing, across the entrance and
  // back past the display cases. No dummy lift shaft or opaque door plane.
  band(m.panel,[[wall,ceiling],[wall,y]],6,left,right);
  band(m.panel,[[15.172,ceiling],[wall,ceiling]],6,left,right);
  trim(m.gunmetal,19.172,wall+.011,y,y+.235,6,left,right);
  trim(m.nickel,19.172,wall+.011,80.764,ceiling+.023,6,left,right);
  band(m.glow,[[19.144,80.831],[19.144,80.758]],6,left,right);
  for (const a of [14,20,26,30]) k.downlight(polar(a*deg,17.661,ceiling));
  for (const r of [11.931,13.908]) k.downlight(polar(24*deg,r,ceiling));
  k.lift(y);
  aperture(k,start);
  aperture(k,end);
}

// The radial vestibule is a T-junction. The luminous marker faces the
// arriving visitor, with a recessed arrow to the black entrance tunnel.
function lobbyGuide({g,m,box,font}: LowerKit) {
  const face = faceAt(lobby,19.122,true);
  const cy = y+1.49;
  const frame = (r0:number,r1:number,at:number,material:Members,start=0,length=TAU) => {
    const geometry = new THREE.RingGeometry(r0,r1,Math.ceil(length*10),1,start,length);
    geometry.rotateY(-Math.PI/2-lobby);
    g.add(geometry,material.material,face(0,cy,at));
  };
  // Face and returns sit just in front of the curved liner at the corners.
  box(m.mirror,face,[4.994,2.166,.106],[0,cy,-.037]);
  for (const sign of [-1,1]) {
    box(m.nickel,face,[5.031,.036,.142],[0,cy+sign*1.082,-.051]);
    box(m.nickel,face,[.041,2.17,.139],[sign*2.495,cy,-.051]);
    box(m.gunmetal,face,[.148,2.156,.138],[sign*1.15,cy,-.156]);
  }
  frame(.917,.931,.027,m.aqua,.136,5.81);
  frame(.852,.879,.027,m.shade);
  frame(.952,.966,.028,m.cold,4.22,1.461);
  for (let i=0;i<48;++i) {
    const a=i*TAU/48;
    const p=(r:number)=>face(r*Math.cos(a),cy+r*Math.sin(a),.031);
    (i%6?m.nickel:m.aqua).strut(p(.784),p(i%6 ? .804 : .839),.009);
  }
  wordmark(g,face,font,'78M',[0,cy,.021],1.21,.408,m.glow.material,
    { depth:.021,weight:0,curveSegments:3 });
  for (const u of [1.728,1.956,2.184]) {
    const mat=u>2?m.cold:u>1.8?m.aqua:m.shade;
    mat.chain([face(u-.091,cy+.172,.03),face(u+.086,cy,.03),face(u-.091,cy-.172,.03)],.043);
  }
  // A metal inlay follows the short turn to the right. A second joint
  // on the return side leaves enough clear floor for the walk mesh.
  for (const radius of [15.644,16.854]) {
    const d=.017;
    band(m.nickel,[[radius+d,y+.003],[radius,y+.003]],20,lobby,start);
    band(m.gunmetal,[[radius+d,y+.003],[radius,y+.003]],28,end,TAU+lobby);
  }
  for (let i=0;i<4;++i) {
    const a = (27.4+i*1.315)*deg;
    const lane=localFace(0,0,a);
    const p = (u:number,v:number)=>lane(16.25+u,y+.005,v);
    m.aqua.quad(p(-.149,-.083),p(-.149,-.036),p(0,.065),p(0,.016));
    m.aqua.quad(p(0,.016),p(0,.065),p(.149,-.036),p(.149,-.083));
  }
}

function lightTunnel({m,box}: LowerKit) {
  // Black mirrored flank panels and a field of cool optical tips. The two
  // faint rows are modelled highlights, with no extra planar render targets.
  const r0 = 15.251, r1 = 17.614, h = 80.935, n = 14;
  band(m.mirror,[[r0,y],[r0,h],[r1,h],[r1,y]],n,right,start);
  for (const r of [r0,r1]) {
    const sign = r===r0?1:-1;
    const lip = r+sign*.056;
    band(m.gunmetal,[[r,y+.226],[lip,y+.219],[lip,y]],n,right,start);
    const s = r+sign*.061;
    band(m.aqua,[[s,y+.1025-.0155*sign],[s,y+.1025+.0155*sign]],n,right,start);
    for(let i=0; i<=n; ++i) {
      const a=right+(start-right)*i/n;
      m.seam.strut(polar(a,r,y+.222),polar(a,r,h),.031);
    }
  }
  for (let j=0; j<52; ++j) {
    const a=right+(start-right)*(j+.5)/52;
    const f = localFace(0,0,a);
    for (let i=0;i<11;++i) {
      const r=15.386+i*.205;
      const phase = .5+.5*Math.sin(a*47+r*4.43+.96*Math.cos(i*2.14+j*.8));
      const radius=.009+.024*phase;
      const material=phase>.71?m.cold:phase>.29?m.aqua:m.violet;
      const v=h-.012;
      material.quad(f(r-radius,v,0),f(r,v,-radius),f(r+radius,v,0),f(r,v,radius));
    }
    for (const r of [r0+.018,r1-.018]) {
      for (let i=0;i<4;++i) {
        const height=h-.145-.204*i;
        const d=.021-i*.0022;
        const layer = i<2 ? m.aqua : m.shade;
        const side = r<16?1:-1;
        layer.quad(f(r,height-d,0),f(r,height,-d*side),f(r,height+d,0),f(r,height,d*side));
      }
    }
  }
  const throat = localFace(0,0,right);
  box(m.gunmetal,throat,[2.434,.287,.18],[16.426,80.935,0]);
  box(m.gunmetal,throat,[wall-17.603,3.136,.155],[(wall+17.603)/2,79.556,0]);
  box(m.glow,throat,[1.769,.026,.062],[16.425,80.781,0]);
}

// Original blank wearable prototypes, sized for a tabletop showcase.
// The cuffs are hollow bent bands with a clasp, face and flush crown.
function bracelet(k: LowerKit, f: Face, u: number, accent: Members) {
  const {m,box}=k;
  const cy=y+1.16;
  const p = (x:number,t:number,d:number) => f(u+x,cy+(.077+d)*Math.cos(t),.018+(.067+d)*Math.sin(t));
  const edge = .385;
  for (let i=0;i<20;++i) {
    const a=edge+(TAU-2*edge)*i/20, b=edge+(TAU-2*edge)*(i+1)/20;
    const mat = i===10?m.brass:accent;
    mat.quad(p(-.019,a,0),p(-.019,b,0),p(.019,b,0),p(.019,a,0));
    mat.quad(p(.019,a,-.008),p(.019,b,-.008),p(-.019,b,-.008),p(-.019,a,-.008));
    for(const s of [-1,1]) {
      const t=s>0?a:b, v=s>0?b:a;
      mat.quad(p(.019*s,t,0),p(.019*s,t,-.008),p(.019*s,v,-.008),p(.019*s,v,0));
    }
  }
  box(m.silver,f,[.064,.024,.061],[u,cy+.074,.019]);
  box(m.mirror,f,[.057,.009,.057],[u,cy+.089,.019]);
  box(m.aqua,f,[.029,.005,.008],[u,cy+.094,.023]);
  box(m.brass,f,[.009,.013,.013],[u+.035,cy+.074,.018]);
  box(m.gunmetal,f,[.025,.168,.025],[u,y+1.07,.018]);
}

function headset({m,box}: LowerKit, f: Face, u: number, accent: Members) {
  const cy=y+1.187;
  const arch=(t:number,offset:number,d:number)=>f(
    u+(.105+offset)*Math.cos(t),cy+.054+(.137+offset)*Math.sin(t),d);
  for(let i=0;i<16;++i) {
    const a=Math.PI*i/16, b=Math.PI*(i+1)/16;
    for(const side of [-1,1]) {
      const p = side>0?a:b, q = side>0?b:a;
      const skin=side>0?accent:m.seam;
      skin.quad(arch(p,.008*side,-.026),arch(q,.008*side,-.026),
        arch(q,.008*side,.036),arch(p,.008*side,.036));
      m.nickel.quad(arch(p,.008,-.031*side+.005),arch(p,-.008,-.031*side+.005),
        arch(q,-.008,-.031*side+.005),arch(q,.008,-.031*side+.005));
    }
  }
  for (const side of [-1,1]) {
    const p=(r:number)=>f(u+side*r,cy,.004);
    box(m.nickel,f,[.021,.066,.029],[u+.105*side,cy+.044,.005]);
    m.seam.strut(p(.055),p(.087),.108,12,.126);
    accent.strut(p(.087),p(.112),.101,12,.116);
    m.nickel.strut(p(.112),p(.118),.074,12,.079);
    const face=(r:number,t:number)=>f(u+side*r,
      cy+(r===.055 ? .063 : .0395)*Math.sin(t),.004+(r===.055 ? .054 : .037)*Math.cos(t));
    for(let j=0;j<12;++j) {
      const a=TAU*j/12, b=TAU*(j+1)/12;
      m.belt.triangle(p(.118),face(.118,side*b),face(.118,side*a));
      m.seam.triangle(p(.055),face(.055,side*a),face(.055,side*b));
    }
  }
  m.nickel.chain([f(u,y+.991,-.043),f(u,cy+.181,-.043),f(u,cy+.181,.028)],.014);
}

function visor({m,box}: LowerKit, f: Face, u: number, color: Members) {
  // A bent lens, spring arms and a folding display hinge.
  const cy=y+1.193;
  const point=(a:number,h:number,offset=0)=>f(u+(.101+offset)*Math.sin(a),
    cy+h,.017+(.101+offset)*Math.cos(a));
  for(let j=0;j<18;++j) {
    const a=(j-9)*.128, b=(j-8)*.128;
    const v=(t:number)=>-.041+.018*Math.exp(-32*t*t);
    m.mirror.quad(point(a,v(a)),point(b,v(b)),point(b,.039),point(a,.039));
    color.quad(point(a,.039),point(b,.039),point(b,.055),point(a,.055));
    m.belt.quad(point(a,.055),point(b,.055),point(b,.055,-.017),point(a,.055,-.017));
    m.seam.quad(point(b,v(b),-.017),point(a,v(a),-.017),point(a,.055,-.017),point(b,.055,-.017));
    m.nickel.strut(point(a,v(a)),point(b,v(b)),.005);
  }
  for (const side of [-1,1]) {
    const hinge = point(side*1.152,.028,-.005);
    const anchor = f(u+side*.086,cy+.026,-.058);
    m.belt.strut(hinge,anchor,.013,4,.027);
    m.seam.strut(anchor,f(u+side*.078,cy-.006,-.112),.016);
    box(color,f,[.024,.053,.041],[u+.087*side,cy+.014,.054]);
    box(m.cold,f,[.021,.008,.007],[u+.043*side,cy+.01,.11]);
  }
  box(m.nickel,f,[.111,.012,.024],[u,cy-.049,.097]);
  m.gunmetal.chain([f(u,y+.992,.015),f(u,cy-.061,.015),f(u,cy-.053,.101)],.016);
}

function casework(k: LowerKit, a: number, model: typeof bracelet) {
  const {m,box}=k;
  const f=faceAt(a,15.579);
  box(m.gunmetal,f,[1.676,.097,.411],[0,y+.048,0]);
  box(m.panel,f,[1.729,.81,.505],[0,y+.5,0]);
  box(m.nickel,f,[1.803,.064,.568],[0,y+.932,0]);
  box(m.glow,f,[1.72,.024,.502],[0,y+.97,0]);
  for (const side of [-1,1]) {
    const u=.885*side, v=.269*side;
    m.glass.quad(f(u,y+.965,-.269),f(u,y+1.627,-.269),f(u,y+1.627,.269),f(u,y+.965,.269));
    m.glass.quad(f(-.885,y+.965,v),f(-.885,y+1.627,v),f(.885,y+1.627,v),f(.885,y+.965,v));
    for(const d of [-.268,.268]) m.silver.strut(f(u,y+.965,d),f(u,y+1.63,d),.014);
    box(m.silver,f,[.024,.026,.558],[u,y+1.629,0]);
    box(m.nickel,f,[1.764,.026,.018],[0,y+1.629,v]);
  }
  m.glass.quad(f(-.885,y+1.628,-.269),f(-.885,y+1.628,.269),f(.885,y+1.628,.269),f(.885,y+1.628,-.269));
  for (let i=0;i<3;i++) {
    const u=(i-1)*.545;
    model(k,f,u,[m.red,m.belt,m.silver][i]);
    box(m.silver,f,[.277,.017,.242],[u,y+.988,.009]);
    box(m.seam,f,[.19,.011,.077],[u,y+.986,.171]);
    box(m.silver,f,[.117,.005,.008],[u,y+.993,.156]);
  }
}

function interaction(k: LowerKit) {
  const {m,box,g}=k;
  const top=TAU+left;
  const r=wall;
  band(m.panel,[[15.182,ceiling],[r,ceiling],[r,y]],20,end,top);
  trim(m.gunmetal,19.17,19.33,y,y+.156,20,end,top);
  // Four downward-looking units over an independent unbranded wall.
  for(let j=0;j<4;++j) {
    const a=end+(top-end)*(j+.5)/4;
    const f=faceAt(a,16.993);
    box(m.gunmetal,f,[.462,.085,.418],[0,ceiling-.034,0]);
    box(m.nickel,f,[.536,.194,.491],[0,ceiling-.191,.004]);
    box(m.seam,f,[.215,.111,.08],[.103,ceiling-.204,.257]);
    box(m.cold,f,[.068,.061,.021],[.128,ceiling-.211,.305]);
    k.downlight(polar(a,15.815,ceiling),.091);
  }
  const z0=end+.079, z1=top-.043, segments=56;
  band(m.gunmetal,[[19.246,y+.481],[19.187,y+.503],[19.187,y+2.658],[19.251,y+2.68]],segments,z0,z1);
  band(m.field,[[19.177,y+2.624],[19.177,y+.531]],segments,z0,z1);
  for (const h of [.607,2.54]) band(m.aqua,[[19.161,y+h+.015],[19.161,y+h]],segments,z0,z1);
  // Tactile targets and the line between them form an abstract circuit.
  // No characters, artwork, program content or branding are reproduced.
  const path: Vec3[]=[];
  for(let j=0;j<14;++j) {
    const a=z0+(z1-z0)*(j+.5)/14;
    const h=y+1.338+.237*Math.sin(j*1.49);
    const angle=-Math.PI/2-a;
    const surface=faceAt(a,19.123,true);
    const node = (j%3===1 ? m.violet:m.aqua);
    const mark = (r0:number,r1:number,d:number,batch:Members)=>{
      const geo=new THREE.RingGeometry(r0,r1,20);
      geo.rotateY(angle);
      g.add(geo,batch.material,surface(0,h,d));
    };
    mark(.119,.143,.01,m.cold);
    mark(.058,.113,.009,node);
    mark(.012,.056,.008,m.shade);
    path.push(surface(-.243,h+.193,0),surface(0,h+.324,0),surface(.231,h+.181,0));
    const cap=(j%5+2)*.086;
    box(node,surface,[.063,cap,.016],[0,y+2.46-cap/2,.005]);
    box(m.shade,surface,[.196,.016,.021],[0,h-.212,.005]);
  }
  m.violet.chain(path,.029);
  casework(k,322*deg,bracelet);
  casework(k,339*deg,headset);
  casework(k,356*deg,visor);
}

export function exhibits(k: LowerKit) {
  foyerWalls(k);
  lobbyGuide(k);
  lightTunnel(k);
  interaction(k);
}
