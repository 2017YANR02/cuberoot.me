import { CylinderGeometry, DoubleSide, ExtrudeGeometry, IcosahedronGeometry, Shape, type Mesh } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, front, length, localFace, sides, type Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { dawnRedwoodWalk } from './space-shanghai-huabin-botany-avenue';
import { westBlueSite } from './space-shanghai-huabin-botany-blue';
import { gardenCrossings } from './space-shanghai-huabin-botany-bridges';
import { westCourtBuildings } from './space-shanghai-huabin-botany-court';
import { westCourt } from './space-shanghai-huabin-botany-court-plan';
import { botanyBase, botanySlab } from './space-shanghai-huabin-botany-grade';
import { lodgeBuildings } from './space-shanghai-huabin-botany-lodge';
import { westLodge } from './space-shanghai-huabin-botany-lodge-plan';
import { westNurserySite } from './space-shanghai-huabin-botany-nursery';
import { riverHouses } from './space-shanghai-huabin-botany-riverside';
import { westRiverside } from './space-shanghai-huabin-botany-riverside-plan';
import { westBankSite } from './space-shanghai-huabin-botany-west';
import { westApartments } from './space-shanghai-huabin-botany-wings';
import { westWings } from './space-shanghai-huabin-botany-wings-plan';
import { westRoofs } from './space-shanghai-huabin-botany-works';
import { westWorks } from './space-shanghai-huabin-botany-works-plan';
import {
  bonsai, eastNursery, hallPoint, nurseryPitch, nurserySpans, parkGrade, plantHall, potCourt,
  potCourtWalls, watersideRails,
} from './space-shanghai-huabin-botany-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { contains } from './space-shanghai-sightlines';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

type Place = typeof plantHall;
type Body = Place['bodies'][number];
function materials({g,finish}: ReturnType<typeof block>) {
  const city=civicFinishes(finish);
  const clear=new Members(g,city('low-iron-entry'));
  const roof=new Members(g,curtain(finish('Shaded glazing',0x384c55,.349,.283,.017),'pleat'));
  roof.material.side=DoubleSide;
  return {
    clear, roof, frames:new Members(g,city('steel')), flash:new Members(g,city('satin-steel')),
    iron:new Members(g,city('charcoal')), paving:new Members(g,city('pale-pavers')),
    mortar:new Members(g,exteriorFinish(finish('Ivory render',0xe6e2d6,.043,.817,.051),'dash')),
    shade:new Members(g,finish('Shade cloth',0x253232,.073,.768,.026)),
    timber:new Members(g,finish('Deep red joinery',0x4e342c,.092,.471,.073)),
    windows:new Members(g,curtain(finish('Exhibition windows',0x516a70,.27,.255,.013),'laminate')),
    charcoal:new Members(g,exteriorFinish(finish('Dark tile',0x414244,.146,.705,.03),'tile')),
    light:new Members(g,finish('Canopy lighting',0xffe3af,.178,.47,1.17)),
  };
}
type Trim = ReturnType<typeof materials>;
type Scene = ReturnType<typeof block> & { m: Trim; plot: Plot; plants: Plants; font: Font };

function house(spot: Place, title: string, assemble: (s: Scene, map?:ShanghaiPolygon[]) => void): ShanghaiSite {
  return {
    key:spot.key,ways:spot.ways,requires:spot.ways.length?undefined:[163798693],
    build(lots,material,font,_roads,map) {
      const site = block(title,spot.origin,lots,material), m=materials(site);
      const plot = new Plot(material,font,0,0,title+' borders'), plants=new Plants(plot);
      for (const points of spot.paving)
        botanySlab(site.g,points,spot.grade??parkGrade,m.paving.material);
      const scene={...site,m,plot,plants,font};
      if (spot.trees.length || spot.stands.length) {
        plot.surface('wood','bark',0x574739,.01,.97,.002);
        garden(scene,spot);
      }
      assemble(scene,map);
      for (const batch of Object.values(m)) batch.flush();
      plants.flush();
      const planting=plot.finish().children;
      if (planting.length) site.g.group.add(...planting);
      const group=site.group();
      for (const mesh of group.children as Mesh[]) mesh.geometry.rotateY(spot.yaw);
      return group;
    },
  };
}

// Shaded groups around the inner pond leave the bridge and paths open.
// Freestanding trees in the paved courts sit in individual stone wells.
function garden({m,plot,plants}: Scene, spot: Place) {
  spot.trees.forEach(([x,z,h,r,well],i)=>{
    const leafage=i%4===1 ? leaf.plane : leaf.camphor;
    if (well) {
      const f=localFace(x,z,0);
      box(f,m.frames,0,.139,0,1.726,.243,1.726);
      box(f,m.shade,0,.264,0,1.43,.045,1.43);
      plants.tuft(leaf.privet,x,.23,z,1.35,.64,6);
    } else {
      plants.bush(x,-.095,z,1.26,.9+plot.random()*.55,i%4===0);
      plants.tuft(leaf.spiraea,x+.72,-.081,z+1.1,1.83,.92,4);
    }
    plot.taper('wood',[x,botanyBase,z],[x,h*.69,z],.368,.183,6);
    for(let j=0;j<6;j++) {
      const a=j*Math.PI/3+i*2.39, u=Math.sin(a), v=Math.cos(a);
      const y=h*(.588+.117*plot.random());
      plot.taper('wood',[x,h*(.291+.043*j),z],[x+u*r*.56,y,z-v*r*.56],.161,.065,5);
      plants.spray(leafage,'tree',x+u*r*.55,y-h*.24,z-v*r*.55,r*1.436,h*.56,a,r*.178,.076);
      plants.spray(leafage,'tree',x+u*r*.66,y+h*.101,z-v*r*.66,r*1.319,h*.217,a,r*1.17,-.043,[0,1,0]);
    }
  });
}

// Potted trees on hollow stone pedestals. The three branches spread
// horizontally in distinct tiers above a curved trunk.
function collection({g,m,plot,plants}: Scene) {
  bonsai.stands.forEach(([x,z],i)=>{
    const f=localFace(x,z,0), h=.62+plot.random()*.23;
    const scale=.72+plot.random()*.4, lean=i%2?1:-1, bend=Math.sin(i*1.72);
    const tall=scale*(1.08+.241*bend), shoot=(.132+.16*Math.cos(i*.895))*lean;
    for (const side of [-1,1]) box(f,m.mortar,side*.334,h*.5,0,.161,h,.658);
    box(f,m.mortar,0,h,0,.9,.146,.746);
    const sides=i%3===1 ? 6 : 9, shade=i%4===0?m.charcoal:m.timber;
    const basin=new CylinderGeometry(.411,.309,.215,sides).scale(1,1,.77).translate(x,h+.18,z);
    const lip=new CylinderGeometry(.429,.418,.037,sides,1,true).scale(1,1,.77).translate(x,h+.267,z);
    g.add(basin,shade.material);
    g.add(lip,shade.material);
    plants.tuft(leaf.privet,x,h+.25,z,.542,.127,3,.076);
    const root=f(.103*lean,h+.276), fork=f(-.14*lean,h+.28+.427*tall);
    const high=f(shoot,h+.28+.845*tall);
    plot.taper('wood',root,fork,.171-.039*bend,.112,6);
    plot.taper('wood',fork,high,.105,.062,6);
    for(let j=0;j<3;j++) {
      const w=(1.305-.146*j-.23*bend)*scale;
      const u=x+(j===2 ? shoot+.034*lean : (j===1?.392:-.47+.125*bend)*scale*lean);
      const y=h+.28+(.457+j*.206+.053*Math.cos(i+j))*tall, v=z+(j-1)*.157;
      plot.taper('wood',j===2 ? high : fork,[u,y,v],.075,.034,5);
      for(let k=0;k<4;k++) {
        const a=k*Math.PI/2+.143*i+.168*j;
        plants.spray(leaf.camphor,'tree',u+w*.24*Math.sin(a),y-.079,v-w*.24*Math.cos(a),
          w,.411*scale,a,w*.427,.053*bend);
      }
    }
  });
}

// The many banks beside Longwu Road are under dark shade cloth. Stop at
// the outside skin. Reuse the folded construction for the three smaller
// roofs in the bonsai garden.
function nursery({g,m}: Scene, {points,height}: Body, spans: number[], pitch: number) {
  const [x,z]=points[0], eave=height-pitch*.277;
  botanySlab(g,points,.537,m.mortar.material);
  g.extrude({points},.529,eave-.648,m.shade.material);
  sides(points,(a,b,i,w)=>{
    const f=front(a,b), columns=Math.round(w/2.01);
    sheet(m.clear,f,.515,eave,-w/2,w/2,.028);
    for (let j=0;j<columns;j++) {
      const u=(j/columns-.5)*w;
      m.frames.strut(f(u,.46,.037),f(u,eave,.037),j%2 ? .047 : .093);
    }
    for (const y of [.518,1.27,eave-.74,eave])
      m.flash.strut(f(-w/2,y,.048),f(w/2,y,.048),.055,4,y===eave ? .179 : .069);
    if(i===points.length-2) {
      const u=w*.16;
      box(f,m.frames,u,1.56,.103,3.04,3.023,.138);
      for(const side of [-1,1]) sheet(m.windows,f,.53,2.85,u+side*.723-.672,u+side*.723+.672,.176);
      box(f,m.flash,u,3.174,.56,3.41,.146,1.187);
    }
  });
  spans.forEach((span,i)=>{
    const at=(u:number,t:number):Vec3 => [x+u,height-2*Math.abs(.5-t)*(height-eave),z+(i+t)*pitch];
    const n=Math.round(span/4.55);
    for(const v of [0,.5]) m.roof.quad(at(0,v),at(0,v+.5),at(span,v+.5),at(span,v),0,0,n,1);
    for (const u of [0,span]) m.clear.triangle(at(u,0),at(u,.5),at(u,1));
    for (let j=0;j<=n;j++) {
      const u=j*span/n;
      m.frames.chain([at(u,0),at(u,.5),at(u,1)],j===0||j===n?.114:.061);
    }
    m.frames.strut(at(0,.5),at(span,.5),.112);
    if (i) m.iron.strut(at(0,0),at(spans[i-1],0),.151,4,.096);
  });
}

// Recess the window strips behind shallow projecting fins. Two tall
// floors and a deep cornice face the pond. A glazed roof lantern sits
// above the south end of the exhibition hall.
function windowBays(m: Trim, f: Face, width: number, height: number, count: number) {
  const module=width/count, lo=height*.11, mid=height*.476, top=height*.854;
  for (let i=0; i<count; i++) {
    const u=(i+.5)*module-width/2, d=module*.408;
    for (const [lower,upper] of [[lo,mid-.55],[mid+.59,top]]) {
      sheet(m.frames,f,lower-.134,upper+.107,u-d-.132,u+d+.132,.044);
      sheet(m.windows,f,lower,upper,u-d,u+d,.068,3*i,0,3*i+3,1);
      for(const j of [-1,1])
        sheet(m.iron,f,lower,upper,u+j*d/3-.037,u+j*d/3+.037,.094);
      const y=upper-(upper-lower)*.258;
      sheet(m.iron,f,y-.046,y+.046,u-d,u+d,.099);
      box(f,m.mortar,u,lower-.113,.123,2*d+.324,.113,.271);
    }
    box(f,m.mortar,u-module/2+.135,height*.48,.197,.287,height*.933,.44);
  }
  box(f,m.frames,0,.382,.044,width,.736,.143);
  box(f,m.frames,0,mid+.348,.089,width,.141,.206);
  box(f,m.mortar,0,height*.898,.338,width+.714,.376,.751);
}
function rearStair({m}:Scene) {
  const run=(x:number,z:number,dx:number,dz:number,from:number,rise:number)=>{
    const length=Math.hypot(dx,dz), f=localFace(x,z,Math.atan2(dz,dx));
    const n=14, w=1.535;
    for(let i=0;i<n;i++) box(f,m.frames,(i+.5)*length/n,from+rise*(i+1)/n,0,length/n+.011,.071,w);
    for(const side of [-1,1]) {
      const a=side*w/2;
      for(const h of [-.011,1.094,2.391]) m.iron.strut(f(0,from+h,a),f(length,from+h+rise,a),.072,4,h<0?.196:.088);
      for(let j=0;j<=n;j++) {
        const u=length*j/n,y=from+rise*j/n;
        m.iron.strut(f(u,y,a),f(u,y+(j%7 ? 1.094 : 2.391),a),j%7 ? .037 : .088);
      }
      m.clear.quad(f(0,from+.032,a),f(0,from+2.391,a),f(length,from+rise+2.391,a),f(length,from+rise+.032,a));
    }
    m.clear.quad(f(0,from+2.391,-w/2),f(0,from+2.391,w/2),f(length,from+rise+2.391,w/2),f(length,from+rise+2.391,-w/2));
  };
  run(-13.612,-9.1,0,5.82,.022,2.239);
  run(-12.79,-2.43,3.59,0,2.261,2.238);
  const f=localFace(-13.61,-2.43,0);
  box(f,m.frames,0,2.218,0,1.671,.134,1.658);
  box(f,m.clear,0,4.653,0,1.67,.061,1.654);
  for (const x of [-.79,.79]) for (const z of [-.79,.79])
    box(f,m.iron,x,2.25,z,.113,4.85,.113);
  const landing=localFace(-9.2,-2.43,Math.PI/2);
  box(landing,m.frames,0,5.668,.233,1.786,2.474,.463);
  sheet(m.windows,landing,4.56,6.74,-.74,.74,.472,0,0,2,1);
  box(landing,m.flash,0,5.67,.495,.061,2.34,.061);
  for (const u of [-.14,.14]) box(landing,m.flash,u,5.49,.524,.038,.496,.102);
}
// Follow the actual western pond edge. Keep the foliage on land and
// the low stones at the waterline outside the bends of the footbridge.
function pondGarden({plants,plot,g,finish}: Scene, map: ShanghaiPolygon[]) {
  const water=map.find(p=>p.id==='way/152975084' && p.kind==='water');
  if (!water) return;
  const bank=water.points.map(hallPoint);
  const rock=exteriorFinish(finish('Pond limestone',0x857d70,.043,.891,.014),'dash');
  for(let i=1;i<bank.length;i++) {
    const a=bank[i-1],b=bank[i],len=length(a,b),count=Math.ceil(len/1.08);
    if(len<.01)continue;
    const dx=(a[1]-b[1])/len,dz=(b[0]-a[0])/len;
    for (let j=0;j<count;j++) {
      const [x,z]=between(a,b,(j+.5)/count);
      if(x> -21 || x< -55 || z>35 || z< -10 || z>22 && x> -44)continue;
      const sense=contains(bank,x+.15*dx,z+.15*dz)?1:-1;
      const h=.221+plot.random()*.284;
      const stone=new IcosahedronGeometry(1).rotateY(plot.random()*4)
        .scale(.42+plot.random()*.413,h,.49+plot.random()*.261);
      g.add(stone,rock,[x+.23*dx*sense,.069,z+.23*dz*sense]);
      const drift=.59+plot.random()*.58, tx=x-drift*dx*sense, tz=z-drift*dz*sense;
      plants.tuft(leaf.blade,tx,-.092,tz,1.66,.934,3,.185);
      if (j%3===1) plants.bush(tx,-.143,tz,1.124,.756+plot.random()*.682,i%3===1);
    }
  }
}

function terrace({m,g}:Scene) {
  for (const {points,height} of watersideRails) {
    botanySlab(g,points,.303,m.mortar.material);
    const [a,b,c,d]=points, across=length(a,b)>length(a,d);
    const start=between(a,across?d:b,.5),end=between(across?b:d,c,.5);
    const n=Math.ceil(length(start,end)/2.335);
    for (let j=0;j<=n;j++) {
      const [x,z]=between(start,end,(j+.064)/(n+.128));
      box(localFace(x,z,0),m.frames,0,(height+.3)/2,0,.136,height-.279,.136);
    }
    for(const y of [height-.316,height])
      m.iron.strut([start[0],y,start[1]],[end[0],y,end[1]],.077);
  }
}

function exhibition(s: Scene, map?:ShanghaiPolygon[]) {
  const {m,g,plants}=s;
  const [east,north,west]=plantHall.bodies;
  for(const body of [east,north,west]) {
    const {points,height}=body;
    const [x,z]=points[0], w=points[2][0]-x, d=points[2][1]-z;
    const u=x+w/2, v=z+d/2;
    g.box([w,height-.45,d],[u,height/2-.391,v],m.mortar.material);
    g.box([w+1.27,.358,d+1.21],[u,height-.612,v],m.charcoal.material);
    g.box([w+.81,.245,d+.76],[u,height-.357,v],m.iron.material);
    sides(points,(a,b,i,span)=>{
      if (body===north && i===1 || body===west && i===0) return;
      const f=front(a,b);
      windowBays(m,f,span,height,Math.max(2,Math.round(span/4.67)));
      box(f,m.charcoal,0,height-.194,.228,span+.676,.387,.361);
    });
  }
  const main=localFace(9.2,-9.16,-Math.PI/2);
  box(main,m.iron,0,2.547,.354,10.66,5.122,.716);
  sheet(m.windows,main,.076,4.956,-5.16,5.16,.723,0,0,7,1);
  for(let i=-3;i<=3;i++) box(main,m.flash,i*1.46,2.552,.76,.12,4.935,.129);
  for(const y of [.092,2.814]) box(main,m.frames,0,y,.765,10.65,.124,.109);
  for(const u of [-2.91,0,2.91]) {
    for(const j of [-1,1]) box(main,m.flash,u+j*.139,1.192,.802,.051,.918,.153);
    box(main,m.light,u,2.771,.819,1.79,.054,.048);
  }
  box(main,m.timber,0,5.209,3.266,12.91,.642,6.54);
  box(main,m.charcoal,0,5.576,3.278,13.35,.177,6.759);
  for(const u of [-4.12,0,4.12]) box(main,m.light,u,4.872,3.38,2.47,.091,.517);
  g.box([9.18,.37,11.64],[0,13.098,9.213],m.frames.material);
  const lantern=localFace(0,9.213,0);
  for(const side of [-1,1]) {
    const p=lantern(side*4.51,13.337,-5.73), q=lantern(side*4.51,13.337,5.73);
    const u=lantern(0,14.18,-5.73), v=lantern(0,14.18,5.73);
    m.roof.quad(p,q,v,u,0,0,5,8);
    for(let j=-4;j<=4;j++)
      m.flash.strut(lantern(0,14.18,1.43*j),lantern(side*4.51,13.337,1.43*j),.102);
    m.roof.triangle(lantern(-4.51,13.337,side*5.73),lantern(4.51,13.337,side*5.73),lantern(0,14.18,side*5.73));
  }
  box(lantern,m.flash,0,14.18,0,.149,.114,11.607);
  rearStair(s);
  terrace(s);
  pondGarden(s,map??[]);
  for (let i=0;i<14;i++) {
    const z=.46+i*1.71;
    plants.bush(-15.87+Math.sin(i),-.074,z,1.102,.882+.39*Math.sin(i),i%3===1);
    plants.tuft(leaf.spiraea,-56.92,-.092,z,2.652,1.053,4);
  }
  for (let j=0;j<20;j++) {
    const x=-65.31+2.536*j;
    plants.bush(x,-.095,-30.16,1.36,1.44+.42*Math.cos(j),j%3===0);
    plants.tuft(leaf.spiraea,x,-.078,-31.57,2.63,.981,4);
  }
}

// A circular opening beneath a rising tiled parapet. The arch meets
// the paving at the same two spring points as the collision boundary.
function moonGate({g,m,plants}:Scene) {
  const {x,z,half,gap,depth,height,rear}=potCourt;
  const cy=1.091, r=Math.hypot(gap,cy-parkGrade);
  const gate=new Shape(),rim=new Shape(),cap:Vec3[]=[];
  const arc=(radius:number,i:number)=>{
    const angle=Math.asin((cy-parkGrade)/radius);
    const t=Math.PI+angle-(Math.PI+2*angle)*i/32;
    return [radius*Math.cos(t),cy+radius*Math.sin(t)] as const;
  };
  gate.moveTo(-half,parkGrade);
  rim.moveTo(...arc(r-.01,0));
  for (let i=0;i<=32;i++) {
    gate.lineTo(...arc(r,i));
    if (i) rim.lineTo(...arc(r-.01,i));
  }
  for(let i=32;i>=0;i--) rim.lineTo(...arc(r+.139,i));
  rim.closePath();
  gate.lineTo(half,parkGrade);
  const tile=(u:number,y:number)=>{gate.lineTo(u,y);cap.push([x+u,y,z]);};
  tile(half,height);
  const ridge=(u:number)=>height+(Math.abs(u)<3.36 ? .552*(1+Math.cos(u*Math.PI/3.36)) : 0);
  for (let i=12;i>=-12;i--) tile(i*.28,ridge(i*.28));
  tile(-half,height);
  gate.closePath();
  g.add(new ExtrudeGeometry(gate,{bevelEnabled:false,depth}),m.mortar.material,[x,0,z-depth/2]);
  g.add(new ExtrudeGeometry(rim,{bevelEnabled:false,depth:depth+.086}),m.frames.material,[x,0,z-depth/2-.043]);
  m.charcoal.chain(cap,.527,4,false,.126);
  m.iron.chain(cap.map(([u,y,v]):Vec3=>[u,y+.111,v]),.294,4,false,.138);
  for (let i=-35;i<=35;i++) {
    const u=i*.223,v=ridge(u)+.011;
    m.charcoal.strut([x+u,v,z-.291],[x+u,v,z+.291],.183,6);
  }
  for (const [i,{points}] of potCourtWalls.entries()) {
    const [u,v]=points[0],w=points[2][0]-u,d=points[2][1]-v;
    const f=localFace(u+w/2,v+d/2,0);
    box(f,m.frames,i===0?-.164:i===1?.164:0,.086,0,w+(i<2?-.328:.054),.472,d+.056);
    if (i<2) continue;
    if(v===rear) {
      // A pair of open square lattice windows in the rear wall.
      for (const [a,b] of [[-half,-4.466],[-3.16,3.16],[4.466,half]])
        box(f,m.mortar,(a+b)/2,(height+.31)/2,0,b-a,height-.31,d);
      for (const j of [-3.813,3.813]) {
        box(f,m.mortar,j,.468,0,1.306,.327,d);
        box(f,m.mortar,j,(height+1.858)/2,0,1.306,height-1.858,d);
        for(let k=-2;k<=2;k++) {
          box(f,m.charcoal,j+k*.309,1.24,0,.064,1.261,.123);
          box(f,m.charcoal,j,1.24+k*.291,0,1.3,.064,.151);
        }
      }
    } else box(f,m.mortar,0,(height+.31)/2,0,w,height-.31,d);
    box(f,m.charcoal,0,height,0,w+.192,.126,d+.179);
    box(f,m.iron,0,height+.111,0,w,.138,d);
  }
  for (let i=0;i<10;i++) {
    const u=1.924+1.253*(i%5);
    plants.tuft(leaf.privet,x+(i%2?1:-1)*u,-.092,z-.898,1.577,.728,4,.141);
    plants.tuft(leaf.spiraea,x-7.1+1.54*i,-.1,rear+1.32,2.112,1.36,5,.128);
  }
  for (let i=0;i<16;i++) {
    const u=-29.85+i*4.591;
    plants.tuft(leaf.privet,u,-.1,u<16?-12.96:-17.54,4.814,1.141,5,.151);
  }
}

// Broad grey roofs with shallow eaves frame the little courtyard.
function museum(s: Scene) {
  const {g,m}=s;
  collection(s);
  moonGate(s);
  bonsai.bodies.forEach((body,i)=>{
    const {points,height}=body;
    const [x,z]=points[0], w=points[2][0]-x, d=points[2][1]-z;
    if(i>=3) { nursery(s,body,[w,w,w],d/3); return; }
    const h=height*.648;
    g.box([w,h+.182,d],[x+w/2,(h-.182)/2,z+d/2],m.mortar.material);
    const f=localFace(x+w/2,z+d/2,0), r=w/2+1.181, t=d/2+1.112;
    box(f,m.iron,0,h-.045,0,2*r,.086,2*t);
    for(const sign of [-1,1]) {
      const a=f(-r,h,sign*t), b=f(r,h,sign*t);
      const p=f(-r*.74,height,0), q=f(r*.74,height,0);
      if(sign>0) m.charcoal.quad(b,q,p,a);
      else m.charcoal.quad(a,p,q,b);
      m.iron.strut(a,b,.282,4,.339);
      m.iron.strut(a,p,.237); m.iron.strut(b,q,.237);
      const peak=sign>0?q:p;
      m.charcoal.triangle(f(sign*r,h,-sign*t),peak,f(sign*r,h,sign*t));
      box(f,m.iron,sign*r,h,0,.232,.33,2*t);
    }
    box(f,m.iron,0,height,0,1.51*r,.29,.359);
    if(i!==1) {
      const sign=i===0?1:-1, u=i===0?x+w:x;
      const circle=localFace(u,7.421,-sign*Math.PI/2);
      const opening=new CylinderGeometry(1.167,1.167,.148,24).rotateZ(Math.PI/2);
      g.add(opening.translate(u,2.143,7.421),m.iron.material);
      for(let step=-3;step<=3;step++) {
        const k=step*.305, len=2*Math.sqrt(1.087**2-k*k);
        box(circle,m.frames,k,2.143,.108,.071,len,.087);
        box(circle,m.frames,0,2.143+k,.137,len,.071,.087);
      }
      box(circle,m.timber,0,h-.438,0,7.69,.323,.643);
      box(circle,m.iron,0,.147,0,7.69,.325,.33);
    }
    sides(points,(p,q,j,span)=>{
      if (i===1 && j%2 || i===0 && j===1 || i===2 && j===3) return;
      const face=front(p,q), n=Math.round(span/3.454);
      const pitch=span/n;
      for(let k=0;k<n;k++) {
        const u=pitch*(k+.5)-span/2;
        if(i===1 && j===2 && Math.abs(u)<pitch) {
          box(face,m.timber,u,h*.406,.07,pitch-.024,h*.813,.215);
          sheet(m.windows,face,.28,h*.777,u-pitch*.449,u+pitch*.449,.213,k*2,0,k*2+2,1);
          for(const a of [-.146,.146]) box(face,m.flash,u+a,1.36,.249,.038,.731,.104);
          box(face,m.timber,u,1.678,.213,.093,3.311,.101);
          box(face,m.timber,u,2.711,.236,pitch-.029,.16,.158);
          box(face,m.light,u,h-.307,.786,1.403,.065,.158);
          continue;
        }
        box(face,m.timber,u,h*.437,.06,pitch*.806,h*.784,.204);
        sheet(m.windows,face,.684,h*.77,u-pitch*.363,u+pitch*.363,.174,k*3,0,k*3+3,1);
        for (let c=-2;c<=2;c++) box(face,m.timber,u+c*pitch*.125,h*.46,.203,.072,h*.638,.089);
        box(face,m.timber,u,h*.582,.209,pitch*.742,.099,.123);
      }
      box(face,m.timber,0,h-.427,.25,span+.51,.261,.56);
      if(i===1 && j===2) box(face,m.iron,0,.083,.063,span+.085,.146,.197);
      else box(face,m.iron,0,.154,.063,span+.085,.322,.197);
    });
  });
}

export const huabinBotanySites: ShanghaiSite[] = [
  house(eastNursery,'Longwu Road greenhouse',s=>nursery(s,eastNursery.bodies[0],nurserySpans,nurseryPitch)),
  house(plantHall,'Botanical Garden Plant Building',exhibition),
  house(bonsai,'Bonsai Museum and glasshouses',museum),
  dawnRedwoodWalk,
  ...gardenCrossings,
  westNurserySite,
  westBankSite,
  house(westWorks,'Western riverside roofs',westRoofs),
  westBlueSite,
  house(westWings,'Luocheng Road apartments',westApartments),
  house(westRiverside,'Upper Zhangjiatang banks',riverHouses),
  house(westCourt,'Longchuan North Road east side',westCourtBuildings),
  house(westLodge,'West garden gate buildings',lodgeBuildings),
];
