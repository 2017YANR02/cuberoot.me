import * as THREE from 'three';
import {
  between, front, length, localFace, removeCollinearCaps, scaled, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { rotaryDoor } from './space-shanghai-tower-fittings';
import {
  bow, bowPath, ceiling, frontX, frontZ, ground, level, lobby, pair, pi, podium, rear, wing, xyz, type Marine,
} from './space-shanghai-marine-tower-kit';

// The shared font has the two components of 舶. Fit them as one piece
// of metalwork, without changing the typeface used by other buildings.
function hullLetter(k:Marine,f:Face,x:number,y:number) {
  const {g,m,font}=k;
  const left=font.generateShapes('船',1).filter(shape=>
    new THREE.Box2().setFromPoints(shape.getPoints()).max.x<.65);
  for (const [shapes,scale,offset] of [[left,1,-.692],[font.generateShapes('白',1),.57,-.088]] as const) {
    const geo=new THREE.ExtrudeGeometry(shapes,{depth:.121,bevelEnabled:false,curveSegments:2});
    removeCollinearCaps(geo);
    const a=f(x-.01,y),b=f(x+.01,y);
    geo.scale(scale,1,1).translate(offset,-.501,0).scale(1.694,1.725,1);
    g.add(geo.rotateY(-Math.atan2(b[2]-a[2],b[0]-a[0])),m.gold.material,f(x,y,.206));
  }
}

function names(k:Marine) {
  const {m,text}=k;
  const y=level(6)+1.46;
  const letters=['中','国','船','舶','大','厦'];
  letters.forEach((ch,i)=>{
    const x=(i-2.5)*4.57;
    if(ch==='舶') hullLetter(k,bow,x,y);
    else text(m.gold,bow,ch,[x,y,.206],2.45,2.16,.121);
    for(const d of [-.63,.63]) {
      m.graphite.strut(bow(x+d,level(6)-.052,-.027),bow(x+d,y+.66,.091),.068);
      m.graphite.strut(bow(x+d,level(6)+.023,-1.17),bow(x+d,y-.149,.086),.064);
      m.bronze.strut(bow(x+d,y-.154,.052),bow(x+d,y-.154,.237),.094);
    }
  });
  for(const s of pair) {
    const x=8.49*s;
    for(const h of [18.146,19.084]) {
      const path=Array.from({length:10},(_,j)=>bow(x+(j-4.5)*1.267,h,.169));
      m.bronze.chain(path,.057);
    }
    text(m.gold,bow,s<0?'MARINE':'TOWER',[x,18.6,.199],10.45,1.586,.15);
  }
}

function curvedFront(k:Marine) {
  const {m,bar,sheet,slab,box}=k;
  const top=level(6);
  for(let i=0;i<20;i++) {
    const a=bowPath[i],b=bowPath[i+1],f=front(a,b),w=length(a,b);
    const middle=i===9||i===10;
    const jamb=i===0||i===19;
    if(jamb) {
      bar(m.basalt,f,0,(top+lobby)*.5,-.097,w+.019,top-lobby,.331);
      continue;
    }
    const head=middle?8.23:ceiling;
    sheet(m.clear,f,0,lobby,head,0,w);
    for(const h of [lobby+.15,2.95,5.29,7.68,10.09,12.37]) {
      if(h<head) bar(m.mullion,f,0,h,-.02,w+.012,.085,.143);
    }
    if(middle) {
      bar(m.granite,f,0,(8.23+top)/2,.145,w+.017,top-8.23,.428);
      bar(m.basalt,f,0,8.202,.106,w+.04,.097,.54);
    } else {
      sheet(m.obsidian,f,0,ceiling,top,.042,w,i,3,1,2);
      for(const h of [13.11,16.73,19.97]) {
        bar(m.mullion,f,0,h,.047,w+.015,.992,.124);
        bar(m.metal,f,0,h-.52,.103,w+.009,.048,.08);
      }
      for(const h of [14.97,18.34]) {
        const drop=.58+((i*17+Math.floor(h)*5)%9)*.158;
        if(i%4!==0) bar(m.metal,f,0,h+.956-drop/2,.062,w-.177,drop,.019);
      }
    }
    if (i!==10) bar(m.mullion,f,-w/2,(head+lobby)/2,-.043,.091,head-lobby,.157);
    else m.mullion.strut(bow(0,lobby),bow(0,8.23),.12);
    if(!middle) bar(m.metal,f,-w/2,(top+ceiling)/2,.117,.065,top-ceiling,.097);
    if(i===8||i===11) {
      const u=i===8?-w/2:w/2;
      bar(m.granite,f,u,(lobby+top)/2,.076,.391,top-lobby,.643);
      bar(m.basalt,f,u,lobby+.22,.073,.447,.443,.68);
    }
    bar(m.metal,f,0,top+.056,.055,w+.013,.127,.24);
  }
  for(const s of pair) {
    const x=bowPath[0][0];
    box(m.basalt,s*(frontX+x)/2,(lobby+top)*.5,frontZ-.167,frontX-x+.013,top-lobby,.476);
  }
  // Top edge of the curved podium returns to the two flat banks.
  slab(m.basalt,[...bowPath,[0,frontZ-.1]],top-.273,top);
  names(k);
}

// Shops 101 and 102 in the two dark flanks. The shared outline font
// lacks 津 and 门, so their channel strokes are formed directly in metal.
function bankFascia(k:Marine,f:Face,w:number,east:boolean) {
  const {m,bar,text}=k;
  const y=6.77;
  bar(m.white,f,0,y,.224,w,1.292,.259);
  if(east) bar(m.blue,f,.642,y,.368,w-1.36,1.247,.041);
  const b=east?m.white:m.mullion;
  const label=east?'天津银行':'厦门国际银行';
  for(const [i,ch] of [...label].entries()) {
    const x=.642+(i-(label.length-1)/2)*.971;
    const stroke=(points:Plan)=>b.chain(points.map(([u,v])=>f(x+u,y+v,.426)),.071);
    if(ch==='门') {
      stroke([[-.296,.38],[-.194,.272]]);
      stroke([[-.325,.189],[-.325,-.338]]);
      stroke([[-.103,.317],[.304,.317],[.304,-.335],[.158,-.335]]);
    } else if(ch==='津') {
      stroke([[-.345,.359],[-.251,.288]]);
      stroke([[-.39,.157],[-.264,.071]]);
      stroke([[-.38,-.307],[-.25,-.099]]);
      stroke([[.079,.372],[.079,-.389]]);
      stroke([[-.14,.279],[.273,.279],[.273,.029],[-.142,.029]]);
      for(const v of [.163,-.105,-.231]) stroke([[-.189,v],[.353,v]]);
    } else text(b,f,ch,[x,y,.41],.767,.709,.036);
  }
  const u=-w*.413;
  if(east) {
    for(const d of [-.178,.178]) m.blue.strut(f(u-.15+d,y-.293,.391),f(u+.155+d,y+.292,.391),.162);
    for(const d of [-.331,.331]) bar(m.blue,f,u+d,y,.391,.056,.584,.091);
  } else {
    const band=Array.from({length:14},(_,i)=>f(u+.383*Math.sin(i*pi/7),y+.383*Math.cos(i*pi/7),.392));
    m.blue.chain(band,.098,4,true);
    for(const d of [-.11,.11]) m.blue.strut(f(u-.24,y-.107+d,.383),f(u+.24,y+.107+d,.383),.103);
  }
  bar(m.blue,f,0,4.284,1.353,4.733,.427,.112);
  text(m.white,f,east?'BANK OF TIANJIN':'XIB',[0,4.281,1.417],east?4.156:.855,.257,.024);
}

function sideEntrances(k:Marine) {
  const {m,sheet,bar}=k;
  const pairs:[Point,Point][]=[[wing[1],wing[2]],[wing[2],wing[3]],[wing[4],wing[5]],[wing[5],wing[0]]];
  for (let i=0;i<pairs.length;i++) {
    const [a,b]=pairs[i],w=length(a,b),f=front(a,b);
    const shops=i===0||i===3;
    sheet(m.obsidian,f,0,lobby,ceiling,-.134,w,i*10,0,10,3);
    for(let j=0;j<=5;j++) {
      const end=!j||j===5;
      const x=(j/5-.5)*w+(end?(j?-.465:.465):0);
      bar(m.basalt,f,x,(ceiling+ground)/2,-.056,end?.946:.337,ceiling-ground,.464);
      if(!end) bar(m.bronze,f,x,3.35,.188,.049,6.18,.036);
    }
    for (const y of [1.015,6.74,10.88,12.9]) {
      bar(m.basalt,f,0,y,-.091,w,y<12?1.37:.46,.304);
      bar(m.metal,f,0,y+(y<12?.68:.214),.075,w,.046,.066);
    }
    if(!shops) continue;
    bankFascia(k,f,w*.471,i===3);
    for(const x of [-1.62,1.62]) {
      bar(m.metal,f,x,2.51,.102,.139,3.72,.261);
      bar(m.mullion,f,x*.5,2.32,.017,1.58,3.16,.181);
      sheet(m.clear,f,x*.5,.803,3.812,.128,1.41);
      bar(m.metal,f,x*.153,2.191,.246,.05,.62,.072);
    }
    bar(m.metal,f,0,4.306,.536,4.38,.278,1.62);
    for(let j=0;j<3;j++) {
      bar(m.court,f,0,lobby-.14*j-.07,j?1.329+.348*(j-1):.575,4.017+.356*j,.14,j?.349:1.153);
      bar(m.basalt,f,0,lobby-.14*j-.051,1.162+.348*j,4.016+.356*j,.097,.047);
    }
  }
}

// https://www.lezubangong.com/loupan/l2922 — the three banks of recessed
// lights follow the folds of the drop-off canopy. Joint widths estimated.
function canopy(k:Marine,head:number) {
  const {m,slab}=k;
  const lintel:Plan=[[-14.48,-13.34],[-14.48,-16.46],[-2.95,-20.13],[2.95,-20.13],
    [14.48,-16.94],[14.48,-13.78]];
  slab(m.granite,lintel,head,head+.575);
  slab(m.mullion,scaled(lintel,.9995,[0,-16]),head-.044,head+.006);
  const atX=(a:Point,b:Point,x:number)=>between(a,b,(x-a[0])/(b[0]-a[0]));
  const back=[atX(rear[0],rear[1],lintel[1][0]),...rear.slice(1,-1),atX(rear[4],rear[5],lintel[4][0])];
  const lip=[lintel[1],atX(lintel[1],lintel[2],back[1][0]),lintel[2],
    lintel[3],atX(lintel[3],lintel[4],back[4][0]),lintel[4]];
  for(let i=0;i<lip.length-1;i++) {
    const lit=i>0&&i<lip.length-2, bays=lit?6:3;
    const point=(u:number,v:number)=>between(between(back[i],back[i+1],u),between(lip[i],lip[i+1],u),v);
    const gap=.012/length(lip[i],lip[i+1]);
    for(let j=0;j<bays;j++) for(let row=0;row<3;row++) {
      const l=j/bays+gap,r=(j+1)/bays-gap,a=row/3+.004,b=(row+1)/3-.004;
      const corners=[point(l,a),point(l,b),point(r,b),point(r,a)];
      const bottom=corners.map(p=>xyz(p,head-.072));
      const top=corners.map(p=>xyz(p,head-.041));
      m.white.quad(bottom[0],bottom[1],bottom[2],bottom[3]);
      for(let n=0;n<4;n++) {
        const next=(n+1)%4;
        m.white.quad(bottom[n],top[n],top[next],bottom[next]);
      }
      if(!lit) continue;
      // A flared dark throat sets the diffuser back above the metal rim.
      const [x,z]=point((l+r)/2,(a+b)/2);
      const ring=(t:number,radius:number,drop:number)=>xyz([x+radius*Math.cos(t),z+radius*Math.sin(t)],head-drop);
      for(let n=0;n<8;n++) {
        const p=n*pi/4,q=(n+1)*pi/4;
        const s=ring(p,.084,.081),t=ring(q,.084,.081),u=ring(p,.106,.108),v=ring(q,.106,.108);
        m.lamp.triangle([x,head-.081,z],s,t);
        m.mullion.quad(s,u,v,t);
        m.metal.quad(u,ring(p,.128,.071),ring(q,.128,.071),v);
      }
    }
  }
}

function rearDoors(k:Marine) {
  const {m,bar,box,slab,sheet,door}=k;
  const doorZ=-16.7;
  const head=6.68;
  canopy(k,head);
  for(let i=0;i<rear.length-1;i++) {
    const a=rear[i],b=rear[i+1],w=length(a,b),f=front(a,b);
    const doors=i===2, edge=i===0||i===4;
    if(!doors) {
      sheet(edge?m.obsidian:m.clear,f,0,lobby,head,0,w,i*5,0,5,1);
      const bays=Math.round(w/1.82);
      for(let j=0;j<bays;j++) bar(m.mullion,f,w*(j/bays-.5),(head+lobby)/2,-.027,.078,head-lobby,.131);
      for(const y of [1.801,4.02,6.37])
        bar(y===1.801?m.blue:m.mullion,f,0,y,.014,w,.071,.068);
    } else {
      sheet(m.clear,f,0,3.434,head,0,w);
      bar(m.metal,f,0,3.335,.017,w,.214,.233);
      bar(m.mullion,f,0,4.02,.014,w,.071,.068);
      for(const u of [-1.26,1.26]) bar(m.mullion,f,u,5.022,0,.068,3.233,.133);
    }
    sheet(m.obsidian,f,0,head,ceiling,-.083,w,i*6,2,6,2);
    for(const y of [7.216,10.25,12.85]) bar(m.basalt,f,0,y,-.054,w,y>12?.55:.85,.349);
    for(let j=0;j<4;j++) bar(m.basalt,f,(j/4-.5)*w,9.901,0,.253,6.361,.273);
  }
  for(const s of pair) {
    box(m.marble,s*3.326,3.631,-16.141,.95,6.084,.786,-s*.287);
    box(m.metal,s*2.761,1.986,doorZ,.062,2.721,.138);
    box(m.metal,s*1.31,1.986,doorZ,.065,2.721,.137);
    // Pivoted side leaves sit open alongside the revolving door.
    const f=localFace(s*2.719,doorZ+.614,pi*.5);
    sheet(m.clear,f,0,lobby+.055,3.209,0,1.226);
    for(const y of [.716,1.807,3.15]) bar(y===1.807?m.blue:m.metal,f,0,y,0,1.228,.061,.05);
    box(m.metal,s*2.666,1.667,doorZ+1.109,.052,.673,.063);
  }
  rotaryDoor(door,[0,doorZ],lobby,2.715,1.229,pi/2,4);
  for(const s of pair) {
    const line=Array.from({length:9},(_,i)=>[s*1.241*Math.cos((i-4)*.177),1.806,doorZ+1.241*Math.sin((i-4)*.177)] as const);
    m.blue.chain(line.map(([x,y,z])=>[x,y,z]),.051);
  }
  // Three 14 cm risers. The approach includes a continuous side ramp.
  slab(m.court,[[-6.09,-14.81],[6.09,-14.81],[6.09,-18.48],[-6.09,-18.48]],ground-.031,lobby-.002);
  for (let j=0;j<3;j++) {
    const h=lobby-.14*j;
    box(m.basalt,0,h-.069,-18.667-.373*j,10.495+j*.18,.138,.375);
    box(m.metal,0,h-.012,-18.826-.373*j,10.41+j*.18,.023,.044);
  }
  const ramp:Plan=[[5.667,-18.601],[7.021,-18.601],[7.021,-24.21],[5.667,-24.21]];
  const at=ramp.map((p,i)=>xyz(p,i<2?lobby-.004:ground+.005));
  m.court.quad(at[0],at[1],at[2],at[3]);
  for (const x of [5.676,7.014]) {
    m.basalt.strut([x,lobby-.016,-18.595],[x,ground-.01,-24.21],.105);
    m.basalt.triangle([x,lobby,-18.595],[x,ground,-18.595],[x,ground,-24.21]);
  }
  box(m.court,6.465,lobby-.212,-17.94,1.191,.417,1.414);
  for(const x of [-5.459,5.459]) {
    box(m.basalt,x,.434,-19.108,.643,.454,1.495);
    box(m.granite,x,.689,-19.108,.709,.083,1.52);
  }
  // Door wall above the projecting canopy closes its return to the tower.
  for(const end of [-2.77,2.77]) {
    const p:Point=[end,doorZ],q:Point=[end,-14.18];
    const face=end<0?front(q,p):front(p,q);
    bar(m.basalt,face,0,ceiling+.079,-.024,length(p,q),.156,.045);
  }
}

export function marinePodium(k:Marine) {
  const {m,slab}=k;
  slab(m.basalt,podium,.004,lobby-.088);
  slab(m.terrazzo,podium,lobby-.086,lobby);
  slab(m.white,podium,ceiling,ceiling+.237);
  curvedFront(k);
  sideEntrances(k);
  rearDoors(k);
  // The upper arc is occupied by two shallow office floors.
  slab(m.graphite,[...bowPath,[0,frontZ-2]],level(5)-.12,level(5)+.046);
}
