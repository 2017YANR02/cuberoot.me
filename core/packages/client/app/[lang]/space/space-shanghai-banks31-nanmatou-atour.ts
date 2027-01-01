import { printSign } from './space-bund-chen-square-inscriptions';
import { hotelKit } from './space-shanghai-banks31-nanmatou-hotel-kit';
import { rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { atourBase, atourWay } from './space-shanghai-banks31-nanmatou-plan';
import { panel } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// No. 3. Fifteen bays on the river park elevation. The dormer eaves stop
// against a higher three-bay central entrance under a triangular pediment.
export const atourSite: ShanghaiSite = {
  key: 'nanmatouAtour', ways: [atourWay],
  build(lots, material, font) {
    const k = riverLot('Puming Road Atour Hotel',lots,material,atourWay,11,0x7896a5,0xd6c6ae,0x493e37);
    const { box, m, wrap, slab, band, face, g } = k;
    const { brick, stone, bay, dormer, gable, roundHead, hotelSign, railing, terrace, finish } =
      hotelKit(k,font,0xae927a);
    const x = 31.61;
    const floor = 4.44, eaves = 11.71;
    wrap(m.clear,atourBase,.144,floor,1,atourBase,1.747);
    const body = rect(.67,.96,66.54,22.44);
    slab(m.accent,body,floor-.174,floor+.09);
    wrap(brick,body,floor,eaves,2);
    band(stone,body,floor-.03,.473,.214);
    band(stone,body,eaves-.49,.369,.16);
    band(m.fascia,body,eaves-.121,.27,.38);
    terrace(body,eaves+.143,rect(3.76,4.98,63.47,18.22),14.34);
    for (const u of [12.94,50.91]) {
      box(m.grille,u,11.51,14.56,11.74,5.83,.431);
      for (let j = -2; j <= 2; j++)
        box(m.trim,u+j*2.25,11.51,14.788,1.95,5.39,.079);
    }
    const tower = rect(25.37,-1.72,37.85,24.19);
    const top = 17.69;
    slab(m.fascia,tower,4.05,4.32);
    wrap(brick,tower,4.24,top,4);
    terrace(tower,top,rect(30.91,-1.46,32.31,23.93),20.21);
    band(stone,tower,top-.85,.442,.202);
    band(m.fascia,tower,top-.39,.39,.269);
    for (const sign of [-1,1]) {
      const z = sign > 0 ? 22.44 : .96;
      const f = sign > 0 ? face(x+1,z,x-1,z) : face(x-1,z,x+1,z);
      // Stone bays alternate arched and triangular window heads. The first
      // floor uses taller openings in a continuous dark gallery.
      for (const [a,b] of [[.84,25.03],[38.15,66.32]]) {
        const pitch = (b-a)/6;
        for (let j = 0; j < 6; j++) {
          const u = a + (j+.5)*pitch, t = (u-x)*sign;
          const gableHead = j % 2 === 0;
          bay(f,t,5.18,2.063,2.12);
          bay(f,t,8.82,2.16,1.966);
          if (gableHead) gable(f,t,7.6,1.421,.519,.158);
          else {
            const h = 7.63;
            for (let i = -3; i <= 3; i++) {
              const y = h+.373*(1-(i/3.63)**2);
              sheet(stone,f,y-.12,y+.053,t+.381*i-.21,t+.381*i+.21,.192);
            }
          }
          if (j !== (a < x ? 5 : 0)) {
            const side = sign > 0 ? -.39 : -.21;
            sheet(m.clear,f,.263,3.18,t-1.4,t+1.4,side);
            roundHead(f,t,2.94,1.123,side);
            panel(g,f,[.394,4.14,.397],[t+pitch*.427,2.179,side-.021],brick.material);
          }
          dormer(f,t,eaves+.156,-.407,2.34,1.566);
        }
        for (const col of [a+.16,(a+b)/2,b-.16])
          panel(g,f,[.393,6.59,.317],[(col-x)*sign,8.02,.145],stone.material);
      }
      const front = sign > 0 ? face(37.85,24.19,25.37,24.19) : face(25.37,-1.72,37.85,-1.72);
      for (const t of [-5.83,-2.74,2.74,5.83])
        panel(g,front,[.317,12.63,.243],[t,10.89,.12],stone.material);
      for (const t of [-4.326,4.326]) {
        for (let j = 0; j < 3; j++) bay(front,t,5.36+3.69*j,1.641,2.341);
      }
      bay(front,0,5.51,3.41,2.51,0,3);
      bay(front,0,9.14,2.39,2.31);
      bay(front,0,12.98,2.39,1.86);
      roundHead(front,0,14.83,1.28);
      railing(front,0,8.881,4.07,.544,12);
      gable(front,0,17.33,6.354,2.971,.321);
      m.accent.triangle(front(-5.36,17.596,.391),front(5.36,17.596,.391),front(0,20.061,.391));
      hotelSign(front,'亚朵酒店',0,18.363,.467,1.023);
      const door = sign > 0 ? face(x+4,20.15,x-4,20.15) : face(x-4,2.94,x+4,2.94);
      k.door(door,6.76,2.13);
      for (const u of [-4.38,4.38]) {
        panel(g,door,[.771,4.15,.749],[u,2.21,1.58],stone.material);
        panel(g,door,[.147,1.61,.138],[u,2.37,2.018],m.glow.material);
      }
    }
    // Long entrance canopy and the horizontal letters above the glazing.
    box(m.accent,x,21.57,4.117,19.941,2.57,.32);
    box(m.accent,x,23.24,4.123,12.51,2.68,.348);
    const entrance = face(x+1,24.59,x-1,24.59);
    sheet(m.accent,entrance,4.18,5.08,-6.16,6.16,.029);
    hotelSign(entrance,'亚朵酒店',-4.271,4.637,.061,.664);
    printSign(g,entrance,font,'ATOUR HOTEL',[1.674,4.637,.061],7.15,.662,m.glow.material);
    for (const u of [.67,66.54]) {
      const f = u < x ? face(u,22.44,u,.96) : face(u,.96,u,22.44);
      for (const t of [-7.8,-3.9,0,3.9,7.8]) {
        bay(f,t,5.33,1.736,1.819);
        bay(f,t,8.93,1.736,1.819);
      }
    }
    return finish();
  },
};
