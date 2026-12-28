import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { localFace, panel, roundedPlan, wall, type Plan } from './space-shanghai-block';
import { diningChair, disc, king, pane, planter, type Hotel } from './space-shanghai-bellagio-kit';
import { loungeSeat } from './space-shanghai-bellagio-lobby';
import type { Vec3 } from './space-state';

const bedZ=8.441;

function pad({g}:Hotel,size:Vec3,at:Vec3,radius:number,material:THREE.Material,tilt=0) {
  const geo=new RoundedBoxGeometry(...size,1,radius);
  geo.rotateZ(tilt);
  g.add(geo,material,at);
}

// A rolled hem over a full mattress. The falling edges are mapped by arc
// length to keep the silky surface continuous when seen beside the bed.
function blanket({g,m}:Hotel, x:number,w:number,strip=false) {
  const geometry=new THREE.PlaneGeometry(w,2.918,strip?5:15,22);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++) {
    const u=p.getX(i),v=-p.getY(i);
    const edge=Math.max(0,Math.abs(v)-.938);
    const angle=Math.min(Math.PI/2,edge/.132);
    const textile=x+u+1.421;
    const ripple=.012*Math.sin(18*textile+Math.cos(v*3))+.009*Math.cos(13*v+3*textile);
    const fall=.132*(1-Math.cos(angle))+Math.max(0,edge-.20735);
    const hem=strip?.028:0;
    const z=Math.min(.938,Math.abs(v))+(.132+hem)*Math.sin(angle)+.035*edge*Math.sin(textile*31);
    const h=king+.732-fall+ripple+hem*Math.cos(angle);
    p.setXYZ(i,x+u,h,bedZ+Math.sign(v)*z);
  }
  geometry.computeVertexNormals();
  g.add(geometry,strip?m.walnut:m.ivory);
}

function kingBed(h:Hotel) {
  const {g,m,lamps}=h;
  // Espresso leather panels, a cream upholstered headboard, paired lamps
  // with annular bronze feet and an upholstered bench at the end of the bed.
  const f=localFace(-2.979,bedZ,-Math.PI/2);
  panel(g,f,[4.063,3.2,.084],[0,king+1.63,.034],m.iron);
  for(let row=0;row<3;row++) {
    for (let i=-1;i<=1;i++) panel(g,f,[1.322,1.015,.089],[i*1.347,king+.574+row*1.053,.093],m.walnut);
  }
  for(const s of [-1,1]) {
    panel(g,f,[.041,3.194,.038],[s*2.026,king+1.629,.166],m.gold);
    const z=bedZ+s*1.506,x=-2.513;
    g.box([.673,.443,.767],[x,king+.341,z],m.walnut);
    g.box([.706,.072,.801],[x,king+.578,z],m.black);
    g.box([.069,.045,.255],[x+.359,king+.414,z],m.gold);
    disc(g,[x,king+.64,z],.147,.071,m.iron,10);
    g.add(new THREE.TorusGeometry(.136,.035,4,16).rotateY(Math.PI/2),m.iron,[x,king+.809,z]);
    disc(g,[x,king+1.093,z],.232,.287,m.lamp,12,.173);
    lamps.push([x,king+1.089,z]);
  }
  pad(h,[.169,1.18,2.255],[-2.72,king+.681,bedZ],.056,m.flax);
  g.box([2.166,.309,2.021],[-1.588,king+.214,bedZ],m.iron);
  pad(h,[2.144,.314,2.06],[-1.584,king+.489,bedZ],.077,m.ivory);
  blanket(h,-1.421,1.967);
  blanket(h,-.943,.356,true);
  pad(h,[.147,.122,2.102],[-2.011,king+.755,bedZ],.05,m.ivory);
  for (const s of [-1,1]) {
    const z=bedZ+s*.512;
    pad(h,[.248,.634,.994],[-2.456,king+.947,z],.096,m.ivory,.161);
    pad(h,[.218,.508,.961],[-2.238,king+.928,z],.084,m.ivory,.319);
    pad(h,[.183,.333,.665],[-2.036,king+.915,z],.075,m.wine,.249);
    g.box([.056,.286,.207],[-1.943,king+.902,z],m.orange);
    for(const d of [-1,1]) g.box([.046,.33,.044],[-.041+d*.219,king+.186,bedZ+s*.788],m.iron);
  }
  pad(h,[.552,.206,1.775],[-.041,king+.36,bedZ],.065,m.wine);
}

function study(h:Hotel) {
  const {g,m,lamps}=h;
  const f=localFace(2.987,8.611,Math.PI/2);
  panel(g,f,[2.112,1.361,.141],[0,king+1.641,.052],m.walnut);
  panel(g,f,[1.729,1.042,.112],[0,king+1.63,.116],m.iron);
  pane(g,f,1.591,.915,[0,king+1.632,.178],m.night);
  for (const sign of [-1,1]) {
    panel(g,f,[.045,2.864,.035],[sign*1.147,king+1.49,.053],m.gold);
  }
  g.box([.688,.186,2.217],[2.584,king+.702,7.778],m.walnut);
  g.box([.054,.658,1.938],[2.887,king+.363,7.755],m.black);
  g.box([.691,.044,2.233],[2.581,king+.814,7.772],m.marble);
  for (const sign of [-1,1]) g.box([.051,.657,.051],[2.31,king+.359,7.778+sign*1.03],m.gold);
  diningChair(h,[1.891,king+.04,7.289],Math.PI/2,m.flax);
  const lamp:Vec3=[2.457,king+1.266,8.411];
  disc(g,[2.651,king+.861,8.629],.126,.043,m.iron,10);
  g.beam([2.651,king+.874,8.629],lamp,.035,m.iron);
  g.beam(lamp,[2.357,king+1.196,8.276],.107,m.iron);
  lamps.push(lamp);
  g.box([.32,.029,.513],[2.519,king+.854,7.263],m.blue);
  g.box([.316,.011,.483],[2.514,king+.874,7.269],m.ivory);
  // Built-in minibar outside the wardrobe, clear of the balcony path.
  g.box([.497,.846,.993],[2.718,king+.468,5.922],m.walnut);
  g.box([.523,.066,1.046],[2.711,king+.888,5.922],m.black);
  g.box([.277,.304,.184],[2.742,king+1.081,5.613],m.iron);
  g.box([.094,.096,.161],[2.593,king+1.156,5.613],m.chrome);
  for(const z of [5.668,6.068,6.258]) disc(g,[2.586,king+.98,z],.047,.102,m.marble,8,.054);
  loungeSeat(h,-1.829,11.005,king+.057,Math.PI+.503,m.orange);
  disc(g,[-.937,king+.328,10.997],.213,.579,m.iron,10,.074);
  disc(g,[-.937,king+.63,10.997],.341,.058,m.marble,14);
  const pole=-2.443;
  disc(g,[pole,king+.063,11.026],.254,.061,m.black,12);
  disc(g,[pole,king+.855,11.026],.027,1.561,m.gold,8);
  disc(g,[pole,king+1.669,11.026],.318,.352,m.iron,14);
  disc(g,[pole,king+1.488,11.026],.288,.03,m.lamp,14);
  lamps.push([pole,king+1.431,11.026]);
}

function bath(h:Hotel) {
  const {g,m}=h;
  const y=king+.059;
  g.box([4.053,.049,3.747],[-1.025,king+.034,3.532],m.marble);
  g.box([.184,3.201,3.921],[1.011,king+1.608,3.516],m.walnut);
  for (const x of [-2.333,.395]) {
    g.box([1.443,3.269,.174],[x,king+1.628,5.439],m.ivory);
    g.box([1.31,.114,.189],[x,king+.098,5.441],m.walnut);
  }
  g.box([1.61,.719,.198],[-.971,king+2.887,5.437],m.walnut);
  // The tub has an open bowl. Its inner shell is wound towards the bather.
  const f=localFace(-2.339,3.402,0);
  const outline=(scale:number): Plan=>roundedPlan(f,.451*scale,.861*scale,3,24);
  wall(g,outline(.828),y+.028,y+.596,m.ivory,outline(1));
  wall(g,outline(.689).reverse(),y+.122,y+.604,m.marble,outline(.842).reverse());
  g.extrude({points:outline(.72)},y+.086,.069,m.marble);
  g.extrude({points:outline(1.024),holes:[outline(.84)]},y+.587,.042,m.marble);
  disc(g,[-2.335,y+.458,2.381],.032,.917,m.chrome,8);
  g.beam([-2.335,y+.898,2.381],[-2.335,y+.898,2.721],.06,m.chrome);
  g.box([2.034,.616,.61],[-.347,y+.458,2.161],m.walnut);
  g.box([2.164,.115,.66],[-.347,y+.792,2.185],m.marble);
  g.box([2.134,1.418,.092],[-.347,y+1.688,1.846],m.gold);
  g.box([2.021,1.295,.053],[-.347,y+1.691,1.906],m.chrome);
  for (const x of [-.893,.21]) {
    disc(g,[x,y+.897,2.231],.184,.127,m.ivory,16,.247);
    disc(g,[x,y+.966,2.231],.204,.022,m.flax,16);
    g.box([.036,.262,.04],[x,y+.984,1.987],m.chrome);
    g.box([.038,.033,.165],[x,y+1.104,2.061],m.chrome);
    g.box([.068,1.204,.098],[x+(x<0?-.402:.402),y+1.708,1.977],m.lamp);
  }
  g.box([1.037,2.286,.036],[.388,y+1.146,3.468],m.glass);
  g.box([.061,2.31,.065],[-.123,y+1.15,3.468],m.gold);
  g.box([.299,.04,.304],[.342,y+2.298,4.408],m.chrome);
  g.box([.042,.884,.041],[.342,y+2.739,4.408],m.chrome);
  g.box([.549,2.925,2.802],[2.688,king+1.474,3.216],m.walnut);
  for (const z of [2.504,3.915]) {
    g.box([.065,2.719,1.34],[2.391,king+1.483,z],m.black);
    g.box([.059,1.076,.043],[2.324,king+1.284,z+(z<3?.598:-.598)],m.gold);
  }
}

function glazing(h: Hotel) {
  const {g,m}=h, f=localFace(0,12,0);
  for (const [x0,x1] of [[-3.069,-.876],[-.876,.733],[2.113,3.069]]) {
    pane(g,f,x1-x0,3.219,[(x0+x1)/2,king+1.629,-.119],m.glass);
  }
  for (const x of [-3.006,-.876,.733,2.113,3.006]) {
    panel(g,f,[.077,3.313,.141],[x,king+1.635,-.117],m.iron);
  }
  panel(g,f,[6.445,.94,.714],[0,king+3.679,-.189],m.stone);
  panel(g,f,[6.248,.122,.353],[0,king+3.192,-.126],m.iron);
  panel(g,f,[6.247,.062,.294],[0,king+.012,-.088],m.gold);
  for (const sign of [-1,1]) {
    const cloth:Plan=Array.from({length:37},(_,i)=>{
      const x=sign*2.626+(i-18)*.021;
      return [x,11.516+.086*Math.sin(i*.941+sign)];
    });
    wall(g,cloth,king+.044,king+3.121,m.flax,undefined,false);
    wall(g,cloth.map(([x,z]):[number,number]=>[x,z+.017]).reverse(),king+.056,king+3.1,m.walnut,undefined,false);
  }
  planter(h,2.973,king,15.631,.468);
  for (const sign of [-1,1]) diningChair(h,[-1.881+sign*.962,king,14.74],-sign*1.176,m.flax);
  disc(g,[-1.881,king+.341,14.92],.279,.667,m.iron,10,.104);
  disc(g,[-1.881,king+.712,14.92],.467,.075,m.marble,14);
}

export function riverRoom(h:Hotel) {
  const {g,m}=h;
  // A single river-facing bay of about 60 m² and its private terrace.
  // The guest entrance is recessed into the return side of the wardrobe.
  g.box([6.366,.291,10.422],[0,king-.146,6.775],m.walnut);
  g.box([5.923,.035,6.068],[0,king+.017,8.523],m.flax);
  g.box([6.325,.208,10.557],[0,king+3.341,6.742],m.ivory);
  g.box([6.358,3.421,.171],[0,king+1.673,1.666],m.marble);
  for (const s of [-1,1]) {
    g.box([.171,3.507,10.529],[s*3.092,king+1.702,6.783],m.ivory);
    g.box([.081,.13,10.43],[s*2.993,king+.095,6.762],m.walnut);
    g.box([.371,.152,10.409],[s*2.867,king+3.168,6.746],m.walnut);
    g.box([.062,.057,6.148],[s*2.669,king+3.171,8.372],m.lamp);
    g.box([5.321,.062,.067],[0,king+3.163,8.379+3.048*s],m.lamp);
    g.box([5.3,.129,.234],[0,king+3.161,8.388+3.207*s],m.ivory);
    g.box([.083,.039,5.946],[s*2.812,king+.044,8.543],m.walnut);
  }
  // A closed entrance door faces the wardrobe. The only exterior opening
  // in this bay is the full-height slider onto the private terrace.
  g.box([1.212,2.618,.119],[1.728,king+1.305,1.798],m.walnut);
  g.box([1.004,2.417,.124],[1.728,king+1.308,1.826],m.iron);
  g.box([.297,.042,.139],[1.399,king+1.067,1.944],m.gold);
  for(const z of [2.515,4.954,6.109,10.004]) disc(g,[1.618,king+3.209,z],.092,.071,m.lamp,10);
  kingBed(h);
  study(h);
  bath(h);
  glazing(h);
}
