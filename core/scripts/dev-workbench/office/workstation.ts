import type { Desk } from './layout.ts';
import type { WorkState } from './contract.ts';
import { box, circle, gradient, line, place, random, shade, type Pen } from './drawing.ts';
import { plant } from './botanical.ts';

const ink = '#393630';
const graphite = '#283438';
const white = '#faf7ea';

function pencil(c: Pen, x:number, y:number, a:number) {
  place(c,x,y,()=>{
    box(c,-1,-10,2,18,'#d38736',.4,'#73432a',.55);
    box(c,-1,-11,2,2,'#a2593c');
    c.beginPath(); c.moveTo(-1,8); c.lineTo(0,11); c.lineTo(1,8); c.fillStyle=ink; c.fill();
  },a);
}

function notebook(c: Pen, seed:number) {
  box(c,-11,-13,22,29,['#c7734d','#57716f','#816852'][seed%3],1,ink,.8);
  box(c,-9,-13,20,27,white,1,'#a38e74',.6);
  for (let i=-9;i<12;i+=3) {
    line(c,-12,i,-7,i,'#6a6259',1.1);
    line(c,-5,i,7-(i%5),i,'#bfb6a0',.65);
  }
  box(c,-5,-10,11,2,'#c28457');
  pencil(c,12,3,.29);
}

function tablet(c:Pen,seed:number) {
  box(c,-11,-15,22,31,graphite,2.5,ink,1.2);
  box(c,-9,-13,18,26,seed%2?'#cfddca':'#f8d397',1);
  box(c,-7,-11,14,8,'#709298');
  for (let y=0;y<9;y+=3) line(c,-6,y,y%2?3:6,y,'#6a7878',1);
  circle(c,0,14,.6,white);
  line(c,15,-11,15,12,'#5f584d',2.9);
  line(c,15,-11,15,11,white,1.9);
}

function coffee(c:Pen,seed:number) {
  circle(c,0,0,9.2,'#66524155');
  circle(c,1,1,7,'#5a382d6e');
  const glaze = ['#fff9eb','#729894','#df9a4d'][seed%3];
  circle(c,7,0,2.1,'transparent',ink,2.7); circle(c,7,0,2.1,'transparent',glaze,1.65);
  circle(c,0,0,6.6,glaze,ink,.9);
  circle(c,0,0,5,'#6f412a','#fff5df',1.2);
  if(seed%2) {circle(c,0,0,3.6,'#b88151');circle(c,-.7,-.7,2.3,'#f6d6a2');}
  line(c,-2,-3,1,-3,'#fffed8',.7);
}

function lamp(c:Pen,side:number) {
  const x=side*59;
  circle(c,x,-56,8,'#b5ac97',ink,1);
  circle(c,x,-56,5,'#606562',ink,.8);
  line(c,x,-56,x-side*18,-49,ink,4);
  line(c,x,-56,x-side*18,-49,'#9a9c8e',1.4);
  circle(c,x,-56,3,'#cfc6af',ink,.8);
  place(c,x-side*17,-46,()=>{
    box(c,-7,-4,14,11,'#f5d886',3,ink,1);
    box(c,-8,-6,16,11,gradient(c,-6,11,'#f0e8d1','#b5b3a8'),4,ink,.95);
    line(c,-6,6,6,6,'#fff6c8',1.6);
  },side*.43);
}

function seat(c: Pen, seed:number) {
  const [shell,fabric,thread] = [['#34423f','#65716a','#a9b8a8'],['#4a3b33','#846755','#c29976'],['#323d45','#596779','#94a6b9']][seed%3];
  shade(c,6,2,4,()=>box(c,-22,-16,44,37,shell,12,ink,1.5));
  box(c,-19,-14,38,32,fabric,9,ink,1);
  for(const side of [-1,1]) {
    box(c,side*22-3,-8,6,20,graphite,3,ink,.85);
    line(c,side*22-1,-5,side*22-1,7,'#798784',1);
  }
  box(c,-19,11,38,12,gradient(c,10,14,fabric,shell),6,ink,1.3);
  line(c,-12,14,12,14,thread,1.1);
  line(c,-12,20,12,20,'#323535',1.2);
}

export function drawDesk(c: Pen, desk: Desk, index: number) {
  const {x,y,room} = desk;
  const rand = random(52484+index*327);
  const woods = [
    ['#f9e2be','#edca9b','#c4966f'],
    ['#f8ead0','#f5dfbb','#c39969'],
    ['#f0cd9c','#e6bd85','#ad7b54'],
  ];
  const [top,bottom,band]=woods[room];
  place(c,x,y,()=>{
    for (const side of [-1,1]) {
      box(c,side*61-4,-29,8,24,'#766046',2,ink,1);
      box(c,side*61-4,-12,8,5,'#4e5a58',1,ink,.7);
    }
    shade(c,7,4,6,()=>box(c,-72,-69,144,61,band,5,'#634f3e',1.45));
    box(c,-72,-71,144,60,gradient(c,-71,62,top,bottom),5,'#806145',1.35);
    line(c,-68,-69,68,-69,'#fff7dc',1.6);
    for(let i=0;i<49;i++){
      const a=-68+rand()*97, b=-68+rand()*54;
      line(c,a,b,a+5+rand()*32,b,rand()>.43?'#89653e22':'#fffcea68',rand()*.42+.52);
    }
    const mat = ['#596965','#8b7160','#646d78'][room];
    box(c,-33,-36,68,23,mat,2.8,'#4d4940',.8);
    box(c,-32,-35,66,21,'transparent',2,'#fff8e243',.75);
    // Tapered monitor arms and rim.
    box(c,-11,-59,22,21,'#595e57',3,ink,1);
    line(c,-9,-40,9,-40,'#acb4a6',.95);
    shade(c,3,1.5,3,()=>box(c,-29,-66,58,25,'#484d4b',2,ink,1.2));
    box(c,-29,-67,58,24,'#29312f',2,ink,1.3);
    line(c,-26,-66,26,-66,'#a0b1aa',1.1);
    box(c,-26,-64,52,18,'#1b2827',.8);
    box(c,-2,-45,4,1,'#8c9588');
    if(index%4===1 || index%5===3) lamp(c,1);
    else if(index%4===0) plant(c,55,-54,13,index);
    else {
      place(c,52,-56,()=>{
        box(c,-8,-7,16,15,'#b29143',1);
        box(c,-8,-8,16,14,index%3?'#ffe48b':'#f6a57a',1,'#a98349',.6);
        line(c,-5,-4,5,-4,'#936948',.9); line(c,-5,-1,3,-1,'#936948',.9);
      },.15);
    }
    shade(c,2,1.1,1.5,()=>place(c,-51,-37,()=>{
      if (index%3 === 1) tablet(c,index);
      else if (index%5 === 2) {
        box(c,-12,-9,21,23,'#fef9e8',1,'#9b8464',1);
        box(c,-9,-13,22,23,'#8e4c34',1,ink,.9);
        box(c,-7,-13,19,22,'#d17c48',1); box(c,-4,-9,11,4,'#f8edca');
        pencil(c,13,5,.35);
      } else notebook(c,index);
    },rand()*.4-.18));
    if(index%4<3) shade(c,2,1,2,()=>place(c,53,-26,()=>coffee(c,index),rand()*1.7-.9));
    else pencil(c,56,-27,.73);
    seat(c,room);
    // Key grid, spacebar and mouse.
    box(c,-16,-29,32,11,'#aaa99a',1.3,ink,.85);
    for(let j=0;j<3;j++) for(let i=0;i<11;i++) box(c,-14.8+i*2.7,-28+j*2.45,2.14,1.91,white,.38);
    box(c,-6,-20.42,12,1.67,white,.4);
    box(c,20,-29,7.5,12,gradient(c,-29,12,white,'#c2beb1'),3.7,ink,.8);
    line(c,24,-28,24,-24,'#665a50',.65);
  });
}

/** Tiny screens encode the actual state. The expanded monitor shows the corresponding records. */
export function drawScreen(c: Pen, desk: Desk, state: WorkState | undefined, seed:number, time:number) {
  const x = desk.x-26, y = desk.y-64;
  const lit = state === 'active';
  if (!state || state==='idle') return;
  const hue = lit ? '#8bffce' : state === 'failed' ? '#ff896f' : state==='waiting' ? '#ffca77' : '#abc6cc';
  const bg = lit ? '#173f40' : '#233434';
  box(c,x,y,52,18,bg,.9);
  box(c,x+1,y+1,9,16,'#ffffff18',.4);
  for(let i=0;i<4;i++) line(c,x+3,y+3+i*3,x+8-(i%2)*2,y+3+i*3,'#d1e3da80',.95);
  const n = lit ? Math.floor(time*3+seed%10)%7 : 0;
  for (let row=0;row<5;row++) {
    const j = (row+seed+n)%9;
    const start = x+13+j%3*2, end = start+5+j*1.56;
    const v=y+3+row*2.8;
    line(c,start,v,end,v,row===1?hue:'#92b5b4',1.48);
    if(j%2)line(c,end+2,v,end+9,v,lit?'#f3c695':'#78817a',1.28);
  }
  circle(c,x+50,y+19.6,1.08,hue);
  if(lit)box(c,x,y+17,52,13,gradient(c,y+17,13,'#96ffcf49','#96ffcf00'));
}
