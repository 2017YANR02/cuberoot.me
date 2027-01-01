import { printSign } from './space-bund-chen-square-inscriptions';
import { hotelKit } from './space-shanghai-banks31-nanmatou-hotel-kit';
import { riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { yitelBase, yitelWay } from './space-shanghai-banks31-nanmatou-plan';
import { length, panel, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// No. 8. The splayed, taller corner in the street photograph lies over
// the short southwest chamfer in the footprint. A lower pair of wings
// recedes to either side, with traditional dormers and a roof terrace.
export const yitelSite: ShanghaiSite = {
  key: 'nanmatouYitel', ways: [yitelWay],
  build(lots, material, font) {
    const k = riverLot('Puming Road Yitel Collection',lots,material,yitelWay,11,0x728898,0xe0e2dc,0x3b3331);
    const { box, m, wrap, slab, band, face, g } = k;
    const { brick, stone, bay, dormer, roundHead, hotelSign, railing, terrace, finish } =
      hotelKit(k,font,0xab9480);
    const wing: Plan = [[.35,.47],[33.66,.47],[33.63,8.11],[28.57,8.12],
      [28.55,16.63],[9.44,15.84],[5.09,14.93],[.35,14.16]];
    const crown: Plan = [[-2.39,11.94],[.51,9.29],[4.26,9.29],[5.54,10.82],
      [5.41,14.26],[2.62,16.77],[.91,17.13],[-2.51,13.82]];
    const wingTop = 13.87, slabY = 5.06, high = 21.73;
    wrap(m.shade,yitelBase,.15,slabY,1);
    slab(m.shade,wing,4.73,slabY);
    wrap(brick,wing,slabY,wingTop,3);
    band(stone,wing,slabY,.293,.176);
    band(stone,wing,wingTop-.651,.317,.126);
    band(m.fascia,wing,wingTop-.334,.351,.288);
    const roof: Plan = [[2.51,3.06],[31.21,3.06],[31.22,5.93],[25.64,5.94],
      [25.57,13.68],[9.67,13.14],[5.71,12.38],[2.51,11.83]];
    terrace(wing,wingTop,roof,15.89);
    for (const [edge,n] of [[0,9],[1,2],[3,2],[4,5],[5,1],[7,3]]) {
      const a = wing[edge], b = wing[(edge+1)%wing.length];
      const f = face(...a,...b), span = length(a,b);
      const pitch = span/n;
      for (let i = 0; i < n; i++) {
        if (edge === 7 && i === 0) continue;
        const t = (i+.5)*pitch-span/2;
        const width = Math.min(1.87,pitch*.597);
        bay(f,t,5.71,width,1.828);
        bay(f,t,8.38,width,1.843);
        bay(f,t,11.03,width,1.876);
        if (edge === 0 || edge === 4 || edge === 7)
          dormer(f,t,wingTop+.043,-.33,2.07,1.453);
        if (i % 3 === 0) {
          const u = t - .422 * pitch;
          panel(g,f,[.231,7.94,.311],[u,9.34,.115],stone.material);
        }
      }
    }
    for (const [edge,n] of [[0,10],[1,2],[3,3],[4,6],[11,3]]) {
      const a = yitelBase[edge], b = yitelBase[(edge+1)%yitelBase.length];
      const f = face(...a,...b), r = length(a,b)/2;
      sheet(m.clear,f,.44,4.34,-r+.13,r-.13,.083,0,0,n,1);
      for (let j = 0; j <= n; j++)
        panel(g,f,[.164,4.58,.249],[(r-.16)*(2*j/n-1),2.472,.117],m.shade.material);
    }

    // The high central bay has a fanlight above three sash windows. The
    // oblique returns carry short projecting balconies with thin iron rails.
    wrap(brick,crown,slabY,high,4);
    for (const [y,h,d] of [[slabY,.396,.172],[20.38,.223,.182],[20.93,.28,.266],[21.39,.361,.319]])
      band(stone,crown,y,h,d);
    const front = face(...crown[6],...crown[7]);
    for (const i of [0,4,6]) {
      const f = face(...crown[i],...crown[(i+1)%8]);
      const w = i === 6 ? 2.473 : 1.879;
      for (const s of [-1,1]) {
        panel(g,f,[.203,12.89,.219],[s*(w/2+.28),12.86,.123],stone.material);
      }
      for (const y of [6.58,10.07,13.56]) {
        bay(f,0,y,w,2.684,0,3);
        if (i !== 6) railing(f,0,y-.061,w+.347,.493,12);
      }
      bay(f,0,17.03,w,1.67,0,3);
      roundHead(f,0,18.67,w/2);
      if (i !== 6) railing(f,0,16.989,w+.347,.498,12);
    }
    const well = crown.map(([u,v]): [number,number] => [1.61+.716*(u-1.61),13.21+.716*(v-13.21)]);
    terrace(crown,high,well,22.81);
    for (const i of [0,4])
      dormer(face(...crown[i],...crown[(i+1)%8]),0,21.83,-.38,1.873,1.334);

    // Charcoal canopy folds around the entry while leaving the inner doors
    // and the two corners of the porch open to pedestrians.
    slab(m.shade,crown,4.76,5.16);
    band(m.shade,crown,4.76,.43,.225);
    const entry = face(...yitelBase[8],...yitelBase[9]);
    sheet(m.clear,entry,.217,3.423,-1.476,1.476,.076,0,0,2,1);
    for (const i of [-1,0,1]) panel(g,entry,[.112,3.3,.191],[1.45*i,1.81,.121],m.accent.material);
    for (const s of [-1,1]) {
      panel(g,entry,[.057,1.27,.102],[.154*s,1.43,.263],m.fascia.material);
      panel(g,entry,[.265,1.35,.227],[1.679*s,2.19,.164],m.glow.material);
      for (const i of [7,9])
        panel(g,front,[1.757,.041,.887],[1.087*s,4.734,6.86-i],m.fascia.material);
    }
    sheet(m.shade,front,5.037,6.25,-2.352,2.352,.336);
    hotelSign(front,'和颐至尚酒店',0,5.793,.362,.571);
    printSign(g,front,font,'YITEL COLLECTION',[0,5.268,.366],4.031,.231,m.glow.material);
    sheet(m.accent,front,8.509,9.447,-2.064,-1.389,.239);
    printSign(g,front,font,'8',[-1.728,8.973,.275],.432,.601,m.fascia.material);

    // Outdoor bar counter and the sheltered line of seating on the roof.
    box(m.grille,15.56,10.71,16.618,13.46,1.468,1.51);
    box(m.trim,15.56,10.71,17.398,13.7,1.611,.121);
    for (const v of [4.44,12.73]) {
      box(m.trim,16.58,v,17.07,19.18,.088,.107);
      for (let i = 0; i <= 10; i++) box(m.trim,7.05+i*1.912,v,16.49,.082,.082,1.16);
    }
    for (let i = 0; i < 6; i++) {
      box(m.shade,11.07+i*1.81,9.214,16.36,.118,.118,.97);
      box(m.accent,11.07+i*1.81,9.214,16.879,.532,.517,.123);
    }
    return finish();
  },
};
