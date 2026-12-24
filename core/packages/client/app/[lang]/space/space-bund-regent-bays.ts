import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { front, length, onFace, panel, ribbon, wall, type Face, type Plan } from './space-shanghai-block';
import { drum, pool, type Paint } from './space-bund-regent-kit';
import type { Vec3 } from './space-state';

// Curtain opening, furniture and the night switch must not change when a
// neighbouring room is added or when a new camera starts up.
export function occupancy(level:number,bay:number) {
  const v=8347.031*Math.sin(level*27.41+bay*47.834+18.37);
  return v-Math.floor(v);
}

// Sill-length sheers and the heavier curtains have different tracks. Each
// fold is broader at the weighted hem. The shared vertices keep the normals
// smooth even on the leeward side of a gather.
export function curtain(g:CityGeometry, face:Face, centre:number, width:number, y:number, h:number,
  z:number, seed:number, gathered:boolean, mat:THREE.Material) {
  const count=Math.max(3,Math.round(width/(gathered?.107:.168)));
  const n=3*count;
  const cloth=new THREE.PlaneGeometry(1,1,n,1);
  const p=cloth.attributes.position;
  for(let j=0;j<2;j++) for(let i=0;i<=n;i++) {
    const t=i/n;
    const phase=2*Math.PI*count*t+.33*Math.sin(19*t+seed)+seed;
    const edge=j*(.014*Math.cos(phase)+.007);
    const across=centre+width*(t-.5)*(1+.019*j);
    p.setXYZ(j*(n+1)+i,across,y+(j?.039+edge:h-.04),
      z+(.029+.009*j)*Math.cos(phase+j*.28)+.023*Math.sin(t*5+seed));
  }
  onFace(g,face,cloth,mat);
}

// Continuous cloth behind the radiused corner panes. With a plane per
// segment an oblique view would see daylight through every tangent seam.
function privacy(g:CityGeometry,path:Plan,y:number,h:number,m:Paint,style:number,shaft:boolean) {
  wall(g,path,y,y+h,m.windows,undefined,false);
  const a=path[0],b=path[1];
  if(shaft) {
    const face=front(a,b),w=length(a,b);
    panel(g,face,[w,h,.08],[0,y+h/2,-.22],m.dark);
    for(const hand of [-1,1]) {
      panel(g,face,[.044,h,.075],[hand*w*.252,y+h/2,-.115],m.brass);
    }
    return;
  }
  const mat=style%7<2?m.slate:style%5<2?m.lampshade:m.voile;
  if(path.length===2) {
    const face=front(a,b),w=length(a,b);
    curtain(g,face,0,w,y,h,-.254,style,false,mat);
    const hand=style%2?1:-1;
    const span=w*(.075+.047*(style%4));
    curtain(g,face,hand*(w-span)*.5,span,y,h,-.107,style+1,true,m.slate);
    return;
  }
  const fold=(height:number)=>{
    const points:Vec3[]=[];
    let run=0;
    for(let k=1;k<path.length;k++) {
      const a=path[k-1],b=path[k],face=front(a,b),w=length(a,b);
      const n=Math.ceil(w/.078);
      for(let j=k===1?0:1;j<=n;j++) {
        const wave=.033*Math.cos((run+j*w/n)*33.47+.16*height+style);
        points.push(face(w*(.5-j/n),height,-.164+wave));
      }
      run+=w;
    }
    return points;
  };
  ribbon(g,fold(y),fold(y+h),mat);
}

// A shallow physical room behind each of the central river bays gives the
// window seat, shades and bed different parallax. The walk-in rooms and
// penthouse omit these shells entirely and use the interior model instead.
function roomDepth(g:CityGeometry,face:Face,w:number,y:number,h:number,m:Paint,
  style:number,opening:number,lit:boolean) {
  const room=(size:Vec3,at:Vec3,mat:THREE.Material)=>panel(g,face,size,[at[0],y+at[1],at[2]],mat);
  const hand=style%2 ? 1 : -1;
  const bed=style%5<2;
  const run=w-.08;
  const head=style%3 ? m.slate : m.blue;
  room([run,h,.11],[0,h/2,-2.78],lit?m.rear:m.wood);
  room([run,.089,2.711],[0,h-.08,-1.41],lit?m.glow:m.soffit);
  room([run,.054,2.73],[0,.009,-1.42],m.deck);
  room([run-.3,.045,.068],[0,h-.149,-2.4],lit?m.led:m.nickel);
  room([run*.67,1.48,.046],[-hand*.1,1.62,-2.69],m.wood);
  room([run*.64,1.38,.058],[-hand*.1,1.62,-2.657],head);
  room([.048,1.38,.051],[-hand*run*.137,1.62,-2.62],m.gold);
  room([run*.79,.51,.54],[0,.345,-2.4],bed?m.blue:m.chair);
  room([run*.815,.05,.58],[0,.616,-2.4],m.marble);
  // The drapery gathers asymmetrically, independent of the lamp state.
  const gap=.21+.627*opening;
  const offset=hand*(.18+.074*(style%3));
  for(const side of [-1,1]) {
    room([.078,h,2.716],[side*(w/2-.043),h/2,-1.414],m.slate);
    const span=w*(1-gap)*(.5+offset*side);
    const hem=w*(.074+.021*((style+side+5)%3));
    curtain(g,face,side*(w-span)*.5,span,y,h,-.268,style+side,false,lit?m.lampshade:m.voile);
    curtain(g,face,side*(w-hem)*.5,hem,y,h,-.129,style-side,true,style%3?m.slate:m.wood);
    room([.217,h-.105,.035],[side*(w/2-.117),h/2,-.044],m.vent);
  }
  const p=hand*run*.288;
  if(lit) {
    pool(m,face(p,y+1.204,-2.194),1.492);
    pool(m,face(0,y+h-.412,-2.243),1.815);
    // Reflected ceiling light reaches the foreground upholstery. A
    // separate curtain channel carries light through the outward faces.
    pool(m,face(-p*.38,y+h-.649,-1.139),2.29+.93*opening,3.11);
  }
  drum(g,face(p,y+.83,-2.28),.074,.39,m.brass,.039,8);
  drum(g,face(p,y+1.215,-2.28),.252,.41,lit?m.light:m.voile,.186,10);
  if(style%5===4&&w>4) {
    // In the Bund-view room the tub is next to the glazed door, offset to
    // one side of a low divan. Keep a clear line to the lamps behind it.
    const bath=new THREE.LatheGeometry([
      [.31,.087],[.476,.298],[.547,.572],[.517,.584],[.424,.324],[.01,.195],
    ].map(([u,v])=>new THREE.Vector2(u,v)),18).scale(1.52,1,.801);
    onFace(g,face,bath.translate(-hand*1.045,y,-1.114),m.enamel);
    const foot=new THREE.CylinderGeometry(.317,.264,.092,12).scale(1.52,1,.801);
    onFace(g,face,foot.translate(-hand*1.045,y+.051,-1.114),m.frame);
    drum(g,face(-hand*1.87,y+.42,-1.54),.026,.751,m.brass,.026,8);
    room([.24,.041,.039],[-hand*1.759,.772,-1.54],m.nickel);
    room([1.071,.105,.522],[hand*.696,.062,-1.642],m.frame);
    room([1.18,.382,.622],[hand*.696,.29,-1.642],m.cushion);
    room([1.19,.318,.182],[hand*.69,.568,-1.889],m.cushion);
    room([.316,.314,.183],[hand*.509,.619,-1.703],m.green);
    drum(g,face(hand*.85,y+.278,-.906),.217,.522,m.frame,.055,8);
    drum(g,face(hand*.85,y+.564,-.906),.357,.036,m.clear,.357,16);
  } else if(bed) {
    room([1.595,.243,1.688],[0,.151,-1.387],m.wood);
    room([1.72,.268,1.843],[0,.391,-1.387],m.slate);
    room([1.774,.132,1.844],[0,.59,-1.378],m.cushion);
    room([1.792,.038,.445],[0,.67,-.831],style%2?m.blue:m.chair);
    for(const side of [-1,1]) room([.714,.151,.412],[.398*side,.73,-2.061],m.cushion);
  } else {
    const x=-hand*(style%3===1?.705:.424);
    room([1.156,.132,.752],[x,.101,-1.14],m.frame);
    room([1.26,.146,.87],[x,.234,-1.14],m.wood);
    room([1.31,.195,.86],[x,.398,-1.14],m.cushion);
    room([1.28,.472,.168],[x,.638,-1.488],style%3?m.chair:m.blue);
    room([.34,.32,.16],[x-hand*.375,.638,-1.36],m.cushion);
    drum(g,face(hand*.775,y+.316,-.856),.148,.53,m.brass,.076,8);
    drum(g,face(hand*.775,y+.598,-.856),.294,.043,m.marble,.294,12);
    room([.219,.035,.177],[hand*.734,.637,-.86],head);
  }
}

// A single hotel-room UV cell follows each of the virtual corner bays.
// The integer part keeps the pattern independent of floor height.
export function suiteGlass(g: CityGeometry, path: Plan, y: number, h: number, i: number, id: number,
  m: Paint, mode: 'room' | 'depth' | 'screen' | 'shaft' = 'room') {
  const width=path.slice(1).reduce((v,p,k)=>v+length(path[k],p),0);
  const style=Math.floor(occupancy(i+12,id)*33);
  const south=id>=21&&id<=26;
  const slider=mode!=='screen'&&mode!=='shaft'&&i>0&&id>=20&&id<40;
  if(mode==='shaft'||(mode==='room'&&occupancy(i+16,id)>.314)) {
    privacy(g,path,y,h,m,style,mode==='shaft');
  } else if(mode==='room') {
    const row=(height: number): Vec3[]=>path.map(([x,z])=>[x,height,z]);
    ribbon(g,row(y),row(y+h),m.room,(u,v)=>[id+.998-.996*u/width,i+.002+.996*v]);
  } else if(mode==='depth') {
    wall(g,path,y,y+h,m.windows,undefined,false);
    const lit=!south||occupancy(i,id)<.657;
    roomDepth(g,front(path[0],path[1]),width,y,h,m,style,occupancy(i+5,id),lit);
  } else {
    wall(g,path,y,y+h,m.vent,undefined,false);
  }
  const straight=path.length===2;
  const mullion=straight ? .078 : .059;
  for(let k=1;k<path.length;k++) {
    const a=path[k-1],b=path[k],span=length(a,b),face=front(a,b);
    const post=straight ? (i%3===1?-.06:.06) : -span*.5;
    if(straight||k%2===0) {
      panel(g,face,[mullion,h,.097],[post,y+h/2,.021],m.frame);
      if(straight) panel(g,face,[.024,h,.012],[post,y+h/2,.074],m.nickel);
    }
    if(!slider&&mode!=='screen') panel(g,face,[span+.008,.049,.068],[0,y+h-.515,.021],m.frame);
    if(!straight) continue;
    const half=span/2-.044;
    for(const side of [-1,1]) panel(g,face,[.089,h,.12],[side*half,y+h/2,.006],m.frame);
    panel(g,face,[span,.081,.122],[0,y+.041,.013],m.brass);
    if(slider) {
      // Staggered tracks and bronze pulls stay inside the terrace rail.
      const handle=post+.092*(i%2?1:-1);
      panel(g,face,[span,.103,.211],[0,y+h-.057,.033],m.brass);
      panel(g,face,[span,.029,.062],[0,y+.024,.101],m.nickel);
      for(const yOffset of [.926,1.272]) {
        panel(g,face,[.024,.025,.085],[handle,y+yOffset,.061],m.brass);
      }
      panel(g,face,[.026,.411,.027],[handle,y+1.099,.105],m.nickel);
    }
  }
}
