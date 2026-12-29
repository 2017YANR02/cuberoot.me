import * as THREE from 'three';
import { blue, ink, orange, steel, white, type Structure } from './track-structures';

// Twenty-seven boards and the narrow reflector strips fit in the existing
// six atlas rows below the gantries. Stationing is measured from z=0.
const finish = 12000, splits = [400,1000];
const boards = [
  splits[0], ...Array.from({length:finish/500-1},(_,i)=>(i+1)*500),
  ...[300,200,100].map(m=>finish-m),
].map(m=>{
  const countdown=finish-m<500, timed=splits.includes(m);
  const major=timed || m%1000===0;
  const label=countdown ? (finish-m)+' m' : m<500 ? m+' m' : (m/1000)+' km';
  return {m,countdown,major,flag:countdown || timed,label,
    height:timed ? 2.12 : major || countdown ? 1.82 : 1.18};
});
const cell = (i: number) => [400*(i%5),256+128*Math.floor(i/5)];
const [stripX,stripY] = cell(boards.length);
const pylonX = stripX + 3*64;

function signMap() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.fillStyle = '#132034';
  c.fillRect(0,0,canvas.width,canvas.height);
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  for (const y of [64,192]) {
    c.save();
    c.translate(1024,y);
    c.fillStyle = '#f4f6f3';
    c.font = 'italic 900 96px Arial, sans-serif';
    c.fillText(y===64 ? 'CubeRoot' : '12 km',0,4,430);
    for (const side of [-1,1]) {
      c.save();
      c.scale(side,1);
      c.transform(1,0,.32,1,0,0);
      c.fillStyle = y===64 ? '#0871bd' : '#ef6723';
      c.fillRect(340,-56,653,112);
      for (let i=0;i<3;i++) {
        c.fillStyle = ['#47c6ed','#ef6723','#e6edf2'][i];
        c.fillRect(260+25*i,-56,16,112);
      }
      for (let i=0;i<16;i++) for (let j=0;j<4;j++) {
        c.fillStyle = (i+j)%2 ? '#e4e7e4' : '#182332';
        c.fillRect(930-28*i,-56+28*j,28.5,28.5);
      }
      c.restore();
    }
    c.restore();
  }
  boards.forEach(({m,countdown,major,flag,label},i) => {
    const [x,y] = cell(i);
    c.fillStyle = countdown ? '#182332' : major ? '#0767b2' : '#243b54';
    c.fillRect(x+3,y+3,394,122);
    c.fillStyle = m<finish-1000 ? '#4bc2f2' : '#ff8027';
    c.fillRect(x+5,y+4,flag ? 71 : 20,120);
    if (flag) {
      // Flag on the two timed splits and countdown to the finish line.
      for (let u=0;u<2;u++) for (let v=0;v<4;v++) {
        c.fillStyle = (u+v)%2 ? '#e4e7e4' : '#182332';
        c.fillRect(x+13+u*27,y+10+v*27,27,27);
      }
    }
    c.fillStyle = '#f3f5f1';
    c.font = '900 106px Arial, sans-serif';
    c.fillText(label,x+(flag ? 232 : 210),y+69,298);
  });
  for (let i=0;i<3;i++) {
    const x=stripX+i*64;
    c.fillStyle = '#182332';
    c.fillRect(x,stripY,64,128);
    c.fillStyle = i===2 ? '#ff8027' : '#f3f5f1';
    c.fillRect(x+7,stripY+12,50,42);
    if (i) {
      c.fillStyle = i===2 ? '#f3f5f1' : '#4bc2f2';
      c.fillRect(x+7,stripY+69,50,17);
    }
  }
  // The spare strip in the same atlas row covers a rigid distance pylon.
  c.save();
  c.translate(pylonX,stripY);
  c.fillStyle = '#182332';
  c.fillRect(0,0,64,128);
  c.fillStyle = '#0767b2';
  c.fillRect(7,7,50,78);
  c.fillStyle = '#f3f5f1';
  c.fillRect(7,7,50,5);
  for (const y of [25,48]) {
    c.beginPath();
    c.moveTo(7,y+10);
    c.lineTo(32,y);
    c.lineTo(57,y+10);
    c.lineTo(57,y+20);
    c.lineTo(32,y+10);
    c.lineTo(7,y+20);
    c.fill();
  }
  c.fillRect(7,90,50,3);
  c.restore();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function markers(s: Structure, start: number, end: number) {
  const points: number[] = [], uvs: number[] = [], index: number[] = [];
  function plate(x: number, y: number, z: number, w: number, h: number,
                 u: number, v: number, width: number) {
    const i = points.length / 3;
    for (const row of [1,0]) for (const col of [0,1]) {
      points.push(x+w*(col-.5), y+h*(.5-row), z);
      uvs.push((u+5+col*(width-10))/2048, 1-(v+5+row*118)/1024);
    }
    index.push(i,i+1,i+2, i+2,i+1,i+3);
  }
  plate(0,7.97,start+1.054,34.77,1.76,0,0,2048);
  plate(0,7.97,end+1.054,34.77,1.76,0,128,2048);
  boards.forEach(({m,height:h},i) => {
    const [u,v] = cell(i);
    const w=h*3.31, y=1.79+h*.83, z=-m;
    for (const side of [-1,1]) {
      const x=side*(16.76+w/2);
      for (const dx of [-1,1]) s.box(x+dx*w*.29,y/2,z-.14,.16,y,.17,steel);
      s.box(x,y,z,w+.13,h+.12,.16,ink);
      plate(x,y,z+.09,w,h,u,v,400);
    }
  });
  // Fixed 50 m cadence, with taller blades alternating across the track.
  // Their reflective faces share the sign mesh instead of extra 3D boxes.
  for (const side of [-1,1]) {
    for (let z=75;z>-12100;z-=50) {
      const tall=z < -100 && z > end && (z+25*side)%100===0;
      // Move one tall blade every 250 m onto the salt. Opposite sides
      // alternate naturally. Keep the launch and braking zones unchanged.
      if (tall && z < -500 && z > end+500 && (-z-125)%250===0) {
        const x=side*20.8;
        s.box(x,2.89,z,1.24,5.82,.46,ink);
        plate(x,2.9,z+.24,1.21,5.77,pylonX,stripY,64);
        continue;
      }
      const w=tall ? .31 : .15, h=tall ? 1.25 : .57;
      const x=side*16.38, y=1.15+h/2;
      const strip=z<=end+500 ? 2 : tall ? 1 : 0;
      s.box(x,y,z,w,h,.15,ink);
      plate(x,y,z+.08,w*.98,h,stripX+64*strip,stripY,64);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs,2));
  g.setIndex(index);
  const panels = new THREE.Mesh(g, new THREE.MeshBasicMaterial({map:signMap(),
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
  panels.name = 'Split boards, timing banners and reflectors';
  return panels;
}

// Fixed references at three depths. Floodlights edge the acceleration and
// finish zones, instrument huts and aerials sit farther out on the salt.
function floodlights(s: Structure, side: number, z: number) {
  const x=side*23, h=12.4;
  s.box(x,.63,z,1.02,1.29,1.02,ink);
  s.box(x,h/2,z,.31,h,.31,steel);
  s.box(x,h,z,.39,1.59,3.52,ink,side*.34);
  for (const row of [-1,1]) for (const col of [-1,0,1]) {
    const y=row*.375;
    s.box(x-side*(.22+y*.33),h+y-.08,z+col*1.12,.11,.63,1.01,white,side*.34);
  }
}

function station(s: Structure, x: number, z: number, height: number) {
  const side=Math.sign(x);
  s.box(x,.21,z,6.6,.46,10.8,ink);
  s.box(x,1.65,z,5.73,2.5,9.87,white);
  s.box(x,1.59,z+5,1.38,2.32,.16,ink);
  s.box(x,1.58,z+5.08,1.16,2.19,.08,steel);
  s.box(x,.12,z+5.57,1.8,.28,.63,steel);
  s.box(x,3.59,z,5.69,1.42,9.83,ink);
  s.box(x,4.39,z,6.59,.24,10.74,ink);
  s.box(x,4.6,z,6.67,.21,10.81,blue);
  for (const dz of [-4.89,0,4.89]) s.box(x-2.85*side,3.58,z+dz,.15,1.41,.14,steel);
  // A tapered lattice tower with banded upper sections and radio panels.
  const centre=x+side*6;
  for (let j=0;j<5;j++) {
    const y=j*height/5, top=(j+1)*height/5;
    const width=1.43-j*.22, next=width-.22, color=j%2 ? white : orange;
    s.beam([centre,y,z-width*1.6],[centre,top,z-next*1.6],.19,color);
    s.beam([centre-width,y,z],[centre+next,top,z],.09,steel);
    for (const sign of [-1,1]) {
      const a=centre+sign*width, b=centre+sign*next;
      s.beam([a,y,z],[b,top,z],.19,color);
      s.beam([a,y,z],[centre,top,z-next*1.6],.103,steel);
    }
    s.box(centre,top,z,2*width-.2,.13,.24,color);
  }
  s.box(centre,height+.83,z,.15,1.8,.15,ink);
  s.box(centre,height+1.76,z,.25,.26,.25,orange);
  s.box(centre,height-2.1,z,2.9,.15,.32,ink);
  for (const dx of [-1.32,1.32]) s.box(centre+dx,height-2.1,z,.39,2.34,.52,white);
}

function trackside(s: Structure) {
  for (const side of [-1,1]) {
    for (const m of [136,216,296,376,952,11648,11748,11848]) {
      floodlights(s,side,-m);
    }
  }
  for (const [x,m,height] of [[-39,552,18],[58,1820,26],[-67,3490,22],[41,5860,29],
      [-52,7630,19],[66,9470,24],[-36,11120,22]]) {
    station(s,x,-m,height);
  }
  // Solar-powered sensor posts between the radio stations. The panels
  // keep the same aspect to the sun on either side of the straight.
  for (const [x,m] of [[-24,1310],[28,2680],[-27,4130],[23,4780],[-31,5320],
      [-25,6710],[29,8340],[-23,9020],[26,10210],[-27,10840]]) {
    s.box(x,.82,-m,1.17,1.68,1.28,steel);
    s.box(x,3.73,-m,.21,7.5,.21,ink);
    s.box(x,4.2,.89-m,2.82,.14,1.77,white,.48);
    s.box(x-.06,4.31,.89-m,2.66,.13,1.62,ink,.48);
    s.box(x,7.37,-m,2.14,.16,.16,steel);
    for (const dx of [-.91,.91]) s.box(x+dx,7.63,-m,.28,.46,.31,white);
  }
}

export function instruments(s: Structure) {
  trackside(s);
  for (const side of [-1,1]) {
    // Opposed photocells sit on the inner cap at the actual timing planes.
    for (const m of [0,...splits,finish]) {
      const cellX=side*16.37;
      s.box(cellX,1.27,-m,.32,.25,.51,white);
      s.box(cellX-side*.17,1.26,-m,.052,.2,.31,ink);
      s.box(cellX,1.35,-m+.26,.19,.081,.025,orange);
      const x=side*17.4, dz=6-m;
      s.box(x,1.95,dz,.49,.41,.59,white);
      s.box(x,1.91,dz+.31,.36,.27,.085,ink);
      s.box(x-side*.27,1.94,dz,.09,.24,.4,orange);
      for (const step of [-1,1]) s.beam([x,1.86,dz],[x+.48*step,0,dz+.48],.075,steel);
      s.beam([x,1.86,dz],[x,0,dz-.65],.075,steel);
    }
  }
}
