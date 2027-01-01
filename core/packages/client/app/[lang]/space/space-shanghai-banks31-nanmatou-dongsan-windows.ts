import type { RiverLot } from './space-shanghai-banks31-nanmatou-kit';
import { panel, type Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

// Reused fittings on the older walk-ups. Model the light well side simply.
// On the shop side the enclosed balcony fronts project beyond the outer
// walls, with the green rain guard in front of the white window frame.
export function dongsanWindows(k: RiverLot,paint: Members) {
  const { m, g } = k;
  function box(f: Face, material: Members, u: number, y: number, out: number,
    w: number, h: number, d: number) {
    panel(g,f,[w,h,d],[u,y,out],material.material);
  }

  function screen(f: Face, u: number, y: number, w: number, h: number, out: number) {
    sheet(m.trim,f,y-.06,y+.037,u-w/2,u+w/2,out);
    sheet(m.trim,f,y+h-.084,y+h,u-w/2,u+w/2,out);
    const n = Math.ceil(w/.186);
    for (let j=0; j<=n; j++) {
      const x = w*(j/n-.5)+u;
      sheet(m.trim,f,y,y+h,x-.018,x+.018,out+.021);
    }
  }

  function ac(f: Face, u: number, y: number, out = 0) {
    const z = out+.558;
    box(f,m.stone,u,y,out+.271,.79,.529,.564);
    sheet(m.grille,f,y-.206,y+.213,u-.351,u+.211,z+.019);
    sheet(m.trim,f,y-.357,y-.272,u-.486,u+.452,z+.023);
    for (const sign of [-1,1])
      m.trim.strut(f(u+sign*.331,y-.617,out),f(u+sign*.331,y-.278,z),.044);
  }

  function sash(f: Face, u: number, y: number, width: number, out: number, j: number, bars: boolean) {
    const a = u-width/2, b = u+width/2, h = width>2.681 ? 1.675 : 1.553;
    sheet(m.shade,f,y-.064,y+h+.046,a-.082,b+.077,out+.031);
    sheet(m.skin,f,y,y+h,a,b,out+.075,0,j,width>2.681 ? 4 : 3,j+1);
    sheet(m.trim,f,y-.091,y+.021,a-.14,b+.136,out+.13);
    if (bars) screen(f,u,y,width,h,out+.257);
  }

  function bay(f: Face, u: number, y: number, width: number, j: number, awning: boolean, bars: boolean) {
    const depth = .748;
    box(f,paint,u,y+1.447,.36,width,2.81,.78);
    const span = width-.247;
    sash(f,u,y+.917,span,depth+.019,j,bars);
    box(f,m.fascia,u,y+2.865,.441,width+.21,.162,1.031);
    if (awning) {
      box(f,m.accent,u,y+2.73,1.093,width+.159,.079,.771);
      sheet(m.accent,f,y+2.527,y+2.767,u-width*.5-.076,u+width*.5+.076,1.497);
      for (const s of [-1,1]) {
        const x = u+s*width*.383;
        m.trim.strut(f(x,y+2.08,.81),f(x,y+2.71,1.438),.046);
      }
    }
  }
  return { ac, bay, box, sash, screen };
}
