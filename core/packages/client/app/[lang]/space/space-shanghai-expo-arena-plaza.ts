import type { Plan } from './space-shanghai-block';
import { DEG, ellipse, inSector, level, lift, mix, radial, type Arena, type Skin } from './space-shanghai-expo-arena-kit';
import { publicDeck, eventFloor, plate } from './space-shanghai-expo-arena-bowl';
import { drum, spring } from './space-shanghai-expo-arena-shell';

export const deck=(a:number)=>ellipse(a,72.5,59.4,2.36);
// The raw ground is at world y = -1. Close the apron down to it even
// in the small stretches between grass plots and existing paving.
const footing=-.35;
const verge=(a:number)=>ellipse(a,98,Math.sin(a*DEG)>0?91:81.7);
// Set the turf back where the west footpath (765656050) turns under
// the two sides of the vault. The apron stays at street level.
export function toe(a:number) {
  const r=verge(a);
  if(a>=170&&a<=190) return Math.min(r,76.57+(190-a)*.783+(190-a)**2*.028);
  if(a>=226&&a<=244) return Math.min(r,73.84+(a-226)*.582+(a-226)**2*.016);
  return r;
}
const portals=[{centre:78,width:16},{centre:208,width:18}];
const stairAngles=[54,102,250,290];

function steps(k:Arena,angle:number) {
  const {m,beam,quad}=k;
  const h=level.concourse-level.floor;
  // Three flights, separated by longer landing slabs in the green bank.
  const tread=(a:number,i:number,rise=i)=>{
    const extra=i>=24?4:i>=12?2:0;
    return radial(a,toe(a)+(deck(a)-toe(a))*(i+extra)/40,level.floor+h*rise/36);
  };
  const rail=(a:number,i:number)=>lift(tread(a,i),level.floor+h*i/36+.997);
  const left=angle-4,right=angle+4;
  for(let i=0;i<36;i++) {
    // The treads all follow the same chords as the adjoining landings.
    const da=2;
    for(let a=left;a<right;a+=da) {
      const b=a+da;
      quad(i%6===0?m.chalk:m.shade,tread(a,i),tread(a,i,i+1),tread(b,i,i+1),tread(b,i));
      quad(m.paving,tread(a,i,i+1),tread(a,i+1),tread(b,i+1),tread(b,i,i+1));
    }
  }
  for(const a of [left,angle,right]) {
    for(let i=0;i<=36;i+=3) {
      const p=tread(a,i),q=rail(a,i);
      quad(m.trim,p,q,rail(a+.068,i),tread(a+.068,i));
      if(i===36) continue;
      const r=rail(a,i+3);
      quad(m.chalk,q,r,lift(r,r[1]-.114),lift(q,q[1]-.114));
      quad(m.trim,q,rail(a+.074,i),rail(a+.074,i+3),r);
      if(a!==angle) quad(m.trim,p,tread(a,i+3),lift(tread(a,i+3),r[1]-.75),lift(p,q[1]-.75));
    }
  }
  for(const a of [left,right]) {
    for(const i of [1,13,25]) {
      const p=tread(a,i);
      beam(m.lamp,lift(p,p[1]+.21),lift(p,p[1]+.45),.097);
    }
  }
}

// The Shibo Avenue and west entrances cut all the way into the bank.
// Each has a projecting, skewed glass vault carried by comb-like ribs.
function gate(k:Arena,centre:number,width:number) {
  const {m,quad,beam,tri}=k;
  const y=level.floor,head=level.concourse-.28;
  const edge=(a:number,h:number,d=0)=>radial(a,deck(a)+d,h);
  const vault=(a:number,t:number,offset=0)=>{
    const u=(a-centre)/width, q=Math.max(0,Math.cos(Math.PI*u/2))**.73;
    const d=deck(a)+(verge(a)+2.15+3.1*q-deck(a))*t;
    const lip=y+.18+(8.35-.91*u)*q;
    return radial(a,d,level.concourse+(lip-level.concourse)*t+.44*Math.sin(Math.PI*t)*q+offset);
  };
  const lane=(a:number,t:number,h:number)=>radial(a,deck(a)+(verge(a)+6.5-deck(a))*t,h);
  for(let i=-width;i<width;i+=2) {
    const a=centre+i,b=a+2;
    const face=(mat:Skin,h1:number,h2:number,d=0)=>quad(mat,edge(a,h1,d),edge(a,h2,d),edge(b,h2,d),edge(b,h1,d));
    quad(m.paving,lane(a,1,y),lane(a,0,y),lane(b,0,y),lane(b,1,y));
    quad(m.tread,lane(a,1,footing),lane(a,1,y),lane(b,1,y),lane(b,1,footing));
    for(let j=0;j<5;j++) {
      const p=j/5,q=p+.2;
      const mat=j<2||Math.abs(i+1)>=width-4?m.teal:m.glass;
      quad(mat,vault(a,q),vault(a,p),vault(b,p),vault(b,q));
      quad(m.chalk,vault(a,p),vault(a,q),vault(a,q,-.258),vault(a,p,-.258));
      quad(m.chalk,vault(a,p,-.258),vault(a,q,-.258),vault(a+.134,q,-.258),vault(a+.134,p,-.258));
      if(j>0) quad(m.trim,vault(a,p),vault(b,p),vault(b,p,-.162),vault(a,p,-.162));
      if(j===1||j===3) quad(m.lamp,vault(a,q,-.308),vault(a,q-.022,-.308),vault(b,q-.022,-.308),vault(b,q,-.308));
    }
    quad(m.chalk,vault(a,1),vault(b,1),vault(b,1,-.32),vault(a,1,-.32));
    quad(m.ice,vault(a,1,-.321),vault(b,1,-.321),vault(b,1,-.39),vault(a,1,-.39));
    if(Math.abs(i+1)>4) face(m.glass,y,3.59);
    face(m.graphite,3.59,3.79,.032);
    if(Math.abs(i+1)<8) {
      face(m.lining,3.79,5.228,.032);
      face(m.trim,5.228,5.318,.032);
      face(m.glass,5.318,head);
      if(Math.abs(i+1)>4) {
        face(m.teal,3.878,5.108,.103);
        face(m.ice,3.997,4.033,.164);
      }
    } else face(m.glass,3.79,head);
    if(Math.abs(i+1)>4) {
      face(m.trim,1.149,1.219,.052);
      face(m.graphite,y,.343,.052);
    }
    face(m.trim,head,level.concourse);
    if(Math.abs(i)>=4) beam(m.chalk,edge(a,y),edge(a,head),.137);
    if(Math.abs(i+1)>=width-4) {
      const start=edge(a,y,.55),end=edge(b,head,.55);
      beam(m.chalk,start,end,.274);
    }
    if(Math.abs(i+1)<10) face(m.lamp,3.744,3.785,.085);
    // Ticket counters to the sides leave a wide central lane.
    if(Math.abs(i+1)>6 && Math.abs(i+1)<width-2) {
      const front=(a:number,h:number)=>edge(a,h,-4.4);
      quad(m.wall,front(a,y),front(a,1.28),front(b,1.28),front(b,y));
      quad(m.bronze,front(a,1.28),edge(a,1.28,-5.38),edge(b,1.28,-5.38),front(b,1.28));
      quad(m.lamp,front(a,3.67),front(a,3.94),front(b,3.94),front(b,3.67));
      beam(m.graphite,front(a,1.26),front(a,head),.08);
    }
  }
  for(const side of [-1,1]) {
    const a=centre+side*width,b=centre+side*(width-4);
    const start=edge(a,y),end=radial(a,verge(a)+3,y);
    quad(m.tread,lane(a,1,footing),lane(a,1,y),end,lift(end,footing));
    if(centre===208) {
      const p=vault(a,side<0?.123:.179),q=vault(a,side<0?.5:.613);
      const head=2.557;
      quad(m.shade,start,vault(a,0),p,lift(p,y));
      quad(m.shade,lift(p,head),p,q,lift(q,head));
      quad(m.shade,lift(q,y),q,vault(a,1),lift(vault(a,1),y));
      beam(m.chalk,lift(p,y),lift(p,head),.158);
      beam(m.chalk,lift(q,y),lift(q,head),.158);
      beam(m.lamp,lift(p,head),lift(q,head),.095);
    } else tri(m.shade,start,vault(a,0),vault(a,1));
    tri(m.shade,centre===208?lift(vault(a,1),y):start,vault(a,1),lane(a,1,y));
    beam(m.chalk,vault(a,1),vault(a,0),.27);
    beam(m.chalk,lane(a,.86,y),vault(b,.778),.297);
    // Backlit queue markers flank the central bank of sliding doors.
    const wing=centre+side*5.42;
    const strip=(mat:Skin,w:number,h1:number,h2:number,d:number)=>
      quad(mat,edge(wing-w,h1,d),edge(wing-w,h2,d),edge(wing+w,h2,d),edge(wing+w,h1,d));
    strip(m.lining,.754,y,3.489,.324);
    strip(m.blue,.594,.703,3.268,.375);
    strip(m.ice,.469,2.751,2.872,.429);
    for(let j=0;j<4;j++) strip(m.white,.352-j*.045,2.49-.212*j,2.542-.212*j,.427);
    const foot=edge(centre+side*4.75,y,1.1);
    beam(m.graphite,foot,lift(foot,3.45),.406);
    beam(m.ice,lift(foot,3.36),lift(foot,3.58),.452);
  }
}

function lobby(k:Arena) {
  const {m,beam,quad}=k;
  const floor=level.floor,h=level.concourse;
  const outside:Plan=[],inside:Plan=[];
  for(let a=0;a<360;a+=2) {
    const b=a+2;
    const p=(a:number,y:number,d=0)=>radial(a,drum(a)+d,y);
    const inner=(a:number,y:number,d=0)=>radial(a,ellipse(a,50.8,36.92,3.14)+d,y);
    if(!portals.some(g=>inSector(a+1,g.centre,g.width))) {
      const front=(a:number,y:number)=>radial(a,deck(a),y);
      quad(m.lining,front(a,floor),front(a,h),front(b,h),front(b,floor));
    }
    // The two entrances to the floor meet the breaks in the lower bowl.
    if(!inSector(a+1,90,6)&&!inSector(a+1,188,5)) {
      quad(m.wall,inner(a,floor),inner(a,h-.28),inner(b,h-.28),inner(b,floor));
      if(a%10===0) quad(m.lamp,inner(a,1.03,.068),inner(a,4.41,.068),inner(a+.18,4.41,.068),inner(a+.18,1.03,.068));
    }
    if(![12,54,78,102,140,180,208,250,290,324].some(t=>inSector(a+1,t,4))) {
      quad(m.glass,p(a,h),p(a,spring),p(b,spring),p(b,h));
      quad(m.graphite,p(a,h,.044),p(a,h+.102,.044),p(b,h+.102,.044),p(b,h,.044));
    }
    if(a%4===2) {
      beam(m.trim,p(a,h,-.033),p(a,spring,-.033),.094);
    }
    quad(m.trim,p(a,spring-.21,.036),p(a,spring,.036),p(b,spring,.036),p(b,spring-.21,.036));
    quad(m.lamp,p(a,spring-.072,.072),p(a,spring-.032,.072),p(b,spring-.032,.072),p(b,spring-.072,.072));
    const out=p(a,spring,-.039),inset=inner(a,spring,-.55);
    outside.push([out[0],out[2]]);
    inside.push([inset[0],inset[2]]);
    if(a%6===0&&!inSector(a,3,10)) {
      quad(m.lamp,p(a,spring-.033,-1.33),p(a,spring-.033,-1.52),p(b,spring-.033,-1.52),p(b,spring-.033,-1.33));
    }
    if(a%10===0 && ![0,80,90,190,210].includes(a)) {
      const front=(t:number,r:number)=>p(a,t,r);
      beam(m.trim,front(floor,1.8),front(h-.28,2.27),.58,.62);
    }
    if(a%10===4) quad(m.white,p(a,h-.32,2.8),p(a,h-.32,.23),p(a+.18,h-.32,.23),p(a+.18,h-.32,2.8));
  }
  // A real stair cutout keeps the roof void hidden at the east entrance.
  plate(k,outside,spring,m.graphite,inside,true,[[53.07,1.43],[55.93,1.43],[55.93,9.7],[53.07,9.7]]);
  const mid=(h+spring)/2;
  for(const x of [53.03,55.97]) k.box(m.lining,x,mid,5.565,.08,spring-h,8.27);
  k.box(m.lining,54.5,mid,1.39,2.99,spring-h,.08);
  k.box(m.lining,54.5,spring-.41,9.74,3.02,.82,.115);
  k.box(m.ice,54.5,spring-.797,9.8,2.834,.039,.03);
}

export function arenaPlaza(k:Arena) {
  const {m,quad,beam}=k;
  const y=level.concourse;
  const outline:Plan=[];
  for(let a=0;a<360;a+=2) {
    const b=a+2,p=radial(a,deck(a),y),q=radial(b,deck(b),y);
    outline.push([p[0],p[2]]);
    if(portals.some(g=>inSector(a+1,g.centre,g.width))) continue;
    const a0=radial(a,toe(a),level.floor),b0=radial(b,toe(b),level.floor);
    const apron=radial(a,verge(a)+3,level.floor),edge=radial(b,verge(b)+3,level.floor);
    quad(m.paving,apron,a0,b0,edge);
    quad(m.tread,lift(apron,footing),apron,edge,lift(edge,footing));
    if(stairAngles.some(t=>inSector(a+1,t,4))) continue;
    quad(m.grass,a0,p,q,b0);
    const middle=mix(p,q,.5);
    if(a%12===6 && !inSector(a,237,13)) {
      const up=lift(middle,y+3.04);
      beam(m.trim,middle,up,.079);
      for(const phi of [-1,1]) {
        const flare=radial(a+1+phi*.56,deck(a+1),y+3.23);
        beam(m.chalk,up,flare,.093);
        beam(m.lamp,flare,lift(flare,y+3.13),.211);
      }
    }
  }
  for(const t of stairAngles) steps(k,t);
  for(const p of portals) gate(k,p.centre,p.width);
  publicDeck(k,outline);
  eventFloor(k,outline);
  lobby(k);
}
