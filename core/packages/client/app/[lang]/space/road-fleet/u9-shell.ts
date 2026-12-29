import type { RoadKit, XYZ } from './kit';
import { greenhouse, butterfly } from './u9-shell-glass';
import { quarters } from './u9-shell-quarters';
import { arch, lid, mix, noseLip, noseZ, tailLip, tailZ } from './u9-shell-profile';
import { between, noseCorner, offset, rollNose, rollShoulder, steps, tooling, up, valanceHeight, type Surface } from './u9-shell-surface';

type Tools=ReturnType<typeof tooling>;
const interval=(a:number,b:number,n:number)=>steps(n).map(t=>mix(a,b,t));
const port={low:.08,high:.52,inner:.42,outer:.855};
const first=.128,entry=.25,exit=.404,last=.818;
const flare=(t:number)=>Math.max(0,arch((t-first)/(last-first)))**.72;
const groove=(u:number,t:number)=>.395+.193*t+(.008+(.198-.061*t)*flare(t))*(u-.47);
const shoulders=(ride:boolean)=>ride?[0,.22,.45,.63,.75,.85,.92,.968,1]:steps(21);

// Through-flow bonnet and splitter shown at Auto Guangzhou:
// https://carnewschina.com/2025/11/21/bydd-3000-hp-electric-monster-yangwang-u9-xtreme-unveiled-at-2025-auto-guangzhou/
// The hidden elbows are fitted to this model's crash beam and radiator.
// All four walls belong to the nose so the inlet and outlet detach together.
function airGuide(k:RoadKit,{patch}:Tools,grille:Surface,exit:Surface,across:number,along:number) {
  const {inner,outer,low,high}=port;
  // A section starts upright at the grille. Its upper edge turns into
  // the forward edge of the bonnet opening as the flow turns upward.
  const duct:Surface[]=[
    (u,v)=>grille(mix(inner,outer,u),mix(low,high,v)),
    (u,v)=>[mix(.197,.391,u),.185+.074*v,-2.153],
    (u,v)=>[mix(.247,.39,u),.223+.114*v,-1.966-.122*v],
    (u,v)=>[mix(.276,.381,u),.341+.088*v,-1.918-.14*v],
    (u,v)=>[mix(.305,.397+.022*v,u),.451+.025*v,-1.897-.145*v],
    exit,
  ];
  const rows=duct.map((_,i)=>i);
  for (const edge of [0,1]) {
    patch(k.black,[edge?-1:1,0,0],along,rows,(v,i)=>duct[i](edge,v));
    patch(k.black,[0,edge?-1:1,0],across,rows,(u,i)=>duct[i](u,edge));
  }
}

// Original lofts from the manufacturer's front, side, overhead and open-door
// track photographs at https://www.yangwangauto.com/en-bh/car/u9-xtreme .
function clamshell(k:RoadKit,side:number,front:boolean,grille:Surface,across:number,along:number) {
  const tools=tooling(k.part(front?'nose':'deck'),side);
  const {patch,rail,strip}=tools;
  const n=k.ride?10:34;
  const body=(u:number,t:number)=>lid(front,u,t);
  if (front) {
    // Both detail levels cut the outlets into the hood. Adjacent panels
    // use identical boundary stations so they cannot clip under reflection.
    const toe=interval(first,entry,k.ride?2:5),heel=interval(exit,last,k.ride?6:14);
    const openings=[...toe.slice(0,-1),...interval(entry,exit,along),...heel.slice(1)];
    const forward=[0,.034,.077,first], aft=[last,.89,.953,1];
    const rows=[...forward.slice(0,-1),...openings,...aft.slice(1)];
    const centre=(t:number)=>.147+.152*t;
    const stripe:Surface=(u,t)=>body(u*centre(t),t);
    patch(k.paint,up,k.ride?2:7,1,(u,t)=>stripe(u,.034*t));
    patch(k.carbon,up,k.ride?2:7,rows.slice(1),stripe);
    patch(k.paint,up,k.ride?3:8,rows,(u,t)=>body(mix(centre(t),groove(0,t),u),t));
    const wing=patch(k.paint,up,shoulders(k.ride),rows,(u,t)=>body(mix(groove(1,t),1,u),t));
    rollShoulder(wing,true,false);
    rollNose(wing,'bonnet');
    // Return the exposed carbon lip into two distinct sidewalls. The
    // rising aft ramp clears the strut tower before reaching the cowl.
    const rim:Surface=(u,t)=>body(groove(u,t),t);
    const lip:Surface=(u,t)=>offset(rim(.045+.91*u,t),0,-.005);
    const depth=(t:number)=>.007+flare(t)*(.005+.142*Math.exp(-(((t-.305)/.122)**2)));
    const floor:Surface=(u,t)=>offset(rim(.132+.736*u,t),0,-depth(t));
    rollNose(patch(k.paint,up,across,forward,rim),'bonnet');
    patch(k.paint,up,across,aft,rim);
    for (const edge of [0,1]) {
      strip(k.carbon,up,openings,t=>rim(edge,t),t=>lip(edge,t));
      strip(k.black,[edge?-1:1,0,0],openings,t=>lip(edge,t),t=>floor(edge,t));
      const end=edge?last:first,dir:XYZ=[0,0,edge?-1:1];
      strip(k.carbon,dir,across,u=>rim(u,end),u=>lip(u,end));
      strip(k.black,dir,across,u=>lip(u,end),u=>floor(u,end));
    }
    for (const band of [toe,heel]) patch(k.carbon,up,across,band,floor);
    airGuide(k,tools,grille,(u,v)=>floor(u,mix(exit,entry,v)),across,along);
    // Pitched vanes span the open throat. Their leading edges sit lower
    // than the trailing edges, directing the air back over the clamshell.
    for (let i=0;i<6;i++) {
      const t=entry+(exit-entry)*(i+.13)/6;
      const blade:Surface=(u,v)=>between(lip(u,t+.016*v),floor(u,t+.016*v),.53-.27*v);
      strip(k.carbon,up,across,u=>blade(u,0),u=>blade(u,1));
      const below:Surface=(u,v)=>offset(blade(u,v),0,-.003);
      strip(k.black,[0,-1,0],across,u=>below(u,0),u=>below(u,1));
      if (!k.ride) {
        strip(k.black,[0,0,-1],across,u=>blade(u,0),u=>below(u,0));
        strip(k.carbon,[0,0,1],across,u=>blade(u,1),u=>below(u,1));
      }
    }
    if (!k.ride) {
      rail(k.rubber,n,t=>body(groove(0,t),t),.0025);
      rail(k.rubber,18,t=>body(t*.423,.072+.03*t*t),.002);
      rail(k.black,n,t=>stripe(1,mix(.034,1,t)),.0022);
    }
  } else {
    const stations=k.ride?[0,.17,.32,.43,.55,.68,.767,.82,.899,.941,.981,1]:
      Array.from({length:39},(_,i)=>i<=30?.82*i/30:.82+.18*(i-30)/8);
    rollShoulder(patch(k.paint,up,stations,n,body),false,false);
    // The black rear deck picks up the central airfoil and the two wing feet.
    const deck:Surface=(u,t)=>offset(body((.455+.148*t)*u,.031+.969*t),0,.0037);
    patch(k.carbon,up,k.ride?5:18,n,deck);
    if (!k.ride) {
      rail(k.rubber,n,t=>body(.731+.035*arch(t),t),.0024);
      rail(k.rubber,n,u=>body(u*.745,.036+.028*u*u),.0023);
      for (const t of [.49,.608,.726,.844]) {
        patch(k.black,up,12,4,(u,v)=>
          offset(deck(.17+.685*u,t+.064*v),0,.003+.009*arch(u)*v));
      }
    }
  }
}

function bumper(k:RoadKit,side:number,front:boolean,across:number,along:number) {
  const {patch,strip,rail}=tooling(k.part(front?'nose':'deck'),side);
  const sign=front?-1:1, toward:XYZ=[0,0,sign];
  const ends=front?noseZ:tailZ, lip=front?noseLip:tailLip;
  const {bottom,breakY,lower:m,upper}=noseCorner(k.ride);
  const n=k.ride?15:39;
  const base=front?bottom:.331, top=front?breakY:.609;
  const face=(x:number,y:number,d=0):XYZ=>[x,y,ends(x,y)+sign*d];
  const rim=(t:number)=>front?.514-.158*t+.018*arch(t):.767+.079*t;
  const mouth:Surface=(u,t)=>face(rim(t)*u,mix(base,top,t));
  const throat:Surface=(u,t)=>face((rim(t)-.037)*u,mix(base+.008,top-.024,t),-.083);
  const rimBreak=rim(1)/.948;
  // The steep edge above the lamp must have the same chords on the hood
  // and the fascia, even on the lower-resolution driving model.
  const outer=front?shoulders(k.ride).map(t=>mix(groove(1,0),1,t)):
    steps(k.ride?6:22).slice(1).map(t=>mix(rimBreak,1,t));
  const span=[...steps(n).map(t=>rimBreak*t),...outer];
  const cheekRows=front?[0,...outer.map(x=>(x-rimBreak)/(1-rimBreak))]:steps(k.ride?6:22);
  const brow=patch(k.paint,toward,span,upper,(u,t)=>face(.948*u,mix(top,lip(.948*u),t)));
  const cheek=patch(k.paint,toward,cheekRows,m,(u,t)=>face(mix(rim(t),.948,u),mix(base,top,t)));
  if (front) {
    rollNose(brow,'fascia');
    rollNose(cheek,'fascia');
  }
  // A recessed opening with a real sill and throat. Keep the mouth clear
  // for the upper bridge of the diffuser and for the low, hooked DRLs.
  let cols:number|number[]=n,rows:number|number[]=m;
  if (front) {
    // The lip turns back under the hood to close the panel joint at
    // grazing angles. Keep the grille perforated below the crash beam.
    const ledge=(u:number)=>face(.948*u,lip(.948*u));
    strip(k.black,up,span,ledge,u=>offset(ledge(u),0,-.003,.014));
    const {inner,outer,low,high}=port;
    const inboard=interval(0,inner,k.ride?5:14),outboard=interval(outer,1,k.ride?2:6);
    const height=interval(low,high,along),above=interval(high,1,k.ride?2:5);
    cols=[...inboard.slice(0,-1),...interval(inner,outer,across),...outboard.slice(1)];
    rows=[0,...height,...above.slice(1)];
    patch(k.rubber,toward,cols,[0,low],throat);
    patch(k.rubber,toward,cols,above,throat);
    for (const band of [inboard,outboard]) patch(k.rubber,toward,band,height,throat);
  } else patch(k.rubber,toward,n,m,throat);
  for (const t of [0,1]) {
    strip(k.carbon,[0,t?-1:1,0],cols,u=>mouth(u,t),u=>throat(u,t));
    if (!k.ride) rail(k.black,n,u=>mouth(u,t),.004);
  }
  strip(k.carbon,[-1,0,0],rows,t=>mouth(1,t),t=>throat(1,t));
  const corner:Surface=(u,t)=>{
    const x=front?.499+.449*u:.747+.201*u;
    return face(x,base+(front?valanceHeight(u):.02+.037*arch(u))*t,.0038);
  };
  patch(k.carbon,toward,k.ride?7:18,2,corner);
  if (!k.ride) {
    // A fine, twisted lattice stands free of the back wall. Opposing
    // diagonals have staggered depth so the intersections remain clean.
    const cells=front?21:32;
    for (let i=0;i<cells;i++) for (const d of [-1,1]) {
      const wire=(t:number,x:number)=>offset(throat((i+.5+.461*d*Math.cos(5*Math.PI*t))/cells,t),
        x,0,sign*(.0065+.002*d));
      strip(k.black,toward,12,t=>wire(t,-.0013),t=>wire(t,.0013));
    }
    for (let i=1;i<6;i++) {
      strip(k.carbon,toward,n,u=>offset(throat(u,i/6),0,-.001,sign*.012),
        u=>offset(throat(u,i/6),0,.0018,sign*.014));
    }
    if (!front) rail(k.black,21,t=>face(mix(.868,.948,t),mix(.463,.476,t)),.0017);
  } else {
    for (const t of [.25,.52,.79]) {
      strip(k.black,toward,5,u=>offset(throat(u,t),0,0,sign*.01),
        u=>offset(throat(u,t),0,.008,sign*.015));
    }
  }
  // Soft return below the painted bumper, terminating on the aero tray.
  strip(k.black,[0,-1,0],n,u=>face(mix(rim(0),.948,u),base),
    u=>between(face(mix(rim(0),.948,u),base),[mix(rim(0),.948,u),base-.016,sign*1.971],.76));
  return throat;
}

export function build(k:RoadKit):void {
  const across=k.ride?2:8,along=k.ride?2:6;
  for (const side of [-1,1]) {
    for (const front of [true,false]) {
      const grille=bumper(k,side,front,across,along);
      clamshell(k,side,front,grille,across,along);
    }
    quarters(k,side);
    greenhouse(k,side);
    butterfly(k,side);
  }
}
