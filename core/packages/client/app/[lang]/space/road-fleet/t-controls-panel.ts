import * as THREE from 'three';
import { place } from '../cybercab/interior-forms';
import type { RoadKit, VehiclePose } from './kit';
import { wheelSteering } from './wheel-roll';
import { cabinKmh, speedDigits } from './cabin-speed';
import { guidance, type Guidance } from './t-controls-guidance';

// The corner post and CommandCenter share the live readings. The artwork is
// original, using physical units and pictograms common to both site locales.
// Interface reference: John Deere G5 Displays 24-1 release notes, pp. 7–9.
type Context=CanvasRenderingContext2D;
type Reading=Pick<VehiclePose,'gear'|'power'|'brake'|'lights'|'rpm'|'speed'|'lift'|'steer'>;
const white='#f7fff5', yellow='#ffcf32', mint='#8bff9d', red='#ff563d', oil='#102921';
const glyphs=[
  'M-17 12 A19 19 0 1 1 17 12 M0 6 L11 -9',
  'M-16 -6 H-10 V-12 H9 V-6 H17 V7 H9 V12 H-10 V7 H-16 Z M-21 -6 V7 M0 -12 V-17 H-8 H8',
  'M2 -16 L-12 2 H-1 L-4 16 L12 -2 H2 Z',
  'M-14 -11 V10 H14 M8 5 L14 10 L8 15 M-5 -2 L3 -10 L11 -2 M3 -10 V5',
];

function text(c:Context,s:string,x:number,y:number,size:number,color:string,width=224) {
  c.fillStyle=color;
  c.font='bold '+size+'px Arial, sans-serif';
  c.textAlign='center';
  c.textBaseline='middle';
  c.fillText(s,x,y,width);
}

// Parsed only in the browser, once per fixed pictogram across both screens.
const paths=new Map<string,Path2D>();
function symbol(d:string) {
  let path=paths.get(d);
  if(!path) { path=new Path2D(d); paths.set(d,path); }
  return path;
}

function icon(c:Context,x:number,y:number,color:string,path:string) {
  c.save(); c.translate(x,y);
  c.strokeStyle=color; c.lineWidth=3; c.lineCap='round'; c.lineJoin='round';
  c.stroke(symbol(path));
  c.restore();
}

const beam='M0 -10 Q30 0 0 10 Z M-7 -8 l-15 4 M-7 0 l-15 4 M-7 8 l-15 4';
const brake='M-17 -11 Q-25 0 -17 11 M17 -11 Q25 0 17 11 M0 -7 V1 M0 7 V6 M0 -14 A14 14 0 1 0 .1 -14';

const fields=['speed','rpm','power','lift'] as const;
const rpmSteps=(rpm:number)=>Math.min(10,Math.round(10*rpm/1900));
function pillar(c:Context,p:Reading,values:number[],shade:CanvasGradient,old?:Reading) {
  if(!old) { c.fillStyle=shade; c.fillRect(0,0,180,512); }
  const dim='#526063';
  if(!old || old.lights!==p.lights || old.brake!==p.brake || !!old.rpm!==!!p.rpm) {
    c.fillStyle=shade; c.fillRect(0,0,180,44);
    icon(c,31,24,p.lights?mint:dim,beam);
    icon(c,90,24,p.rpm?mint:dim,glyphs[1]);
    icon(c,149,24,p.brake?red:dim,brake);
  }
  for(let i=0;i<2;i++) {
    if(old && p[fields[i]]===old[fields[i]]) continue;
    const y=i?80:173;
    if(!i) {
      c.fillStyle=shade; c.fillRect(0,y-34,180,64);
      text(c,speedDigits(p.speed),90,y,74,white,156);
    }
    if(!old) text(c,i?'r/min':'km/h',131,y+42,24,white,76);
    const count=Math.round(values[i]*10);
    c.fillStyle=shade; c.fillRect(8,y+34,84,16);
    for(let j=0;j<10;j++) {
      c.fillStyle=j<count?mint:dim;
      c.fillRect(12+j*8,y+37,6,10);
    }
  }
  if(old?.gear!==p.gear) {
    c.fillStyle='#090b11'; c.fillRect(0,237,180,86);
    text(c,p.gear,90,283,72,yellow);
    if(p.gear!=='P') {
      for(const x of [30,150]) {
        c.save(); c.translate(x,280); c.scale(1,p.gear==='R'?-1:1);
        icon(c,0,0,yellow,'M-11 3 L0 -7 L11 3 M-11 16 L0 6 L11 16');
        c.restore();
      }
    }
  }
  // Engine output and hitch height use their own graduated arcs. Keep the
  // numeric values readable even when the terminal is out of the camera view.
  for(let i=2;i<4;i++) {
    if(old && p[fields[i]]===old[fields[i]]) continue;
    const x=i===2?46:134, color=i===2?yellow:'#74dfff';
    const start=.75*Math.PI, sweep=1.5*Math.PI;
    c.fillStyle=shade; c.fillRect(x-44,346,88,124);
    c.save(); c.translate(x,391);
    c.lineWidth=8; c.strokeStyle=dim;
    c.beginPath(); c.arc(0,0,32,start,start+sweep); c.stroke();
    c.strokeStyle=color;
    c.beginPath(); c.arc(0,0,32,start,start+sweep*values[i]); c.stroke();
    c.fillStyle=white;
    for(let tick=0;tick<=4;tick++) {
      const a=start+sweep*tick/4;
      c.fillRect(39*Math.cos(a)-1.5,39*Math.sin(a)-1.5,3,3);
    }
    icon(c,0,1,white,glyphs[i]);
    text(c,String(i===2?p.power:p.lift),0,55,36,color);
    if(!old) text(c,'%',0,91,24,white);
    c.restore();
  }
}

// Plan view of the running gear. The front axle responds to road-wheel yaw,
// and the lower links follow the same normalised travel as the rear hitch.
function plan(c:Context,p:Reading,origin:number) {
  c.save(); c.translate(234,origin); c.scale(.53,.53);
  c.fillStyle='#14352c'; c.beginPath(); c.ellipse(0,2,62,105,0,0,Math.PI*2); c.fill();
  for(const y of [-66,63]) {
    c.fillStyle='#425149'; c.fillRect(-72,y-6,144,12);
    for(const side of [-1,1]) {
      c.save(); c.translate(side*70,y);
      if(y<0) c.rotate(-wheelSteering('tractor',p.steer*Math.PI/180,side));
      const h=y<0?32:46, w=y<0?14:20;
      c.fillStyle=oil; c.fillRect(-w,-h,w*2,h*2);
      c.strokeStyle='#f6e4ae'; c.lineWidth=2.7; c.strokeRect(-w,-h,w*2,h*2);
      c.fillStyle='#556059';
      for(let i=-h+4;i<h;i+=8) c.fillRect(2-w,i,2*w-4,3);
      c.restore();
    }
  }
  c.fillStyle='#3f9e3d'; c.strokeStyle=oil; c.lineWidth=6;
  const hull=symbol('M-20 -114 Q0 -119 20 -114 L31 -28 L49 -17 L48 75 L-48 75 L-49 -17 L-31 -28 Z');
  c.fill(hull); c.stroke(hull);
  c.fillStyle=p.lights?white:yellow; c.fillRect(-20,-110,40,6);
  c.fillStyle='#1b4142'; c.fillRect(-44,-14,88,67);
  c.fillStyle='#74d754'; c.fillRect(-37,-2,74,48);
  c.fillStyle='#53b446'; c.fillRect(-31,4,62,35);
  c.fillStyle='#196e36'; c.fillRect(-11,-91,22,57);
  c.fillStyle=yellow; c.fillRect(-32,-103,4,52); c.fillRect(28,-103,4,52);
  c.fillStyle=yellow; c.fillRect(-16,-4,32,13);
  const y=121-p.lift*.25;
  for(const s of [-1,1]) {
    c.fillStyle=p.brake?red:'#7b3025';
    c.fillRect(33*s-9,63,18,9);
    c.strokeStyle=oil; c.lineWidth=10;
    c.beginPath(); c.moveTo(s*17,76); c.lineTo(s*31,y); c.stroke();
  }
  c.fillStyle=oil; c.fillRect(-42,y-8,84,16);
  c.fillStyle='#71eeef'; c.fillRect(-39,y-5,78,10);
  for(const x of [-31,0,31]) {
    c.fillStyle=yellow; c.beginPath(); c.arc(x,y,6,0,Math.PI*2); c.fill();
  }
  c.restore();
}

const menu=[
  'M-16 -6 L0 -17 L16 -6 V14 H-16 Z M-4 13 V1 H4 V13',
  'M-15 14 V-12 H-5 V12 H5 V-12 H15 V14',
  'M-15 -13 H15 M-15 -3 H15 M-15 7 H15 M0 7 V17',
  ...glyphs,
  'M-15 -12 H15 M-15 0 H15 M-15 12 H15',
];
const split=476;
function frame(c:Context,left:boolean) {
  const width=left?split:720-split;
  c.fillStyle=oil; c.fillRect(0,0,width,406);
  const header=c.createLinearGradient(0,0,0,50);
  header.addColorStop(0,'#297d3f'); header.addColorStop(1,'#11512f');
  c.fillStyle=header; c.fillRect(0,0,width,48);
  c.fillStyle=yellow; c.fillRect(0,47,width,4);
  if(left) text(c,'6R 185',73,26,32,white);
  else text(c,'G5',108,26,28,white);
  const count=left?5:3, w=width/count;
  for(let j=0;j<count;j++) {
    const i=left?j:j+5;
    c.fillStyle=i===1?'#347b35':i===7?yellow:'#203f32';
    c.fillRect(j*w+2,361,w-4,42);
    icon(c,j*w+w/2,382,i===7?oil:white,menu[i]);
  }
  return header;
}

// The steering preview has its own texture. Updating the odometer need not
// rasterise a new trail or redraw the whole display on every engine tick.
function navigation(c:Context,p:Reading,guide:Guidance,header:CanvasGradient,old?:Reading) {
  if(!old || old.lights!==p.lights || old.steer!==p.steer) {
    c.fillStyle=header; c.fillRect(142,0,split-142,46);
    if(p.lights) icon(c,172,25,mint,beam);
    c.fillStyle='#c8e4ca';
    for(let i=-8;i<=8;i++) c.fillRect(336+i*16,31,3,i%2?8:13);
    const pointer=337-3.2*p.steer;
    c.fillStyle=yellow; c.beginPath(); c.moveTo(pointer-10,7); c.lineTo(pointer+10,7);
    c.lineTo(pointer,28); c.fill();
  }
  c.save(); c.translate(4,55);
  const origin=guide.field(c,p.steer*Math.PI/180,p.gear==='R',p.lights);
  plan(c,p,origin);
  c.fillStyle=oil; c.fillRect(7,7,103,42);
  if(p.steer) icon(c,29,28,yellow,p.steer>0?'M6 -10 L-5 0 L6 10':'M-6 -10 L5 0 L-6 10');
  text(c,Math.abs(p.steer)+'°',p.steer?72:58,29,31,white);
  c.restore();
}

function gauges(c:Context,p:Reading,values:number[],header:CanvasGradient,old?:Reading) {
  const ink=p.lights?white:oil, field=p.lights?'#172d29':'#ecf2e6';
  const track=p.lights?'#344e40':'#c1d5cb', green=p.lights?mint:'#166334';
  if(old?.gear!==p.gear) {
    c.fillStyle=yellow; c.fillRect(156,0,88,49);
    text(c,p.gear,200,25,46,oil);
  }
  if(old?.brake!==p.brake) {
    c.fillStyle=p.brake?oil:header; c.fillRect(12,0,62,46);
    if(p.brake) icon(c,43,25,red,brake);
  }
  for(let i=0;i<4;i++) {
    if(old && p.lights===old.lights && p[fields[i]]===old[fields[i]]) continue;
    const large=i<2, x=i===3?122:0, y=56+Math.min(i,2)*102;
    const w=large?240:118, h=large?98:96;
    c.fillStyle=field; c.fillRect(x,y,w,h);
    icon(c,x+(large?30:w/2),y+22,green,glyphs[i]);
    if(large) text(c,i?'r/min':'km/h',x+170,y+20,26,ink);
    const reading=p[fields[i]];
    if(i!==1) text(c,large?speedDigits(reading):reading+'%',x+w/2,y+59,large?60:37,ink,w-12);
    c.fillStyle=track; c.fillRect(x+8,y+h-10,w-16,6);
    c.fillStyle=i===3?'#3483b0':green; c.fillRect(x+8,y+h-10,(w-16)*values[i],6);
  }
}

function sheet(width:number,height:number,ride:boolean) {
  const canvas=document.createElement('canvas');
  canvas.width=width; canvas.height=height;
  const c=canvas.getContext('2d');
  if(!c) return;
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  if(ride) { map.generateMipmaps=false; map.minFilter=THREE.LinearFilter; }
  else map.anisotropy=2;
  const material=new THREE.MeshBasicMaterial({map,toneMapped:false,fog:false});
  // Cut out the narrow, fast-changing RPM strip. The two remaining bands
  // share a draw call and meet its edges exactly, without layered surfaces.
  function glass(parent:THREE.Group,y:number,w:number,h:number,metres:number,tall:number,
                 x=0,offset=0,strip?:[number,number]) {
    const rows=strip?[0,strip[0],strip[1],h]:[0,h];
    const g=new THREE.PlaneGeometry(metres,tall,1,rows.length-1);
    const uv=g.getAttribute('uv'), pos=g.getAttribute('position');
    for(let i=0;i<uv.count;i++) {
      const row=rows[i>>1];
      pos.setY(i,tall*(.5-row/h));
      uv.setXY(i,w*uv.getX(i)/width,1-(y+row)/height);
    }
    if(strip) g.setIndex([0,2,1,2,3,1,4,6,5,6,7,5]);
    return place(parent,material,g,[x,offset,.001]);
  }
  return {c,map,material,glass};
}

export function instruments(k:RoadKit,corner:THREE.Group,display:THREE.Group) {
  if(typeof document==='undefined') return;
  // The corner post is closer to the eye. Allocate 135 x 384 texels to it
  // while keeping the terminal at its native driving density.
  const scale=k.ride?.5:1, post=k.ride?.75:1;
  const top=410*scale, right=(720-split)*scale;
  const nav=sheet(split*scale,406*scale,k.ride);
  const meters=sheet(Math.max(right,180*post),top+512*post,k.ride);
  const gap=56*scale;
  const rpm=sheet(Math.max(right,180*post),gap+64*post,k.ride);
  if(!nav || !meters || !rpm) return;
  const leftWidth=.224*split/720, rightWidth=.224-leftWidth;
  nav.glass(display,0,split*scale,405*scale,leftWidth,.126,-rightWidth/2);
  meters.glass(display,0,right,405*scale,rightWidth,.126,leftWidth/2,0,[194*scale,246*scale]);
  const panel=meters.glass(corner,top,180*post,512*post,.103,.293,0,0,[48*post,112*post]);
  rpm.glass(display,0,right,52*scale,rightWidth,.126*52/405,leftWidth/2,.126*(.5-220/405));
  rpm.glass(corner,gap,180*post,64*post,.103,.293*64/512,0,.293*(.5-80/512));
  const guide=guidance();
  const n=nav.c, c=meters.c, r=rpm.c;
  n.scale(scale,scale); c.scale(scale,scale);
  const leftHeader=frame(n,true), rightHeader=frame(c,false);
  const shade=c.createLinearGradient(0,0,180,512);
  shade.addColorStop(0,'#101620'); shade.addColorStop(.5,'#1c272a'); shade.addColorStop(1,'#0a1019');
  const last:Reading={gear:'P',speed:0,rpm:0,brake:false,lights:false,power:0,lift:0,steer:0};
  const next={...last};
  const values=[0,0,0,0];
  function revs() {
    r.setTransform(scale,0,0,scale,0,-194*scale);
    r.fillStyle=oil; r.fillRect(0,194,244,52);
    r.fillStyle=next.lights?'#172d29':'#ecf2e6'; r.fillRect(0,194,240,52);
    text(r,String(next.rpm),120,220,58,next.lights?white:oil,206);
    r.setTransform(post,0,0,post,0,gap-48*post);
    r.fillStyle=shade; r.fillRect(0,48,180,64);
    text(r,String(next.rpm),90,80,64,white,156);
  }
  function paint(old?:Reading) {
    // Match the HUD's 50 km/h and 1,900 rpm instrument limits.
    values[0]=Math.min(1,next.speed/50);
    values[1]=rpmSteps(next.rpm)/10;
    values[2]=Math.abs(next.power)/100;
    values[3]=next.lift/100;
    gauges(c,next,values,rightHeader,old);
    c.save(); c.setTransform(post,0,0,post,0,top);
    pillar(c,next,values,shade,old);
    c.restore();
  }
  revs(); paint();
  navigation(n,last,guide,leftHeader);
  let stamp=-Infinity, distance=0, outside=false, sampled=-Infinity;
  k.animate(panel,p=>{
    guide.advance(p);
    const exterior=k.ride && p.exterior;
    // Only the follower camera samples the lit cab at low frequency.
    const elapsed=p.time-stamp;
    if(exterior && outside && p.time>=sampled && p.time-sampled<.5 && p.lights===last.lights &&
       p.brake===last.brake && p.gear===last.gear && !p.parked) return;
    const returned=outside && !exterior;
    outside=exterior; sampled=p.time;
    next.gear=p.gear==='D'?'F':p.gear;
    next.speed=cabinKmh(p.speed);
    next.rpm=Math.round(Math.abs(p.rpm));
    next.power=Math.round(p.power*100);
    next.lift=Math.round(p.lift*100);
    next.steer=Math.round(p.steer*180/Math.PI);
    next.lights=p.lights; next.brake=p.brake;
    const status=last.gear!==next.gear || last.brake!==next.brake || last.lights!==next.lights;
    if(last.lights!==next.lights) {
      nav.material.color.setScalar(next.lights?.75:1);
      meters.material.color.copy(nav.material.color);
      rpm.material.color.copy(nav.material.color);
    }
    if(last.rpm!==next.rpm || last.lights!==next.lights) {
      revs();
      rpm.map.needsUpdate=true;
    }
    if(status || last.speed!==next.speed || !!last.rpm!==!!next.rpm ||
       rpmSteps(last.rpm)!==rpmSteps(next.rpm) ||
       last.power!==next.power || last.lift!==next.lift) {
      paint(last);
      meters.map.needsUpdate=true;
    }
    const moved=Math.abs(distance-p.metres)>.05;
    if(status || returned || elapsed<0 || last.steer!==next.steer ||
       last.lift!==next.lift || (moved && elapsed>=.08)) {
      navigation(n,next,guide,leftHeader,last);
      nav.map.needsUpdate=true;
      stamp=p.time; distance=p.metres;
    }
    Object.assign(last,next);
  });
}
