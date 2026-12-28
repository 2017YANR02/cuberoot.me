import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, localFace, onFace, panel, ribbon, wordmark, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { disc, diningChair, lago, pane, planter, type Hotel } from './space-shanghai-bellagio-kit';

function balustrade(h:Hotel, a:Point, b:Point) {
  const {g,m}=h, f=front(a,b), w=length(a,b);
  panel(g,f,[w,.213,.371],[0,lago+.106,-.149],m.stone);
  pane(g,f,w,.865,[0,lago+.649,-.161],m.glass);
  for (const t of [.914,1.142]) panel(g,f,[w+.288,.072,.112],[0,lago+t,-.153],m.iron);
  const n=Math.ceil(w/2.232);
  for (let i=0;i<n;i++) {
    const u=w*(.5-i/n)-.134;
    panel(g,f,[.11,1.145,.154],[u,lago+.575,-.15],m.iron);
    if (i%3===0 && w>3) {
      panel(g,f,[.312,1.247,.438],[u,lago+.627,-.179],m.pier);
      panel(g,f,[.334,.127,.467],[u,lago+1.301,-.179],m.trim);
      panel(g,f,[.188,.086,.09],[u,lago+1.149,-.421],m.amber);
    }
  }
}

function outsideTable(h:Hotel, x:number, z:number, shade=false) {
  const {g,m}=h;
  disc(g,[x,lago+.343,z],.335,.723,m.trim,10,.152);
  disc(g,[x,lago+.741,z],.645,.084,m.trim,14);
  disc(g,[x,lago+.816,z],.091,.11,m.lamp,8,.064);
  for(let i=0;i<3;i++) {
    const angle=i*Math.PI*2/3+.18;
    const sx=Math.sin(angle),sz=Math.cos(angle);
    diningChair(h,[x+sx*.954,lago,z+sz*.954],-angle,m.blue);
    disc(g,[x+sx*.453,lago+.793,z+sz*.453],.131,.024,m.marble,8);
  }
  if (!shade) return;
  const pole=x-1.571;
  disc(g,[pole,lago+1.453,z],.054,2.9,m.trim,8);
  disc(g,[pole,lago+.426,z],.151,.851,m.black,8,.123);
  disc(g,[pole,lago+2.809,z],.263,.111,m.lamp,10);
  // Cantilevered green shades seen looking east towards the corner room.
  const hood=new THREE.CylinderGeometry(.631,1.721,.23,8).scale(1.21,1,.819);
  g.add(hood,m.emerald,[x-.125,lago+3.001,z]);
  g.box([1.681,.083,.063],[x-.81,lago+2.857,z],m.gold);
}

const center=14.955;
const floor=lago+.1335;

function pedestal({g,m}:Hotel, x:number, z:number, height:number, radius:number) {
  const open=(lower:number,upper:number,h:number,dy:number)=>{
    g.add(new THREE.CylinderGeometry(upper,lower,h,8,1,true),m.marble,[x,floor+dy+h/2,z]);
  };
  open(radius,.049,.046,0);
  open(.047,.038,height-.037,.042);
}

// Wrapped indigo seat with an ivory outer shell on a single spun foot.
function shellChair(h:Hotel,x:number,z:number,side:number) {
  const {g,m}=h;
  const f=localFace(x,z,-side*Math.PI/2);
  pedestal(h,x,z,.397,.274);
  const arc=(radius:number,high:boolean):Vec3[]=>Array.from({length:9},(_,i)=>{
    const a=(i-4)*.421;
    return f(radius*Math.sin(a),floor+(high?.71+.224*Math.cos(a):.384),radius*Math.cos(a));
  });
  const lower=arc(.281,false),upper=arc(.331,true),inside=arc(.286,true);
  ribbon(g,upper,lower,m.ivory);
  ribbon(g,arc(.261,false),inside,m.blue);
  ribbon(g,inside,upper,m.marble);
  disc(g,[x,floor+.412,z],.289,.073,m.ivory,8);
  g.add(new THREE.CircleGeometry(.264,9).rotateX(-Math.PI/2),m.blue,[x,floor+.452,z]);
}

// Studio Munge's dark entry passage. Intersect each rotated ellipse with
// the floor so both ends of each light strip terminate exactly at grade.
function vortex(h:Hotel) {
  const {g,m}=h;
  g.box([4.744,.16,11.665],[center,floor-.08,-.0725],m.black);
  g.box([4.745,.24,12.04],[center,floor+3.869,.037],m.iron);
  g.box([4.741,3.853,.213],[center,floor+1.898,-5.84],m.blue);
  for (const side of [-1,1]) {
    g.box([.22,3.852,11.869],[center+2.279*side,floor+1.898,.037],m.blue);
    g.box([.071,.067,11.855],[center+2.156*side,floor+.125,.037],m.aqua);
    g.box([.167,3.551,.087],[center+1.453*side,floor+1.799,-5.735],m.gold);
    g.box([.058,3.469,.027],[center+1.451*side,floor+1.799,-5.685],m.lamp);
  }
  g.box([2.687,3.403,.122],[center,floor+1.746,-5.713],m.walnut);
  g.box([.072,3.343,.051],[center,floor+1.737,-5.628],m.gold);
  const segments=25;
  for(let i=0;i<15;i++) {
    const z=5.799-i*.718,twist=.726*Math.sin(i*.449);
    const c=Math.cos(twist),s=Math.sin(twist);
    const loop=(offset:number,d:number):Vec3[]=>{
      const rx=1.519+offset,ry=2.167+offset,cy=1.369;
      const phase=Math.atan2(rx*s,ry*c);
      const cut=Math.asin(-cy/Math.hypot(rx*s,ry*c));
      return Array.from({length:segments+1},(_,j)=>{
        const t=cut+(Math.PI-2*cut)*j/segments-phase;
        const x=rx*Math.cos(t),y=ry*Math.sin(t);
        return [center+x*c-y*s,floor+cy+x*s+y*c,z+d];
      });
    };
    const front=loop(0,.011),back=loop(0,-.011);
    const edge=i%4===0?m.aqua:m.azure;
    ribbon(g,front,loop(.025,.011),edge);
    ribbon(g,loop(.025,-.011),back,edge);
    ribbon(g,back,front,i%3===0?m.lamp:m.aqua);
  }
}

function wineTower({g,m,lamps}:Hotel) {
  const z=7.774;
  disc(g,[center,floor+.462,z],1.214,.933,m.gold,12,1.13);
  disc(g,[center,floor+1.018,z],1.253,.196,m.walnut,12);
  disc(g,[center,floor+2.571,z],.915,2.965,m.wine,12);
  disc(g,[center,floor+4.019,z],1.123,.147,m.gold,12);
  for (let row=0;row<=6;row++) {
    const y=floor+1.187+row*.459;
    g.add(new THREE.CylinderGeometry(.977,.977,.061,12,1,true),m.gold,[center,y,z]);
  }
  for(let i=0;i<12;i++) {
    const f=localFace(center,z,(i+.5)*Math.PI/6);
    panel(g,f,[.049,2.912,.086],[.253,floor+2.558,.949],m.gold);
    pane(g,f,.483,2.967,[0,floor+2.555,.977],m.glass);
    if(i%3===0) panel(g,f,[.026,2.826,.041],[.227,floor+2.528,.991],m.lamp);
    for(let j=0;j<6;j++) {
      const y=floor+1.416+j*.459;
      for (const s of [-1,1]) {
        onFace(g,f,new THREE.CircleGeometry(.078,6).translate(.119*s,y,.917),j%2===0?m.emerald:m.iron);
        pane(g,f,.078,.051,[.119*s,y,.928],j===1?m.orange:m.trim);
      }
    }
    if(i%4===0) lamps.push(f(0,floor+2.527,1.019));
  }
}

function diningRoom(h:Hotel, font:Font) {
  const {g,m,lamps}=h;
  const f=localFace(center,17.53,0);
  g.box([12.608,.143,11.772],[center,lago+.062,11.646],m.marble);
  g.box([12.663,.238,11.939],[center,lago+4.334,11.688],m.ivory);
  g.box([4.567,.518,.256],[center,lago+4.053,5.862],m.iron);
  for (const side of [-1,1]) {
    const u=side*6.216;
    g.box([4.113,4.58,.239],[center+4.248*side,lago+2.29,5.88],m.marble);
    g.box([.186,4.291,11.914],[center+u,lago+2.15,11.686],m.ivory);
    panel(g,f,[.721,4.401,.862],[u-side*.315,lago+2.2,-.282],m.pier);
    pane(g,f,4.447,3.829,[3.355*side,lago+2.044,0],m.glass);
    for (const v of [1.183,3.361,5.523]) panel(g,f,[.114,4.117,.161],[side*v,lago+2.048,0],m.iron);
    panel(g,f,[4.412,.182,.279],[side*3.362,lago+.192,-.025],m.iron);
    for (let i=-1;i<=1;i++) {
      const z=12.467+i*2.173;
      g.box([.127,3.771,1.877],[center+side*6.084,floor+1.981,z],m.flax);
      g.box([.137,1.347,.181],[center+side*5.91,floor+1.882,z],m.gold);
      g.box([.129,1.164,.069],[center+side*5.841,floor+1.883,z],m.lamp);
      const x=center+3.808*side;
      // A vein of blue, gold and pale stone below the spun chairs.
      const inlay=(w:number,l:number,y:number)=>[
        [x-w,floor+y,z-.274],[x-.871,floor+y,z-l],
        [x+w,floor+y,z+.279],[x+.911,floor+y,z+l],
      ] as Vec3[];
      const diamond=(w:number,l:number,y:number,material:THREE.Material)=>{
        const [a,b,c,d]=inlay(w,l,y);
        ribbon(g,[a,b],[d,c],material);
      };
      diamond(1.916,1.055,.003,m.gold);
      diamond(1.873,1.018,.006,m.blue);
      diamond(1.435,.832,.009,m.flax);
      g.box([1.271,.076,1.136],[x,floor+.761,z],m.marble);
      pedestal(h,x,z,.738,.397);
      for (const s of [-1,1]) {
        shellChair(h,x+s*.944,z,s);
        disc(g,[x+s*.361,floor+.809,z],.154,.026,m.ivory,8);
        disc(g,[x+s*.25,floor+.89,z+s*.244],.039,.188,m.glass,7,.069);
        g.box([.176,.031,.084],[x+s*.349,floor+.831,z],m.blue);
      }
      lamps.push([center+side*5.688,floor+1.881,z]);
    }
    const a=f(side*3.78,lago+3.312,-6.73);
    const b=f(side*4.181,lago+3.492,-3.363);
    g.beam(a,b,.083,m.lamp);
    for (const p of [a,b]) {
      g.beam(p,[p[0],lago+4.218,p[2]],.033,m.iron);
      lamps.push(p);
    }
  }
  panel(g,f,[12.583,.819,.49],[0,lago+4.023,-.114],m.iron);
  wordmark(g,f,font,'LAGO',[0,lago+3.986,.162],2.119,.39,m.lamp,{depth:.041,weight:0,curveSegments:2,spacing:.192});
  g.box([2.378,.077,.522],[center,lago+.161,17.45],m.gold);
  vortex(h);
  wineTower(h);
}

export function terrace(h:Hotel, font:Font) {
  const {g,m,ring}=h;
  const edge:Plan=[...ring.slice(0,8),[53.88,-25.28],[53.88,21.92]];
  for (const section of [edge,[[47.25,31.44],...ring.slice(24),ring[0]] as Plan]) {
    for (let i=0;i<section.length-1;i++) balustrade(h,section[i],section[i+1]);
  }
  // The band of ivory paving between the awnings and railings marks
  // a clear route from the restaurant to the octagonal dining room.
  for (let j=0;j<7;j++) {
    const x=10.27+j*5.477;
    g.box([5.455,.017,2.22],[x,lago+.009,23.593],m.ivory);
    for (const sign of [-1,1]) g.box([5.471,.019,.078],[x,lago+.012,23.593+sign*1.105],m.gold);
  }
  for(const [x,z] of [[11.15,26.51],[18.11,27.721],[25.3,27.707],[32.78,27.712],[39.296,28.186],[44.626,28.014]]) {
    outsideTable(h,x,z,x===18.11||x===32.78||x===44.626);
  }
  for (const x of [7.966,21.832,31.604,39.822,46.717]) planter(h,x,lago,19.323,.512);
  for (const x of [25.78,35.28,42.54]) {
    g.box([4.306,.471,.68],[x,lago+.242,19.447],m.blue);
    g.box([4.311,.58,.223],[x,lago+.68,19.168],m.blue);
    for (const s of [-1,1]) {
      disc(g,[x+s*1.103,lago+.314,20.349],.18,.648,m.iron,8,.108);
      disc(g,[x+s*1.103,lago+.668,20.349],.417,.073,m.marble,10);
    }
  }
  for (const x of [-48,-38,-29,-19,-8,.26]) {
    g.box([7.147,.541,.862],[x,lago+.265,21.04],m.stone);
    g.box([7.034,.736,.863],[x,lago+.869,21.04],m.leaf);
  }
  diningRoom(h,font);
}
