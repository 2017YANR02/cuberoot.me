import { rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { plinthBottom, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import {
  jingxianAnnex, jingxianAxis, jingxianBase, jingxianKey, xisanWays,
} from './space-shanghai-banks31-nanmatou-xisan-plan';
import { length, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// The north entrance follows the bend of Shibo Avenue. The white, stepped
// apartment wing ends earlier. The solar deck and its perimeter come from
// the aerial. The number of bays is an estimate based on the 187 homes.
export const jingxianSite: ShanghaiSite = {
  key:jingxianKey, ways:[], requires:xisanWays,
  build(lots,material) {
    const at = siteAxis(jingxianAxis);
    const parcel = { anchor:[206,5651] as [number,number], perimeter:rect(0,0,32,39).map(x=>at(...x)) };
    const k = riverLot('Jingxian Apartments',lots,material,parcel,0,0x657783,0xdcdedb,0x826d59);
    const {m,finish,g,box,slab,band,door,face,wrap} = k;
    const homes = new Members(g,curtain(finish('Apartment glazing',0x687d84,.419,.185,.002),'apartment'));
    const balcony = new Members(g,finish('Balcony rails',0x506f7b,.417,.26,.015));
    const upper: Plan = [[20.13,-19.03],[28.27,-19.03],[28.27,26.32],[26.21,26.32],
      [26.21,37.67],[1.62,37.67],[1.62,34.34],[.57,34.34],[.57,3.21],[1.12,3.21],
      [1.12,.15],[8.28,.15],[8.28,-6.29],[9.72,-6.29],[9.72,-11.36],[20.13,-11.36]];
    const base = 6.5, top = 40;
    slab(m.stone,jingxianBase,plinthBottom,.147);
    wrap(m.clear,jingxianBase,.141,base,1,jingxianBase,1.46);
    band(m.shade,jingxianBase,.159,.396,.165);
    band(m.fascia,jingxianBase,base-.986,.914,.29);
    slab(m.stone,jingxianBase,base-.136,base+.051);
    for (const [i,a] of jingxianBase.entries()) {
      const b = jingxianBase[(i+1)%jingxianBase.length], w = length(a,b);
      const f = face(...a,...b), n = Math.ceil(w/3.01);
      for (let j=0; j<n; j++) {
        const x = w*(j/n-.5);
        m.trim.strut(f(x,.156,.12),f(x,base-.68,.12),.153);
      }
      if (w>5.91) sheet(m.trim,f,3.407,3.61,-w/2,w/2,.184);
    }
    door(face(-.24,33.33,-.24,24.84),5.88,3.21);
    door(face(24.11,39.32,16.44,39.32),4.47,2.93);
    // The old parking site now holds the 12-storey block. Set the aprons
    // back from the shared boundary with Xisan's two short blocks.
    const story = (top-base)/11;
    slab(m.fascia,upper,base-.11,top);
    band(m.trim,upper,top-.77,.64,.16);
    for (const [i,a] of upper.entries()) {
      const b = upper[(i+1)%upper.length];
      const w = length(a,b), f = face(...a,...b);
      if (w<3.2) continue;
      const n = Math.max(1,Math.floor(w/3.25)), spacing = (w-.92)/n;
      const long = i===1 || i===7;
      const width = spacing*(long ? .432 : .376);
      for (let j=0; j<n; j++) {
        const x = spacing*(j+.5-n*.5);
        const open = long && (j%4!==2);
        const u = x-width, v = x+width;
        if (open) {
          sheet(m.shade,f,base+.042,top-.49,u-.142,v+.142,.043);
          sheet(homes,f,base+.094,top-.51,u,v,.081,2*j,0,2*j+2,11);
          m.trim.strut(f(u-.067,base,.453),f(u-.067,top-.58,.453),.162,4,.931);
        }
        for (let r=0; r<11; r++) {
          const y = base+r*story+.067;
          if (open) {
            m.fascia.strut(f(u-.16,y,.41),f(v+.18,y,.41),.844,4,.239);
            sheet(balcony,f,y+.097,y+1.013,u,v,.831);
            sheet(m.trim,f,y+1.013,y+1.082,u-.081,v+.081,.845);
          } else {
            sheet(homes,f,y+.46,y+2.58,u+.15,v-.15,.071,2*j,r,2*j+2,r+1);
            sheet(m.grille,f,y+.091,y+.461,u+.122,v-.122,.116);
          }
        }
      }
    }
    // Height values on the public sheet are relative to the lobby datum.
    box(m.stone,14.73,15.81,41.11,6.72,22.44,2.62);
    box(m.shade,14.73,15.81,42.46,6.94,22.72,.184);
    for (const v of [7.51,22.19]) {
      box(m.fascia,14.73,v,42.691,4.419,4.83,.447);
      box(m.grille,14.73,v,42.908,4.17,4.28,.105);
    }
    for (const [u,v,w,d] of [[22.91,7.53,5.86,46.35],[5.21,18.18,5.23,23.07]]) {
      box(m.trim,u,v,40.235,w+.28,d+.24,.46);
      const n = Math.floor(d/1.87);
      for (let j=0; j<n; j++) {
        const z = v+d*((j+.5)/n-.5);
        for (const dx of [-1,1]) box(m.shade,u+dx*w*.25,z,40.493,w*.49,d/n-.067,.148);
      }
    }
    slab(m.stone,jingxianAnnex,plinthBottom,3.88);
    band(m.trim,jingxianAnnex,3.71,.194,.153);
    sheet(m.grille,face(...jingxianAnnex[3],...jingxianAnnex[4]),.219,2.96,-2.87,2.87,.031);
    homes.flush();
    balcony.flush();
    return k.group();
  },
};
