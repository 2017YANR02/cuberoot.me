import * as THREE from 'three';
import { between, front, length, localFace, onFace, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { bays, floor, garden, roof, sides, sill, type Jiushi } from './space-shanghai-bund-jiushi-kit';

// Number of clear bays either side of the centre line. These are setbacks
// of the floors *inside* one continuous convex facade. The two intermediate
// atria rise three storeys and the high winter garden runs up to the truss.
const openings: Record<number, number> = {
  15:7, 16:9, 17:11, 26:7, 27:9, 28:11,
  36:7, 37:10, 38:13, 39:16, 40:18, 41:20,
};
export const opening = (level: number) => openings[level] ?? 0;

function riverWall(k: Jiushi) {
  const { arc, band, m } = k;
  for (let i = 0; i <= bays; i++) {
    m.joint.strut(arc(i,sill,-.014), arc(i,roof,-.014), i && i < bays ? .077 : .156);
  }
  for (let level = 6; level <= 41; level++) {
    const y = floor(level), n = opening(level);
    for (let i = 0; i < bays; i++) {
      const atrium = Math.abs(i + .5 - bays/2) < n;
      const mat = atrium ? m.skin : level === 24 ? m.shade : m.glass;
      mat.quad(arc(i,y), arc(i,y+4), arc(i+1,y+4), arc(i+1,y), i, level, i+1, level+1);
      // Insulating liner behind the ventilated outer screen. The frit
      // reads from the quay but falls away when looking out from a garden.
      if (atrium) {
        const inner = -.137;
        m.clear.quad(arc(i,y,inner), arc(i,y+4,inner), arc(i+1,y+4,inner), arc(i+1,y,inner));
      }
    }
    // The silver strips terminate in pairs on either side of each atrium.
    // Keep a fine black transom over the clear spans of the double skin.
    const cut = opening(level-1) ? n : 0;
    if (cut) band(m.joint, [[.036,y-.052],[.036,y+.052]], 20-cut, 20+cut);
    const runs = cut ? [[0,20-cut],[20+cut,bays]] : [[0,bays]];
    for (const [a,b] of runs) {
      if (a === b) continue;
      // Split the nose of the flashing at the light channel. A strip laid
      // over continuous steel flickers when viewed from across the river.
      band(m.silver, [[-.048,y-.273],[.188,y-.273],[.188,y-.094]], a,b);
      band(level === 24 ? m.frame : m.ice, [[.188,y-.094],[.188,y+.108]], a,b);
      band(m.silver, [[.188,y+.108],[.188,y+.186],[-.048,y+.186]], a,b);
      for (const i of [a,b]) {
        const d = i===a ? -.048 : .188, e = i===a ? .188 : -.048;
        m.silver.quad(arc(i,y-.273,d), arc(i,y+.186,d), arc(i,y+.186,e), arc(i,y-.273,e));
      }
    }
    if (!n) band(m.joint, [[.035,y+2.971],[.035,y+3.039]]);
  }
  band(m.panel, [[-3.45,sill-.52],[.14,sill-.52],[.14,sill-.275]]);
  band(m.glow, [[-.21,sill-.542],[-.04,sill-.542]]);
}

function backWall(k: Jiushi) {
  const { m, point, rear, pane, rect, slab } = k;
  const outline = [point(bays), ...rear, point(0)];
  for (let i = 1; i < outline.length; i++) {
    const a = outline[i-1], b = outline[i], side = Math.min(i, outline.length-i);
    const f = front(a,b), w = length(a,b);
    const nose = side <= 3, wing = side === 4;
    const top = wing ? garden - 3.36 : garden;
    if (wing || side === 2) {
      const panels = Math.round(w / 1.45);
      pane(wing ? m.glass : m.shade, f, 0,w,sill,top,0,panels, Math.round((top-sill)/4), 27*i,6);
      for (let j = 0; j <= panels; j++) {
        const u = (j/panels-.5)*w;
        rect(m.joint,f,u,(sill+top)/2,.023, .073,top-sill,.096);
      }
      const pitch = wing ? 4 : 1;
      for (let y = sill; y < top; y+=pitch) {
        rect(wing ? m.silver : m.frame, f,0,y+.042,.045,w-.014,wing ? .257 : .067,.123);
        if (wing) rect(m.joint,f,0,y+2.88,.021,w-.034,.065,.068);
      }
      if (wing) {
        rect(m.vent,f,0,garden-1.665,-.131,w,3.35,.27);
        rect(m.silver,f,0,garden-.16,.021,w+.08,.24,.241);
      }
    } else {
      const mat = nose ? m.joint : m.panel;
      rect(mat,f,0,(sill+top)/2,-.143,w+.016,top-sill,.286);
      if (nose) rect(m.panel, f,0,(sill+top)/2,.031,w-.28,top-sill,.083);
      if (side === 7) {
        for (const d of sides) rect(m.frame, f,3.91*d,(sill+top)/2,.05,.132,top-sill,.302);
        rect(m.vent,f,0,floor(24)+1.92,.043,w-.18,3.63,.112);
      }
    }
  }
  // The mechanical roof behind the rising glass has a terrace on each
  // shoulder. Glazed lift overruns step up behind the last occupied level.
  const step: Plan = [[-19.34,2.69],[19.34,2.69],[19.34,8.02],[14.06,12.59],[-14.06,12.59],[-19.34,8.02]];
  slab(m.vent,step,garden-.01,garden+.38);
  for (let i = 0; i < step.length; i++) {
    const a = step[i], b = step[(i+1)%step.length];
    const f = front(a,b), w = length(a,b);
    pane(m.shade,f,0,w,garden+.38,garden+3.86,0,Math.round(w/1.35),1,17*i,36);
    for (let j = 0; j < Math.ceil(w/1.35); j++)
      rect(m.frame,f,w*(j/Math.ceil(w/1.35)-.5),garden+2.11,0,.092,3.47,.198);
  }
  slab(m.silver,step,garden+3.86,garden+4.07);
  for (const d of sides) {
    const x = d * 7.28;
    k.box(m.panel,x,garden+9.74,7.23,3.51,11.47,7.53);
    k.box(m.vent,x,garden+15.81,7.23,3.26,.69,7.16);
    k.box(m.frame,x,garden+16.22,7.23,3.63,.148,7.61);
    for (const off of [-.63,.63]) {
      const u = d*13.96 + off;
      k.box(m.vent,u,garden+4.85,6.4,1.16,1.65,5.12);
      for (const z of [4.79,6.4,8.01]) k.drum(m.frame,u,z,garden+5.674,.14,.49);
    }
    const a: Point = [d*24.51,4.22], b: Point = [d*8.38,19.45];
    for (let j = 0; j <= 15; j++) {
      const [u,v] = between(a,b,j/15);
      m.silver.strut([u,garden,v], [u,garden+1.12,v], .052);
    }
    for (const h of [.48,1.12]) {
      m.frame.strut([a[0],garden+h,a[1]],[b[0],garden+h,b[1]],.066);
    }
  }
  k.box(m.panel,0,garden+7.21,10.4,10.51,14.42,13.44);
  k.box(m.vent,0,garden+14.93,10.4,10.17,1.04,13.05);
  k.box(m.frame,0,garden+15.53,10.4,10.54,.18,13.52);
}

// The 2025 river elevation carries the red three-part device and 上海久事.
// Each group of strokes sits on its own tangent with two dark carrier rails.
function roofSign(k: Jiushi) {
  const { g, m, faceAt, band, arc, sign } = k;
  const y = roof - 3.81;
  const face = faceAt(20, .54);
  for (const h of [y-1.12,y+1.06]) {
    band(m.joint, [[.262,h-.076],[.461,h-.076],[.461,h+.076],[.262,h+.076]], 12.81,27.19);
    for (let i = 13; i <= 27; i++) m.frame.strut(arc(i,h,.024),arc(i,h,.42),.117);
  }
  sign(m.letters,face,'上海久事',[2.36,y,-.084],17.21,3.5,.267);
  const x = -8.54;
  const pieces: Plan[] = [
    [[-1.76,-.67],[-.24,1.92],[.033,1.99],[.28,1.85],[.69,1.18],[-.155,-.31],[-.128,-.57],[-.02,-.67]],
    [[-1.91,-.99],[.08,-.99],[.37,-.84],[.43,-.56],[.25,-.238],[.897,.886],[1.57,-.25],[.58,-1.91],[-2.04,-1.91],[-2.23,-1.82],[-2.25,-1.61]],
    [[.97,-1.91],[1.76,-.61],[2.32,-1.62],[2.28,-1.796],[2.14,-1.91]],
  ];
  const middle = face(x,y), right = face(x+.05,y);
  const tangent = localFace(middle[0],middle[2],Math.atan2(right[2]-middle[2],right[0]-middle[0]));
  for (const path of pieces) {
    const shape = new THREE.Shape(path.map(([u,v]) => new THREE.Vector2(u,v+y)));
    onFace(g,tangent,new THREE.ExtrudeGeometry(shape,{depth:.278,bevelEnabled:false}),m.red.material);
  }
}

// Two receivers are visible in the published mechanical section. Seat
// both on the rear service block below the glazed river parapet.
function serviceRoof(k: Jiushi) {
  const { g, m, box, drum, band, arc } = k;
  const deck = garden + 15.62;
  for (const d of sides) {
    const x = 3.079*d, z = 11.742;
    drum(m.joint,x,z,deck-.031,.192,.618,.647,12);
    drum(m.silver,x,z,deck+.151,.978,.126,.236,12);
    const rot = new THREE.Euler(-.742, .306*d, 0, 'YXZ');
    const at = (a: number, b: number, c: number): Vec3 => {
      const p = new THREE.Vector3(a,b,c).applyEuler(rot);
      return [x+p.x,deck+1.128+p.y,z+p.z];
    };
    const dish = [[.031,-.056],[.36,.009],[.635,.134],[.936,.313],[.936,.364],[.631,.182],[.346,.053],[.03,.017]];
    g.add(new THREE.LatheGeometry(dish.map(([u,v])=>new THREE.Vector2(u,v)),18)
      .applyQuaternion(new THREE.Quaternion().setFromEuler(rot)),m.panel.material,at(0,0,0));
    for (let j=0; j<3; j++) {
      const t = j*Math.PI*2/3;
      m.frame.strut(at(.83*Math.sin(t),.296,.83*Math.cos(t)),at(0,1.118,0),.043);
    }
    m.silver.strut(at(0,1.064,0),at(0,1.245,0),.137,8);
    box(m.vent,d*3.38,garden+11.76,17.148,2.286,3.144,.156);
    box(m.silver,d*4.95,deck+.164,10.391,.075,.323,13.214);
    box(m.frame,d*2.11,garden+1.274,17.156,.081,2.553,.128);
  }
  box(m.frame,0,garden+1.337,17.157,2.073,2.686,.173);
  for (const d of sides) {
    box(m.silver,d*.471,garden+1.231,17.246,.924,2.476,.081);
    box(m.frame,d*.143,garden+1.126,17.325,.033,.382,.106);
  }
  box(m.panel,0,garden+2.786,17.731,3.328,.153,1.388);
  box(m.lamp,0,garden+2.696,17.862,1.519,.032,.134);
  for (const d of [-1.449,-2.427]) {
    const y = roof-1.518;
    band(m.silver,[[d+.069,y-.023],[d-.07,y-.023],[d-.07,y-.116]],1,39);
    for (let j=1; j<40; j+=2) {
      m.frame.strut(arc(j,y-.103,d+.34),arc(j,y-.103,d-.34),.077);
    }
  }
  box(m.vent,6.17,roof-1.32,-1.263,3.41,.667,2.088);
  box(m.panel,6.17,roof-.921,-1.263,3.57,.154,2.201);
}

function crown(k: Jiushi) {
  const { m, band, arc, point, box, slab, rim, drum } = k;
  // Narrow openwork transom above the room. The front edge is an arc in
  // plan and the terrace line climbs diagonally at each end of the glass.
  band(m.silver, [[-.83,roof-.023],[.128,roof-.023],[.128,roof+.074],[-.83,roof+.074]]);
  band(m.frame, [[-.03,roof-1.64],[.118,roof-1.64],[.118,roof-1.52],[-.03,roof-1.52]]);
  for (let i = 0; i < bays; i++) {
    const foot = arc(i,roof-1.6,-.22);
    m.white.strut(foot,arc(i+1,roof-.08,-.24),.116);
    m.silver.strut(foot,arc(i,roof-.04,-.24),.088);
    m.frame.strut(arc(i,roof-.097,-.12),arc(i,roof-.097,-.82),.107);
  }
  const cap = [...rim(0,40,-.12),[24.88,2.73],[-24.88,2.73]] as Plan;
  slab(m.frame,cap,roof-1.86,roof-1.65);
  for (const sign of sides) {
    const a: Point = [sign*24.88,2.73], b = point(sign>0 ? bays : 0);
    const f = sign>0 ? front(b,a) : front(a,b);
    const w = length(a,b);
    k.rect(m.panel,f,0,garden+10.98,0,w,22.21,.26);
    k.rect(m.vent,f,0,garden+8.13,.151,w-.35,15.63,.079);
    const u = sign*22.98;
    box(m.panel,u,garden+8.005,3.18,3.34,16.08,1.36);
  }
  box(m.panel,0,garden+11.03,2.68,49.62,22.14,.209);
  box(m.frame,0,roof-1.41,1.1,4.5,.59,1.92);
  drum(m.silver,0,1.06,roof-1.124,1.7,.48,.75);
  drum(m.frame,0,1.06,roof+.576,7.91,.116,.168);
  drum(m.red,0,1.06,roof+8.486,.45,.109);
  for (const sign of sides) m.frame.strut([sign*1.83,roof-1.09,1.07],[0,roof+2.4,1.06],.08);
  roofSign(k);
}

export function jiushiShell(k: Jiushi) {
  riverWall(k);
  backWall(k);
  crown(k);
  serviceRoof(k);
}
