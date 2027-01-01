import { riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { plinthBottom, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import {
  xisanAnchor, xisanBuildings, xisanLaneKey, xisanWays,
} from './space-shanghai-banks31-nanmatou-xisan-plan';
import { length } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// The 2021 sheet records the lower annexes between the towers and the
// two houses at no. 52. Use only the aerial for the unnamed south corner.
export const xisanServices: ShanghaiSite = {
  key:xisanLaneKey, ways:[], requires:xisanWays,
  build(lots,material) {
    const source = xisanBuildings.map(({axis,wall})=>{
      const point = siteAxis(axis);
      return {anchor:xisanAnchor,perimeter:wall.map(x=>point(...x))};
    });
    const k = riverLot('West Sanliqiao Road',lots,material,source[0],0,0x657b89,0xdedcd4,0xa05545);
    const {m} = k;
    for (const [i,{w,d,height:h,levels,wall,roof}] of xisanBuildings.entries()) {
      const {box,slab,band,frame,face} = i ? k.axes(source[i],0) : k;
      const plaster = i===1 || i===6 ? m.stone : m.fascia;
      slab(plaster,wall,plinthBottom,h);
      band(m.stone,wall,.041,.702,.119);
      band(i===5?m.trim:m.fascia,wall,h-.27,.298,.277);
      const rise = (h-.352)/levels;
      const front = i===3?1:i===0?3:2;
      wall.forEach((a,j)=>{
        const b = wall[(j+1)%4], f = face(...a,...b);
        const width = length(a,b), n = Math.max(1,Math.round(width/3.39)), pitch = width/n;
        const arched = roof==='arch' && j===front;
        const centre = Math.floor(n/2);
        for (let t=0; t<n; t++) {
          const x = (t+.5-n*.5)*pitch;
          for (let u=0;u<levels;u++) {
            const y = u*rise+.185;
            const span = pitch*(i===5?.395:.286);
            if (t===centre && u===0 && j===front) {
              sheet(m.shade,f,.135,2.848,x-1.18,x+1.18,.122);
              sheet(m.clear,f,.156,2.574,x-1.04,x+1.04,.166,0,0,2,1);
              m.trim.strut(f(x,.16,.214),f(x,2.58,.214),.091);
              m.trim.strut(f(x-1.52,2.928,.577),f(x+1.52,2.928,.577),1.316,4,.137);
              sheet(m.glow,f,2.608,2.771,x-.069,x+.069,.17);
              continue;
            }
            sheet(m.skin,f,y+.78,y+2.53,x-span,x+span,.048,t*3,u,t*3+3,u+1);
            sheet(m.trim,f,y+.697,y+.782,x-span-.14,x+span+.14,.127);
            if (arched && t%2===0) {
              const jamb = (r: number) => f(x+Math.cos(r)*span,y+2.528+Math.sin(r)*.489,.061);
              for (let v=0;v<8;v++) m.skin.triangle(f(x,y+2.528,.061),jamb(v*Math.PI/8),jamb((v+1)*Math.PI/8));
            }
            if (arched || i===5) {
              sheet(m.grille,f,y+1.721,y+2.182,x-span-.61,x-span-.076,.156);
              sheet(m.trim,f,y+1.613,y+1.719,x-span-.637,x-span-.028,.164);
            }
          }
        }
        if (arched) {
          const arc = Array.from({length:17},(_,v)=>f(1.76*Math.cos(v*Math.PI/16),
            h+1.45*Math.sin(v*Math.PI/16),-.149));
          m.fascia.chain(arc,.372);
          sheet(m.accent,f,2.981,3.804,1.43,8.42,.108);
        }
      });
      if (roof==='red' || roof==='ridge') {
        const tile = roof==='red'?m.accent:m.shade;
        const peak = h+Math.min(1.593,d*.14);
        const [a,b,c,e] = wall.map(([x,z])=>frame(x,h,z));
        const p = frame(0,peak,d/2), q = frame(w,peak,d/2);
        tile.quad(a,p,q,b);
        tile.quad(c,q,p,e);
        plaster.triangle(a,e,p);
        plaster.triangle(c,b,q);
        tile.strut(p,q,.168);
        for (let j=1;j<w/1.07;j++) {
          const x = j*1.07, top = frame(x,peak,d/2);
          tile.strut(frame(x,h,0),top,.061);
          tile.strut(frame(x,h,d),top,.061);
        }
      } else {
        box(i===5?m.shade:m.stone,w*.5,d*.5,h+.041,w-.319,d-.319,.107);
        box(m.grille,w*.673,d*.55,h+.947,w*.198,d*.316,1.79);
        box(m.trim,w*.673,d*.55,h+1.854,w*.198+.232,d*.316+.232,.144);
        if (i!==1) for (let j=0;j<3;j++)
          box(m.grille,w*.249,d*(.24+j*.232),h+.522,w*.161,d*.179,.917);
      }
    }
    return k.group();
  },
};
