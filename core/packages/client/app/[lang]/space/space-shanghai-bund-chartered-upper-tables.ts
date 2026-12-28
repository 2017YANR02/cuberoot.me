import * as THREE from 'three';
import { both, pi, seq, type Frame, type Room, type Finish } from './space-shanghai-bund-chartered-upper-kit';
import type { Vec3 } from './space-state';

// Stagger the rear legs with the backrest rake. In each chair frame the
// seat faces -Z. The host chairs are deeper, with tall rolled returns.
function diningChair(k: Room,f: Frame,cloth: Finish,host: boolean) {
  const { g,m,grid }=k;
  const wood=host?m.straw:m.ash;
  for(const s of both) {
    g.beam(f.at(.193*s,0,-.192),f.at(.17*s,.434,-.16),.033,wood);
    g.beam(f.at(.177*s,0,.168),f.at(.125*s,.714,.24),.036,wood,.041);
  }
  f.add(new THREE.CylinderGeometry(.246,.252,.078,9).scale(1.046,1,.961),0,.414,0,wood);
  f.add(new THREE.CylinderGeometry(.228,.249,.072,9).scale(1.055,1,.961),0,.47,-.004,cloth);
  if (host) {
    // Upholstery and a slender frame follow the same arced footprint.
    const curve=(i: number,y: number,thick: number) => {
      const t=(i/7-.5)*2.088;
      return f.at((.281+thick)*Math.sin(t),y,.067+(y-.52)*.108+(.18+thick)*Math.cos(t));
    };
    const contour=(i: number,j: number) => curve(i,.497+j*(.566+.06*Math.sin(pi*i/7)),0);
    grid(7,1,contour,cloth,true);
    grid(7,1,(i,j)=>curve(i,.467+j*(.617+.06*Math.sin(pi*i/7)),.041),m.red);
    grid(7,1,(i,j)=>curve(i,1.063+j*.022+.06*Math.sin(pi*i/7),.043*j),m.straw,true);
    for(const s of [0,7]) {
      g.beam(curve(s,.471,.022),curve(s,1.084,.022),.047,m.straw,.048);
    }
  } else {
    const pad=(r:number,d:number,z:number,mat:Finish)=>{
      const disc=new THREE.CylinderGeometry(r,r,d,11).scale(1,1,1.117).rotateX(pi/2-.124);
      f.add(disc,0,.81,z,mat);
    };
    pad(.204,.058,.253,wood);
    pad(.171,.087,.251,cloth);
  }
}

export function tallStool(k: Room,x: number,z: number,yaw: number,pad: Finish,base=0) {
  const { cup,m,g,face }=k;
  const f=face(x,z,yaw);
  cup([x,base+.024,z],.21,.05,m.ash,.167,8);
  cup([x,base+.378,z],.051,.661,m.gilt,.039,7,true);
  cup([x,base+.714,z],.175,.058,m.ash,.212,9);
  cup([x,base+.765,z],.205,.071,pad,.191,9);
  for(const s of both) g.beam(f.at(0,base+.294,0),f.at(s*.142,base+.294,-.213),.018,m.gilt);
  f.box(0,base+.294,-.219,.303,.021,.024,m.gilt);
  f.add(new THREE.CylinderGeometry(.223,.214,.129,7,1,true,-1.036,2.072),0,base+.803,.017,m.ash);
}

export function glass(k: Room,at: Vec3,small=false) {
  const { disk,lathe,cup,m }=k;
  const [x,y,z]=at;
  if(small) {
    cup([x,y+.056,z],.032,.112,m.glass,.043,8,true);
    disk([x,y+.067,z],.039,m.ice,8);
    return;
  }
  disk([x,y+.002,z],.039,m.nickel,7);
  cup([x,y+.051,z],.006,.097,m.nickel,.0046,5,true);
  lathe([x,y,z],[[.005,.096],[.044,.126],[.036,.204]],m.glass,7);
  disk([x,y+.2041,z],.0362,m.glass,7);
}

export function votive(k: Room,at: Vec3) {
  const { m,cup,light }=k;
  const [x,y,z]=at;
  cup([x,y+.014,z],.057,.027,m.gilt,.051,8);
  cup([x,y+.07,z],.052,.095,m.opal,.049,8);
  cup([x,y+.131,z],.012,.041,m.bulb,.004,6);
  light(x,y+.139,z,.121);
}

// Place setting from the diner's side. There is just one place setting
// per seat. Only the communal table gets the extra rolled napkins.
function setting(k: Room,f: Frame,depth: number,y: number,host=false) {
  const { m,disk,lathe,cup }=k;
  const at=(x:number,h:number,z:number)=>f.at(x,y+h,depth-z);
  const plate=at(0,.002,.195);
  lathe(plate,[[.132,.019],[.076,.002]],m.ivory,10);
  disk(at(0,.004,.195),.077,m.ivory,10);
  for (const s of both) {
    // Knives and forks catch an edge of the chandelier.
    const z=depth-.185;
    f.add(new THREE.PlaneGeometry(s>0?.021:.019,.195).rotateX(-pi/2),s*.161,y+.009,z,m.nickel);
  }
  glass(k,at(.142,.001,.339));
  if (host) {
    f.add(new THREE.CylinderGeometry(.033,.029,.192,7).rotateZ(pi/2),0,y+.05,depth-.196,m.linen);
    f.add(new THREE.CylinderGeometry(.035,.035,.034,7,1,true).rotateZ(pi/2),0,y+.05,depth-.196,m.gilt);
  } else {
    f.add(new THREE.PlaneGeometry(.108,.128).rotateX(-pi/2),0,y+.017,depth-.18,m.linen);
  }
  if (host && f.yaw>0) cup(at(-.189,.018,.34),.026,.035,m.stone,.021,6);
}

function pedestal(k: Room,x:number,z:number,r:number,h=.725) {
  const { cup,m }=k;
  cup([x,.026,z],r,.05,m.marble,r*.86,10);
  cup([x,.083,z],r*.648,.079,m.gilt,.076,10);
  cup([x,(h+.112)/2,z],.078,h-.109,m.ash,.051,9,true);
  cup([x,h-.061,z],.057,.079,m.gilt,.171,8,true);
}

// A white linen drop hangs in flutes with an uneven lower hem, leaving
// floor clearance for a chair. Smaller window tables have bare stone tops.
function roundTable(k: Room,x:number,z:number,r:number,n:number,start=0,quiet=false) {
  const { m,cup,grid,face }=k;
  const y=.757;
  pedestal(k,x,z,r*.555);
  cup([x,y-.033,z],r-.018,.066,quiet?m.marble:m.linen,r,18);
  if (!quiet) {
    const count=40;
    grid(count,1,(i,j)=>{
      const a=i/count*2*pi;
      const u=r+.003+(1-j)*(.029+.031*Math.sin(10*a));
      return [x+Math.sin(a)*u,j?y:.371+.031*Math.cos(a*5),z+Math.cos(a)*u];
    },m.linen);
  }
  votive(k,[x,y,z]);
  for (let i=0;i<n;++i) {
    const a=start+i*2*pi/n;
    const u=r+.219+((i+n)%3)*.017;
    const chair=face(x-Math.sin(a)*u,z+Math.cos(a)*u,a);
    const mat=quiet?m.blue:(i%3===0?m.blue:i%3===1?m.wall:m.silk);
    diningChair(k,chair,mat,false);
    setting(k,face(x,z,a),r,y);
  }
}

function longTable(k: Room,x: number,z: number,length: number,n: number,host=false) {
  const { box,m,face }=k;
  const w=host?1.322:1.051;
  const y=host?.782:.757;
  const legCount=host?3:2;
  for(let i=0;i<legCount;i++) {
    const d=z+(i/(legCount-1)-.5)*(length-.819);
    box(x,.043,d,w*.717,.082,.326,m.ash);
    box(x,.416,d,w*.498,.709,.118,m.walnut);
    box(x,.115,d,w*.522,.057,.14,m.gilt);
  }
  box(x,y-.074,z,w-.136,.091,length-.055,m.ash);
  box(x,y-.038,z,w,.076,length,host?m.walnut:m.marble);
  for (const s of both) {
    if(host) {
      box(x+s*(w/2-.049),y+.001,z,.009,.003,length-.12,m.gilt);
      // At either head a ninth place closes the red chair procession.
      diningChair(k,face(x,z+s*(length/2+.274),s===1?0:pi),m.red,true);
      setting(k,face(x,z,s===1?0:pi),length/2,y,true);
    }
    for(let i=0;i<n;++i) {
      const u=z+((i+.5)/n-.5)*(length-(host?.658:.038));
      const a=-s*pi/2;
      diningChair(k,face(x+s*(w/2+.226+.039*(i%2)),u,a),host?m.red:m.blue,host);
      setting(k,face(x,u,a),w/2,y,host);
    }
  }
  for (let i=0;i<(host?5:1);++i) {
    const d=host?z+(i-2)*1.421:z;
    votive(k,[x,y,d]);
    if(!host) continue;
    k.cup([x+.115,y+.051,d+.145],.03,.097,m.nickel,.028,7);
    k.cup([x-.077,y+.058,d+.197],.035,.111,m.ivory,.027,7);
  }
}

export function tables(k: Room) {
  // The official banqueting plan gives a 7.5 m host table with 18 seats.
  longTable(k,0,14.562,7.5,8,true);
  longTable(k,-5.132,11.913,2.416,3);
  longTable(k,5.219,11.955,2.589,3);
  longTable(k,5.193,16.46,2.916,3);
  for(const s of both) {
    roundTable(k,5.32*s,4.199,.475,2,pi/2,true);
    roundTable(k,1.404*s,4.07,.449,2,pi/2,true);
    roundTable(k,4.847*s,6.813,.643,4,pi*.213);
  }
  roundTable(k,0,6.938,.718,4,pi*.25);
  // The south gallery follows the splayed side of the building.
  for(const i of seq(4)) roundTable(k,11.408+i*.375,7.137+i*3.872,.904,6,.366+i*.243);
}
