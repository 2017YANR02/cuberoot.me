import { printSign } from './space-bund-chen-square-inscriptions';
import { hualinBuildings, hualinKey } from './space-shanghai-banks31-nanmatou-finance-plan';
import { plant, rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { length } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// A02A-04. The developer shows a glass seam between pale folded stone fins.
// It widens towards the base of the office tower. The lower pavilion turns
// at the avenue and has a sheltered recess facing the main entrance.
export const hualinSite: ShanghaiSite = {
  key:hualinKey, ways:hualinBuildings.map(b=>b.way),
  build(lots,material,font) {
    const first = hualinBuildings[0];
    const k = riverLot('Hualin Finance',lots,material,first.way,first.corner,0x657787,0xe0e0d9,0x9e3e34);
    const {m,door,g} = k;
    for (const [index,unit] of hualinBuildings.entries()) {
      const {h,levels,wall,hall,base,way,corner} = unit;
      const {face,wrap,band,slab,box} = index ? k.axes(way,corner) : k;
      const high = index===0;
      wrap(m.clear,hall,.15,base,1,hall,1.37);
      slab(m.shade,wall,base-.32,base+.037);
      wrap(m.skin,wall,base,h,levels-1,wall,1.382);
      const pitch = (h-base)/(levels-1);
      band(m.trim,wall,base-.33,.41,.239);
      band(m.trim,wall,h-.337,.524,.287);
      wall.forEach((a,i)=>{
        const b = wall[(i+1)%wall.length], span = length(a,b), f = face(...a,...b);
        const count = Math.round(span/2.61), step = span/count;
        for (let j=0; j<count; j++) {
          const x = (j+.5)*step-span/2;
          const open = i===4 || i===5;
          // Face coordinates run from the second point back to the first.
          const n = i===5 ? count-j-1 : j;
          const setback = high && open ? [8,5,3,2,1][n]??0 : !high && i===1 && n<5 ? 2 : 0;
          const y = base + pitch*setback;
          const left = x-step*.354, right = x+step*.324;
          m.fascia.quad(f(left,y,.063),f(x+.22,y,.772),f(x+.22,h,.772),f(left,h,.063));
          m.trim.quad(f(x+.22,y,.772),f(right,y,.439),f(right,h,.439),f(x+.22,h,.772));
          m.shade.quad(f(right,y,.439),f(right,y,.039),f(right,h,.039),f(right,h,.439));
          sheet(m.trim,f,y,h,left-.063,left+.048,.099);
          if (setback>0) {
            m.trim.strut(f(left,y,.338),f(right,y,.338),.324);
            for (let l=1; l<=setback; l++) {
              const t = base+l*pitch-.31;
              sheet(m.grille,f,t,t+.24,x-step*.499,x+step*.499,.087);
            }
          }
        }
      });
      slab(m.stone,wall,h-.171,h+.108);
      if (high) {
        plant({box,m},16.47,28.44,h+.081,16.54,27.86);
        for (const u of [5.53,28.44]) {
          box(m.grille,u,29.16,h+.914,3.86,34.12,1.73);
          for (let i=0; i<7; i++) box(m.trim,u,15.81+4.42*i,h+1.871,3.41,3.94,.281);
        }
        // The owner rendering puts the lettering on the shorter face,
        // above the ascending steps at the roof-garden corner.
        const front = face(...wall[4],...wall[5]);
        printSign(g,front,font,'华林证券',[-7.41,h-3.19,.917],11.43,2.527,m.accent.material);
        door(face(...hall[4],...hall[5]),6.97,2.93);
        door(face(...hall[5],...hall[0]),6.82,3.36);
      } else {
        const roof = rect(3.14,3.34,42.87,28.69);
        slab(m.bed,roof,h+.081,h+.421);
        slab(m.stone,rect(7.84,7.19,39.21,25.01),h+.366,h+.502);
        plant({box,m},23.91,16.37,h+.486,18.33,8.79);
        for (let j=0; j<=7; j++)
          box(m.bed,5.23+j*4.71,5.04,h+.699,3.46,2.55,.837);
        for (let j=0; j<4; j++) box(m.bed,.13,33.84+j*4.86,h+.313,7.93,4.21,.527);
        door(face(...hall[0],...hall[1]),6.29,2.94);
        door(face(...hall[1],...hall[2]),4.67,2.24);
      }
    }
    return k.group();
  },
};
