import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { both, east, north, office, pi, south, towerW, type Kit } from './space-shanghai-bund-linjiang-kit';
import { plant } from './space-shanghai-bund-linjiang-carving';

// Commercial fit-out in the north-east corner of the fourth storey. Two
// river bays and four north bays have clear upper panes in the podium mesh.
const left=13.796, right=east-.23, back=-3.2533, front=north+.235, ceiling=2.746;
const width=right-left, length=back-front;
const midX=(left+right)/2, midZ=(front+back)/2;
const roomRear=-11.566, roomEnd=26.94;
const split=20.362;
const y=(level:number)=>office+level;

function carpet(k:Kit) {
  const m=k.m.carpet, h=y(-.226);
  // Sample at half the ceiling module so the existing shader can carry
  // soft shadows round the chairs and cupboards without more materials.
  k.g.add(new THREE.PlaneGeometry(width,length,84,44).rotateX(-pi/2),m.material,[midX,office,midZ]);
  m.quad([left,h,front],[right,h,front],[right,h,back],[left,h,back]);
  m.quad([right,h,front],[right,office,front],[right,office,back],[right,h,back]);
  m.quad([left,h,front],[left,h,back],[left,office,back],[left,office,front]);
  m.quad([left,h,front],[left,office,front],[right,office,front],[right,h,front]);
  m.quad([left,h,back],[right,h,back],[right,office,back],[left,office,back]);
  k.footprint('upper',midX,front,width,.041,.495,.223);
  k.footprint('upper',midX,back,width,.44,.672,.394);
  k.footprint('upper',left,midZ,.46,length,.656,.367);
  k.footprint('upper',right,midZ,.052,length,.449,.189);
  for(const x of [roomEnd,split])k.footprint('upper',x,(front+roomRear)/2,.177,roomRear-front,.554,.367);
}

function shell(k:Kit) {
  const { m,box,pane,rect }=k;
  carpet(k);
  box(m.plaster,midX,y(ceiling+.048),midZ,width,.096,length);
  box(m.plaster,left+.106,y(1.379),midZ,.212,2.758,length);
  box(m.plaster,midX,y(1.375),back-.104,width,2.75,.208);
  box(m.cedar,left+.221,y(.051),midZ,.034,.102,length-.044);
  box(m.cedar,midX,y(.051),back-.225,width-.345,.102,.034);
  box(m.plaster,roomEnd,y(1.378),(front+roomRear)/2,.185,2.756,roomRear-front);
  box(m.plaster,split,y(1.378),(front+roomRear)/2,.16,2.756,roomRear-front);
  for(const [x,z,w,d] of [[roomEnd,roomRear,.806,.817],[roomEnd,-3.816,1.073,.831]]){
    k.footprint('upper',x,z,w,d,.57,.413);
    box(m.plaster,x,y(1.369),z,w,2.738,d);
    box(m.cedar,x,y(.049),z,w+.054,.098,d+.054);
  }
  // Two openings with timber casings. The frosted screen, architraves
  // and open leaves turn back into the rooms, clear of both thresholds.
  const f=localFace(0,roomRear,0);
  const doors=[18.611,22.026];
  const intervals=[[left+.2,doors[0]-.626],[doors[0]+.626,doors[1]-.626],[doors[1]+.626,roomEnd]];
  intervals.forEach(([a,b],i)=>{
    const u=(a+b)/2;
    k.footprint('upper',u,roomRear,b-a,.128,.444,i===1?.385:.213);
    if(i===1){
      rect(m.plaster,f,u,y(1.369),0,b-a,2.738,.148);
      return;
    }
    const steps=3;
    for(let n=0;n<steps;n++){
      const l=a+(b-a)*n/steps,r=a+(b-a)*(n+1)/steps;
      pane(m.smoke,f,l,r,y(.086),y(2.686),0);
      pane(m.steel,f,l,r,y(1.219),y(1.273),.012);
      if(n>0)rect(m.steel,f,l,y(1.37),0,.035,2.726,.071);
    }
    for(const h of [.058,2.696])rect(m.steel,f,u,y(h),0,b-a,.11,.078);
  });
  doors.forEach((x,i)=>{
    rect(m.plaster,f,x,y(2.531),0,1.251,.441,.147);
    rect(m.cedar,f,x,y(2.276),0,1.289,.103,.209);
    for(const s of both)rect(m.cedar,f,x+s*.57,y(1.126),0,.112,2.252,.194);
    const side=i===0?1:-1;
    rect(m.cedar,f,x+.479*side,y(1.103),-.611,.058,2.186,.993);
    rect(m.steel,f,x+.449*side,y(1.029),-1.006,.106,.049,.166);
  });
  // Entry, recessed cupboards and little meeting-room picture.
  const entry=localFace(17.163,back-.198,pi);
  rect(m.cedar,entry,0,y(1.193),.102,2.467,2.386,.196);
  rect(m.vein,entry,0,y(1.124),.207,2.263,2.248,.034);
  for(const s of both){
    rect(m.oak,entry,s*.545,y(1.12),.237,1.078,2.191,.061);
    rect(m.steel,entry,s*.087,y(1.043),.291,.036,.329,.072);
  }
  const art=localFace(left+.215,-14.813,-pi/2);
  rect(m.oak,art,0,y(1.603),.029,1.112,.857,.056);
  pane(m.marble,art,-.521,.521,y(1.213),y(1.992),.064);
  for(let i=0;i<4;i++)m.leaf.triangle(art(-.49+i*.22,y(1.302),.071),art(-.224+i*.173,y(1.683+.07*Math.sin(i*2)),.071),art(-.139+i*.203,y(1.306),.071));
  // A shallow blind header and suspended, angled slats at the top of
  // each arch. Leave the sightline across the Huangpu entirely open.
  function blinds(isEast:boolean, count:number, pitch:number) {
    for(let i=0;i<count;i++){
      const u=(i+.5)*pitch;
      const at=isEast?localFace(right-.166,north+u,pi/2):localFace(left+u,front+.146,0);
      rect(m.steel,at,0,y(2.681),0,4.543,.096,.113);
      const slats=(!isEast&&i===0)?10:4+i%2;
      for(const d of both)rect(m.grey,at,d*1.714,y(2.661-.031*slats),0,.014,.062*slats+.116,.016);
      for(let n=0;n<slats;n++){
        const h=y(2.592-.061*n);
        m.steel.quad(at(-2.221,h,.034),at(2.221,h,.034),at(2.221,h+.052,-.013),at(-2.221,h+.052,-.013));
      }
      rect(m.marble,at,0,y(.134),.019,4.513,.045,.352);
    }
  }
  blinds(true,2,(south-north)/6);
  blinds(false,4,(east-towerW)/5);
}

function officeCeiling(k:Kit) {
  const { m, box }=k;
  const w=width/42, d=length/22;
  const panel=(material:Members,x:number,z:number,a:number,b:number,h:number)=>{
    const l=x-a/2,r=x+a/2,p=z-b/2,q=z+b/2;
    material.quad([l,y(h),p],[r,y(h),p],[r,y(h),q],[l,y(h),q]);
  };
  for(let i=1;i<42;i++)panel(m.grey,left+w*i,midZ,.013,length-.021,ceiling-.006);
  for(let j=1;j<22;j++)panel(m.grey,midX,front+d*j,width-.023,.013,ceiling-.008);
  for(const i of [2,7,13,18,23,28,33,38])for(const j of [3,7,12,17,20]){
    const x=left+(i+.5)*w,z=front+(j+.5)*d;
    if(j===20&&i%2===0)continue;
    panel(m.steel,x,z,w-.024,d-.022,ceiling-.014);
    for(const dx of [-.167,0,.167]){
      panel(m.lamp,x+dx,z,.101,d-.071,ceiling-.024);
      for(const dz of [-.124,0,.124])panel(m.steel,x+dx,z+dz,.104,.016,ceiling-.027);
    }
  }
  for(const i of [5,16,26,36])for(const j of [5,15]){
    const x=left+i*w,z=front+j*d;
    box(m.plaster,x,y(ceiling-.048),z,1.148,.097,1.123);
    panel(m.steel,x,z,.967,.968,ceiling-.099);
    panel(m.plaster,x,z,.734,.726,ceiling-.111);
    for(let n=0;n<11;n++)panel(m.grey,x-.301+n*.06,z,.017,.65,ceiling-.112);
  }
}

function chair(k:Kit,x:number,z:number,yaw:number,high=false){
  const { m,rect }=k;
  const f=localFace(x,z,yaw);
  k.footprint('upper',x,z,.187,.187,.535,.396);
  const seat=(material:Members,u:number,h:number,p:number,w:number,t:number,d:number)=>
    rect(material,f,u,y(h),p,w,t,d);
  // Five casters on a chrome star, mesh inset and curved shoulder roll.
  m.frame.strut(f(0,y(.069)),f(0,y(.464)),.073,6);
  for(let i=0;i<5;i++){
    const u=.306*Math.cos(2*pi*i/5),v=.306*Math.sin(2*pi*i/5);
    m.steel.strut(f(0,y(.154)),f(u,y(.078),v),.039);
    m.black.strut(f(u,y(0),v),f(u,y(.095),v),.059);
  }
  seat(m.black,0,.455,0,.509,.089,.469);
  for(const s of both){
    m.black.chain([f(s*.217,y(.412),-.024),f(s*.288,y(.527),-.013),f(s*.288,y(.703),-.011)],.037);
    seat(m.black,s*.291,.71,-.004,.066,.038,.326);
  }
  const top=high?1.241:1.045;
  const edge=(r:number,h:number,q:number)=>f(r,y(h),q);
  for(const s of both){
    m.black.chain([edge(s*.211,.45,-.159),edge(s*.236,.593,-.228),edge(s*.244,top-.025,-.312)],.039);
    m.black.quad(edge(0,.569,-.231),edge(.235*s,.569,-.22),edge(.237*s,top,-.314),edge(0,top,-.339));
  }
  seat(m.black,0,top,-.315,.519,.055,.063);
  if(high)seat(m.black,0,top-.056,-.319,.59,.214,.144);
  else {
    seat(m.frame,0,top+.086,-.317,.038,.188,.041);
    seat(m.black,0,top+.152,-.326,.24,.104,.069);
  }
}

function bench(k:Kit,x:number,z:number,columns:number){
  const { m,box }=k;
  const pitch=1.429,w=pitch*columns;
  k.footprint('upper',x,z,w,1.43,.673,.327);
  for(const s of both)k.footprint('upper',x+s*(w/2-.077),z,.116,1.367,.384,.25);
  box(m.oak,x,y(.751),z,w,.053,1.481);
  box(m.plaster,x,y(.61),z,w-.138,.235,.141);
  for(const s of both)box(m.plaster,x+s*(w/2-.077),y(.362),z,.107,.724,1.361);
  for(let i=0;i<columns;i++){
    const u=x-w*.5+pitch*(i+.5);
    const top=localFace(u,z,0);
    k.pane(m.smoke,top,-pitch*.497,pitch*.497,y(.806),y(1.136),0);
    for(const a of both)k.rect(m.steel,top,a*.485,y(.833),0,.059,.118,.034);
    for(const s of both){
      const dx=u+s*.419;
      k.footprint('upper',dx,z+s*.404,.387,.557,.404,.327);
      box(m.plaster,dx,y(.359),z+s*.404,.377,.692,.596);
      box(m.grey,dx,y(.333),z+s*.706,.336,.607,.019);
      for(let n=0;n<3;n++){
        box(m.oak,dx,y(.138+n*.202),z+s*.719,.341,.196,.019);
        box(m.steel,dx,y(.181+n*.202),z+s*.733,.103,.021,.019);
      }
      const bearing=(s>0?pi:0)+.101*Math.sin(i*75+z+s);
      const q=u-s*.129;
      chair(k,q,z+s*(1.088+.079*Math.cos(i*51+s)),bearing);
      if((i+(s===1?1:0))%3!==1)continue;
      // Small screens on a plinth. The occupancy is only illustrative.
      box(m.black,q,y(1.118),z+s*.237,.513,.301,.043);
      box(m.frame,q,y(.817),z+s*.243,.197,.033,.141);
      box(m.steel,q,y(.896),z+s*.238,.046,.175,.039);
      box(m.smoke,q,y(1.119),z+s*.26,.469,.26,.005);
      box(m.frame,q,y(.795),z+s*.557,.361,.034,.14);
    }
  }
}

function smallRooms(k:Kit){
  const { m,box }=k;
  const x=16.934,z=-14.142;
  k.footprint('upper',x,z,2.735,1.154,.727,.331);
  box(m.oak,x,y(.756),z,2.79,.076,1.137);
  for(const s of both){
    for(const d of both)m.oak.strut([x+s*1.151,y(.004),z+d*.468],[x+s*1.065,y(.72),z+d*.383],.081,6);
    chair(k,x+s*.461,z+.946,pi);
    chair(k,x+s*.484,z-.966,0);
    chair(k,x+s*1.762,z,s*pi/2,s===-1);
  }
  box(m.steel,x,y(.799),z,.538,.014,.137);
  for(const s of both)box(m.plaster,x+s*.72,y(.799),z+.297,.214,.012,.292);
  const cx=23.903,cz=-14.384;
  k.footprint('upper',cx,cz,2.247,1.058,.631,.341);
  box(m.oak,cx,y(.751),cz,2.36,.073,1.063);
  box(m.frame,cx,y(.378),cz+.265,1.642,.678,.078);
  for(const s of both)box(m.frame,cx+s*1.036,y(.356),cz,.092,.712,.973);
  chair(k,cx,cz-.824,.07,true);
  for(const s of both)chair(k,cx+s*.433,cz+.929,pi+s*.184);
  box(m.black,cx+.39,y(.99),cz+.264,.516,.342,.035);
  box(m.frame,cx+.39,y(.805),cz+.214,.398,.036,.187);
  for(const s of both)plant(k,[cx+s*.499,y(.156),-16.616],.271,false,s===1);
}

export function linjiangOffice(k: Kit) {
  shell(k);
  officeCeiling(k);
  const { m, box }=k;
  // Two long islands and a shorter return retain a clear route from the
  // office entry down the centre aisle to the river and both meeting rooms.
  bench(k,32.527,-13.401,5);
  bench(k,32.527,-7.067,3);
  bench(k,23.691,-6.581,2);
  smallRooms(k);
  const run=localFace(19.151,-6.36,pi/2);
  k.footprint('upper',19.151,-6.36,.649,3.78,.628,.499);
  k.rect(m.plaster,run,0,y(.521),0,3.774,1.042,.64);
  k.rect(m.marble,run,0,y(1.076),0,3.943,.072,.769);
  k.rect(m.cedar,run,0,y(.075),.317,3.739,.139,.032);
  k.rect(m.black,run,-.587,y(1.34),-.13,.603,.376,.039);
  k.rect(m.frame,run,-.587,y(1.147),-.132,.062,.104,.048);
  plant(k,[19.081,y(1.112),-5.128],.507);
  for(const [i,x] of [14.754,15.33,27.476,37.744].entries()){
    const pz=i<2?-5.42:-4.116;
    k.footprint('upper',x,pz,.501,.617,.517,.481);
    box(m.plaster,x,y(.964),pz,.514,1.929,.638);
    box(m.steel,x,y(1.276),pz-.331,.472,1.011,.036);
    box(m.smoke,x,y(1.269),pz-.352,.401,.885,.017);
    box(m.frame,x+.175,y(.732),pz-.346,.031,.233,.021);
  }
  for(const [x,z] of [[14.619,-10.53],[20.162,-7.988],[27.836,-15.978],[39.15,-3.994]]){
    k.footprint('upper',x,z,.185,.185,.518,.412);
    plant(k,[x,y(.003),z],.875,true);
  }
  const cooler=localFace(38.485,-16.073,0);
  k.footprint('upper',38,-16.073,1.446,.404,.487,.411);
  k.rect(m.plaster,cooler,0,y(.606),0,.486,1.212,.44);
  k.rect(m.frame,cooler,0,y(.913),.223,.32,.357,.026);
  for(const s of both)k.rect(s===1?m.rust:m.sign,cooler,s*.061,y(1.008),.275,.041,.097,.105);
  for(const [x,h] of [[38.485,1.212],[37.915,0],[37.437,0]]){
    k.round(m.smoke,[x,y(h+.342),-16.073],.197,.585,.198,12);
    k.round(m.sign,[x,y(h+.034),-16.073],.126,.068,.106,8);
    for(const t of [.111,.528])k.round(m.smoke,[x,y(h+t),-16.073],.208,.043,.208,12);
  }
  k.g.add(new THREE.TorusGeometry(.082,.016,5,10).rotateX(pi/2),m.jade.material,[38.485,y(1.278),-16.073]);
}
