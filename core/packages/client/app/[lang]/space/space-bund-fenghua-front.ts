import * as THREE from 'three';
import { onFace, type Face, type Plan } from './space-shanghai-block';
import { arc, floor, light, pair, pavement, rect, series, terrace, type House } from './space-bund-fenghua-kit';
import { capital, doorPair, grating, sash, scroll } from './space-bund-fenghua-detail';

// The centred, paired windows and two segmental pediments belong to the
// Bund elevation. The elaborate shell over a dated entrance is on Xinyong'an.
function pediment(h: House, f: Face, y: number, w: number, rise: number, z: number) {
  const {skin,box,band,strip,m}=h;
  const curve=(d: number)=>arc(0,y,w+d,rise+d,30);
  skin(f,curve(0),z,m.stone);
  // Above the parapet the pediment can also be seen from the terrace.
  const high=y>terrace;
  if (high) skin(f,curve(.082),z-.359,m.stone,[],true);
  band(f,curve(-.11),curve(.082),z+.136,m.trim,high ? .495 : .172);
  strip(f,curve(-.217),z+.015,.063,m.trim,.048);
  box(f,0,y-.045,z-.113,2*w+.228,.137,.56,m.trim);
  const cy=y+rise*.379;
  for (const r of [.32,.421]) strip(f,arc(0,cy,r,r*.76,22,0,2*Math.PI),z+.019,.057,m.trim,.043);
  for (const s of pair) {
    scroll(h,f,s*.823,cy,z+.038,.263,m.trim,s);
    scroll(h,f,s*1.398,cy-.119,z+.037,.134,m.trim,-s);
    strip(f,[[s*.365,cy+.075],[s*.631,cy+.294],[s*1.025,cy+.253],
      [s*1.321,cy+.069],[s*1.771,cy-.165]],z+.024,.061,m.trim,.052);
  }
}

function entrance(h: House, holes: Plan[]) {
  const {east:f,m,box,jamb,skin,pane,strip,print,post}=h;
  const r=1.466, spring=3.796;
  const hole=light(0,r,.09,spring,r,28);
  holes.push(hole);
  const base=rect(0,4.61,-.016,6.143);
  skin(f,base,.278,m.stone,[hole]);
  jamb(f,hole,.278,-1.224,m.stone);
  for (const i of series(12)) {
    const a=i*Math.PI/11, dx=Math.cos(a),dy=Math.sin(a);
    const end=Math.min(2.27/Math.max(.01,Math.abs(dx)),2.32/Math.max(.01,dy));
    strip(f,[[dx*r,spring+dy*r],[dx*end,spring+dy*end]],.281,.023,m.bronze);
  }
  for (const s of pair) {
    for (const y of [.792,1.511,2.27,3.031]) pane(f,s*1.84,y,.284,.75,.019,m.bronze);
    box(f,s*2.138,2.994,.178,.737,5.922,.54,m.stone);
    box(f,s*2.146,8.561,.127,.684,4.862,.464,m.stone);
    for (const y of [5.984,10.852]) {
      box(f,s*2.145,y-.162,.167,.871,.198,.608,m.stone);
      box(f,s*2.145,y+.001,.237,.996,.133,.663,m.trim);
      box(f,s*2.145,y+.117,.175,.88,.075,.69,m.stone);
    }
    box(f,s*2.123,.427,.235,.821,.688,.59,m.stone);
    box(f,s*2.662,8.411,.21,.088,5.452,.072,m.iron);
    post(f,s*2.656,.184,.229,.051,19.68,m.bronze);
    for (const y of [1.18,4.14,7.416,10.32,15.13,18.12]) {
      box(f,s*2.65,y,.118,.129,.083,.297,m.bronze);
      post(f,s*2.656,y-.036,.229,.064,.076,m.bronze);
    }
    box(f,s*1.417,2.21,-1.181,.106,3.118,.178,m.bronze);
    box(f,s*1.206,1.984,-1.237,.308,2.666,.063,m.bronze);
    pane(f,s*1.21,1.99,-1.198,.229,2.396,m.iron);
  }
  // Three shallow steps fit inside the deep stone reveal. The landing
  // continues across the skew in the floor plan to the marble stair hall.
  for (const i of series(3)) {
    const depth=i===2 ? .813 : .31;
    const rise=(i+1)*(floor-pavement)/3;
    box(f,0,pavement+rise/2-.034,.15-i*.31-depth/2,2*r-.025,rise+.068,depth,m.stone);
    box(f,0,pavement+rise-.043,.158-i*.31,2*r-.029,.073,.038,m.trim);
  }
  doorPair(h,f,0,floor+.007,-1.221,2.11,2.56,true);
  box(f,0,3.244,-1.201,2.84,.1,.168,m.bronze);
  box(f,0,spring,-1.198,2.87,.093,.148,m.bronze);
  pane(f,0,3.532,-1.236,2.799,.532,m.glass);
  skin(f,arc(0,spring,r,r,28),-1.236,m.glass);
  for (const k of [-1,1]) box(f,k*.689,3.52,-1.195,.036,.475,.08,m.bronze);
  for (const radius of [.484,1.353,1.424])
    strip(f,arc(0,spring,radius,radius,24),-1.224,.071,m.bronze,.061);
  for (const t of [.25,.5,.75]) {
    const a=t*Math.PI;
    strip(f,[[.474*Math.cos(a),spring+.474*Math.sin(a)],
      [1.357*Math.cos(a),spring+1.357*Math.sin(a)]],-1.224,.061,m.bronze,.066);
  }
  box(f,-2.141,1.867,.472,.553,.264,.047,m.brass);
  print(f,'22',-2.141,1.869,.499,.203,.161,m.iron);
  box(f,-2.141,1.48,.473,.596,.439,.046,m.white);
  print(f,'中山东二路',-2.141,1.58,.501,.439,.067,m.ink);
  print(f,'22',-2.141,1.411,.502,.155,.113,m.ink);
  box(f,0,3.418,-1.284,.507,.537,.058,m.bronze);
  print(f,'22',0,3.421,-1.249,.388,.379,m.brass);
}

// Shallow showcases framed in bronze, with the curved blind vents retained
// in the brick dado. Contemporary window lettering sits directly on glass.
function showcase(h: House, x: number, i: number) {
  const {east:f,m,box,pane,strip,print,band,post,g,skin}=h;
  for (const j of series(15)) {
    const a=(j+1)*Math.PI/16, dx=Math.cos(a), dy=Math.sin(a);
    const end=Math.min(1.64,1.393/dy);
    strip(f,[[x+dx*1.297,4.04+dy*1.285],[x+dx*end,4.04+dy*end]],.048,.018,m.shade);
  }
  skin(f,arc(x,.135,.354,.354,12),.011,m.shade);
  for (let k=-2;k<=2;k++) {
    const h=Math.sqrt(.354**2-(k*.13)**2);
    pane(f,x+.13*k,.135+h/2,.018,.029,h,m.iron);
  }
  box(f,x,1.864,-.029,2.526,.134,.687,m.trim);
  box(f,x,.742,.033,2.403,.101,.135,m.stone);
  strip(f,arc(x,.135,.431,.431,12),.007,.12,m.fired,.035);
  band(f,arc(x,.147,.493,.493,12),arc(x,.147,.516,.516,12),.049,m.stone);
  box(f,x,2.085,-.238,2.374,.328,.096,m.bronze);
  for (const k of pair) {
    post(f,x+k*.931,2.029,-.169,.056,.105,m.brass,.056,8);
    box(f,x+k*.695,2.087,-.178,.029,.295,.025,m.iron);
  }
  strip(f,[[x-.406,2.053],[x-.23,2.132],[x,2.095],[x+.23,2.132],[x+.406,2.053]],-.181,.034,m.brass);
  print(f,'BUND 22',x,3.144,-.243,1.045,.134,m.trim);
  print(f,'外滩二十二号',x,3.423,-.241,1.008,.14,m.trim);
  // The two bays abutting the splayed entrance are shallower. Leave the
  // inside face of that wall free of display-case returns.
  const depth=i===0 ? 1.183 : 1.999, middle=-(depth+.245)/2;
  pane(f,x,3.329,-depth,2.704,4.311,i%2?m.sky:m.warm);
  for (const s of pair) box(f,x+s*1.265,3.4,middle,.101,4.188,depth-.244,m.timber);
  box(f,x,2.102,middle,2.501,.197,depth-.245,m.ink);
  box(f,x,5.284,middle,2.568,.133,depth-.245,m.cream);
  box(f,x,5.206,middle,1.82,.042,.076,m.lamp);
  // Satin dress forms stand behind the street glass in the couture shops.
  for (const s of (i===1 ? pair : [0])) {
    const u=x+s*.485, z=middle-.043+s*.137;
    post(f,u,2.19,z,.255,.078,m.brass);
    post(f,u,2.262,z,.024,.519,m.brass);
    const seam=[[.39,2.321],[.314,2.486],[.245,2.868],[.201,3.141],[.129,3.331],
      [.147,3.428],[.21,3.622],[.203,3.727],[.087,3.771],[.083,3.809]];
    const dress=new THREE.LatheGeometry(seam.map(([r,y])=>new THREE.Vector2(r,y)),12);
    onFace(g,f,dress.scale(1,1,.759).translate(u,0,z),i===2 ? m.stone:m.white);
    post(f,u,3.317,z,.14,.042,m.brass,.142,8);
    post(f,u,3.803,z,.061,.074,m.brass);
    g.beam(f(u-.225,3.741,z),f(u+.225,3.741,z),.051,m.cream);
  }
}

export function riverFront(h: House) {
  const {east:f,m,box,pane,half,skin}=h;
  const holes: Plan[]=[];
  entrance(h,holes);
  const bays=[4.417,8.307,12.196];
  for (const s of pair) for (const [i,dx] of bays.entries()) {
    const x=dx*s;
    sash(h,f,holes,x,1.215,1.911,4.04,1.203,m.glass,3);
    showcase(h,x,i);
    sash(h,f,holes,x,1.225,6.483,8.854,1.219,m.glass,2);
    sash(h,f,holes,x,1.218,11.375,14.597,0,m.glass,2);
    sash(h,f,holes,x,1.212,15.649,17.662,1.206,m.glass,2);
    sash(h,f,holes,x,1.151,21.898,22.991,1.037,i===0?m.warm:m.sky,4);
    box(f,x,14.714,.026,2.814,.236,.461,m.trim);
    box(f,x,14.963,.017,2.678,.196,.196,m.fired);
    box(f,x,21.847,-.046,2.526,.112,.597,m.trim);
    for (const y of [6.49,11.376,15.65]) grating(h,f,x,y,-.089,2.49);
    for (const y of [8.847,17.656]) for (const t of pair)
      box(f,x+t*1.31,y,.016,.303,.152,.421,m.trim);
  }
  // Mid-bay arched French light at level three, twin lights above it.
  for (const y of [6.483,11.375]) {
    sash(h,f,holes,0,1.222,y,y+2.253,1.22,m.glass,2);
    grating(h,f,0,y,-.049,2.493);
  }
  for (const y of [15.649,21.898]) {
    for (const s of pair) {
      sash(h,f,holes,s*.685,.443,y,y+(y<20?2.637:1.824),.497,y<20?m.glass:m.sky,2);
      if (y<20) grating(h,f,s*.685,y,-.064,.917);
    }
    box(f,0,y-.043,-.023,2.769,.168,.648,m.trim);
    for (const x of [-1.318,0,1.318]) capital(h,f,x,y+(y<20?2.637:1.824),.035,.343,true);
  }
  skin(f,rect(0,2*half,-.124,terrace),0,m.brick,holes);
  // Deep glazed verandahs on three levels, visible through the railings.
  skin(f,rect(0,2*half,6.191,20.042),-.279,m.shade,
    holes.filter(path=>path[0][1]>=6 && path[0][1]<20),true);
  for (const [j,y] of [6.37,11.248,15.494].entries()) {
    box(f,0,y-.116,-1.371,28.677,.212,2.173,m.stone);
    pane(f,0,y+2.3,-2.357,28.615,4.641,m.ink);
    for (const [i,x] of [...bays.map(x=>-x),0,...bays].entries()) {
      const z=-2.298;
      const high = j===2 ? 3.38 : 3.727;
      pane(f,x,y+high/2,z,2.391,high,(i+2*j)%3?m.sky:m.warm);
      for (const a of [-1.179,0,1.179]) pane(f,x+a,y+high/2,z+.042,.077,high,m.iron);
      pane(f,x,y+high-.606,z+.047,2.397,.071,m.iron);
    }
  }
  // Rustication on the ground floor, including the half courses on turns.
  for (const sign of pair) {
    let last=2.567;
    for (const x of [...bays,half+1.214]) {
      const gap=x-1.214-last;
      for (const i of series(9)) {
        const y=.468+i*.536;
        box(f,sign*(last+gap/2),y,.012,gap-.012,.514,.066,m.fired);
        pane(f,sign*(last+gap/2),y+.255,.049,gap-.015,.018,m.shade);
        if (i%2 && gap>1.36) pane(f,sign*(last+gap*.46),y,.051,.023,.51,m.shade);
      }
      last=x+1.214;
    }
    for (const i of series(10)) {
      const x=sign*(3.135+1.288*i);
      box(f,x,5.721,.008,1.259,.516,.059,m.fired);
    }
    for (const [i,x] of [2.329,6.36,10.253,14.064,14.938].entries()) {
      const w=i===0 ? .574 : i===4 ? .438 : .669;
      const u=sign*x;
      for (const [lo,hi] of [[6.26,10.988],[11.225,19.806],[20.311,24.946]]) {
        if (!i && lo<10) continue;
        box(f,u,(lo+hi)/2,.074,w,hi-lo,.222,m.fired);
        capital(h,f,u,hi-.059,.147,w,i<4);
        box(f,u,lo+.097,.11,w+.074,.192,.241,m.stone);
      }
      for (const y of [6.532,11.433,15.729,20.566])
        box(f,u,y,.216,.213,.078,.172,m.iron);
    }
  }
  pediment(h,f,11.182,2.815,1.123,.344);
  pediment(h,f,26.414,2.531,1.462,.183);
}
