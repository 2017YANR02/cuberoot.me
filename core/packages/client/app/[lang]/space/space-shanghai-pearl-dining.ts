import { ShapeUtils, Vector2 } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { at, coreAxis, diningRoom, turn, type Dining, type Finish } from './space-shanghai-pearl-dining-kit';
import { placeTables } from './space-shanghai-pearl-dining-tables';
import { diningStair, stairOpening } from './space-shanghai-pearl-dining-stair';
import { diningCanopy } from './space-shanghai-pearl-dining-canopy';
import { fitOut } from './space-shanghai-pearl-dining-service';
import type { Vec3 } from './space-state';

const radial = (h:number) => Math.sqrt(22.5**2-(h-5.5)**2);
const bottom=radial(-.2), middle=radial(2.1), top=radial(4.4);
function glazing(k:Dining) {
  const {m,skin,ring,arc,bar}=k;
  // Exactly the two omitted 72-sided rows of the 45 m sphere. Preserve the
  // old knuckles at local tower elevations 266.8, 269.1 and 271.4 metres.
  skin(m.rose,bottom,-.2,2.1,72,false,0,turn,middle);
  skin(m.rose,middle,2.1,4.4,72,false,0,turn,top);
  const profile=[bottom,(bottom+middle)/2,middle,(middle+top)/2,top];
  for (let j=0;j<5;j++) {
    const h=j*1.15-.2, r=profile[j];
    const w=j===2?.113:.064;
    arc(m.frame,r-.172,r-.033,h-w/2,h+w/2);
    // External diffusers stay on the metal reveals, clear of eye-level sightlines.
    skin(m.led,r+.012,h-.014,h+.014);
    if(j===4)break;
    const r1=profile[j+1];
    for(let i=0;i<96;i++) {
      const a=(i+(j%2)*.5)*turn/96;
      for(const s of [-1,1])bar(m.frame,at(r-.101,a,h),at(r1-.101,a+s*turn/192,h+1.15),.086,.067);
    }
  }
  // The deep ribs are visible from the inside as well as along the skyline.
  for(let i=0;i<18;i++) {
    const a=i*turn/18;
    const mid=at(middle-.19,a,2.1);
    bar(m.frame,at(bottom-.19,a,-.12),mid,.187,.17);
    bar(m.frame,mid,at(top-.19,a,4.32),.187,.17);
  }
  skin(m.black,21.29,.015,.255,72,true);
  ring(m.frame,21.29,21.81,.255);
  ring(m.chrome,21.27,21.32,.263);
  arc(m.frame,22.16,22.405,3.82,4.385);
  skin(m.led,22.415,3.852,3.882);
}

// No slabs through the three concrete structural shafts or the capsule lift.
function pierced(k:Dining, mat:Finish, r:number, y:number, down=false) {
  const circle=(x:number,z:number,radius:number,n:number)=>Array.from({length:n},(_,i)=>
    new Vector2(x+radius*Math.cos(turn*i/n),z+radius*Math.sin(turn*i/n)));
  const edge=circle(0,0,r,72);
  const holes=[circle(0,0,3,48)];
  if(y<=0)holes.push(stairOpening());
  for(let i=0;i<3;i++) {
    const [x,,z]=at(9.1,coreAxis+i*turn/3,0);
    holes.push(circle(x,z,4.5,32));
  }
  const tris=ShapeUtils.triangulateShape(edge,holes);
  const v=[...edge,...holes.flat()].map<Vec3>(p=>[p.x,y,p.y]);
  for(const [i,j,l] of tris) {
    const a=v[i], b=v[j], c=v[l];
    const up=(b[2]-a[2])*(c[0]-a[0])>(b[0]-a[0])*(c[2]-a[2]);
    if(up!==down)k.triangle(mat,a,b,c); else k.triangle(mat,a,c,b);
  }
}

function deck(k:Dining) {
  const {m,skin,ring}=k;
  pierced(k,m.shade,21.48,-.34,true);
  pierced(k,m.marble,13.85,0);
  skin(m.shade,21.48,-.34,0);
  // The brass strips mark the two clearances of the rotating platform.
  // The scene is a static architectural snapshot of a two-hour revolution.
  ring(m.black,13.85,15.177,0);
  ring(m.chrome,15.177,15.214,0);
  ring(m.ash,15.214,15.298,0);
  ring(m.brass,15.298,15.332,0);
  ring(m.carpet,15.332,17.605,0);
  ring(m.brass,17.605,17.634,0);
  ring(m.timber,17.634,18.91,0);
  ring(m.brass,18.91,18.939,0);
  ring(m.carpet,18.939,21.127,0);
  ring(m.chrome,21.127,21.188,0);
  ring(m.black,21.188,21.48,0);
  skin(m.shade,3,-.36,4.4,48);
  pierced(k,m.shade,22.18,3.845,true);
  pierced(k,m.shade,22.18,4.36);
}

/** The window belt stays with the tower when the indoor batch is unloaded. */
export function pearlDiningShell(lots:Lot, material:MaterialFactory, _font:Font) {
  const k=diningRoom(lots,material,true);
  glazing(k);
  deck(k);
  diningStair(k);
  return k.finish();
}

/** Oriental Pearl Tower revolving buffet, elevation 267 m.
 * https://www.meet-in-shanghai.net/cn/food/oriental-pearl-revolving-restaurant-in-the-sky-105836/
 */
export function pearlDining(lots:Lot, material:MaterialFactory, _font:Font) {
  const k=diningRoom(lots,material,false);
  placeTables(k);
  fitOut(k);
  diningCanopy(k);
  return k.finish();
}
