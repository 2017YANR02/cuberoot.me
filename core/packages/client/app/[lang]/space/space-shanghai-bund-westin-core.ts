import type { Plan } from './space-shanghai-block';
import { floorPitch, low, roomRow, roomY, type Westin } from './space-shanghai-bund-westin-kit';

// The north wing has a real stair connection to the furnished room. Its
// position is inferred from the two bays, without ascribing a room number
// or a public escape plan to the hotel. All dimensions are in hotel metres.
export const stairLeft=11.30, stairRight=14.78, stairSpine=(stairLeft+stairRight)/2;
export const northDoor=12.136, doorWidth=1.41;
const back=-29.3, front=-25.9, far=-31.38, near=-23.81;
export const stairCut:Plan=[[stairLeft,near],[stairRight,near],[stairRight,far],[stairLeft,far]];

// Draw treads and risers with the correct facing on both runs. The
// sloping soffit, return walls and centre spine close the underside.
function climb(k:Westin,z0:number,z1:number,bottom:number,top:number,n:number) {
  const {m}=k;
  const u=z1>z0?stairSpine+.073:stairSpine-.073;
  const v=z1>z0?stairRight:stairLeft;
  const z=(i:number)=>z0+(z1-z0)*i/n;
  const y=(i:number)=>bottom+(top-bottom)*i/n;
  for(let i=0;i<n;i++) {
    const a=z(i),b=z(i+1),h=y(i+1);
    m.ivory.quad([u,y(i),a],[u,h,a],[v,h,a],[v,y(i),a]);
    m.stone.quad([u,h,a],[u,h,b],[v,h,b],[v,h,a]);
  }
  m.ivory.quad([v,bottom-.061,z0],[v,top-.061,z1],[u,top-.061,z1],[u,bottom-.061,z0]);
  const offset=Math.sign(z1-z0)*.054;
  for(const x of [u+offset,v-offset]) {
    m.bronze.strut([x,bottom+1.067,z0],[x,top+1.067,z1],.069);
  }
}

export function northStair(k:Westin) {
  const {m,span,box}=k;
  const start=15, ceiling=roomY+2.92;
  const landing=(z0:number,z1:number,y:number)=>span(m.stone,stairLeft,stairRight,y-.156,y,z0,z1);
  const light=(z:number,y:number)=>{
    const x=z===far?stairSpine:stairSpine+.89;
    const v=z===far?z+.041:z-.045;
    const w=z===far?-.458:.458;
    m.lamp.quad([x-w,y+1.978,v],[x-w,y+2.105,v],[x+w,y+2.105,v],[x+w,y+1.978,v]);
  };
  span(m.ivory,stairLeft-.139,stairLeft,start-.12,ceiling,-34.11,-20.55);
  span(m.ivory,stairRight,stairRight+.132,start-.12,ceiling,-34.11,-20.57);
  span(m.ivory,stairSpine-.074,stairSpine+.074,start-.124,ceiling,back,front);
  span(m.ivory,stairLeft,stairRight,start,roomY,far-.097,far);
  span(m.ivory,stairLeft,stairRight,low-.14,ceiling,near,near+.114);
  span(m.ivory,stairLeft,stairRight,ceiling,ceiling+.134,-34.112,near+.063);
  // A longer first run closes the fractional height between the atrium
  // and the regular stack. All subsequent landings align with window rows.
  landing(near,-20.5,start);
  span(m.ivory,stairSpine-.068,stairSpine+.068,start,low,front,near+.067);
  span(m.ivory,stairSpine,stairRight,start,low,near,near+.087);
  box(m.lamp,northDoor,start+2.601,-22.175,.881,.043,.24);
  climb(k,near,back,start,low,16);
  for(let j=0;j<roomRow;j++) {
    const y=low+j*floorPitch, mid=y+floorPitch/2;
    landing(far,back,y);
    landing(front,near,mid);
    light(far,y);
    light(near,mid);
    climb(k,back,front,y,mid,10);
    climb(k,front,back,mid,y+floorPitch,10);
  }
  landing(-34.079,back,roomY);
  // The last landing is open to the lift lobby, with a return guard
  // protecting its unused half and a header above the room entrance.
  span(m.steel,stairSpine,stairRight,roomY,roomY+1.099,back-.087,back);
  span(m.ivory,stairLeft,northDoor-doorWidth/2,roomY,ceiling,-34.111,far);
  span(m.ivory,northDoor+doorWidth/2,stairRight,roomY,ceiling,-34.111,far);
  box(m.white,northDoor,ceiling-.045,-32.728,.849,.09,.217);
}
