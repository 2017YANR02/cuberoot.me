import * as THREE from 'three';
import { localFace, onFace, panel, ribbon, wall, type Face, type Plan } from './space-shanghai-block';
import { axis, disc, gallery, ground, octagon, pane, rim, type Hotel } from './space-shanghai-bellagio-kit';
import type { Vec3 } from './space-state';

function interior(h:Hotel) {
  const {g,m}=h;
  // The elevated gallery and stair are separate slabs. The two vestibule
  // faces are open on the same axis all the way to the reception desks.
  g.box([32.383,.027,19.351],[37.688,.251,axis],m.marble);
  g.box([31.886,.018,6.437],[37.912,.273,axis],m.black);
  for (const sign of [-1,1]) {
    const side=axis+sign*9.721;
    g.box([31.95,9.421,.222],[35.0375,4.894,side],m.ivory);
    g.box([29.776,.405,.175],[36.076,.431,side-sign*.133],m.black);
    g.box([32.032,.016,.097],[37.849,.271,axis+sign*3.367],m.gold);
    g.box([29.778,.016,.338],[36.129,.272,axis+sign*8.882],m.black);
    g.box([3.297,4.375,.392],[52.347,2.392,axis+sign*8.409],m.black);
    const face=localFace(50.744,axis,-Math.PI/2);
    pane(g,face,6.723,3.756,[sign*5.116,2.163,.01],m.glass);
    for (const u of [1.733,4.994,8.429]) {
      panel(g,face,[.123,3.829,.161],[sign*u,2.171,0],m.iron);
      panel(g,face,[.041,3.733,.183],[sign*u,2.18,-.029],m.gold);
    }
    panel(g,face,[1.438,4.017,.411],[sign*9.052,2.223,.078],m.black);
    panel(g,face,[6.79,.106,.111],[sign*5.084,3.46,.008],m.iron);
    for(const x of [24.417,30.409,35.648,43.622,47.726]) {
      if(sign<0 && x>31 && x<46) continue;
      const z=axis+sign*7.958;
      const pts: Plan=Array.from({length:36},(_,i)=>{
        const r=i%2?.421:.503,t=i*Math.PI/18;
        return [x+r*Math.cos(t),z+r*Math.sin(t)];
      });
      wall(g,pts,ground,9.54,m.black);
      for(const y of [.489,4.871,9.371]) disc(g,[x,y,z],.526,.107,m.gold,12);
    }
    // Recessed pilasters flanking the faceted crystal screens.
    for (const x of [33.09,46.067]) {
      g.box([.681,9.303,.271],[x,4.877,side-sign*.211],m.marble);
      g.box([.145,9.243,.074],[x,4.889,side-sign*.36],m.gold);
    }
  }
  g.box([31.716,.312,19.735],[35.076,9.71,axis],m.ivory);
  g.box([.297,5.772,19.586],[50.756,6.823,axis],m.black);
  g.box([3.446,.302,17.697],[52.258,4.237,axis],m.walnut);
  for (const dz of [-6.759,-3.356,0,3.356,6.759]) {
    g.box([2.534,.065,1.87],[52.312,4.057,axis+dz],m.ivory);
    g.add(new THREE.CircleGeometry(.198,10).rotateX(Math.PI/2),m.lamp,[52.333,4.017,axis+dz]);
  }
  g.box([.272,gallery,19.562],[21.416,2.693,axis],m.marble);
  g.box([2.391,.681,19.551],[20.38,4.992,axis],m.black);
  for (const x of [26.819,47.32]) {
    for (const z of [-6.247,0,6.247]) {
      const y=x<30?4.838:9.529;
      g.box([7.83,.186,5.764],[x,y-.079,axis+z],m.black);
      g.box([7.426,.152,5.496],[x,y-.181,axis+z],m.ivory);
      g.box([6.831,.107,4.945],[x,y-.239,axis+z],m.marble);
      for(const sign of [-1,1]) g.box([6.912,.052,.095],[x,y-.273,axis+z+sign*2.471],m.lamp);
    }
  }
}

function screen({g,m}:Hotel, f:Face, width:number, y:number, height:number, nx:number, ny:number) {
  panel(g,f,[width+.591,height+.167,.419],[0,y,-.106],m.marble);
  panel(g,f,[width,height,.111],[0,y,.132],m.ivory);
  for (let i=0;i<=nx;i++) {
    const x=width*(i/nx-.5);
    panel(g,f,[.078,height+.133,.183],[x,y,.263],m.gold);
    for (let j=0;j<=ny;j++) {
      const v=y+height*(j/ny-.5);
      const gem=new THREE.PlaneGeometry(.126,.126).rotateZ(Math.PI/4).translate(x,v,.388);
      onFace(g,f,gem,(i+j)%2===0?m.lamp:m.chrome);
    }
  }
  for(let j=0;j<=ny;j++) {
    panel(g,f,[width+.199,.072,.167],[0,y+height*(j/ny-.5),.287],m.gold);
  }
}

// The landing continues past the last stair to the three-sided LED hall.
// These coffer lights and two matching brass portals enclose that return.
function vestibule(h:Hotel) {
  const {g,m,lamps}=h;
  const front=localFace(19.579,axis,-Math.PI/2);
  const top=9.269;
  for(const sign of [-1,1]) {
    const u=sign*3.39;
    panel(g,front,[.358,3.919,.613],[u,7.311,-.021],m.black);
    panel(g,front,[.071,3.782,.196],[u-sign*.176,7.216,.254],m.gold);
    for(const d of [0,.173,.347]) {
      panel(g,front,[.051,3.826,.171],[u+sign*(.07+d),7.273,.234-d*.421],m.gold);
    }
    const z=axis+sign*6.339;
    g.box([.274,3.634,1.433],[19.681,7.178,z],m.walnut);
    for (let k=-2;k<=2;k++) {
      const v=k*.217;
      g.box([.131,2.916-Math.abs(v)*2,.146],[19.818,7.393,z+v],k%2===0?m.lamp:m.gold);
    }
    g.box([12.125,.018,.119],[25.502,gallery+.006,axis+sign*2.817],m.gold);
    g.box([12.127,.016,.273],[25.507,gallery+.003,axis+sign*3.108],m.ivory);
    g.box([12.043,.234,.501],[25.556,9.474,axis+sign*3.524],m.walnut);
    g.box([12.029,.122,.113],[25.562,9.405,axis+sign*3.236],m.lamp);
    for (const x of [21.074,23.54,26.006,28.472,30.938]) {
      g.add(new THREE.CircleGeometry(.092,8).rotateX(Math.PI/2),m.lamp,[x,9.547,axis+sign*2.745]);
    }
    lamps.push([19.996,7.611,z],[25.611,9.448,axis+sign*2.944]);
  }
  panel(g,front,[7.089,.361,.636],[0,top,-.024],m.black);
  panel(g,front,[6.52,.078,.216],[0,top-.161,.255],m.gold);
  for (const x of [20.155,25.817,31.479]) {
    g.box([.187,.215,6.574],[x,9.476,axis],m.gold);
    g.box([.068,.114,6.571],[x,9.347,axis],m.lamp);
  }
}

function flowerLight({g,m,lamps}:Hotel) {
  const x=39.441;
  const flower=(scale:number,n:number):Plan=>Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n,r=scale*(1+.177*Math.cos(4*a));
    return [x+r*Math.cos(a),axis+r*Math.sin(a)];
  });
  g.extrude({points:octagon([x,axis],4.613)},9.301,.242,m.black);
  g.extrude({points:octagon([x,axis],4.25)},9.266,.082,m.lamp);
  g.extrude({points:octagon([x,axis],4.077)},9.146,.154,m.gold);
  disc(g,[x,9.127,axis],2.16,.126,m.black,24);
  for (const [n,radius,dy] of [[48,1.668,7.575],[40,1.287,6.945],[32,.893,6.316]]) {
    const ring=flower(radius,n);
    wall(g,ring,dy+.099,dy+.26,m.lamp);
    wall(g,ring,dy+.261,dy+.341,m.gold);
    for (const [i,[u,v]] of ring.entries()) {
      const bottom=dy-.212+.122*Math.sin(i*2.312),top=dy+.936;
      const cut=new THREE.OctahedronGeometry(.052,0).scale(1,(top-bottom)/.104,1);
      g.add(cut,i%4===2?m.chrome:m.lamp,[u,(bottom+top)/2,v]);
    }
  }
  for (let i=0;i<12;i++) {
    const t=i*Math.PI/6;
    const a=(r:number,y:number):Vec3=>[x+r*Math.cos(t),y,axis+r*Math.sin(t)];
    g.beam(a(1.41,9.125),a(.674,6.374),.031,m.gold);
  }
  disc(g,[x,7.578,axis],.263,2.991,m.gold,12);
  rim(g,[x,8.981,axis],1.828,.047,m.lamp);
  lamps.push([x,6.863,axis]);
}

// Form a high curved upholstered back from a pair of concentric sweeps.
// The seat faces out along the positive local depth axis.
export function loungeSeat(h:Hotel,x:number,z:number,y:number,angle:number,cloth:THREE.Material) {
  const {g,m}=h, f=localFace(x,z,angle);
  disc(g,[x,y+.174,z],.287,.342,m.walnut,10,.343);
  disc(g,[x,y+.364,z],.436,.151,cloth,12);
  const arc=(r:number,top:boolean):Vec3[]=>Array.from({length:13},(_,i)=>{
    const a=(i-6)*.32;
    return f(r*Math.sin(a),y+(top?.784+.333*Math.cos(a):.286),-r*Math.cos(a));
  });
  const inside=arc(.374,false),outside=arc(.439,false),peak=arc(.528,true),inner=arc(.456,true);
  ribbon(g,inside,inner,cloth);
  ribbon(g,peak,outside,cloth);
  ribbon(g,inner,peak,cloth);
  for(const i of [0,12]) g.beam(peak[i],outside[i],.059,m.gold);
}

function reception(h:Hotel) {
  const {g,m,lamps}=h;
  const f=localFace(21.752,axis,-Math.PI/2);
  screen(h,f,9.71,2.436,3.982,12,5);
  for (const s of [-1,1]) {
    const z=axis+s*2.613;
    g.box([1.18,.993,4.23],[25.484,.769,z],m.marble);
    g.box([1.322,.081,4.417],[25.484,1.26,z],m.black);
    g.box([1.197,.131,4.316],[25.509,.364,z],m.gold);
    g.box([.088,.37,.634],[25.387,1.609,z],m.black);
    g.box([.317,.131,.109],[25.34,1.366,z],m.iron);
    const x=25.54, v=z+1.376*s;
    disc(g,[x,1.509,v],.111,.449,m.gold,8,.189);
    for(let j=0;j<7;j++) {
      const a=j*2.39996;
      g.add(new THREE.IcosahedronGeometry(.153),j%2===0?m.orange:m.wine,
        [x+Math.cos(a)*.178,1.846+.081*Math.cos(2*a),v+Math.sin(a)*.177]);
    }
    panel(g,f,[1.738,3.737,.379],[s*6.861,2.227,.116],m.walnut);
    panel(g,f,[1.39,3.371,.103],[s*6.861,2.124,.316],m.black);
    lamps.push([24.381,3.341,z]);
  }
}

export function lobby(h:Hotel) {
  const {g,m,lamps}=h;
  interior(h);
  reception(h);
  vestibule(h);
  flowerLight(h);
  for (const s of [-1,1]) {
    const z=axis+s*9.276;
    screen(h,localFace(39.612,z,s===1?Math.PI:0),3.923,4.758,8.631,7,13);
  }
  const z=axis+6.109;
  g.box([14.246,.017,4.571],[39.702,ground+.031,z],m.flax);
  for (const s of [-1,1]) {
    const x=39.632+3.416*s;
    loungeSeat(h,x+.935*s,z-.912,ground+.072,Math.PI+s*.787,m.emerald);
    loungeSeat(h,x+.977*s,z+.959,ground+.072,s*1.116,m.emerald);
    g.box([.981,.282,2.877],[x-s*1.707,ground+.293,z],m.flax);
    g.box([.236,.639,2.851],[x-s*2.084,ground+.712,z],m.ivory);
    for(const side of [-1,1]) {
      g.box([.984,.347,.227],[x-s*1.713,ground+.585,z+side*1.309],m.ivory);
      g.box([.294,.469,.511],[x-s*1.862,ground+.641,z+side*.731],m.emerald);
    }
    disc(g,[x,.62,z],.351,.668,m.walnut,12,.259);
    disc(g,[x,.978,z],.533,.087,m.black,14);
    disc(g,[x,1.381,z],.049,.819,m.gold,8);
    disc(g,[x,1.85,z],.377,.434,m.lamp,14,.32);
    lamps.push([x,1.727,z]);
  }
  for (const x of [30.413,47.291]) {
    g.box([.968,.532,3.66],[x,.557,axis+5.61],m.walnut);
    g.box([1.031,.108,3.771],[x,.858,axis+5.61],m.marble);
  }
}
