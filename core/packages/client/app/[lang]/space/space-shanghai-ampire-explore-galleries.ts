import { localFace, type Face, type Point } from './space-shanghai-block';
import { entrance, gallery, eastWall, firstSill, firstHead, front, pi, roundDepth, sides, type AmpireRoom } from './space-shanghai-ampire-explore-kit';
import { wingBack, wingEnd, wingStart } from './space-shanghai-ampire-explore-hall';
import { bevel, doorway, swingDoor } from './space-shanghai-ampire-explore-joinery';

const back=-7.757, length=eastWall-back, centre=(eastWall+back)/2;
const span=wingEnd-wingStart;
const bays=[3.525,6.681,9.837];
const second=[3.548,6.681,9.812];

// Leave the existing awnings, transoms and copper stops in the host.
// Only the original imitation display panes become clear, one per opening.
function windows(k:AmpireRoom,s:number,base:number) {
  const {box,m,flat}=k;
  const ground=base===entrance, wall=ground && s>0?m.linen:m.plaster;
  const sill=ground?firstSill:5.696, cap=ground?firstHead:8.188;
  const edges=ground?bays:second;
  const depth=.21, z=eastWall+depth/2;
  const x=s*(wingEnd+wingStart)/2;
  box(wall,x,(base+sill)/2,z,span,sill-base,depth);
  box(wall,x,(cap+base+4.116)/2,z,span,base+4.116-cap,depth);
  let previous=wingStart;
  for(const [i,u] of edges.entries()) {
    const middle=i===1;
    const w=ground?1.512:middle?1.89:1.571;
    const left=u-w/2;
    const arched=!ground&&!middle;
    const top=ground?firstHead:arched?7.944:7.866, h=top-sill;
    box(wall,s*(left+previous)/2,(sill+cap)/2,z,left-previous,cap-sill,depth);
    previous=u+w/2;
    if(ground) {
      flat(front,m.glass,s*u,2.598,-.355,1.549,2.557);
      const drop=s>0?[.43,.212,.744][i]:[.167,.305,.113][i];
      box(m.dark,s*u,top-.044,eastWall+.039,w-.033,.084,.076);
      box(m.leather,s*u,top-drop/2,eastWall+.05,w-.077,drop,.017);
      box(m.ink,s*u,top-drop,eastWall+.038,w-.064,.023,.044);
    } else {
      const height=h+(arched?.164:0);
      flat(front,m.glass,s*u,sill+height/2,middle?-.356:-.267,w+.036,height+.038);
      if (arched) {
        // Twelve segments share the spring points of the old brickwork.
        // Keep the arc clear right back to the internal window reveal.
        const r=(w*w/4+.164**2)/.328;
        const angle=Math.asin(w/(2*r));
        const arc=(d:number):Point[]=>Array.from({length:13},(_,j)=>{
          const a=angle*(j/6-1);
          return [s*u+(r+d)*Math.sin(a),top+.164-r+(r+d)*Math.cos(a)];
        });
        k.skin(front,wall,[...arc(0),[s*u+w/2,cap],[s*u-w/2,cap]],eastWall,.299);
        k.skin(front,m.chalk,[...arc(-.058),...arc(.036).reverse()],eastWall-.076,.091);
        for (const t of sides) box(m.plaster,s*u+t*(w/2+.036),sill+h/2,-.301,.072,h,.089);
        box(m.plaster,s*u,sill-.037,-.301,w,.074,.089);
      } else box(wall,s*u,(top+cap)/2,z,w,cap-top,depth);
    }
    // Pale internal lining sits behind the historical dark sashes. The
    // central hinge rail remains level with the neighbouring sash transom.
    for(const t of sides) {
      box(m.chalk,s*u+t*(w/2-.021),(sill+top)/2,eastWall-.017,.101,h+.114,.114);
      if (t<0||!arched) box(m.chalk,s*u,(sill+top+t*h)/2,eastWall-.022,w+.173,.086,.13);
    }
    box(m.chalk,s*u,sill-.022,eastWall-.016,w+.202,.06,.288);
    if (!ground) {
      box(m.plaster,s*u,sill+h/2,eastWall+.14,.061,h,.084);
      box(m.chalk,s*u,top-.51,eastWall+.14,w,.057,.076);
    }
  }
  box(wall,s*(previous+wingEnd)/2,(sill+cap)/2,z,wingEnd-previous,cap-sill,depth);
  if (!ground) {
    box(m.linen,x,base+.319,eastWall-.103,span-.195,.638,.211);
    box(m.chalk,x,base+.665,eastWall-.094,span-.168,.057,.272);
    for(let i=1;i<6;i++)
      box(m.plaster,s*(wingStart+span*i/6),base+.307,eastWall-.213,.011,.597,.012);
  }
}

// Paired recessed tracks in the three coffered bays. The narrow dark
// borders, white side light and rectangular plaster beams follow the
// designer's photographs of the reception and the upstairs gallery.
function ceiling(k:AmpireRoom,s:number,y:number) {
  const {box,m,part,bounce}=k;
  const h=y+4.085, middle=s*(wingEnd+wingStart)/2;
  const down:Face=(x,z,d=0)=>[x,h-d,z];
  box(m.plaster,middle,h+.031,centre,span,.063,length+.093);
  for (const v of [5.106,8.257]) {
    box(m.chalk,v*s,h-.138,centre,.327,.292,length+.019);
    box(m.plaster,v*s,h-.255,centre,.433,.053,length-.031);
    for(let i=0;i<7;i++)
      part(down,m.linen,v*s,centre+(i-3)*.979,.286,.239,.841,.012);
  }
  for(const v of bays) {
    const x=s*v;
    bevel(k,down,m.chalk,x,centre,.002,2.71,length-.518,.14,.114);
    bevel(k,down,m.warm,x,centre,.008,2.361,length-.869,.082,.016);
    for(const t of sides) {
      part(down,m.grit,x+.609*t,centre,.026,.142,length-1.595,.043);
      part(down,m.grit,x,centre+t*(length-1.737)/2,.026,1.076,.142,.043);
      for(const d of [-1,1]) {
        const z=centre+d*1.814;
        part(down,m.ink,x+.609*t,z,.06,.111,.16,.032);
        part(down,m.glow,x+.609*t,z,.084,.086,.102,.019);
      }
      bounce(x,h-.184,centre+t*1.86,.685,3.45);
    }
  }
  for(const t of sides) {
    const z=t>0?eastWall:back;
    box(m.chalk,middle,h-.151,z-t*.036,span,.292,.078);
    box(m.chalk,middle,h-.332,z-t*.069,span,.064,.146);
    for(let i=0;i<27;i++) box(m.plaster,s*(wingStart+.183+i*.358),h-.242,z-t*.108,.097,.072,.063);
  }
}

function suite(k:AmpireRoom,s:number,y:number,round:boolean) {
  const {box,m,part}=k;
  const ground=y===entrance, wall=ground && s>0?m.linen:m.plaster;
  const x=s*(wingEnd+wingStart)/2,h=4.101;
  const thickness=ground?.242:.033;
  box(m.oak,x,y-thickness/2,(wingBack-.421)/2,span,thickness,-.421-wingBack);
  box(wall,x,y+h/2,back-.061,span,h,.124);
  box(m.chalk,x,y+.126,back+.034,span,.245,.078);
  for (const t of sides) {
    const u=s*(t>0?wingEnd:wingStart);
    for (const z of [eastWall-.07,back+.079]) box(m.chalk,u-s*.053*t,y+h/2,z,.129,h,.166);
  }
  const f=localFace(s*wingEnd,roundDepth,s*pi/2);
  const limits=[s*(eastWall-roundDepth),s*(back-roundDepth)].sort((a,b)=>a-b);
  if (round) {
    doorway(k,f,y,h,limits[0],limits[1],1.568,.083,wall);
    swingDoor(k,f,y,1.568,true);
    for (const [a,b] of [[limits[0],-.784],[.784,limits[1]]])
      part(f,m.chalk,(a+b)/2,y+.12,.069,b-a,.245,.065);
  } else {
    box(wall,s*wingEnd,y+h/2,centre,.082,h,length);
    box(m.chalk,s*(wingEnd-.069),y+.118,centre,.059,.237,length);
  }
  for (const t of sides) {
    const v=t>0?wingEnd:wingStart;
    box(m.chalk,s*(v-t*.062),y+h-.174,centre,.138,.279,length);
    box(m.chalk,s*(v-t*.089),y+h-.314,centre,.186,.055,length);
  }
  ceiling(k,s,y);
  windows(k,s,y);
}

export function galleries(k:AmpireRoom) {
  for (const s of sides) {
    suite(k,s,entrance,true);
    suite(k,s,gallery,s>0);
  }
}
