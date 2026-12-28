import * as THREE from 'three';
import { onFace, type Face } from './space-shanghai-block';
import { both, frame } from './space-shanghai-bund-communications-hall-kit';
import { end, height, side, turn, type Museum } from './space-shanghai-bund-communications-exhibit-kit';

function coffers(k:Museum) {
  const {entry:f,box,m,round,tile}=k;
  // Square coffers immediately after the low passage. Each opening has a
  // stepped lip, a metal return grille and pin lights outside the grille.
  for(const x of [-2.52,0,2.52]) for(const d of [9.728,12.278]) {
    for(const s of both) {
      box(f,x+s*1.137,2.53,d,.242,.178,2.54,m.white);
      box(f,x,2.53,d+s*1.138,2.033,.179,.255,m.white);
      for(let j=0;j<3;j++) {
        const h=2.546+j*.039,u=.986-j*.045;
        box(f,x+s*u,h,d,.066,.145-j*.034,2*u+.066,m.white);
        box(f,x,h,d+s*u,u*2-.066,.145-j*.033,.066,m.white);
      }
      round(f,x+s*1.116,2.504,d,.088,.033,m.zinc);
      round(f,x+s*1.116,2.497,d,.066,.018,m.opal);
    }
    tile(f,x,2.702,d,.939,.939,m.shadow,true);
    for(const sign of both) {
      box(f,x+sign*.468,2.668,d,.037,.04,.982,m.bronze);
      box(f,x,2.668,d+sign*.468,.902,.04,.038,m.bronze);
    }
    for(let j=-4;j<=4;j++) {
      box(f,x+.1*j,2.671,d,.015,.032,.912,m.steel);
      box(f,x,2.686,d+.1*j,.906,.016,.017,m.bronze);
    }
  }
  box(f,0,2.487,13.89,7.674,.226,.683,m.steel);
  box(f,0,2.475,13.907,6.518,.017,.146,m.red);
  box(f,0,2.528,14.534,7.664,.18,.636,m.steel);
  for(let i=-4;i<=4;i++) box(f,.702*i,2.516,14.547,.673,.021,.552,m.zinc);
  for(const x of [-2.301,-.026,2.226]) {
    round(f,x,2.469,13.672,.068,.028,m.zinc);
    round(f,x,2.465,13.672,.048,.015,m.opal);
  }
}

function slats(k:Museum,f:Face,breadth:number,length:number) {
  const {box,tile,m}=k;
  tile(f,0,height-.003,0,breadth,length,m.shadow,true);
  const rows=Math.ceil(length/.164),pitch=length/rows;
  const count=Math.floor(length/1.736);
  for(let i=0;i<rows;i++) {
    const d=(i+.5)*pitch-length/2;
    box(f,0,2.576,d,breadth,.124,.052,m.white);
  }
  for(let i=0;i<count;i++) {
    const d=(i+.5-count/2)*length/count;
    box(f,0,2.557,d,1.316,.056,.117,m.zinc);
    box(f,0,2.546,d,1.251,.023,.082,m.opal);
  }
}
function cassette(k:Museum,f:Face,x:number,d:number) {
  const {tile,box,m}=k;
  box(f,x,2.487,d,.873,.144,.873,m.white);
  tile(f,x,2.485,d,.804,.804,m.grey,true);
  tile(f,x,2.481,d,.512,.512,m.shadow,true);
  for(const s of both) {
    box(f,x+s*.339,2.462,d,.065,.029,.56,m.steel);
    box(f,x,2.462,d+s*.339,.56,.029,.065,m.steel);
    box(f,x+s*.327,2.447,d,.017,.022,.566,m.zinc);
    box(f,x,2.447,d+s*.327,.566,.022,.017,m.zinc);
  }
  for(let i=-6;i<=6;i++) box(f,x+.038*i,2.467,d,.017,.022,.509,m.zinc);
}

function track(k:Museum,f:Face,w:number,n:number) {
  const {g,m,box,round}=k;
  box(f,0,2.517,0,w,.108,.034,m.steel);
  for(let i=0;i<n;i++) {
    const x=w*((i+.5)/n-.5);
    round(f,x,2.417,0,.022,.124,m.steel,.034,8);
    const lamp=(r:number,h:number,y:number,d:number,finish:THREE.Material)=>
      onFace(g,f,new THREE.CylinderGeometry(r,r,h,9).rotateX(.61).translate(x,y,-d),finish);
    lamp(.061,.161,2.403,.026,m.white);
    lamp(.046,.013,2.334,.074,m.opal);
  }
}

export function lighting(k:Museum) {
  const {entry:f,lane:l}=k;
  coffers(k);
  slats(k,frame(f,-7.284,13.342),6.742,8.369);
  slats(k,frame(f,6.51,13.347),5.14,8.37);
  slats(k,frame(f,-.993,16.27,side),2.538,9.792);
  cassette(k,f,-8.341,10.551);
  cassette(k,f,5.417,12.133);
  track(k,frame(f,6.511,16.268),4.402,5);
  track(k,frame(f,-4.948,13.539,-side),2.914,3);
  track(k,frame(f,.992,16.418),4.446,5);
  track(k,frame(f,-5.943,10.317),3.504,4);
  track(k,frame(f,7.656,13.588,-side),3.563,4);
  for(const s of both) {
    slats(k,frame(l,s*3.083,9.803),4.263,19.595);
    cassette(k,l,s*3.083,3.589);
    cassette(k,l,s*3.083,14.545);
    track(k,frame(l,s*4.073,10.044,-s*side),2.748,3);
  }
  slats(k,frame(l,0,(19.63+end)/2,side),end-19.65,10.409);
  track(k,frame(l,0,23.313),9.597,8);
  track(k,frame(l,0,20.864,Math.PI),9.612,6);
  for(const x of [-8.91,-4.78]) {
    k.box(f,x,2.61,(turn+18.529)/2,1.224,.097,.111,k.m.zinc);
    k.box(f,x,2.592,(turn+18.529)/2,1.159,.024,.078,k.m.opal);
  }
}
