import { DoubleSide } from 'three';
import { block, type Point } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Houtan, 70 m beside the East Bank Greenway. The north grove opens onto
// a clearing behind the thin southward tongue of woodland in World Imagery.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214316/439037
// https://www.turenscape.com/en/paper/detail/364.html (tidal willows, reeds)
// https://www.51ldb.com/shsldb/xf/content/0189396b1ceec0010000df844d7e124a.html
// Metasequoia and grasses are park records. Individual trees and heights
// are inferred. Keep the existing mapped greenway open.
const bank: Point[] = [[-3465.5,8413.6],[-3456.8,8452.9],[-3447.5,8491.6],[-3437.2,8529.4]];
const anchor: Point = [-3432,8465];
function station(s: number, inland: number, y = -1.115): Vec3 {
  const z = 8430 + s;
  const i = z < bank[1][1] ? 0 : z < bank[2][1] ? 1 : 2;
  const [x0,z0] = bank[i], [x1,z1] = bank[i+1];
  return [x0 + (x1-x0)*(z-z0)/(z1-z0) + inland-anchor[0], y, z-anchor[1]];
}
function move([x,y,z]: Vec3, dx: number, dy: number, dz: number): Vec3 {
  return [x+dx,y+dy,z+dz];
}
function out(p: Vec3, a: number, r: number, h: number) {
  return move(p,Math.cos(a)*r,h,Math.sin(a)*r);
}

export const bankAH05: ShanghaiSite = {
  key: 'bankAH05', ways: [],
  build(lots,material) {
    const {g,finish,group} = block('Houtan willow reach',anchor,lots,material);
    g.group.position.y = 0;
    let seed = 71118319;
    const rand = () => ((seed = (Math.imul(1664525,seed) + 1013904223) >>> 0) / 4294967296);
    const turn = 2*Math.PI;
    const plant = (label: string, color: number) => {
      const m = bedding(finish(label,color,0,.96));
      m.side = DoubleSide;
      return new Members(g,m);
    };
    const bark = new Members(g,finish('grey fissured bark',0x594c39,0,.92));
    const dark = plant('woodland shade',0x2d513c);
    const cedar = plant('redwood sprays',0x406e49);
    const sage = plant('willow boughs',0x718e47);
    const lime = plant('silver willow tips',0xa0b95e);
    const sedge = plant('sedge',0x677b39);
    const straw = plant('reed blades',0xb5a054);
    const plume = plant('silky panicles',0xe5d5a9);
    const turf = plant('meadow',0x849151);

    // One low continuous bank. The folds narrow to low turf in the clearing.
    const layers = [dark,sedge,sedge,dark,cedar,sage,turf,turf,turf];
    let last: Vec3[] = [];
    for (let i=0; i<=40; ++i) {
      const s = i*1.75, toe = 4.3 + 1.2*Math.sin(s*.3)+rand();
      const edge = 17 + 3.6*Math.cos(s*.14)+rand();
      const limit = 48 - s*.095;
      const row = [
        station(s,.035),station(s,.13,-.516), station(s,1.25,-.38+rand()*.23),
        station(s,toe,-.38+rand()*.5),station(s,toe+2,-.46+rand()*.26),
        station(s,edge-3,-.62+rand()*.28), station(s,edge,-.74+rand()*.15),
        station(s,edge+4,-.71+rand()*.09),station(s,limit-2,-.7+rand()*.1),
        station(s,limit)
      ];
      if (i===0 || i===40) for (const v of row) v[1]=-1.006;
      if (last.length) layers.forEach((m,j)=>m.quad(last[j],row[j],row[j+1],last[j+1]));
      last = row;
    }

    // Uneven scaffolds, with separate sunlit and shaded whorls. The branch
    // tip ends inside its own foliage, including on the outer leaning forks.
    function spray(p: Vec3, radius: number, height: number, leaf: Members, light: Members, n=6, spire=false) {
      const phase = rand()*turn, bottom = move(p,0,-height*.86,0);
      const top = out(p,phase,.22*radius,height*(spire?1.58:1));
      const low: Vec3[] = [], high: Vec3[] = [];
      for (let j=0; j<n; ++j) {
        const a = phase + (j+.2*rand())*turn/n, r = radius*(.76+.32*rand());
        low.push(out(p,a,r,-height*(.2+.45*rand())));
        high.push(out(p,a+.17,r*(spire ? .65 : .72+.26*rand()),height*(.16+.48*rand())));
      }
      for (let j=0; j<n; ++j) {
        const k=(j+1)%n;
        (rand()<.72 ? light : leaf).triangle(top,high[k],high[j]);
        leaf.quad(low[j],high[j],high[k],low[k]);
        leaf.triangle(bottom,low[j],low[k]);
      }
    }

    // Willow stems bow riverwards. Fine sprays hang past the lower canopy
    // in loose curtains with uneven lengths.
    function willow(s: number, d: number, h: number) {
      const root = station(s,d);
      const lean = -.42-rand()*.7, sway = rand()-.02-rand();
      const joint = move(root,.54*lean,h*.308,.54*sway);
      const fork = move(root,lean,h*.57,sway);
      // A single length preserves the trunk when the distant mesh drops twigs.
      bark.strut(root,fork,.079*h,5);
      const phase = rand()*turn;
      for (let b=0; b<6; b++) {
        const angle = phase + b*2.4, centre = b===5;
        const branch = out(fork,angle,h*(centre ? .045 : .2+.068*rand()),h*(centre ? .27 : .03+.16*rand()));
        bark.strut(b%2 ? joint : fork,branch,centre ? .356 : .022*h);
        const radius = h*(.21+rand()*.108);
        const shaded = b%3===1;
        spray(branch,radius,h*(.166+.075*rand()),shaded ? cedar : sage,shaded ? sage : lime,7);
        if (centre) continue;
        for (let k=0;k<4;k++) {
          const a = angle+(k-1.5)*.61, drop = h*(.22+.27*rand());
          const p = out(branch,a,radius*.5,.15);
          const bend = out(branch,a,radius*1.02,-drop*.32);
          const tail = move(bend,-.07,-drop*.68,.17+rand()*.26);
          const m = k===1 ? lime : shaded ? cedar : sage;
          const left = out(bend,a+1.57,.2,0), right = out(bend,a-1.57,.2,0);
          m.quad(out(p,a+1.57,.25,0),left,right,out(p,a-1.57,.25,0));
          m.triangle(left,tail,right);
        }
      }
    }
    for (const [s,d,h] of [
      [6.5,9.2,8.3],[13.2,11.3,10.1],[18.4,7.1,7.3],[25,14,9.8],
      [32.6,8.3,9.4],[38.5,11.9,7.5],[46.8,8,8.4],[54.3,10.1,9.2],
      [62.9,7.7,8.5],[7,23,9],[17.7,20,8.1],[29.7,21,8.7],
      [13,36.5,9.7],[55,24.9,8.2]
    ]) willow(s,d,h);

    // Narrower ascending whorls behind the willows; distinct groups at
    // either side of the sunlit opening visible on the aerial.
    for (const [s,d,h] of [
      [4.7,30,13.8],[7.7,35,11.2],[9,17,13.2],[11,26.9,15.6],
      [15.7,29,12.5],[19.6,32,13.6],[21,16.9,11.8],[24,24,10.9],
      [37.9,16.8,10.3],[43,14.2,12.7],[51,16.2,11.9],
      [60.3,15.8,13.2],[65.2,19.6,12.7],[64.7,29.5,10.6]
    ]) {
      const root=station(s,d), tip=move(root,.24,h*.91,-.2);
      bark.strut(root,tip,h*.035,4);
      for (let j=0; j<5; ++j) {
        const t=.26+j*.147;
        const p=move(root,.24*t,h*.91*t,-.2*t);
        const radius=h*(.238-.033*j)*(.89+.2*rand());
        spray(p,radius,h*.145,j<2 ? dark : cedar,j<4 ? cedar : sage,j<3 ? 8 : 6,true);
      }
    }

    // Low thickets in the breaks under the crowns and a few smaller
    // clumps facing the grass. Bury their lower whorl in the terrain.
    for (let i=0; i<64; ++i) {
      const s=2.8+rand()*64.4, h=.74+rand()*.94;
      const d=i<22 ? 4.6+rand()*2.7 : i<52 ? 11+rand()*7 : 24+rand()*12;
      spray(station(s,d,-1.02+h*.59),1.2+rand()*1.24,h,
        i<22 ? sedge : dark,i<22 ? sage : cedar,5);
    }

    // Ragged shoreline of reeds. Blades wrap round a stalk, flatten,
    // then fall away from it. The wind bends the open seed heads upriver.
    for (let i=0; i<102; ++i) {
      const s=1.9+i*.655+rand()*.31, d=1.48+rand()*2.37;
      const p=station(s,d), h=2.46+.41*Math.cos(s*.39)+rand()*.66;
      const stem=move(p,-.15,h*.77,-.22);
      const tip=move(stem,-.08,h*.23,-.33);
      straw.strut(p,move(stem,-.01,.13,-.064),.042,3);
      for (let j=0; j<6; ++j) {
        const a=turn*(j+rand()*.84)/6;
        const m=rand()<.28 ? straw : j%3 ? sedge : sage;
        const middle=out(p,a,.26+rand()*.18,h*(.48+.25*rand()));
        const left=out(middle,a+1.57,.086,0), right=out(middle,a-1.57,.086,0);
        m.quad(out(p,a+1.57,.047,0),left,right,out(p,a-1.57,.047,0));
        m.triangle(left,out(middle,a,.37+rand()*.43,(rand()-.33)*.69),right);
      }
      for (let j=0; j<3; ++j) {
        const a=j*turn/3;
        const flare=out(move(stem,-.024,.22,-.13),a,.105,0);
        plume.triangle(stem,flare,tip);
        plume.triangle(stem,flare,move(flare,-.05,.18,-.21));
      }
    }
    // Interspersed rises of straw-coloured foliage behind the loose
    // stalks. Broad leaves retain the contour from the opposite bank.
    for (let i=0;i<30;++i) {
      const s=2.5+i*2.22+rand()*.49;
      const h=1.13+rand()*.35;
      const core=station(s,3.6+rand()*.84,-1.01+h*.66);
      spray(core,1.49+rand()*.68,h,sedge,i%3 ? sage : straw,5);
      for (let j=0; j<6; ++j) {
        const a=turn*(j+.35*rand())/6;
        const fan=out(core,a,.79,.09);
        (j%3 ? straw : lime).triangle(
          out(fan,a-1.57,.24,-1.05-fan[1]),out(fan,a+1.57,.24,-1.05-fan[1]),
          move(out(fan,a,.37+rand()*.32,h*(.55+.55*rand())),0,0,-.36));
      }
    }
    for (const batch of [bark,dark,cedar,sage,lime,sedge,straw,plume,turf]) batch.flush();
    return group();
  },
};
