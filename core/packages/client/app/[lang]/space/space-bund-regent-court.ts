import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry } from './space-shanghai-geometry';
import { front, length, lettering, localFace, panel, planPoint, ribbon, type Face, type Plan } from './space-shanghai-block';
import { arrival, drum, move, pool, type Paint } from './space-bund-regent-kit';
import { regentLetters } from './space-bund-regent-letters';
import { bayTree, boxwood, hedge } from './space-bund-regent-garden';
import labels from './space-shanghai-inscriptions.json';

const road=(u:number,out:number)=>planPoint(arrival,u,out);
const grade=.114;
const wallDepth=7.097;

// Both sides of the stone sign can be read, from the road or through
// the entrance. The black channel letters stand clear of an acrylic back.
function identification(g: CityGeometry,f: Face,m: Paint,font: Font) {
  regentLetters(g,f,1.414,.004,2.646,.026,m.light,.042);
  regentLetters(g,f,1.414,.029,2.646,.048,m.black);
  lettering(g,f,font,labels.regentName,[0,.829,.032],2.257,.239,m.black,.041);
  lettering(g,f,font,labels.regentName,[0,.828,.004],2.257,.252,m.light,.032);
  panel(g,f,[6.84,.085,.662],[0,.178,.289],m.black);
  panel(g,f,[6.776,.027,.553],[0,.229,.306],m.water);
  panel(g,f,[6.911,.045,.047],[0,.221,.597],m.frame);
  panel(g,f,[6.665,.213,.182],[0,.329,-.057],m.black);
  panel(g,f,[6.677,.021,.106],[0,.424,.006],m.frame);
  // Follow the lip, free sheet and aerated toe in section. Reduce the
  // geometry compared with individual rods and keep the basin reflective.
  const row=(height:number,z:number,noise:number)=>Array.from({length:91},(_,i)=>{
    const x=(45-i)*.074;
    const v=.57*Math.sin(i*16.34)+.43*Math.cos(i*41.29);
    return f(x,height+noise*v,z+noise*Math.cos(i*13.41));
  });
  const fall=[row(.236,.237,0),row(.257,.122,.005),row(.304,.076,.004),
    row(.412,.059,.002),row(.438,.041,0),row(.44,-.002,0)];
  for(let i=1;i<fall.length;i++) ribbon(g,fall[i-1],fall[i],m.cascade);
  for(const hand of [-1,1]) panel(g,f,[.053,.061,.598],[hand*3.402,.233,.309],m.black);
  for(let i=-6;i<=6;i++) {
    const x=i*.519;
    drum(g,f(x,.251,.483),.034,.014,m.led,.034,8);
    pool(m,f(x,.323,.44),.167,1.28);
  }
  pool(m,f(0,1.408,.356),.262,1.94);
}

function monolith(g:CityGeometry,m:Paint,font:Font) {
  const f=move(arrival,0,wallDepth);
  const reverse: Face=(x,y,z=0)=>f(-x,y,-z);
  for(let j=0;j<7;j++) {
    const x=(j-3)*.957;
    panel(g,f,[.952,1.572,.298],[x,1.217,0],m.stone);
  }
  panel(g,f,[6.705,.029,.302],[0,2.014,0],m.marble);
  for(const s of [-1,1]) {
    panel(g,f,[1.498,1.462,.332],[s*4.104,.837,0],m.stone);
    panel(g,f,[1.505,.035,.341],[s*4.104,1.582,0],m.marble);
  }
  identification(g,move(f,0,.152),m,font);
  identification(g,move(reverse,0,.152),m,font);
  for(const s of [-1,1]) bayTree(g,move(arrival,3.908*s,5.925),grade,1.044,m,5+s);
}

// A smaller brushed-metal plaque, illuminated from a hood on pins, faces
// passengers waiting under the canopy. The supporting hedge stays uncut.
function plaque(g:CityGeometry,m:Paint,font:Font) {
  const f:Face=(x,y,z=0)=>arrival(7.568-x,y,6.791-z);
  for(const x of [-.259,.259]) {
    panel(g,f,[.011,.569,.011],[x,1.014,-.118],m.brass);
    panel(g,f,[.016,.018,.227],[x,1.301,-.051],m.brass);
    panel(g,f,[.016,.016,.167],[x,.946,-.103],m.brass);
  }
  panel(g,f,[.768,.46,.038],[0,.95,-.024],m.stone);
  panel(g,f,[.774,.467,.019],[0,.95,-.051],m.brass);
  panel(g,f,[1.043,.027,.086],[0,1.299,.054],m.brass);
  panel(g,f,[.926,.009,.039],[0,1.284,.053],m.light);
  regentLetters(g,f,1.004,.002,.518,.012,m.brass);
  lettering(g,f,font,labels.regentName,[0,.859,.008],.438,.045,m.brass,.011);
  pool(m,f(0,1.259,.093),.041,.717);
}

function arrow(g:CityGeometry,where:number,m:Paint) {
  const outline:Plan=[
    [-1.286,-.089],[.423,-.089],[.423,-.362],[1.18,0],[.423,.362],[.423,.089],[-1.286,.089],
  ];
  g.extrude({points:outline.map(([x,z])=>road(x+where,z+3.44))},grade-.001,.011,m.road);
}

function markings(g:CityGeometry,m:Paint) {
  const f=move(arrival,-21.618,3.431);
  for(const s of [-1,1]) {
    panel(g,f,[4.363,.011,.134],[0,grade+.004,s*2.24],m.road);
    panel(g,f,[.134,.011,4.543],[s*2.147,grade+.005,0],m.road);
    const diag=front(planPoint(f,-2.107,2.204*s),planPoint(f,2.107,-2.204*s));
    panel(g,diag,[6.131,.01,.105],[0,grade+.007+.001*s,0],m.road);
  }
  arrow(g,-13,m);
  arrow(g,-29,m);
  // An inset channel and a gently raised stone sill at the sliding doors.
  panel(g,arrival,[8.48,.044,2.318],[0,.159,-.884],m.drive);
  ribbon(g,[arrival(-4.231,.178,.263),arrival(4.231,.178,.263)],
    [arrival(-4.231,grade+.001,1.576),arrival(4.231,grade+.001,1.576)],m.drive);
  panel(g,arrival,[8.72,.026,.115],[0,grade+.003,1.669],m.frame);
  for(let i=-47;i<=47;i++) panel(g,arrival,[.026,.012,.105],[i*.091,.133,1.669],m.nickel);
}

function planting(g:CityGeometry,m:Paint) {
  for(const [from,to,d] of [[-27.46,-18.784,7.631],[-15.213,-4.814,7.189],[4.814,11.264,7.283]]) {
    const f=move(arrival,(from+to)*.5,d);
    const w=to-from;
    panel(g,f,[w,.146,.872],[0,grade+.066,0],m.frame);
    hedge(g,f,w-.072,grade+.136,1.079,.743,m,5);
    panel(g,f,[w-.021,.033,.061],[0,grade+.155,-.436],m.warm);
    panel(g,f,[w-.083,.034,.06],[0,grade+.152,.435],m.warm);
  }
  const end=road(11.255,7.269);
  const westEnd:Plan=[end,[-8.241,-17.02],[-18.518,-15.628]];
  for(let j=1;j<westEnd.length;j++) {
    const p=westEnd[j-1],q=westEnd[j];
    const f=front(q,p),w=length(p,q);
    panel(g,f,[w,.171,.896],[0,.188,0],m.black);
    hedge(g,f,w,.26,1.183,.817,m,3+j);
    panel(g,f,[w-.061,.031,.065],[0,.302,-.465],m.light);
  }
  for(let j=0;j<5;j++) {
    const x=-16.6+j*3.03;
    boxwood(g,localFace(x,-13.45,0),2.984,grade,.796,m,j,.741);
  }
  for(let i=0;i<3;i++) bayTree(g,localFace(-25.318,-6.53+6.6*i,0),grade,1.109,m,9+i);
  for(let i=0;i<4;i++) {
    const z=-3.528+5.883*i;
    boxwood(g,localFace(-30.268,z,Math.PI/2),5.761,grade,1.167,m,6+i,1.108);
  }
}

export function court(g: CityGeometry,m: Paint,font:Font) {
  // Stop at the inside kerb of Huangpu Road and at the service road to
  // the west. The public embankment and its street lamps continue beyond.
  const site:Plan=[[-32.4,-16.621],[-14.27,-19.327],road(9.776,9.227),road(3,7.81),
    road(-6,7.896),road(-30.727,8.818),road(-31.627,-.84),road(-31.514,-21.228),
    road(-31.71,-44.186),[64.92,6.745],[64.92,21.478],[55.714,26],[-32.4,26]];
  g.extrude({points:site},-.427,grade+.427,m.drive);
  monolith(g,m,font);
  plaque(g,m,font);
  markings(g,m);
  planting(g,m);
}
