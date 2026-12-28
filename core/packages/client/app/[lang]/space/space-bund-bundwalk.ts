import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bundWalkFinish, walkAnchor, type WalkFinish } from './space-bund-bundwalk-finish';
import { flags, pavementMesh, type Vertex } from './space-bund-bundwalk-flags';
import { bundPavingPlan } from './space-bund-bundwalk-plan';
import { pavementRail, type Rail } from './space-bund-bundwalk-rail';

export { bundWalkFinish, bundWalkRole } from './space-bund-bundwalk-finish';

type Mesh = ReturnType<typeof pavementMesh>;
const kerb = .205, guide = .36;
const ground = .21, base = .008;

function palette({finish}: ReturnType<typeof block>) {
  const stone = (role: WalkFinish, name: string, rgb: number, rough = .86, lit = .055) =>
    bundWalkFinish(finish(name,rgb,.021,rough,lit),role);
  return {
    flags: [
      stone('flag','silver flamed granite',0xabadab),
      stone('flag','clouded flamed granite',0xa7aaa8),
      stone('flag','pale flamed granite',0xb0b1ad),
      stone('flag','warm flamed granite',0xadaea7),
    ],
    edge: stone('margin','brushed edge setts',0x969793),
    landing: stone('margin','crossing aprons',0xc0bdb3,.91),
    gutter: stone('joint','granite drip groove',0x6a6a63,.93,.038),
    joint: stone('joint','movement joints',0x746e65,.93,.036),
    curb: stone('kerb','unpainted kerbs',0xa9a8a0),
    paint: stone('enamel','yellow kerbs',0xe0aa3d,.73),
    stripe: stone('kerb','graphite kerbs',0x414341,.82,.032),
    guide: stone('tactile','honed guide slabs',0xa09a89,.79),
    warning: stone('warning','crossing warnings',0xa49a7d,.78),
    ribs: stone('ridge','guide ribs',0xb1ab97,.74),
    studs: stone('tactile','intersection studs',0xb6ae97,.72),
    bars: bundWalkFinish(finish('cast iron vanes',0x50524c,.48,.61,.03),'grate'),
    void: stone('joint','drain throat',0x252827,.93,.018),
  };
}
type Palette = ReturnType<typeof palette>;

// A real flared kerb, without a decal, and short slotted inlets set back
// from its painted face. The asphalt itself belongs to the city road mesh.
function drainage(mesh: Mesh, rail: Rail, m: Palette, lo: number, hi: number) {
  const point = (s:number, d:number, h:number): Vertex => [rail.at(s,d),h,s,h];
  const face = (mat: Material, a: number, b: number, d: number, low: number, high: number) =>
    mesh.quad(mat,point(a,d,low),point(a,d,high),point(b,d,high),point(b,d,low));
  face(m.paint,lo,hi,0,base,.034);
  face(m.paint,lo,hi,0,.163,.194);
  face(m.void,lo,hi,.062,.034,.163);
  mesh.quad(m.bars,point(lo,0,.034),point(lo,.062,.034),point(hi,.062,.034),point(hi,0,.034));
  mesh.quad(m.bars,point(lo,.062,.163),point(lo,0,.163),point(hi,0,.163),point(hi,.062,.163));
  const count = 17;
  for (let i=0;i<count;i++) {
    const a = lo+(hi-lo-.022)*i/(count-1), b = a+.022;
    face(m.paint,a,b,0,.034,.163);
    if (i>0) mesh.quad(m.bars,point(a,0,.034),point(a,.062,.034),point(a,.062,.163),point(a,0,.163));
    if (i<count-1) mesh.quad(m.bars,point(b,.062,.034),point(b,0,.034),point(b,0,.163),point(b,.062,.163));
  }
}

// Yellow and graphite alternate on individual kerbs by the banks and
// around Lane 8. Align the paint transitions with the one-metre joints.
const striped = (z: number) => (z>1276 && z<1284) || (z>1788 && z<1802);

function stationCuts(rail: Rail, stops: number[]) {
  const {axis,openings,end,startGuide,endGuide} = rail;
  const cuts = axis.slice(), drains = rail.inlets.slice();
  for (const s of stops) cuts.push(s-guide/2,s+guide/2);
  for (const {at,half,flare} of openings) {
    for (const sign of [-1,1]) {
      cuts.push(at+sign*guide/2,at+sign*half,at+sign*(half+flare));
    }
  }
  for (let s=startGuide+15.6; s<endGuide-9; s+=29.4) {
    if (s<rail.paintStart || s>rail.paintEnd) continue;
    if (drains.some(v => Math.abs(s-v)<12)) continue;
    if (cuts.some(v => Math.abs(s-v)<1.1) || openings.some(q => Math.abs(q.at-s)<q.half+3)) continue;
    drains.push(s);
  }
  for (const s of drains) cuts.push(s-.425,s+.425);
  for (let s=1;s<end;s++) {
    if (!striped(rail.at(s,0)[1])) continue;
    if (drains.some(v => Math.abs(s-v)<.45) || cuts.some(v => Math.abs(s-v)<.015)) continue;
    cuts.push(s);
  }
  const hard = cuts.filter(x => x>=0 && x<=end).sort((a,b) => a-b);
  // Only add intermediates between control vertices. A drain remains one
  // interval, so none of its recessed faces overlap the regular kerb.
  const steps = [0];
  for (let i=1;i<hard.length;i++) {
    const a = steps[steps.length-1], b = hard[i];
    if (b-a<.0005) continue;
    const count = Math.ceil((b-a)/1.74);
    for (let j=1;j<=count;j++) steps.push(j===count ? b : a+(b-a)*j/count);
  }
  return {steps,drains};
}

// The 36 cm through guide has raised longitudinal stone ribs. At each
// decision point a pad of truncated studs replaces the ribs; short transverse
// ribs lead to the warning row at the foot of the sloping apron.
function tactile(mesh: Mesh, rail: Rail, m: Palette, stops: number[]) {
  const {height,at,depthAt} = rail;
  const ribs = (a:number, b:number, branch?:number) => {
    for (const t of [-.118,-.039,.039,.118]) {
      const pt = (l:number, offset:number, h:number): Vertex => {
        const cross = t+offset;
        const s = branch===undefined ? l : branch-cross, d = branch===undefined ? depthAt(s)-guide*.5+cross : l;
        return [at(s,d),height(s,d)+h,l,cross];
      };
      const section = [[-.017,0],[-.012,.005],[.012,.005],[.017,0]];
      for (let i=1; i<section.length; i++) {
        const [u,h] = section[i-1], [v,k] = section[i];
        mesh.quad(m.ribs,pt(a,u,h),pt(a,v,k),pt(b,v,k),pt(b,u,h));
      }
    }
  };
  for (const {at: centre} of rail.openings) ribs(.66,depthAt(centre)-guide,centre);
  for (const centre of [...rail.openings.map(q=>q.at),...stops]) {
    const inset = depthAt(centre)-guide*.5;
    for (const s of [-.135,-.045,.045,.135]) for (const d of [-.135,-.045,.045,.135]) {
      const ring = (radius: number, h: number) => Array.from({length:8},(_,i): Vertex => {
        const angle = Math.PI*i*.25;
        const u = centre+s+radius*Math.cos(angle), v = inset+d-radius*Math.sin(angle);
        return [at(u,v),height(u,v)+h,u,v];
      });
      const outer = ring(.014,0), inner = ring(.010,.005);
      for (let i=0;i<8;i++) {
        const j=(i+1)%8;
        mesh.quad(m.studs,outer[i],outer[j],inner[j],inner[i]);
        if (i>0 && i<7) mesh.tri(m.studs,inner[0],inner[i],inner[j]);
      }
    }
  }
  return ribs;
}

function furnishEdge(mesh: Mesh, rail: Rail, m: Palette, stops: number[], cuts: ReturnType<typeof stationCuts>) {
  const {at, height, depthAt, openings, startGuide, endGuide} = rail;
  const {steps,drains} = cuts;
  const ribs = tactile(mesh,rail,m,stops);
  const lower = (s: number) => Math.min(1,(ground-height(s,0))/.196);
  const wall = (s:number, h:number): Vertex => [at(s,0),h,s,h];
  const brink = (s:number) => height(s,0)-.016+.015*lower(s);
  const surface = (s:number, d:number): Vertex => [at(s,d),height(s,d),s,d];

  for (let i=1;i<steps.length;i++) {
    const a=steps[i-1], b=steps[i], mid=(a+b)/2;
    const band = (mat: Material, p: number, q: number) =>
      mesh.quad(mat,surface(a,p),surface(a,q),surface(b,q),surface(b,p));
    const crossing = openings.find(g => Math.abs(mid-g.at)<g.half);
    const flare = lower(mid)>0;
    const [,z] = at(mid,0);
    const black = striped(z) && Math.floor(mid)%2===0;
    const edge = flare || mid<rail.paintStart || mid>rail.paintEnd ? m.curb : black ? m.stripe : m.paint;
    if (drains.some(q=>Math.abs(mid-q)<.001)) drainage(mesh,rail,m,a,b);
    else mesh.quad(edge,wall(a,base),wall(a,brink(a)),wall(b,brink(b)),wall(b,base));
    mesh.quad(edge,wall(a,brink(a)),surface(a,.018),surface(b,.018),wall(b,brink(b)));
    band(edge,.018,kerb);

    if (mid<startGuide || mid>endGuide) continue;
    const depth=depthAt(mid);
    const strip = (material: Material, low: number | undefined, inset: number) => {
      const lo = (s: number) => low ?? depthAt(s)-guide;
      mesh.quad(material,surface(a,lo(a)),surface(a,depthAt(a)-inset),
        surface(b,depthAt(b)-inset),surface(b,lo(b)));
    };
    if (depth<guide+.21) { strip(m.edge,kerb,0); continue; }
    const branch = crossing && Math.abs(mid-crossing.at)<guide*.5;
    const stop = stops.some(q => Math.abs(mid-q)<guide*.5);
    const margin = flare ? m.landing : m.edge;
    band(m.gutter,kerb,.221);
    if (crossing) {
      band(margin,.221,.30);
      band(m.warning,.30,.66);
      strip(branch ? m.guide : m.landing,.66,guide);
    } else if (depth>1.45) {
      band(margin,.221,.51);
      strip(flare ? m.landing : m.flags[2],.51,guide);
    } else strip(margin,.221,guide);
    strip(m.guide,undefined,0);
    if (!branch && !stop) ribs(a,b);
  }
}

export function bundSidewalk(lots: Lot, material: MaterialFactory, _font: Font) {
  const site = block('Bund west walk',walkAnchor,lots,material);
  const runs = bundPavingPlan(lots), rails = runs.map(pavementRail);
  const mesh = pavementMesh(site.g), m = palette(site);
  for (let i=1;i<runs.length;i++) if (runs[i].joinStart) {
    const previous = rails[i-1].normals;
    previous[previous.length-1] = rails[i].normals[0];
  }
  runs.forEach((run,i) => {
    const rail = rails[i];
    const {axis,at,depthAt,startGuide,endGuide,end} = rail;
    const stops: number[] = [];
    const previous = rails[i-1];
    if ((!run.joinStart || previous.depthAt(previous.end)<.57) && depthAt(0)>.57) {
      stops.push(startGuide+guide*.5);
    }
    if ((!run.joinEnd || run.after || run.drive==='west') && depthAt(end)>.57) stops.push(endGuide-guide*.5);
    const cuts = stationCuts(rail,stops);
    const inner: Plan = [];
    const startDepth = run.before ? kerb : depthAt(0), endDepth = run.after ? kerb : depthAt(end);
    // On a taper both setback and normal change. Use the actual vertices
    // on the back of the guide to cut the abutting courses.
    for (const [k,s] of cuts.steps.entries()) {
      if (!axis.includes(s) && depthAt(s)===depthAt(cuts.steps[k-1])) continue;
      if (s<startGuide || s>endGuide) inner.push(at(s,kerb));
      else {
        if (s===startGuide && run.before) inner.push(at(s,kerb));
        inner.push(at(s,depthAt(s)));
        if (s===endGuide && run.after) inner.push(at(s,kerb));
      }
    }
    const next = runs[i+1];
    if (next?.joinStart) {
      const nextDepth = next.before ? kerb : rails[i+1].depthAt(0);
      if (nextDepth>endDepth) inner.push(at(end,nextDepth));
    }
    flags(mesh,run,inner,m.flags,m.joint);
    furnishEdge(mesh,rail,m,stops,cuts);
    // Exposed returns descend to the old grade. Abutting runs and the
    // Nanjing Road threshold have no internal or overlaid vertical faces.
    const skirt = (a:Point,b:Point) => {
      const w=Math.hypot(b[0]-a[0],b[1]-a[1]);
      mesh.quad(m.curb,[a,base,0,base],[a,ground,0,ground],[b,ground,w,ground],[b,base,w,base]);
    };
    if (!run.joinStart && run.drive!=='west') {
      skirt(run.frontage[0],at(0,startDepth));
      skirt(at(0,startDepth),at(0,0));
    }
    if (!run.joinEnd && run.drive!=='east') {
      skirt(at(end,0),at(end,endDepth));
      skirt(at(end,endDepth),run.frontage[run.frontage.length-1]);
    }
  });
  mesh.finish();
  return site.group();
}
