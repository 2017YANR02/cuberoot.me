import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { both,height,pi,seq,type Room } from './space-shanghai-bund-chartered-upper-kit';
import { glass, tallStool, votive } from './space-shanghai-bund-chartered-upper-tables';

function bottle(k: Room,x:number,y:number,z:number,lean=0) {
  const { m,add }=k;
  const u=(h:number):Vec3=>[x+h*Math.sin(lean),y+h*Math.cos(lean),z];
  const cut=(lo:number,hi:number,base:number,top:number,mat:THREE.Material)=>{
    const shape=new THREE.CylinderGeometry(top,base,hi-lo,7,1,true).rotateZ(-lean);
    add(shape,u((lo+hi)*.5),mat);
  };
  cut(0,.181,.048,.047,m.green);
  cut(.182,.229,.047,.02,m.green);
  cut(.228,.322,.02,.018,m.gilt);
  cut(.315,.343,.023,.026,m.gilt);
  cut(.059,.139,.049,.048,m.linen);
  add(new THREE.CircleGeometry(.026,7).rotateX(-pi/2).rotateZ(-lean),u(.343),m.ash);
}

// Each crustacean has a broad carapace and two jointed claws. They sit
// on uneven ice beds inside the tanks. No billboards or image textures.
function shellfish(k: Room,x:number,y:number,z:number,yaw:number) {
  const { face,g,m }=k;
  const f=face(x,z,yaw);
  f.add(new THREE.IcosahedronGeometry(.092).scale(1.326,.631,1.038),0,y,0,m.vermilion);
  for(const s of both) {
    for (const j of [-1,0,1]) {
      const end=.147+j*.019;
      g.beam(f.at(s*.071,y-.017,j*.049),f.at(s*end,y-.046,j*.063),.014,m.red);
    }
    g.beam(f.at(s*.093,y,-.036),f.at(s*.134,y+.029,-.119),.025,m.vermilion);
    f.add(new THREE.OctahedronGeometry(.053).scale(.731,.647,1.344).rotateY(s*.41),s*.119,y+.024,-.158,m.vermilion);
    f.add(new THREE.OctahedronGeometry(.014),s*.041,y+.031,-.061,m.ash);
  }
}

function seafoodTanks(k: Room) {
  const { box,m,face,light }=k;
  // Two runs of suspended display tanks with steel stanchions and a line
  // of cold light just behind each upper rail.
  for(const x of [-1.247,.984,3.217,5.444]) {
    const f=face(x,21.368,pi);
    f.box(0,1.994,0,2.194,1.262,.128,m.ash);
    f.box(0,1.979,.085,2.094,1.091,.046,m.tank);
    f.box(0,1.949,.419,2.053,.911,.594,m.glass);
    f.box(0,1.471,.434,2.098,.075,.607,m.ice);
    f.box(0,2.426,.411,2.083,.028,.538,m.ice);
    f.box(0,2.469,.385,2.007,.029,.127,m.opal);
    for(const s of both) {
      f.box(1.048*s,1.862,.407,.064,1.646,.741,m.nickel);
      f.box(0,1.964+s*.552,.404,2.043,.083,.718,m.marble);
      f.box(0,1.961+s*.49,.746,2.041,.031,.043,m.gilt);
    }
    light(...f.at(0,1.972,.831),.214);
    for (const i of seq(4)) {
      const v=x-.669+i*.445;
      shellfish(k,v,1.563,20.984+.056*Math.sin(i+x),x*.121-i*.31);
      f.add(new THREE.OctahedronGeometry(.085).scale(1.214,.717,.933),v-x+.157,1.511,.295,m.ivory);
      const y=1.626+i*.139;
      f.add(new THREE.OctahedronGeometry(.022),v-x+.101,y,.561,m.ice);
    }
  }
  // Fridge doors at either end of the back bar.
  for(const x of [-3.057,7.162]) {
    const f=face(x,21.315,pi);
    f.box(0,1.728,0,1.052,2.062,.301,m.ash);
    f.box(0,1.865,.174,.914,1.618,.041,m.marble);
    for(const i of seq(4)) {
      const h=1.116+i*.39;
      f.box(0,h,.376,.856,.047,.372,m.nickel);
      f.box(0,h+.325,.308,.833,.031,.113,m.opal);
      const shape=new THREE.CylinderGeometry(.106,.127,.339,7).rotateZ(pi/2);
      for (const s of both) f.add(shape.clone(),.216*s,h+.143,.412,m.red);
    }
    f.box(0,1.826,.623,.92,1.644,.04,m.glass);
    f.box(.351,1.841,.683,.031,.528,.088,m.gilt);
  }
  box(2.051,2.729,20.872,9.264,.186,1.059,m.ash);
  box(2.051,2.844,20.883,9.551,.065,1.161,m.gilt);
  for(const x of [-1.247,.984,3.217,5.444])k.spot(x,2.631,20.455,.355);
}

function seafoodCounter(k: Room) {
  const { box,cup,m,add,face }=k;
  const x=2.014;
  box(x,.067,20.796,11.289,.135,1.224,m.ash);
  box(x,.56,20.831,11.421,.899,1.336,m.walnut);
  box(x,.345,20.131,11.231,.461,.068,m.ash);
  box(x,1.032,20.084,11.614,.094,.558,m.marble);
  box(x,.972,19.858,11.521,.034,.087,m.gilt);
  box(x,1.041,20.919,11.499,.081,1.124,m.marble);
  box(x,.274,20.015,11.051,.035,.033,m.gilt);
  for(const i of seq(10)){
    const u=x-5.243+1.158*i;
    box(u,.276,20.101,.037,.036,.182,m.gilt);
    box(u,.558,20.124,.018,.782,.103,m.walnut);
  }
  for(const u of [-1.826,-.871,.955,1.921,3.642,4.564,5.468,6.367]) {
    tallStool(k,u,19.451,pi+.113*Math.sin(u*3.1),m.ash);
    glass(k,[u,1.081,20.108],true);
  }
  for (const u of [-1.786,4.649]) {
    box(u,1.101,20.445,1.455,.087,.41,m.ice);
    for(const s of both){
      box(u,1.149,20.448+s*.21,1.486,.059,.023,m.nickel);
      box(u+s*.732,1.151,20.451,.021,.064,.409,m.nickel);
    }
    for (const i of seq(6)) {
      bottle(k,u+(i-2.5)*.196,1.128,20.397+(i%2)*.093,.435+.24*Math.sin(i));
      add(new THREE.OctahedronGeometry(.08).scale(.76,.54,.95),[u+(i-2.34)*.194,1.149,20.317],m.ice);
    }
  }
  for (const u of [-2.877,-.339,1.161,2.83,5.954,6.929]) {
    // Stack the white plates on a short raised stem under the live tanks.
    const a=face(u,20.435);
    cup(a.at(0,1.164,0),.054,.171,m.nickel,.042,8);
    cup(a.at(0,1.268,0),.153,.047,m.nickel,.186,10);
    for(const j of seq(3))cup(a.at(0,1.3+.021*j,0),.134,.016,m.ivory,.148,10,true);
    k.disk(a.at(0,1.351,0),.148,m.ivory,10);
  }
  for (const u of [.382,1.975]) {
    cup([u,1.151,20.398],.273,.137,m.nickel,.318,12);
    cup([u,1.234,20.398],.299,.053,m.ice,.26,12);
    shellfish(k,u,1.309,20.391,-.392);
  }
}

function lounge(k: Room) {
  const { m,box,face,cup,light,spot }=k;
  const f=face(-8.287,16.985,-pi/2);
  f.box(0,1.97,.029,4.368,1.791,.105,m.ash);
  f.box(0,1.976,.091,4.153,1.586,.031,m.stone);
  // A shallow tonal relief recalls the village scene across the lounge.
  // The roof rhythm is an interpretation, not a reproduction of the artwork.
  for (const i of seq(10)) {
    const x=(i-4.5)*.395;
    const y=1.688+.129*Math.sin(i*1.51);
    const rise=.145+(i%3)*.037;
    f.box(x,(1.224+y)*.5,.116,.38,y-1.224,.023,i%3===2?m.silk:m.wall);
    for(const s of both) {
      k.g.beam(f.at(x+s*.216,y,.138),f.at(x,y+rise,.141),.037,m.olive,.026);
      f.box(x+s*.094,y-.125,.138,.064,.132,.023,m.olive);
    }
  }
  for(const s of both) {
    f.box(s*2.125,1.989,.12,.043,1.714,.063,m.gilt);
    f.box(0,1.976+s*.834,.121,4.242,.046,.046,m.gilt);
    f.box(s*1.78,2.484,.193,.127,.373,.161,m.opal);
    light(...f.at(s*1.78,2.494,.347),.394);
    spot(-7.118,height,16.827+s*1.222,.86);
  }
  f.box(0,.219,.569,4.048,.371,.819,m.walnut);
  for(const i of seq(5)) {
    const u=(i-2)*.784;
    f.box(u,.429,.614,.771,.167,.738,m.red);
    f.add(new THREE.BoxGeometry(.772,.756,.177).rotateX(.172),u,.748,.239,m.red);
  }
  for(const s of both) {
    f.box(2.014*s,.552,.61,.131,.503,.853,m.straw);
    const p=f.at(1.026*s,0,1.629);
    cup([p[0],.05,p[2]],.271,.076,m.marble,.193,9);
    cup([p[0],.348,p[2]],.056,.564,m.gilt,.043,7);
    cup([p[0],.633,p[2]],.427,.068,m.marble,.458,14);
    votive(k,[p[0],.668,p[2]]);
    glass(k,[p[0]+.189,.669,p[2]+.174]);
    glass(k,[p[0]+.134,.669,p[2]-.161]);
  }
  // Narrow illuminated bottle back and a brass rail opposite the mural.
  const bar=face(-3.599,16.961,pi/2);
  bar.box(0,.506,0,3.507,1.012,.754,m.ash);
  bar.box(0,1.043,0,3.623,.097,.872,m.marble);
  bar.box(0,1.768,-.271,3.249,1.441,.135,m.olive);
  for(const s of both)bar.box(s*1.597,1.775,-.116,.071,1.452,.41,m.gilt);
  for(const i of seq(3)){
    const y=1.111+i*.49;
    bar.box(0,y,-.094,3.156,.048,.248,m.gilt);
    bar.box(0,y+.021,-.156,3.084,.049,.06,m.opal);
    light(...bar.at(0,y+.133,.114),.182);
    for(const j of seq(7)) {
      const [x,,z]=bar.at(.394*(j-3),0,-.041);
      bottle(k,x,y+.024,z);
    }
  }
  for(const s of both) {
    const [x,,z]=bar.at(s*.541,0,.904);
    tallStool(k,x,z,pi/2,m.red);
  }
  box(-5.117,3.143,16.92,.059,.207,3.724,m.olive);
  for(const s of both)spot(-5.117,3.034,16.92+s*.597,.837);
}

export function bars(k:Room) {
  seafoodTanks(k);
  seafoodCounter(k);
  lounge(k);
}
