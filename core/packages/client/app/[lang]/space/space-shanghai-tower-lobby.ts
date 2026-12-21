import { between, corners, counterclockwise, front, length, panel, wall, type Plan, type Point } from './space-shanghai-block';
import { lift } from './space-shanghai-walkway';
import { escalator, rotaryDoor } from './space-shanghai-tower-fittings';
import { circle, hangers, up } from './space-shanghai-tower-layout';
import type { TowerKit } from './space-shanghai-tower-kit';
import type { Vec3 } from './space-state';
import lobby from './space-shanghai-tower-lobby.json';

function mezzanines(k: TowerKit) {
  const { g, steel, bronze, seal, porcelain, cove, drum }=k;
  for (const [j,tier] of lobby.tiers.entries()) {
    const [a,b]=tier.y, [low,high]=tier.band, [base,top]=tier.glazing;
    g.extrude({points:tier.xz as Plan},a,b-a,porcelain);
    const line=tier.fascia as Plan;
    wall(g,line,low,high,porcelain,line,false);
    const rear=tier.inside as Plan;
    const ceiling=rear.map(p=>up(p,top));
    bronze.chain(ceiling,.14,4,false,.47);
    cove.chain(ceiling.map(p=>lift(p,-.232)),.047);
    bronze.chain(line.map(p=>up(p,low)),.119,4,false,.151);
    cove.chain(line.map(p=>up(p,low-.096)),.054);
    for (let i=1; i<rear.length; i++) {
      const a=rear[i-1], b=rear[i];
      drum.quad(up(a,base),up(a,top),up(b,top),up(b,base),i-1,j+2.001,i,j+2.999);
      bronze.strut(up(a,base),up(a,top),.063);
    }
    const deck=tier.xz.slice(72) as Plan;
    wall(g,deck,b,top,seal,deck,false);
  }
  for (const q of lobby.girts) {
    const {ring,outer,links}=hangers(q.y,q.r);
    steel.chain(ring.map(p=>up(p,q.y)),.356,6,true);
    steel.chain(circle(q.r).map(p=>up(p,q.y)),.813,8,true);
    for (const [a,b] of links) {
      const p=outer[b];
      const inner:Point=between([0,0],p,q.r/Math.hypot(...p));
      if (length(outer[a],inner)>.124) steel.strut(up(outer[a],q.y),up(inner,q.y),.219,6);
    }
  }
  for (const pair of lobby.trusses) {
    for (const q of pair.c as Vec3[][]) steel.chain(q,.323,8);
    steel.chain(pair.a as Vec3[],.47,8);
    steel.chain(pair.b as Vec3[],.47,8);
  }
}

export function streetLobby(k: TowerKit) {
  const { g, stone, bronze, cove, porcelain, skylight, seal, steel }=k;
  const doors={g,bronze:bronze.material,seal,light:cove.material,trim:steel.material,glass:skylight};
  const clad=k.finish('black stainless wraps',0x414744,.67,.246,.032);
  const marble=k.finish('lobby gate marble',0x39332b,.307,.288,.11);
  const [a,b]=lobby.base.y;
  g.extrude({points:corners(lobby.base.xz as Plan)},a,b-a,porcelain);
  for (const q of lobby.jackets) {
    const [lo,hi]=q.y;
    const p=q.xz as Plan, t=q.cap as Plan;
    const reverse=counterclockwise(p)!==p;
    wall(g,reverse?p.slice().reverse():p,lo,hi,clad,reverse?t.slice().reverse():t);
    for (const y of q.joints) {
      const loop=p.map((v,i)=>up(between(v,t[i],(y-lo)/(hi-lo)),y));
      k.blades.chain(loop,.032,4,true);
    }
  }
  for (const d of lobby.desks) {
    const [lo,hi]=d.y;
    const points=corners(d.xz as Plan);
    g.extrude({points},lo-.044,hi-lo+.044,marble);
    g.extrude({points},hi,.073,stone);
    cove.chain(points.map(v=>up(v,hi-.077)),.023,4,true);
  }
  for (const q of lobby.bays) {
    for (const p of q.piers) {
      const [lo,hi]=p.y;
      g.extrude({points:p.xz as Plan},lo,hi-lo,stone);
      for (const y of p.joints) k.blades.chain(p.xz.map(v=>up(v,y)),.019,4,true);
    }
    const line=q.line as Plan, inner=q.inside as Plan;
    for (let i=1; i<line.length; i++) {
      const p=inner[i-1],t=inner[i];
      const f=front(p,t), w=length(p,t), n=Math.max(1,Math.round(w/1.77));
      const [lo,hi]=q.trim;
      const edge=front(line[i-1],line[i]);
      panel(g,edge,[length(line[i-1],line[i])+.03,hi-lo,.349],[0,(hi+lo)*.5,0],stone);
      if (q.skip.includes(i-1)) continue;
      wall(g,[p,t],.086,lo,skylight,[p,t],false);
      for (let j=0;j<=n;j++) {
        const u=w*(j/n-.5);
        panel(g,f,[.071,lo-.086,.122],[u,.5*(lo+.086),0],bronze.material);
        if (j<n) panel(g,f,[.226,.069,.173],[u+w*.5/n,lo-.045,0],cove.material);
      }
      for (const y of [.19,3.074,lo-.16]) panel(g,f,[w,.077,.127],[0,y,0],bronze.material);
    }
  }
  for (const q of lobby.doors) rotaryDoor(doors,q.c as Point,q.y[0],q.y[1]-q.y[0],q.r,q.t*Math.PI/180);
  for (const stair of lobby.stairs) for (const line of stair) escalator(doors,line as Vec3[][],28);
  mezzanines(k);
}
