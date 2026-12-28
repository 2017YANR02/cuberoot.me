import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, lettering, localFace, wordmark, type Face, type Plan, type Point } from './space-shanghai-block';
import { base, frontX, lobby, pair, pi, street, xyz, type CdbKit, type Paint } from './space-shanghai-cdb-tower-kit';

export const doorZ = -32.72;
export const portal = 12.6;
const spring = 9.52;
const radius = 50.22;
const angle = Math.asin(20.4/radius);
const curveCount = 32;

// The inscription follows the broad granite front overlooking the junction
// of Pudong South Road and Lujiazui East Road. It is off the tower axis.
const bow:Face = (u,y,out=0)=>[
  frontX-(radius+out)*Math.sin(u/radius), y, radius-38.1-(radius+out)*Math.cos(u/radius),
];
const arc:Plan = Array.from({length:curveCount+1},(_,i)=>{
  const [x,,z]=bow(radius*angle*(1-2*i/curveCount),0);
  return [x,z];
});
const back:Plan = [arc[curveCount],[45.46,-6.59],[18.15,18.66],[13.72,14.51],[7.26,13.56],
  [5.57,16.19],[3.02,17.73],[0,18.16],[-3.02,17.73],[-5.57,16.19],[-7.26,13.56],
  [-14.55,15.47],[-26.93,2.86],[-30.05,.66],[-35.54,6.28],[-53.11,-10.46],arc[0]];
const cover:Plan = [...arc.slice(0,-1),...back.slice(0,-1)];

// Projecting stone cassettes wrap the separate pairs and triples of windows.
// The middle glazing is recessed behind a second, finer metal grid.
function shopStack(k:CdbKit, f:Face, middle:number, width:number, bays:number) {
  const {bar,m,batch,pane} = k;
  const inner=width-1.14, module=inner/bays;
  const lo=.53, hi=base-.12;
  for(const side of pair) {
    bar(m.ivory,f,middle+side*(width/2-.29),(lo+hi)/2,.38,.58,hi-lo,1.13);
    bar(m.silver,f,middle+side*(width/2-.61),(lo+hi)/2,.652,.083,hi-lo,.209);
  }
  bar(m.ivory,f,middle,hi-.63,.35,inner-.026,1.26,1.12);
  const rows=[lo,5.45,10.39,15.28,20.18,hi-1.26];
  for(let j=0; j<bays; j++) {
    const x=middle+(j-(bays-1)/2)*module;
    if(j)bar(m.granite,f,x-module/2,12.82,.31,.511,24.66,.97);
    pane(m.retail,f,x,lo,0,module,hi-lo-1.26,6*j,0,3,5);
    for(const s of pair) {
      bar(m.dark,f,x+s*(module/2-.272),12.81,.124,.11,24.69,.29);
      bar(m.silver,f,x+s*(module-.51)/6,12.81,.134,.067,24.68,.123,false);
    }
    for(let n=0; n<rows.length-1; n++) {
      const y=rows[n], end=rows[n+1];
      bar(m.ivory,f,x,y+.368,.318,module-.066,.746,.893);
      const span=module-.396;
      for(const h of [y+.959,end-.662,end-.334])
        batch(m.silver).strut(f(x-span/2,h,.204),f(x+span/2,h,.204),.067);
      bar(m.silver,f,x,y+.785,.633,span,.086,.29,false);
      bar(m.dark,f,x,end-.033,.331,span,.085,.58,false);
    }
  }
}

function sideWalls(k:CdbKit) {
  const {bar,m,sheet,batch} = k;
  for (let i=1;i<back.length;i++) {
    const a=back[i-1], b=back[i], f=front(a,b), width=length(a,b);
    if(i>=5 && i<=10) {
      sheet(m.retail,a,b,.565,base,i*2,0,2,5);
      batch(m.granite).strut(xyz(a,.47),xyz(a,base),.32);
      for(const y of [5.04,10.11,15.14,20.08,25.15])
        bar(m.ivory,f,0,y,.11,width-.013,.58,.36);
      continue;
    }
    const forward=i===1||i===back.length-1;
    const stacks:[number,number,number][] = forward
      ? [[-width*.305,width*.309,3],[width*.234,width*.216,2]]
      : width>25 ? [[-width*.26,width*.323,3],[width*.231,width*.352,3]]
      : width>14 ? [[0,width*.661,3]] : [];
    if(i===1) {
      for (const row of stacks) row[0]*=-1;
      stacks.reverse();
    }
    // Closed pier between two adjacent display cases. The wall ends at
    // each reveal instead of passing behind a plate of transparent glass.
    let cursor=-width/2;
    const pier=(to:number)=>{
      const w=to-cursor, u=(to+cursor)/2;
      bar(m.grey,f,u,13.309,-.217,w,25.64,.443);
      for (const y of [5.36,10.25,15.2,20.18,24.89])
        bar(m.granite,f,u,y,.038,w-.016,.684,.133,false);
      cursor=to;
    };
    for (const [x,w,count] of stacks) {
      pier(x-w/2);
      shopStack(k,f,x,w,count);
      cursor=x+w/2;
    }
    pier(width/2);
    bar(m.ivory,f,0,26.045,.097,width-.007,.91,.38);
    bar(m.dark,f,0,25.53,.083,width-.016,.12,.26,false);
    bar(m.granite,f,0,.409,-.013,width-.004,.377,.533);
    if(width>17) {
      batch(m.strip).strut(f(-width/2,26.28,.285),f(width/2,26.28,.285),.071);
    }
    if (i===11||i===14) {
      bar(m.dark,f,0,2.52,.086,5,4.48,.21,false);
      bar(m.grille,f,0,2.426,.195,4.64,4.033,.123,false);
      bar(m.silver,f,0,4.76,.384,5.24,.18,.834);
    }
  }
}

function signWall(k:CdbKit, font:Font) {
  const {m,slab,sheet,g} = k;
  function band(mat:Paint, y:number, height:number, out:number) {
    const line=arc.map<Point>((_,i)=>{
      const [x,,z]=bow(radius*angle*(1-2*i/curveCount),0,out);
      return [x,z];
    });
    const inner=arc.map<Point>(([x,z])=>[x,z+.179]);
    slab(mat,[...line,...inner.reverse()],y-height/2,y+height/2);
  }
  for (let i=1;i<arc.length;i++) {
    sheet(m.grey,arc[i-1],arc[i],spring,base);
  }
  for (const [h,w,d] of [[9.83,.62,.17],[14.64,.582,.05],[19.37,.582,.05],[24.09,.699,.087],[25.086,.899,.141],[26.03,.946,.166]])
    band(h>24?m.ivory:m.granite,h,w,d);
  band(m.dark,24.573,.104,.159);
  band(m.strip,9.542,.062,.201);
  // Tangent channel letters with a shallow fixing flange on each character.
  lettering(g,bow,font,'国家开发银行大厦',[0,17.596,.099],24.73,2.215,m.gold,.151);
  const words=['CHINA','DEVELOPMENT','BANK','TOWER'];
  const widths=[4.69,10.091,3.945,4.998];
  let cursor=-12.474;
  for (const [j,label] of words.entries()) {
    const width=widths[j];
    wordmark(g,bow,font,label.slice(0,1),[cursor+.519,15.756,.087],1.036,1.019,m.gold,
      {weight:0,curveSegments:3,depth:.095});
    wordmark(g,bow,font,label.slice(1),[cursor+width/2+.536,15.608,.084],width-1.045,.735,m.gold,
      {weight:0,curveSegments:3,depth:.092});
    cursor+=width+.408;
  }
}

function revolvingDoor(k:CdbKit,x:number) {
  const {m,batch,drum,sheet,bar}=k;
  const radius=1.71, top=3.714;
  for (const side of pair) {
    const sideArc:Plan=[];
    for (let j=-7;j<=7;j++) {
      const t=j*.137;
      sideArc.push([x+side*radius*Math.cos(t),doorZ+side*radius*Math.sin(t)]);
    }
    for(let i=1;i<sideArc.length;i++) sheet(m.clear,sideArc[i-1],sideArc[i],lobby+.094,top);
    for(const level of [lobby+.088,lobby+1.07,top-.041])
      batch(m.dark).chain(sideArc.map(p=>xyz(p,level)),.074);
    for(const p of [sideArc[0],sideArc[14]])
      batch(m.bronze).strut(xyz(p,lobby),xyz(p,top),.077);
  }
  drum(m.dark,x,top+.123,doorZ,radius+.102,.264,radius+.102,32);
  drum(m.silver,x,top+.247,doorZ,radius+.126,.045,radius+.126,32);
  drum(m.lamp,x,top-.015,doorZ,radius-.242,.024,radius-.242,32);
  drum(m.bronze,x,(top+lobby)/2,doorZ,.085,top-lobby);
  for (let j=0;j<3;j++) {
    const f=localFace(x,doorZ,pi*(j*2/3+.12));
    k.pane(m.clear,f,.853,lobby+.123,0,1.61,top-lobby-.214);
    for (const y of [lobby+.127,lobby+1.051,top-.099])
      bar(m.bronze,f,.837,y,0,1.61,.065,.076);
    bar(m.dark,f,1.631,(lobby+top)/2,0,.077,top-lobby-.149,.095);
  }
}

function vestibule(k:CdbKit) {
  const {m,box,slab,drum,pane,batch,bar} = k;
  const f=localFace(frontX,doorZ,pi);
  const half=portal, crown=4.044;
  // Glaze the transom only over the three doors. Centre leaves are parked
  // from +/-1.82 m outwards to keep a clear route through the two turnstiles.
  pane(m.clear,f,0,crown,0,2*half,spring-crown);
  bar(m.ivory,f,0,crown+.314,.051,2*half,.802,.504);
  for (let j=-8;j<=8;j++) {
    const u=half*j/8;
    bar(m.silver,f,u,6.996,.01,.086,5.043,.189);
  }
  for (const y of [5.149,7.47,8.867])
    bar(m.silver,f,0,y,.009,2*half,.089,.196);
  for(const sign of pair) {
    const x=frontX+sign*7.87;
    revolvingDoor(k,x);
    for(const [left,right] of [[1.828,6.132],[9.606,half]]) {
      const w=right-left, u=sign*(left+right)/2;
      pane(m.clear,f,u,lobby,0,w,crown-lobby);
      for (const p of [left,(left+right)/2,right])
        bar(m.dark,f,sign*p,(lobby+crown)/2,-.011,.087,crown-lobby,.182);
      for (const h of [lobby+.077,lobby+1.099,crown-.684])
        bar(m.bronze,f,u,h,.073,w,.087,.087);
    }
    const u=2.75*sign;
    pane(m.clear,f,u,lobby+.08,.245,1.8,2.85);
    for (const x of [u-.902,u+.902]) bar(m.dark,f,x,lobby+1.49,.253,.073,2.988,.11);
    for (const y of [lobby+.069,lobby+1.071,lobby+2.932])bar(m.dark,f,u,y,.252,1.816,.104,.1);
    bar(m.bronze,f,sign*2.087,lobby+1.35,.33,.053,.895,.075);
    const col=frontX+sign*5.119;
    drum(m.tan,col,5.055,-35.641,.592,8.986,.592,24);
    for(const h of [lobby+.143,spring-.197])drum(m.bronze,col,h,-35.641,.624,.275,.624,24);
    for(let j=1;j<8;j++) drum(m.bronze,col,lobby+1.104*j,-35.641,.597,.022,.597,24);
    // Both returns turn into the glazed entrance, under the sign.
    const edge=arc[sign<0?0:curveCount];
    const p:Point=[frontX+sign*half,doorZ];
    const g=sign===1 ? front(p,edge) : front(edge,p);
    const span=length(p,edge);
    bar(m.granite,g,0,4.99,-.224,span,9.2,.448);
    for(const h of [4.386,8.99]) bar(m.ivory,g,0,h,.06,span-.008,.53,.152);
    bar(m.tan,f,sign*half,5.06,-.094,.742,8.915,.924);
  }
  bar(m.dark,f,0,lobby+3.054,.175,7.829,.207,.644);
  bar(m.strip,f,0,lobby+2.968,.477,7.496,.026,.063);
  // The canopy and the interior ceiling surround an atrium. They leave
  // separate headroom for the mezzanine, independent of the sign wall.
  slab(m.white,[...arc,[frontX+half,doorZ+.127],[frontX-half,doorZ+.127]],spring-.174,spring+.141);
  for(let i=-6;i<=6;i++) {
    const x=frontX+1.82*i;
    box(m.silver,x,spring-.179,-34.42,.029,.037,3.34-.15*Math.abs(i));
    if (i%2===0) {
      drum(m.dark,x,spring-.191,-34.87,.148,.053);
      drum(m.lamp,x,spring-.225,-34.87,.119,.032);
    }
  }
  for (const z of [-33.446,-34.938,-36.219]) {
    const w=z<-36 ? 21.72:25.36;
    batch(m.silver).strut([frontX-w/2,spring-.178,z],[frontX+w/2,spring-.178,z],.031);
  }
  box(m.black,frontX,lobby+.008,-35.033,9.11,.021,2.169);
}

function forecourt(k:CdbKit) {
  const {m,slab,box,batch}=k;
  const outer:Plan=[[-55.28,-12.46],[-45.52,-30.96],[-24.92,-43.54],[-9.87,-48.88],
    [4.18,-48.25],[27.04,-40.21],[49.87,-11.68],[46.321,-6.11],[21.39,-12.94],[-29.1,-13]];
  slab(m.paving,outer,.003,street);
  box(m.floor,frontX,(street+lobby)/2,-35.33,26.24,lobby-street,5.22);
  for (let i=1;i<=2;i++) {
    const h=i*(lobby-street)/3;
    box(m.floor,frontX,street+h/2,-38.99+i*.42,22.14,h,.4197);
    box(m.black,frontX,street+h+.004,-39.12+i*.42,22.01,.009,.027);
  }
  box(m.red,frontX,lobby+.009,-37.526,9.204,.019,.769);
  // Wheelchair approach beside the broad centre steps.
  const x=frontX-12.016;
  const a=-43.935,b=-37.939;
  batch(m.floor).quad([x-.938,street,a],[x-.938,lobby,b],[x+.938,lobby,b],[x+.938,street,a]);
  for (const s of pair) {
    const t=x+s*.935;
    batch(m.silver).strut([t,street+.082,a],[t,lobby+.082,b],.091);
    batch(m.silver).strut([t,street+.914,a],[t,lobby+.914,b],.049,8);
    for (let j=0; j<=4;j++) {
      const z=a+(b-a)*j/4, y=street+(lobby-street)*j/4;
      batch(m.silver).strut([t,y-.007,z],[t,y+.916,z],.048,8);
    }
    if(s===1) batch(m.granite).triangle([t,street,a],[t,lobby,b],[t,street,b]);
    else batch(m.granite).triangle([t,street,a],[t,street,b],[t,lobby,b]);
  }
  for (const s of pair) {
    for (let i=0;i<5;i++) {
      const u=frontX+s*(3.6+2.034*i);
      const z=-41.971+.01*(u-frontX)**2;
      box(m.ivory,u,street+.002,z,.97,.007,.086);
    }
  }
}

function podiumRoof(k:CdbKit) {
  const {m,bar,slab,batch}=k;
  slab(m.grey,cover,base-.714,base);
  for (let i=1;i<back.length;i++) {
    const f=front(back[i-1],back[i]), w=length(back[i-1],back[i]);
    bar(m.granite,f,0,base+.24,-.203,w-.031,.484,.327);
    bar(m.silver,f,0,base+.515,-.199,w-.018,.073,.412);
  }
  for(const sign of pair) {
    const f=localFace(sign===1 ? 26.17:-33.72,-11.55,sign*pi/4);
    for (let i=-1;i<=1;i++) {
      const x=i*3.432;
      bar(m.dark,f,x,base+.13,0,3.117,.28,4.521);
      bar(m.grille,f,x,base+.933,0,2.99,1.452,4.377);
      bar(m.silver,f,x,base+1.689,0,3.122,.165,4.481);
      for(const z of [-.954,.954]) {
        const [u,,v]=f(x,0,z);
        k.drum(m.dark,u,base+1.809,v,.883,.091,.883,16);
        k.drum(m.silver,u,base+1.87,v,.142,.11);
        for(let n=0;n<5;n++) {
          const a=pi*n/5;
          const dx=.822*Math.sin(a), dz=.822*Math.cos(a);
          batch(m.silver).strut([u-dx,base+1.881,v-dz],[u+dx,base+1.881,v+dz],.037);
        }
      }
    }
    bar(m.silver,f,0,base+.782,2.47,10.77,.496,.585);
    for(const x of [-4,0,4]) bar(m.grey,f,x,base+.34,2.47,.29,.69,.493);
  }
}

export function cdbPodium(k:CdbKit, font:Font) {
  k.slab(k.m.granite,cover,.017,.456);
  sideWalls(k);
  signWall(k,font);
  vestibule(k);
  forecourt(k);
  podiumRoof(k);
}
