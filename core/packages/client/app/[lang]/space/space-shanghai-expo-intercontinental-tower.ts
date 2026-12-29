import { Mesh } from 'three';
import { length, localFace, planPoint, type Face } from './space-shanghai-block';
import { bearing, both, frame, guestBase, guestBay, head, hotelTowerKit, pitch, seq, TAU, type Hotel } from './space-shanghai-expo-intercontinental-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const roof=guestBase+21*pitch;
const channel=102.06;
const wingLip=103.22;
const riverBays=[10,5,0,0,4,7,2];
const glazingBar={width:.058,out:.042,depth:.121};
const floorBand={drop:.042,height:.115};
const gardenSlots=(north:boolean,span:number)=>north
  ? [[1.4,3.33,2],[6.7,span-3.65,5]]
  : [[2.48,5.08,2],[23.08,25.62,2]];
function gardenOpening(a:number,b:number,count:number,i:number) {
  const step=(b-a)/count,trim=step>2?.59:.19,x=a+i*step;
  return {x,end:i===count-1?x+step:x+step-trim,next:x+step,wide:step>2};
}
const viewingPane=(edge:number,i:number,j:number)=>edge===5&&i===guestBay&&j===12;
const leftHung=(i:number,j:number)=>(j+i)%2===0;

// The enamel wind screen stands above the occupied roof. Two heights
// follow the north elevation and the arrival view, not extra room floors.
export function expoTower(h:Hotel) {
  const {m,tower,box,pane,slab,deck,N,W,n,bar}=h;
  slab(tower,guestBase-.67,.659,m.storm);
  slab(tower,roof-.026,.21,m.storm);
  for(let edge=0;edge<tower.length;edge++){
    const a=tower[(edge+1)%tower.length],b=tower[edge];
    const span=length(a,b),f=localFace(...a,bearing(a,b));
    if(edge===2||edge===3){
      gardenSide(h,f,span,edge===2);
    } else {
      riverSide(h,f,span,edge,riverBays[edge]);
    }
    const high=edge<3||edge===6?head:wingLip;
    const count=Math.ceil(span/2.1);
    pane(f,0,span,channel,high-.06,-.16,m.storm);
    pane(f,span,0,channel-.06,high-.13,-.37,m.zinc);
    for(const i of seq(count)) {
      const start=span*i/count;
      const lift=(i%4===1)?.045:.024;
      box(f,start+.04,(high+channel)/2,-.09,.08,high-channel,.16,m.zinc,'y');
      pane(f,start+.07,span*(i+1)/count,channel+.06,high-.56,-.115+lift,m.bay,90+i+edge*37,44,1,.58);
    }
    box(f,span-.04,(high+channel)/2,-.09,.08,high-channel,.16,m.zinc,'y');
    box(f,span/2,high-.081,-.185,span,.162,.43,m.chrome);
    box(f,span/2,high-.28,-.04,span,.06,.05,m.zinc,'x');
    if(edge===0||edge===2) signature(h,f,span);
  }
  // A step between the two parapets closes the high roof in the fold.
  const x0=planPoint(N,0,7.18),x1=tower[3];
  const closure=localFace(...x1,bearing(x1,x0));
  box(closure,length(x0,x1)/2,(head+wingLip)/2,0,length(x0,x1),head-wingLip,.23,m.storm);
  deck(N,.14,n-.14,.15,22.17,head-1.65,m.zinc);
  const wing=[tower[6],tower[5],tower[4],tower[3]];
  slab(wing,wingLip-1.188,.158,m.zinc);

  // Set back penthouses, metal grilles and a lower louvred plant screen
  // are visible from the air without obstructing the guest-room glazing.
  for(const [x,z,w,d,up] of [[9.8,11.89,10.7,5.56,1.31],[29.3,7.92,16.46,6.12,.84]]) {
    box(N,x,head-1.66+up/2,z,w,up,d,m.storm);
    box(N,x,head-1.62+up,z,w+.14,.1,d+.14,m.zinc);
    for(const j of seq(9)) {
      box(N,x,head-1.526+up,z-d*.39+j*d*.096,w-.33,.085,.128,m.storm);
    }
  }
  box(W,16.22,wingLip-.69,-8.41,19.21,.684,6.21,m.storm);
  for(const i of seq(7)){
    bar(W(6.7,wingLip-.24,-10.96+i*.855),W(25.74,wingLip-.24,-10.96+i*.855),.16,m.chrome);
  }
}

function riverSide(h:Hotel,f:Face,span:number,edge:number,bays:number) {
  const {m,pane,box}=h;
  const w=span/bays;
  for(let j=0;j<21;j++){
    const y=guestBase+j*pitch;
    for(let i=0;i<bays;i++){
      const x=i*w;
      if(viewingPane(edge,i,j)) {
        pane(f,x,x+w,y+.052,y+2.879,.004,m.clear);
        pane(f,x,x+w,y-.02,y+.052,0,m.storm);
        pane(f,x,x+w,y+2.879,y+pitch-.09,0,m.storm);
      } else {
        pane(f,x,x+w,y-.02,y+2.915,0,m.skin,i+18*edge,j);
        pane(f,x,x+w,y+2.915,y+pitch-.09,0,m.storm);
      }
      // Alternating side hung lights make the staggered narrow lines in
      // the end elevation. Keep the projecting sill off the real aperture.
      const left=leftHung(i,j);
      const a=left?x+.087:x+w*.752, b=left?x+w*.248:x+w-.087;
      const tilt=.047+.048*((11*i+7*j+edge)%5===1?1:0);
      pane(f,a,b,y+1.034,y+1.107,tilt,m.night);
      if((i+2*j)%4===1) {
        h.batch(m.zinc).quad(f(a,y+1.105,tilt),f(b,y+1.105,tilt),f(b,y+1.179,.004),f(a,y+1.179,.004));
      }
    }
    const yBand=y+pitch-floorBand.drop;
    box(f,span/2,yBand,.014,span,floorBand.height,.159,m.zinc,'x');
    pane(f,0,span,y+2.77,y+2.866,.013,m.zinc);
  }
  for(let i=0;i<=4*bays;i++){
    const thick=i%4===0;
    const u=i*w/4;
    box(f,u,(roof+guestBase)/2,glazingBar.out,thick?.136:glazingBar.width,roof-guestBase,glazingBar.depth,thick?m.storm:m.zinc,'y');
    if(thick && i && i<4*bays){
      pane(f,u-.04,u+.04,guestBase+.05,roof,.108,m.zinc);
    }
  }

  // Above the room stack, the ten vertical openings on the north face
  // are recessed. On the glazed end they form a flush two-storey veil.
  const topDepth=edge===0 ? 1.42 : .13;
  pane(f,0,span,roof,channel,-topDepth,m.storm);
  pane(f,span,0,roof+.02,channel,-topDepth-.054,m.zinc);
  for(const i of seq(bays)) {
    const x=i*w;
    if(edge===0){
      box(f,x+.225,(roof+channel)/2,-.658,.45,channel-roof,1.61,m.stone,'y');
      box(f,x+.225,roof+.05,.16,.332,.096,.051,m.gold);
      box(f,x+w*.5,roof+3.54,-1.28,w-.47,.123,.14,m.zinc);
      pane(f,x+.41,x+w,roof+.09,channel-.61,-1.39,m.bay,i,38,1,2);
    } else {
      pane(f,x,x+w,roof+.09,channel-.076,-.103,m.bay,i+edge*11,32,1,2);
      for(const t of [0,.25,.5,.75]) box(f,x+t*w,(channel+roof)/2,-.016,.073,channel-roof,.19,m.zinc,'y');
    }
  }
  if(edge===0) {
    box(f,span-.225,(roof+channel)/2,-.68,.45,channel-roof,1.59,m.stone,'y');
    box(f,span/2,channel-.328,-.55,span,.684,1.68,m.stone);
  } else {
    box(f,span/2,roof+3.57,-.029,span,.161,.14,m.zinc,'x');
    box(f,span/2,channel-.043,-.044,span,.092,.145,m.zinc,'x');
  }
  if(edge===6){
    box(f,1.46,(channel+guestBase)/2,.173,2.91,channel-guestBase,.82,m.stone);
  }
}

function gardenSide(h:Hotel,f:Face,span:number,north:boolean) {
  const {m,pane,box}=h;
  const lower=guestBase-.16,top=channel;
  const pier=(a:number,b:number,d=.51)=>{
    box(f,(a+b)/2,(lower+top)/2,-d*.51,b-a,top-lower,d,m.stone,'y');
    box(f,(a+b)/2,lower+.71,.01,b-a-.046,.043,.035,m.brass,'x');
    // Deep jamb shadow lines, movement joints on the blank service wall,
    // and a drip at each slab align the recessed panes with the stone.
    for(const u of [a+.031,b-.031]){
      pane(f,u-.014,u+.014,lower+.812,top-.038,.004,m.taupe);
    }
    if(b-a>2.4) {
      for(const j of seq(22)){
        const base=guestBase+(j+1)*pitch;
        pane(f,a+.021,b-.021,base-.026,base+.017,.009,m.taupe);
      }
      const panels=Math.ceil((b-a)/2.09);
      for(let i=1;i<panels;i++){
        const x=a+(b-a)*i/panels;
        pane(f,x-.01,x+.01,lower+.876,top-.016,.007,m.taupe);
      }
    }
  };
  // Five deeply inset guest-room strips in a pale stone frame above
  // the banquet podium. The rear of the oblique wing contains services.
  const slots=gardenSlots(north,span);
  let last=0;
  for(const [a,b,count] of slots){
    pier(last,a);
    for(const i of seq(count)){
      const {x,end,next,wide}=gardenOpening(a,b,count,i);
      if(i<count-1) pier(end,next,.93);
      for(const j of seq(21)) {
        const y=guestBase+j*pitch;
        pane(f,x,end,y,y+2.812,-.392,m.skin,47+i,j+2);
        pane(f,x,end,y+2.812,y+pitch,-.387,m.storm);
        pane(f,x,end,y+2.733,y+2.818,-.335,m.zinc);
      }
      box(f,(x+end)*.5,(top+guestBase)*.5,-.322,.075,top-guestBase,.145,m.night,'y');
      if(wide) {
        for(const r of [.225,.775]) box(f,x+r*(end-x),(top+guestBase)/2,-.31,.067,top-guestBase,.168,m.zinc,'y');
      }
      pane(f,x,end,roof,channel-.65,-.441,m.storm);
      box(f,(x+end)/2,channel-.326,-.214,end-x,.682,.491,m.stone);
    }
    last=b;
  }
  pier(last,span);
  box(f,span/2,guestBase-.071,-.225,span,.18,.504,m.zinc);
}

function signature(h:Hotel,f:Face,span:number) {
  const {label,m,batch}=h;
  const x=span*.5-12.05,y=104.28;
  label(f,'INTERCONTINENTAL',[span*.5+1.23,y,.174],22.8,2.02,m.glow,.128);
  // Pointed oval sign with two independent brushed edges and an inset I.
  for(const side of both){
    const a=frame(f,x,0);
    for(let i=0;i<20;i++){
      const t=i*TAU/20,v=(i+1)*TAU/20;
      const edge=(angle:number,delta:number)=>a((1.26+delta)*Math.cos(angle),y+(1.81+delta)*Math.sin(angle),.197+side*.015);
      batch(side<0?m.brass:m.glow).quad(edge(t,.14*side),edge(t,.147*side+.087),edge(v,.147*side+.087),edge(v,.14*side));
    }
  }
  label(f,'I',[x,y,.2],1.23,2.04,m.glow,.15);
}

// The west end has a staggered black profile at the hinged lights. Over
// the garden the narrow windows sit in pairs, with a limestone band at
// every other slab. Use the same room address as the glass on each return.
// https://digital.ihg.com/is/image/ihg/intercontinental-shanghai-4070551615-4x3
type TowerShell=ReturnType<typeof hotelTowerKit>;
function gardenReturns(h:TowerShell,f:Face,span:number,north:boolean) {
  const {m,batch,pane,deck}=h;
  for(const [a,b,count] of gardenSlots(north,span)) {
    for(const i of seq(count)){
      const {x,end,wide}=gardenOpening(a,b,count,i);
      for(let j=0;j<21;j++){
        const y=guestBase+j*pitch;
        if(!wide) {
          if(j%2||j===20) continue;
          const low=y+2.84,high=y+pitch-.023;
          // Recess the stone slightly from the piers. The middle bar
          // of the window passes behind the two folded edges.
          deck(f,x,end,-.033,-.228,low,m.stone);
          pane(f,x,end,low,high,-.033,m.stone);
          deck(f,x,end,-.228,-.033,high,m.stone);
          continue;
        }
        const low=y+.021,high=y+2.726,u=47+i,v=j+2;
        const glass=batch(m.skin);
        // Splayed glass at the two sides reflects the same open or
        // drawn curtains as the adjacent pane, even at night.
        glass.quad(f(x,high,-.152),f(x,low,-.152),f(x+.148,low,-.392),
          f(x+.148,high,-.392),u+.17,v+.97,u+.039,v+.008);
        glass.quad(f(end-.148,high,-.392),f(end-.148,low,-.392),f(end,low,-.152),
          f(end,high,-.152),u+.961,v+.97,u+.83,v+.008);
        // Fold the head into the reveal, clear of all three mullions.
        batch(m.night).quad(f(x,y+2.814,-.215),f(end,y+2.814,-.215),
          f(end,y+2.934,-.084),f(x,y+2.934,-.084));
      }
    }
  }
}

function sashReturns(h:TowerShell,f:Face,span:number,edge:number) {
  const bays=riverBays[edge],w=span/bays,steel=h.batch(h.m.night);
  const front=glazingBar.out+glazingBar.depth/2;
  for(let i=0;i<bays;i++) for(let j=0;j<21;j++){
    if(viewingPane(edge,i,j)) continue;
    const side=leftHung(i,j)?1:-1;
    const bottom=guestBase+j*pitch-floorBand.drop+floorBand.height/2,top=bottom+2.75;
    // Fold around the exposed corner of the 58 mm glazing bar. Its
    // nearest neighbour is a tilted vent projecting up to 95 mm.
    const x=(i+(side>0?.25:.75))*w-side*glazingBar.width/2;
    const a=side>0?bottom:top,b=side>0?top:bottom;
    const nose=(y:number)=>f(x-side*.076,y,.169);
    steel.quad(f(x,a,front),f(x,b,front),nose(b),nose(a));
    steel.quad(nose(a),nose(b),f(x-side*.11,b,.107),f(x-side*.11,a,.107));
  }
}

// The river elevation has ten deep openings below the roof sign.
// https://www.skyscrapercenter.com/building/id/21946
function riverRecesses(h:TowerShell,f:Face,span:number) {
  const bays=riverBays[0],w=span/bays;
  const sill=roof+.184,lintel=channel-.67;
  const stone=h.batch(h.m.stone),steel=h.batch(h.m.night);
  for(let i=0;i<bays;i++){
    const x=i*w+.45,r=(i+1)*w-(i===bays-1?.45:0);
    // The last pier turns the corner. Its inner edge is 450 mm in
    // from the end. Leave the existing uplights on the stone face.
    stone.quad(f(x,lintel,.104),f(x,sill,.104),f(x+.162,sill,-.347),f(x+.162,lintel,-.347));
    stone.quad(f(r-.162,lintel,-.347),f(r-.162,sill,-.347),f(r,sill,.104),f(r,lintel,.104));
    // Scribe the sill and soffit to the splayed jamb, allowing an
    // eight-millimetre movement joint where metal meets stone.
    const fold=(d:number)=>{
      const cut=.008+.162*Math.min(1,(d+.104)/(.347+.104));
      const low=sill+.172*d/1.39,high=lintel-.174*d/1.39;
      return {a:f(x+cut,low,-d),b:f(r-cut,low,-d),c:f(r-cut,high,-d),d:f(x+cut,high,-d)};
    };
    const front=fold(0),seat=fold(.347),back=fold(1.39);
    steel.quad(front.a,front.b,seat.b,seat.a);
    steel.quad(seat.a,seat.b,back.b,back.a);
    steel.quad(back.d,back.c,seat.c,seat.d);
    steel.quad(seat.d,seat.c,front.c,front.d);
  }
}

export const expoIntercontinentalTowerDetails:ShanghaiSite={
  key:'expoIntercontinentalTowerDetails',
  ways:[],
  requires:[204303344],
  build(lots,material){
    const h=hotelTowerKit(lots,material),{tower}=h;
    for(let edge=0;edge<6;edge++){
      const a=tower[edge+1],b=tower[edge],span=length(a,b);
      const f=localFace(...a,bearing(a,b));
      if(edge===2||edge===3) gardenReturns(h,f,span,edge===2);
      else sashReturns(h,f,span,edge);
      if(edge===0) riverRecesses(h,f,span);
    }
    const group=h.complete();
    group.name+=' tower reveals';
    for(const mesh of group.children){
      mesh.name+=' tower reveals';
      // The opaque room pane and stone piers already shade this return.
      if(mesh instanceof Mesh && mesh.material===h.m.skin) mesh.castShadow=false;
    }
    return group;
  },
};
