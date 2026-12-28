import * as THREE from 'three';
import { pi, row, signs, wallX, type Bank, type Frame } from './space-shanghai-bund07-kit';
import type { Vec3 } from './space-state';

function armchair({m}:Bank,f:Frame) {
  for (const s of signs)for(const t of signs){
    f.drum(m.bronze,s*.277,.053,t*.239,.03,.106,.035,7);
    f.drum(m.dark,s*.277,.124,t*.239,.036,.091,.049,7);
  }
  f.round(m.dark,0,.179,0,.728,.106,.66,.068);
  f.round(m.walnut,0,.248,0,.699,.062,.629,.055);
  f.round(m.leather,0,.343,.037,.579,.157,.572,.074);
  f.oval(m.leather,0,.406,.032,.289,.039,.276,14);
  f.add(m.leather,new THREE.SphereGeometry(1,16,10).scale(.353,.351,.091).rotateX(-.124),0,.57,-.232);
  f.add(m.leather,new THREE.SphereGeometry(1,14,8).scale(.298,.223,.047).rotateX(-.122),0,.649,-.167);
  for(const s of signs) {
    f.add(m.walnut,new THREE.BoxGeometry(.039,.546,.052).rotateX(-.117),s*.319,.484,-.261);
    f.drum(m.brass,s*.326,.394,.189,.018,.291,.022,7);
    f.drum(m.dark,s*.326,.297,.186,.038,.066,.029,8);
    f.round(m.walnut,s*.326,.553,.014,.079,.062,.553,.035);
    f.round(m.leather,s*.326,.601,.016,.077,.042,.478,.033);
    // The stitched seam follows the outside of the cushion.
    f.tube(m.bronze,[[s*.257,.419,-.129],[s*.275,.419,.095],[s*.27,.417,.24],[s*.219,.416,.297],
      [s*.041,.415,.312]],.004,8,4);
  }
}

function teaStand(k:Bank,f:Frame) {
  const {m}=k;
  f.turned(m.green,0,0,0,[[.204,0],[.218,.022],[.207,.049],[.149,.072],[.077,.092]],14);
  f.drum(m.brass,0,.273,0,.031,.411,.032,10);
  f.drum(m.walnut,0,.46,0,.234,.043,.278,18);
  f.drum(m.brass,0,.478,0,.284,.021,.284,18);
  f.drum(m.stone,0,.504,0,.29,.034,.29,22);
  const papers=f.at(.022,.521,-.031,-.16);
  papers.box(m.linen,0,.008,0,.202,.016,.263);
  papers.box(m.blue,0,.018,0,.201,.004,.262);
  for(const i of row(3))papers.box(m.paper,0,.0206,.041-i*.018,.116,.002,.003);
  papers.box(m.brass,0,.0207,-.072,.173,.002,.009);
}

function writingDesk(k:Bank) {
  const {m,room}=k;
  // A window-facing writing shelf between the two north-side bays. Keep
  // the sill high enough for the black metal transoms to remain readable.
  const f=room.at(3.919,0,-2.219,pi);
  f.round(m.walnut,0,.93,0,3.659,.085,.857,.13,4);
  f.round(m.brass,0,.973,0,3.643,.018,.837,.127,4);
  f.round(m.stone,0,1.004,0,3.679,.051,.868,.138,4);
  f.box(m.dark,0,.716,-.295,3.429,.272,.071);
  for(const s of signs) {
    const end=f.at(s*1.547,0,0);
    end.round(m.green,0,.058,0,.299,.117,.733,.061);
    end.box(m.walnut,0,.487,0,.23,.748,.664);
    end.box(m.brass,0,.134,0,.254,.036,.703);
    end.box(m.bronze,0,.821,0,.258,.034,.706);
    end.box(m.dark,0,.864,0,.282,.059,.727);
    for(const j of row(3))end.box(m.bronze,(j-1)*.053,.481,.337,.012,.584,.011);
    const form=f.at(s*.797,1.03,0,s*.029);
    form.round(m.green,0,.005,.087,.945,.01,.564,.04);
    form.box(m.bronze,0,.013,.087,.827,.007,.43);
    form.box(m.green,0,.017,.087,.811,.004,.414);
    const paper=form.at(-.088,0,.093,.075);
    paper.box(m.paper,0,.026,0,.227,.017,.299);
    for(const i of row(9))paper.box(i===0?m.blue:m.mat,0,.0353,-.098+i*.022,.184,.001,i===0?.011:.002);
    paper.box(m.iron,0,.041,-.127,.069,.011,.018);
    const pen=form.at(.275,0,-.019);
    pen.round(m.brass,0,.036,0,.069,.039,.064,.017);
    pen.beam(m.iron,[-.002,.035,0],[.025,.179,-.054],.013,.013,true);
    pen.tube(m.dark,[[.025,.179,-.054],[.127,.075,.019],[.099,.021,.092],[0,.022,.027]],.003,10,4);
    const rack=form.at(0,0,-.319);
    rack.box(m.dark,0,.021,0,.744,.043,.133);
    for(const j of [-1,0,1]){
      const x=j*.222;
      rack.box(m.bronze,x,.107,-.047,.212,.146,.017);
      rack.add(j===-1?m.paper:j?m.linen:m.blue,new THREE.BoxGeometry(.179,.163,.037).rotateX(-.094),x,.127,-.008);
      rack.box(m.brass,x,.063,.041,.204,.057,.016);
      rack.box(j===0?m.paper:m.navy,x,.163,.012,.117,.012,.004);
    }
  }
  const lamp=f.at(0,1.03,-.165);
  lamp.drum(m.bronze,0,.015,0,.117,.03,.107,16);
  lamp.drum(m.brass,0,.205,0,.019,.375,.016,8);
  lamp.tube(m.brass,[[0,.306,0],[0,.412,.014],[0,.415,.121],[0,.351,.138]],.013,9,6);
  lamp.round(m.green,0,.339,.133,.407,.073,.169,.057,4);
  lamp.round(m.cream,0,.301,.133,.391,.016,.141,.05,3);
  lamp.light(0,.245,.154,.217);
}

function wallLamp(k:Bank,f:Frame) {
  const {m}=k;
  f.box(m.bronze,0,0,.024,.191,.547,.075);
  f.box(m.brass,0,0,.061,.134,.444,.019);
  f.tube(m.bronze,[[0,-.15,.047],[0,-.221,.134],[0,-.189,.259],[0,-.09,.262]],.023,8);
  f.drum(m.brass,0,-.072,.262,.077,.068,.098,10);
  f.turned(m.cream,0,0,.262,[[.072,-.047],[.099,-.014],[.119,.183],[.133,.282]],12);
  f.drum(m.brass,0,.285,.262,.138,.021,.139,12);
  f.drum(m.glow,0,.297,.262,.121,.008,.121,12);
  f.light(0,.15,.38,.38);
}

function palm(k:Bank,f:Frame,scale:number) {
  const {m}=k;
  f.turned(m.green,0,0,0,[[.171,0],[.197,.021],[.194,.061],[.224,.112],[.258,.422],[.277,.448],[.272,.492],[.237,.493],[.223,.456]],16);
  f.drum(m.brass,0,.446,0,.277,.021,.281,16);
  f.drum(m.bronze,0,.069,0,.203,.022,.206,14);
  f.drum(m.dark,0,.454,0,.23,.018,.23,16);
  for(const i of row(10)){
    const blade=f.at(0,0,0,i*2.39996);
    const span=(i<6?.5+.15*Math.sin(i*3.41):.33+.074*Math.sin(i))*scale;
    const h=(i<6?.718+i*.052:1.226+.111*(i-6))*scale;
    const r=(t:number):Vec3=>[.044+span*t,.462+h*t+.236*Math.sin(t*pi),0];
    blade.tube(m.leaf,[r(0),r(.33),r(.66),r(1)],.009,7,4);
    for(const s of signs)for(const j of row(7)){
      const t=.374+.085*j-.022*s;
      const [x,y]=r(t),[u,v]=r(t+.067);
      const d=.196*Math.sin((j+2)*.306)*scale;
      const points=[x,y,0,u,v,0,u+.097,v-.015,s*d*.48,x+.081,y-.019,s*d*.48,u+.155,y-.081,s*d];
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.78,.5,.27,.5,.518,1],2));
      geo.setIndex(s>0?[0,1,2,0,2,3,3,2,4]:[0,2,1,0,3,2,3,4,2]);
      const folded=geo.toNonIndexed();
      folded.computeVertexNormals();
      blade.add(i>6||j>4?m.tip:m.leaf,folded);
    }
  }
}

export function publicSeating(k:Bank){
  const {room}=k;
  // Two seating clusters leave the centre aisle clear all the way from the
  // bronze leaves to the nearest writing edge of the customer counter.
  for(const s of signs) {
    armchair(k,room.at(-3.931+s*.894,0,-2.173,pi+s*.16));
    armchair(k,room.at(s*5.756,0,-6.718,s*pi/2));
    teaStand(k,room.at(s*5.668,0,-5.751));
    palm(k,room.at(s*5.726,0,-8.438),1.055+s*.033);
    for(const z of [-4.715,-8.733])wallLamp(k,room.at(s*(wallX-.176),2.522,z,s*pi/2));
  }
  teaStand(k,room.at(-3.931,0,-2.256));
  writingDesk(k);
}
