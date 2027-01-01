import { printSign } from './space-bund-chen-square-inscriptions';
import {
  dongsanAnnex, dongsanAxis, dongsanTowerKey, dongsanTowerTop, dongsanTowerWall,
} from './space-shanghai-banks31-nanmatou-dongsan-plan';
import { dongsanWindows } from './space-shanghai-banks31-nanmatou-dongsan-windows';
import { plant, rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { plinthBottom, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import { xisanWays } from './space-shanghai-banks31-nanmatou-xisan-plan';
import { length } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export const dongsanTowerSite: ShanghaiSite = {
  key:dongsanTowerKey, ways:[], requires:xisanWays,
  build(lots,material,font) {
    const at = siteAxis(dongsanAxis);
    const anchor = at(-93,-127), perimeter = rect(0,0,26,30).map(p=>at(...p));
    const k = riverLot('Dongsan Street 30',lots,material,{anchor,perimeter},0,0x596873,0xe3e3df,0x386859);
    const {g,m,finish,face,slab,box,band} = k, window = dongsanWindows(k,m.fascia);
    const warm = new Members(g,finish('Aged render',0xccc7bc,.036,.776,.047));
    const home = new Members(g,curtain(finish('Balcony infill',0x738385,.318,.223,.009),'apartment'));
    const tower = dongsanTowerWall, top = dongsanTowerTop, base = 3.761, step = (top-base)/14;
    slab(m.stone,tower,plinthBottom,base);
    slab(m.fascia,tower,base-.021,top);
    band(m.stone,tower,.209,.611,.114);
    band(m.trim,tower,base-.231,.262,.124);
    band(m.fascia,tower,top-.267,.481,.229);
    band(m.trim,tower,top+.186,.123,.274);

    // The long light shafts are narrow on the end wall and double on the
    // back. Distinguish those small windows from the broad south balconies.
    tower.forEach((a,i)=>{
      const b = tower[(i+1)%tower.length], w = length(a,b);
      if (w<2.462) return;
      const f = face(...a,...b);
      const sunny = i===6 || i===10 || i===4 || i===1;
      const n = Math.max(1,Math.round(w/3.59));
      const pitch = (w-.46)/n;
      const front = i===0 || i===8;
      for (let j=0; j<n; j++) {
        const x = pitch*(j+.5-.5*n);
        // Leave the centre clear for the recessed doors.
        if (!front || Math.abs(x)>=3.14) {
          sheet(m.shade,f,.973,2.894,x-pitch*.331,x+pitch*.331,.043);
          sheet(m.skin,f,1.055,2.814,x-pitch*.301,x+pitch*.301,.114,j,0,j+2,1);
          window.screen(f,x,1.116,pitch*.62,1.681,.236);
        }
        if ((i===11 || i===12) && j===0) continue;
        const balcony = sunny && (i!==1 || j%3!==1);
        if (balcony) {
          window.box(f,warm,x,base+step*7,.179,pitch-.189,step*14,.433);
          for (const s of [-1,1]) {
            const u = x+pitch*.448*s;
            window.box(f,m.fascia,u,base+step*7,.571,.164,step*14,.98);
          }
        }
        for (let r=0; r<14; r++) {
          const y = base+step*r;
          if (balcony) {
            const span = pitch*.414;
            const open = (j+3*r+i)%7<2;
            const offset = open ? .457 : .912;
            window.box(f,r%3 ? warm : m.fascia,x,y+.246,.591,pitch-.041,.457,1.112);
            sheet(m.shade,f,y+.416,y+step-.068,x-span,x+span,.419);
            sheet(home,f,y+.861,y+step-.29,x-span,x+span,offset,3*j,r,3*j+3,r+1);
            sheet(m.trim,f,y+.831,y+.913,x-span,x+span,1.094);
            sheet(open?m.grille:warm,f,y+.463,y+.842,x-span,x+span,1.035);
            if (open || (r+2*j)%5===1) window.ac(f,x+.497,y+.702,.883);
          } else {
            const span = pitch*(front ? .304 : .216);
            sheet(home,f,y+.856,y+2.497,x-span,x+span,.061,j*2,r,j*2+2,r+1);
            sheet(m.trim,f,y+.741,y+.859,x-span-.121,x+span+.121,.155);
            if (j%3===2 && r%4===1) window.ac(f,x+.707,y+.631);
          }
        }
        if (!balcony && j%3===0) {
          const a = x+pitch*.388;
          m.trim.strut(f(a,.338,.199),f(a,top-.246,.199),.101,6);
        }
      }
      if (front) {
        const w = i ? 3.261 : 4.176;
        const span = w/2;
        sheet(m.shade,f,.129,3.082,-span-.122,span+.122,.089);
        sheet(m.clear,f,.191,2.884,-span,span,.154,0,0,4,1);
        for (let j=-2; j<=2; j++) window.box(f,m.trim,j*span/2,1.441,.211,.084,2.749,.134);
        for (const s of [-1,1]) {
          window.box(f,m.stone,s*(span+.394),1.571,.162,.631,3.064,.411);
          window.box(f,m.trim,s*.127,1.326,.322,.046,1.043,.086);
        }
        window.box(f,m.stone,0,.123,.493,w+.818,.081,1.134);
        window.box(f,m.fascia,0,3.142,.81,w+1.914,.234,1.782);
        window.box(f,m.glow,0,2.996,1.415,w+.271,.053,.142);
        window.box(f,m.accent,-span-.411,2.43,.389,.502,.307,.082);
        printSign(g,f,font,'30',[-span-.411,2.43,.436],.391,.194,m.fascia.material);
      }
    });

    // Flat parapet with an off-centre lift house carried by the long leg.
    box(m.stone,-85.1,-133.93,top+1.454,8.24,7.832,3.119);
    box(m.fascia,-85.1,-133.93,top+3.055,8.621,8.16,.181);
    plant(k,-85.1,-143.074,top,8.64,5.049);
    plant(k,-101.868,-125.462,top,5.561,6.226);
    for (const s of [-1,1]) {
      box(m.grille,-85.1+s*4.129,-133.93,top+1.723,.217,5.081,.926);
      box(m.trim,-85.1+s*2.319,-133.93,top+3.287,1.873,3.921,.285);
    }

    for (const [i,[a,b,c,d,h,count]] of dongsanAnnex.entries()) {
      const plan = rect(a,b,c,d);
      slab(i ? warm : m.stone,plan,plinthBottom,h);
      band(m.fascia,plan,h-.191,.213,.193);
      band(m.trim,plan,.105,.465,.145);
      plan.forEach((start,j)=>{
        const end = plan[(j+1)%4], f = face(...start,...end);
        const w = length(start,end), n = Math.round(w/3.4), pitch = (w-.47)/n;
        for (let k=0; k<n; k++) {
          const x = (k+.5-n/2)*pitch;
          for (let r=0; r<count; r++) {
            if (!r && k===Math.floor(n/2) && j===i) {
              sheet(m.shade,f,.178,2.783,x-1.247,x+1.247,.116);
              window.box(f,m.accent,x,2.812,.518,2.761,.152,1.133);
            } else window.sash(f,x,h*r/count+.862,pitch*.566,.081,k,!r);
          }
        }
      });
      box(m.grille,(a+c)/2,(b+d)/2,h+.122,c-a-.184,d-b-.194,.258);
      box(m.stone,(a+c)/2,(b+d)/2,h+.291,c-a-.597,d-b-.568,.132);
    }
    warm.flush();
    home.flush();
    return k.group();
  },
};
