import { dongsanWindows } from './space-shanghai-banks31-nanmatou-dongsan-windows';
import type { RiverLot } from './space-shanghai-banks31-nanmatou-kit';
import { weishanEaves, weishanStep } from './space-shanghai-banks31-nanmatou-weishan-plan';
import type { Face, Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

const step=weishanStep;

export function weishanFronts(k:RiverLot,seed:number) {
  const {m,finish,g}=k;
  const plaster=new Members(g,finish('White lime render',seed%3?0xe4e3de:0xd8d6d2,.025,.812,.031));
  const rose=new Members(g,finish('Pink spandrels',seed%2?0xd6bfb2:0xd2bdb7,.049,.713,.028));
  const glass=new Members(g,curtain(finish('Enclosed balconies',0x718292,.372,.256,.034),'apartment'));
  const {box,screen,ac}=dongsanWindows(k,plaster);
  function window(f:Face,x:number,y:number,w:number,j:number,secure=false) {
    const a=x-w/2,b=x+w/2,h=w<1.24?1.337:1.523;
    sheet(m.shade,f,y-.054,y+h+.054,a-.077,b+.077,.043);
    sheet(glass,f,y,y+h,a,b,.065,0,j,w>1.93?3:2,j+1);
    sheet(m.trim,f,y-.082,y-.003,a-.112,b+.114,.111);
    if (w>1.3) sheet(m.fascia,f,y+.048,y+h-.045,x-.033,x+.033,.103);
    if (secure) screen(f,x,y,w,h,.218);
  }

  // The photographed south fronts mix bowed and square enclosed bays.
  // Form the curves with four panes, two returns and an uninterrupted
  // band between storeys. Leave space above the drying racks.
  function balcony(f:Face,x:number,w:number,col:number,bow:boolean) {
    const r=w/2;
    const plan:Plan=bow?
      [[-r,0],[-r,.854],[-r*.53,1.197],[0,1.313],[r*.53,1.197],[r,.854],[r,0]]:
      [[-r,0],[-r,1.062],[0,1.062],[r,1.062],[r,0]];
    const at=(j:number,h:number,d=0)=>f(x+plan[j][0],h,plan[j][1]+d);
    const end=plan.length-1;
    for (let j=0;j<end;j++) {
      const side=j===0||j===end-1;
      function strip(mat:Members,a:number,b:number,z:number,row:number) {
        mat.quad(at(j+1,a,z),at(j+1,b,z),at(j,b,z),at(j,a,z),col*8+j+1,row,col*8+j,row+1);
      }
      if (j) m.trim.strut(at(j,.157,.021),at(j,weishanEaves,.021),.073);
      for (let i=0;i<6;i++) {
        const h=.191+i*step,sill=h+.913,lintel=h+2.534;
        strip(rose,h,sill,0,i);
        strip(side&&i%2?m.skin:glass,sill,lintel,0,i);
        strip(rose,lintel,h+step,0,i);
        if (!side) {
          strip(m.fascia,lintel-.073,lintel+.019,.032,i);
          strip(m.trim,sill-.061,sill+.018,.038,i);
        }
      }
      const h=weishanEaves-.119;
      strip(m.fascia,h,h+.221,.021,6);
      plaster.triangle(f(x,h+.14,.041),at(j,h+.14),at(j+1,h+.14));
    }
    for (let i=0;i<6;i++) {
      const h=.211+i*step;
      if ((i+col+seed)%3===0&&i>0) {
        const z=bow?1.19:1.067;
        for (const d of [-1,1]) {
          const u=x+r*d*.783;
          m.trim.strut(f(u,h+.816,z-.224),f(u,h+1.61,1.731),.037);
          m.trim.strut(f(u,h+1.541,z-.224),f(u,h+1.61,1.731),.047);
        }
        m.trim.strut(f(x-r,h+1.61,1.731),f(x+r,h+1.61,1.731),.046);
      }
    }
    if ((seed+col)%2) screen(f,x,1.045,w+.117,1.697,bow?1.426:1.198);
  }

  function south(f:Face,span:number,stairs:number) {
    const pitch=span/stairs;
    for (let j=0;j<stairs;j++) {
      const x=-span/2+(j+.5)*pitch;
      for (const sign of [-1,1]) {
        const col=2*j+(sign>0?1:0),u=x+sign*pitch*.139;
        balcony(f,u,pitch*.237,col,(seed+j)%3!==0);
        for (let i=0;i<6;i++) {
          const y=.269+i*step,v=x+sign*pitch*.372;
          window(f,v,y+.878,pitch*.157,i,i===0);
          if ((col+seed+i*3)%4===1) ac(f,v+.28,y+.422);
          if ((i*5+col+seed)%7===0)
            box(f,m.accent,v,y+2.51,.329,pitch*.186,.081,.669);
        }
      }
      const u=x-pitch*.469;
      m.fascia.strut(f(u,.238,.109),f(u,weishanEaves,.109),.141,5);
    }
  }

  function north(f:Face,span:number,stairs:number) {
    const pitch=span/stairs;
    for (let j=0;j<stairs;j++) {
      const x=-span/2+(j+.5)*pitch;
      sheet(m.shade,f,.165,2.634,x-1.054,x+1.054,.06);
      sheet(m.grille,f,.211,2.531,x-.94,x+.94,.093);
      box(f,m.trim,x,1.374,.141,.065,2.236,.078);
      box(f,m.fascia,x,2.722,.54,2.997,.211,1.177);
      box(f,m.glow,x,2.593,.79,1.241,.049,.076);
      box(f,m.stone,x,.156,.446,2.697,.136,.993);
      for (let i=0;i<6;i++) {
        const y=.243+i*step;
        if (i) window(f,x,y+.341,1.209,i,i<2);
        for (const d of [-1,1]) {
          const a=x+d*pitch*.216,b=x+d*pitch*.392;
          window(f,a,y+.93,1.218,i,i===0);
          window(f,b,y+.912,pitch*.145,i,i===0&&j%2===1);
          if ((seed+2*j+i+2*d)%5===1) ac(f,b,y+.412);
        }
      }
      for (const d of [-1,1]) {
        const u=x+d*(pitch*.294);
        m.trim.strut(f(u,.167,.086),f(u,weishanEaves,.086),.115,5);
      }
    }
  }

  function end(f:Face,span:number) {
    for (let j=0;j<6;j++) {
      const y=j*step+1.224,u=.102*span;
      window(f,u,y,1.411,j,j===0);
      if ((j+seed)%3===0) ac(f,u,y-.491);
    }
    for (const d of [-1,1]) m.fascia.strut(f(d*span*.452,.242,.087),f(d*span*.452,weishanEaves,.087),.102);
  }

  function finishFronts() {
    for (const q of [plaster,rose,glass]) q.flush();
    return k.group();
  }
  return {north,south,end,plaster,finishFronts};
}
