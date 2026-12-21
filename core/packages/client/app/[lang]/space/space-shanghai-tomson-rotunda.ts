import { exteriorFinish } from './space-shanghai-finishes';
import * as THREE from 'three';
import type { TomsonCourt } from './space-shanghai-tomson-garden';
import { front, length, localFace, panel, wall, type Point } from './space-shanghai-block';
import { member } from './space-shanghai-walkway';

export function tomsonRotunda(site:TomsonCourt){
  const {outline,slab,marble,pale,limestone,circle}=site;
  const hall=outline(964405398);
  slab(hall,.075,.216,marble);
  slab(hall,4.377,1.128,limestone,[circle([0,0],7.626,60)]);
  slab(hall,5.49,.152,pale,[circle([0,0],7.626,60)]);
  const {g,box,disc,ring,pt,plan,glass,shadow,bronze,light,gold,grass,finish}=site;
  const o:Point=[0,0];
  const walnut=finish('Walnut',0x583322,.203,.448,.08);
  const chrome=exteriorFinish(finish('Silver',0xa8a8a2,.837,.185,.093),'silver');
  const opal=exteriorFinish(finish('Opal dome',0xe4e6dc,.14,.384,.158),'opal');
  const carpet=finish('Runner',0x9a2e26,0,.82,.097);
  const leaf=finish('Cypress',0x263f25,.05,.83,.071);
  const tau=Math.PI*2;
  const radial=(r:number,t:number):Point=>[Math.cos(t)*r,Math.sin(t)*r];
  const node=(r:number,t:number,y:number):[number,number,number]=>[r*Math.cos(t),y,r*Math.sin(t)];
  const cove=(r:number,w:number,y:number,h:number,m:THREE.Material)=>ring(o,y,r,w,h,m,60);

  // Only frame the external perimeter. The two perpendicular links share
  // walls with the residential towers. Leave their short joining edges open.
  for(let i=0;i<hall.length;i++){
    if(i===2||i===14)continue;
    const a=hall[i], b=hall[(i+1)%hall.length], w=length(a,b), face=front(a,b);
    const bays=Math.ceil(w/1.913);
    const entry=i===18||i===19;
    const service=i===1||i===13||i===16||i===17;
    const sides=service?walnut:glass;
    for(let j=0;j<bays;j++){
      const u=w*(.5-(j+.5)/bays);
      const centre=entry&&Math.hypot(face(u,0)[0],face(u,0)[2])<10.56;
      if(!centre){
        panel(g,face,[w/bays-.03,4.17,service?.22:.036],[u,2.326,0],sides);
        panel(g,face,[w/bays,.257,.282],[u,.36,0],shadow);
        panel(g,face,[w/bays,.163,.272],[u,3.472,0],bronze);
      }
      panel(g,face,[.101,4.241,.164],[u+w/bays*.5,2.37,0],bronze);
    }
    panel(g,face,[w,.16,.284],[0,4.336,0],bronze);
    panel(g,face,[w,.077,.331],[0,4.441,0],gold);
    panel(g,face,[w,.11,.427],[0,5.399,0],bronze);
    panel(g,face,[w,.133,.351],[0,5.639,0],pale);
  }
  for(const i of [0,1,3,6,9,12,13,16,18]){
    const [x,z]=hall[i];
    g.box([.614,4.31,.642],[x,2.299,z],pale);
    g.box([.698,.672,.707],[x,.585,z],shadow);
    g.box([.778,.337,.784],[x,4.181,z],gold);
  }
  for(const [u,v,r] of [[-6.66,-6.91,1.967],[2.511,-16.536,2.07],[-6.538,14.441,2.42]]){
    box(u,v,5.639,r*2.61,r*3.1,.073,grass);
  }
  // The ceiling steps up in two concentric rings. The underside has one
  // row of recessed lamps and another row of bronze sockets at the spring.
  cove(8.219,.879,4.174,.297,pale);
  cove(7.632,.36,4.414,1.029,marble);
  cove(7.364,.15,4.392,.083,light);
  cove(7.519,.221,5.385,.164,gold);
  cove(7.752,.631,5.512,.127,pale);
  cove(7.976,.787,5.621,.263,bronze);
  cove(7.676,.579,5.833,.117,gold);
  for(let i=0;i<30;i++){
    const t=.77+(i+.5)*tau/30;
    disc(radial(7.747,t),4.134,.128,.057,shadow,12);
    disc(radial(7.747,t),4.121,.082,.016,light,12);
    const face=localFace(0,0,t-Math.PI/2);
    panel(g,face,[.232,.246,.131],[0,4.979,7.258],bronze);
    panel(g,face,[.113,.144,.148],[0,4.975,7.239],light);
  }
  for(let j=0;j<8;j++){
    const t=.77+(j+.5)*tau/8, p=radial(8.269,t);
    disc(p,.278,.563,.257,shadow,20);
    disc(p,.532,.476,.134,gold,20);
    disc(p,.663,.357,3.19,limestone,20,.421);
    disc(p,3.853,.444,.133,gold,20);
    disc(p,3.983,.569,.407,pale,20);
  }

  // Concentric marine glazing bars, five hoops and paired radial members
  // under translucent opal panes. Build the underside as well as the roof
  // so that the dome is legible both inside and from the towers.
  const profile=(r:number)=>5.898+Math.sqrt(11.494**2-r*r)-Math.sqrt(11.494**2-7.421**2);
  const hoops=[7.421,6.272,4.871,3.473,2.284,1.052];
  for(let j=0;j<hoops.length;j++){
    const r=hoops[j], y=profile(r), q=hoops[j+1];
    cove(r+.077,.159,y-.118,.19,j%2?bronze:gold);
    if(!q)continue;
    const l=circle(o,r,60), h=circle(o,q,60);
    wall(g,l,y,profile(q),opal,h);
    wall(g,l.slice().reverse(),y-.052,profile(q)-.052,opal,h.slice().reverse());
    for(let i=0;i<30;i++){
      const t=.770241+i*tau/30;
      member(g,bronze,node(r,t,y+.011),node(q,t,profile(q)+.011),.069,.189);
      for(const offset of [-.064,.064]){
        member(g,chrome,node(r,t+offset/r,y-.094),node(q,t+offset/q,profile(q)-.094),.039,.047);
      }
      const p=radial(r,t);
      disc(p,y-.247,.094,.17,bronze,10);
      disc(p,y-.272,.067,.029,light,10);
    }
  }
  const apex=profile(1.052);
  cove(1.085,.199,apex-.437,.561,bronze);
  cove(.924,.063,apex-.454,.141,light);
  disc(o,apex-.06,.928,.096,opal,30);
  disc(o,apex-.324,.216,.43,gold,24);
  for(let j=0;j<10;j++)member(g,bronze,node(.164,tau*j/10,apex-.233),node(.951,tau*j/10,apex-.233),.05);

  // Fan-shaped marble inlay. A simple two-colour rosette remains visible
  // below the polished sculptures, even in the shadow of the portico.
  disc(o,.29,7.397,.014,marble,60);
  for(const r of [1.14,1.27,1.46,3.573,3.689,5.556,5.652,7.178]){
    cove(r,.056,.299,.019,bronze);
  }
  for(let i=0;i<24;i++){
    const t=(i+.5)*tau/24+.77;
    for(const [a,b,r,k] of [[1.562,3.474,.076,0],[3.829,5.452,.083,.118]]){
      const pts=[radial(a,t+k-.053),radial(b,t+k-r),radial(b,t+k+r),radial(a,t+k+.053)];
      slab(pts,.302,.012,pale);
    }
    const v=.937;
    slab([radial(.129,t),radial(.719,t-.102),radial(v,t),radial(.719,t+.102)],.301,.014,i%2?pale:gold);
  }
  for(const [x,z,yaw,scale] of [[2.55,1.377,2.927,1.021],[.464,-2.74,1.742,.954]]){
    const [u,v]=pt(x,z);
    const cast=localFace(u,v,yaw);
    const volume=(a:number,h:number,b:number,w:number,d:number,size:number,lean:number)=>{
      const shape=new THREE.SphereGeometry(1,20,12);
      const vertices=shape.getAttribute('position');
      for(let i=0;i<vertices.count;i++){
        const X=vertices.getX(i),Y=vertices.getY(i),Z=vertices.getZ(i);
        const f=1+.065*Math.sin(4*X+Y)*Math.cos(3*Z)+.064*Math.sin(Y*6+.824);
        const p=(x:number)=>Math.sign(x)*Math.abs(x)**.813;
        vertices.setXYZ(i,p(X)*w*f,p(Y)*size,p(Z)*d*f);
      }
      shape.scale(scale,scale,scale).rotateZ(lean).rotateY(-yaw);
      shape.computeVertexNormals();
      g.add(shape,chrome,cast(a*scale,.323+scale*h,b*scale));
    };
    volume(-.126,.38,0,.639,.689,.398,.16);
    volume(-.154,.912,0,.595,.712,.729,-.197);
    volume(-.079,1.617,.039,.437,.46,.493,.25);
    for(const side of [-1,1]){
      volume(.437,.351,side*.431,.679,.28,.186,.109);
      volume(1.004,.487,side*.437,.171,.218,.192,.482);
      volume(-.083,1.287,.642*side,.419,.208,.282,-.267);
      volume(.387,1.178,.601*side,.528,.192,.148,.128);
    }
    const [a,h,b]=cast(-.1*scale,.31+2.08*scale);
    disc([a,b],h-.071,.269,.143,chrome,24,.219);
    disc([a,b],h+.065,.242,.014,shadow,20);
    for(let i=0;i<29;i++){
      const t=2.399*i,r=Math.sqrt(i/29);
      const blade=new THREE.SphereGeometry(.051,6,5).scale(1,4.742,.387);
      blade.rotateZ(r*1.071).rotateY(t);
      g.add(blade,i%4===0?grass:leaf,[a-.219*Math.cos(t)*r,h+.267-.11*r,b+.219*Math.sin(t)*r]);
    }
  }

  // The outer west bay has a flat metal canopy with a 3 by 4 strip of
  // clear roof lights. Paired soffit fittings flank the covered path.
  box(-14.292,0,.121,8.772,10.493,.154,marble);
  box(-12.026,0,.272,4.872,3.736,.021,carpet);
  for(const side of [-1,1]){
    box(-11.933,side*1.813,.284,4.813,.082,.013,gold);
    box(-14.263,side*3.504,3.829,8.69,2.418,.442,bronze);
    box(-14.263,side*4.726,3.861,8.721,.087,.164,gold);
    box(-10.086,side*4.29,.282,.749,.764,3.627,limestone);
    box(-10.167,side*2.556,.254,.56,.46,3.518,bronze);
    box(-10.365,side*2.556,.219,.222,.297,3.607,gold);
    box(-10.203,side*1.161,3.213,.249,2.392,.397,bronze);
    box(-10.095,side*1.252,.295,.066,2.46,2.935,glass);
    for(const u of side<0?[0,1.264,2.451]:[1.264,2.451])box(-10.195,side*u,.29,.175,.088,2.971,bronze);
    box(-10.309,side*.184,1.035,.059,.053,1.084,gold);
    for(let i=0;i<4;i++) for(const z of [2.978,4.03]){
      const p=pt(-11.171-i*2.047,z*side);
      disc(p,3.79,.176,.053,shadow,16);
      disc(p,3.769,.128,.036,light,16);
    }
    const p=pt(-11.158,side*3.687);
    disc(p,.246,.467,.241,shadow,12);
    disc(p,.418,.651,.649,bronze,12,.386);
    disc(p,.986,.711,.13,gold,12);
    disc(p,1.087,.584,.079,shadow,12);
    for(let i=0;i<7;i++) disc(p,1.148+i*.29,.407-i*.065,.589,leaf,12,.591-i*.068);
    for(let j=0;j<149;j++){
      const a=j*2.399,h=j/149,r=.541-.489*h;
      const tip=new THREE.IcosahedronGeometry(.131-.055*h,0).scale(1,1.54,.913);
      g.add(tip,j%5?leaf:grass,[p[0]+Math.cos(a)*r,1.274+2.179*h,p[1]+Math.sin(a)*r]);
    }
  }
  for(let i=0;i<=4;i++)box(-10.124-i*2.018,0,3.978,.111,4.682,.178,gold);
  for(let i=0;i<=3;i++)box(-14.187,(i-1.5)*1.534,3.943,8.334,.117,.239,bronze);
  for(let i=0;i<4;i++) for(let j=0;j<3;j++)box(-11.133-i*2.018,(j-1)*1.534,4.045,1.923,1.43,.039,glass);
  box(-18.41,0,3.857,.428,9.558,.448,bronze);
  box(-18.62,0,4.092,.074,9.593,.094,gold);
  for(const side of [-1,1]){
    for(const x of side===1?[-8.023]:[1.52]){
      const z=side*11.797;
      box(x,z,.31,2.181,.836,.264,walnut);
      box(x,z,.58,2.041,.769,.203,marble);
      box(x,z+side*.361,.711,2.183,.137,.548,walnut);
      for(const d of [-1,1])box(x+d*1.043,z,.473,.125,.86,.539,walnut);
    }
  }
  for(let j=0;j<2;j++){
    const r=5.78-j*.288;
    slab(plan([[-19.77+j*.44,-r],[-16,-r],[-16,r],[-19.77+j*.44,r]]),.061+.076*j,.078,limestone);
  }
}
