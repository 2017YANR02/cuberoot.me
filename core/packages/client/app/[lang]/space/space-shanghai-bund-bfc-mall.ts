import { front, planPoint, sides, type Face, type Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { guardRail } from './space-shanghai-retail';
import { airHandler } from './space-shanghai-roofs';
import { box, shift, signs, type Bfc } from './space-shanghai-bund-bfc-kit';
import { mallEntry, retailRow } from './space-shanghai-bund-bfc-retail';

// The two podiums leave the pedestrian lanes open. The turn on Fengjing
// Road aligns the portal with the square in front of the Fosun Foundation.
const river: Plan = [
  [-51.98,-29.49],[-42.56,-29.49],[-42.56,-58.01],[-26.87,-58.01],[-26.87,-77.62],
  [11.34,-77.62],[11.34,-33.17],[0,-33.17],[0,-1.04],[-51.98,-1.04],
];
const town: Plan = [
  [.14,.19],[56.78,.19],[56.78,54.58],[25.21,54.58],[25.21,81.55],[.14,81.55],
];

function bridge({m,frame}: Bfc) {
  const left=11.34, right=33, span=right-left;
  const f = frame((left+right)/2,-43.76);
  // Two levels of bronze-capped glazing span the open arcade to S1.
  for (const y of [7.093,12.329,17.516]) {
    box(f,m.shade,0,y,0,span+.732,.473,6.813);
    box(f,m.copper,0,y+.136,0,span+.72,.114,6.987);
  }
  for (const s of signs) {
    const wall = shift(f,0,s*3.321,s===1 ? 0 : Math.PI);
    sheet(m.clear,wall,7.312,17.369,-span/2-.311,span/2+.298,0);
    for (let j=-6;j<=6;j++) {
      box(wall,m.frame,span*j/12,12.287,.03,.113,10.563,.173);
      box(wall,m.gold,span*j/12,12.287,.127,.046,10.543,.058);
    }
    for(const y of [7.532,12.743]) {
      box(wall,m.copper,0,y,0,span,.079,.32);
      box(wall,m.led,0,y,.17,span-.123,.055,.049);
    }
    box(f,m.led,0,6.811,s*2.853,span,.104,.086);
  }
  for(let j=-4;j<=4;j++)
    box(f,m.frame,j*2.433,6.807,0,.156,.16,6.773);
}

// The roof lanterns are laid on a rotated grid, trimmed to a ragged
// outline instead of covering the entire roof with one reflective plane.
function skylight({m}: Bfc, f: Face, y: number, counts: number[]) {
  const pitch=2.861;
  for(let i=0;i<counts.length;i++) {
    const count=counts[i];
    const u = (i-(counts.length-1)/2)*pitch;
    for (let j=0;j<count;j++) {
      const z = (j-(count-1)/2)*pitch;
      const pane=shift(f,u,z);
      const r=1.304;
      box(pane,m.coping,0,y+.177,0,2*r,.354,2*r);
      const e = r-.065;
      const t = y+.357;
      m.frame.quad(pane(-e,t,e),pane(e,t,e),pane(e,t,-e),pane(-e,t,-e));
      const a=pane(-1.156,t,1.161), b=pane(1.156,t,1.161);
      const c=pane(1.156,t,-1.161), d=pane(-1.156,t,-1.161);
      const roof=pane(0,t+.442,0);
      m.blue.triangle(a,b,roof);
      m.glass.triangle(b,c,roof);
      m.blue.triangle(c,d,roof);
      m.glass.triangle(d,a,roof);
      m.gold.strut(a,roof,.055);
      m.gold.strut(c,roof,.055);
    }
  }
}

function garden(k: Bfc, y: number, riverside: boolean) {
  const {m,g,frame} = k;
  const terrace = riverside ? frame(-13.859,-44.939) : frame(29.384,25.27);
  skylight(k,shift(terrace,0,0,riverside?.61:-.656),y,
    riverside ? [3,5,6,7,8,9,8,8,6,3] : [3,6,7,8,8,7,5,4]);
  for (const s of signs) {
    const edge = shift(terrace,s*17.87,0,s*Math.PI/2);
    box(edge,m.coping,0,y+.266,0,24.61,.532,2.54);
    box(edge,m.hedge,0,y+.681,0,24.35,.459,2.278);
    for(let j=-3;j<=3;j++) box(edge,m.timber,j*3.425,y+.602,1.431,3.263,.158,.54);
  }
  const plant = riverside ? frame(-36.297,-15.4) : frame(13.3,68.23);
  box(plant,m.vent,0,y+1.737,0,17.93,3.496,14.161);
  box(plant,m.roof,0,y+3.575,0,18.066,.184,14.291);
  for (const z of [-3.434,3.434])
    airHandler(g,plant,0,y+3.671,z,12.48,1.783,5.136,m.roof.material,m.vent.material);
  const lawns = riverside ? frame(-7.913,-68.569) : frame(35.672,46.868);
  box(lawns,m.hedge,0,y+.126,0,27.16,.295,7.32);
  for (const side of signs)
    box(lawns,m.coping,0,y+.313,side*3.793,27.24,.734,.293);
}

function shops(k: Bfc, plan: Plan, y: number, riverside: boolean) {
  const {g,grid,m} = k;
  k.slab(plan,y-.554,y,m.roof);
  sides(plan,(a,b,i,w)=>{
    const f = front(planPoint(grid,...a),planPoint(grid,...b));
    if (riverside && a[0]===-42.56 && b[0]===-42.56) {
      const portal = 14.104;
      mallEntry(k,shift(f,(w-portal)*.5,0),portal,y);
      retailRow(k,shift(f,-portal*.5,0),w-portal,y,107,true);
    } else {
      retailRow(k,f,w,y,i*7+(riverside?23:56),i%3===1 || i===0);
    }
    const rail=shift(f,0,-.313);
    guardRail(g,rail,w-.133,y,m.clear.material,m.frame.material);
    box(f,m.gold,0,y-.397,.019,w,.124,.098);
  });
  garden(k,y,riverside);
}

export function southMall(k: Bfc) {
  shops(k,river,23.19,true);
  shops(k,town,21.142,false);
  bridge(k);
}
