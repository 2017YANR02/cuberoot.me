import * as THREE from 'three';
import { block, place, strip } from '../cybercab/interior-forms';
import type { RoadKit, XYZ } from './kit';
import { pin, pivot, shell, type Trim } from './t-controls-forms';
import { stroke } from './t-controls-seat';

// Each switch has its own travel surface, but all keycap legends share a single
// alpha-tested atlas. Keep the markings legible at inspection distance.
function markings() {
  const glyphs=['1','2','3','4','+','−','△','↕','↑','↓','←','→','✓','×','◀','▶','◆','○','A','B','C','D','E','F','G','H','I','J','K'];
  const canvas=typeof document==='undefined'?null:document.createElement('canvas');
  let ink:THREE.MeshBasicMaterial|undefined;
  if(canvas) {
    canvas.width=512; canvas.height=256;
    const c=canvas.getContext('2d');
    if(c) {
      c.fillStyle='white'; c.font='bold 44px Arial, sans-serif';
      c.textAlign='center'; c.textBaseline='middle';
      glyphs.forEach((symbol,i)=>c.fillText(symbol,32+64*(i%8),34+64*Math.floor(i/8)));
      const map=new THREE.CanvasTexture(canvas);
      map.colorSpace=THREE.SRGBColorSpace;
      ink=new THREE.MeshBasicMaterial({map,alphaTest:.25,toneMapped:false});
    }
  }
  return (parent:THREE.Group,pos:XYZ,symbol:string,size:number,faceUp=false)=>{
    if(!ink) return;
    const index=glyphs.indexOf(symbol),g=new THREE.PlaneGeometry(size,size),uv=g.getAttribute('uv');
    for(let i=0;i<4;i++) uv.setXY(i,(index%8+uv.getX(i))/8,1-(Math.floor(index/8)+1-uv.getY(i))/4);
    place(parent,ink,g,pos).rotation.x=faceUp?-Math.PI/2:0;
  };
}
type Legend=ReturnType<typeof markings>;

function rocker(k:RoadKit,root:THREE.Group,label:Legend,mat:THREE.Material,
  pos:XYZ,w:number,h:number,mark:string,up=false) {
  const key=pivot(root,pos,up?-Math.PI/2:0);
  block(key,mat,[0,0,0],[w,h,.008],k.ride?0:.0024);
  label(key,[0,0,.0045],mark,Math.min(w,h)*.84);
}

// Curved palm grip, forefinger paddles and tilted thumb face. The eleven
// configurable controls are grouped separately from the orange speed keys.
function levers(k:RoadKit,root:THREE.Group,t:Trim,label:Legend) {
  const n=k.ride?12:32;
  for(const auxiliary of [false,true]) {
    const base=pivot(root,auxiliary?[.081,.003,-.108]:[-.091,.003,-.141]);
    shell(base,t.umber,[[-.004,.094,.091],[.005,.094,.091],[.007,.083,.08]],n);
    shell(base,t.sand,[[.006,.087,.083],[.012,.089,.084],[.014,.079,.073],
      [.017,.069,.065],[.02,.071,.067],[.023,.064,.06],[.025,.052,.05]],n);
    pin(base,k.rubber,[0,.024,0],[0,.027,0],.026,n);
    if(!k.ride) {
      for(const side of [-1,1]) {
        const x=side*.034;
        pin(base,k.black,[x,.011,.026],[x,.0162,.026],.0036,16);
        pin(base,k.alloy,[x,.0162,.026],[x,.0169,.026],.0026,6);
      }
    }
    const grip=pivot(base,[0,.024,0]);
    if(auxiliary) {
      shell(grip,k.rubber,[
        [0,.048,.044],[.012,.05,.042],[.032,.041,.036,.004,-.002],
        [.067,.035,.041,0,-.009],[.095,.039,.047,-.009,-.019],
        [.116,.046,.048,-.016,-.024],[.121,.036,.038,-.017,-.025],
      ],n,.78);
      const head=pivot(grip,[-.017,.116,-.019],-.83,-.42,.16);
      block(head,k.black,[0,0,0],[.057,.045,.037],.012);
      rocker(k,head,label,t.orange,[-.014,0,.018],.017,.03,'↕');
      for(const s of [-1,1]) rocker(k,head,label,k.rubber,[.009,.008*s,.018],.019,.014,s>0?'1':'2');
      if(!k.ride) block(grip,t.orange,[-.031,.095,-.039],[.021,.024,.012],.004);
      k.animate(grip,p=>{grip.rotation.x=(.5-p.lift)*.19;});
    } else {
      shell(grip,k.rubber,[
        [0,.046,.044],[.019,.049,.054,0,-.002],[.039,.045,.052,-.002,-.009],
        [.059,.042,.05,-.005,-.018],[.077,.051,.061,-.011,-.023],
        [.092,.068,.066,-.016,-.028],[.12,.078,.074,-.019,-.032],
        [.135,.073,.069,-.021,-.034],[.145,.057,.052,-.022,-.035],
        [.15,.034,.031,-.022,-.036],
      ],n,.7);
      strip(grip,t.orange,[[-.02,.002,.004],[-.026,.038,0],[-.027,.061,-.012],
        [-.041,.085,-.021],[-.055,.102,-.03]],.0038);
      const thumb=pivot(grip,[-.043,.11,-.006],-.45,-.77,-.26);
      block(thumb,k.black,[0,0,0],[.058,.070,.021],.008);
      for(const s of [-1,1]) {
        rocker(k,thumb,label,t.orange,[.011*s,.022,.011],.021,.014,s>0?'2':'1');
        rocker(k,thumb,label,k.rubber,[-.017,-.005+s*.008,.011],.012,.014,s>0?'A':'B');
        rocker(k,thumb,label,k.rubber,[.017,-.005+s*.008,.011],.012,.014,s>0?'C':'D');
      }
      rocker(k,thumb,label,t.orange,[.012,-.023,.011],.018,.013,'▶');
      pin(thumb,t.stone,[-.007,-.005,.012],[.007,-.005,.012],.011,n);
      if(!k.ride) for(let j=0;j<5;j++) {
        const a=j*.42-.84;
        block(thumb,t.umber,[0,-.005+.011*Math.sin(a),.012+.011*Math.cos(a)],
          [.014,.0014,.0014]);
      }
      const finger=pivot(grip,[-.012,.149,-.03],-1.23,.24,-.16);
      block(finger,k.black,[0,0,-.006],[.049,.055,.029],.006);
      for(let i=0;i<6;i++) rocker(k,finger,label,i%2?k.black:t.umber,
        [-.011+(i%2)*.022,.016-Math.floor(i/2)*.016,.009],.019,.014,'EFGHIJ'[i]);
      rocker(k,grip,label,k.black,[-.004,.109,.004],.018,.014,'K');
      if(!k.ride) block(grip,t.orange,[.005,.085,-.051],[.016,.029,.011],.004).rotation.x=-.33;
      k.animate(grip,p=>{grip.rotation.x=p.brake?.125:-.135*Math.max(0,p.power);grip.rotation.z=p.gear==='R'?.14:0;});
    }
  }
}

function switches(k:RoadKit,root:THREE.Group,t:Trim,label:Legend) {
  const panel=pivot(root,[.003,.008,.034],.057);
  block(panel,t.umber,[0,0,0],[.206,.011,.156],k.ride?0:.005);
  for(let i=0;i<5;i++) {
    const x=-.047+i*.028;
    block(panel,k.black,[x,.008,-.022],[.027,.011,.088],k.ride?0:.004);
    for(const s of [-1,1]) {
      const z=-.022+s*.026;
      label(panel,[x,.014,z],i===2?(s<0?'↑':'↓'):(s<0?'+':'−'),.015,true);
      if(!k.ride) block(panel,k.rubber,[x,.014,z+s*.014],[.019,.002,.002]);
    }
    label(panel,[x,.014,-.022],'○◆↕△✓'[i],.012,true);
    rocker(k,panel,label,i===0?t.red:k.rubber,[x,.009,.036],.026,.022,'△○↕◆✓'[i],true);
  }
  for(let j=0;j<4;j++) {
    rocker(k,panel,label,k.black,[-.084,.009,-.05+.031*j],.031,.029,String(j+1),true);
    rocker(k,panel,label,k.black,[.086,.009,-.052+.033*j],.023,.03,'↑✓↕↓'[j],true);
  }
  for(let j=0;j<2;j++) {
    const x=-.041+j*.05;
    block(panel,k.black,[x,.008,.062],[.046,.014,.029],k.ride?0:.003);
    block(panel,k.accent,[x,.018,.062],[.037,.016,.023],k.ride?0:.004).rotation.x=.15;
    if(!k.ride) for(let i=0;i<4;i++) block(panel,k.accent,[x,.026,.056+i*.004],[.034,.002,.0016]);
  }
  // Orange hand throttle at the inboard edge, fluted hitch wheel outboard.
  for(const s of [-1,1]) {
    const knob=pivot(root,[s*.119,.002,.011]);
    const mat=s<0?t.orange:k.rubber;
    pin(knob,mat,[-.013,0,0],[.013,0,0],.045,k.ride?12:40);
    if(s<0) {
      block(knob,mat,[0,.044,0],[.032,.011,.013],k.ride?0:.005);
      k.animate(knob,p=>{knob.rotation.x=.65-1.3*Math.max(0,p.power);});
    } else {
      if(!k.ride) for(let i=0;i<32;i++) {
        const a=i*Math.PI/16;
        block(knob,k.black,[0,.045*Math.cos(a),.045*Math.sin(a)],[.025,.002,.003]).rotation.x=a;
      }
      k.animate(knob,p=>{knob.rotation.x=1.24*p.lift;});
    }
  }
}

// 25.7 cm diagonal G5 display, quick keys, ball joint and routed loom.
function monitor(k:RoadKit,root:THREE.Group,t:Trim,label:Legend) {
  const screen=pivot(root,[.387,2.133,.094],-.32,-.50);
  block(screen,t.sand,[0,0,-.023],[.266,.168,.042],.009);
  block(screen,k.black,[0,0,-.005],[.260,.161,.010],.004);
  block(screen,t.umber,[0,-.099,-.018],[.219,.039,.032],.008);
  pin(screen,k.black,[-.088,-.099,-.009],[-.088,-.099,.006],.014,k.ride?10:28);
  label(screen,[-.088,-.099,.0065],'×',.019);
  for(let i=0;i<7;i++) for(let j=0;j<2;j++) {
    const symbol=j?'↑↓×←→✓↕':'○△◀▶◆+−';
    rocker(k,screen,label,k.black,[-.056+i*.025,-.091-.016*j,-.001],.023,.014,symbol[i]);
  }
  block(screen,t.umber,[0,-.02,-.053],[.107,.08,.029],k.ride?0:.009);
  pin(root,t.umber,[.406,1.826,.24],[.427,2.108,.039],.018,k.ride?8:24);
  pin(root,k.black,[.425,2.084,.055],[.427,2.109,.038],.027,k.ride?8:24);
  pin(root,t.sand,[.406,1.835,.232],[.41,1.894,.192],.029,k.ride?8:24,.024);
  if(!k.ride) {
    for(const s of [-1,1]) for(const v of [-1,1]) {
      const x=s*.107,y=v*.064;
      pin(screen,k.alloy,[x,y,-.043],[x,y,-.046],.0032,6);
    }
    for(let i=0;i<12;i++) block(screen,k.black,[-.082+i*.015,.059,-.044],[.01,.011,.002],.001);
    strip(root,k.rubber,[[.431,2.105,.033],[.473,2.051,.018],[.459,1.96,.13],
      [.432,1.898,.2],[.429,1.82,.274]],.006);
  }
  return screen;
}

export function consoleArm(k:RoadKit,t:Trim) {
  const root=pivot(k.part('console'),[0,0,0]);
  k.animate(root,p=>{root.position.y=stroke(p);});
  const label=markings();
  block(root,k.black,[.296,1.593,.844],[.19,.06,.111],k.ride?0:.009);
  pin(root,t.umber,[.368,1.567,.843],[.39,1.782,.772],.044,k.ride?10:24);
  const tray=pivot(root,[.397,1.838,.46],.093);
  tray.scale.x=.961;
  shell(tray,t.sand,[
    [-.146,.15,.29,0,.213],[-.129,.217,.386,0,.167],[-.086,.259,.576,0,.089],
    [-.034,.283,.669,0,.087],[-.011,.284,.682,0,.087],[0,.267,.664,0,.087],
  ],k.ride?16:44,.36);
  // Recessed access cover between the two gaiters and the display post.
  const cover=pivot(tray,[.004,.001,-.116]);
  block(cover,t.umber,[0,0,0],[.063,.005,.129],k.ride?0:.002);
  block(cover,t.sand,[0,.002,0],[.058,.005,.124],k.ride?0:.002);
  block(cover,t.umber,[0,.004,.049],[.022,.003,.006],k.ride?0:.001);
  if(!k.ride) {
    for(const x of [-.019,.019]) {
      pin(cover,t.umber,[x,.003,-.049],[x,.005,-.049],.004,14);
      pin(cover,k.alloy,[x,.005,-.049],[x,.0056,-.049],.0027,6);
    }
    shell(tray,t.umber,[[-.014,.285,.683,0,.087],[-.011,.285,.683,0,.087]],44,.36);
  }
  block(tray,t.umber,[0,.001,.26],[.248,.014,.312],k.ride?0:.006);
  block(tray,t.leather,[0,.025,.26],[.246,.055,.313],.024);
  if(!k.ride) {
    for(const s of [-1,1]) {
      strip(tray,t.seam,[[s*.102,.046,.111],[s*.11,.05,.132],[s*.11,.05,.387],[s*.101,.047,.408]],.0016);
      pin(root,k.alloy,[.368+s*.025,1.607,.83],[.368+s*.054,1.607,.83],.013,6);
    }
    strip(root,k.rubber,[[.255,1.572,.88],[.38,1.564,.945],[.414,1.62,.927],[.413,1.703,.794]],.013);
  }
  switches(k,tray,t,label);
  levers(k,tray,t,label);
  return monitor(k,root,t,label);
}
