import * as THREE from 'three';
import { front, localFace, type Face, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { both, pi, seq, type Gallery } from './space-shanghai-north-shipping-gallery-kit';

// Interpret the network displays as a relief and filaments. No screen grabs
// or copied video frames are needed, and the points remain sharp at night.
export function network(room: Gallery) {
  const { m, box, text, light } = room;
  for (const s of both) {
    const a:Point=[s*5.65,14.598], b:Point=[s*9.95,8.55];
    const f=s===1?front(a,b):front(b,a);
    box(m.ink,[0,1.963,.079],[6.864,2.831,.121],f);
    box(m.sea,[0,1.963,.149],[6.772,2.749,.021],f);
    box(m.abyss,[0,1.962,.167],[6.763,2.724,.017],f);
    text(m.white,f,s>0?'COSCO SHIPPING':'SHANGHAI',[0,3.548,.062],s>0?3.177:2.015,.197);
    for (const x of [-2.4,-.86,.86,2.4]) light(f(x,2.328,.373),.236);
    if (s>0) chart(room,f);
    else terminal(room,f);
  }

  // Four recessed touchscreens set into a ridged, container-blue surround.
  const wall=localFace(-6.184,4.201,0);
  box(m.blue,[0,1.712,.038],[6.561,2.72,.132],wall);
  for (const j of seq(39)) {
    const x=(j-19)*.165;
    box(m.blue,[x,1.714,.109],[.089,2.63,.064],wall);
  }
  for (const x of [-2.316,-.772,.772,2.316]) {
    box(m.gun,[x,1.677,.178],[1.358,1.02,.103],wall);
    box(m.ink,[x,1.681,.245],[1.299,.923,.046],wall);
    box(m.abyss,[x,1.715,.273],[1.212,.786,.017],wall);
    for (const j of seq(9)) {
      const w=.073, h=.068+.216*(.5+.5*Math.sin(2.03*j+1.175*x));
      const a=x-.482+.117*j;
      box(j===4?m.white:m.line,[a,1.434+.5*h,.289],[w,h,.016],wall);
      box(m.sea,[a,1.394,.289],[w,.018,.016],wall);
    }
    for (let j=0;j<3;j++) {
      const w=1.011-.273*j;
      box(j===0?m.line:m.cloud,[x-.513+w/2,2.009-.049*j,.287],[w,.021,.011],wall);
    }
    box(m.line,[x,.522,.148],[1.24,.033,.023],wall);
    light(wall(x,1.815,.433),.223);
  }
  const opposite=localFace(5.174,4.21,0);
  box(m.tile,[0,1.829,.016],[9.199,3.619,.043],opposite);
  box(m.blue,[0,1.822,.067],[7.937,1.934,.083],opposite);
  text(m.white,opposite,'COSCO SHIPPING',[0,1.908,.122],5.315,.411);
  for (const j of seq(3)) {
    const y=1.286+.087*j;
    const wave = seq(41).map(i=>opposite((i-20)*.178,y+.059*Math.sin(.433*i+.46*j),.138));
    (j===1?m.line:m.cloud).chain(wave,.026,4);
  }
}

function filament(m: Members, f: Face, path: Point[], width: number, depth: number) {
  const vertices = path.map(([x,y],i)=>{
    const [a,b]=path[Math.max(0,i-1)], [p,q]=path[Math.min(path.length-1,i+1)];
    const scale=.5*width/Math.hypot(p-a,q-b);
    const dx=(q-b)*scale, dy=(a-p)*scale;
    return [f(x+dx,y+dy,depth),f(x-dx,y-dy,depth)];
  });
  for(const i of seq(vertices.length-1)) {
    const [a,b]=vertices[i], [c,d]=vertices[i+1];
    m.quad(a,c,d,b);
  }
}

function chart({m, box}: Gallery, f: Face) {
  for(const k of seq(19)) box(m.sea,[(k-9)*.348,1.952,.18],[.006,2.426,.006],f);
  for(const k of seq(7)) box(m.sea,[0,1.952+(k-3)*.346,.18],[6.33,.006,.006],f);
  // Coarse continental shapes in one continuous ocean, without borders.
  const outlines: Point[][] = [
    [[-3.114,2.68],[-2.3,2.994],[-2.103,2.751],[-1.877,2.907],[-1.394,2.711],[-1.932,2.335],
      [-2.072,2.018],[-2.29,2.088],[-2.129,1.836],[-1.971,1.758],[-2.165,1.773],[-2.551,2.109],
      [-2.777,2.519],[-3.008,2.517]],
    [[-2.012,1.779],[-1.681,1.754],[-1.485,1.606],[-1.238,1.541],[-1.452,1.18],
      [-1.627,1.149],[-1.725,.808],[-1.867,1.006],[-1.846,1.311],[-2.107,1.529]],
    [[-.651,2.092],[-.251,2.175],[.102,2.032],[.398,1.724],[.639,1.771],[.368,1.58],[.238,1.283],[.028,1.112],
      [-.196,1.125],[-.281,1.556],[-.425,1.633],[-.764,1.646],[-.868,1.854]],
    [[-.725,2.249],[-.521,2.442],[-.263,2.503],[-.376,2.685],[-.097,2.874],[.16,2.703],[.801,2.952],
      [1.105,2.889],[1.462,3.066],[1.575,2.923],[2.854,2.972],[2.937,2.786],[2.419,2.722],[2.084,2.51],
      [2.273,2.39],[2.015,2.227],[1.865,2.405],[1.711,2.048],[1.397,1.975],[1.69,1.711],[1.503,1.57],
      [1.178,1.974],[.895,1.687],[.664,2.059],[.388,1.886],[.202,2.138],[-.171,2.297],[-.365,2.172]],
    [[1.783,1.355],[2.06,1.471],[2.228,1.403],[2.314,1.528],[2.545,1.241],[2.357,1.025],[2.17,1.143],[1.839,1.047]],
    [[-1.723,3.063],[-1.148,3.212],[-1.011,3.089],[-1.33,2.786]],
  ];
  for (const shape of outlines) {
    const points=shape.map(([x,y])=>new THREE.Vector2(x,y));
    for (const [a,b,c] of THREE.ShapeUtils.triangulateShape(points,[])) {
      const on=(i:number)=>f(shape[i][0],shape[i][1],.197);
      m.dawn.triangle(on(a),on(b),on(c));
    }
  }
  const nodes: Point[] = [[1.748,2.105],[1.404,1.641],[.152,1.984],[-.578,2.442],[-2.694,2.237],
    [-1.851,2.28],[-1.552,1.406],[2.488,1.123],[.02,1.041],[.672,1.93],[2.105,2.259]];
  const links = [[0,1,-.15],[1,2,-.213],[2,3,-.264],[1,9,-.097],[1,7,-.286],
    [1,8,-.369],[8,6,-.19],[6,5,-.326],[5,3,.347],[3,4,.467],[0,10,.173],[10,7,.299]];
  for (const [i,j,h] of links) {
    const [x,y]=nodes[i], [u,v]=nodes[j];
    filament(m.line,f,seq(16).map(k=>{
      const a=k/15;
      return [x+(u-x)*a,y+(v-y)*a+4*a*(1-a)*h];
    }),.019,.225);
  }
  for(const [i,[x,y]]of nodes.entries()) {
    const r=i===0?.126:.064;
    const ring:Point[]=seq(17).map(j=>[x+r*Math.cos(pi*j/8),y+r*Math.sin(pi*j/8)]);
    filament(i?m.white:m.gold,f,ring,.017,.242);
    box(i?m.white:m.gold,[x,y,.246],[.049,.049,.016],f);
  }
}

function terminal({m,box}: Gallery,f:Face) {
  // A backlit section through a contemporary boxship and quay cranes.
  box(m.sea,[0,1.233,.178],[6.729,1.239,.008],f);
  const point=(x:number,y:number)=>f(x,y,.202);
  m.ink.quad(point(-2.749,1.976),point(-2.461,1.53),point(2.084,1.53),point(2.741,1.97));
  box(m.red,[-.177,1.536,.21],[4.585,.071,.018],f);
  for(const x of [-2.38,-1.167,.279,1.76]) {
    for (const j of both) {
      m.line.strut(f(x+j*.319,1.984,.194),f(x+j*.061,2.752,.194),.031,4);
      m.cloud.strut(f(x+j*.073,3.124,.194),f(x+j*.533,2.712,.194),.013,4);
    }
    box(m.line,[x,2.93,.194],[.048,.424,.031],f);
    box(m.line,[x+.133,2.741,.194],[1.445,.044,.027],f);
  }
  for(const k of seq(17)) {
    const x=(k-8)*.284;
    if (k===3 || k===4) continue;
    for(const j of seq(k%4===2?2:3)) {
      const mat = [m.blue,m.teal,m.cloud,m.gold][(k*5+j*7)%4];
      box(mat,[x,2.049+j*.138,.229],[.27,.127,.022],f);
    }
  }
  box(m.cloud,[-1.278,2.269,.232],[.336,.65,.029],f);
  box(m.white,[-1.278,2.608,.235],[.554,.084,.042],f);
  for (const j of seq(5)) box(m.ink,[-1.278+(j-2)*.091,2.611,.262],[.065,.044,.014],f);
  for (const i of seq(7)) filament(i%3===0?m.line:m.dawn,f,seq(44).map(j=>[
    (j-21.5)*.145,.731+i*.104+.045*Math.sin(.449*j+.94*i),
  ]),.012,.245);
}
