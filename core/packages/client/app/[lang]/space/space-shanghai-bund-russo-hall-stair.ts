import type { Face, Plan } from './space-shanghai-block';
import signs from './space-shanghai-inscriptions.json';
import { east, ellipse, floor, frame, half, loop, lower, outer, pair, pi, rail, rear,
  second, shift, side, turn, type Court } from './space-shanghai-bund-russo-hall-kit';

// Each opening is a waisted quatrefoil with a solid reveal. The skew on
// the two stair flights applies equally to both faces and the coping.
function parapet(k:Court,f:Face,span:number,y:number,height:number,count:number) {
  const {m,part,relief,line,ring,leaf}=k;
  const step=span/count;
  const profile:Plan=[[-.71,-1],[0,-.85],[.71,-1],[.91,-.948],[1,-.697],[.943,0],[1,.697],[.91,.948],
    [.71,1],[0,.85],[-.71,1],[-.91,.948],[-1,.697],[-.943,0],[-1,-.697],[-.91,-.948]];
  const face:Face=(u,v,d=0)=>f(u,y+height*(.5+u/span)+v,d);
  for(const [h,w,t,mat] of [[.021,.22,.268,m.ochre],[.146,.056,.245,m.cream],
    [.758,.056,.237,m.ochre],[.824,.08,.268,m.cream],[.868,.03,.219,m.amber]] as const)
    part(face,0,h,0,span,w,t,mat);
  for(let i=0;i<count;i++) {
    const u=(i-(count-1)/2)*step;
    const holes=(r:number):Plan=>profile.map(([x,h])=>[x*r*step*.339,.456+h*r*.182]);
    const hole=holes(1);
    // The reveal faces the opening. Keep the return behind both bevels.
    ring((x,h,d)=>face(u+x,h,d),loop(hole),.084,loop(hole),-.084,m.cream);
    for(const s of pair){
      const front:Face=(x,v,d=0)=>face(u+s*x,v,s*d);
      relief(front,frame(0,.449,step,.627),.084,m.ochre,[hole]);
      ring(front,loop(holes(1.173)),.112,loop(hole),.084,m.cream);
      line(front,loop(holes(1.218)),.114,.018,m.amber);
      for(const t of pair)for(const h of pair)
        leaf(front,[t*.405*step,.457+h*.173],[t*.46*step,.457+h*.262],.039,.086,m.cream,.028);
    }
  }
}

function plaque(k:Court) {
  const {m,relief,line,sheet,letters,ring}=k;
  const f=east(lower-.008),y=second+.421;
  // Reflect one concave quarter-circle inside the plaque rectangle.
  const profile=ellipse(0,0,.17,.17,5,pi/2,0);
  const corner=(u:number,v:number):Plan=>profile.map(([x,h])=>[u*(.958-x),y+v*(.483-h)]);
  const edge:Plan=[...corner(-1,-1),...corner(1,-1).reverse(),
    ...corner(1,1),...corner(-1,1).reverse()];
  const inner:Plan=edge.map(([x,h])=>[x*.967,y+(h-y)*.945]);
  relief(f,edge,.152,m.cream);
  ring(f,loop(edge),.104,loop(edge),.152,m.ochre);
  line(f,loop(edge),.157,.017,m.brass);
  line(f,loop(inner),.16,.008,m.amber);
  // The cartouche faces the half landing and is absent in pre-2025 photos.
  letters(f,'CHINA FOREIGN EXCHANGE TRADE SYSTEM',.164,y+.271,.163,1.21,.058,m.nero);
  letters(f,signs.bundForeignExchange,.164,y+.134,.165,1.309,.137,m.nero);
  sheet(f,.164,y,.162,1.333,.009,m.amber);
  letters(f,signs.bundInterbank,.164,y-.121,.165,1.318,.115,m.nero);
  letters(f,'NATIONAL INTERBANK FUNDING CENTER',.164,y-.268,.163,1.265,.052,m.nero);
  const logo=shift(f,-.682,y);
  // Three overlapping arcs in the silhouette of the exchange emblem.
  const blades:Plan[]=[
    [[-.063,.041],[-.061,.087],[-.046,.124],[-.023,.154],[.009,.17],[.051,.167],
      [.092,.146],[.126,.115],[.147,.081],[.106,.103],[.066,.114],[.031,.114],[-.004,.1],[-.037,.074]],
    [[-.009,.17],[-.061,.154],[-.103,.126],[-.131,.081],[-.139,.031],[-.132,-.015],
      [-.114,-.041],[-.084,-.063],[-.05,-.07],[-.015,-.066],[-.046,-.048],[-.068,-.016],
      [-.079,.021],[-.079,.065],[-.064,.115],[-.041,.148]],
    [[-.15,.031],[-.151,-.03],[-.141,-.086],[-.114,-.132],[-.076,-.165],[-.027,-.179],
      [.019,-.178],[.06,-.158],[.105,-.12],[.143,-.075],[.08,-.009],[.054,-.043],
      [.025,-.071],[-.009,-.083],[-.059,-.084],[-.093,-.071],[-.124,-.044],[-.141,-.017]]
  ];
  for(const p of blades)relief(logo,p,.167,m.nero);
}

// The two photographs from the 2020 visit show a handled vessel on a
// dark curved stand on the centre line of the upper landing.
function vessel(k:Court) {
  const {m,g,turnProfile,round,box}=k;
  const d=rear-.577,y=half+.01;
  for(let i=0;i<4;i++) {
    const a=pi*(i+.5)/2,c=Math.cos(a),s=Math.sin(a);
    const foot:Plan=[[.439,.005],[.429,.191],[.373,.336],[.261,.469],[.276,.531]];
    for(let j=1;j<foot.length;j++){
      const [r,b]=foot[j-1],[q,t]=foot[j];
      g.beam([r*c,y+b,d+r*s],[q*c,y+t,d+q*s],.104,m.stain);
    }
  }
  turnProfile(0,y,d,[[.298,.388],[.337,.421],[.329,.455],[.286,.491],[.289,.626],
    [.331,.665],[.346,.717],[.327,.754],[.269,.776]],m.stain,20);
  round(0,y+.736,d,.298,.076,m.nero,20);
  for(const h of [.49,.62])round(0,y+h,d,.299,.022,m.pewter,20);
  for(let i=0;i<3;i++){
    const a=pi*(.5+2*i/3),c=Math.cos(a),s=Math.sin(a);
    g.beam([c*.231,y+.762,d+s*.231],[c*.177,y+.97,d+s*.177],.073,m.bronze);
  }
  turnProfile(0,y,d,[[.021,.891],[.182,.908],[.277,.974],[.299,1.036],[.29,1.135],[.249,1.184],
    [.284,1.213],[.294,1.246],[.252,1.257],[.23,1.176],[.257,1.073],[.209,1.012],[.074,.971]],
    m.bronze,22);
  round(0,y+.935,d,.109,.078,m.dark,16);
  for(const h of [1.046,1.126])turnProfile(0,y,d,[[.294,h-.011],[.302,h-.006],[.302,h+.006],[.285,h+.011]],m.pewter,21);
  for(let i=0;i<14;i++){
    const a=pi*i/7;
    round(.296*Math.cos(a),y+1.088,d+.296*Math.sin(a),.018,.047,m.bronze,5);
  }
  for(const s of pair){
    const x=s*.253;
    for(const t of pair)box(x,y+1.314,d+t*.073,.039,.172,.034,m.bronze);
    box(x,y+1.401,d,.042,.045,.174,m.bronze);
  }
}

function landing(k:Court) {
  const {m,sheet,line,fan,box}=k;
  box(0,half-.178,(turn+rear)/2,2*outer,.356,rear-turn,m.cream);
  const f=floor(half+.008,(turn+rear)/2);
  for(const x of [-3.118,0,3.118]){
    const w=x?2.056:3.387;
    sheet(f,x,0,0,w,2.316,m.nero);
    sheet(f,x,0,.003,w-.154,2.167,m.biscuit);
    line(f,loop(frame(x,0,w-.293,2.015)),.007,.032,m.amber);
    const n=x?4:7;
    for(let i=0;i<n;i++)for(let j=0;j<4;j++){
      const u=x+(i-(n-1)/2)*(w-.352)/n,v=(j-1.5)*.48;
      const p:Plan=[];
      for(let a=0;a<=16;a++) {
        const b=a*Math.PI/8,r=a%2?.149:.196;
        p.push([u+r*Math.cos(b),v+r*Math.sin(b)]);
      }
      line(f,p,.01,.037,m.amber);
      fan(f,u,v,.015,[[u-.107,v],[u,v-.117],[u+.107,v],[u,v+.117],[u-.107,v]],m.ruby);
    }
  }
}

export function grandStair(k:Court) {
  const {m,box,sheet}=k;
  const run=turn-lower,steps=14,rise=half/steps,pitch=run/steps;
  function flight(x:number,width:number,up:1|-1) {
    const start=up===1?lower:turn,base=up===1?0:half;
    for(let j=0;j<steps;j++) {
      const h=base+(j+1)*rise,d=start+up*(j+.5)*pitch;
      box(x,h-.172,d,width,.344,pitch+.002,m.cream);
      box(x,h-.027,d-up*.011,width+.015,.054,pitch+.021,m.ivory);
      // The June 2025 photo shows removable claret runners with narrow
      // brass rods. Keep stone margins at the edges of the dressed stairs.
      const runner=width-(up===1?1.211:.855);
      box(x,h+.008,d-up*.009,runner,.016,pitch+.026,m.wool);
      box(x,h-rise/2,d-up*(pitch/2+.026),runner+.005,rise+.029,.012,m.wool);
      box(x,h-rise+.027,d-up*(pitch/2+.04),runner+.047,.023,.021,m.brass);
    }
    const flush:Face=(u,y,z=0)=>[x+u,y+base+half*(.5+up*z/run),(turn+lower)/2+z];
    k.part(flush,0,-.286,0,width,.174,run,m.putty);
  }
  flight(0,2*rail,1);
  for(const s of pair)flight(s*(rail+outer)/2,outer-rail,-1);
  landing(k);
  vessel(k);
  const mid=(lower+turn)/2,gap=.169;
  for(const s of pair) {
    // Arched cheeks and a curved soffit below each returning flight.
    // Their front ends close against the marble pier at the first tread.
    const cheek:Face=(d,y,z=0)=>[s*(rail-z),y,mid+s*d];
    const edge:Plan=[],rib:Plan=[];
    for(let i=0;i<=9;i++){
      const u=i/9,t=s===1?u:1-u,h=3.516-1.597*t-.793*t*t;
      const d=run*(u-.5);
      edge.push([d,h]);
      rib.push([d,second-.091-half*t]);
    }
    k.ring(cheek,edge,.016,rib,.016,m.cream);
    k.ring(cheek,edge,rail-outer,edge,.016,m.chalk);
    for(const y of [.048,.143])k.line(cheek,edge.map(([d,h])=>[d,h+y]),.019,.041,m.putty);
    // The paired rails rise in opposite directions, their copings join
    // at a wide landing post. Keep the gap all the way to the turn.
    const inside=s*(rail-gap),outside=s*(rail+gap);
    parapet(k,side(inside,mid),run,.045+(s<0?half:0),s*half,6);
    parapet(k,side(outside,mid),run,half+.026+(s>0?half:0),-s*half,6);
    for(const [x,d,y,extra] of [[inside,lower,0,0],[rail*s,turn,half,gap*2],[outside,lower,second,0]]){
      box(x,y+.42,d,.311+extra,.98,.307,m.ochre);
      for(const [h,w,t,mat] of [[.044,.37,.136,m.cream],[.16,.339,.058,m.amber],
        [.873,.348,.074,m.cream],[.939,.391,.062,m.ochre],[.997,.327,.071,m.cream]] as const)
        box(x,y+h,d,w+extra,t,w,mat);
      for(const sign of pair) {
        const flank:Face=(u,v,z=0)=>[x+sign*(.157+extra/2+z),v,d-sign*u];
        const front:Face=(u,v,z=0)=>[x+sign*u,v,d+sign*(.155+z)];
        for(const [f,w] of [[flank,.203],[front,.209+extra]] as const){
          sheet(f,0,y+.51,.001,w,.479,m.cream);
          k.line(f,loop(frame(0,y+.51,w-.033,.436)),.005,.016,m.amber);
        }
      }
    }
    const fence=side(s*outer,(lower+rear)/2);
    parapet(k,fence,rear-lower,second,0,9);
  }
  parapet(k,east(lower-.008),(rail+gap)*2-.264,second,0,6);
  plaque(k);
  parapet(k,east(rear+.02),2*outer,second,0,12);
  for(const x of [-outer,outer]) box(x,second+.414,rear,.277,.966,.284,m.cream);
}
