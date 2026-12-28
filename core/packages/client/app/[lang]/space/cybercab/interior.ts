import * as THREE from 'three';
import { screen, type CabKit, type XYZ } from './kit';
import { belt, doorFront, doorTop, sideX } from './shell-profile';
import { block, mould, outline, place, strip, surface } from './interior-forms';

// Cybercab Rider Guide, "Cybercab Overview" and "Cabin Comfort". The two
// vents, overhead controls and under-screen switches follow the guide.
// Sections, coverings, fasteners and hidden mounts are visual estimates.
const pi=Math.PI;
const sides=[-1,1];
const material=(color:number,roughness:number,metalness=0,light=.05)=>
  new THREE.MeshStandardMaterial({color,roughness,metalness,emissive:color,emissiveIntensity:light});

// A tile of crossed threads on the fascia. Use the same small mip chain
// for the colour and relief so the weave resolves into satin at a distance.
function weave(panel:THREE.Mesh, fabric:THREE.MeshStandardMaterial) {
  const size=64, data=new Uint8Array(size*size*4);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const over=((x>>2)+(y>>2))%2;
    const u=over ? x : y, v=over ? y : x;
    const c=231+17*Math.sin((u%4+.5)*pi/4)-6*Math.cos(v*pi/4);
    data.set([c,c,c,255],4*(x+y*size));
  }
  const tile=new THREE.DataTexture(data,size,size);
  tile.colorSpace=THREE.SRGBColorSpace;
  tile.wrapS=tile.wrapT=THREE.RepeatWrapping;
  tile.minFilter=THREE.LinearMipmapLinearFilter;
  tile.magFilter=THREE.LinearFilter;
  tile.generateMipmaps=true;
  tile.anisotropy=4;
  tile.needsUpdate=true;
  fabric.map=fabric.bumpMap=tile;
  fabric.bumpScale=.0004;
  const {position,uv}=panel.geometry.attributes;
  for (let i=0;i<uv.count;i++) {
    uv.setXY(i,position.getX(i)/.032,(position.getY(i)+position.getZ(i)*.28)/.032);
  }
}

function finishes(k:CabKit) {
  return {
    hide:material(0x313339,.61,0,k.ride?.16:.045),
    wool:material(0x212329,.97),
    suede:material(0x53545a,.91),
    ivory:material(0xdfded4,.58,0,k.ride?.18:.065),
    steel:material(0xb0a99a,.27,.72),
    alloy:k.alloy,
    dark:k.black,
    rubber:k.rubber,
    vent:material(0x101217,.69),
    lens:material(0x111925,.12,.22),
    light:material(0xffc688,.4,.03,.87),
    milk:material(0xffefce,.48,0,.42),
  };
}
type Finish=ReturnType<typeof finishes>;

function dashboard(k:CabKit, m:Finish) {
  const dash=k.part('cockpit');
  // Cross-sections run from the cabin-facing edge up, then towards the
  // windscreen. The fascia wraps towards each door without a flat centre seam.
  function fascia(mat:THREE.Material, section:[number,number][], width=.732) {
    return surface(dash,mat,32,section.length,(u,v)=>{
      const f=u*2-1, t=f*f;
      const [z,y]=section[Math.round(v*section.length)];
      return [width*f,y+.007*t,z+(.051*t+.019*t*t)*Math.min(1,(z+.96)/.22)];
    },true);
  }
  fascia(m.hide,[
    [-.698,.801],[-.698,.808],[-.701,.814],[-.709,.818],[-.734,.821],
    [-.815,.828],[-.899,.832],[-.935,.831],[-.948,.821],[-.949,.804],
    [-.923,.784],[-.773,.781],[-.710,.791],[-.701,.795],
  ]);
  fascia(m.vent,[[-.737,.747],[-.737,.804],[-.915,.797],[-.914,.737]]);
  fascia(m.dark,[
    [-.701,.734],[-.717,.743],[-.906,.752],[-.919,.696],[-.909,.618],
    [-.865,.591],[-.764,.602],[-.726,.618],[-.695,.657],[-.688,.711],
  ]);
  const insert=fascia(m.ivory,[
    [-.673,.728],[-.674,.748],[-.680,.754],[-.696,.756],[-.751,.757],
    [-.777,.751],[-.757,.691],[-.715,.656],[-.7,.658],[-.686,.671],
    [-.677,.692],
  ]);
  weave(insert,m.ivory);
  fascia(m.steel,[[-.679,.754],[-.681,.757],[-.705,.760],[-.745,.759],[-.736,.754]]);
  fascia(m.light,[[-.6995,.794],[-.7005,.797],[-.709,.798],[-.708,.793]]);
  fascia(m.vent,[[-.707,.764],[-.702,.767],[-.734,.771],[-.741,.769]]);
  fascia(m.suede,[[-.706,.779],[-.704,.782],[-.739,.784],[-.74,.781]]);
  // The windshield is crowned, so a straight extrusion across the cowl
  // leaves a sliver of road visible below the hood from either seat.
  const base=belt(doorFront), edge=sideX(doorFront,base);
  surface(dash,m.hide,32,9,(u,v)=>{
    const t=2*u-1, x=t*THREE.MathUtils.lerp(.739,.955*edge,v);
    const top=base+.064*(1-(x/edge)**2)-.003;
    const y=THREE.MathUtils.lerp(.824+.006*t*t,top,v**1.8);
    return [x,y,THREE.MathUtils.lerp(-.85+.030*t*t,doorFront,v)];
  });
  for (const s of sides) {
    for (let n=0;n<17;n++) {
      const x=s*(.216+n*.0295), t=(x/.732)**2;
      block(dash,m.dark,[x,.776+.007*t,-.726+.050*t+.019*t*t],[.0021,.038,.032]).rotation.y=-s*.15*t;
    }
    // A demister cut-out on each side of the cowl, with recessed fins.
    const defroster=mould(dash,m.vent,outline(.342,.034,.016),[s*.397,.8304,-.806],.008,.001);
    defroster.rotation.set(-pi/2+.064,-s*.013,0);
    for (const q of [-1,0,1]) {
      block(dash,m.hide,[s*.397,.8307-.00052*q,-.806+.008*q],[.315,.0015,.0023]).rotation.z=s*.013;
    }
    const endcap=mould(dash,m.vent,outline(.072,.029,.014),[s*.661,.8385,-.798],.009,.0014);
    endcap.rotation.set(-pi/2,0,s*.63);
    for (let i=-2;i<=2;i++) {
      const a=s*.63;
      block(dash,m.hide,[s*.661+i*.011*Math.cos(a),.8387,-.798-i*.011*Math.sin(a)],
        [.0019,.0017,.018]).rotation.y=a;
    }
    block(dash,m.vent,[s*.711,.682,-.728],[.04,.143,.188],.018);
    // Recessed light source. No additional light or shadow map per passenger.
    block(dash,m.light,[s*.353,.600,-.785],[.206,.003,.009]);
    block(dash,m.rubber,[s*.716,.491,-.84],[.052,.372,.194],.018).rotation.x=.081;
  }
  const join=Array.from({length:26},(_,i):XYZ=>{
    const f=i/12.5-1, t=f*f;
    return [.719*f,.8205+.007*t,-.721+.051*t+.019*t*t];
  });
  strip(dash,m.rubber,join,.00165);
  if (!k.ride) {
    // Concealed cross-car tube, end flanges and defroster ducts. Visible when removed.
    place(dash,m.steel,new THREE.CylinderGeometry(.029,.029,1.284,16),[0,.657,-.923]).rotation.z=pi/2;
    for (const s of sides) {
      block(dash,m.dark,[s*.623,.684,-.924],[.074,.152,.061],.008);
      block(dash,m.vent,[s*.356,.731,-.903],[.226,.179,.078],.029).rotation.x=.17;
      for (const dy of [-.038,.038]) {
        place(dash,m.alloy,new THREE.CylinderGeometry(.008,.008,.009,6),[s*.623,.684+dy,-.958]).rotation.x=pi/2;
      }
    }
  }
}

function touchscreen(k:CabKit,m:Finish) {
  const g=new THREE.Group();
  const {x,y,z,width:w,height:h,tilt}=screen;
  g.position.set(x,y,z);
  g.rotation.x=tilt;
  k.part('display').add(g);
  // Keep the image plane entirely in front of the cover glass at local Z=0.
  mould(g,m.dark,outline(w+.003,h+.003,.013),[0,0,-.013],.016,.0026);
  mould(g,m.steel,outline(w+.016,h+.016,.014),[0,0,-.0055],.014,.0012);
  mould(g,m.lens,outline(w+.016,h+.016,.014),[0,0,-.0018],.004,.0008);
  block(g,m.dark,[0,0,-.062],[.102,.094,.078],.014);
  block(g,m.steel,[0,0,-.034],[.144,.113,.014],.006);
  for (const s of sides) {
    block(g,m.vent,[s*.082,-.139,-.024],[.073,.026,.04],.007);
    // Window rocker and inset USB-C port, a mirrored control for each passenger.
    block(g,m.hide,[s*.099,-.14,-.004],[.025,.02,.012],.003).rotation.x=-.34;
    block(g,m.steel,[s*.099,-.146,.003],[.02,.003,.002]);
    mould(g,m.steel,outline(.012,.006,.0029),[s*.067,-.139,-.0025],.003,.0003);
    mould(g,m.vent,outline(.0102,.0047,.0023),[s*.067,-.139,-.002],.002,.0002);
    block(g,m.suede,[s*.067,-.139,-.0019],[.007,.001,.0014]);
    if (k.ride) continue;
    for (let i=-1;i<=1;i++) {
      block(g,m.vent,[s*.158,.041+.006*i,-.029],[.042,.0021,.0011]);
    }
    for (const sign of sides) {
      place(g,m.rubber,new THREE.CylinderGeometry(.003,.003,.0018,8),
        [s*.061,sign*.045,-.041]).rotation.x=pi/2;
    }
  }
}

function consoleTray(k:CabKit,m:Finish) {
  const unit=k.part('trim');
  // The two bores continue through the top moulding to a rubber floor.
  const centres=[-.207,-.085];
  block(unit,m.wool,[0,.386,.044],[.132,.168,.497],.019);
  block(unit,m.dark,[0,.476,.017],[.155,.117,.594],.025);
  block(unit,m.hide,[0,.538,.019],[.166,.029,.601],.012);
  const top=outline(.163,.269,.031);
  for (const z of centres) {
    const hole=new THREE.Path();
    hole.absarc(0,-z-.146,.046,0,pi*2,true);
    top.holes.push(hole);
  }
  mould(unit,m.dark,top,[0,.631,-.146],.08,.0015).rotation.x=-pi/2;
  const liner=m.rubber.clone();
  liner.side=THREE.DoubleSide;
  for (const z of centres) {
    const rim=new THREE.LatheGeometry([
      [.039,.551],[.039,.561],[.042,.624],[.043,.629],[.045,.631],
      [.047,.6315],[.049,.631],[.05,.63],
    ].map(([r,y])=>new THREE.Vector2(r,y)),k.ride?28:44);
    // The lathed bore must face inwards. Use the same lining on both
    // sides of the lip to keep its rolled edge visible below the tray.
    place(unit,liner,rim,[0,0,z]);
    place(unit,m.vent,new THREE.CylinderGeometry(.039,.039,.004,32),[0,.555,z]);
    place(unit,m.steel,new THREE.TorusGeometry(.049,.00075,5,42),[0,.6313,z]).rotation.x=pi/2;
    for (let i=0;i<3;i++) {
      const t=i*2*pi/3;
      const grip=block(unit,m.rubber,[.041*Math.sin(t),.598,z+.041*Math.cos(t)],[.02,.027,.011],.005);
      grip.rotation.y=t;
    }
    for (const r of [.015,.026]) {
      place(unit,m.rubber,new THREE.TorusGeometry(r,.001,5,26),[0,.557,z]).rotation.x=pi/2;
    }
  }
  block(unit,m.dark,[0,.582,.157],[.169,.094,.327],.022);
  block(unit,m.steel,[0,.626,.157],[.169,.008,.325],.004);
  block(unit,m.hide,[0,.653,.157],[.17,.06,.33],.022);
  for (const s of sides) {
    const x=s*.071;
    strip(unit,m.suede,[[x,.669,-.007],[x,.679,.004],[x,.682,.026],
      [x,.682,.289],[x,.679,.306],[x,.669,.32]],.00115);
    if (!k.ride) for (let i=0;i<31;i++) {
      block(unit,m.suede,[x*.913,.6831,.019+i*.009],[.00088,.00046,.0049]);
    }
  }
}

function cabinLiner(k:CabKit,m:Finish) {
  const trim=k.part('trim');
  block(trim,m.wool,[0,.302,-.134],[1.49,.021,1.573],.009);
  block(trim,m.wool,[0,.486,-.888],[1.454,.378,.071],.013).rotation.x=-.169;
  for (const s of sides) {
    block(trim,m.dark,[s*.731,.318,-.08],[.051,.04,1.624],.009);
    block(trim,m.steel,[s*.731,.339,-.07],[.023,.003,.817],.001);
    mould(trim,m.rubber,outline(.566,.568,.061),[s*.349,.319,-.524],.008,.0016).rotation.x=-pi/2;
    for (let i=0;i<9;i++) {
      block(trim,m.wool,[s*.349,.3199,-.708+i*.025],[.404,.002,.006],.001);
    }
    // Small sill transitions hide the ends of the carpet when the doors lift.
    for (const end of sides) {
      block(trim,m.rubber,[s*.729,.322,end===-1?-.859:.622],[.069,.067,.147],.02);
    }
  }
  // Follow the roof crown, with a separate surface offset from the body shell.
  function ceiling(t:number,z:number):XYZ {
    const edge=doorTop(z);
    return [t*sideX(z,edge),edge+.064*(1-t*t)-.027,z];
  }
  surface(trim,m.suede,18,21,(u,v)=>ceiling((u*2-1)*.976,-.171+v*.896));
  for (const s of sides) {
    const seam=Array.from({length:23},(_,i)=>ceiling(.924*s,-.165+i*.04));
    strip(trim,m.hide,seam,.0035);
  }
  // Closed bulkhead behind the two seats, before the rear storage bay.
  const wall:[number,number,number][]=[
    [.687,.309,.736],[.735,.312,.736],[.731,.897,.741],[.729,1.216,.579],
    [.717,1.229,.575],[.682,1.22,.573],[.657,1.181,.593],
    [.629,.935,.716],[.589,.669,.728],[.579,.381,.734],[.59,.313,.735],
  ];
  surface(trim,m.wool,22,wall.length,(u,v)=>{
    const [z,y,r]=wall[Math.round(v*wall.length)], t=u*2-1;
    return [t*r,y+(y>1.1?.063*(1-t*t):0),z];
  },true);
  block(trim,m.hide,[0,.867,.615],[1.394,.195,.044],.021).rotation.x=.125;
  block(trim,m.steel,[0,.962,.606],[1.345,.004,.009],.0017);
  for (const s of sides) {
    block(trim,m.vent,[s*.408,.889,.594],[.366,.079,.02],.01).rotation.x=.125;
    for (let i=0;i<6;i++) {
      block(trim,m.dark,[s*.408,.857+i*.011,.581+i*.0014],[.335,.004,.007]);
    }
  }
}

function roofControls(k:CabKit,m:Finish) {
  const trim=k.part('trim');
  const shape=(mat:THREE.Material,x:number,y:number,z:number,w:number,d:number,r:number,h:number)=>
    mould(trim,mat,outline(w,d,r),[x,y,z],h,.001).rotation.x=pi/2;
  shape(m.hide,0,1.348,-.007,.28,.165,.036,.031);
  shape(m.vent,0,1.344,-.005,.272,.157,.034,.007);
  shape(m.dark,0,1.343,.013,.258,.105,.025,.006);
  for (const s of sides) {
    shape(m.steel,s*.079,1.341,.011,.077,.054,.021,.006);
    shape(m.milk,s*.079,1.339,.011,.072,.049,.019,.006);
    for (let i=0;i<5;i++) {
      block(trim,m.vent,[s*.066+i*.007*s,1.343,-.062],[.0027,.003,.012],.001);
    }
  }
  // Local +Z aims rearward into the passenger cell.
  const camera=block(trim,m.rubber,[0,1.337,-.062],[.052,.027,.034],.012);
  camera.rotation.x=.78;
  for (const [r,y,z,mat] of [
    [.012,1.329,-.054,m.steel],[.0102,1.327,-.052,m.lens],[.0058,1.326,-.051,m.dark],
  ] as const) {
    place(trim,mat,new THREE.CylinderGeometry(r,r,.005,20),[0,y,z]).rotation.x=-.78;
  }
  const red=material(0xad2722,.44,.07,.24);
  place(trim,m.steel,new THREE.CylinderGeometry(.023,.023,.007,8),[0,1.339,.018]).rotation.y=pi/8;
  place(trim,red,new THREE.CylinderGeometry(.021,.021,.007,8),[0,1.337,.018]).rotation.y=pi/8;
  // White stop symbol on the fixed overhead emergency switch.
  block(trim,m.milk,[0,1.3333,.018],[.011,.001,.011],.0004);
}

export function buildInterior(k:CabKit) {
  const m=finishes(k);
  dashboard(k,m);
  touchscreen(k,m);
  cabinLiner(k,m);
  consoleTray(k,m);
  roofControls(k,m);
}
