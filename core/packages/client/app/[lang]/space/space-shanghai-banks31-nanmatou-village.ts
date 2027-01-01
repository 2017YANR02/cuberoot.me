import { plant, rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { villageD, villageHall } from './space-shanghai-banks31-nanmatou-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// Former Jin Jiang apartments. Their footprints share a heading, but keep
// the measured short and long sides of each individual survey rectangle.
// Do not lengthen the footprint to cover the roof displacement in the aerial.
export const villageSites: ShanghaiSite[] = villageD.map(({key,towers}): ShanghaiSite => ({
  key, ways: towers.map(([way])=>way),
  build(lots,material) {
    const first = towers[0][0];
    const k = riverLot(key.endsWith('North')?'Expo Village D north':'Expo Village D south',
      lots,material,first,3,0x617080,0xe1dfd7,0x796f61);
    const {m,door} = k;
    for (const [way,floors] of towers) {
      const {w,d,box,wrap,slab,face,frame,band} = way===first ? k : k.axes(way,3);
      const {hall,piers,h} = villageHall(lots.get('way/'+way)!,floors);
      const base = 4.76, roof = h-3.94, pitch = (roof-base)/(floors-1);
      const pane = rect(.68,.72,w-.68,d-.72);
      wrap(m.clear,hall,.151,base,1,hall,1.41);
      for (const [u,v] of piers) m.fascia.strut(frame(u,.157,v),frame(u,base-.21,v),.494);
      for (const i of [0,2]) door(face(...hall[i],...hall[i+1]),6.18,i===0?1.41:2.57);
      slab(m.shade,pane,base-.31,base+.12);
      wrap(m.skin,pane,base,roof,floors-1,pane,1.431);
      band(m.fascia,pane,base-.37,.71,.375);
      // Narrow end walls use vertical ventilation slots, with a pair of
      // openings through the high parapet. The river sees these in profile.
      for (const i of [1,3]) {
        const f = face(...pane[i],...pane[(i+1)%4]);
        const r = d/2-.72;
        sheet(m.fascia,f,base+.114,roof,-r,r,.147,0,0,5,floors-1);
        for (let j=0; j<floors-1; j++) {
          const y = base+pitch*j;
          for (const s of [-1,1]) {
            const u = s*1.067;
            sheet(m.shade,f,y+.37,y+pitch-.52,u-.228,u+.228,.188);
            sheet(m.trim,f,y+.369,y+.431,u-.289,u+.289,.216);
          }
          if (j%4===3)
            sheet(m.trim,f,y+pitch-.113,y+pitch,-r+.038,r-.038,.155);
        }
        for (const u of [-r+.164,0,r-.164])
          m.trim.strut(f(u,base,.187),f(u,roof+.393,.187),.161);
      }
      for (const i of [0,2]) {
        const north = i===0;
        const f = face(...pane[i],...pane[i+1]);
        const r = w/2-.68, count = 10, step = 2*r/count;
        // Broad limestone reveals at the ends and across the offset pairs
        // of rooms. Lines across the two long walls have different rhythms.
        for (let j=0; j<=count; j++) {
          const u = -r+step*j;
          const edge = j===0 || j===count;
          const width = edge ? .552 : j%2 ? .18 : .367;
          m.fascia.strut(f(u,base,.196),f(u,roof+.32,.196),width,4,.367);
          if (j<count) {
            sheet(m.trim,f,base,roof,u+step*.5-.039,u+step*.5+.039,.064);
            if (north && (j===4 || j===5)) {
              sheet(m.fascia,f,base,roof,u+.15,u+step-.15,.193,0,0,1,floors);
              sheet(m.grille,f,base+.126,roof-.26,u+step*.39,u+step*.61,.22,0,0,1,floors);
            }
          }
        }
        for (let j=0; j<floors-1; j++) {
          const y = base+j*pitch;
          const thick = north || j%2===0;
          const b = thick ? .64 : .41;
          sheet(m.fascia,f,y+.015,y+b,-r,r,.241);
          sheet(m.shade,f,y+b,y+b+.103,-r,r,.247);
          if (!north) {
            m.trim.strut(f(-r,y+1.073,.451),f(r,y+1.073,.451),.079);
            for (const g of [1,3,6,8]) {
              const u = -r+step*g;
              sheet(m.clear,f,y+b-.074,y+1.04,u+.18,u+step-.18,.439);
            }
          }
        }
      }
      slab(m.stone,pane,roof-.31,roof+.137);
      band(m.fascia,pane,roof-.36,.698,.371);
      const crown = rect(8.06,3.61,w-8.06,d-3.61);
      wrap(m.grille,crown,roof+.116,h-.31,1,crown,2.72);
      slab(m.trim,crown,h-.42,h-.164);
      for (const x of [1.07,w-1.07]) {
        for (const v of [1.33,d/2,d-1.33])
          box(m.fascia,x,v,(roof+h)/2,.684,v===d/2 ? .684 : 1.103,h-roof);
        box(m.fascia,x,d/2,h-.291,.829,d-1.46,.621);
      }
      for (const v of [1.139,d-1.139]) {
        box(m.fascia,w/2,v,h-.278,w-2.33,.719,.547);
        for (let j=1; j<=8; j++)
          box(m.trim,2.74+(w-5.48)*j/9,v,(roof+h)/2,.246,.316,h-roof-.071);
      }
      plant({m,box},w*.41,d*.477,h-.21,10.64,4.571);
      box(m.shade,w*.716,d*.562,h+.06,7.69,5.641,.491);
      for (let i=0; i<4; i++) box(m.trim,w*.716+(i-1.5)*1.816,d*.562,h+.399,1.64,5.28,.277);
    }
    return k.group();
  },
}));
