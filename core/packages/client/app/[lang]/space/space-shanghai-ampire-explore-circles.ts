import * as THREE from 'three';
import { localFace, ribbon, type Plan, type Point } from './space-shanghai-block';
import { entrance, gallery, pi, roundCentre, roundDepth, sides, type AmpireRoom } from './space-shanghai-ampire-explore-kit';
import { wingEnd } from './space-shanghai-ampire-explore-hall';
import type { Vec3 } from './space-state';

const radius=2.638, doorWidth=1.568;
const halfDoor=Math.asin(doorWidth/(2*radius));
const mid=roundDepth;
const bayRadius=3.241*Math.cos(.243);

// Architectural photographs show a round library, a round study and an
// upper salon. Their curved plasterwork sits inside the octagonal fabric,
// with a deep cased opening to the straight rooms on the east front.
export const towardCentre=(cx:number,a:number,r:number) =>
  localFace(cx+r*Math.sin(a),mid+r*Math.cos(a),pi-a);

function cove(k:AmpireRoom,cx:number,y:number) {
  const {m,turn,rod,part,g,bounce,cylinder}=k;
  const h=y+4.063;
  cylinder(m.plaster,cx,h+.047,mid,2.69,.094,36);
  // Stepped plaster cornice, shallow ceiling rose and eight radiating ribs.
  turn(m.chalk,cx,h,mid,[[2.371,.002],[2.394,-.045],[2.482,-.104],[2.49,-.241],
    [2.536,-.262],[2.535,-.334],[2.637,-.354]],36);
  g.add(new THREE.TorusGeometry(.935,.039,5,24).rotateX(pi/2),m.chalk,[cx,h-.026,mid]);
  cylinder(m.chalk,cx,h-.045,mid,.208,.089,18);
  for(let j=0;j<8;j++) {
    const a=j*pi/4;
    rod(m.chalk,[cx+.173*Math.sin(a),h-.037,mid+.173*Math.cos(a)],
      [cx+.907*Math.sin(a),h-.037,mid+.907*Math.cos(a)],.074);
  }
  const low=h-.519,r=1.875;
  turn(m.ink,cx,low,mid,[[r-.044,0],[r+.05,0],[r+.05,.048],[r-.044,.048],[r-.044,0]],36);
  for(let j=0;j<12;j++) {
    const a=j*pi/6;
    const f=towardCentre(cx,a,r);
    part(f,m.ink,0,low+.105,0,.281,.139,.044);
    part(f,m.glow,0,low-.005,0,.082,.013,.064);
    if(j%3===0) {
      rod(m.ink,f(0,low+.147,0),f(0,h,0),.011);
      const [x,,z]=f(0,0,-.112);
      bounce(x,low-.077,z,.841,2.782);
    }
  }
}

function circularInterior(k:AmpireRoom,s:number,y:number) {
  const {m,g,part,box,flat}=k;
  const ground=y===entrance;
  const cx=s*roundCentre,window=s*.016,door=s>0?3*pi/2:pi/2;
  const h=y+4.088,half=Math.asin((ground?.617:.522)/radius);
  const on=(a:number):Point=>[cx+radius*Math.sin(a),mid+radius*Math.cos(a)];
  const arc=(a:number,b:number):Plan=>{
    const n=Math.ceil((b-a)*6.65);
    return Array.from({length:n+1},(_,i)=>on(a+(b-a)*i/n));
  };
  const draw=(p:Plan,lo:number,hi:number,mat:THREE.Material,r=0)=>{
    const line=(level:number):Vec3[]=>p.map(([x,z])=>[x+(x-cx)*r,level,z+(z-mid)*r]);
    ribbon(g,line(lo),line(hi),mat);
  };
  const a=arc(window+half,door-halfDoor),b=arc(door+halfDoor,window-half+2*pi);
  const rim=[...a,...b];
  const floor=ground?.205:.21;
  g.extrude({points:rim},y-floor,floor,m.oak);
  for(const side of [a,b]) {
    draw(side,y,h,m.plaster);
    draw(side,y,y+.173,m.chalk,-.012);
    draw(side,h-.411,h-.393,m.linen,-.001);
  }

  // Use chords for the two openings. Their endpoints are also vertices
  // on the floor polygon, so the passage and the parquet meet edge to edge.
  const doorCut=[a[a.length-1],b[0]];
  draw(doorCut,y+3.198,h,m.plaster);
  const limit=Math.abs(doorCut[0][0]),w=limit-wingEnd,at=s*(limit+wingEnd)/2;
  box(m.oak,at,y-.063,mid,w,.126,doorWidth);
  box(m.chalk,at,y+3.205,mid,w,.067,doorWidth+.136);
  for(const d of sides) {
    box(m.chalk,at,y+1.602,mid+d*(doorWidth/2-.036),w,.084+3.12,.073);
    box(m.chalk,s*(limit+.036),y+1.633,mid+d*(doorWidth/2+.012),.084,3.268,.119);
  }
  box(m.chalk,s*(limit+.041),y+3.234,mid,.093,.149,doorWidth+.146);

  const windowCut=[b[b.length-1],a[0]];
  const sill=ground?1.383:5.705, top=ground?3.83:7.819;
  draw(windowCut,y,sill,m.plaster);
  draw(windowCut,top,h,m.plaster);
  const glassWidth=ground?1.361:1.211;
  const glassH=ground?2.553:2.152;
  const d=ground?.366:.354;
  const face=localFace(cx+bayRadius*Math.sin(window),mid+bayRadius*Math.cos(window),-window);
  flat(face,m.glass,0,ground?2.623:6.762,-d,glassWidth,glassH);
  const inner=bayRadius-radius*Math.cos(half),t=inner-d;
  for(const sign of sides) {
    part(face,m.chalk,sign*(glassWidth/2-.059),(top+sill)/2,-(inner+d)/2,.108,top-sill+.084,t+.075);
    part(face,m.chalk,0,sign>0?top:sill,-(inner+d)/2,glassWidth+.101,.067,t+.107);
  }
  cove(k,cx,y);
}

export function circles(k:AmpireRoom) {
  for (const s of sides) circularInterior(k,s,entrance);
  circularInterior(k,1,gallery);
}
