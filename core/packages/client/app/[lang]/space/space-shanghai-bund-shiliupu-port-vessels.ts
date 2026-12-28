import * as THREE from 'three';
import {
  planPoint, ribbon, wall, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { lift } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';
import { cabin, pontoon, sides, type Berth, type Port } from './space-shanghai-bund-shiliupu-port-kit';

// Dimensions and deck types follow the Shanghai Tourism Trade Association's
// fleet catalogue. These are moored examples, not a live berth assignment.
// Positions are kept separate from the two lanes of traffic in ShanghaiScene.
const fleet = [
  { zone:0, index:2, name:'Mingxin', length:36, beam:10, levels:2 },
  { zone:0, index:4, name:'Puyou 6', length:40.5, beam:10, levels:2 },
  { zone:1, index:2, name:'Princess Meili', length:40.6, beam:10, levels:2 },
  { zone:2, index:1, name:'Pujiang 1', length:57, beam:17, levels:3 },
  { zone:2, index:3, name:'Captain 5', length:47.4, beam:20, levels:2 },
] as const;
type Vessel = typeof fleet[number];
export const vesselAt = (b: Berth) => fleet.find(v=>v.zone===b.zone && v.index===b.index);
const rise=3.06;
const stepStart=2.33, stepEnd=7.6, stepHalf=.894;

// Port faces the terminal, bow downstream. The low flared forefoot of the
// white launches differs from the broad oval footprint of Captain 5.
function hull(p: Port, f: Face, v: Vessel, berth: Berth) {
  const { g,m,box,line,rail,slab } = p;
  const L=v.length/2, B=v.beam/2;
  const rounded=v.name==='Captain 5', dragon=v.name==='Pujiang 1';
  const paint=dragon ? m.red : rounded ? m.silver : m.shell;
  const trim=dragon ? m.brass : m.navy;
  const pts: Plan = rounded ?
    [[-1,.168],[-.955,.528],[-.807,.861],[-.62,.97],[-.48,1],[.52,1],[.745,.942],[.926,.739],[1,.403]] :
    [[-1,.024],[-.963,.258],[-.864,.59],[-.718,.858],[-.572,.971],[-.406,1],[.794,1],[.951,.948],[1,.802]];
  const stations=pts.concat(pts.slice().reverse().map(([u,d]):Point=>[u,-d])).reverse();
  const section=(length:number,beam:number) => stations.map(([u,d])=>planPoint(f,u*length,d*beam));
  const bottom=section(.816*L,.756*B),water=section(.925*L,.934*B);
  const shoulder=section(.99*L,.993*B), edge=section(L,B);
  wall(g,bottom,-.69,.274,m.tyre,water);
  wall(g,water,.274,cabin-.44,paint,shoulder);
  wall(g,shoulder,cabin-.44,cabin-.132,trim,edge);
  slab(f,dragon ? m.oak : m.timber,stations.map(([u,d])=>[u*L,d*B]),cabin,.139);
  // Side gates line up with the hinged brows. The river rail never opens.
  for (const s of sides) {
    const z=B*s;
    const a=(rounded ? -.48 : -.406)*L, b=(rounded ? .52 : .794)*L;
    if (s===1) {
      rail(f(a,cabin,z),f(-1.38,cabin,z),1.045,2.41,m.shell,m.clear);
      rail(f(1.38,cabin,z),f(b,cabin,z),1.045,2.41,m.shell,m.clear,false);
    } else rail(f(a,cabin,z),f(b,cabin,z),1.045,2.41,m.shell,m.clear,false);
    box(f,m.tyre,(a+b)/2,cabin-.292,z,b-a,.173,.152);
    box(f,dragon ? m.honey : m.pool,(a+b)/2,cabin-.161,z,b-a,.039,.065);
    for (let i=0;i<6;i++) {
      const u=a+(i+.51)*(b-a)/6;
      box(f,m.obsidian,u,.814,z*.972,.617,.252,.078);
    }
    // Taut hawsers run from the bow and stern back to the paired bitts.
    line(f(s*.65*L,cabin+.33,B*.78),berth.frame(s*(berth.size/2-2.2),pontoon+.391,1.0),m.slate,.06);
    box(f,m.slate,s*.65*L,cabin+.17,B*.78,.35,.347,.284);
    for (const [a,b] of [[0,rounded ? 4 : 5],[rounded ? 5 : 6,pts.length-1]]) {
      const arc=pts.slice(a,b+1).map(([u,d])=>f(u*L,cabin,s*d*B));
      const top=arc.map(q=>lift(q,1.045));
      ribbon(g,arc,top,m.clear);
      for (let i=0;i<arc.length-1;++i){
        line(top[i],top[i+1],dragon ? m.brass : m.shell,.08,.083);
        line(arc[i],top[i],m.steel,.055);
      }
    }
  }
  for (const [u,d] of [pts[0],pts[pts.length-1]]) {
    const a=f(u*L,cabin,d*B), b=f(u*L,cabin,-d*B);
    if (d*B>.35) rail(a,b,1.045,2.52,m.shell,m.clear);
    else line(lift(a,1.045),lift(b,1.045),m.brass,.098);
  }
}

function ladder({m,box,rail}:Port,f:Face,y:number) {
  // A straight run of seventeen open risers. The stairwell cuts through the
  // upper slab and its underside, including the separate coaming.
  const pitch=(stepEnd-stepStart)/17;
  for (let i=0;i<17;i++) {
    box(f,m.oak,stepStart+(i+.5)*pitch,y+.18*(i+1)-.059,0,pitch,.118,2*stepHalf-.047);
  }
  for (const s of sides) {
    const z=s*(stepHalf-.037);
    rail(f(stepStart,y+.132,z),f(stepEnd,y+rise,z),.962,1.821,m.steel,m.clear);
  }
}

function storey(port:Port,f:Face,v:Vessel,level:number) {
  const {g,m,box,pane,rail,line} = port;
  const dragon=v.name==='Pujiang 1', round=v.name==='Captain 5';
  const L=v.length*.5, B=v.beam*.5;
  const y=cabin+level*rise;
  const a=L*(round ? .772 : .699)-level*.815;
  const b=L*(round ? .748 : .842)-level*1.162;
  const R=B-(round ? 1.23+level*1.45 : dragon ? 1.442+level*.566 : .813+level*.268);
  const columns=dragon ? m.red : round ? m.silver : m.shell;
  const band=dragon ? m.brass : v.name==='Princess Meili' ? m.honey : m.pool;
  const halfDoor=1.56;
  const deckY=y+rise;
  const top=level===v.levels-1;
  const cut=round ? R*.47 : R*.22;
  const deck:Plan=[
    [-a-1.76,-R*.62],[-a+.51,-R-.56],[b-cut,-R-.56],[b+.54,-R*.74],
    [b+.54,R*.74],[b-cut,R+.56],[-a+.51,R+.56],[-a-1.76,R*.62],
  ];
  const hole:Plan=[[stepStart,-stepHalf],[stepEnd,-stepHalf],[stepEnd,stepHalf],[stepStart,stepHalf]];
  const princess=v.name==='Princess Meili';
  // The double-height space over the forward hall of Princess Meili is
  // about 50 square metres. Both side galleries and the stair are separate.
  const court:Plan=[[-12.63,-2.175],[-1.13,-2.175],[-1.13,2.175],[-12.63,2.175]];
  const atrium=princess && level===0;
  const at=([u,d]:Point)=>planPoint(f,u,d);
  const holes=atrium ? [hole.map(at),court.map(at)] : [hole.map(at)];
  g.extrude({points : deck.map(at),holes},deckY-.214,.214,top ? m.timber : m.linen);
  if (atrium) {
    const rim=court.map(([x,z])=>f(x,deckY,z));
    for (let i=0;i<4;i++) {
      const a=rim[i],b=rim[(i+1)%4];
      rail(a,b,1.114,2.917,m.brass,m.clear,false);
      line(lift(a,-.142),lift(b,-.142),m.honey,.089,.063);
    }
    for (const x of [-10.813,-6.88,-2.947]) {
      const top=deckY+rise-.226;
      port.drum(f,m.brass,x,top-.259,0,.033,.541);
      port.drum(f,m.brass,x,top-.551,0,.313,.086,.644,10);
      port.drum(f,m.honey,x,top-.662,0,.563,.149,.307,10);
      port.drum(f,m.clear,x,top-.834,0,.273,.216,.179,10);
      port.drum(f,m.brass,x,y+.36,0,.136,.721,.339,6);
      port.drum(f,m.linen,x,y+.751,0,.771,.092,.774,10);
      port.drum(f,m.oak,x,y+.814,0,.386,.039,.387,8);
      for (const s of sides) {
        box(f,m.blue,x+.96*s,y+.23,0,.465,.46,.509);
        box(f,m.blue,x+1.124*s,y+.716,0,.1,.547,.499);
      }
    }
  }
  // A timber coffer and downlights span the forward salon only, stopping
  // well before the stair opening. The clear centre is the main aisle.
  if (!atrium) for (const s of sides) {
    const u=(1.4-a)/2;
    box(f,dragon ? m.oak : m.linen,u,deckY-.295,s*.738,a-.217,.161,.168);
    box(f,m.honey,u,deckY-.386,s*.738,a-.237,.047,.092);
  }
  if (dragon) for (const x of [-13.83,-9.67,-5.42]) {
    box(f,m.brass,x,deckY-.41,0,.127,.127,2.638);
    port.drum(f,m.brass,x,deckY-.514,0,.143,.196,.445);
    port.drum(f,m.honey,x,deckY-.669,0,.392,.182,.322,10);
  }
  ladder(port,f,y);
  for (const s of sides) {
    const d=s*R;
    const z = round ? d-s*1.157 : d;
    const face=([u,d]:Point,h:number)=>f(u,h,d);
    // Lower passenger doors are on the port side. Leave a clear aisle all
    // the way across to the river windows and the forward saloon.
    const spans=level===0&&s===1 ? [[-a+.694,-halfDoor],[halfDoor,b-cut]] : [[-a+.694,b-cut]];
    for (const [lo,hi] of spans) {
      const n=Math.max(1,Math.round((hi-lo)/(dragon ? 2.15 : 2.91)));
      ribbon(g,[f(lo,y+.218,d),f(hi,y+.218,d)],[f(lo,deckY-.303,z),f(hi,deckY-.303,z)],m.glass);
      box(f,columns,(lo+hi)/2,y+.117,d,hi-lo,.244,.105);
      for (let j=0;j<=n;j++) {
        const x=lo+(hi-lo)*j/n;
        line(f(x,y,d),f(x,deckY-.166,z),columns,dragon ? .153 : .093,.108);
        if (dragon) box(f,m.brass,x,deckY-.516,z,.19,.164,.196);
      }
      box(f,m.steel,(lo+hi)/2,deckY-.353,z,hi-lo,.156,.117);
      const sash=round ? d-s*.096 : d;
      box(f,dragon ? m.red : round ? m.silver : m.navy,(lo+hi)/2,y+.331,sash,hi-lo,.283,.129);
      box(f,dragon ? m.honey : m.shell,(lo+hi)/2,y+.466,sash+s*.079,hi-lo,.044,.058);
      // Dark transoms on the smaller launches. The dining boat has
      // red lattice panels between the continuous gold sill and lintel.
      if (!round) {
        box(f,dragon ? m.red : m.obsidian,(lo+hi)/2,deckY-.591,z,hi-lo,.347,.102);
        if (dragon) for (let j=0;j<n;j++) {
          const u=lo+(hi-lo)*(j+.5)/n;
          line(f(u-.371,deckY-.733,z+s*.073),f(u+.371,deckY-.412,z+s*.073),m.brass,.041);
          line(f(u+.371,deckY-.733,z+s*.073),f(u-.371,deckY-.412,z+s*.073),m.brass,.041);
        }
      }
    }
    const bow:[Point,Point]=[[-a+.694,d],[-a-.995,s*R*.6]];
    const stern:[Point,Point]=[[b-cut,d],[b,s*R*.696]];
    for (const [w,q] of [bow,stern]) {
      const shift=round ? -s*1.157 : 0;
      const high=(u:Point)=>f(u[0],deckY-.203,u[1]+shift);
      ribbon(g,[face(w,y),face(q,y)],[high(w),high(q)],m.clear);
      line(face(q,y),high(q),columns,.139);
      line(face(w,y+.296),face(q,y+.296),columns,.122,.582);
    }
    line(f(-a+.51,deckY-.138,d+s*.542),f(b-cut,deckY-.138,d+s*.542),columns,.151,.362);
    line(f(-a+.51,deckY-.103,d+s*.633),f(b-cut,deckY-.103,d+s*.633),band,.054,.078);
    if (top || round || dragon) {
      const vtx=deck.slice(0,4).map(([u,d])=>f(u,deckY,d*-s));
      if (dragon || round) {
        line(lift(vtx[1],.984),lift(vtx[2],.984),dragon ? m.honey : m.pool,.071,.053);
      }
      if (s<0) vtx.reverse();
      for (let j=0;j<vtx.length-1;j++) {
        rail(vtx[j],vtx[j+1],1.073,2.757,dragon ? m.brass : m.shell,m.clear,false);
      }
    }
    box(f,m.honey,(b-a)*.5,deckY-.233,s*(R-1.21),a+b-2.951,.048,.129);
  }
  for (const [u,d] of [[-a-.995,R*.6],[b,R*.696]]) {
    const inset=round ? 1.157 : 0;
    const q=f(u,y,-d), r=f(u,y,d);
    if (u<0) {
      ribbon(g,[q,r],[f(u,deckY-.203,-d+inset),f(u,deckY-.203,d-inset)],m.glass);
      line(lift(q,.269),lift(r,.269),columns,.132,.54);
    } else {
      // The stores and pantry occupy the enclosed transom.
      box(f,columns,u,y+1.428,0,.207,2.856,2*d);
      box(f,m.slate,u+.114,y+1.416,0,.039,1.192,d*1.316);
      for (let i=0;i<6;i++)box(f,m.steel,u+.142,y+.951+.196*i,0,.062,.046,d*1.254);
    }
    for (const s of sides) line(f(u,y,s*d*.344),f(u,deckY-.208,s*(d-inset)*.344),columns,.111);
  }
  if (top||round||dragon) for (const [u,d] of [deck[0],deck[3]]) {
    const start=u<0 ? d : -d;
    rail(f(u,deckY,start),f(u,deckY,-start),1.073,2.483,m.shell,m.clear,false);
  }
  // Fixed bench seats and tables leave the central lobby, the aisle around
  // the stairs and their full-width upper landings clear.
  const count=dragon ? 4 : princess && level===1 ? 0 : 2;
  for (const side of sides) {
    const d=side*(R-(round ? 2.58 : 1.362));
    for (let j=0;j<count;j++) {
      const u=-a+2.41+j*3.138;
      const seat=dragon ? m.red : (v.beam===10 && !level ? m.timber : m.blue);
      box(f,seat,u,y+.269,d+side*.526,2.704,.54,.614);
      box(f,seat,u,y+.779,d+side*.777,2.714,.611,.111);
      box(f,m.steel,u,y+.36,d-.292*side,.156,.703,.347);
      box(f,m.oak,u,y+.757,d-.292*side,1.721,.108,.734);
    }
    if (dragon||round) {
      const h=y+1.077;
      box(f,m.oak,b-2.73,h-.531,side*2.757,1.227,1.091,3.299);
      box(f,m.linen,b-2.73,h+.059,side*2.757,1.375,.103,3.431);
    } else if (side===1) {
      box(f,m.navy,b-1.34,y+.546,0,.975,1.091,4.638);
      box(f,m.oak,b-1.34,y+1.127,0,1.143,.086,4.883);
    }
  }
  if (dragon || round) dining(port,f,v,y);
  {
    // Guard the short end of the upper opening opposite the last step.
    if (top) rail(f(stepStart,deckY,-stepHalf),f(stepStart,deckY,stepHalf),1.074,2.554,m.steel,m.clear);
    for (const s of sides) {
      pane(f,m.clear,[stepStart,s*stepHalf],[stepEnd,s*stepHalf],deckY+.055,deckY+1.071);
      line(f(stepStart,deckY+1.078,s*stepHalf),f(stepEnd,deckY+1.078,s*stepHalf),m.steel,.072);
      line(f(stepEnd,deckY,s*stepHalf),f(stepEnd,deckY+1.078,s*stepHalf),m.steel,.073);
    }
  }
}

function dining({m,box,drum}:Port,f:Face,v:Vessel,y:number) {
  const formal=v.name==='Pujiang 1';
  const groups=formal ? [-14.02,-9.735,-5.45] : [-12.394,-7.738];
  for (const x of groups) {
    for (const s of sides) {
      const d=s*1.721;
      drum(f,m.brass,x,y+.359,d,.214,.72,.371);
      drum(f,m.linen,x,y+.743,d,.822,.101,.849,12);
      drum(f,m.oak,x,y+.809,d,.417,.031,.417,10);
      for (const i of sides) {
        box(f,formal ? m.red : m.blue,x+.949*i,y+.25,d,.436,.48,.512);
        box(f,formal ? m.red : m.blue,x+1.125*i,y+.711,d,.092,.512,.506);
        drum(f,m.shell,x+.569*i,y+.811,d,.146,.032);
      }
      box(f,m.brass,x,y+.914,d,.094,.19,.094);
      box(f,m.honey,x,y+1.053,d,.232,.146,.232);
    }
  }
}

function pilothouse(p:Port,f:Face,v:Vessel) {
  const {g,m,box,line,drum} = p;
  const deck=cabin+v.levels*rise;
  const u=-(v.length*.236), d=Math.min(2.296,v.beam*.203);
  const base:Plan=[[-1.748,-d*.727],[-1.164,-d],[1.83,-d],[1.83,d],[-1.164,d],[-1.748,d*.727]];
  const profile=(scale:number)=>base.map(([x,z])=>planPoint(f,u+x*scale,z*scale));
  const foot=profile(1), top=profile(1.158);
  wall(g,foot,deck,deck+.726,m.shell);
  wall(g,foot,deck+.726,deck+2.011,m.obsidian,top);
  g.extrude({points:top},deck+2.01,.184,m.shell);
  for (let i=0;i<base.length;i++) line([foot[i][0],deck+.686,foot[i][1]],[top[i][0],deck+2.049,top[i][1]],m.shell,.078);
  box(f,m.white,u-2.016,deck+2.101,0,.096,.063,2.781);
  drum(f,m.steel,u+.472,deck+3.46,0,.059,2.741,.147);
  box(f,m.shell,u+.472,deck+3.523,0,.18,.142,2.149);
  box(f,m.red,u+.472,deck+3.66,-.982,.183,.147,.173);
  box(f,m.green,u+.472,deck+3.66,.982,.183,.147,.173);
  drum(f,m.white,u+.472,deck+4.913,0,.084,.203);
  g.add(new THREE.SphereGeometry(.312,8,5),m.shell,f(u-.788,deck+2.413,.811));
  // The upper sun deck on the smaller launches has rows of blue chairs.
  if (v.beam===10) for (const s of sides) for (let i=0;i<4;i++) {
    const x=u+3.26+i*1.414;
    box(f,m.blue,x,deck+.438,s*1.962,.542,.109,1.706);
    box(f,m.glass,x+.228,deck+.721,s*1.962,.107,.549,1.711);
    box(f,m.steel,x,deck+.195,s*1.962,.175,.391,1.257);
  }
}

// Captain 5 has two longitudinal arches interwoven with eight transverse
// ones. The feet stop outside the sloping cabin glazing, on the side deck.
function ribs({m,line,rod,box,sign}:Port,f:Face) {
  // Both sides can be read from a passing launch or from the quay.
  for (const s of sides) {
    const face:Face=(x,y,d=0)=>f(s*x,y,s*d);
    box(face,m.navy,0,cabin+rise,9.389,5.622,.821,.148);
    sign(face,m.white,'CAPTAIN 5',[0,cabin+rise,9.478],3.691,.482);
  }
  // Offset each light along the normal of its ellipse. In particular the
  // strips must be visible on the two different flanks, also at the feet.
  const ellipse=(angle:number,a:number,b:number,offset:number) => {
    const x=Math.sin(angle), y=Math.cos(angle);
    const r=offset/Math.hypot(x/a,y/b);
    return [a*x+r*x/a,b*y+r*y/b];
  };
  for (const s of sides) {
    const d=s*3.882, b=10.63*Math.sqrt(1-(d/9.45)**2);
    const point=(i:number,offset=0)=>{
      const [x,h]=ellipse(Math.PI*(i/22-.5),21.69,b,offset);
      return f(x,cabin+.071+h,d);
    };
    for (let i=0;i<22;i++) {
      line(point(i),point(i+1),m.silver,.343,.507);
      rod(point(i,.269),point(i+1,.269),m.white,.146,.084);
    }
  }
  for (const x of [-15.71,-11.264,-6.817,-2.371,2.371,6.817,11.264,15.71]) {
    const b=10.63*Math.sqrt(1-(x/21.69)**2);
    const point=(j:number,offset=0)=>{
      const [z,h]=ellipse(Math.PI*(j/14-.5),9.45,b,offset);
      return f(x,cabin+.037+h,z);
    };
    for (let i=0;i<14;i++) {
      line(point(i),point(i+1),m.silver,.284,.414);
      rod(point(i,.223),point(i+1,.223),m.pool,.166,.078);
    }
  }
}

// Raised corner eaves wrap the open fourth deck of the dragon boat. Each
// pair of roof sheets meets a real central ridge above the timber colonnade.
function pavilion({g,m,line,drum}: Port, f: Face, u: number, a: number, b: number) {
  const y=cabin+3*rise;
  for (const s of sides) {
    line(f(u-a+.441,y+2.846,s*(b-.945)),f(u+a-.441,y+2.846,s*(b-.945)),m.red,.241,.329);
    line(f(u-a+.394,y+2.676,s*(b-.945)),f(u+a-.394,y+2.676,s*(b-.945)),m.brass,.262,.075);
    for (const dx of [-a+.91,0,a-.91]) {
      drum(f,m.red,u+dx,y+1.54,s*(b-.945),.137,3.08);
      drum(f,m.brass,u+dx,y+.201,s*(b-.945),.209,.366,.261);
      for (const t of sides) line(f(u+dx,y+2.328,s*(b-.945)),f(u+dx+t*.527,y+2.714,s*(b-.945)),m.brass,.122);
    }
    const at=(i:number,j:number)=>{
      const r=i/6,k=j/4;
      return f(u+(a-1.337*k)*(2*r-1),y+2.906+1.771*k*k+.816*(2*r-1)**6*(1-.781*k),s*(b*(1-k)+.027));
    };
    for (let j=0;j<4;++j){
      const row=(v:number)=>Array.from({length:7},(_,i)=>at(i,v));
      const a=row(j), b=row(j+1);
      ribbon(g,s===1 ? b : a,s===1 ? a : b,m.navy);
      ribbon(g,(s===1 ? a : b).map(q=>lift(q,-.121)),(s===1 ? b : a).map(q=>lift(q,-.121)),m.red);
      for (const i of [0,6]) line(at(i,j),at(i,j+1),m.brass,.142,.177);
    }
    for (let j=0;j<6;++j) {
      line(at(j,0),at(j+1,0),m.red,.199,.379);
      line(lift(at(j,0),.169),lift(at(j+1,0),.169),m.honey,.214,.069);
      if (s===1) line(at(j,4),at(j+1,4),m.brass,.267,.19);
    }
    for (const dx of [-a+1.31,a-1.31]) {
      const d=s*(b-.439);
      const top=y+2.972;
      line(f(u+dx,top,d),f(u+dx,top-.452,d),m.brass,.034);
      g.add(new THREE.SphereGeometry(.275,8,5).scale(1,1.327,1),m.paint,f(u+dx,top-.781,d));
      drum(f,m.honey,u+dx,top-1.135,d,.097,.243);
    }
  }
}

function dragon(p:Port,f:Face) {
  const {g,m,line} = p;
  pavilion(p,f,-4.65,5.25,4.287);
  pavilion(p,f,12.332,3.85,4.105);
  // Carved prow figure. Keep its whiskers, horns and jaw forward of the
  // passenger cabin and tie the body into the foredeck rather than the water.
  const tube=(points:Vec3[],width:number,n=15,mat=m.brass) => {
    const curve=new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v)));
    g.add(new THREE.TubeGeometry(curve,n,width,6),mat);
  };
  const bulb=(x:number,y:number,d:number,a:number,b:number,c:number,mat=m.brass,angle=0)=>{
    const q=f(1,0), r=f(0,0),yaw=-Math.atan2(q[2]-r[2],q[0]-r[0]);
    g.add(new THREE.SphereGeometry(1,9,6).scale(a,b,c).rotateZ(angle).rotateY(yaw),mat,f(x,y,d));
  };
  const spike=(a:Vec3,b:Vec3,r:number,mat=m.brass)=>{
    const axis=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const tip=new THREE.ConeGeometry(r,axis.length(),6);
    const middle:Vec3=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];
    g.add(tip,mat,middle,new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize()));
  };
  tube([f(-21,cabin+.21),f(-23.7,cabin+.642),f(-25.51,3.46),f(-25.531,5.325),f(-26.08,6.234)],.642);
  for (let i=0;i<7;++i) {
    const u=i/6, x=-22.09-2.847*Math.sin(u*1.56), h=2.186+3.697*u*u;
    spike(f(x-.33,h),f(x+.516,h+.494),.29,m.red);
    spike(f(x-.317,h+.207),f(x+.716,h+.673),.194);
  }
  bulb(-26.05,6.517,0,1.135,.93,.941);
  bulb(-26.895,6.504,0,.938,.537,.716,m.brass,.144);
  bulb(-27.66,6.517,0,.476,.461,.763);
  bulb(-27.194,5.944,0,1.026,.362,.609,m.red,.334);
  bulb(-27.147,5.714,0,1.111,.192,.657,m.brass,.329);
  for (const s of sides) {
    // Swept ears and gills, ridged brows, whiskers, nostrils and fangs.
    spike(f(-25.603,6.474,s*.442),f(-24.176,7.226,s*1.124),.45);
    for (let i=0;i<5;i++) {
      const h=5.65+i*.247;
      spike(f(-25.885,h,s*.653),f(-24.377+.071*i,h-.496+.113*i,s*1.121),.304,i%2 ? m.red : m.brass);
    }
    bulb(-26.549,6.893,s*.796,.313,.264,.185,m.linen);
    bulb(-26.617,6.911,s*.918,.162,.172,.086,m.navy);
    bulb(-26.44,7.174,s*.835,.667,.151,.18,m.brass,.28);
    bulb(-27.731,6.737,s*.547,.206,.128,.111,m.tyre,.33);
    for (const [x,h] of [[-27.606,6.22],[-27.301,6.164],[-27.025,6.162]]) {
      spike(f(x,h,s*.497),f(x+.124,h-(x<-27.5 ? .578 : .282),s*.505),.123,m.linen);
    }
    const horn=f(-25.607,7.057,.392*s);
    tube([horn,f(-25.301,7.719,.743*s),f(-24.513,7.989,.829*s),f(-23.931,8.578,.927*s)],.121,7);
    spike(f(-25.114,7.798,.769*s),f(-25.22,8.441,.641*s),.154);
    spike(f(-24.604,7.964,.773*s),f(-24.4,8.592,1.327*s),.107);
    tube([f(-27.71,6.434,s*.531),f(-27.403,6.11,s*1.417),f(-26.741,5.604,s*1.721),f(-26.334,5.817,s*1.913)],.054,8);
    tube([f(-27.470,5.604,s*.392),f(-27.439,5.217,s*.526),f(-27.132,4.919,s*.674)],.066,6);
    tube([f(-26.021,5.649,s*.389),f(-25.875,4.19,s*.518),f(-24.682,2.583,s*.508),f(-22.983,2.14,s*.466)],.073,12,m.honey);
    // Bronze coils mounted to the unusually deep painted side fascia.
    for (const sign of sides) {
      const crest=(i:number) => {
        const x=sign*(1.89+i*.721);
        return f(x,cabin+rise+.323+.596*Math.sin(i*.584),s*7.827);
      };
      tube(Array.from({length:18},(_,i)=>crest(i)),.14,24);
      const eye=crest(0)[1];
      bulb(sign*1.812,eye,s*7.862,.386,.226,.153);
      bulb(sign*1.702,eye+.063,s*7.987,.076,.058,.039,m.obsidian);
      for (let i=0;i<17;i++) {
        const tip=crest(i);
        spike(tip,f(sign*(2.23+i*.721),tip[1]+.278,s*7.83),.104);
      }
      for (let i=1;i<17;i+=2) {
        const v=crest(i);
        line(f(sign*(1.89+i*.721),cabin+rise-.118,s*7.657),v,m.brass,.046);
      }
    }
  }
}

function sunshade(p:Port, f:Face, v:Vessel) {
  const {m,box,line,ring,sign} = p;
  const y=cabin+v.levels*rise;
  const x=v.length*.285, h=2.314;
  for (const s of sides) {
    for (const t of [-1,1]) line(f(x+t*1.997,y,2.347*s),f(x+t*1.997,y+h,2.347*s),m.steel,.086);
    box(f,m.shell,x,y+h,2.466*s,5.024,.167,.236);
    box(f,m.steel,x+1.984,y+1.287,2.421*s,.143,.112,.218);
    ring(f,x+1.984,y+1.019,2.515*s);
  }
  const cloth=v.name==='Princess Meili' ? m.linen : v.name==='Puyou 6' ? m.blue : m.shell;
  box(f,cloth,x,y+h+.117,0,5.22,.135,5.195);
  box(f,m.honey,x,y+h+.021,0,3.984,.045,.245);
  if (v.name==='Puyou 6') {
    const d=4.856;
    box(f,m.navy,-3.764,cabin+rise-.125,d,1.35,.92,.118);
    sign(f,m.white,'6',[-3.764,cabin+rise-.125,d+.072],.538,.666);
  }
}

export function mooredVessel(p:Port, berth:Berth, boat:Vessel) {
  const f: Face = (u,y,d=0)=>berth.frame(u,y,d-boat.beam/2-.842);
  hull(p,f,boat,berth);
  for (let i=0;i<boat.levels;i++) storey(p,f,boat,i);
  pilothouse(p,f,boat);
  if (boat.name==='Captain 5') ribs(p,f);
  else if (boat.name==='Pujiang 1') dragon(p,f);
  else sunshade(p,f,boat);
}
