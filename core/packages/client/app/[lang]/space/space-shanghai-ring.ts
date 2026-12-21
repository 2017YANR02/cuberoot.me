import type { Vec3 } from './space-state';
import * as THREE from 'three';
import { roundabout } from './space-shanghai-roundabout';
import { localFace, onFace, ribbon } from './space-shanghai-block';
import { facet, type CivicWorks } from './space-shanghai-civic';
import { member, railing, spanDeck } from './space-shanghai-walkway';
import ring from './space-shanghai-ring-plan.json';

const rad = Math.PI/180;
const polar = (angle: number, radius: number, h: number): Vec3 =>
  [radius*Math.cos(angle*rad),h,radius*Math.sin(angle*rad)];

// Published centre-line diameter 117.5 m. Keep every exit as two actual
// vertices of the deck. The gap schedule also cuts the railing and flowers.
export function pearlRing(site: CivicWorks) {
  const { g, surface, finish } = site;
  roundabout(site);
  const cladding = finish('curved fascia',0xc4cace,.52,.325);
  const shadow = finish('panel seam',0x484e53,.31,.49);

  const inside = 53.9, outside = 63.6, h = 6.75;
  const edges = [0,...ring.thresholds.flat(),360];
  const angles = [0];
  for (let i=1; i<edges.length; i++) {
    const start = edges[i-1], d = edges[i]-start, n = Math.ceil(d/1.5);
    for (let j=1; j<=n; j++) angles.push(start+d*j/n);
  }
  const band = (name: string, r0: number, r1: number, y: number, depth: number, arc = angles) =>
    spanDeck(g,surface(name),arc.map(a => polar(a,r1,y)),arc.map(a => polar(a,r0,y)),depth,arc === angles);
  band('offwhite-metal',inside,outside,h-.079,.841);
  band('fine-grey-pavers',inside,outside,h,.081);
  for (const r of [54.98,62.52]) band('light-stone',r-.06,r+.06,h+.009,.013);
  const stainless = surface('satin-stainless');
  const posts = new Set<string>();
  const edge = (s: number, arc: number[]) => {
    const r = s === -1 ? inside : outside;
    railing(g,stainless,arc.map(a => polar(a,r-s*.6,h)),1.16,1.67,surface('curved-glass'),posts);
    // Rolled aluminium fascia. Each joint follows the complete curved
    // profile, preserving highlights on the quarter round at grazing angles.
    const profile = [[0,-.91],[.159,-.856],[.312,-.756],[.406,-.633],[.461,-.464],
      [.452,-.35],[.396,-.181],[.291,-.048],[.122,.057],[-.015,.075]];
    const edgePoint = (a: number, [d,y]: number[]) => polar(a,r+s*d,h+y);
    for (let k=1; k<profile.length; k++) {
      const lo = arc.map(a=>edgePoint(a,profile[k-1]));
      const hi = arc.map(a=>edgePoint(a,profile[k]));
      const m = k===2 ? surface('warm-linear') : cladding;
      if (s===1) ribbon(g,lo,hi,m);
      else ribbon(g,hi,lo,m);
    }
    band('offwhite-metal',r-s*.214-.291,r-s*.214+.291,h+.14,.49,arc);
    band('offwhite-metal',r-s*.343-.163,r-s*.343+.163,h+.82,.15,arc);
    // Two scalloped flower rails. Drooping outer blooms and a lower leaf
    // curtain break the silhouette without thousands of tiny plant meshes.
    const a0 = arc[0], a1 = arc[arc.length-1], n = Math.ceil((a1-a0)*2.7);
    const fine = Array.from({length:n+1},(_,i) => a0 + (a1-a0)*i/n);
    for (const top of [true,false]) {
      const crown = top ? 1.024 : .243, centre = top ? .432 : .082, w = top ? .163 : .271;
      const row = (l: number,y: number) => fine.map(a => {
        const t = a*rad;
        const bloom = .041*Math.sin(t*153)+.023*Math.sin(t*321)+.047*Math.cos(t*82);
        return polar(a,r+s*(l*w-centre+bloom*.46),h+crown+y+bloom*(y<0?1.81:1));
      });
      const p = [row(-1,-.199),row(-1,.028),row(-.46,.143),row(.56,.158),
        row(1.04,.031),row(1,-.147),row(.8,top?-.279:-.401),row(-1,-.199)];
      const m = surface(!top ? 'bougainvillea-purple' : s===1 ? 'rose-impatiens':'magenta-impatiens');
      for (let k=1; k<p.length; k++) {
        const material = k===2 || k===3 || k===4 ? m : surface('low-shrub');
        if (s < 0) ribbon(g,p[k-1],p[k],material);
        else ribbon(g,p[k],p[k-1],material);
      }
    }
    // Recessed joints articulate the otherwise uninterrupted aluminium skin.
    const count = Math.max(1,Math.round((a1-a0)*r*rad/3.72));
    for (let k=0; k<count; k++) {
      const a = a0 + (k+.5)*(a1-a0)/count;
      for (let j=1; j<profile.length; j++) {
        member(g,shadow,edgePoint(a,profile[j-1]),edgePoint(a,profile[j]),.025);
      }
    }
  };
  edge(-1,angles);
  for (let i=0; i<edges.length-1; i+=2) {
    edge(1,angles.filter(a => a>=edges[i]-.00001 && a<=edges[i+1]+.00001));
  }
  for (const t of ring.piers) {
    const at = (d: number, y: number) => polar(t,58.75+d,y);
    const [x,,z] = at(0,0), f = localFace(x,z,t*rad);
    const depth = 1.43;
    const horn = (scale: number) => {
      const q = new THREE.Shape();
      q.moveTo(-.723*scale,-.08);
      q.lineTo(-.723*scale,2.12);
      q.bezierCurveTo(-.723*scale,4.23,-2.25*scale,5.67,-3.66*scale,5.74);
      q.lineTo(-3.66*scale,5.836); q.lineTo(3.66*scale,5.836); q.lineTo(3.66*scale,5.74);
      q.bezierCurveTo(2.25*scale,5.67,.723*scale,4.23,.723*scale,2.12);
      q.lineTo(.723*scale,-.08); q.closePath();
      return q;
    };
    for (const [scale,d,m] of [[1,depth,cladding],[.803,depth+.038,shadow],[.762,depth+.046,cladding]] as const) {
      onFace(g,f,new THREE.ExtrudeGeometry(horn(scale),{depth:d,bevelEnabled:false,curveSegments:8}).translate(0,0,-d*.5),m);
    }
    for (const y of [1.03,2.06,3.09,4.12,5.15]) {
      const half = y<2.1 ? .729 : y<3.1 ? .858 : y<4.13 ? 1.252 : 2.023;
      for (const s of [-1,1]) member(g,shadow,f(-half,y,s*.74),f(half,y,s*.74),.016);
    }
    member(g,surface('grey-stone'),at(0,-.08),at(0,.273),1.56,1.57);
    if ([63,97,127].includes(t)) member(g,surface('green-wall'),at(0,.32),at(0,5.3),2.097,2.097,true);
  }
  for (const a of [4,51,96,150,200,250,304]) {
    const r = inside+.74;
    member(g,stainless,polar(a,r,h),polar(a,r,h+3.58),.104,.104,true);
    member(g,surface('warm-linear'),polar(a,r,h+3.537),polar(a,r+.86,h+3.537),.145,.091);
  }
  ring.flowers.forEach(([x,y,z,a],i) => peony(site,[x,y,z],a*rad,i));
}

// The garden is off-centre by nearly 14 m. Five flowers are tilted towards
// the streets below, rather than lying flat against the roundabout lawn.
function peony({g,surface}: CivicWorks, [x,y,z]: Vec3, a: number, index: number) {
  const c = Math.cos(a), s = Math.sin(a);
  const pt = (u: number,v: number,d: number): Vec3 => {
    const r = d*.743-v*.669;
    return [x+c*r-s*u,y+d*.669+v*.743,z+s*r+c*u];
  };
  const colours = ['scarlet-begonia','carmine-begonia','pink-begonia'];
  for (const [layer,n,r,d] of [[0,8,2.69,.03],[1,6,1.86,.48],[2,5,1.04,.89]]) {
    for (let j=0; j<n; j++) {
      const centre = j*2*Math.PI/n + (.11*index+layer*.41);
      const row = (t: number) => Array.from({length:5},(_,i) => {
        const u = (i-2)/2, angle = centre + u*3.08/n;
        const length = r * (.084 + t*(.96-.231*u*u));
        const z = d + (t*t*.59+.177*Math.abs(u)*t)*r/2.69;
        return pt(Math.cos(angle)*length,Math.sin(angle)*length,z);
      });
      const m = surface(colours[(index+layer+j%2)%3]);
      let last = row(0);
      for (const t of [.45,.79,1]) {
        const next = row(t);
        for (let i=1; i<next.length; i++) facet(g,m,[last[i-1],next[i-1],next[i],last[i]]);
        last = next;
      }
    }
  }
  member(g,surface('orange-begonia'),pt(0,0,.82),pt(0,0,1.26),.411,.421,true);
}
