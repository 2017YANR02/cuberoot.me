import * as THREE from 'three';
import { pi, row, signs, sill, type Bank, type Frame } from './space-shanghai-bund07-kit';
import type { Vec3 } from './space-state';

// The three open lotus castings repeat the motif of the retained overlight.
// The grate and the glass pivot together at the inside of the old steel jamb.
function lotus(k:Bank,leaf:Frame,x:number,y:number) {
  const {m}=k;
  const f=leaf.at(x,y,.015);
  for(const s of signs) {
    const outline:Vec3[]=[
      [0,-.024,0],[.081*s,.072,0],[.146*s,.188,0],[.174*s,.322,0],[.161*s,.453,0],
      [.105*s,.576,0],[.047*s,.602,0],[.012*s,.557,0],[.056*s,.466,0],[.031*s,.417,0],[0,.435,0],
    ];
    f.tube(m.iron,outline,.011,15,4);
    const foot:Vec3[]=[[0,.001,.001],[s*.142,.013,.001],[s*.096,.043,.001]];
    for(const j of row(3))f.beam(m.iron,foot[j],foot[(j+1)%3],.012,.012);
    for(const h of [.071,.535]) {
      const ring=new THREE.TorusGeometry(1,.14,4,10).scale(.051,.046,.051);
      f.add(m.iron,ring,.269*s,h,.006);
    }
  }
}

function leafAt(k:Bank,s:number) {
  const {m,room}=k;
  const f=room.at(s*.876,0,-.674,s*1.442);
  f.pane(m.glass,-s*.448,1.379,-.034,.862,2.598);
  f.box(m.iron,-s*.448,.112,0,.889,.152,.102);
  f.box(m.iron,-s*.448,2.665,0,.892,.094,.098);
  for(const u of [.018,.858])f.box(m.iron,-s*u,1.39,0,.067,2.63,.095);
  for(const u of [.149,.256,.449,.641,.745])f.box(m.iron,-s*u,1.416,.006,.018,2.472,.023);
  for(const h of [.53,1.308,2.086,2.865])f.box(m.iron,-s*.443,h-sill,.003,.82,.027,.037);
  for(const h of [.576,1.202,1.357,1.98,2.137,2.762])f.box(m.iron,-s*.443,h-sill,.012,.819,.018,.022);
  for(const h of [.591,1.37,2.149])lotus(k,f,-s*.449,h-sill);
  for(const h of [.263,1.368,2.517]) {
    room.drum(m.bronze,.924*s,h,-.67,.023,.125,.023,8);
    room.box(m.bronze,.921*s,h,-.671,.097,.071,.029);
  }
  // Brass pulls have small hemispherical bosses and separate threaded collars.
  for(const side of signs) {
    const u=-s*.855;
    f.drum(m.brass,u,1.162,.156*side,.019,.717,.019,8);
    for(const h of [.837,1.489]){
      f.beam(m.bronze,[u,h,.038*side],[u,h,.163*side],.038,.038,true);
      f.oval(m.brass,u,h,.156*side,.03,.032,.03,8);
      f.add(m.bronze,new THREE.CylinderGeometry(.035,.035,.013,10).rotateX(pi/2),u,h,.049*side);
    }
  }
}

export function glazing(k:Bank) {
  const {m,room}=k;
  for(const s of signs) {
    leafAt(k,s);
    for(const i of [1,2]) {
      const x=s*i*2.629;
      room.pane(m.glass,x,(1.22+4.379)/2-sill,-.618,1.764,4.379-1.22);
      // A narrow brass bead and a polished sill return behind the aluminium
      // frame. Do not add a second set of muntins over the old window bars.
      const bay=room.at(x,0,-1.067,pi);
      bay.box(m.stone,0,.906,.067,1.948,.078,.248);
      bay.box(m.sand,0,.841,.041,1.823,.061,.196);
      for(const sign of signs){
        bay.box(m.ivory,.923*sign,2.531,.033,.087,3.217,.047);
        bay.box(m.brass,.888*sign,2.52,.062,.014,3.169,.014);
      }
      bay.box(m.ivory,0,4.159,.038,1.978,.082,.073);
      bay.box(m.brass,0,4.105,.071,1.856,.012,.015);
    }
  }
  // Follow the 18-segment curved head of the original stationary overlight.
  const shape=new THREE.Shape();
  shape.moveTo(-1.09,4.351-sill);
  for(const i of row(19)) {
    const t=i/18-.5;
    shape.lineTo(t*2.18,3.197+.089*Math.cos(t*2*pi)-sill);
  }
  shape.lineTo(1.09,4.351-sill);
  shape.closePath();
  room.add(m.glass,new THREE.ShapeGeometry(shape),0,0,-.759);
  room.box(m.bronze,0,-.018,-1.02425,2.174,.036,.1055);
  const portal=room.at(0,0,-1.083,pi);
  for(const s of signs){
    portal.box(m.dark,1.147*s,2.04,.032,.117,4.11,.079);
    portal.box(m.brass,1.109*s,2.038,.079,.021,4.064,.019);
  }
  portal.box(m.dark,0,4.119,.032,2.44,.101,.093);
  portal.box(m.brass,0,4.085,.09,2.25,.019,.018);
}
