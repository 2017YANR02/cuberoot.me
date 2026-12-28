import { CylinderGeometry, type Mesh } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { between, block, length, localFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { bedding } from './space-shanghai-garden';
import { Members } from './space-shanghai-tower-members';

// B13A and B13B on the original EE&K drawings are street numbers 6 and 7
// at 18 Gongping Road. There is no building way on this peninsula in the
// Huangpu extract. The south-east corner of No. 6 is the local plan origin.
const origin: Point = [610.6, 152.8];
const angle = -.062, c = Math.cos(angle), s = Math.sin(angle);
export const local = ([x,z]:Point): Point =>
  [(x-origin[0])*c + (z-origin[1])*s, (z-origin[1])*c - (x-origin[0])*s];
export const deck = 1.24;
export const second = deck + 6;
export const floor = (n:number) => second + (n-2)*4.4;
export const xyz = ([x,z]: Point, y:number): Vec3 => [x,y,z];
export const flat = localFace(0,0,0);

// Start at the left jamb as seen from outside. Positive projection faces
// the observer, so the same section works on both returns of the wharf.
export function elevation(a:Point, b:Point) {
  return { face: localFace(...a, Math.atan2(b[1]-a[1], b[0]-a[0])), span: length(a,b) };
}

export function twins(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Huishan West Basin B13', origin, lots, material);
  const {g,finish} = site;
  const m = {
    paving: new Members(g, exteriorFinish(finish('quay granite',0xb9b5a9,.043,.78,.093),'promenade')),
    kerb: new Members(g, exteriorFinish(finish('coping',0x82837e,.068,.72,.13),'cladding')),
    marble: new Members(g, exteriorFinish(finish('light stone',0xd8cbb6,.111,.35,.28),'marble')),
    dark: new Members(g, finish('graphite gaskets',0x222931,.33,.43,.052)),
    silver: new Members(g, finish('brushed stainless steel',0xafb9bb,.562,.298,.162)),
    jacket: new Members(g, exteriorFinish(finish('rolled aluminium',0xc2c7c3,.446,.248,.206),'aluminium')),
    chrome: new Members(g, finish('bright rails',0xe0e3df,.468,.226,.22)),
    zinc: new Members(g, finish('zinc transoms',0x647583,.411,.343,.131)),
    vent: new Members(g, exteriorFinish(finish('ventilated spandrels',0x455360,.348,.504,.096),'louvre')),
    fired: new Members(g, finish('fired clay',0xb9523b,.083,.62,.21)),
    ochre: new Members(g, finish('grazed clay',0xc85d37,.084,.5,2.93)),
    red: new Members(g, finish('sign enamel',0xc72023,.13,.34,.68)),
    office: new Members(g, curtain(finish('blue grey office glazing',0x54768a,.458,.183,.001),'laminate')),
    lowE: new Members(g, curtain(finish('low emissivity cladding',0x90afc9,.396,.166,.001),'crease')),
    clear: new Members(g, regentGlass(finish('transparent atrium walls',0xa7cad4,.153,.143,.001))),
    membrane: new Members(g, finish('translucent cushions',0xd6e4e2,.08,.35,.512)),
    champagne: new Members(g, finish('anodised champagne',0xdec7a4,.345,.316,.219)),
    stone: new Members(g, finish('pale soffits',0xe9dfcb,.108,.551,.218)),
    trim: new Members(g, finish('bronze reveals',0x826043,.453,.351,.148)),
    chestnut: new Members(g, exteriorFinish(finish('walnut wall fins',0x92583c,.043,.63,.173),'timber')),
    leather: new Members(g, finish('charcoal upholstery',0x425462,.028,.772,.153)),
    hedge: new Members(g, bedding(finish('evergreen beds',0x4d6834,.012,.814,.109))),
    leaf: new Members(g, bedding(finish('new leaves',0x7a9846,.011,.756,.128))),
    warm: new Members(g, finish('concealed lighting',0xffcf94,.106,.392,1.411)),
    lamp: new Members(g, finish('canopy pinlights',0xfff1dd,.066,.324,2.51)),
    sky: new Members(g, finish('well glass',0x38616a,.391,.173,.151)),
  };
  m.membrane.material.transparent = true;
  m.membrane.material.opacity = .61;
  m.membrane.material.depthWrite = false;

  function finishBlock() {
    for (const b of Object.values(m)) b.flush();
    const group = site.group();
    for (const mesh of group.children as Mesh[]) {
      mesh.geometry.rotateY(-angle);
      if (mesh.material === m.membrane.material) mesh.castShadow = false;
    }
    return group;
  }
  return {g,m,font,finishBlock};
}
export type Twins = ReturnType<typeof twins>;

// One horizontal or vertical UV interval per glazing unit. The existing
// curtain shader depends on these coordinates for its reflection and lights.
export function pane(batch: Members, face:Face, l:number, r:number, lo:number, hi:number,
  out=0, bays=1, rows=1, u=0, v=0) {
  batch.quad(face(r,lo,out),face(r,hi,out),face(l,hi,out),face(l,lo,out),
    u,v,u+bays,v+rows);
}

// Box coordinates are face-local. Short steel returns, furniture and fixed
// lights have closed ends. Run continuous mullions over intermediate slabs.
export function panel(b: Members, f:Face, at: Vec3, size: Vec3) {
  const [x,y,z]=at, w=size[0]*.5, h=size[1]*.5, d=size[2]*.5;
  const p = (i:number,j:number,k:number) => f(x+i*w,y+j*h,z+k*d);
  const a=p(-1,-1,-1), c=p(1,-1,-1), e=p(1,-1,1), j=p(-1,-1,1);
  const A=p(-1,1,-1), C=p(1,1,-1), E=p(1,1,1), J=p(-1,1,1);
  b.quad(a,A,C,c); b.quad(c,C,E,e); b.quad(e,E,J,j); b.quad(j,J,A,a);
  b.quad(A,J,E,C); b.quad(a,c,e,j);
}

export const box = (b:Members, at:Vec3, size:Vec3) => panel(b,flat,at,size);

// Tangential corners retain the straight portions of the original plan.
// A zero trim keeps the square corner against a neighbouring wall.
export function fillet(plan:Plan, trim:number[], samples=6):Plan {
  const ring:Plan=[];
  plan.forEach((p,i)=>{
    const a=plan[(i+plan.length-1)%plan.length], b=plan[(i+1)%plan.length];
    const d=Math.min(trim[i]??0,length(a,p)*.49,length(b,p)*.49);
    if (!d) {ring.push(p);return;}
    const l=between(p,a,d/length(a,p)), r=between(p,b,d/length(b,p));
    for (let j=0;j<=samples;j++) {
      const t=j/samples;
      ring.push(between(between(l,p,t),between(p,r,t),t));
    }
  });
  return ring;
}

export function column({m}:Twins, x:number,z:number,top:number,diameter:number,fluted=false) {
  const pt=(y:number):Vec3=>[x,y,z], radius=diameter*.5;
  const jacket=fluted?m.champagne:m.jacket;
  jacket.strut(pt(deck+.074),pt(top),diameter,20);
  m.zinc.strut(pt(deck),pt(deck+.085),diameter+.046,20);
  m.dark.strut(pt(top-.086),pt(top+.02),diameter+.052,20);
  for(let y=deck+1.86;y<top-.28;y+=2.08) m.zinc.strut(pt(y),pt(y+.016),diameter+.009,20);
  if(!fluted) {
    // Each cylindrical jacket has a narrow folded vertical lap.
    for(let i=0;i<4;i++) {
      const a=i*Math.PI*.5+.21, u=x+radius*Math.cos(a),v=z+radius*Math.sin(a);
      m.chrome.strut([u,deck+.094,v],[u,top-.088,v],.021);
    }
  } else {
    for(let i=0;i<20;i++) {
      const a=i*Math.PI/10, u=x+radius*Math.cos(a),v=z+radius*Math.sin(a);
      m.trim.strut([u,deck+.09,v],[u,top-.088,v],.025);
    }
  }
}

export function downlight({g,m}:Twins, x:number,y:number,z:number,r=.096) {
  g.add(new CylinderGeometry(r,r,.036,10,1,true),m.zinc.material,[x,y,z]);
  g.add(new CylinderGeometry(r*.84,r*.84,.015,10),m.lamp.material,[x,y-.02,z]);
}
