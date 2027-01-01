import {
  dongsanAxis, tangnanEaves, tangnanKey, tangnanRows, tangnanTop,
} from './space-shanghai-banks31-nanmatou-dongsan-plan';
import { dongsanWindows } from './space-shanghai-banks31-nanmatou-dongsan-windows';
import { rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { plinthBottom, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import { xisanWays } from './space-shanghai-banks31-nanmatou-xisan-plan';
import type { Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Tangnan Lane 119. The older stair windows and pale weathered walls in
// the lane photos differ from Lane 79's six-storey corner block. The
// eaves remain level between the three pairs of five-storey buildings.
export const tangnanSite: ShanghaiSite = {
  key:tangnanKey, ways:[], requires:xisanWays,
  build(lots,material) {
    const at = siteAxis(dongsanAxis);
    const anchor = at(-121,-49), perimeter = rect(0,0,65,69).map(p=>at(...p));
    const k = riverLot('Tangnan Lane 119',lots,material,{anchor,perimeter},0,0x617278,0xe4dece,0x326a60);
    const {m,g,finish,slab,face,band,frame} = k;
    const slate = new Members(g,finish('Grey blue pantiles',0x677783,.112,.66,.016));
    const paint = new Members(g,finish('Pale pink ground floor',0xd4c5c1,.053,.74,.024));
    const {bay,sash,ac,box} = dongsanWindows(k,m.fascia);
    const h = tangnanEaves, ridge = tangnanTop, step = (h-.211)/5;

    function hood(f: Face,x: number,y: number,span: number) {
      const l = x-span/2, r = x+span/2;
      const a = f(l,y,.036), b = f(r,y,.036), c = f(r,y-.147,.721), d = f(l,y-.147,.721);
      m.accent.quad(a,d,c,b);
      m.accent.quad(f(r,y-.053,.036),f(r,y-.209,.721),f(l,y-.209,.721),f(l,y-.053,.036));
      sheet(m.accent,f,y-.239,y-.144,l,r,.722);
      for (const u of [x-span*.326,x+span*.326])
        m.trim.strut(f(u,y-.586,.043),f(u,y-.14,.669),.042);
    }

    for (const [i,[a,b,c,d]] of tangnanRows.entries()) {
      const hall = rect(a,b,c,d), w = c-a, depth = d-b;
      const north = face(a,b,c,b), south = face(c,d,a,d);
      const n = i<2 ? 9 : i<4 ? 7 : 11;
      const pitch = (w-.274)/n;
      slab(i%3 ? paint : m.stone,hall,plinthBottom,step+.204);
      slab(m.fascia,hall,step+.162,h);
      band(m.stone,hall,.092,.421,.054);
      band(m.trim,hall,step+.102,.115,.109);
      band(m.fascia,hall,h-.223,.231,.296);
      band(m.trim,hall,h-.098,.144,.347);
      for (let j=0; j<n; j++) {
        const x = pitch*(j+.5-n/2);
        const stair = i<4 ? j===Math.floor(n/2) : j===2 || j===n-3;
        const narrow = stair || j%4===0;
        if (stair) {
          sheet(m.shade,north,.127,2.722,x-1.076,x+1.076,.106);
          sheet(m.accent,north,.184,2.617,x-.991,x+.991,.148);
          sheet(m.trim,north,.176,2.629,x-.037,x+.037,.216);
          for (let u=-5; u<=5; u++) {
            const v = x+u*.181;
            sheet(m.shade,north,.35,2.376,v-.024,v+.024,.179);
          }
          box(north,m.stone,x,2.727,.447,2.518,.156,1.039);
          box(north,m.glow,x,2.617,.764,.914,.056,.066);
        }
        if (j%3===1) {
          const u = x-pitch*.403;
          m.trim.strut(north(u,.158,.133),north(u,h-.139,.133),.106,5);
          for (let t=1; t<5; t++) {
            const y = step*t;
            m.trim.strut(north(u,y+.66,.13),north(u+.406,y+.883,.128),.093,5);
          }
        }
        for (let r=0; r<5; r++) {
          const y = .113+step*r;
          if (r || !stair) {
            const sill = stair ? y-.461 : y+.784;
            const span = (narrow ? .94 : 1.498)+.114*((j+i)%3);
            sash(north,x,sill,span,.049,j,r===0 || (r+i+2*j)%7===0);
            if (r>0) hood(north,x,sill+1.712,span+.358);
            if (!narrow && (i+j+2*r)%4===1) ac(north,x+pitch*.368,y+1.218);
          }
          const balcony = j%4===0 || j%4===3;
          if (balcony) {
            bay(south,x,y,pitch-.17,r,(i+j+r)%3===1,r<=1);
            if ((i+j+3*r)%5===1) ac(south,x-.724,y+.622,.729);
          } else {
            sash(south,x,y+.823,pitch*.672,.045,r,!r);
            if (r===2 || j%3===1) hood(south,x,y+2.525,pitch*.726);
            if (r%3===2) ac(south,x-pitch*.334,y+.487);
          }
        }
      }
      // A shallow, irregular catenary at the first floor, terminated at
      // the gable. Never span the road or the approach to the shops.
      for (let j=0; j<3; j++) {
        const path = Array.from({length:19},(_,l)=>{
          const t = l/18;
          return north(w*(t-.5),3.53+.106*j-.337*Math.abs(Math.sin(Math.PI*t*(3+j))),.447+.042*j);
        });
        m.shade.chain(path,.031);
        for (const s of [-1,1]) {
          const x = w*.5*s;
          m.shade.strut(north(x,3.53+.106*j,.447+.042*j),north(x,3.53+.106*j,.021),.052);
        }
      }
      for (const end of [face(a,d,a,b),face(c,b,c,d)]) {
        for (let r=0; r<5; r++) {
          const y = r*step+.91;
          const x = -.241*depth;
          sash(end,x,y,1.112,.032,r,!r);
          if (r) hood(end,x,y+1.697,1.507);
          if (i%2 && r>0) ac(end,depth*.281,y+.142);
        }
      }
      const [p,q,r,s] = rect(a-.269,b-.312,c+.269,d+.312).map(([x,z])=>frame(x,h,z));
      const e = frame(a+2.691,ridge,(b+d)/2), f = frame(c-2.691,ridge,(b+d)/2);
      slate.quad(p,e,f,q);
      slate.quad(s,r,f,e);
      slate.triangle(s,e,p);
      slate.triangle(q,f,r);
      for (const [u,v] of [[e,f],[p,e],[s,e],[q,f],[r,f]]) m.trim.strut(u,v,.092);
      for (let j=0; j<3; j++) {
        const x = a+w*(.236+.264*j);
        k.box(m.stone,x,b+depth*.386,h+1.208,.543,.752,.864);
        k.box(m.trim,x,b+depth*.386,h+1.674,.697,.927,.112);
      }
    }
    paint.flush();
    slate.flush();
    return k.group();
  },
};
