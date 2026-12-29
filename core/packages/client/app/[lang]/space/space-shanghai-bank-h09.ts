import * as THREE from 'three';
import { between, block, front, length, localFace, offsetPoint, panel,
  type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Huaneng Shanghai Building, 200 Shiboguan Road. The second OSM way is
// the raised north block inside the first outline, not an adjacent site.
// Heights, floor counts, 6 m entrances and the skylight over the hall:
// https://www.biwuke.com/Loupan/loupanxxnei/1055.html
// Steel bridge, approx. 40 m span and 3.4–6.7 m width:
// https://patents.google.com/patent/CN106320526A/zh
// Arrival court, stone fins, louvres and lobby:
// https://grand-lm.com/Pic/20260127100113.jpg
// https://www.sh-kuaizu.com/zlp/1295.html
// Roof photovoltaics: https://sghexport.shobserver.com/html/baijiahao/2020/09/24/268310.html
const footprint = 524011537, north = 594098981;
const grade = .21, centre: Point = [-1498.8, 7775];
const base = .179, soffit = .38, deck = .08, coping = .49;
const level = (n: number) => grade + (n === 0 ? 0 : n > 10 ? 50 + 5 * (n - 10) : 6 + (n - 1) * 44 / 9);
const point = ([x,z]: Point, y: number): Vec3 => [x,y,z];

function huaneng(lots: Lot, material: MaterialFactory) {
  const site = block('Huaneng Shanghai Building', centre, lots, material);
  const { g, finish } = site;
  const batch = (m: THREE.Material) => new Members(g, m);
  const m = {
    stone: batch(exteriorFinish(finish('Limestone piers', 0xdacdb4, .08, .61, .116), 'cladding')),
    office: batch(curtain(finish('Insulating glass', 0x536c81, .39, .187, .001), 'laminate')),
    bow: batch(curtain(finish('Curved gallery glass', 0x416482, .42, .14, .001), 'crease')),
    clear: batch(architecturalGlass(finish('Entrance glazing', 0x93b3c7, .18, .14, .001))),
    frame: batch(finish('Bronzed aluminium', 0x303d48, .54, .33, .056)),
    silver: batch(finish('Satin steel', 0xb4bdc1, .61, .295, .128)),
    blue: batch(finish('Solar glass', 0x284a6b, .49, .143, .024)),
    pave: batch(exteriorFinish(finish('Court granite', 0xac9b8e, .071, .66, .086), 'court')),
    light: batch(finish('Warm ceiling slots', 0xffe0ad, .058, .34, 1.38)),
  };
  for (const mat of [m.frame, m.silver, m.blue]) mat.material.side = THREE.DoubleSide;
  const boundary = site.outline(footprint);
  const [x,z] = boundary[0], [u,v] = boundary[31];
  const yaw = Math.atan2(u-x,v-z);
  const local = (ring: Plan) => ring.map(([a,b]): Point =>
    [a*Math.cos(yaw)-b*Math.sin(yaw), a*Math.sin(yaw)+b*Math.cos(yaw)]);
  const p = local(boundary), raised = local(site.outline(north));
  function box(mat: Members, at: Vec3, size: Vec3) { g.box(size, at, mat.material); }
  function slab(mat: Members, points: Plan, top: number, depth: number) {
    g.extrude({ points }, top-depth, depth, mat.material);
  }
  function group() {
    for (const b of Object.values(m)) b.flush();
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  }
  return { m, g, box, slab, group, p, raised };
}
type Kit = ReturnType<typeof huaneng>;

// One UV row per storey, with a distinct run across each face. This keeps
// the room lights, spandrels and blinds aligned at the 50 m setback.
function glazing(mat: Members, f: Face, width: number, panes: number, start: number, end: number, seed: number) {
  const r = width/2;
  for (let i=start; i<end; i++) {
    // Cut glass back to the plinth and roof edges. The stair in the
    // footprint must not leave any coincident glazing over the solid caps.
    const floor = level(i), ceiling = level(i+1);
    const lo = floor + (i===0 ? base : i===3 && start===3 ? deck : 0);
    const hi = ceiling - (i+1!==end ? 0 : end===3 ? soffit : coping);
    const v = (h: number) => i + (h-floor)/(ceiling-floor);
    mat.quad(f(r,lo),f(r,hi),f(-r,hi),f(-r,lo),seed,v(lo),seed+panes,v(hi));
  }
}

function street({ m }: Kit, a: Point, b: Point, last: number, seed: number, first = 0) {
  const f = front(a,b), w = length(a,b), n = Math.max(1,Math.round(w/2.9));
  const bay = w/n, lo = level(first), hi = level(last);
  glazing(m.office,f,w,2*n,first,last,seed);
  for (let j=0; j<n; j++) {
    // Tall folded stone piers with a central ridge and two shadow returns.
    const u = (j+.5)*bay-w/2;
    const section = [[-.458,-.016],[-.458,.49],[-.317,.682],[.029,.737],[.399,.543],[.399,-.016]];
    for (let s=1; s<section.length; s++) {
      const [l,d] = section[s-1], [r,e] = section[s];
      m.stone.quad(f(u+r,lo,e),f(u+r,hi,e),f(u+l,hi,d),f(u+l,lo,d));
    }
    m.silver.quad(f(u-.46,hi,.68),f(u+.4,hi,.68),f(u+.4,hi,0),f(u-.46,hi,0));
    const joint = u-bay/2;
    m.frame.quad(f(joint+.076,lo,.041),f(joint+.076,hi,.041),f(joint-.076,hi,.041),f(joint-.076,lo,.041));
    m.silver.quad(f(joint+.025,lo,.106),f(joint+.025,hi,.106),f(joint-.025,hi,.106),f(joint-.025,lo,.106));
  }
  for (let i=first+1; i<=last; i++) {
    const y = level(i), l = -w/2, r = w/2;
    for (const h of [y-.88,y-.17]) {
      m.frame.quad(f(r,h,.066),f(r,h+.075,.066),f(l,h+.075,.066),f(l,h,.066));
    }
    // Short runs of recessed office lights stop at the stone jambs.
    for (let j=1; j<n; j++) {
      if ((i*47+Math.floor(j/3)*31+seed*13)%41 > 5) continue;
      const u = l+j*bay;
      m.light.quad(f(u+.79,y-1.091,.014),f(u+.79,y-1.021,.014),
        f(u-.79,y-1.021,.014),f(u-.79,y-1.091,.014));
    }
  }
}

function courtyard(k: Kit) {
  const { m, p, raised, slab } = k;
  const n: Point = [p[0][0],p[12][1]], s: Point = [p[31][0],p[20][1]];
  const northBase = [...p.slice(0,13),n], southBase = [...p.slice(20,32),s];
  slab(m.pave,[p[0],p[1],p[30],p[31]],grade,.74);
  for (const wing of [northBase,southBase]) slab(m.frame,wing,grade+base,base);
  slab(m.silver,[...p.slice(2,13),n,p[32]],level(10),coping);
  slab(m.silver,southBase,level(10),coping);
  slab(m.silver,raised,level(14),coping);
  const cheekN = between(p[2],p[3],.61), cheekS = between(p[29],p[30],.097);
  street(k,p[0],p[1],14,4);
  street(k,p[1],p[2],14,43);
  street(k,p[2],cheekN,10,79);
  street(k,p[2],p[32],14,123,10);
  street(k,p[32],p[0],14,171);
  street(k,n,p[32],10,211);
  street(k,cheekS,p[30],10,231);
  street(k,p[30],p[31],10,293);
  street(k,p[31],s,10,343);

  // Leave the entire passage under the bridge open. The rear of the
  // connector follows the bow instead of filling the full OSM envelope.
  const arc = p.slice(12,21);
  const back = arc.map(([x,z],i): Point => [x-3.4-3.3*((i-4)/4)**2,z]);
  const bridge = [...arc,...back.slice().reverse()];
  slab(m.silver,bridge,level(3)+deck,soffit+deck);
  slab(m.silver,bridge,level(10),coping);
  for (let j=1; j<back.length; j++) {
    const a = back[j], b = back[j-1], f = front(a,b), w = length(a,b);
    glazing(m.bow,f,w,3,3,10,370+j*3);
    for (let floor=4; floor<=10; floor++) {
      const y = level(floor)-.614;
      m.frame.quad(f(w/2,y,.067),f(w/2,y+.138,.067),f(-w/2,y+.138,.067),f(-w/2,y,.067));
    }
    m.frame.strut(point(a,level(3)),point(a,level(10)),.134);
    m.frame.strut(point(a,level(3)-.405),point(arc[j],level(3)-.405),.082);
  }
  street(k,back[0],n,10,400);
  street(k,s,back[8],10,407);
  glazing(m.bow,front(p[12],back[0]),6.7,4,0,3,421);
  glazing(m.bow,front(back[8],p[20]),6.7,4,0,3,426);

  // Mitred shading blades wrap the two glazed corners and the full arc.
  const path = [cheekN,...p.slice(3,30),cheekS];
  const tips = path.map((_,i) => offsetPoint(path,i,-.518));
  let seam = 0;
  for (let i=0; i<path.length-1; i++) {
    const a = path[i], b = path[i+1], w = length(a,b), f = front(a,b);
    const index = i+2;
    const overpass = index >= 12 && index < 20;
    const door = (index>=6 && index<10) || (index>=22 && index<26);
    const first = overpass ? 3 : door ? 1 : 0;
    const count = Math.round(w/1.57);
    glazing(m.bow,f,w,count,first,10,seam);
    seam += count;
    if (door) m.clear.quad(point(a,grade+base),point(a,level(1)),point(b,level(1)),point(b,grade+base));
    for (let j=0; j<count; j++) {
      const u = w*(.5-j/count);
      m.frame.quad(f(u+.039,level(first),.046),f(u+.039,level(10),.046),
        f(u-.039,level(10),.046),f(u-.039,level(first),.046));
    }
    for (let h=1; h<=55; h++) {
      const y = grade + h*.9;
      if (y<level(first)) continue;
      m.frame.quad(point(a,y+.083),point(b,y+.083),point(tips[i+1],y),point(tips[i],y));
      m.silver.quad(point(tips[i],y-.081),point(tips[i],y),point(tips[i+1],y),point(tips[i+1],y-.081));
    }
  }
}

// The paired lobbies face one another across the glazed skylight. Their
// fan-shaped canopies follow the mapped facets instead of a straight chord.
function arrival({ m, p, g }: Kit, start: number) {
  const arc = p.slice(start,start+5);
  const f = front(arc[0],arc[4]), w = length(arc[0],arc[4]);
  const plate = (mat: Members, u: number, y: number, d: number, size: Vec3) =>
    panel(g,f,size,[u,y,d],mat.material);
  const lip = arc.map((_,i) => offsetPoint(arc,i,-5.76));
  for (let j=0; j<arc.length; j++) {
    const a = point(arc[j],5.73), b = point(lip[j],5.15);
    m.silver.strut(a,b,.156);
    if (!j) continue;
    const c = point(lip[j-1],5.15);
    m.clear.quad(point(arc[j-1],5.73),a,b,c);
    m.silver.strut(c,b,.265,8);
    m.light.strut(point(lip[j-1],4.99),point(lip[j],4.99),.056);
    const mid = between(arc[j-1],arc[j],.5), out = between(lip[j-1],lip[j],.5);
    m.frame.strut(point(mid,5.73),point(out,5.15),.073);
  }
  for (const j of [1,3]) {
    const foot = between(arc[j],lip[j],.83);
    m.silver.strut(point(foot,grade),point(foot,5.27),.357,10);
    m.silver.strut(point(foot,4.15),point(lip[j],5.15),.19);
  }
  plate(m.stone,0,3.14,-6.7,[w+1,6,.29]);
  plate(m.frame,0,3.51,-6.49,[w*.47,2.34,.17]);
  plate(m.stone,0,grade+base,-3.42,[w+.57,.067,6.75]);
  plate(m.silver,0,6.13,-3.32,[w+.62,.172,6.72]);
  for (const u of [-w/2,w/2]) plate(m.stone,u,3.12,-3.33,[.21,6,6.71]);
  for (const u of [-5,-1.8,1.8,5]) {
    m.stone.strut(f(u,grade,-3.14),f(u,6.16,-3.14),.62,10);
    plate(m.light,u,5.988,-3.72,[.197,.074,4.35]);
  }
  for (let i=0; i<4; i++) {
    const a = arc[i], b = arc[i+1], e = front(a,b), r = length(a,b)/2;
    const l = offsetPoint(arc,i,-1.97), q = offsetPoint(arc,i+1,-1.97);
    m.stone.quad(point(a,grade+base+.012),point(b,grade+base+.012),
      point(q,grade+.01),point(l,grade+.01));
    for (const u of [-r,0]) m.silver.strut(e(u,grade,.058),e(u,5.71,.058),.089);
    m.silver.strut(e(-r,3.35,.097),e(r,3.35,.097),.161);
    if (i===1 || i===2) for (const u of [-.19,.19]) {
      m.silver.strut(e(u,1.07,.145),e(u,2.31,.145),.061);
    }
  }
}

// The monument faces the street. Draw the four inset characters as channels
// on its face because the shared skyline typeface lacks the final glyph.
function marker({ g, m }: Kit) {
  const f = localFace(21.65,-14.42,-Math.PI/2);
  panel(g,f,[6.68,.39,1.21],[0,grade+.195,0],m.frame.material);
  panel(g,f,[6.38,1.7,.91],[0,grade+1.222,0],m.stone.material);
  const marks = [
    [[1,3,9,3,9,7,1,7,1,3],[5,.2,5,10]],
    [[.6,.6,9.4,.6,9.4,9.6,.6,9.6,.6,.6],[2.4,2.5,7.6,2.5],[2.9,4.9,7.1,4.9],
      [5,2.5,5,7.6],[2.3,7.6,7.7,7.6],[6.6,6,7.2,6.7]],
    [[3,.1,.3,3.9],[2,2.1,2,5.2],[5,.3,5,4.1,5.4,4.7,9,4.7,9.4,3.4],[8.6,.9,3.7,3.6],
      [.6,6.8,9.4,6.8],[5,5.4,5,10]],
    [[2.2,.2,.4,2.7,4.3,2.4],[3.4,1.4,4.6,2.9],[1,9.8,1,4,4.2,4,4.2,9.7,3.4,9.7],
      [1,5.9,4.2,5.9],[1,7.7,4.2,7.7],[6,.2,6,3.7,6.7,4.2,9.2,4.2,9.6,3.3],
      [8.9,1,6,2.2],[6,5.4,6,9.3,6.6,9.7,9.3,9.7,9.6,8.8],[9.2,6,6,7.2]],
  ];
  marks.forEach((letter,index) => letter.forEach((path,j) => {
    const d = .493+j*.002;
    for (let i=2; i<path.length; i+=2) {
      const a = path[i-2], b = path[i-1], c = path[i], e = path[i+1];
      const scale = .52/Math.hypot(c-a,e-b), dx = (e-b)*scale, dy = (a-c)*scale;
      const at = (x: number, y: number) => f(-1.46+index*1.124+x*.088,1.942-y*.088,d);
      m.frame.quad(at(a-dx,b-dy),at(a+dx,b+dy),at(c+dx,e+dy),at(c-dx,e-dy));
    }
  }));
  for (const u of [-2.693,-1.912]) panel(g,f,[.265,1.037,.069],[u,1.48,.479],m.frame.material);
  for (const y of [1.73,1.89]) m.frame.strut(f(-2.61,y,.498),f(-1.986,y-.41,.498),.087);
}

function forecourt(k: Kit) {
  const { m, box } = k;
  // The raised court meets street grade along the east drop-off.
  const ramp = [[22.65,grade+.016],[28.25,-.411],[22.65,-.411]];
  for (let i=0; i<ramp.length; i++) {
    const [x,y] = ramp[i], [u,v] = ramp[(i+1)%ramp.length];
    m.pave.quad([x,y,9],[u,v,9],[u,v,-9],[x,y,-9]);
  }
  for (const side of [-9,9]) {
    const [a,b,c] = ramp.map(([x,y]): Vec3 => [x,y,side]);
    m.pave.triangle(a,side>0 ? c : b,side>0 ? b : c);
  }
  const at = (i: number, r: number): Vec3 => {
    const t = i*Math.PI/16;
    return [-1+10.16*r*Math.sin(t),grade+.014,12.3*r*Math.cos(t)];
  };
  for (let i=0; i<32; i++) {
    for (const r of [1,1.29]) m.stone.quad(at(i,r),at(i,r+.027),at(i+1,r+.027),at(i+1,r));
    m.frame.quad(at(i,1.03),at(i,1.29),at(i+.018,1.29),at(i+.018,1.03));
  }
  for (const z of [-6,-3,0,3,6]) {
    m.silver.strut([21.75,grade,z],[21.75,1.065,z],.184,6);
    m.light.strut([21.75,.85,z],[21.75,.929,z],.192,6);
  }
  box(m.stone,[19.04,grade+.19,14],[1.31,.38,6.9]);
  for (const z of [11.5,14,16.5]) {
    m.silver.strut([19.04,grade+.37,z],[19.04,z===14 ? 17 : 16,z],.142,6);
  }
  marker(k);
}

function skylight({ g, m }: Kit) {
  const segments = 20;
  const ring = (r: number, h: number): Vec3[] => Array.from({length:segments},(_,i) => {
    const t = 2*Math.PI*i/segments;
    return [-1+r*Math.sin(t),grade+h,r*Math.cos(t)];
  });
  g.add(new THREE.CylinderGeometry(8.45,8.58,.49,segments),m.stone.material,[-1,grade+.219,0]);
  g.add(new THREE.CylinderGeometry(.77,6.86,6.27,segments),m.blue.material,[-1,grade+3.59,0]);
  const base = ring(6.882,.469), top = ring(.793,6.727), rail = ring(8.14,1.65);
  for (let i=0; i<segments; i++) {
    m.frame.strut(base[i],top[i],.086);
    const [x,,z] = rail[i];
    m.silver.strut([x,grade+.42,z],rail[i],.063);
  }
  for (const t of [.333,.666,1]) m.frame.chain(ring(6.882-6.089*t,.469+6.258*t),.062,4,true);
  for (const y of [.83,1.24,1.65]) m.silver.chain(ring(8.14,y),.061,4,true);
  m.light.chain(ring(6.955,.508),.077,4,true);
}

function roof({ m, box, g }: Kit, storeys: number, z: number) {
  const y = level(storeys);
  // Screened lift overrun, louvred fan banks and tilted photovoltaic rows.
  box(m.frame,[-5,y+1.54,z],[14.9,3.1,10.7]);
  box(m.silver,[-5,y+3.16,z],[15.28,.27,11.04]);
  for (let i=1; i<8; i++) box(m.silver,[2.49,y+.37*i,z],[.12,.116,10.49]);
  for (const x of [-10,-4]) {
    box(m.silver,[x,y+.953,z-8],[5.4,1.94,4.2]);
    for (const d of [-1.25,1.25]) {
      g.add(new THREE.CylinderGeometry(1.036,1.036,.18,10),m.frame.material,[x+d,y+1.99,z-8]);
      for (let j=-2; j<=2; j++) {
        const r = Math.sqrt(1-(j*.344)**2);
        m.silver.strut([x+d-r,y+2.117,z-8+j*.344],[x+d+r,y+2.117,z-8+j*.344],.074);
      }
    }
  }
  for (const x of [-22.3,7.2]) {
    for (let row=0; row<6; row++) {
      const a = z-10.48+3.69*row;
      for (const u of [x+.45,x+8.19]) m.frame.strut([u,y,a+.24],[u,y+.945,a+.24],.116);
      m.silver.strut([x,y+.955,a],[x+8.6,y+.955,a],.098);
      for (let j=0; j<6; j++) {
        const l = x+1.43*j, r = l+1.385;
        m.blue.quad([l,y+.965,a],[r,y+.965,a],[r,y+.146,a+2.69],[l,y+.146,a+2.69]);
      }
    }
  }
}

export const bankH09: ShanghaiSite = {
  key: 'bankH09', ways: [footprint,north],
  build(lots,material) {
    const k = huaneng(lots,material);
    courtyard(k);
    arrival(k,6);
    arrival(k,22);
    skylight(k);
    forecourt(k);
    roof(k,14,-55);
    roof(k,10,42);
    return k.group();
  },
};
