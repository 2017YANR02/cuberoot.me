import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { front, length, planPoint, roundedPlan, type Face, type Plan } from './space-shanghai-block';
import { at, guestY, perimeter, type Hotel } from './space-shanghai-w-hotel-kit';
import type { Vec3 } from './space-state';

const cushion = ({ g }: Hotel, f: Face, size: Vec3, p: Vec3, radius: number,
  paint: THREE.Material, tilt = 0) => {
  const geo = new RoundedBoxGeometry(...size, 1, radius);
  const [x,,z] = f(0,0), [a,,b] = f(1,0);
  geo.rotateZ(tilt).rotateY(-Math.atan2(b-z,a-x));
  g.add(geo, paint, f(...p));
};

// Pleats gather at the seam rather than converging to a many-way pole.
function bao(k: Hotel, f: Face, y: number) {
  const silk = k.batch(k.m.linen);
  const ring = (r: number, h: number, shift: number) => Array.from({ length: 24 }, (_,i) => {
    const a = Math.PI*i/12 + shift;
    const rad = (i%2 ? .873 : 1) * r;
    return f(1.84 + Math.cos(a)*rad, y + h, -3.02 + Math.sin(a)*rad);
  });
  const rows = [ring(.17,0,0), ring(.236,.098,0), ring(.196,.182,.063),
    ring(.076,.233,.34), ring(.04,.219,.423)];
  for (let j=1;j<rows.length;j++) for (let i=0;i<24;i++) {
    const next = (i+1)%24;
    silk.quad(rows[j-1][i], rows[j][i], rows[j][next], rows[j-1][next]);
  }
  k.disk(f(1.84,y+.21,-3.02),.041,.027,k.m.linen);
}

function kingBed(k: Hotel, f: Face, side: number) {
  const { m, box, batch, disk } = k;
  // Wall modules, individual bedside controls and cantilevered reading lights.
  for (let i=0;i<7;i++) {
    box(f,[.096,2.89,.68],[side-.168,1.565,-.598-i*.69],m.oak);
    box(f,[.018,2.81,.009],[side-.218,1.565,-.938-i*.69],m.bronze);
  }
  box(f,[.068,.054,4.79],[side-.236,2.966,-2.671],m.led);
  box(f,[.14,.94,2.4],[side-.273,.685,-3.02],m.timber);
  for (const v of [-1.666,-4.374]) {
    box(f,[.54,.101,.557],[side-.486,.516,v],m.timber);
    box(f,[.57,.037,.578],[side-.486,.585,v],m.porcelain);
    box(f,[.11,.32,.414],[side-.35,.27,v],m.bronze);
    box(f,[.045,.134,.252],[side-.238,.779,v],m.ink);
    for (const dv of [-.082,-.029,.029,.082]) box(f,[.027,.041,.037],[side-.264,.791,v+dv],m.gold);
    batch(m.gold).chain([f(side-.198,1.43,v),f(side-.43,1.43,v),f(side-.506,1.37,v)],.028,6);
    disk(f(side-.5,1.342,v),.094,.123,m.bronze,12,.118);
    disk(f(side-.5,1.275,v),.109,.016,m.opal);
    disk(f(side-.598,.662,v),.051,.116,m.ivory,10,.047);
  }

  // Low plinth, upholstered divan, mattress, folded cover and two pillow pairs.
  box(f,[1.94,.148,1.837],[2.046,.074,-3.02],m.ink);
  cushion(k,f,[2.094,.242,2.087],[2.047,.25,-3.02],.059,m.charcoal);
  cushion(k,f,[2.039,.262,1.988],[2.047,.461,-3.02],.115,m.ivory);
  cushion(k,f,[2.008,.365,2.106],[1.906,.472,-3.02],.16,m.linen);
  cushion(k,f,[1.758,.139,2.062],[1.824,.615,-3.02],.069,m.linen);
  cushion(k,f,[.297,.095,2.061],[2.441,.674,-3.02],.047,m.ivory);
  for (const dv of [-.5,.5]) {
    cushion(k,f,[.222,.56,.945],[2.937,.837,-3.02+dv],.107,m.linen,-.215);
    cushion(k,f,[.391,.267,.911],[2.659,.784,-3.02+dv],.123,m.linen,-.311);
  }
  // The signature red chopstick bolsters and the steamed-bun cushion.
  bao(k,f,.673);
  for (const sign of [-1,1]) {
    const stick = at(f,1.824,-3.02,sign*.23);
    const p = stick(0,.749,sign*.346), q = stick(.725,.749,sign*.346);
    k.g.beam(p,q,.133,m.ink,.133,true);
    k.g.beam(stick(-.284,.749,sign*.346),p,.136,m.red,.136,true);
    k.g.beam(stick(.725,.749,sign*.346),stick(.797,.749,sign*.346),.136,m.red,.136,true);
  }
  for (const v of [-3.902,-2.138]) box(f,[.44,.362,.054],[.621,.181,v],m.red);
  for (let i=0;i<15;i++) cushion(k,f,[.444,.121,.116],[.621,.391,-3.868+i*.121],.043,m.red);
}

function wetRoom(k: Hotel, f: Face, side: number) {
  const { g, m, disk, box, pane, batch } = k;
  box(f,[3.262,.031,1.988],[1.687,.01,-6.195],m.porcelain);
  box(f,[3.2,2.93,.068],[1.681,1.493,-7.127],m.ink);
  for (let i=1;i<=14;i++) box(f,[3.15,.004,.013],[1.676,.04+.189*i,-7.086],m.bronze);
  pane(planPoint(f,side-.086,-5.193),planPoint(f,1.412,-5.193),guestY+.032,guestY+2.946,m.clear);
  for (const u of [1.412,side-.091]) box(f,[.044,2.968,.047],[u,1.496,-5.193],m.gold);
  box(f,[1.94,.038,.055],[2.371,2.941,-5.193],m.gold);
  box(f,[.052,1.08,.049],[1.413,1.174,-5.212],m.silver);
  const tub = at(f,side-.681,-6.137);
  const bowl = roundedPlan(tub,.459,.831,4,24);
  g.extrude({points:bowl,holes:[perimeter(bowl,-.065)]},guestY+.033,.526,m.ivory);
  g.extrude({points:perimeter(bowl,-.058)},guestY+.061,.067,m.porcelain);
  disk(tub(0,.131,-.592),.052,.012,m.silver);
  batch(m.silver).chain([tub(-.514,.03,-.432),tub(-.514,.755,-.432),tub(-.263,.755,-.432),
    tub(-.263,.704,-.432)],.042,8);
  // The shower riser sits on the end wall, clear of the central view.
  const chrome = batch(m.silver);
  chrome.chain([tub(0,.813,-.893),tub(0,2.252,-.893),tub(0,2.252,-.373),tub(0,2.2,-.373)],.033,6);
  disk(tub(0,2.178,-.373),.159,.044,m.silver,12);
  for (const s of [-1,1]) {
    chrome.strut(tub(s*.124,.879,-.972),tub(s*.124,.879,-.819),.074,6);
    box(tub,[.054,.021,.132],[s*.124,.908,-.797],m.silver);
  }
  box(f,[1.545,.115,.574],[.997,.837,-6.758],m.porcelain);
  box(f,[1.499,.086,.502],[.997,.274,-6.753],m.timber);
  for(const u of [.311,1.683]) {
    box(f,[.044,.668,.069],[u,.547,-6.971],m.bronze);
    for(const y of [.223,.766]) box(f,[.044,.038,.497],[u,y,-6.768],m.bronze);
  }
  for (let i=0;i<4;i++) {
    const u = .539+i*.234;
    g.beam(f(u,.417,-6.956),f(u,.417,-6.597),.191,m.linen,.191,true);
  }
  const basin = roundedPlan(at(f,.97,-6.724),.311,.193,5,16);
  g.extrude({points:basin,holes:[perimeter(basin,-.033)]},guestY+.895,.114,m.ivory);
  g.extrude({points:perimeter(basin,-.029)},guestY+.891,.039,m.porcelain);
  disk(f(.97,.932,-6.74),.028,.006,m.silver,8);
  batch(m.silver).chain([f(.97,.898,-6.987),f(.97,1.145,-6.987),f(.97,1.145,-6.819)],.034,8);
  disk(f(.547,.964,-6.858),.044,.139,m.bronze,8);
  disk(f(.547,1.052,-6.858),.018,.038,m.silver,8);
  chrome.strut(f(.547,1.071,-6.858),f(.61,1.071,-6.858),.013);
  disk(f(1.463,.951,-6.763),.056,.113,m.clear,10,.049);
  box(f,[1.476,1.34,.046],[1.002,1.813,-7.044],m.silver);
  for (const u of [.29,1.717]) box(f,[.028,1.33,.016],[u,1.812,-7.011],m.opal);
  box(f,[.546,.058,.418],[1.92,.471,-5.796],m.timber);
  for (const u of [1.691,2.145]) box(f,[.039,.415,.418],[u,.239,-5.796],m.timber);
  box(f,[.36,.064,.233],[1.92,.534,-5.796],m.linen);
}

function sittingRoom(k: Hotel, f: Face, side: number) {
  const { box, m, g, disk, batch } = k;
  // Ribbon seat below the bowed glass, set back from the actual mullions.
  box(f,[5.977,.28,.492],[0,.183,-.306],m.timber);
  for (let i=-2;i<=2;i++) cushion(k,f,[1.178,.113,.558],[i*1.197,.379,-.308],.053,m.red);
  for (const sign of [-1,1]) {
    const edge = sign*(side-.188);
    for (let i=0;i<7;i++) {
      const u = edge-sign*i*.064;
      const v = -.159+(i%2)*.127;
      batch(i>3?m.ivory:m.charcoal).strut(f(u,.051,v),f(u,3.08,v),.11,6);
    }
  }
  const desk = at(f,-2.014,-1.704);
  disk(desk(0,.725,0),.561,.049,m.ivory,24);
  disk(desk(0,.371,0),.062,.684,m.ivory,12,.113);
  disk(desk(0,.032,0),.284,.052,m.silver);
  disk(desk(.239,.759,.146),.125,.014,m.gold,16);
  disk(desk(.239,.82,.146),.067,.11,m.ivory,12,.056);
  box(at(desk,-.149,-.059,.204),[.272,.031,.19],[0,.768,0],m.red);
  box(at(desk,-.149,-.059,.204),[.268,.014,.188],[0,.787,0],m.linen);
  const chair=at(f,-1.18,-1.875,.417);
  for (const s of [-1,1]) for (const q of [-1,1]) {
    batch(m.oak).strut(chair(.221*s,.014,.227*q),chair(.139*s,.417,.147*q),.041);
  }
  cushion(k,chair,[.545,.126,.57],[0,.441,0],.061,m.charcoal);
  cushion(k,chair,[.114,.411,.572],[.216,.652,0],.055,m.charcoal,-.113);
  disk(f(-2.195,.194,-2.804),.291,.362,m.red,18,.315);
  disk(f(-2.195,.39,-2.804),.296,.048,m.red,18);
  // The service wall terminates in an open minibar and wardrobe.
  box(f,[.134,2.986,3.73],[-side+.135,1.493,-2.98],m.timber);
  box(f,[.059,1.044,1.823],[-side+.237,1.417,-3.009],m.ink);
  box(f,[.018,.947,1.724],[-side+.274,1.413,-3.009],m.charcoal);
  box(f,[.41,.093,2.183],[-side+.36,.736,-3.005],m.oak);
  box(f,[.656,2.923,2.038],[-side+.393,1.461,-5.928],m.timber);
  for (const y of [.401, .997, 1.569, 2.142]) box(f,[.451,.037,.963],[-side+.9,y,-5.409],m.oak);
  box(f,[.038,2.907,.043],[-side+.743,1.46,-6.457],m.gold);
  for (const v of [-5.28,-5.664]) {
    disk(f(-side+.957,1.108,v),.051,.183,m.clear);
    disk(f(-side+.946,1.74,v),.043,.31,m.leaves,9);
  }
  // Small branching coral motif on charcoal carpet, clear of the door and tile.
  for (let i=0;i<15;i++) {
    const u = Math.sin(i*7.824)*1.67 - .741, v = -1.238-(i*1.704)%3.774;
    const arm = at(f,u,v,i*.873);
    for (let j=0;j<3;j++) {
      const whorl = at(arm,j*.093,.056*j,j*.98);
      g.extrude({points:roundedPlan(whorl,.109,.051,2.1,6)},guestY+.002+i*.00004+j*.00084,.00054,
        (i+j)%3 ? m.red : m.violet);
    }
  }
}

export function panoramaRoom(k: Hotel, glass: Plan) {
  const { g, m, box } = k;
  const face = front(glass[0], glass[glass.length-1]);
  const f: Face = (u,y,v) => face(u,guestY+y,v);
  const side = length(glass[0],glass[glass.length-1]) / 2;
  const slab = [...glass,planPoint(f,-side,-9.673),planPoint(f,side,-9.673)];
  // Keep the corridor and room on a single structural plate. The doorway is
  // open through the entire rear partition. No opaque glass behind the view.
  g.extrude({points:slab},guestY-.36,.36,m.charcoal);
  g.extrude({points:slab},guestY+3.207,.38,m.ivory);
  for (const s of [-1,1]) {
    box(f,[.129,3.207,9.673],[s*(side-.0645),1.6035,-4.8365],m.porcelain);
    box(f,[.084,.236,7.08],[s*(side-.143),.118,-3.619],m.ink);
    box(f,[.298,.223,7.033],[s*(side-.234),3.093,-3.697],m.ivory);
    box(f,[.036,.027,6.98],[s*(side-.395),3.121,-3.692],m.led);
  }
  box(f,[side*2-.24, .163, .393],[0,3.097,-.047],m.ivory);
  box(f,[side*2-.5,.052,.038],[0,3.144,-.26],m.pink);
  box(f,[side*2-.26,.19,2.426],[0,3.106,-6.039],m.ivory);
  box(f,[side*2-.4,.043,.03],[0,3.115,-4.806],m.led);
  for (const u of [-2.171,-.041,1.788]) diskLight(u,-4.981);
  function diskLight(u: number, v: number) { k.disk(f(u,3.004,v),.061,.018,m.opal); }
  const dl = -1.808, dr = -.586;
  box(f,[side+dl,3.207,.163],[(dl-side)/2,1.6035,-7.27],m.oak);
  box(f,[side-dr,3.207,.163],[(dr+side)/2,1.6035,-7.27],m.timber);
  box(f,[dr-dl,.822,.164],[(dr+dl)/2,2.796,-7.27],m.oak);
  for (const u of [dl,dr]) box(f,[.066,2.388,.215],[u,1.194,-7.27],m.gold);
  box(f,[side*2-.236,3.203,.175],[0,1.604,-9.58],m.violet);
  box(f,[side*2-.44,.04,.07],[0,2.871,-9.472],m.pink);
  const door = at(f,dl+.034,-7.246,1.493);
  box(door,[1.14,2.353,.057],[.57,1.183,0],m.timber);
  box(door,[.112,.044,.156],[.995,.951,0],m.gold);
  kingBed(k,f,side);
  sittingRoom(k,f,side);
  wetRoom(k,f,side);
}
