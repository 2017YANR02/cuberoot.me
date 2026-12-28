import * as THREE from 'three';
import {
  localFace, onFace, panel, planPoint, roundedPlan, scaled, type Face, type Point,
} from './space-shanghai-block';
import { plate } from './space-shanghai-white-magnolia-kit';
import { both, datum, type Sky } from './space-shanghai-magnolia-high-kit';
import { cake, planter } from './space-shanghai-magnolia-high-service';

const heading = Math.PI * .61;
const bar = localFace(17.94,17.25,heading);
const oak = .024;

function deck({ g, m }: Sky) {
  // Follow the actual scalloped glass instead of resting a rectangular
  // platform against the opening. The clipped corner meets the stone aisle.
  const planks: Point[] = [...scaled(plate(datum).slice(105,120),.994),[13.39,16.64],[16.64,13.39]];
  g.extrude({ points: planks }, .003, oak - .003, m.oak);
  for (let i=0;i<39;i++) {
    const x = 13.537 + i*.309, cuts: number[] = [];
    for (let j=0;j<planks.length;j++) {
      const [a,b]=planks[j], [u,v]=planks[(j+1)%planks.length];
      if ((a>x)!==(u>x)) cuts.push(b + (x-a)*(v-b)/(u-a));
    }
    if (cuts.length !== 2) continue;
    const z0=Math.min(...cuts)+.034, z1=Math.max(...cuts)-.034;
    g.box([.009,.003,z1-z0],[x,oak+.0004,(z1+z0)/2],m.jointOak);
  }
}

function lanterns(k: Sky) {
  const { g, m, sign } = k;
  // The freestanding metal gantry spans the worktop. Its warm apertures are
  // recessed behind rounded square lips and alternate in height by row.
  for (const s of both) {
    for (const v of both) {
      panel(g,bar,[.076,3.526,.077],[s*3.542,1.78,v*2.74],m.silver);
      panel(g,bar,[.141,.092,.143],[s*3.542,.061,v*2.74],m.frame);
    }
    panel(g,bar,[7.196,.106,.083],[0,3.524,s*2.74],m.silver);
    panel(g,bar,[.103,.115,5.54],[s*3.54,3.53,0],m.silver);
  }
  for (let j=0;j<4;j++) {
    const u = (j-1.5)*1.706;
    for (const s of both) panel(g,bar,[.038,.047,5.482],[u+s*.458,3.47,0],m.silver);
    for (let i=-1;i<=1;i++) {
      const d = i * 1.743, bottom = 3.04 + ((i+j+1)%2)*.118;
      const f: Face = (x,y,z=0) => bar(u+x,y,d+z);
      const square = (a: number): Point[] => [[-a,-a],[a,-a],[a,a],[-a,a]].map(([x,z]) => planPoint(f,x,z));
      const hole = roundedPlan(f,.424,.424,4.4,16);
      g.extrude({points:square(.557), holes:[hole]},bottom,.239,m.plaster);
      g.extrude({points:roundedPlan(f,.435,.435,4.4,16)},bottom+.067,.036,m.cove);
      g.extrude({points:roundedPlan(f,.393,.393,4.4,16)},bottom+.048,.029,m.silk);
      for (const s of both) panel(g,f,[.028,3.49-bottom-.218,.055],[s*.457,(3.49+bottom+.218)/2,0],m.silver);
    }
  }
  panel(g,bar,[1.793,.212,.08],[.35,3.485,2.78],m.cove);
  sign(bar,'thePEOPLE',[.35,3.487,2.826],1.034,.141,m.joint);
}

function counters({ g, m }: Sky) {
  panel(g,bar,[4.856,.154,.731],[0,.088,0],m.coffee);
  panel(g,bar,[5.019,.86,.813],[0,.516,0],m.tawny);
  for (let i=-10;i<=10;i++) {
    const u = i*.201;
    panel(g,bar,[.134,.874,.093],[u,.544,.448],m.oak);
    panel(g,bar,[.024,.843,.022],[u+.068,.548,.463],m.cove);
  }
  for (const s of both) panel(g,bar,[.444,.959,.929],[2.345*s,.497,.01],m.porcelain);
  panel(g,bar,[5.223,.106,1.02],[0,.976,0],m.porcelain);
  panel(g,bar,[4.29,.038,.036],[0,.914,.458],m.amber);
  panel(g,bar,[3.485,.905,.63],[-.361,.475,-1.922],m.plaster);
  panel(g,bar,[3.565,.072,.712],[-.361,.96,-1.922],m.floor);
  for (let i=-2;i<=2;i++) {
    panel(g,bar,[.653,.738,.051],[i*.68-.36,.513,-1.594],m.column);
    panel(g,bar,[.224,.02,.049],[i*.68-.36,.787,-1.564],m.brass);
  }
  // Backlit point of sale with a hinged support, cup rail and cable shoe.
  panel(g,bar,[.279,.031,.206],[1.022,1.041,.164],m.joint);
  panel(g,bar,[.043,.217,.044],[1.022,1.15,.16],m.frame);
  onFace(g,bar,new THREE.BoxGeometry(.338,.248,.034).rotateX(-.28).translate(1.022,1.261,.165),m.joint);
  onFace(g,bar,new THREE.BoxGeometry(.311,.217,.009).rotateX(-.28).translate(1.022,1.267,.187),m.blue);
}

function espresso(k: Sky) {
  const { g, m, rod, pad, line } = k;
  const f: Face = (u,y,d=0) => bar(u-.33,y,d-.042);
  pad(f,[.615,.315],1.03,.083,m.joint,5);
  pad(f,[.594,.238],1.232,.268,m.column,6);
  pad(f,[.602,.244],1.49,.052,m.frame,6);
  panel(g,f,[1.129,.126,.075],[0,1.378,.224],m.brass);
  for (let i=-10;i<=10;i++) panel(g,f,[.008,.079,.01],[i*.045,1.378,.266],m.coffee);
  panel(g,f,[.744,.024,.023],[0,1.462,.237],m.cove);
  panel(g,f,[.893,.149,.037],[0,1.166,.172],m.joint);
  for (const side of both) {
    panel(g,f,[.096,.409,.393],[side*.544,1.29,.064],m.joint);
    line(f(side*.503,1.544,-.203),f(side*.503,1.598,-.203),.013,m.brass);
    line(f(side*.503,1.544,.202),f(side*.503,1.598,.202),.013,m.brass);
    line(f(-.507,1.596,side*.204),f(.507,1.596,side*.204),.014,m.brass);
    line(f(side*.552,1.371,-.112),f(side*.67,1.221,-.18),.023,m.silver);
    line(f(side*.67,1.221,-.18),f(side*.668,1.134,-.271),.016,m.silver);
  }
  for (const i of [-1,0,1]) {
    const u = i*.303;
    const [x,z] = planPoint(f,u,-.188);
    rod(x,z,1.183,1.253,.06,m.silver,10);
    line(f(u,1.202,-.188),f(u+.056,1.21,-.463),.029,m.joint);
    panel(g,f,[.204,.064,.056],[u,1.389,-.223],m.joint);
    for (let j=-2;j<=2;j++) panel(g,f,[.015,.025,.014],[u+j*.035,1.387,-.255],m.cove);
    for (const side of both) {
      const [a,b] = planPoint(f,u+side*.057,.061);
      rod(a,b,1.541,1.626,.047,m.porcelain,10,.035);
    }
  }
  for (let i=-12;i<=12;i++) panel(g,f,[.018,.012,.132],[i*.038,1.118,-.224],m.silver);
  for (const [u,v] of [[-1.379,.043],[-1.828,-.118]]) {
    const [x,z] = planPoint(bar,u,v);
    const seat: Face = (a,y,d=0) => bar(u+a,y,v+d);
    pad(seat,[.121,.149],1.028,.053,m.frame);
    rod(x,z,1.073,1.439,.112,m.porcelain,12,.092);
    rod(x,z,1.417,1.517,.097,m.joint,12,.096);
    rod(x,z,1.507,1.692,.052,m.coffee,12,.105);
    rod(x,z,1.692,1.742,.106,m.glass,12,.108,true);
    rod(x,z,1.742,1.758,.115,m.joint,12);
    panel(g,seat,[.104,.166,.078],[0,1.339,-.125],m.frame);
  }
  for (const u of [-2.245, -.876, .637]) {
    const [x,z] = planPoint(bar,u,.146);
    rod(x,z,1.026,1.204,.042,m.porcelain,10,.057);
    for (let j=0;j<3;j++) rod(x,z,1.198+j*.024,1.211+j*.024,.057,m.plaster,10);
  }
}

function vitrine(k: Sky) {
  const { g, m, rod } = k;
  const f: Face = (x,y,z=0) => bar(1.884+x,y,.045+z);
  panel(g,f,[1.059,.051,.559],[0,1.051,0],m.frame);
  for (const s of both) {
    panel(g,f,[1.054,.433,.012],[0,1.284,s*.269],m.glass);
    panel(g,f,[.014,.429,.537],[s*.518,1.283,0],m.glass);
    for (const side of both) panel(g,f,[.021,.457,.02],[side*.511,1.284,s*.262],m.silver);
  }
  panel(g,f,[1.033,.017,.545],[0,1.276,0],m.column);
  panel(g,f,[1.065,.036,.558],[0,1.517,0],m.silver);
  for (let i=0;i<2;i++) for (let j=-2;j<=2;j++) {
    const u = j*.191, y = i===0 ? 1.078 : 1.285;
    cake(k,f(u,y,.061),i===0?j!==1:j===-2,false);
    panel(g,f,[.101,.048,.016],[u,y+.022,.188],m.porcelain);
  }
  for (let i=0;i<6;i++) {
    const [x,z] = planPoint(bar,-1.138+i*.164,-1.815);
    rod(x,z,.994,1.183,.061,i%2?m.porcelain:m.coffee,10);
    rod(x,z,1.181,1.214,.069,m.brass,10);
  }
  for (const side of both) {
    const x = side * .471;
    panel(g,f,[.014,.036,.477],[x,1.486,0],m.cove);
  }
}

// The stepped white display returns through the space alongside the till.
// Each edge grows out of the previous one, leaving a real square aperture.
function steppedWall(k: Sky) {
  const { g, m } = k;
  const [x,z] = planPoint(bar,3.086,-.109);
  const f = localFace(x,z,heading - Math.PI / 2);
  for (let i=0;i<5;i++) {
    const u = .734+i*.181, d = .397-i*.177, h = .328-i*.061, top=1.838+i*.067;
    panel(g,f,[u+.971,h,.183],[(u-.971)/2,oak+h/2,d],m.plaster);
    panel(g,f,[.172,top-h+.015,.182],[u-.081,oak+(h+top)/2,d],m.plaster);
    panel(g,f,[u+.978,.159,.181],[(u-.978)/2,oak+top+.071,d],m.plaster);
  }
  panel(g,f,[.228,1.954,.896],[-.917,1.006,.039],m.plaster);
  // A small menu stand faces the queue at the near end of the display.
  panel(g,bar,[.536,.049,.336],[2.279,.048,.986],m.joint);
  panel(g,bar,[.063,1.022,.086],[2.279,.546,.984],m.frame);
  panel(g,bar,[.599,.471,.052],[2.279,1.124,.984],m.joint);
  for (let row=0;row<3;row++) for (let col=0;col<4;col++) {
    panel(g,bar,[.102,.068,.019],[2.083+.131*col,1.251-.127*row,1.015],
      [m.coral,m.cream,m.peacock,m.column][(col+row)%4]);
    panel(g,bar,[.071,.011,.018],[2.069+.131*col,1.199-.127*row,1.016],m.plaster);
  }
  // The gantry carries the round clock just above the pastry station.
  const p: Face = (a,y,v=0) => bar(a+.305,y,v-1.941);
  panel(g,p,[.261,1.282,.148],[0,1.633,0],m.plaster);
  onFace(g,p,new THREE.CylinderGeometry(.179,.179,.064,24).rotateX(Math.PI/2).translate(0,2.358,0),m.silver);
  onFace(g,p,new THREE.CircleGeometry(.164,24).translate(0,2.358,.036),m.porcelain);
  for (let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    panel(g,p,[.012,.012,.007],[.14*Math.cos(a),2.358+.14*Math.sin(a),.039],m.frame);
  }
  g.beam(p(0,2.358,.045),p(.091,2.423,.045),.009,m.joint);
  g.beam(p(0,2.358,.049),p(-.052,2.396,.049),.012,m.joint);
}

// Eleven face-lit characters. Seven do not exist in the tower's small sign
// subset. Lay those short channel strokes directly on the cafe display.
function display(k: Sky) {
  const { g, m, sign, rod } = k;
  const f: Face = (x,y,z=0) => bar(x-2.758, y, z+1.913);
  panel(g,f,[1.893,.934,.244],[0,1.617,.008],m.plaster);
  panel(g,f,[1.186,1.153,.244],[-.354,.579,.008],m.plaster);
  panel(g,f,[.419,1.153,.244],[.737,.579,.008],m.plaster);
  for (let i=0;i<3;i++) {
    const h = 1.871-i*.211;
    panel(g,f,[.225,h,.234],[1.052+i*.209,h/2+.008,.006],m.plaster);
    const [x,z] = planPoint(f,1.057+i*.209,0);
    rod(x,z,h+.004,h+.136,.037,m.joint,9,.042);
    rod(x,z,h+.131,h+.16,.041,m.brass,9);
  }
  panel(g,f,[2.758,.119,.691],[.202,.071,.042],m.plaster);
  const path: Record<string, string> = {
    '看': '91 22/15 95/17 97/51 48 2A/38 88 8D 3D 38/3A 8A/3C 8C',
    '得': '31 13/34 16/26 2D/51 91 95 55 51/53 93/47 A7/49 A9/87 8D 7D/5A 6B',
    '到': '11 61/31 15 65 54/47 4B/28 68/1C 6A/83 89/A1 AD 8D',
    '景': '21 91 95 25 21/23 93/55 56/16 A6/28 98 9A 2A 28/5A 5D 4D/3B 1D/8B AD',
    '的': '31 23/13 53 5C 1C 13/17 57/81 66/73 A3 9D 7D/77 88',
    '咖': '13 33 3A 1A 13/51 58 4C/44 74 7C 6C/83 A3 AC 8C 83',
    '啡': '13 33 3A 1A 13/61 69 5D/81 8D/44 64/47 67/4A 6A/84 A4/87 A7/8A AA',
  };
  function letter(c: string, u: number, y: number, h: number) {
    if (!path[c]) { sign(f,c,[u,y,.141],h*.92,h,m.amber); return; }
    const pt = (v: string, d: number) => f(u + (parseInt(v[0],16)-5.5)*h/11,
      y + (7 - parseInt(v[1],16))*h/12,.144+d*.0007);
    for (const [j,line] of path[c].split('/').entries()) {
      const points = line.split(' ').map(a => pt(a,j));
      for (let i=1;i<points.length;i++) g.beam(points[i-1],points[i],h*.092,m.amber,.011);
    }
  }
  // A columnar cactus and a pair of lower shoots in the end trough.
  const [cx,cz] = planPoint(f,1.168,.525);
  panel(g,f,[.693,.243,.319],[1.113,.136,.53],m.porcelain);
  panel(g,f,[.639,.025,.263],[1.113,.259,.53],m.coffee);
  for (const [u,h] of [[-.196,.604],[0,1.45],[.178,.831]]) {
    const [x,z] = planPoint(f,1.168+u,.525);
    rod(x,z,.266,h,.054,m.leaf,10,.068);
    k.pebble([x,h-.004,z],[.068,.077,.068],m.leaf,10,4);
  }
  for (let j=0;j<8;j++) {
    const a=j*Math.PI/4;
    rod(cx+.058*Math.sin(a),cz+.058*Math.cos(a),.259,1.414,.008,m.olive,5,.011,true);
  }
  [...'看得到风景的'].forEach((c,i) => letter(c,(i-2.5)*.191,1.751,.166));
  [...'人民咖啡馆'].forEach((c,i) => letter(c,(i-2)*.233,1.491,.205));
  for (const r of [.052,.094]) {
    onFace(g,f,new THREE.TorusGeometry(r,.012,5,19,Math.PI*1.64).rotateZ(-.692).translate(-.741,1.49,.151),m.amber);
  }
}

export function coffeeCounter(k: Sky) {
  deck(k);
  lanterns(k);
  counters(k);
  espresso(k);
  vitrine(k);
  steppedWall(k);
  display(k);
  planter(k,16.74,13.425,.523,.008);
  planter(k,15.345,20.766,.91,oak);
}
