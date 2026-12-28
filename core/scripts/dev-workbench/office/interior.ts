import { board, couch, tea, coffeeBar, bounds, partitions, booths, studios, desks, planted, planters, armchairs } from './layout.ts';
import { box, line, circle, gradient, label, mono, place, random, shade, type Pen } from './drawing.ts';
import { plant, planter } from './botanical.ts';
import { conference, sofa, teaTable, pantry } from './furnish.ts';
import { drawDesk } from './workstation.ts';

const wall = '#424d4b';
const outline = '#293331';
const brass = '#a98b54';
const dark = '#423d32';

function oak(c: Pen, x: number, y: number, w: number, h: number, angle: number, tones: string[], size = 18) {
  const rand = random(x + 3425);
  const n = Math.max(w,h);
  c.save();
  c.beginPath(); c.rect(x,y,w,h); c.clip(); c.translate(x + w/2, y + h/2); c.rotate(angle);
  box(c, -n, -n, 2*n, 2*n, '#bfae91');
  for (let b = -n; b < n; b += size) {
    if (angle === 0 && (b < -h/2-size || b > h/2)) continue;
    for (let a = -n - rand() * 117; a < n; a += 127) {
      if (angle === 0 && (a < -w/2-127 || a > w/2)) continue;
      const base = tones[Math.floor(rand()*tones.length)];
      box(c, a, b, 126.4, size-.55, base);
      line(c, a+2, b+.9, a+125, b+.9, '#fffcea60', .7);
      for (let j = 0; j < 7; j++) {
        const u = a+rand()*74, v = b+2+rand()*(size-4);
        const len = 7 + rand()*42;
        c.beginPath(); c.moveTo(u,v); c.bezierCurveTo(u+len*.32,v+rand()*2-1,u+len*.7,v-1.2,u+len,v+.4);
        c.strokeStyle = rand()>.6 ? '#fffaf341' : '#7d512118'; c.lineWidth = rand()*.42+.38; c.stroke();
      }
    }
  }
  c.restore();
}

function tiles(c: Pen, x: number, y: number, w: number, h: number, terrazzo = false) {
  const rand = random(277);
  box(c,x,y,w,h,'#c7c1b1');
  c.save(); c.beginPath(); c.rect(x,y,w,h); c.clip();
  for (let u=x;u<x+w;u+=42) for (let v=y;v<y+h;v+=42) {
    box(c,u,v,41.2,41.2,rand()>.5?'#e5dfce':'#eae4d5');
    line(c,u+.8,v+.6,u+41,v+.6,'#fffef585',.8);
    if (terrazzo) for (let i=0;i<25;i++) {
      circle(c,u+rand()*42,v+rand()*42,.2+rand()*1.2,['#55666030','#c38e733b','#fffef580','#70685c30'][i%4]);
    }
  }
  c.restore();
}

function rug(c: Pen, x: number, y: number, w: number, h: number, color: string, edge: string, binding = true) {
  c.save();
  shade(c,3,1,1,()=>box(c,x,y,w,h,color,5,edge,.95),'#543c242d');
  c.beginPath(); c.roundRect(x,y,w,h,5); c.clip();
  for (let i=0;i<w+h;i+=3) line(c,x+i,y,x,y+i,'#fffdf330',.9);
  for (let i=0;i<h;i+=2.5) line(c,x,y+i,x+w,y+i,'#55422c0f',.65);
  if (binding) {
    box(c,x+5,y+5,w-10,h-10,'transparent',3,'#fff8e5a0',2);
    c.setLineDash([3,2]); box(c,x+9,y+9,w-18,h-18,'transparent',1,edge,.9);
  }
  c.restore();
}

function roundRug(c: Pen, x: number, y: number, r: number) {
  shade(c,3,0,1,()=>circle(c,x,y,r,'#c4af86','#b29970',1));
  for(let i=2;i<r;i+=2) {
    const border = i>r-16 && i<r-12 || i>r-7;
    circle(c,x,y,i,'transparent',border ? '#8d68497a' : '#ffefcab0',border ? 1.2 : .7);
  }
  for(let i=0;i<64;i++) place(c,x,y,()=>{
    line(c,0,r-12,3,r-7,'#fcf2d3',1.8);
    line(c,3,r-7,6,r-12,'#fcf2d3',1.8);
  },i*Math.PI/32);
}

function glass(c: Pen, a: number, y: number, b: number, panes: number, thickness = 13) {
  const top = y-thickness/2;
  box(c,a,top,b-a,thickness,'#899995',0,outline,1.3);
  box(c,a+3,top+1.5,b-a-6,thickness-3,'#c0d8d5');
  line(c,a+1,top+3,b-1,top+3,'#fcffff',1.8);
  line(c,a+1,y+1,b-1,y+1,'#5a8288',1.2);
  for(let i=0;i<=panes;i++) {
    const x = a + (b-a)/panes*i;
    box(c,x-2.4,top,4.8,thickness,wall,0,outline,.5);
    if (i === panes) break;
    for(let j=0;j<2;j++) line(c,x+11+j*6,top+thickness-2,x+19+j*6,top+2,'#fffffeab',2.4);
  }
}

function daylight(c: Pen, a: number, b: number, y: number, height: number, panes: number) {
  c.save();
  const dx=height*.49;
  c.beginPath();
  for(let i=0;i<panes;i++) {
    const left = a+(b-a)*i/panes+2, right = a+(b-a)*(i+1)/panes-2;
    c.moveTo(left,y); c.lineTo(right,y); c.lineTo(right+dx,y+height); c.lineTo(left+dx,y+height); c.closePath();
  }
  c.clip();
  box(c,a,y,b-a+dx,height,gradient(c,y,height,'#fff9db81','#fff8dc42','#fff6e000'));
  c.restore();
}

function block(c: Pen, x: number, y: number, w: number, h: number) {
  box(c,x,y,w,h,wall,0,outline,1.8);
  line(c,x+1,y+1,x+w-1,y+1,'#87928c',1.3);
  line(c,x+1,y+1,x+1,y+h-1,'#87928c',1.3);
}

function doorway(c: Pen, x: number, y: number, length: number, right = false) {
  c.save(); c.translate(x,y);
  c.scale(right?-1:1,right?1:-1);
  line(c,0,0,length,0,'#746c598c',1.7);
  line(c,0,3,length,3,'#fffcf3ca',1);
  c.save();
  c.beginPath(); c.arc(0,0,length,0,Math.PI/2); c.setLineDash([4,3]);
  c.strokeStyle = '#5e534888'; c.lineWidth = 1.12; c.stroke(); c.restore();
  shade(c,2,2,3,()=>box(c,-2.6,-4,5.2,length+4,'#e3ede7',.8,'#3b514b',1.5));
  box(c,-3.3,0,6.6,7,wall); box(c,-3.1,length-3,6.2,4,wall);
  line(c,-5,length-10,5,length-10,outline,2.4);
  line(c,5,length-11,5,length-20,brass,2);
  c.restore();
}

function casework(c: Pen, x: number, y: number, n: number, angle: number) {
  place(c,x,y,()=>{
    shade(c,4,2,3,()=>box(c,0,0,n,24,'#a8865c',2,'#6f573e',1.5));
    box(c,1.8,1.8,n-3.6,20,'#735943',.8);
    const rand=random(n);
    for(let a=4;a<n-7;) {
      const w = rand()*4+2;
      const k = Math.floor(5*rand());
      const h = 11+rand()*7;
      box(c,a,21-h,w,h,['#7a9189','#c17e56','#f3ddae','#c6b985','#445861'][k],.4,dark,.55);
      line(c,a+.7,21-h+3,a+w-.6,21-h+3,'#f7e4be',.9);
      if(rand()>.91) a+=5;
      a+=w+.55;
    }
    for(let a=42;a<n-26;a+=42) box(c,a,1,2.8,21,'#e3bc87',.4,dark,.6);
    line(c,2,1,n-2,1,'#fbd7a8',1);
  },angle);
}

function loungeChair(c: Pen, x: number, y: number, angle: number) {
  place(c,x,y,()=>{
    shade(c,7,4,5,()=>box(c,-29,-28,58,56,'#b4673d',17,'#76422c',1.4));
    box(c,-21,-16,42,41,gradient(c,-15,40,'#ad6034','#d8864e','#e8a46e'),9,'#874722',1);
    for (const u of [-28,18]) box(c,u,-16,10,37,gradient(c,-16,37,'#efb882','#c77b47'),5,'#8c552c',.8);
    box(c,-24,-27,48,15,gradient(c,-27,15,'#f3b984','#ce814a'),7,'#a35d36',1);
    place(c,-8,-7,()=>{box(c,-10,-8,20,16,'#ebe3c6',3,'#7b5e43',1);for (let i=-6;i<=6;i+=4)line(c,i,-6,i,6,'#668479',1.8);},.3);
  },angle);
}

function stools(c: Pen, x: number, y: number, seed: number) {
  for(const dx of [-48,48]) place(c,x+dx,y,()=>{
    shade(c,4,3,3,()=>circle(c,0,0,15,'#ad774b','#725032',1.5));
    circle(c,0,-1,13,'#ecd1a0','#976d48',1);
    circle(c,0,-1,10,seed?'#77968b':'#da875c','#6b6256',.85);
    line(c,-5,-7,4,-7,'#ffffff66',1.3);
  });
  shade(c,5,3,5,()=>circle(c,x,y,32,'#c0ad86','#615443',1.4));
  circle(c,x,y-2,31,'#faf6e6','#a49579',.9);
  for(const dx of [-1,1]) {
    circle(c,x+dx*15,y-dx*9,7,'#dfd3bc','#847963',.8);
    circle(c,x+dx*15,y-dx*9,4.2,'#74482c','#fffefa',1.7);
  }
  if(seed) plant(c,x+4,y+13,10,14);
  else place(c,x+1,y-9,()=>{
    box(c,-5,-10,11,20,'#273936',2,'#171e1a',.7);
    box(c,-4,-8,9,15,'#80b1ad',1); line(c,-2,-5,2,-5,'#d6ede9',1);
  },.3);
}

function architecture(c: Pen) {
  for(const {x,y,w,h} of partitions) block(c,x,y,w,h);
  block(c,26,26,1388,16);
  block(c,26,26,16,784);
  block(c,1398,26,16,784);
  block(c,26,794,636,16); block(c,778,794,636,16);
  for (const x of studios) {
    glass(c,x-153,34,x+153,5,16);
    glass(c,x-198,442,x-75,2,12);
    glass(c,x+75,442,x+198,2,12);
    doorway(c,x-54,442,80);
  }
  doorway(c,412,564,76,true);
  c.save(); c.translate(2092,0); c.scale(-1,1); doorway(c,1046,564,76,true); c.restore();
  glass(c,70,564,294,4,12); glass(c,1162,564,1370,3,12);
  glass(c,103,802,388,5,16);
  glass(c,509,802,618,2,16); glass(c,822,802,931,2,16);
  glass(c,1037,802,1300,4,16);
  for (const k of [34,1406]) place(c,k,0,()=>{
    glass(c,119,0,347,3,16); glass(c,472,0,536,1,16);
    glass(c,610,0,739,2,16);
  },Math.PI/2);
  // Twin rails of the sliding glass entrance.
  box(c,662,794,116,16,'#d1cdc0',0,'#555547',.8);
  for (let i=0;i<4;i++) line(c,662,796+i*3,778,796+i*3,'#858679',.9);
  for (const x of [662,746]) glass(c,x,801,x+32,1,7);
}

function dimensions(c: Pen) {
  const ink = '#74827c', guide = '#89978e9c';
  for (const x of [34,491,949,1406]) {
    line(c,x,6,x,23,guide,.9); line(c,x-4,18,x+4,10,ink,1.25);
  }
  for (const x of studios) {
    line(c,x-228,14,x-32,14,guide,.9);
    line(c,x+32,14,x+228,14,guide,.9);
    label(c,'6 350',x,14,12,ink,550,60,'center',mono);
  }
  for (const y of [34,442,564,802]) {
    line(c,6,y,23,y,guide,.9);
    line(c,10,y+4,18,y-4,ink,1.25);
  }
  for(const [from,to,s] of [[34,442,'5 670'], [442,564,'1 690'], [564,802,'3 310']] as const) {
    const mid=(from+to)/2;
    line(c,14,from,14,mid-29,guide,.9); line(c,14,mid+29,14,to,guide,.9);
    place(c,14,mid,()=>label(c,s,0,0,12,ink,550,60,'center',mono),-Math.PI/2);
  }
  // North arrow and survey marks.
  place(c,1429,66,()=>{
    label(c,'N',0,-22,12,ink,650,60,'center',mono);
    c.beginPath(); c.moveTo(0,-12); c.lineTo(-7,10); c.lineTo(0,6); c.lineTo(7,10); c.closePath();
    c.strokeStyle=ink; c.stroke(); c.beginPath(); c.moveTo(0,-12); c.lineTo(-7,10); c.lineTo(0,6); c.fillStyle=ink; c.fill();
  });
  for (let i=0;i<4;i++) box(c,1193+i*36,819,36,4,i%2 ? '#fafbf7':ink,0,ink,1);
  label(c,'0',1183,822,11,ink,600,20,'center',mono); label(c,'2 m',1358,822,11,ink,600,50,'center',mono);
}

/** Painted once per resolution, then composited with live people, screens and nameplates. */
export function drawInterior(c: Pen) {
  c.save();
  c.lineCap='butt'; c.lineJoin='round';
  dimensions(c);
  shade(c,18,6,9,()=>box(c,26,26,1388,784,'#cbc5af',3),'#42402b38');
  const { x,y,w,h }=bounds;
  oak(c,x,y,w,h,0,['#edd9b9','#efdfc3','#efdab9','#ecd4b3','#f1e3c7'],16);
  tiles(c,975,567,423,226,true);
  oak(c,42,447,1356,112,0,['#d8b891','#e7c69d','#e4c59b','#dfbb8b','#dfc199'],14);
  // Woven floor runners give each team a distinct, restrained colour.
  const felt = [['#b3c7b4','#799c8d'], ['#dcc0a5','#b48768'], ['#b1c4cc','#7594a2']];
  for (const [i,x] of studios.entries()) {
    const [color, trim] = felt[i];
    for(const side of [-1,1]) rug(c,x+112*side-81,94,162,299,color,trim);
    const center = x + (i===1?-1:1)*3;
    line(c,center-14,88,center+14,88,trim,1.5);
  }
  rug(c,72,587,305,187,'#9dafa7','#66847c');
  rug(c,502,592,178,170,'#ddc3a2','#b79c7c');
  roundRug(c,859,687,94);
  rug(c,673,744,94,46,'#698078','#4c6558',false);
  for(let k=680;k<765;k+=5) line(c,k,748,k,786,'#83968c',1.55);
  // Recessed shadows along wall and mullion edges.
  c.save();
  c.beginPath(); c.rect(x,y,w,h); c.clip();
  for(const {x,y,w,h} of [...partitions,{x:27,y:28,w:1386,h:14},{x:28,y:28,w:14,h:776}])
    shade(c,12,7,7,()=>box(c,x,y,w,h,wall),'#52463252');
  for(const cx of studios) daylight(c,cx-153,cx+153,42,170,5);
  place(c,42,0,()=>{ c.scale(-1,1); place(c,0,0,()=>daylight(c,119,347,0,156,3),Math.PI/2); });
  c.restore();
  casework(c,46,722,139,-Math.PI/2);
  place(c,board.x-board.w/2,board.y-board.h/2,conference);
  place(c,couch.x,couch.y,sofa); place(c,tea.x,tea.y,teaTable);
  armchairs.forEach(({x,y,a})=>loungeChair(c,x,y,a));
  shade(c,5,3,5,()=>circle(c,820,714,29,'#c58b56','#785435',1.5));
  circle(c,820,712,28,'#e2b584','#b2794e',1);
  circle(c,832,706,7,'#ede5d0','#9c805f',1); circle(c,832,706,4,'#885736','#fffbee',1.7);
  plant(c,810,718,13,2);
  place(c,coffeeBar.x,coffeeBar.y,pantry);
  booths.forEach(({x,y},i)=>stools(c,x,y,i));
  for(const [i,{x,y,w,h}] of planters.entries()) planter(c,x,y,w,h,i*11+2);
  for(const [x,y,r,seed] of planted) plant(c,x,y,r,seed);
  for (const [i,desk] of desks.entries()) drawDesk(c,desk,i);
  architecture(c);
  c.restore();
}
