import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, lettering, localFace, onFace, panel, planPoint, wall, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { hotelStone } from './space-shanghai-hotel-materials';
import { hotelCrest } from './space-shanghai-hotel-signs';
import { riverWingRoomBacking, riverWingRoomBay } from './space-shanghai-river-wing-room-window';
import labels from './space-shanghai-inscriptions.json';

export const hotelDatum: Point = [-456.75,1754.25];
const theta = -26.6*Math.PI/180;
export const hotelSite = localFace(0,0,theta);

// Large bay counts follow the west and north elevations, not the storeys
// used to generate the original OSM mass. The glass addresses individual
// occupied rooms, behind an actual rebate in the limestone.
export function riverWing(lots: Lot, material: MaterialFactory, font: Font) {
  const {g,finish,group} = block('Shangri-La River Wing',hotelDatum,lots,material);
  const wallStone = hotelStone(finish('rose stone',0xa58877,.04,.7,.097));
  const sill = hotelStone(finish('limestone',0xc2a38b,.037,.73,.117));
  const dark = finish('bronze reveals',0x53413b,.23,.54,.052);
  const silver = finish('window frames',0xb8b5a2,.4,.38,.106);
  const rail = finish('parapet steel',0x84756a,.43,.42,.079);
  const brown = finish('roof copper',0x744934,.145,.68,.076);
  const gleam = finish('cornice lamps',0xffce78,.16,.45,1.11);
  const gilt = finish('gold signs',0xffcb54,.26,.28,1.19);
  const bronzeSign = finish('roof sign backing',0x815a3e,.17,.56,.297);
  const pin = finish('facade stud lights',0xfff5db,.11,.29,1.64);
  const glass = curtain(finish('guest rooms',0x687b82,.21,.31,.001),'room');
  const club = curtain(finish('upper suites',0x6f8288,.32,.29,.001),'riverclub');
  const lower = curtain(finish('public rooms',0x445968,.35,.31,.001),'foyer');
  const site = hotelSite;
  const box = (a: number, b: number): Plan =>
    [[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,d]) => planPoint(site,u,d));
  const short = (side: number) => localFace(...planPoint(site,side*25.73),theta-side*Math.PI/2);
  const long = (side: number) => localFace(...planPoint(site,0,side*18.45),theta+(side<0?Math.PI:0));
  // The shop and meeting floors carry a continuous stone plinth. Narrow
  // horizontal glazing extends around the river-facing corner.
  g.extrude({ points:box(25.7,18.41) },-.18,17.93,wallStone);
  riverWingRoomBacking(g, site, box(24.83,17.53), dark);
  g.extrude({ points:box(23.37,16.31) },90.9,8.17,wallStone);
  const pitch = 3.36, first = 17.96, cornice = first+21*pitch;
  let baySerial = 0;
  function row(face: Face, x: number, span: number, depth: number, count: number, top = false) {
    const w = span/count, opening=w*(count === 1 ? .374 : .572);
    const gap = w-opening;
    const rise = top ? 22 : 21;
    const inFront = depth-.189;
    // Continuous vertical piers joined by transoms: only the glazing
    // behind each opening, no coincident full-height glass curtain.
    for (let i=0;i<=count;i++) {
      const u = x-span/2+i*w;
      const amount = i === 0 || i === count ? gap/2 : gap;
      const centre = u+(i===0?amount/2:i===count?-amount/2:0);
      panel(g,face,[amount,.08+rise*pitch,.85],[centre,first+rise*pitch/2,depth-.425],wallStone);
      if (i>0 && i<count) {
        panel(g,face,[.184,rise*pitch,.122],[u,first+rise*pitch/2,depth+.053],sill);
        panel(g,face,[.041,rise*pitch,.13],[u-.113,first+rise*pitch/2,depth+.028],dark);
      }
    }
    for (let c=0;c<count;c++,baySerial++) {
      const u=x-span/2+(c+.5)*w;
      const h=1.78;
      for (let r=0;r<rise;r++) {
        const y=first+(r+.5)*pitch;
        panel(g,face,[opening,pitch-h,.55],[u,y-pitch/2,depth-.275],wallStone);
        if ((c*37+r*29+baySerial*13)%19<3) {
          panel(g,face,[.199,.153,.11],[u+opening*.67,y-.798,depth+.029],pin);
        }
        const pane = new THREE.PlaneGeometry(opening,h);
        const uv=pane.getAttribute('uv');
        for(let i=0;i<uv.count;i++) uv.setXY(i, baySerial+.012+uv.getX(i)*.976,r+.01+uv.getY(i)*.98);
        if (baySerial === riverWingRoomBay.serial && r === riverWingRoomBay.row) {
          if (Math.abs(u - riverWingRoomBay.station) + Math.abs(y - riverWingRoomBay.midY) +
              Math.abs(opening - riverWingRoomBay.width) + Math.abs(h - riverWingRoomBay.height) > .0001) {
            throw new Error('River Wing room no longer matches the window grid');
          }
          pane.dispose();
        } else onFace(g,face,pane.translate(u,y,inFront),glass);
        for (const edge of [-1,1]) {
          panel(g,face,[.075,h,.108],[u+edge*opening*.326,y,inFront+.04],silver);
        }
        panel(g,face,[opening,.083,.262],[u,y-h/2+.037,depth-.086],sill);
        panel(g,face,[opening,.092,.177],[u,y+h/2-.043,depth-.117],rail);
      }
      panel(g,face,[opening,.85,.56],[u,first+rise*pitch-.39,depth-.28],wallStone);
    }
  }
  for (const side of [-1,1]) {
    for (const end of [true,false]) {
      const face = end ? short(side) : long(side);
      const width = end?36.9:51.46, span = end?26.25:30.32;
      const wing = (width-span)/2;
      const offset = end?.32:.235;
      row(face,0,span,offset,6);
      for (const dir of [-1,1]) {
        if (end) row(face,dir*(span+wing)/2,wing,-.013,1,true);
        else panel(g,face,[wing,74.03,.92],[dir*(span+wing)/2,54.91,-.469],wallStone);
        const corner=dir*(span+wing)/2;
        for (const [y,h,out] of [[18,.29,.16],[91.81,.55,.24],[92.47,.153,.07],[92.78,.387,.33]]) {
          panel(g,face,[wing+.39,h,1.03],[corner,y,out-.515],sill);
        }
        // Side returns of the six-window sky lounge.
        panel(g,face,[1.87,7.24,2.84],[dir*(span*.5-.28),95.62,-1.48],wallStone);
      }
      for (const [y,h,out] of [[17.56,.41,.21],[17.97,.33,.39],[cornice-.33,.16,.57],
        [cornice+.103,.52,.48],[cornice+.63,.27,.85],[99.38,.31,.5],[99.81,.4,.84]]) {
        panel(g,face,[span+1.32,h,1.14],[0,y,out-.57],sill);
      }
      const n = end?6:5, pitchTop=span/n;
      const wallFace = (u:number)=>planPoint(face,u,.072);
      wall(g,[wallFace(span/2),wallFace(-span/2)],cornice+.71,99.25,club,undefined,false);
      for (let i=0;i<=n;i++) {
        const u = -span*.5+i*pitchTop;
        panel(g,face,[.91,10.39,1.17],[u,94.18,-.233],wallStone);
        panel(g,face,[.43,.23,.46],[u,89.22,.484],rail);
        panel(g,face,[.31,.124,.19],[u,89.38,.387],gleam);
        if(i===n)break;
        for(const sign of [-1,1]) {
          panel(g,face,[.074,10.34,.095],[u+pitchTop*(.5+sign*.232),94.21,.13],silver);
        }
        for(let j=1;j<=2;j++) {
          const y=89.11+3.39*j;
          panel(g,face,[pitchTop-.856,1.01,.114],[u+pitchTop*.5,y,.172],dark);
          panel(g,face,[pitchTop-.856,.122,.131],[u+pitchTop*.5,y+.5,.213],silver);
        }
      }
      // The east side is built into the connecting podium.
      if(end&&side>0)continue;
      const count=end?8:10;
      for(let i=0;i<count;i++) {
        const u=(i-(count-1)/2)*(end?4.28:4.52);
        if (!end&&side>0&&u> -10)continue;
        for(const [h,w,rise] of [[3.4,3.07,5.11],[10.17,3.17,2.42],[15.1,1.52,1.65]]) {
          panel(g,face,[w+.29,rise+.32,.18],[u,h,.047],sill);
          const d=.152;
          wall(g,[planPoint(face,u+w/2,d),planPoint(face,u-w/2,d)],h-rise/2,h+rise/2,lower,undefined,false,i*3.6);
          for(const sign of [-1,1]) panel(g,face,[.086,rise,.162],[u+sign*w*.232,h,.198],rail);
          panel(g,face,[w+.31,.14,.39],[u,h-rise/2-.026,.188],sill);
          if(h<6)panel(g,face,[w+.56,.234,.74],[u,6.09,.307],sill);
        }
      }
      panel(g,face,[width+.32,.28,.49],[0,7.55,.117],sill);
    }
  }
  for (const side of [-1,1]) {
    const sign = long(side);
    hotelCrest(g,sign,gilt,18.562,88.22,.186,3.41);
    [...labels.shangriLa].forEach((c,i) => lettering(g,sign,font,c,[18.562,82.7-i*4.55,.226],3.27,2.81,gilt,.25));
    for (const dir of [-1,1]) {
      for (let i=0;i<3;i++) {
        const u=dir*(17.42+2.53*i);
        panel(g,sign,[.54,.28,.62],[u,18.52,.123],rail);
        panel(g,sign,[.36,.09,.21],[u,18.677,.227],gleam);
      }
    }
  }
  // Broad windows facing Fucheng Road at the River Wing pool.
  const poolFace=short(-1);
  panel(g,poolFace,[27.76,3.66,.23],[0,14.9,.272],dark);
  for(let k=0;k<6;k++) {
    const u=(k-2.5)*4.58;
    wall(g,[planPoint(poolFace,u+2.11,.421),planPoint(poolFace,u-2.11,.421)],13.2,16.53,lower,undefined,false,k*4.58);
    panel(g,poolFace,[.28,3.53,.55],[u-2.29,14.88,.35],sill);
    panel(g,poolFace,[.08,3.31,.115],[u,14.89,.496],silver);
  }
  for(const y of [13.04,16.76]) panel(g,poolFace,[28.52,.209,.85],[0,y,.26],sill);
  // Two setbacks form a cruciform upper floor. Each projecting bay gets
  // deep cornices and a roof slab. The copper roof has a short, flat ridge.
  const cross = [[-25.94,-13.41],[-15.53,-13.41],[-15.53,-18.8],[15.53,-18.8],
    [15.53,-13.41],[25.94,-13.41],[25.94,13.41],[15.53,13.41],[15.53,18.8],
    [-15.53,18.8],[-15.53,13.41],[-25.94,13.41]].map(([u,d])=>planPoint(site,u,d));
  g.extrude({points:cross},99.6,.44,rail);
  for(const face of [short(-1),short(1),long(-1),long(1)]) {
    const span = Math.hypot(face(0,0)[0],face(0,0)[2])>21 ? 26.6:30.43;
    for (let i=0;i<=32;i++) panel(g,face,[.038,.53,.043],[(i/32-.5)*span,100.3,.106],rail);
    panel(g,face,[span,.052,.051],[0,100.585,.106],rail);
  }
  const hip=box(23.96,14.8),ridge=box(16.71,6.39);
  wall(g,hip,100.02,111.98,brown,ridge);
  g.extrude({points:ridge},111.84,.18,rail);
  for(let i=0;i<hip.length;i++) {
    const j=(i+1)%hip.length;
    const n=i%2?14:22;
    for(let k=0;k<n;k++) {
      const p = (plan: Plan): Point => [
        plan[i][0]*(1-k/n)+plan[j][0]*k/n,
        plan[i][1]*(1-k/n)+plan[j][1]*k/n,
      ];
      const [ax,az]=p(hip), [bx,bz]=p(ridge);
      g.beam([ax,100.08,az],[bx,112.02,bz],.086,rail);
    }
  }
  for (const [face,w,word] of [[short(-1),23.38,true],[long(-1),23.1,true],
    [short(1),23.38,true],[long(1),23.1,false]] as const) {
    panel(g,face,[w,3.67,4.26],[0,102.25,-2.77],brown);
    for(let j=0;j<15;j++) panel(g,face,[w,.059,.153],[0,100.65+j*.222,-.581],dark);
    for(let i=-7;i<=7;i++) {
      const u=i*w/14;
      panel(g,face,[.107,3.74,.18],[u,102.29,-.55],rail);
      if(i%2)continue;
      panel(g,face,[.27,.17,.34],[u,100.2,-.087],gleam);
      if(word){
        g.beam(face(u,102.1,-2.92),face(u,104.18,-.3),.093,dark);
        panel(g,face,[.106,3.05,.122],[u,102.61,-.298],dark);
      }
    }
    if (!word) continue;
    for(const h of [101.13,104.13])panel(g,face,[w,.092,.188],[0,h,-.275],dark);
    // The recent photos show a smaller all-capital inscription on the
    // cheek of the roof, with a compact crest to the left.
    panel(g,face,[19.72,3.03,.37],[0,102.66,-.367],bronzeSign);
    hotelCrest(g,face,gilt,-8.32,102.72,-.142,2.68);
    wordmark(g,face,font,labels.shangriRoof,[1.56,102.76,-.142],15.99,1.92,gilt,
      { depth:.129, weight:.009, spacing:.061 });
  }
  return group();
}
