import type { Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import type { huabinWalls } from './space-shanghai-huabin-homes-walls';
import { huabinProjection, huabinReturns, huabinWindowFrame } from './space-shanghai-huabin-homes-windows';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

type Finishes = Record<'clay'|'chalk'|'window'|'roof'|'shade'|'sand'|'zinc',Members>;
type Core = { base:number; top:number; floors:number; detail:boolean; level:(i:number)=>number };

// A recessed landing runs beside a narrow stair tower. Its last three
// windows are enclosed together by a pale projecting frame.
export function towerCore(m:Finishes,f:Face,w:number,index:number,key:number,
  {base,top,level,floors,detail}:Core,walls:ReturnType<typeof huabinWalls>|undefined) {
  const sign=index%2===0 ? 1 : -1;
  const clay=index===1 ? m.chalk : m.clay;
  const centre=sign*w*.185, lower=centre-w*.2825, upper=centre+w*.2825;
  const axis=sign*w*.265, end=top+1.72, front=.311;
  if (walls) {
    // The two lower windows are cut in the brick base. Higher lights
    // sit within the clay tower, with real returns around each opening.
    const lowerPanes=walls.slot(f,axis-.56,axis+.56);
    huabinReturns(clay,f,lower,upper,base,end,front);
    m.sand.quad(f(lower,base),f(upper,base),f(upper,base,front),f(lower,base,front));
    m.roof.quad(f(lower,end,front),f(upper,end,front),f(upper,end),f(lower,end));
    const crownLow=level(floors-3)+.1;
    sheet(clay,f,base,crownLow,lower,axis-.56,front);
    sheet(clay,f,base,crownLow,axis+.56,upper,front);
    const trim:Face=(u,y,d=0)=>f(u,y,front+d);
    let y=base;
    for (let k=1;k<=floors-3;k++) {
      const crown=k===floors-3, half=crown ? .74 : .56;
      const l=axis-half, r=axis+half;
      const lo=level(k)+(crown ? .1 : .97), hi=crown ? top-.28 : level(k)+2.13;
      const depth=crown ? .358 : k<6 ? .213 : front;
      if (lo<base) {
        lowerPanes.push([lo,hi]);
        sheet(m.window,f,lo,hi,l,r,0,key,k,key+2,k+1);
        continue;
      }
      sheet(clay,f,y,lo,axis-.56,axis+.56,front);
      if (crown) {
        sheet(clay,f,lo,hi,lower,l,front);
        sheet(clay,f,lo,hi,r,upper,front);
        for (const x of [l-.09,r+.09])
          huabinProjection(trim,m.chalk,m.zinc,m.sand,x-.09,x+.09,lo,hi,.217);
        huabinProjection(trim,m.chalk,m.zinc,m.sand,l-.18,r+.18,lo-.17,lo,.217);
        huabinProjection(trim,m.chalk,m.zinc,m.sand,l-.18,r+.18,hi,hi+.14,.217);
      } else if(depth<front) {
        huabinReturns(m.sand,trim,l,r,lo,hi,depth-front);
        m.zinc.quad(f(l,lo,front),f(r,lo,front),f(r,lo,depth),f(l,lo,depth));
        m.sand.quad(f(l,hi,depth),f(r,hi,depth),f(r,hi,front),f(l,hi,front));
      }
      sheet(m.window,f,lo,hi,l,r,depth,key,k,key+2,crown ? floors : k+1);
      y=hi;
    }
    sheet(clay,f,y,end,lower,upper,front);
  } else {
    for(let k=1;k<3;k++)
      huabinWindowFrame(m,f,axis-.56,axis+.56,level(k)+.97,level(k)+2.13,0,true);
  }

  const u=-sign*w*.275, span=w*.32, left=u-span/2, right=u+span/2;
  const rear=-.443, lip=.29, from=level(1), to=top-.25;
  if (walls) {
    walls.slot(f,left,right).push([from,to]);
    const divider=u+span*.13;
    sheet(m.roof,f,from,to,left,divider,rear);
    sheet(m.shade,f,from,to,divider,right,rear);
    huabinReturns(clay,f,left,right,from,to,rear);
    m.sand.quad(f(left,to,rear),f(right,to,rear),f(right,to),f(left,to));
    for(const s of [-1,1]) {
      const x=u+s*(span/2+.067);
      box(f,clay,x,(top+from)/2,.151,.134,top-from,.34);
    }
  }
  for (let k=1;k<floors;k++) {
    const y=level(k);
    if (!detail) {
      const guard=k%2===1 && !index;
      const slab=y+.185, edge=guard ? .238 : lip;
      m.chalk.quad(f(left,slab,edge),f(right,slab,edge),f(right,slab,rear),f(left,slab,rear));
      m.sand.quad(f(left,y-.086,rear),f(right,y-.086,rear),f(right,y-.086,lip),f(left,y-.086,lip));
      sheet(m.chalk,f,y-.086,guard ? y+.88 : slab,left,right,lip);
      if (guard) {
        const inside:Face=(x,y,d=0)=>f(-x,y,edge-d);
        sheet(m.chalk,inside,slab,y+.88,-right,-left,0);
        m.zinc.quad(f(left,y+.88,lip),f(right,y+.88,lip),f(right,y+.88,edge),f(left,y+.88,edge));
      }
      sheet(m.zinc,f,y+1.05,y+1.125,left,right,.321);
      for (const x of [left+.049,right-.049])
        sheet(m.zinc,f,y+.181,y+1.077,x-.024,x+.024,.287);
    } else if (k<7) {
      const rise=.62, x0=u-span*.488, x1=u+span*.459;
      m.sand.quad(f(x0,y+.108,-.211),f(x1,y+rise+.108,-.211),
        f(x1,y+rise+.267,-.211),f(x0,y+.267,-.211));
      for (let j=1;j<6;j++) {
        const x=u-span*.47+span*.94*j/6;
        sheet(m.zinc,f,y+.181,y+1.08,x-.021,x+.021,.287);
      }
    }
  }
}
