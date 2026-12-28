import * as THREE from 'three';
import { onFace, planPoint, wordmark, type Face } from './space-shanghai-block';
import { capsule, deck, inPlan, pi, shift, signs, street, type Port } from './space-shanghai-qiantan-media-kit';
import { contour, gateIndex, profile, type Office } from './space-shanghai-qiantan-media-tower';

function entrance(k:Port,t:Office) {
  const {g,box,m,plate,spin}=k,f=t.face;
  const front=t.half-2.79;
  const soffit=street+9.25;
  // A continuous bent fascia frames three splayed supports. The bearings
  // are level, with the shafts trimmed to the underside of the canopy.
  const edge=front+5.94;
  const canopy=capsule(f,0,front+2.39,27.34,7.52,1.84,6);
  plate(canopy,soffit+.64,.642,m.fin);
  plate(capsule(f,0,front+2.68,26.97,6.69,1.57),soffit,.062,m.plaster);
  k.lip(canopy,soffit+.64,.61);
  for(const s of signs){
    const x=s*13.61;
    const rail=new THREE.Shape();
    rail.moveTo(0,0);rail.lineTo(0,soffit-2.21);
    rail.quadraticCurveTo(0,soffit-.09,-2.01,soffit-.09);
    rail.lineTo(-2.01,soffit+.37);
    rail.quadraticCurveTo(.401,soffit+.37,.401,soffit-2.21);
    rail.lineTo(.401,0);rail.closePath();
    const wing=new THREE.ExtrudeGeometry(rail,{steps:1,bevelEnabled:false,depth:3.91,curveSegments:7});
    const turn=shift(f,x,edge-(s===1?5.26:1.35),s===1?0:pi);
    onFace(g,turn,wing.translate(0,street,0),m.edge);
    for(const z of [front+1.78,front+3.27])box(f,m.cove,[.073,8.33,.057],[x-s*.023,street+4.16,z]);
  }
  const fork=street+2.49;
  for(const x of [-9,0,9]){
    spin(f,m.rail,[x,street+.127,front+3.81],.886,.918,.255,16);
    const stem=new THREE.CylinderGeometry(.862,.786,fork-street,16).scale(1,1,.82);
    onFace(g,f,stem.translate(x,(street+fork)*.5,front+3.81),m.fin);
    for(const s of signs){
      const h=soffit-fork+.235;
      const branch=new THREE.CylinderGeometry(.957,.718,h,14).scale(1,1,.816);
      const p=branch.getAttribute('position');
      for(let i=0;i<p.count;i++) p.setX(i,p.getX(i)+s*(.206+3.488*(.5+p.getY(i)/h)));
      onFace(g,f,branch.translate(x,fork+h/2-.181,front+3.81),m.fin);
    }
  }
  for(let i=-4;i<=4;i++)for(const z of [front+1.06,front+5.115]){
    spin(f,m.bronze,[i*2.76,soffit-.078,z],.128,.133,.053,7);
    spin(f,m.strip,[i*2.76,soffit-.111,z],.102,.096,.027,7);
  }
  box(f,m.cove,[24.73,.059,.054],[0,soffit-.083,front+5.64]);
  for(const s of signs){
    box(f,m.bronze,[1.176,3.23,.338],[s*13.69,street+1.615,front+4.72]);
    box(f,m.cove,[1.05,.037,.055],[s*13.69,street+3.151,front+4.894]);
    wordmark(g,f,k.font,'T'+t.index,[s*13.69,2.76,front+4.89],.81,.406,m.gold,{weight:0,depth:.049});
  }
}

// Only the glazed leaves either side of the open passage are modelled.
// The door height and the stainless thresholds are independent of the
// continuous glass above. In side view the vestibule has a second seal.
function vestibule(k:Port,f:Face,front:number) {
  const {box,m,g,plate}=k;
  for(const side of signs) {
    const c=side*4.5,d=shift(f,c,front);
    for(const z of [0,-2.486]){
      for(const s of signs){
        const x=s*1.94;
        box(d,m.rail,[.108,3.52,.113],[x,street+1.76,z]);
        box(d,m.rail,[.059,3.21,.057],[s*1.245,street+1.605,z+.057]);
        box(d,m.rail,[.701,.091,.08],[s*1.586,street+.055,z+.049]);
        box(d,m.gold,[.042,.95,.041],[s*1.358,street+1.268,z+.156]);
        for(const h of [.84,1.707])box(d,m.gold,[.038,.036,.151],[s*1.358,street+h,z+.081]);
        k.band(inPlan(d,[[s*1.944,z],[s*1.22,z]]),street,3.23,m.clear);
      }
      box(d,m.bronze,[4.13,.232,.293],[0,street+3.338,z]);
      box(d,m.strip,[3.91,.043,.023],[0,street+3.328,z+.152]);
      box(d,m.rail,[3.85,.021,.068],[0,street+.019,z]);
    }
    for(const s of signs){
      k.band(inPlan(d,[[s*1.906,-2.48],[s*1.906,0]]),street,3.28,m.clear);
      box(d,m.bronze,[.102,.146,2.507],[s*1.954,street+.08,-1.25]);
    }
    plate(capsule(d,0,-.754,4.19,4.004,.279),street+3.643,.185,m.rail);
    plate(capsule(d,0,-1.217,4.214,4.93,.161),street+.042,.021,m.basalt);
    for(let i=0;i<11;i++)box(d,m.rail,[3.8,.004,.021],[0,street+.045,-3.21+i*.39]);
    for(let i=0;i<3;i++)g.beam(d(-1.54,street+3.448,-2.12+.778*i),d(1.54,street+3.448,-2.12+.778*i),.041,m.strip);
  }
}

function glazing(k:Port,t:Office) {
  const {m,panes,box,plate}=k,f=t.face,gate=gateIndex(t);
  const h=deck-street-.335;
  const side=15,front=t.half-2.79;
  const glass=Array.from({length:t.n-9},(_,i)=>profile(t,gate+5+i,-.08));
  // The normalised ribbon is interrupted across the actual front doors.
  panes(glass,street,h,m.retail,1.51,t.index*2,2);
  k.band(Array.from({length:t.n-9},(_,i)=>profile(t,gate-5-i,-.23)),street,h,m.ecru);
  for(const y of [street+.28,street+3.83,street+6.15]){
    const layer=glass.map((_,i)=>profile(t,gate+5+i,.132));
    k.band(layer,y-.068,.135,m.rail);
    if(y<street+1)k.band(layer,y-.274,.197,m.basalt);
  }
  for(let j=0;j<glass.length;j++){
    const [x,z]=glass[j];
    const [a,b]=profile(t,gate+5+j,.38);
    k.g.beam([x,street,z],[x,street+h,z],.314,m.fin);
    if (j%3===0)k.g.beam([(a+x)/2,street+.417,(b+z)/2],[(a+x)/2,street+3.72,(b+z)/2],.068,m.strip);
  }
  const wings=(lo:number,hi:number)=>{
    const a=planPoint(f,lo,front), b=planPoint(f,hi,front);
    k.band([a,b],street,3.426,m.clear);
  };
  wings(-side,-6.44);wings(-2.56,2.56);wings(6.44,side);
  for(const s of signs) {
    const p=planPoint(f,s*side,front);
    k.band([p,glass[s===-1?0:glass.length-1]],street,h,m.clear);
    box(f,m.bronze,[.147,h,.176],[s*side,street+h/2,front]);
  }
  k.band(inPlan(f,[[-side,front],[side,front]]),street+3.426,h-3.426,m.clear);
  box(f,m.rail,[30,.18,.217],[0,street+3.485,front]);
  for(let i=-10;i<=10;i++){
    const x=i*1.5;
    const base=Math.abs(Math.abs(x)-4.5)<2?street+3.494:street;
    box(f,m.rail,[.082,street+h-base,.142],[x,(street+h+base)/2,front+.021]);
  }
  for(const y of [street+5.65,street+9.96])box(f,m.rail,[30,.088,.155],[0,y,front+.027]);
  plate(contour(t,.117),deck,.387,m.plaster);
  plate(contour(t,.166),street+.027,.051,m.floor);
  vestibule(k,f,front);
}

function lifts(k:Port,f:Face,y:number,t:Office) {
  const {g,m,box,plate}=k;
  const z=t.index===2?8.68:6.58;
  const w=t.index===2?21.43:26.74;
  const line=shift(f,0,z);
  const h=deck-street-.398;
  plate(capsule(line,0,-(z+15)/2,w,z+15,1.237),street+h,h,m.ecru);
  for(const s of signs) {
    const at=shift(line,s*(w*.5-.91),-3.6);
    box(at,m.veneer,[2,h,6.1],[0,y+h/2,-.43]);
    for(let i=0;i<7;i++)box(at,m.gold,[.024,h,.111],[(i-3)*.211,y+h/2,2.636]);
    const suite=shift(line,4.91*s,0);
    for(let j=0;j<4;j++){
      const x=(j-1.5)*2.025;
      box(suite,m.bronze,[1.784,3.302,.119],[x,y+1.65,.04]);
      for(const a of signs)box(suite,m.rail,[.785,3.13,.071],[x+a*.399,y+1.566,.122]);
      box(suite,m.shadow,[.522,.153,.036],[x,y+3.166,.136]);
      box(suite,m.strip,[.067,.073,.034],[x,y+3.172,.157]);
      box(suite,m.gold,[.091,.51,.056],[x+.932,y+1.067,.083]);
      box(suite,m.cove,[.037,.038,.015],[x+.932,y+1.148,.119]);
    }
    box(suite,m.gold,[8.34,.145,.21],[0,y+3.43,.119]);
    box(suite,m.cove,[8.33,.045,.063],[0,y+3.369,.214]);
  }
  for(let i=-23;i<=23;i++) {
    const x=.419*i;
    const top=h-1.14-.604*Math.sin(.43*x)-.38*Math.cos(.65*x);
    const base=4.16+.452*Math.sin(.5*x);
    box(line,m.gold,[.105,top-base,.211],[x,y+(base+top)/2,.141]);
    if(i%3===0)box(line,m.strip,[.051,top-base,.057],[x+.104,y+(base+top)/2,.165]);
  }
  const logo=shift(line,0,.477);
  box(logo,m.bronze,[4.73,1.537,.219],[0,y+5.661,-.125]);
  wordmark(g,logo,k.font,'T'+t.index,[0,y+5.65,0],1.445,.709,m.strip,{weight:0,depth:.044});
}

function reception(k:Port,t:Office) {
  const {m,box,plate,spin}=k,f=t.face;
  const y=street+.031;
  const z=t.index===2?13.01:11.03;
  const d=shift(f,0,z);
  const top=1.097;
  for(const [w,h,depth,r,thickness,mat] of [
    [5.96,.149,1.19,.522,.157,m.bronze],[6.344,.246,1.37,.61,.102,m.gold],
    [6.34,.99,1.365,.61,.75,m.ecru],[6.415,1.028,1.43,.62,.051,m.gold],
    [6.452,top,1.477,.651,.074,m.floor],
  ] as const)plate(capsule(d,0,0,w,depth,r,6),y+h,thickness,mat);
  for(const s of signs) {
    const x=1.3*s;
    box(d,m.bronze,[.287,.031,.188],[x,y+top+.013,0]);
    box(d,m.rail,[.063,.262,.076],[x,y+top+.123,0]);
    box(d,m.shadow,[.563,.312,.031],[x,y+top+.315,.022]);
    box(d,m.bronze,[.107,.041,.059],[x,y+.122,.656]);
  }
  spin(d,m.gold,[0,y+1.244,.164],.104,.144,.296);
  for(let i=0;i<5;i++){
    const a=i*2.4;
    const p=d(.198*Math.sin(a),y+1.576+.024*i,.164+.122*Math.cos(a));
    k.g.beam(d(0,y+1.32,.164),p,.014,m.leaf);
    k.g.add(new THREE.IcosahedronGeometry(.095,0).scale(1.27,.713,1.08),i%2?m.plaster:m.moss,p);
  }
  // A succession of shallow suspended waves repeats the line of the
  // corner fins. Mount the slats above the lift headroom and lobby.
  for(let i=-12;i<=12;i++){
    const x=i*1.097;
    const low=deck-.865-.215*Math.cos(x*.54);
    box(f,m.veneer,[.188,deck-.336-low,10.53],[x,(deck-.336+low)/2,15.21]);
    if(i%2===0)box(f,m.cove,[.087,.047,9.83],[x,low-.022,15.21]);
  }
  for(const s of signs) {
    const f2=shift(f,11.63*s,14.74,s*pi/2);
    for(const j of signs){
      const q=shift(f2,0,j*1.774,j===1?pi:0);
      box(q,m.bronze,[3.13,.221,.82],[0,y+.139,0]);
      box(q,m.leather,[3.34,.32,.918],[0,y+.362,0]);
      box(q,m.leather,[3.39,.803,.224],[0,y+.606,-.422]);
      for(let a=-1;a<2;a++)box(q,m.ecru,[1.074,.11,.731],[a*1.088,y+.553,.041]);
      for(const a of signs)box(q,m.veneer,[.19,.419,.93],[a*1.601,y+.553,0]);
    }
    spin(f2,m.gold,[0,y+.219,0],.076,.139,.426,14);
    spin(f2,m.floor,[0,y+.453,0],.673,.673,.057,20);
    box(f2,m.veneer,[.298,.041,.403],[0,y+.504,.139]);
    spin(f2,m.plaster,[-.324,y+.547,.109],.068,.048,.131,10);
    spin(f2,m.bronze,[-.324,y+.614,.109],.053,.053,.007,10);
    spin(f2,m.ecru,[2.9,y+.47,.355],.442,.303,.94);
    for(let i=0;i<5;i++){
      const a=i*2.23;
      const p=f2(2.9+.43*Math.sin(a),y+1.32+.137*i,.36+.347*Math.cos(a));
      k.g.beam(f2(2.9,y+.746,.359),p,.018,m.leaf);
      k.g.add(new THREE.IcosahedronGeometry(.245,0).scale(1,.66,.73),i%2?m.leaf:m.moss,p);
    }
  }
}
export function hall(k:Port,t:Office) {
  entrance(k,t);
  glazing(k,t);
  lifts(k,t.face,street+.032,t);
  reception(k,t);
}
