import * as THREE from 'three';
import type { Point } from './space-shanghai-block';
import { apothem, entrancePlan, floor, frontWidth, lip, mould, oct, octagon, polar, ring, series, sides, type Bay, type Kit } from './space-shanghai-bund12-kit';

// Architraves and the amber upper lights follow the bronze facade.
// The outer six leaves and the two lion plinths belong to hsbcDetails.
function windDoor(k:Kit,x:number,z:number,folded:boolean) {
  const b=k.at(x,z), {m}=k;
  const r=folded?1.34:1.095;
  const top=3.216;
  const cover:Point[]=[[r-.04,top],[r+.061,top],[r+.092,top+.06],[r+.048,top+.096],
    [r+.052,top+.247],[r+.124,top+.298],[r+.125,top+.338],[r+.026,top+.372]];
  b.lathe(m.bronze,0,0,cover,32);
  b.disc(m.dark,0,top+.165,0,r+.02,.325,r+.02,32);
  b.lathe(m.edge,0,0,[[r+.061,top+.121],[r+.074,top+.132],[r+.074,top+.165],[r+.061,top+.179]],32);
  ring(b,m.edge,0,0,floor+.003,r-.074,r+.044,48);
  ring(b,m.deep,0,0,floor+.002,0,r-.074,48);
  b.disc(m.milk,0,top-.008,0,.43,.031,.39);
  b.disc(m.bronze,0,top-.041,0,.105,.042,.14);
  for(const s of sides) {
    const mid=s*Math.PI/2, arc=.763;
    const glass=new THREE.CylinderGeometry(r,r,top-floor-.105,12,1,true,mid-arc,2*arc);
    b.add(m.glass,glass,0,(floor+top)/2+.014,0);
    for (const y of [floor+.036,1.305,top-.048]) {
      const rail=new THREE.LatheGeometry([[r-.046,y+.051],[r-.046,y-.045],[r+.04,y-.045],[r+.04,y+.051],[r-.046,y+.051]]
        .map(([a,d])=>new THREE.Vector2(a,d)),12,mid-arc,2*arc);
      b.add(y===1.305?m.edge:m.bronze,rail);
    }
    for (let j=-1;j<=1;j++) {
      const a=mid+j*arc;
      b.disc(m.bronze,Math.sin(a)*r,(floor+top)/2,Math.cos(a)*r,.041,top-floor,.041,8);
    }
  }
  if(!folded) b.disc(m.bronze,0,(floor+top)/2,0,.068,top-floor,.068,10);
  // The central drum is shown parked with the leaves stacked at the
  // curved sidelights so the old screen is no longer a collision plane.
  for (let i=0;i<4;i++) {
    const dir=i<2?1:-1;
    const leaf=folded?k.at(x+dir*(1.019+(i%2)*.087),z,Math.PI/2):k.at(x,z,oct+2*i*oct);
    const u=folded?0:r*.504;
    const w=folded?1.228:r-.076, h=top-floor-.087;
    leaf.frame(m.bronze,u,(floor+top)/2,0,w,h,.048,.046);
    leaf.panel(m.glass,u,(floor+top)/2,0,w-.069,h-.072);
    leaf.box(m.edge,u,1.292,.035,w-.058,.074,.058);
    leaf.box(m.bronze,u,floor+.156,-.003,w-.069,.155,.039);
  }
}

export function pendant(k:Kit,b:Bay,x:number,z:number,ceiling:number,y:number,size=1) {
  const {m}=k;
  const stem=ceiling-y-.334*size;
  b.disc(m.bronze,x,ceiling-.056,z,.132*size,.126,.246*size,12);
  b.disc(m.bronze,x,ceiling-stem/2,z,.025*size,stem,.025*size,8);
  const section=(v:Point[])=>v.map(([r,h]):Point=>[r*size,y+h*size]);
  b.lathe(m.bronze,x,z,section([[.303,.292],[.341,.32],[.342,.364],[.146,.425],[.124,.517],[.034,.59]]),8);
  b.lathe(m.milk,x,z,section([[.208,-.314],[.284,-.254],[.293,.298]]),8);
  b.lathe(m.bronze,x,z,section([[.024,-.511],[.072,-.432],[.061,-.381],[.295,-.275],[.305,-.223],[.274,-.215]]),8);
  b.disc(m.edge,x,y-.507*size,z,.035*size,.071*size,.067*size,8);
  for(const i of series(8)) {
    const a=i*oct;
    const [u,d]=polar(.292*size,a,0);
    b.box(m.bronze,x+u,y+.024*size,z+d,.018*size,.559*size,.018*size);
  }
}

function lobbyReturn(k:Kit,sign:number) {
  const {m}=k, b=k.at(sign*frontWidth,(lip-.66)/2, -sign*Math.PI/2);
  const span=-lip-.66;
  b.box(m.ash,0,3.933,-.095,span,7.408,.19);
  b.box(m.deep,0,.44,.018,span,.371,.064);
  b.box(m.ivory,0,1.173,.026,span,.112,.121);
  b.box(m.ivory,0,5.964,.054,span,.093,.182);
  for(let i=-1;i<=1;i++) {
    const u=i*2.43;
    b.frame(m.ivory,u,3.525,.037,2.064,3.977,.144,.109);
    b.frame(m.bronze,u,3.525,.086,1.826,3.753,.036,.051);
    b.panel(m.blush,u,3.525,.031,1.801,3.724);
    b.frame(m.edge,u,3.525,.054,1.542,3.464,.016,.017);
  }
}

export function entry(k:Kit) {
  const {g,m}=k, b=k.at();
  g.extrude({points:entrancePlan},floor-.265,.265,m.ash);
  // Sloping bridge meets the .285 m bronze threshold without a second tread.
  const rise=.03,run=.492;
  b.add(m.deep,new THREE.BoxGeometry(3.327,.045,Math.hypot(run,rise)).rotateX(-Math.atan2(rise,run)),0,.2475,-.374-run/2);
  for(const s of sides) lobbyReturn(k,s);
  for (const x of [-6.2,0,6.2]) {
    const w=1.7;
    // Inside edge of the old .72 m reveal. Do not cover the central opening.
    for (const s of sides) {
      b.box(m.ivory,x+s*(w+.106),2.029,-.708,.213,3.55,.101);
      b.box(m.bronze,x+s*(w-.067),2.033,-.657,.144,3.566,.048);
    }
    mould(b,m.ivory,x,3.8,-.658,[[w+.282,-.002],[w+.285,.074],[w+.23,.116],[w+.214,.082],[w+.056,.083],[w,.054]]);
    mould(b,m.bronze,x,3.8,-.662,[[w,.052],[w-.107,.069],[w-.127,.017]]);
    // Half-glazed transoms are visible from the inside, including the back
    // faces of the two outside bays whose facade backings are single-sided.
    b.add(m.milk,new THREE.CircleGeometry(w-.11,22,0,Math.PI).rotateY(Math.PI),x,3.8,-.626);
    for (let i=1;i<8;i++) b.beam(m.bronze,[x,3.8,-.662],[x+Math.cos(i*Math.PI/8)*1.62,3.8+Math.sin(i*Math.PI/8)*1.62,-.662],.039);
    b.box(m.bronze,x,3.783,-.669,3.286,.112,.094);
    if(x!==0) {
      b.box(m.dark,x,2.008,-.618,3.27,3.502,.022);
      for(const s of sides) {
        b.frame(m.bronze,x+s*.778,2.018,-.683,1.539,3.433,.078,.103);
        b.box(m.wood,x+s*.778,1.014,-.642,1.388,1.21,.035);
        b.frame(m.edge,x+s*.778,1.014,-.673,1.181,1.079,.031,.046);
        b.box(m.glass,x+s*.778,2.654,-.638,1.383,1.922,.022);
      }
    }
    windDoor(k,x,x===0?-3.099:-4.407,x===0);
    pendant(k,b,x,-2.346,7.393,4.714,.875);
  }
  // A short coffered porch meets the three arches on the east side of
  // the octagon. The west and side arcades open into the banking floor.
  const xy=octagon(apothem+.081);
  const ceiling:Point[]=[[-frontWidth,-.626],[frontWidth,-.626],[frontWidth,lip],xy[1],xy[0],xy[7],xy[6],[-frontWidth,lip]];
  g.extrude({points:ceiling},7.393,.137,m.plaster);
  for(const x of [-9.304,-3.098,3.098,9.304]) b.box(m.ivory,x,7.299,-2.551,.249,.192,3.859);
  for(const z of [-1.032,-4.24])b.box(m.ivory,0,7.275,z,20.43,.229,.21);
  for(const s of sides) {
    const x=3.1*s;
    b.disc(m.deep,x,.446,-1.147,.536,.38,.518,12);
    b.lathe(m.blush,x,-1.147,[[.489,.623],[.441,.722],[.416,1.062],[.413,5.824],[.437,5.941]],16);
    b.lathe(m.bronze,x,-1.147,[[.413,5.84],[.469,5.941],[.478,6.026],[.494,6.17],[.571,6.213]],16);
    b.box(m.ivory,x,6.758,-1.147,1.042,1.11,.97);
  }
}
