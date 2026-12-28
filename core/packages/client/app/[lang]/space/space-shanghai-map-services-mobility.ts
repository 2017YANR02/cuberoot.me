import * as THREE from 'three';
import { at, lobbyFloor as floor, type ArrivalKit } from './space-shanghai-map-arrival-kit';

type Profile = [u:number,y:number][];

// The axle of a parked chair runs in d. Construct the side elevation in
// the same u,y plane as the rear wheels, with no extra site rotations.
function frame({g,m,bar}:ArrivalKit) {
  type Mat = THREE.Material;
  const sheet=(points:Profile,d:number,thickness:number,finish:Mat)=>{
    const path=new THREE.Shape(points.map(([u,y])=>new THREE.Vector2(u,y)));
    const part=new THREE.ExtrudeGeometry(path,{depth:thickness,bevelEnabled:false});
    g.add(part,finish,at(0,d+thickness/2,0));
  };
  const axle=(u:number,d:number,y:number,r:number,w:number,finish:Mat,n=12)=>{
    const part=new THREE.CylinderGeometry(r,r,w,n).rotateX(Math.PI/2);
    g.add(part,finish,at(u,d,y));
  };
  const tube=(d:number,points:Profile,diameter:number,finish:Mat)=>{
    for(let i=1;i<points.length;i++) {
      const [a,b]=points[i-1],[x,y]=points[i];
      bar(finish,at(a,d,b),at(x,d,y),diameter,diameter,true);
    }
  };
  function caster(u:number,d:number,r:number,side:number) {
    const y=floor+r, tyre=.014, p=at(u,d,y);
    g.add(new THREE.TorusGeometry(r-tyre,tyre,6,16),m.dark,p);
    axle(u,d,y,r-.023,.019,m.shadow,16);
    axle(u,d+side*.011,y,.026,.009,m.steel);
    axle(u,d,y,.012,.061,m.dark);
    for(const s of [-1,1]) {
      const x=d+s*.021;
      bar(m.steel,at(u,x,y),at(u+.035,x,y+r+.012),.014,.022);
    }
    axle(u+.035,d,y+r+.012,.014,.059,m.steel);
    tube(d,[[u+.035,y+r+.012],[u+.035,y+r+.064]],.02,m.dark);
  }
  return {sheet,axle,tube,caster};
}

function wheelchair(k:ArrivalKit,d:number) {
  const {g,m,bar,box}=k;
  const {axle,tube,sheet,caster}=frame(k);
  const center=1.748,r=.307,h=floor+r;
  const hand=.258,grip=.009;
  // A separate hand rim and spaced, alternating spoke heads read
  // correctly off-axis. The push rim sits outside the tyre on each side.
  for(const sign of [-1,1]) {
    const z=d+sign*.283,rail=z+sign*.04;
    const p=at(center,z,h);
    g.add(new THREE.TorusGeometry(r-.018,.018,7,32),m.dark,p);
    g.add(new THREE.TorusGeometry(.273,.009,5,32),m.steel,p);
    g.add(new THREE.TorusGeometry(hand,grip,5,28),m.steel,at(center,rail,h));
    axle(center,z,h,.034,.058,m.steel,16);
    axle(center,z-sign*.042,h,.014,.061,m.recess);
    axle(center,z+sign*.031,h,.017,.012,m.shadow);
    for(let j=0;j<20;j++){
      const angle=j*Math.PI/10;
      const outside=j%2?1:-1;
      const atR=(r:number,e:number,a=angle)=>at(center+Math.cos(a)*r,e,h+Math.sin(a)*r);
      bar(m.steel,atR(.025,z+.013*outside,angle+outside*.433),atR(.274,z),.0036);
      if(j%4===0)bar(m.steel,atR(hand,rail),atR(.276,z),.007);
    }
    const runner=d+sign*.217,foot=d+sign*.126;
    caster(2.184,runner,.084,sign);
    tube(runner,[[1.676,.428],[1.712,.384],[2.163,.381],[2.221,.425],[2.221,.584]],.026,m.steel);
    tube(runner,[[1.741,.379],[1.741,.576],[1.69,1.022],[1.647,1.07],[1.493,1.07]],.026,m.steel);
    tube(runner,[[1.614,1.07],[1.48,1.07]],.036,m.dark);
    tube(runner,[[1.715,.572],[2.162,.572],[2.213,.528],[2.217,.333]],.027,m.steel);
    tube(runner,[[1.719,.744],[1.788,.793],[2.103,.793],[2.135,.745],[2.135,.57]],.022,m.steel);
    box(m.dark,1.937,runner,.808,.349,.056,.035);
    sheet([[1.816,.599],[1.834,.75],[2.068,.752],[2.112,.599]],runner,.016,m.blue);
    // Side brake and separate swing-away foot supports.
    axle(2.024,runner+sign*.021,.579,.025,.04,m.dark);
    tube(runner+sign*.027,[[2.024,.578],[2.07,.658]],.017,m.shadow);
    tube(runner+sign*.027,[[2.058,.642],[2.082,.681]],.024,m.dark);
    tube(foot,[[2.164,.533],[2.277,.474],[2.362,.253]],.023,m.steel);
    bar(m.steel,at(2.166,runner,.535),at(2.166,foot,.535),.027);
    box(m.dark,2.411,foot,.258,.181,.178,.019);
    for(let j=-2;j<=2;j++)box(m.shadow,2.411+j*.028,foot,.269,.009,.164,.004);
    bar(m.steel,at(1.816,d-sign*.217,.384),at(2.076,runner,.572),.026);
  }
  for(const x of [1.752,2.107])axle(x,d,.56,.015,.452,m.steel);
  sheet([[1.72,.594],[1.708,.552],[2.139,.557],[2.156,.609],[1.921,.601]],d,.411,m.blue);
  sheet([[1.681,1.015],[1.725,.593],[1.761,.587],[1.711,1.015]],d,.408,m.blue);
  box(m.dark,1.697,d,1.012,.033,.409,.025);
  box(m.dark,2.151,d,.583,.016,.408,.043);
  // Heel strap between the supports.
  bar(m.shadow,at(2.317,d-.173,.349),at(2.317,d+.173,.349),.013,.065);
}

function stroller(k:ArrivalKit,d:number) {
  const {m,bar,box}=k;
  const {axle,tube,sheet,caster}=frame(k);
  // Hood panels share a rolled edge. The curved canopy is open on the
  // visitor side. Two thin side cheeks pivot about the handle uprights.
  const arc=(r:number,i:number)=>{
    const a=Math.PI*(.123+.838*i/14);
    return [2.061+Math.cos(a)*r,.962+Math.sin(a)*r] as [number,number];
  };
  const inner=Array.from({length:15},(_,i)=>arc(.263,i));
  const outer=Array.from({length:15},(_,i)=>arc(.278,i));
  sheet([...outer,...inner.reverse()],d,.399,m.khaki);
  axle(2.315,d,1.065,.012,.411,m.recess);
  for(const i of [4,9,14]) {
    const [x,y]=arc(.279,i);
    axle(x,d,y,.006,.408,m.white);
  }
  for(const s of [-1,1]){
    const z=d+s*.213;
    caster(1.818,z,.106,s);
    caster(2.427,z,.078,s);
    tube(z,[[1.853,.375],[1.976,.546],[2.246,.899]],.024,m.recess);
    tube(z,[[2.462,.349],[2.382,.48],[1.778,1.145],[1.721,1.145]],.024,m.recess);
    axle(2.151,z,.741,.041,.032,m.steel);
    axle(2.151,z+s*.019,.741,.023,.011,m.recess);
    tube(z,[[1.851,.395],[2.185,.437],[2.426,.391]],.014,m.shadow);
    tube(z,[[1.982,.59],[2.261,.586],[2.462,.349]],.019,m.recess);
    tube(z,[[2.055,.931],[2.113,.813],[2.303,.793],[2.368,.744]],.019,m.steel);
    tube(z,outer,.009,m.white);
    sheet([[1.786,.993],[1.913,.782],[2.059,.932],[2.087,1.088]],z,.016,m.khaki);
    axle(2.036,z,.928,.043,.037,m.recess);
    axle(2.036,z+s*.022,.928,.023,.013,m.steel);
    tube(z,[[2.041,.927],[2.246,1.157]],.012,m.shadow);
    bar(m.dark,at(1.958,d+.106*s,.943),at(2.176,d+.016*s,.691),.023,.012);
  }
  axle(1.722,d,1.145,.021,.46,m.dark);
  axle(2.368,d,.744,.022,.448,m.recess);
  sheet([[1.982,.605],[1.978,.659],[2.292,.669],[2.31,.618]],d,.402,m.khaki);
  sheet([[1.862,.987],[1.995,.62],[2.087,.666],[1.942,1.027]],d,.389,m.shadow);
  sheet([[2.301,.623],[2.272,.668],[2.463,.531],[2.459,.488]],d,.384,m.shadow);
  // Lower shopping sling tucked between both sets of axles.
  sheet([[1.898,.464],[1.954,.335],[2.288,.352],[2.343,.487]],d,.377,m.recess);
  axle(1.933,d,.411,.009,.432,m.shadow);
  axle(2.297,d,.421,.009,.432,m.shadow);
  box(m.dark,2.444,d,.489,.106,.354,.029);
  bar(m.dark,at(2.181,d,.663),at(2.168,d,.705),.053,.026);
  box(m.red,2.187,d,.701,.017,.043,.036);
}

export function mobilityServices(k:ArrivalKit) {
  // Keep 0.24 m in front of the printer bank and the whole route to the
  // north of the parked equipment open. Vehicle types and sizes are estimates.
  wheelchair(k,10.822);
  stroller(k,11.698);
}
