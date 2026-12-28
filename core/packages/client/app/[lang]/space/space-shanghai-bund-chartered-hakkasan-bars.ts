import * as THREE from 'three';
import { both, pi, seq, type Frame, type Room } from './space-shanghai-bund-chartered-hakkasan-kit';
import { flowers, goblet, votive } from './space-shanghai-bund-chartered-hakkasan-service';
import { highStool } from './space-shanghai-bund-chartered-hakkasan-seats';
import { pendant } from './space-shanghai-bund-chartered-hakkasan-lighting';
import type { Vec3 } from './space-state';

// Body, sloping shoulder and neck turned from one profile. The paper
// label is a short sleeve. All bottles rest on a physical shelf.
function bottle(k:Room,[x,y,z]:Vec3,i:number) {
  const {m,cone,spin,disc}=k;
  const r=.043+.005*(i%3),h=.296+.028*(i%4);
  const body=[m.amber,m.lacquer,m.leaf,m.blue,m.plum][i%5];
  spin([x,y,z],[[r,0],[r,h*.625],[r*.409,h*.741],[r*.41,h]],body,6);
  cone([x,y+h*.337,z],r+.002,h*.287,i%4===1?m.red:m.cream,r+.002,6,true);
  disc([x,y+h,z],r*.42,m.gold,6);
}

function display(k:Room,f:Frame,width:number,levels:number,n:number) {
  const {m}=k;
  f.box(0,1.931,-.18,width,2.27,.093,m.blue);
  for(const x of [-.497,0,.497]) {
    f.box(x*width,1.871,-.031,.072,2.462,.389,m.lacquer);
    f.box(x*width,1.893,.172,.026,2.477,.034,m.bronze);
  }
  for(const j of seq(levels)) {
    const y=.964+j*.485;
    f.box(0,y,-.006,width,.059,.323,m.bronze);
    f.box(0,y+.051,-.126,width-.08,.049,.042,m.amberGlow);
    for(const s of both) for (const i of seq(n)) {
      const x=s*(i+.495)*width/(2*n);
      bottle(k,f.at(x,y+.031,.028+.032*(i%2)),i+j*2+3*s+5);
    }
  }
}

function underbar(k:Room,f:Frame,w:number,d:number,grid:boolean) {
  const {m}=k;
  f.box(0,.078,0,w-.317,.151,d-.226,m.lacquer);
  f.box(0,.554,0,w-.208,.864,d-.182,m.blue);
  f.box(0,.546,d/2-.083,w-.235,.772,.036,m.azure);
  f.box(0,.979,0,w,.087,d,m.stone);
  f.box(0,1.029,0,w-.012,.029,d-.037,m.bronze);
  f.box(0,1.061,0,w+.046,.046,d+.055,m.stone);
  f.box(0,.913,d/2-.016,w-.111,.055,.043,m.azure);
  const n=grid?13:9;
  for(const i of seq(n+1)) {
    const x=(i/n-.5)*(w-.266);
    f.box(x,.531,d/2-.049,.036,.759,.063,m.lacquer);
    if(grid&&i<n) {
      const r=(w-.266)/(2*n);
      f.add(new THREE.BoxGeometry(r*1.37,.033,.041).rotateZ(pi/4),x+r,.528,d/2-.015,m.bronze);
      f.add(new THREE.BoxGeometry(r*1.37,.033,.041).rotateZ(-pi/4),x+r,.528,d/2-.012,m.bronze);
    }
  }
  for(const y of grid?[.178,.397,.692,.896]:[.162,.878]) {
    f.box(0,y,d/2-.042,w-.223,.035,.084,m.lacquer);
  }
  for(const s of both) {
    f.box(s*(w/2-.13),.539,0,.071,.786,d-.123,m.plum);
    f.box(s*(w/2-.451),.251,d/2+.043,.048,.051,.258,m.bronze);
  }
  f.box(0,.256,d/2+.171,w-.79,.046,.045,m.steel);
}

function lingLing(k:Room) {
  const {m,frame,box}=k;
  const front=frame(0,7.688,pi);
  underbar(k,front,6.935,.815,false);
  for(const x of [-2.837,-1.896,-.947,0,.947,1.896,2.837]) {
    highStool(k,frame(x,6.886,pi));
  }
  for(const x of [-2.816,-1.104,.436,2.543]) {
    goblet(k,[x,1.084,7.542],true);
    votive(k,[x+.273,1.084,7.482]);
  }
  for(const s of both)flowers(k,[s*3.228,1.084,7.769]);
  // Backlighting and the louvred canopy used in the remodelled lounge.
  box(0,.451,9.102,7.386,.91,.379,m.plum);
  box(0,.924,9.08,7.457,.059,.468,m.stone);
  for(const x of [-2.463,0,2.463])display(k,frame(x,9.109,pi),2.418,4,4);
  box(0,3.86,7.996,7.874,.258,2.94,m.lacquer);
  for(const i of seq(9)) {
    const x=(i-4)*.926;
    box(x,3.655,7.992,.116,.162,2.968,m.plum);
    if(i<8)pendant(k,x+.462,7.694,2.305+.118*(i%3),.123,true,3.752);
  }
  for(const z of [6.594,7.319,8.063,8.772,9.339])box(0,3.601,z,7.837,.093,.084,m.bronze);
  for(const s of both) {
    box(s*3.826,1.826,9.171,.209,3.661,.316,m.lacquer);
    box(s*3.826,1.972,8.994,.087,2.107,.063,m.azure);
    k.spot(s*3.349,3.732,7.026,.662);
  }
}

function cellar(k:Room) {
  const {frame,m}=k;
  for(const i of [-1,0,1]) {
    const f=frame(-8.626,14.975+i*2.124,-pi/2);
    f.box(0,1.807,-.206,2.108,3.581,.065,m.plum);
    f.box(0,.437,-.011,2.079,.872,.423,m.lacquer);
    f.box(0,3.169,0,2.117,.233,.464,m.lacquer);
    display(k,f,2.042,4,4);
    for(const s of both) {
      f.box(.5*s,1.979,.212,.95,2.136,.036,m.crystal);
      f.box(.949*s,1.979,.238,.048,2.178,.074,m.bronze);
      f.box(.067*s,1.63,.267,.033,.581,.045,m.gold);
    }
    f.box(0,3.042,.172,1.956,.038,.099,m.amberGlow);
    k.spot(-7.799,3.781,14.975+i*2.124,.446);
  }
}

function circleBar(k:Room) {
  const {frame,m,box,add,cone,spot}=k;
  const x=11.067,z=14.946;
  const f=frame(x,z,pi/2);
  underbar(k,f,5.451,2.526,true);
  // A circular wine showcase sits on the island. The open centre and
  // gaps between each curved shelf expose the timber screen beyond.
  const r=.914;
  cone([x,2.297,z],.156,2.426,m.bronze,.156,13,true);
  for(const h of [1.119,1.616,2.133,2.634,3.128]) {
    cone([x,h,z],r,.067,m.blue,r,27);
    cone([x,h-.008,z],r+.018,.035,m.azure,r+.018,28,true);
  }
  for(const j of seq(8)) {
    const a=j*pi/4;
    box(x+r*Math.sin(a),2.125,z+r*Math.cos(a),.051,2.08,.063,m.bronze,-a);
  }
  for(const j of seq(4)) {
    const y=[1.154,1.653,2.169,2.668][j];
    for(const i of seq(13)) {
      const a=(i+.142*j)*2*pi/13;
      bottle(k,[x+.735*Math.sin(a),y,z+.735*Math.cos(a)],i+j);
    }
  }
  for(const s of both) {
    flowers(k,[x,1.084,z+s*2.087],true);
    goblet(k,[x-.974,1.084,z+s*1.236],true);
    votive(k,[x-1.032,1.084,z+s*1.714]);
    k.bounce(x-1.041,1.292,z+s*1.562,.359);
  }
  add(new THREE.TorusGeometry(1.066,.045,5,28).rotateX(pi/2),[x,3.584,z],m.amberGlow);
  cone([x,3.689,z],1.165,.186,m.lacquer,1.239,26);
  cone([x,3.997,z],.291,.543,m.bronze,.433,14);
  for(const bz of [11.408,14.946,18.487]) {
    spot(9.04,4.265,bz,.741);
    spot(13.311,4.265,bz,.579);
  }
  // Cold preparation drawers against the return wall.
  const prep=frame(13.988,z,pi/2);
  prep.box(0,.452,0,7.654,.902,.609,m.lacquer);
  prep.box(0,.926,0,7.759,.062,.711,m.stone);
  prep.box(0,2.137,-.284,7.622,2.358,.092,m.blue);
  for(const i of seq(8)) {
    const u=(i-3.5)*.922;
    prep.box(u,.483,.309,.871,.688,.042,m.plum);
    prep.box(u,.609,.349,.273,.038,.043,m.bronze);
    prep.box(u,2.126,-.215,.051,2.393,.072,m.gold);
  }
  for(const s of both) {
    prep.box(s*2.372,1.098,.081,.928,.294,.301,m.steel);
    for (const i of seq(4))bottle(k,prep.at(s*2.372+(i-1.5)*.195,1.247,.083),i+1);
  }
}

export function bars(k:Room) {
  lingLing(k);
  circleBar(k);
  cellar(k);
}
