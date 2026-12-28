import * as THREE from 'three';
import { onFace } from './space-shanghai-block';
import { pair, pi, suite as y, type RiverHotel } from './space-shanghai-bund-river-hotel-kit';
import { turn } from './space-shanghai-bund-river-hotel-decor';

function bathFill(k: RiverHotel,x: number,z: number) {
  const {g,m,river:f}=k;
  const start=f(x,y+.636,z),elbow=f(x,y+.831,z-.013);
  g.beam(start,elbow,.027,m.silver);
  g.beam(elbow,f(x,y+.832,z-.207),.026,m.silver,.047);
  for(const d of pair) k.disc(f(x+d*.101,y+.664,z),.029,.061,m.silver,8);
}

function vanity(k: RiverHotel) {
  const {m,river:f,box,disc,g,round}=k;
  const x=2.562,z=-4.022;
  box(f,[1.504,.765,.518],[x,y+.368,z],m.wood);
  box(f,[1.594,.088,.587],[x,y+.748,z],m.marble);
  box(f,[1.49,1.51,.077],[x,y+1.608,z-.219],m.wood);
  box(f,[1.391,1.399,.05],[x,y+1.608,z-.163],m.silver);
  box(f,[1.246,.039,.065],[x,y+2.345,z-.124],m.bulb);
  // Countertop porcelain basin with an exposed round waste and spout.
  const bowl=new THREE.LatheGeometry([[.12,0],[.178,.046],[.222,.172],[.209,.175],[.174,.092],[.109,.036],[.01,.033]]
    .map(([a,b])=>new THREE.Vector2(a,b)),16);
  g.add(bowl,m.silk,f(x,y+.782,z+.071));
  disc(f(x,y+.815,z+.071),.031,.011,m.silver);
  g.beam(f(x-.271,y+.771,z+.035),f(x-.271,y+1.107,z+.035),.031,m.silver);
  g.beam(f(x-.283,y+1.1,z+.035),f(x-.125,y+1.1,z+.035),.024,m.silver);
  for(const d of pair) {
    disc(f(x+.464+.051*d,y+.862,z+.036),.034,.145,m.wood,8);
    disc(f(x+.464+.051*d,y+.954,z+.036),.015,.044,m.gold,8);
    box(f,[.678,.627,.035],[x+d*.358,y+.375,z+.27],m.wood);
  }
  g.beam(f(x-.568,y+.657,z+.327),f(x+.569,y+.657,z+.327),.022,m.silver);
  round(f,[.466,.32,.044],[x-.114,y+.502,z+.349],m.silk,.018);
  k.light(f(x,y+2.203,z+.117));
  k.shadow(f(x,y,z),.954,.529);
}

export function bath(k: RiverHotel) {
  const {g,m,box,slab,round,disc,river:f}=k;
  slab(f,3.676,3.992,[1.868,y,-2.361],m.marble,.454);
  for(let i=0;i<6;i++) for(let j=0;j<7;j++) {
    if((i+j)%2)continue;
    const tile=new THREE.PlaneGeometry(.594,.546);
    onFace(g,f,tile.rotateX(-pi/2).translate(.34+i*.596,y+.005,-.713-.552*j),m.drape);
  }
  // Stone apron, inner lining, coping and deck. The bath is hollow all
  // the way to the floor, including the little ledge below the river pane.
  const x=1.791,z=-1.039;
  box(f,[2.349,.145,1.013],[x,y+.072,z],m.silk);
  for (const d of pair) {
    box(f,[2.419,.578,.189],[x,y+.291,z+.461*d],m.marble);
    box(f,[.345,.599,.768],[x+1.009*d,y+.296,z],m.marble);
    box(f,[2.436,.061,.222],[x,y+.602,z+.454*d],m.marble);
    box(f,[.381,.058,.706],[x+d*1.027,y+.599,z],m.marble);
    g.beam(f(x+.643*d,y+.466,z-.35),f(x+.643*d,y+.466,z-.149),.018,m.silver);
  }
  bathFill(k,x+.625,z+.451);
  disc(f(x+.594,y+.147,z),.047,.021,m.silver,12);
  // Fixed frameless screen, grab rail and recessed shelf beside the tub.
  box(f,[.022,2.141,1.156],[.644,y+1.675,-1.104],m.clear);
  box(f,[.026,2.155,.032],[.63,y+1.688,-1.675],m.gold);
  box(f,[.522,2.769,1.453],[3.363,y+1.381,-1.113],m.marble);
  const end=turn(f,3.086,-1.115,pi/2);
  box(end,[.74,.497,.057],[0,y+1.097,0],m.wood);
  box(end,[.68,.43,.047],[0,y+1.1,.013],m.teak);
  box(end,[.706,.033,.18],[0,y+.876,.084],m.gold);
  box(end,[.592,.031,.061],[0,y+1.287,.044],m.bulb);
  for(let i=-1;i<=1;i++) {
    const h=.145+.039*(i+1);
    disc(end(i*.128,y+.884+h/2,.098),.039,h,i?m.wood:m.silk,8);
    disc(end(i*.128,y+.892+h,.098),.021,.047,m.gold,8);
  }
  round(f,[.249,.347,.411],[3.346,y+.211,-2.695],m.silk,.083);
  round(f,[.681,.132,.39],[3.224,y+.402,-2.695],m.silk,.064);
  round(f,[.127,.662,.39],[3.529,y+.469,-2.695],m.silk,.04);
  round(f,[.467,.075,.37],[3.189,y+.481,-2.695],m.silk,.033);
  box(f,[1.449,.016,.655],[1.802,y+.012,-2.119],m.silk);
  k.shadow(f(3.29,y,-2.695),.411);
  // Mirror bracket and bench opposite the vanity.
  box(f,[.055,1.893,1.292],[.126,y+1.386,-2.504],m.silver);
  box(f,[.476,.077,1.109],[.387,y+.478,-2.511],m.teak);
  for (const d of pair) box(f,[.344,.461,.076],[.387,y+.224,-2.511+.462*d],m.wood);
  vanity(k);
}
