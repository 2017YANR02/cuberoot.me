import type { Recipe } from './arcade.ts';
import { skinTones } from './appearance.ts';
import { box, circle, gradient, light, line, place, type Pen } from './drawing.ts';

export type RestPose = 'nap' | 'sit' | 'read' | 'sip';
type Paint = string | CanvasGradient;
type XY = readonly [number, number];
const ink = '#382d2b';
const deep = '#1a3642';
const parka = '#295c63';
const glint = '#79aaaa';
const shell = '#fff3d9';
const gold = '#efb458';
const [skin, cheek, bright] = skinTones[0];
const tau = Math.PI*2;
const mix = (a: number,b: number,t: number) => a+(b-a)*t;
const between = (a: XY,b: XY,t: number): XY => [mix(a[0],b[0],t),mix(a[1],b[1],t)];
function ramp(t: number, from: number, to: number) {
  const k = Math.max(0,Math.min(1,(t-from)/(to-from)));
  return k*k*(3-2*k);
}

// Only the fixed outlines enter the cache. Animated folds and wisps use local paths.
const paths = new Map<string,Path2D>();
function path(d: string) {
  let p = paths.get(d);
  if (!p) paths.set(d,p=new Path2D(d));
  return p;
}
function stroke(c: Pen, d: string | Path2D, color: Paint, width = 1) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke(typeof d==='string'?path(d):d);
}
function fill(c: Pen, d: string | Path2D, color: Paint, weight = 0) {
  const p = typeof d==='string'?path(d):d;
  c.fillStyle=color;
  c.fill(p);
  if (weight) stroke(c,p,ink,weight);
}
function oval(c: Pen, x: number, y: number, rx: number, ry: number, color: Paint, weight = 0) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,0,0,tau);
  c.fillStyle = color;
  c.fill();
  if (weight) {
    c.lineWidth=weight;
    c.strokeStyle=ink;
    c.stroke();
  }
}
function mirror(c: Pen, side: number, paint: () => void) {
  c.save();
  c.scale(side,1);
  paint();
  c.restore();
}

type Eyes = 'open'|'closed'|'smile';
type Mouth = 'smile'|'round'|'relaxed';

// The same orange climbing cap and pale chevron as the walking visitor.
// A lifted chin exposes more face and foreshortens the crown.
function head(c: Pen, eyes: Eyes, mouth: Mouth, pitch: number, gaze=0) {
  oval(c,1,1.8,14,13,'#231a1d48');
  fill(c,'M-13 4 Q-16 -6 -10 -10 L10 -10 Q16 -4 13 4 L14 8 L10 7 L8 11 L-9 11 L-10 8 L-14 9Z','#302025',1.3);
  for(const s of [-1,1]) mirror(c,s,()=>{
    circle(c,12.3,3.2,2.7,skin,ink,1.15);
    line(c,12.6,2.7,13.5,3.6,cheek,1.1);
  });
  fill(c,'M-12 -4 Q-14 11 0 12.2 Q14 11 12 -4Z',gradient(c,-1,13,cheek,skin,bright),1.25);
  fill(c,'M-12 -3 L-10 4 L-8 -1 L-6 1 L-3 -2 L6 -2 L10 2 L11 5 L12 -4Z','#34252a');
  place(c,0,3.2-pitch*1.95,()=>{
    for(const s of [-1,1]) mirror(c,s,()=>{
      line(c,7.1,3.1,9.3,2.8,'#e36555a6',2);
      if (eyes==='closed') stroke(c,'M2.8 0 Q5.7 2.7 8.2 -.3',ink,1.55);
      else if (eyes==='smile') stroke(c,'M3 .8 Q5.6 -3 8 .8',ink,1.8);
      else {
        oval(c,5.4+gaze*s,.65,1.43,1.98,'#291e20');
        circle(c,5.12+gaze*s,-.15,.52,'#ffefd7');
      }
    });
    if(mouth==='round') oval(c,0,5,1.9,1.65,'#693126',.9);
    else if(mouth==='relaxed') stroke(c,'M-1.5 4.9 Q0 5.5 1.6 4.7','#744337',1.25);
    else stroke(c,'M-2.7 4 Q0 6.7 2.7 4',ink,1.45);
  });
  place(c,0,-.7-2*pitch,()=>{
    c.scale(1,1-.095*pitch);
    fill(c,'M-13 -4 Q-12 -15 0 -15.3 Q13 -15 13 -4 L12 0 Q0 -4 -12 0 Z','#bf4120',1.3);
    fill(c,'M-12 -4 Q-11 -14 0 -14.4 Q9 -14 11 -6 Q4 -8 -12 -4Z','#ff7421');
    stroke(c,'M-10 -7 Q-8 -12 -3 -12.5','#ffcc66',2.1);
    stroke(c,'M-4 -14 Q-7 -10 -7 -5 M4 -14 Q7 -10 7 -5','#b54823',.85);
    oval(c,0,-15,2.1,1.15,'#f58038',1);
    stroke(c,'M-2.5 -8 L0 -10.6 L2.5 -8',shell,1.8);
    fill(c,'M-13 -3 Q0 -10 13 -3 Q15 0 10 .2 Q0 -1 -10 .2 Q-15 0 -13 -3Z','#ff892c',1.2);
    stroke(c,'M-11 -2 Q-4 -5 4 -4.5','#ffd45f',1.2);
  });
}

function torso(c: Pen) {
  fill(c,'M-15 -4 Q-20 0 -13 14 Q0 18 13 14 Q20 0 15 -4 Q0 -11 -15 -4Z',deep,1.4);
  fill(c,'M-14 -4 L-12 11 Q1 17 12 11 L14 -4Z',parka);
  stroke(c,'M-11 -2 L-10 7 L-6 11 M11 -2 L10 7 L6 11',gold,2.5);
  stroke(c,'M-8 0 L0 6 L8 0 M0 6 V13','#a3c3bc',1.15);
  box(c,-1.25,7,2.5,3.5,shell,1,deep,.65);
  stroke(c,'M-10 12 L-5 10 M10 12 L5 10',deep,1.2);
}

function legs(c: Pen, reach: number, kick: number) {
  for (const side of [-1,1]) mirror(c,side,()=>{
    const foot = reach+side*kick;
    place(c,7,8,()=>{
      oval(c,1,foot*.57+3,6.8,foot*.55+7,'#26172145');
      box(c,-5.5,-1,11,foot+3,'#364c64',4.2,ink,1.3);
      line(c,-3,2,-3,foot-4,'#7694a5',1.35);
      line(c,-4.5,foot-5,4.5,foot-4,'#182f43',1.4);
      box(c,-4.4,foot-3,8.8,6,shell,1.8,ink,1);
      place(c,0,foot,()=>{
        fill(c,'M-5 -1 Q-5 -4 4 -3 Q8 5 5 10 Q0 13 -4 10 Q-6 7 -5 -1Z','#30394a',1.2);
        stroke(c,'M-4 7 Q0 10 5 7 M-3 1 H4 M-2 3.7 H3.5',shell,1.3);
      },-.13);
    },-.10);
  });
}

// Anchor an articulated sleeve to the prop's grip instead of animating either
// endpoint independently. The thumb can then overlap a page or the cup handle.
function arm(c: Pen, shoulder: XY, elbow: XY, grip: XY) {
  const p=new Path2D();
  p.moveTo(...shoulder);
  p.lineTo(...elbow);
  p.lineTo(...grip);
  place(c,1.3,1.5,()=>stroke(c,p,'#31232659',10));
  stroke(c,p,ink,10.5);
  stroke(c,p,deep,8.4);
  place(c,-.7,-.7,()=>stroke(c,p,parka,6.9));
  const [x,y]=between(elbow,grip,.63);
  line(c,elbow[0]-1.3,elbow[1]-1.3,x-1.3,y-1.3,glint,1.4);
  const angle=Math.atan2(grip[1]-elbow[1],grip[0]-elbow[0]);
  place(c,...grip,()=>{
    line(c,-5.6,-3.5,-5.6,3.5,shell,1.65);
    line(c,-4.2,-3.5,-4.2,3.5,deep,1.1);
  },angle);
}
function hand(c: Pen, xy: XY, side: number, angle=0) {
  place(c,...xy,()=>{
    mirror(c,side,()=>{
      fill(c,'M-3 -2 Q-1 -4 3 -2 L4 2 Q3 5 -1 4 L-3 2 Q-6 1 -4 -.6Z',skin,1.1);
      stroke(c,'M-3 -1 L-1 1 M.4 1 V3 M2 1 V2.5',cheek,.8);
      line(c,-1,-1.8,1.8,-1.5,bright,1.3);
    });
  },angle);
}

function quilt(c: Pen, rise: number) {
  // Anchor the tasseled hem at the ankles. The chest expands beneath it.
  c.save();
  c.translate(46,0);
  c.scale(1+.022*rise,1+.045*rise);
  c.translate(-46,0);
  const cover = path('M-26 -16 Q-19 -23 5 -19 Q19 -23 27 -17 Q38 -18 45 -12 Q42 2 47 15 C39 23 27 17 17 20 Q-3 16 -13 20 L-24 17 Q-16 3 -26 -16Z');
  for(let i=-12;i<16;i+=3) line(c,44,i,49+Math.sin(i),i+.8,shell,1.8);
  place(c,1,2,()=>fill(c,cover,'#311f2463'));
  fill(c,cover,gradient(c,-19,40,'#3a526f','#648cb1','#567b9b','#33516e'),1.35);
  c.save();
  c.clip(cover);
  for(let x=-19;x<48;x+=15) {
    line(c,x,-21,x+3,21,'#253a577c',5.2);
    line(c,x-.5,-21,x+2.5,21,'#c2b69c',1.35);
    line(c,x+5,-21,x+8,21,'#edbc70',.78);
  }
  for(let y=-15;y<22;y+=14) {
    line(c,-25,y,50,y-2,'#243c5b7a',5.8);
    line(c,-25,y,50,y-2,'#fff1c2a3',1.25);
    line(c,-25,y+4,50,y+2,'#fcce768e',1);
  }
  stroke(c,'M-22 13 Q-15 7 -13 1 M-20 -17 L-7 -9 M21 -16 Q13 -10 12 -6 M39 19 L30 7','#20324c72',2.7);
  stroke(c,'M-21 -15 Q-15 -18 -3 -17 M8 -16 Q19 -20 25 -15 M10 -7 L18 -14','#d7e4f79b',1.5);
  stroke(c,'M41 -17 Q39 -3 44 19','#efc175',2.2);
  stroke(c,'M38 -17 Q36 -3 41 19','#f4d99f',.86);
  c.restore();
  fill(c,'M-26 -16 Q-24 -19 -17 -19 Q-9 0 -16 19 L-24 18 Q-18 -1 -26 -16Z',gradient(c,-18,38,'#e4c899','#fff3d6','#c7955a'),1.15);
  stroke(c,'M-22 -15 Q-15 2 -20 16 M-19 -16 Q-12 0 -17 16','#cc734b',1.1);
  c.restore();
}

function nap(c: Pen,time: number) {
  const phase=tau*time/3.8;
  const breath=.5-.5*Math.cos(phase);
  place(c,0,4,()=>{
    oval(c,1,4,67,20,'#17212667');
    place(c,-48,-.4,()=>{
      fill(c,'M-20 -20 Q0 -16 20 -19 Q17 1 20 21 Q0 17 -20 21 Q-17 0 -20 -20Z',
        gradient(c,-19,39,'#fffae4','#f7e8bf','#cbb58a'),1.3);
      stroke(c,'M-17 -17 Q-14 0 -17 18 Q0 15 17 18 M-19 -18 L-12 -11 M-18 18 L-11 12 M7 -16 L12 -17','#b5915e',1.2);
      stroke(c,'M-14 -10 Q-11 0 -14 13 M-11 14 Q-1 12 8 15','#6d947b',1.55);
    },-.08);
    for(const s of [-1,1]) place(c,41,s*8+1,()=>{
      const sock=path('M-6 -6 H11 Q15 -10 18 -6 L21 1 Q22 9 12 6 H-5Z');
      fill(c,sock,shell);
      c.save();
      c.clip(sock);
      fill(c,'M12 -8 L21 -12 L25 10 L14 9Z','#d37745');
      stroke(c,'M15 -5 Q17 -6 18 -2','#f6b983',1.35);
      c.restore();
      stroke(c,sock,ink,1.3);
      line(c,8,-5,8,5,parka,1.8);
      line(c,5,-5,5,5,parka,1.1);
    },s*.17+.035*breath);
    place(c,-27,0,()=>{
      c.scale(1+.06*breath,1.13);
      torso(c);
    },-Math.PI/2);
    const near: XY=[-43,13.2-.8*breath];
    arm(c,[-28,11],[-27,15],near);
    quilt(c,breath);
    const grip: XY=[-17-1.4*breath,-5-.9*breath];
    arm(c,[-29,-10],[-22,-14],grip);
    hand(c,grip,1,-.55);
    hand(c,near,-1,.83);
    place(c,-47-.4*breath,-1.5,()=>head(c,'closed','relaxed',.55),-1.36+.04*breath);
  });
  for(let i=0;i<3;i++) {
    const t=(time/3.8+i/3)%1;
    place(c,-58+t*25+2*Math.sin(t*tau),-15-t*33,()=>{
      c.globalAlpha*=Math.min(1,Math.sin(t*Math.PI)*1.65);
      const scale=.57+t*.56;
      c.scale(scale,scale);
      stroke(c,'M-4 -4 H4 L-4 4 H4',deep,4.5);
      stroke(c,'M-4 -4 H4 L-4 4 H4',shell,2.2);
    },-.21+.35*Math.sin(t*tau));
  }
}

function sit(c: Pen, time: number) {
  const t=time%6.4, lift=ramp(t,1.4,2.88)-ramp(t,3.67,5.22);
  const reach=Math.sin(Math.PI*lift);
  const sway=Math.sin(t*tau/6.4);
  legs(c,12+5*lift,1.6*sway);
  place(c,0,-1-3.1*lift,()=>torso(c));
  for(const s of [-1,1]) {
    const grip: XY=[s*(21-5*lift+5.6*reach),13-35*lift+1.25*s*sway];
    arm(c,[s*13,-3-3*lift],[s*(20+3*reach),4-16*lift],grip);
    hand(c,grip,s,s*(.12-2.68*lift));
  }
  place(c,1.2*sway,-8-1.3*lift+.5*Math.sin(2*t),()=>{
    head(c,lift>.6?'smile':'closed',lift>.8?'round':'smile',.56+lift*.5);
  },.1*sway-.08*lift);
}

// The illustrations are oriented toward the seated reader.
function picture(c: Pen, page: number) {
  const night=page%2===1;
  place(c,0,0,()=>{
    box(c,-6,-6.8,12,8.5,night?'#354a74':'#89c5d4',.7);
    circle(c,2.7,-4.2,1.85,night?'#ffde81':'#e06a3c');
    if (night) {
      circle(c,1.8,-5.05,1.6,'#354a74');
      for(const x of [-4.3,-1.7,0]) circle(c,x,-5+Math.sin(x),.55,shell);
    }
    fill(c,'M-6 1.7 V-.7 L-2 -4.3 L2 .3 L4 -1.8 L6 0 V1.7Z',night?'#7bb5ad':'#447962');
    stroke(c,'M-5 4 H5 M-5 6 H1','#ab896a',1);
  },Math.PI);
}

function paragraph(c: Pen) {
  box(c,-5,5.6,10,2.7,'#c7643f',.6);
  for(let i=0;i<5;i++) line(c,-5+i%2,3-i*2.6,5,3-i*2.6,'#847366',.94);
}

function spread(c: Pen, page: number, turn: number, opening: boolean) {
  const width=18, x=Math.cos(turn*Math.PI)*width;
  const lift=Math.sin(turn*Math.PI);
  const cover=opening && x>0;
  // The left and right stacks are different volumes while a sheet is mid-air.
  for(const s of [-1,1]) {
    if (opening && s===-1) continue;
    mirror(c,s,()=>{
      fill(c,'M0 -11 L18 -13 Q20 -13 20 -11 V10 L0 13Z','#a54931',1.25);
      fill(c,'M.3 -10 Q9 -13 18 -11 L18 9 Q7 8 0 11Z',gradient(c,-11,22,'#ded0ae','#fff6dc','#fff9e6'),.85);
      stroke(c,'M1 -9 Q9 -11 16 -10','#ac8b63',.7);
    });
    place(c,9*s,0,()=>{
      if(s===-1) picture(c,page);
      else paragraph(c);
    });
  }
  if (turn>0 || cover) {
    const shadow = new Path2D();
    shadow.moveTo(0,-10); shadow.lineTo(x*.82,-9); shadow.lineTo(x*.82,9); shadow.lineTo(0,11);
    fill(c,shadow,'#42281a36');
    const leaf = new Path2D();
    leaf.moveTo(0,-10);
    leaf.quadraticCurveTo(x*.5,-12-4*lift,x,-11-2*lift);
    leaf.lineTo(x,9-4*lift);
    leaf.quadraticCurveTo(x*.52,8-5*lift,0,11);
    leaf.closePath();
    fill(c,leaf,cover?'#36615e':gradient(c,-13,23,'#ffedbe','#fffdf3','#deba7b'),.94);
    c.save();
    c.clip(leaf);
    c.translate(.52*x,-4*lift);
    c.scale(Math.max(.02,Math.abs(x)/18),1);
    if (cover) {
      box(c,-6,-8,12,16,'transparent',1,'#ffd58c',1.1);
      circle(c,0,1,4.4,gold);
      fill(c,'M-6 6 L-2 0 L2 3 L5 1 L6 6Z',shell);
    } else if (x<0) picture(c,page+1);
    else paragraph(c);
    c.restore();
  }
  stroke(c,'M0 -9 V10','#916f56',1.05);
  fill(c,'M-4 9 L-4 14 L-2 13 L0 15 L-.6 10Z','#d44435',.65);
}

function read(c: Pen, time: number) {
  const opening=time<.65;
  const t=time%4;
  const turn=opening?ramp(t,0,.65):ramp(t,2.8,3.65);
  const page=opening?-1:Math.floor(time/4);
  const lift=Math.sin(Math.PI*turn);
  const release=ramp(t,3.49,3.92);
  const x=opening?-9*(1-turn):0;
  const y=18+.68*Math.sin(time*2)-lift*1.6;
  // Hold the block of pages in the right hand during opening. Subsequent
  // page turns travel with its corner, releasing before the thumb on the left.
  const leftEdge=opening?Math.max(1,-18*Math.cos(turn*Math.PI)):18;
  const left: XY=[x-leftEdge,y+.7];
  const toCorner: XY=[x+Math.max(-12.5,17*Math.cos(turn*Math.PI)+3*lift),y+6-4.7*lift];
  const rest: XY=[x+17,y+6];
  const right=opening?rest:between(toCorner,rest,release);
  const curl=(rest[0]-right[0])/29.5;
  legs(c,16,1.45*Math.sin(time*1.76));
  torso(c);
  arm(c,[-14,-3],[-21,8],left);
  place(c,x+1.4,y+2,()=>box(c,-leftEdge,-11,leftEdge+20,24,'#2419276b',3));
  place(c,x,y,()=>spread(c,page,turn,opening));
  arm(c,[14,-3],[21-8*curl,10+5*curl],right);
  const blink=t>3.28&&t<3.43;
  place(c,0,-8+lift*.7,()=>{
    head(c,blink?'closed':'open','relaxed',-.55,Math.sin(t*4.5));
  },.042*Math.sin(time*4.5)-.12*lift);
  hand(c,left,-1,-.52);
  hand(c,right,1,.22+curl*1.12);
}

function coffee(c: Pen, recipe: Recipe, tilt: number, spent: number) {
  const width=recipe==='espresso'?7.45:8.65;
  const accent=recipe==='latte'?'#2e755f':recipe==='mocha'?'#8c492e':'#cb853d';
  const ry=width*(1-.62*tilt), bottom=ry+2+tilt*6;
  const body=new Path2D();
  body.moveTo(-width,0);
  body.quadraticCurveTo(-width+1,bottom+1,0,bottom);
  body.quadraticCurveTo(width-1,bottom+1,width,0);
  body.closePath();
  const handle=path('M5 -2 C14 -5 15 5 6 4');
  place(c,0,3*tilt,()=>{
    stroke(c,handle,ink,3.2);
    stroke(c,handle,shell,1.65);
  });
  fill(c,body,gradient(c,0,bottom,'#ffffff','#f3e7ca','#c1a783'),1.2);
  if (tilt>.12) {
    const band=new Path2D();
    band.moveTo(-6.2,ry+.55);
    band.quadraticCurveTo(0,ry+4.3,6.2,ry+.55);
    stroke(c,band,accent,1.55);
  }
  oval(c,0,0,width,ry,'#fffef7',1.15);
  oval(c,0,0,width-1.35,ry*.8,gradient(c,-ry,ry*2,'#9e8261','#fff0cd'));
  place(c,0,spent-.4*tilt,()=>{
    const r=width-1.65-spent*1.5;
    c.scale(r/7,(ry/width)*r/7);
    circle(c,0,0,6.95,recipe==='mocha'?'#612c20':recipe==='latte'?'#ba6b32':'#662b17','#eaa151',.85);
    c.globalAlpha*=1-spent*.7;
    if(recipe==='latte') {
      fill(c,'M0 5 C-8 0 -3 -3 0 0 C3 -3 8 0 0 5Z M0 -.4 C-7 -3 -3 -6 0 -4 C3 -6 7 -3 0 -.4Z',shell);
      line(c,0,-4,0,4,shell,.95);
    } else if(recipe==='mocha') {
      circle(c,0,0,5.6,'#f6dcaf');
      for(let i=-1;i<=1;i++) {
        line(c,-3.4+i*2,-3.1-i*2,3.4+i*2,3.1-i*2,'#73341f',1.4);
        line(c,-3.4+i*2,3.1+i*2,3.4+i*2,-3.1+i*2,'#954627',1.2);
      }
    } else {
      stroke(c,'M-5 1 C-6 -5 3 -7 5 -1 M-1 -2 L-3 -1','#efaa54',1.1);
      circle(c,3,3,1.3,'#c47b39');
    }
  });
}

function steam(c: Pen,time: number,x: number,y: number,blow: number) {
  for(let i=0;i<3;i++) {
    const t=(time*1.15+i/3)%1;
    const drift=2*Math.sin(time*4+i*3);
    place(c,x+(i-1)*3+4+drift+t*(8+14*blow),y-t*(14-8*blow),()=>{
      c.globalAlpha*=Math.sin(Math.PI*t);
      const curl=path('M0 1 C-4 -3 5 -5 0 -10');
      stroke(c,curl,'#47311a32',3.5);
      stroke(c,curl,'#fffef3d8',1.3);
    },blow*.85+.14);
  }
}

function sip(c: Pen, time: number, recipe: Recipe) {
  const reach=ramp(time,0,.65)-ramp(time,4.45,4.6);
  const pickup=ramp(time,.65,1.3)-ramp(time,3.75,4.45);
  const blow=ramp(time,1.21,1.45)-ramp(time,1.68,1.92);
  const drink=ramp(time,1.85,2.33)-ramp(time,3.1,3.65);
  const tilt=drink*(.88+.1*Math.sin((time-2.4)*13));
  const spent=ramp(time,2.35,3.1);
  const smile=ramp(time,3.1,3.47)-ramp(time,3.83,4.22);
  const bend=reach*(1-pickup);
  const x=1.1*pickup*(1-drink);
  const lip=(recipe==='espresso'?7.45:8.65)*(1-.62*tilt);
  const y=mix(42,15.4,pickup)-(15.9-lip)*drink+1.05*blow;
  const lean=bend*12-drink*2;
  const grips: XY[]=[];
  legs(c,2,0);
  place(c,0,lean,()=>torso(c));
  for(const s of [-1,1]) {
    const grip=between([s*19,9],[x+(s===1?10.9:-8.15),y+tilt*3.7],reach);
    grips.push(grip);
    arm(c,[s*13,lean-2],[s*(19+drink*1.7),5+reach*(6+bend*14)],grip);
  }
  place(c,0,lean-6+blow*1.4-smile*1.05,()=>{
    head(c,smile>.3?'smile':drink>.25||blow>.45?'closed':'open',
      drink>.14||blow>.16?'round':smile>.26?'smile':'relaxed',drink+.45*smile-bend*.57);
  },-.13*smile+.045*blow);
  place(c,x,y,()=>{
    oval(c,1.3,3.1,9,8,'#33191438');
    coffee(c,recipe,tilt,spent);
  });
  hand(c,grips[0],-1,-.5-tilt*.7);
  hand(c,grips[1],1,.5+tilt*.7);
  place(c,0,0,()=>{
    c.globalAlpha*=1-drink*.72;
    steam(c,time,x,y-3,blow);
  });
  if(blow>0) {
    c.save();
    c.globalAlpha*=blow;
    stroke(c,'M3 5 Q7 5 10 10 M5 4 Q10 4 13 8','#fff7dfea',1.1);
    c.restore();
  }
  if(smile>0) for(const s of [-1,1]) place(c,19*s,-13-3*smile+s*2,()=>{
    const r=smile*(s===1?1:.64);
    c.scale(r,r);
    fill(c,'M0 -5 L1 -1 L4 0 L1 1 L0 5 L-1 1 L-4 0 L-1 -1Z','#ffd755',.85);
  });
}

/** The origin is the seat centre or the visitor's standing position. The caller
 * supplies the chair angle. A sofa is horizontal, and the counter is at +Y. */
export function drawRestPose(c: Pen, pose: RestPose, time: number, night: boolean, reduced: boolean, recipe: Recipe='latte'): void {
  const frame = reduced ? {nap:.55,sit:3.14,read:1.5,sip:2.25}[pose] : Math.max(0,time);
  c.save();
  c.lineJoin=c.lineCap='round';
  if (night) light(c,0,0,pose==='nap'?88:41,42,'#ffbd6646');
  if (pose==='nap') nap(c,frame);
  else {
    oval(c,2,6,22,20,night?'#0b132562':'#351c1636');
    if (pose==='sit') sit(c,frame);
    else if (pose==='read') read(c,frame);
    else sip(c,Math.min(frame,4.6),recipe);
  }
  c.restore();
}
