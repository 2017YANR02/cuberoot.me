import type { hotelKit } from './space-shanghai-banks31-nanmatou-hotel-kit';
import type { RiverLot } from './space-shanghai-banks31-nanmatou-kit';
import { length, panel, type Face, type Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

const ground=4.614;
const step=3.366;
export const runmaoEaves=ground+5*step;
type Openings=ReturnType<typeof hotelKit>;

export function cornerFronts(k:RiverLot,kit:Openings,walls:Plan) {
  const {m,g,face}=k,{stone,bay,roundHead,dormer,railing}=kit;
  const counts=[0,2,2,3,3,8,4,1,1,1,1,1,5];
  for (let i=0;i<walls.length;i++) {
    const a=walls[i],b=walls[(i+1)%walls.length],f=face(...a,...b),w=length(a,b);
    const box=(mat:Members,x:number,h:number,out:number,span:number,rise:number,depth:number)=>
      panel(g,f,[span,rise,depth],[x,h,out],mat.material);
    if (!i) {
      courtStair(k,kit,f,w);
      continue;
    }
    const n=counts[i],pitch=w/n,corner=i>=7&&i<=11;
    const wide=pitch>3.085;
    // The inner faces flank the service court, with the main glass
    // lobby in the short chamfer and windows along the outer wings.
    const entrance=i===9;
    for (let j=0;j<n;j++) {
      const x=pitch*(j+.5-n/2),span=Math.min(2.133,pitch*.615);
      if (entrance) {
        const wide=w-.617;
        box(m.accent,0,2.133,.089,wide,3.919,.207);
        sheet(m.clear,f,.224,3.911,-wide/2+.071,wide/2-.071,.214,0,0,4,1);
        for (let s=-1;s<=1;s++) box(m.fascia,.261*wide*s,2.087,.246,.047,3.712,.068);
        for (const side of [-1,1]) {
          box(m.trim,side*.123,1.297,.315,.053,1.342,.061);
          box(m.glow,side*(wide*.5+.145),2.237,.261,.141,.456,.097);
        }
        box(m.accent,0,4.083,.298,w+.092,.273,.706);
        box(m.glow,0,3.938,.531,wide+.458,.052,.073);
        box(stone,0,.157,.277,wide+.047,.114,.574);
      } else {
        const gallery=corner||i===5||i===6||i===12;
        if (gallery) {
          const r=Math.min(1.141,pitch*.362);
          bay(f,x,.393,2*r,2.188,.031);
          roundHead(f,x,2.579,r,.041);
        } else bay(f,x,.86,span,2.656,0,3);
      }
      for (let t=0;t<5;t++) {
        const low=ground+t*step,u=low+.495;
        const bal=corner&&wide&&t<4&&(i===8||i===10);
        const h=bal?2.623:2.124;
        const y=bal?low+.181:u;
        bay(f,x,y,span,h,0,wide?3:2);
        if (bal) railing(f,x,low+.096,span+.234,.587);
        else if (t===4&&corner) roundHead(f,x,y+h-.048,span*.391);
        if ((t*3+j+i)%7===2)
          sheet(m.glow,f,y+h-.226,y+h-.116,x-span*.441,x+span*.441,.14);
        if (t===0&&wide) box(stone,x,low+2.826,.166,span+.466,.136,.284);
      }
      if ((i===5||i===6||i===12)&&pitch>2.781)
        dormer(f,x,runmaoEaves+.033,-.282,2.056,1.519);
      if (j&&wide&&j%2===1) {
        const centre=x-.5*pitch;
        box(stone,centre,ground+8.066,.123,.37,16.077,.347);
        box(m.fascia,centre,ground+.27,.174,.527,.339,.351);
        box(m.fascia,centre,runmaoEaves-1.019,.188,.562,.224,.374);
      }
      if (wide&&!corner&&j%3===1) {
        box(m.accent,x-pitch*.469,2.874,.183,.19,.618,.214);
        box(m.glow,x-pitch*.469,2.862,.273,.149,.392,.165);
      }
    }
    if (corner||i===12||i===5||i===6) {
      box(stone,-w/2+.153,12.702,.129,.287,16.095,.332);
      box(m.fascia,-w/2+.153,5.132,.203,.465,.29,.363);
    }
  }
}

// The west side of the 2019 village-gate photo shows the grey escape
// stair in front of the red-brown return. Set the whole flight into the
// recess in this short elevation, above the retained base perimeter.
function courtStair(k:RiverLot,kit:Openings,f:Face,w:number) {
  const {g,m}=k;
  const panelAt=(mat:Members,x:number,h:number,d:number,span:number,rise:number,depth:number)=>
    panel(g,f,[span,rise,depth],[x,h,d],mat.material);
  const rail=(a:number,y:number,b:number,t:number,out:number,diameter:number)=>
    m.trim.strut(f(a,y,out),f(b,t,out),diameter);
  for (const u of [-3.938,3.938]) {
    panelAt(m.trim,u,10.89,1.567,.163,21.388,.159);
    panelAt(m.trim,u,10.89,.259,.142,21.388,.141);
  }
  const levels=[.224,...Array.from({length:5},(_,i)=>ground+step*i+.117)];
  for (const [j,y] of levels.entries()) {
    const sign=j%2?-1:1,x=-3.379*sign;
    kit.bay(f,x,y+.061,1.282,2.413,.028);
    kit.bay(f,-x,y+.581,1.487,1.897,.028);
    panelAt(m.trim,x,y-.083,.868,1.836,.162,1.673);
    panelAt(m.accent,x,y+.487,1.694,1.823,1.028,.063);
    panelAt(m.trim,x,y+.981,1.723,1.896,.079,.071);
    if (j===levels.length-1) break;
    const high=levels[j+1],n=j?20:16;
    for (let i=0;i<n;i++) {
      const t=(i+.5)/n,u=sign*4.933*(t-.5);
      panelAt(m.trim,u,y+(high-y)*(i+1)/n,.923,4.961/n,.094,1.296);
    }
    for (const d of [.289,1.548]) {
      const a=-2.476*sign,b=-a;
      rail(a,y-.07,b,high-.07,d,.182);
      rail(a,y+1.027,b,high+1.027,d,.072);
      rail(a,y+.623,b,high+.623,d,.036);
      // The upper landing post already starts the next flight.
      for (let i=j?1:0;i<=6;i++) {
        const t=i/6,u=a+(b-a)*t,h=y+(high-y)*t;
        rail(u,h,u,h+1.016,d,.047);
      }
    }
  }
  panelAt(m.fascia,0,runmaoEaves-.343,.928,w-.716,.206,1.867);
}
