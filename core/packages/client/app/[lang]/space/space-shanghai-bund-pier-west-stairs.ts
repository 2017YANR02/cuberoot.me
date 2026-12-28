import { localFace, panel } from './space-shanghai-block';
import { boarding, lawn, lobby, pairs, type West } from './space-shanghai-bund-pier-west-kit';
import { escalatorVoid, terraceVoid } from './space-shanghai-bund-pier-west-shell';
import type { Vec3 } from './space-state';

function flight(k: West, moving: boolean) {
  const {g,m,lines,strut,railing} = k;
  const base = moving ? lobby : boarding, top = moving ? boarding : lawn;
  const [[x,z0],[end],[,z1]] = moving ? escalatorVoid : terraceVoid;
  const n = moving ? 32 : 26, rise = (top-base)/n, tread = moving ? .318 : .33;
  const centre = (z0+z1)/2, width = (z1-z0)/(moving?2:1);
  const axes = moving ? [centre-width/2,centre+width/2] : [centre];
  const start = x+tread*n;
  for (const z of axes) {
    const w = width-(moving ? .218 : .112);
    for (let i=0;i<n;i++) {
      const y = base+rise*(i+1), u = start-(i+.5)*tread;
      g.box([tread+.004,rise+.06,w],[u,y-rise*.5-.03,z],moving?m.machinery:m.timber);
      g.box([.038,.008,w-.015],[u+tread/2-.022,y+.002,z],moving?m.amber:m.nickel);
      if (moving) {
        for (const j of [-.077,.009,.091]) {
          strut([u+j,y+.002,z-.5*w],[u+j,y+.002,z+.5*w],.012,m.truss,.007);
        }
      }
    }
    if (moving) {
      for (const u of [x-.54,start+.54]) {
        const y=u<x?top:base;
        g.box([1.01,.024,w],[u,y+.009,z],m.truss);
        for (let j=0;j<11;j++) g.box([.886,.006,.031],[u,y+.024,z+(j-5)*.147],m.machinery);
      }
    }
    // The two diagonal stringers have a flush, continuous undersurface.
    const toe=start-.026, low=base-rise-.103, high=top-rise-.142;
    lines(m.satin).quad([toe,low,z-w/2],[toe,low,z+w/2],[x,high,z+w/2],[x,high,z-w/2]);
    for (const side of pairs) {
      const v=z+side*w/2;
      lines(m.truss).quad([toe,low,v],[x,high,v],[x,top-.062,v],[toe,base+.115,v]);
    }
  }
  const edges = moving ? [z0+.09,centre,z1-.09] : [z0+.058,z1-.058];
  for (const z of edges) {
    const a: Vec3=[start,base,z], b: Vec3=[x,top,z];
    if (!moving) {
      railing(a,b,1.022,1.28);
      strut([start,base-.04,z],[x,top-.09,z],.135,m.satin,.388);
      continue;
    }
    const rail = (u: number,y: number): Vec3 => [u,y,z];
    lines(m.clear).quad(rail(start,base+.13),rail(start,base+.981),rail(x,top+.981),rail(x,top+.13));
    strut(rail(start,base+.17),rail(x,top+.17),.092,m.led,.029);
    strut(rail(start,base-.035),rail(x,top-.035),.19,m.satin,.36);
    strut(rail(start,base+.965),rail(x,top+.965),.104,m.nickel,.077);
    strut(rail(start,base+1.023),rail(x,top+1.023),.122,m.rubber,.064);
    for (const sign of pairs) {
      const u = sign===1 ? start : x, y = sign===1 ? base : top;
      g.box([.77,.394,.209],[u+.354*sign,y+.128,z],m.satin);
      lines(m.clear).quad(rail(u,y+.26),rail(u,y+.983),rail(u+sign*.57,y+.983),rail(u+sign*.57,y+.26));
      const curve: Vec3[] = [rail(u,y+1.023)];
      for (let i=0;i<=12;i++) {
        const theta = Math.PI*i/12;
        curve.push(rail(u+sign*(.555+Math.sin(theta)*.359),y+.664+.359*Math.cos(theta)));
      }
      lines(m.rubber).chain(curve,.114,4,false,.071);
      g.box([.068,.048,.113],[u+sign*.74,y+.168,z],m.jade);
    }
  }
  // Guard the exposed sides of the upper floor opening and the cross
  // edge over the foot of the run. Keep the landing itself unobstructed.
  for (const z of [z0-.039,z1+.039]) {
    railing([x,top,z],[end,top,z],1.062);
    strut([x,top-.172,z],[end,top-.172,z],.121,m.satin,.359);
  }
  for (const u of [x-.039,end+.039]) strut([u,top-.172,z0],[u,top-.172,z1],.122,m.satin,.359);
  railing([end+.035,top,z0],[end+.035,top,z1],1.062);
}

function roofHatch(k: West) {
  const {g,m,lines,strut} = k;
  const [[x,a],[end],[,b]] = terraceVoid;
  const v=(a+b)/2, far=x-1.79;
  // A low glazed windbreak surrounds the head of the roof stair. The
  // pitch stops at the landing and leaves an open portal to the west.
  const bays = [[far,2.546],[x,2.546],[-12.48,2.274],[-10.73,1.806],[end+.21,1.35]];
  for (let i=0;i<bays.length;i++) {
    const [u,h]=bays[i];
    strut([u,lawn+h,a-.18],[u,lawn+h,b+.18],.103,m.satin);
    for (const z of [a-.136,b+.136]) {
      strut([u,lawn,z],[u,lawn+h,z],.091,m.satin);
      if (!i) continue;
      const [w,q]=bays[i-1];
      lines(m.skin).quad([w,lawn,z],[w,lawn+q,z],[u,lawn+h,z],[u,lawn,z]);
      strut([w,lawn+q,z],[u,lawn+h,z],.109,m.satin);
      strut([w,lawn+.146,z],[u,lawn+.146,z],.098,m.truss,.182);
    }
    if (i) {
      const [w,q]=bays[i-1];
      lines(m.skin).quad([w,lawn+q,a-.135],[w,lawn+q,b+.135],[u,lawn+h,b+.135],[u,lawn+h,a-.135]);
    }
  }
  const rear = end+.21;
  k.screen([rear,a-.136],[rear,b+.136],lawn,lawn+1.35,m.skin);
  for (const u of [far,rear]) {
    strut([u,lawn+.892,a-.18],[u,lawn+.892,a-.054],.051,m.nickel);
  }
  const f=localFace(far,v,Math.PI/2);
  panel(g,f,[b-a+.44,.32,.13],[0,lawn+2.408,0],m.navy);
  k.lightbox(f,m.led,[0,lawn+2.413,.071],'出口  EXIT',1.193,.167);
  g.box([.056,.071,b-a-.16],[far+.212,lawn+2.428,v],m.led);
}

export function westStairs(k: West) {
  flight(k,true);
  flight(k,false);
  roofHatch(k);
}
