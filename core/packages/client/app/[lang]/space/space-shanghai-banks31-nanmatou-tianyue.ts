import { plant, rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { plinthBottom } from './space-shanghai-banks31-nanmatou-plan';
import { tianyueGroups } from './space-shanghai-banks31-nanmatou-tianyue-plan';
import { length, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// Post-Expo parcel B, Xueye Road. The street photographs of 2024–25 show
// charcoal window frames, full-height corner glazing and a pale limestone
// return. The earlier village photos do not describe these facades.
export const tianyueSites: ShanghaiSite[] = tianyueGroups.map(({key,ways,anchor,homes}): ShanghaiSite => ({
  key, ways,
  build(lots,material) {
    const source = (i: number) => ways[0] ?? {anchor, perimeter:homes[i].outline};
    const k = riverLot('Shibo Tianyue '+key.replace('nanmatouTianyue',''),lots,material,source(0),ways.length?4:0,
      homes[0].low ? 0x6c7981 : 0x576574,0xe1ded4,0x857563);
    const {m,door} = k;
    for (const [index,home] of homes.entries()) {
      const axis = index ? k.axes(source(index),0) : k;
      const {w,d,hall,piers,walls,floors,low,height,clipped} = home;
      const {band,wrap,box,face,frame,slab} = axis;
      const main = low ? 4.18 : 5.12;
      const story = (height-main)/(floors-1);
      if (!clipped) slab(m.stone,rect(0,0,w,d),plinthBottom,.161);
      wrap(m.clear,hall,.15,main,1,hall,1.43);
      slab(m.shade,walls,main-.321,main+.093);
      for (const [u,v] of piers)
        m.fascia.strut(frame(u,.147,v),frame(u,main-.316,v),.445);
      door(face(...hall[2],...hall[3]),low?4.32:6.27,2.46);
      door(face(...hall[0],...hall[1]),4.23,1.43);
      wrap(m.skin,walls,main,height,floors-1,walls,1.396);
      band(m.shade,walls,main-.36,.707,.372);
      band(m.trim,walls,height-.266,.624,.352);

      const edge = (i: number) => face(...walls[i],...walls[(i+1)%walls.length]);
      // Keep the pair of projecting end windows transparent around the
      // corner. The narrow stone wall stands back from their glazing.
      for (const i of [1,3]) {
        const f = edge(i);
        const r = length(walls[i],walls[(i+1)%walls.length])/2;
        const side = i===1 ? 1 : -1;
        const reveal = Math.min(low?7.87:8.16,r*(low?1.078:.943));
        const a = side>0 ? -r+reveal : -r;
        const b = side>0 ? r : r-reveal;
        sheet(m.fascia,f,main+.06,height-.05,a,b,.176,0,0,3,floors-1);
        m.trim.strut(f(side>0?a:b,main,.189),f(side>0?a:b,height,.189),.171);
        const t = side>0 ? a : b;
        for (const sign of [1,2,3])
          sheet(m.trim,f,main,height,t+side*sign*.193-.039,t+side*sign*.193+.039,.233);
        const pier = side*(r-.331);
        sheet(m.fascia,f,main,height,pier-.221,pier+.221,.396);
        for (let j=0; j<floors-1; j++) {
          const y = main+j*story;
          sheet(m.shade,f,y,y+.493,side>0?-r:b,side>0?a:r,.188);
          if (j%2===0) sheet(m.trim,f,y+.063,y+.299,side>0?-r:b,side>0?a:r,.401);
          if (j%2===0) sheet(m.trim,f,y,y+.044,a,b,.196);
        }
        for (let j = 1; j<4; j++) {
          const u = side*(-r+reveal*j/4);
          sheet(m.trim,f,main,height,u-.052,u+.052,.186);
        }
      }
      if (clipped) sheet(m.fascia,edge(4),main,height,-4.91,4.91,.183);
      const reveal = (f: Face, u: number, a: number, b: number, t: number) => {
        sheet(m.trim,f,a,b,u-t/2,u+t/2,.431);
        for (const s of [-1,1]) {
          const x = u+s*t/2;
          const l = s>0 ? .431 : .071, r = s>0 ? .071 : .431;
          m.shade.quad(f(x,a,l),f(x,a,r),f(x,b,r),f(x,b,l));
        }
      };

      for (const i of [0,2]) {
        const f = edge(i), south = i===2;
        const width = length(walls[i],walls[i+1]);
        const count = w>48 ? 8 : 6, bay = width/count;
        const half = width/2;
        // Double-height frame on the garden side. Darker opaque panels
        // alternate with the outer bays, while the centre glazing stays open.
        for (let j=0; j<floors-1; j++) {
          const y = main + story*j;
          const thick = low || j%2===0;
          const depth = thick ? .329 : .174;
          const top = y+(thick ? .638 : .384);
          sheet(m.shade,f,y+.016,top,-half,half,depth);
          if (thick) sheet(m.trim,f,top-.145,top+.013,-half,half,depth+.037);
          if (south && !low && j%2===0 && j<floors-3) {
            const u = bay*(j%4 ? .5 : -.5);
            sheet(m.clear,f,y+.667,y+2*story-.16,u-bay*.456,u+bay*.456,.203,0,j,4,j+2);
            sheet(m.accent,f,y+.538,y+.739,u-bay*.445,u+bay*.445,.276);
          }
          if (!south && j%2===0) {
            for (const s of [-1,1]) {
              const x = s*bay*1.5;
              sheet(m.grille,f,y+.703,y+story-.19,x-.678,x+.678,.18,0,0,1,2);
            }
          }
        }
        for (let j=0; j<=count; j++) {
          const x = bay*(j-count/2);
          reveal(f,x,main,height,j%2===0 ? .49 : .293);
          if (!low && j>0 && j<count && j%2===0) {
            sheet(m.fascia,f,main,height,x-.127,x+.127,.448);
            const side = j===2 ? 1 : -1;
            const middle = x+side*.641;
            sheet(m.grille,f,main+.27,height-.072,middle-.391,middle+.391,.387,0,0,1,floors);
          }
          if (j===count) continue;
          for (let n=1; n<=3; n++) {
            const u = x+n*bay/4;
            sheet(m.trim,f,main,height,u-.049,u+.049,.141);
          }
          if (low && j%2===1) {
            const u = x+.75*bay;
            sheet(m.fascia,f,main+.076,height,u-.433,u+.433,.361,0,0,1,7);
          }
        }
      }

      // Inset roof terraces flank the lift overruns. The thin metal coping
      // wraps back into the two-storey roof screen on the tall slabs.
      slab(m.stone,walls,height-.16,height+.104);
      const crown: Plan = rect(3.84,2.62,w-3.38,d-2.47);
      const roof = height+(low?1.61:2.11);
      wrap(m.grille,crown,height+.073,roof,1,crown,1.947);
      slab(m.trim,crown,roof-.127,roof+.061);
      const x = w/2;
      plant({box,m},x,d*.49,roof+.052,w*.321,d*.357);
      for (const s of [-1,1]) {
        box(m.shade,x+s*w*.294,d*.489,roof+.284,w*.173,d*.509,.58);
        for (let j=0; j<4; j++)
          box(m.trim,x+s*w*.294,d*(.317+.113*j),roof+.631,w*.167,d*.094,.167);
        box(m.bed,x+s*w*.193,d-1.633,height+.311,w*.263,1.17,.46);
      }
    }
    return k.group();
  },
}));
