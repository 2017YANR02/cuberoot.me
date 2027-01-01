import { DoubleSide } from 'three';
import { courtLevel } from './space-shanghai-huabin-garden-paths';
import {
  courtApronLevel, lipHeight, lipScale, matBase, matHeight, matTop, type SlideRun,
} from './space-shanghai-huabin-garden-play-plan';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

export function playColours(p:Plot) {
  p.paint('red',0xc73634,.09,.46,.024).side=DoubleSide;
  p.paint('blue',0x3779a0,.28,.54,.026);
}

// Taper the exposed edge of the mat into the stone border. The higher
// apron on the pavilion side hides the lower part of the bevel.
export function playMat(p:Plot) {
  const inner=matTop.map(([x,z]):Vec3=>[x,matHeight,z]);
  const outer=matBase.map(([x,z]):Vec3=>[x,courtApronLevel,z]);
  p.quad('mat',inner[0],inner[3],inner[2],inner[1]);
  for(let i=0;i<4;i++) {
    const j=(i+1)%4;
    p.quad('mat',inner[i],inner[j],outer[j],outer[i]);
  }
}

// Shape both sides of the moulded chute. Every section shares its tip
// position and tangent with the floor and the support beneath it.
export function chute(p:Plot,{stations,half,length}:SlideRun) {
  const profile=[
    [-1,.179],[-.97,.219],[-.867,lipHeight],[-.794,.186],[-.735,.045],[-.647,.009],
    [-.51,0],[.51,0],[.647,.009],[.735,.045],[.794,.186],[.867,lipHeight],[.97,.219],[1,.179],
  ];
  const n=stations.length-1,m=profile.length-1;
  const vertex=(i:number,j:number,under=false):Vec3=>{
    const [s,h]=profile[j], {at,top}=stations[i];
    const [x,z]=at(0,s*half);
    return [x,courtLevel+top+h*lipScale(i/n)-(under ? .047 : 0),z];
  };
  for(const bottom of [false,true]) {
    p.patch('red',m,n,(u,v)=>vertex(Math.round(v*n),Math.round((bottom ? 1-u : u)*m),bottom),
      (u,v)=>[u*half*2,v*length]);
    const k=bottom ? m : 0;
    for(let i=1;i<=n;i++)
      p.quad('red',vertex(i-1,k),vertex(i,k),vertex(i,k,true),vertex(i-1,k,true));
    const end=bottom ? n : 0;
    for(let j=1;j<=m;j++)
      p.quad('red',vertex(end,j-1),vertex(end,j),vertex(end,j,true),vertex(end,j-1,true));
  }
  const {at,top,yaw}=stations[n-1];
  const [x,z]=at(0,0);
  p.box('blue',x,courtLevel+top-.074,z,.137,.071,half*1.64,yaw);
  for(const side of [-1,1]) {
    const [u,v]=at(0,side*.499*half);
    p.pole('blue',u,v,courtLevel+.008,courtLevel+top-.089,.094,6);
    p.pole('blue',u,v,courtLevel+.009,courtLevel+.041,.164,6);
  }
}
