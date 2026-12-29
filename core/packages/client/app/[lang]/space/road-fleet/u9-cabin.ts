import * as THREE from 'three';
import { block, outline, place, strip, surface } from '../cybercab/interior-forms';
import { u9Pedals, u9Pivot } from './driver-pedals';
import { specs, type RoadKit, type XYZ } from './kit';
import { displays, legends } from './u9-cabin-displays';
import { buckets } from './u9-cabin-seats';
import { wheelCenter, wheelTilt, wheelSection } from './u9-cabin-wheel';

// The U9 Xtreme press cockpit and the Beijing 2026 exhibition car inform the
// flat-bottomed wheel, floating cluster, rising console and gold detailing.
// Dimensions, hidden supports and upholstery sections are visual estimates.
// https://www.automobileawards.com/candidats/byd-yangwang-u9-xtreme
// https://www.bitauto.com/article/1003109419446/
const pi=Math.PI, sides=[-1,1];
const driverX=specs.u9x.eye[0];
type Pair=[number,number];
type Mat=THREE.Material;
const finish=(color:number,roughness:number,metalness=0,glow=.08)=>
  new THREE.MeshStandardMaterial({color,roughness,metalness,emissive:color,emissiveIntensity:glow});

function finishes(k:RoadKit) {
  const hide=finish(0x333239,.57,.04,k.ride?.25:.1);
  const suede=finish(0x48444a,.92,.01,k.ride?.18:.067);
  // One filtered swatch gives the hide its grain and the seat inserts their
  // perforations. No extra texture is uploaded in the driving view.
  if(!k.ride) {
    const data=new Uint8Array(64*64*4);
    for(let i=0;i<data.length;i+=4) {
      const x=i/4%64,y=i>>8;
      const distance=Math.hypot((x+4*((y>>3)%2))%8-3.5,y%8-3.5);
      const grain=Math.round((224+((x*113+y*71+x*y*83)%32))*
        (.19+.81*THREE.MathUtils.smoothstep(distance,.68,1.76)));
      data.set([grain,grain,grain,255],i);
    }
    const tex=new THREE.DataTexture(data,64,64);
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.repeat.set(12,6); tex.magFilter=THREE.LinearFilter;
    tex.minFilter=THREE.LinearMipmapLinearFilter; tex.generateMipmaps=true;
    tex.needsUpdate=true;
    hide.bumpMap=suede.bumpMap=suede.map=tex;
    hide.bumpScale=.00015; suede.bumpScale=.00034;
  }
  return {hide,suede,mark:legends(),gold:finish(0xe2ba76,.3,.62,.15),
    lens:finish(0x0c111a,.15,.32), red:finish(0xdb1822,.29,.19,.45),
    backlit:finish(0xf3f7fa,.45,.16,.72)};
}
type Finishes=ReturnType<typeof finishes>;

function mount(parent:THREE.Group,at:XYZ,tilt=0) {
  const anchor=new THREE.Group();
  anchor.position.set(...at); anchor.rotation.x=tilt;
  parent.add(anchor);
  return anchor;
}

// Cut the facing from its actual profile. Keep the front surface exactly at
// local Z=0, as several thin inserts register against it.
function facing(g:THREE.Group,m:Mat,at:XYZ,path:THREE.Shape|Pair[],depth:number,edge=0) {
  const shape=path instanceof THREE.Shape?path:new THREE.Shape(path.map(([x,y])=>new THREE.Vector2(x,y)));
  const geo=new THREE.ExtrudeGeometry(shape,{depth:depth-2*edge,bevelEnabled:edge>0,
    bevelThickness:edge,bevelSize:edge,bevelSegments:2,curveSegments:edge?4:1});
  geo.translate(0,0,edge-depth);
  return place(g,m,geo,at);
}

function disc(g:THREE.Group,m:Mat,at:XYZ,r:number,h:number,n:number) {
  const part=place(g,m,new THREE.CylinderGeometry(r,r,h,n),at);
  part.rotation.x=pi/2;
  return part;
}

function steering(k:RoadKit,m:Finishes) {
  const base=mount(k.part('wheel'),wheelCenter,wheelTilt);
  const rim=mount(base,[0,0,0]);
  k.motion(rim,'driver',1,[0,0,1]);
  const n=k.ride?32:64;
  disc(base,k.black,[0,0,-.196],.053,.29,n);
  disc(base,k.rubber,[0,0,-.074],.063,.063,n);
  disc(base,k.carbon,[0,0,-.041],.06,.022,n);
  const steps=k.ride?48:128;
  const ring=Array.from({length:steps+1},(_,i)=>wheelSection(i/steps).point);
  const radial=k.ride?10:20;
  const grip=surface(rim,m.hide,steps,radial+1,(u,v)=>ring[Math.round(u*steps)](v*2*pi));
  // UV seams have independent vertices. Smooth both edges of the leather tube.
  const normals=grip.geometry.getAttribute('normal');
  const stitchNormals=(a:number,b:number)=>{
    const v=new THREE.Vector3().fromBufferAttribute(normals,a)
      .add(new THREE.Vector3().fromBufferAttribute(normals,b)).normalize();
    normals.setXYZ(a,v.x,v.y,v.z); normals.setXYZ(b,v.x,v.y,v.z);
  };
  for(let i=0;i<=steps;i++) stitchNormals(i*(radial+1),i*(radial+1)+radial);
  for(let i=0;i<=radial;i++) stitchNormals(i,i+steps*(radial+1));
  // Follow the leather's actual surface, including the thumb swells. Sample
  // one continuous ribbon for smooth normals, then omit every other span.
  const count=k.ride?96:128;
  const thread=Array.from({length:count*2},(_,i)=>wheelSection((Math.floor(i/2)+(i%2?.77:.23))/count).point);
  for(const a of k.ride?[2.49]:[2.43,2.61]) {
    const row=surface(rim,m.gold,thread.length-1,2,(u,v)=>
      thread[Math.round(u*(thread.length-1))](a+(v-.5)*(k.ride?.072:.048),.00026));
    const index:number[]=[];
    for(let j=0;j<count*4;j+=4) index.push(j,j+2,j+1,j+1,j+2,j+3);
    row.geometry.setIndex(index);
  }
  if(!k.ride) {
    for(const i of [15,51,77,113]) {
      strip(rim,k.rubber,Array.from({length:21},(_,j)=>ring[i](j*pi/10,.00015)),.00085);
    }
  }
  for(const s of sides) {
    const spoke=(points:Pair[]):Pair[]=>points.map(([x,y])=>[s*x,y]);
    const lip=k.ride?0:.0012;
    facing(rim,k.carbon,[0,0,.01],spoke([[.027,.048],[.134,.027],[.158,.013],[.16,-.023],
      [.115,-.022],[.061,-.012],[.048,-.047],[.021,-.14],[.009,-.141],[.016,-.05]]),.033,lip);
    facing(rim,m.gold,[0,0,.011],spoke([[.067,.034],[.133,.022],[.147,-.015],[.067,-.01]]),.007,lip);
    facing(rim,m.lens,[0,0,.013],spoke([[.07,.031],[.131,.02],[.143,-.013],[.07,-.008]]),.007,lip);
    // Roller, stepped thumb keys and two wing-mounted stalks.
    const roller=place(rim,k.alloy,new THREE.CylinderGeometry(.007,.007,.012,k.ride?10:22),
      [s*.106,.006,.015]);
    roller.rotation.z=pi/2;
    for(const sign of sides) {
      block(rim,m.backlit,[s*.106,.006+sign*.013,.014],[.006,.001,.001]);
      if(sign>0) block(rim,m.backlit,[s*.106,.019,.014],[.001,.006,.001]);
      if(!k.ride) {
        const x=s*(.106+sign*.02);
        strip(rim,m.backlit,[[x,.003,.014],[x+sign*s*.003,.006,.014],[x,.009,.014]],.00061);
      }
    }
    const lever=mount(base,[s*.092,.006,-.096]);
    lever.rotation.z=s*.19;
    place(lever,k.black,new THREE.CylinderGeometry(.009,.011,.112,k.ride?8:22),[0,0,0]).rotation.z=pi/2;
    place(lever,k.rubber,new THREE.CylinderGeometry(.012,.014,.042,k.ride?8:22),
      [s*.044,0,0]).rotation.z=pi/2;
    block(lever,k.alloy,[s*.066,0,0],[.003,.02,.016],k.ride?0:.0013);
    for(let j=-2;j<=2;j++) {
      // The roller itself closes both ends of each narrow knurled band.
      place(rim,k.black,new THREE.CylinderGeometry(.00735,.00735,.00076,k.ride?10:22,1,true),
        [s*.106+j*.002,.006,.015]).rotation.z=pi/2;
    }
    if(!k.ride) {
      for(const x of [.03,.035,.05]) {
        place(lever,k.alloy,new THREE.CylinderGeometry(.0133,.0133,.0009,18),[s*x,0,0]).rotation.z=pi/2;
      }
    }
    // A continuous carrier follows the pad and closes the gaps between keys.
    facing(rim,k.carbon,[0,0,-.012],spoke([[.062,-.008],[.096,-.012],[.09,-.036],
      [.076,-.061],[.053,-.082],[.026,-.055]]),.012);
    for(let i=0;i<3;i++) {
      const a=.315+.302*i,x=s*.084*Math.cos(a),y=-.084*Math.sin(a);
      const key=mount(rim,[x,y,-.009]);
      key.rotation.z=s*(pi/2-a);
      block(key,m.lens,[0,0,0],[.024,.021,.011],k.ride?0:.004);
      const symbols=s<0?['lamp','plus','minus'] as const:['speaker','phone','voice'] as const;
      m.mark?.(key,symbols[i],[0,0,.006],.0135);
    }
  }
  block(rim,k.carbon,[0,-.139,.003],[.053,.021,.018],k.ride?0:.005);
  // The horn pad has a deep turned edge and a recessed centre medallion.
  disc(rim,k.black,[0,0,-.005],.072,.043,n);
  const pad=new THREE.LatheGeometry([[.071,.012],[.071,.019],[.068,.025],[.064,.029],
    [.056,.031],[.043,.03],[.037,.026],[.035,.024]].map(([r,z])=>new THREE.Vector2(r,z)),n);
  place(rim,m.hide,pad,[0,0,0]).rotation.x=pi/2;
  disc(rim,m.gold,[0,0,.021],.0365,.007,n);
  disc(rim,m.lens,[0,0,.024],.0338,.003,n);
  for(const s of sides) {
    const crest:Pair[]=[[-.018,.012],[-.014,.008],[-.009,.009],[-.006,.015],[-.005,.023],
      [-.002,.021],[.001,.014],[.002,.007],[0,0],[-.003,-.007]];
    strip(rim,k.alloy,crest.map(([x,y]):XYZ=>[s*x,s*y,.026]),.00146);
  }
  facing(rim,m.red,[0,0,.016],[[-.034,-.062],[-.023,-.086],[.023,-.086],[.034,-.062]],.016,k.ride?0:.0018);
  place(rim,m.backlit,new THREE.TorusGeometry(.005,.0008,4,k.ride?9:18,1.58*pi),
    [0,-.077,.017]).rotation.z=.71*pi;
  block(rim,m.backlit,[0,-.073,.017],[.0015,.006,.001]);
}

function dashboard(k:RoadKit,m:Finishes) {
  const dash=k.part('dash');
  // Sweep cross sections from door to door. The leather lip curls down in
  // the middle to meet the inclined bridge, leaving two separate footwells.
  const arc=(x:number)=>Math.exp(-(((Math.abs(x)-.368)/.254)**2));
  const wing=(x:number)=>.69+.097*arc(x);
  const front=(x:number)=>-.404-.093*arc(x)+.055*(x/.708)**4;
  const cols=k.ride?20:52;
  function contour(x:number,z:number,y:number):XYZ {
    // Pull the forward boundary in at the A pillars following the screen.
    const t=Math.min(1,Math.max(0,(-z-.08)/.28));
    return [x,THREE.MathUtils.lerp(wing(x)+y,.742+y,t),
      THREE.MathUtils.lerp(front(x),-.509+.138*(x/.708)**2,t)+z];
  }
  function fascia(material:Mat,section:Pair[]) {
    const piece=surface(dash,material,cols,section.length,(u,v)=>
      contour(.708*(2*u-1),...section[Math.round(v*section.length)]),true);
    if(!k.ride && material===m.suede) {
      const {position,uv}=piece.geometry.attributes;
      for(let i=0;i<(cols+1)*section.length;i++) uv.setX(i,position.getX(i)/.624);
    }
  }
  fascia(m.hide,[[-.018,.002],[-.018,.014],[-.029,.024],[-.059,.032],
    [-.113,.036],[-.24,.026],[-.323,.008],[-.36,-.004],[-.36,-.052],[-.084,-.052]]);
  fascia(k.carbon,[[-.009,-.067],[-.012,-.006],[-.02,.006],[-.085,-.004],
    [-.136,-.099],[-.038,-.108]]);
  fascia(k.black,[[-.022,-.199],[-.016,-.085],[-.073,-.081],[-.318,-.141],
    [-.318,-.242],[-.202,-.255],[-.089,-.246]]);
  fascia(m.suede,[[.005,-.17],[.013,-.142],[.01,-.093],[.003,-.082],
    [-.069,-.093],[-.079,-.162],[-.038,-.195],[.001,-.184]]);
  const rail=(material:Mat,z:number,y:number,r:number)=>{
    strip(dash,material,Array.from({length:cols+1},(_,i):XYZ=>{
      const x=.706*(2*i/cols-1); return [x,wing(x)+y,front(x)+z];
    }),r);
  };
  rail(m.gold,-.015,.004,.0023);
  rail(k.black,.001,-.076,.0065);
  if(!k.ride) {
    rail(m.gold,.013,-.153,.00084);
    rail(m.gold,.014,-.149,.00072);
  }
  place(dash,k.alloy,new THREE.CylinderGeometry(.022,.022,1.316,k.ride?8:20),u9Pivot).rotation.z=pi/2;
  for(const s of sides) {
    const outlet=mount(dash,[s*.636,.692,-.385],-.2);
    outlet.rotation.y=-s*.48;
    facing(outlet,k.black,[0,0,.002],outline(.128,.061,.012),.046,k.ride?0:.0017);
    facing(outlet,m.lens,[0,0,.003],outline(.11,.044,.009),.004);
    for(const y of [-.012,0,.012]) {
      block(outlet,m.hide,[0,y,.005],[.103,.004,.021]).rotation.x=-.36;
    }
    block(outlet,k.alloy,[s*.018,.001,.016],[.023,.004,.004],k.ride?0:.001);
    // Windshield demister recesses and a narrow vent under the carbon trim.
    const vent:Pair[]=[[-.192,.032],[-.198,.034],[-.224,.031],[-.229,.026],[-.222,.017],[-.197,.018]];
    surface(dash,k.black,k.ride?6:18,vent.length,(u,v)=>
      contour(s*.343+.336*(u-.5),...vent[Math.round(v*vent.length)]),true);
    if(!k.ride) for(const sign of sides) {
      strip(dash,m.hide,Array.from({length:17},(_,i)=>contour(s*.343+.019*i-.152,
        -.211+sign*.005,.033+sign*.00065)),.0015);
    }
    if(!k.ride) {
      for(let i=0;i<31;i++) {
        const x=s*(.238+i*.011);
        block(dash,k.rubber,[x,wing(x)-.076,front(x)+.005],[.002,.014,.009]);
      }
      for(const d of [-.037,.037]) {
        disc(dash,k.alloy,[s*.605+d,.55,-.794],.008,.015,6);
      }
      block(dash,k.black,[s*.605,.557,-.747],[.122,.097,.064],.008);
    }
  }
  // The pod sits behind the rim, registered against the column rather than
  // the moving hub. Its speed field lives in the opening above the horn.
  const pod=mount(dash,[driverX,.785,-.452],-.289);
  facing(pod,k.black,[0,0,-.006],outline(.27,.111,.009),.031,k.ride?0:.002);
  facing(pod,k.alloy,[0,0,-.0025],outline(.269,.109,.008),.007);
  facing(pod,m.lens,[0,0,0],outline(.267,.107,.007),.005);
  block(dash,k.rubber,[driverX,.72,-.482],[.144,.072,.084],k.ride?0:.008).rotation.x=-.23;
  return pod;
}

function consoleStack(k:RoadKit,m:Finishes) {
  const unit=k.part('console'),stack=mount(unit,[0,.647,-.344],-.69);
  const edge=k.ride?0:.002;
  // The sloping portrait panel ends in a physical rotary ring and a separate
  // bank of capacitive shortcuts. The two carbon cheeks continue into the dash.
  facing(stack,k.carbon,[0,0,-.01],outline(.19,.427,.025),.102,edge);
  facing(stack,m.hide,[0,0,-.005],outline(.17,.429,.019),.031,edge);
  facing(stack,m.lens,[0,.014,0],outline(.154,.375,.016),.018,edge);
  for(const s of sides) {
    block(stack,m.gold,[s*.088,0,-.009],[.003,.39,.004]);
  }
  const n=k.ride?26:52;
  disc(stack,k.black,[0,-.074,.002],.036,.009,n);
  disc(stack,m.gold,[0,-.074,.013],.031,.022,n);
  disc(stack,m.lens,[0,-.074,.023],.027,.005,n);
  if(!k.ride) {
    for(let i=0;i<56;i++) {
      const a=i*pi/28;
      block(stack,k.black,[.031*Math.sin(a),-.074+.031*Math.cos(a),.014],
        [.00086,.00056,.011]).rotation.z=-a;
    }
    for(const s of sides) {
      block(stack,m.backlit,[s*.014,-.074,.026],[.006,.0011,.0006]);
      if(s>0) block(stack,m.backlit,[s*.014,-.074,.026],[.0011,.006,.0006]);
    }
  }
  const shortcuts=['previous','next',null,'pause','wind'] as const;
  shortcuts.forEach((id,i)=>{
    const x=(i-2)*.024;
    block(stack,k.black,[x,-.141,.002],[.021,.03,.004],k.ride?0:.001);
    if(id) m.mark?.(stack,id,[x,-.14,.0046],.016);
  });
  strip(stack,m.red,[[-.006,-.144,.005],[0,-.134,.005],[.006,-.144,.005],[-.006,-.144,.005]],.0014);
  block(stack,m.gold,[0,-.213,-.026],[.151,.005,.042],edge);
  const section:Pair[]=[[-.305,.315],[-.283,.453],[-.216,.49],[-.061,.504],
    [.125,.516],[.36,.526],[.528,.558],[.647,.533],[.668,.319],[.611,.287],[-.227,.289]];
  section.reverse();
  surface(unit,k.black,k.ride?4:14,section.length,(u,v)=>{
    const [z,y]=section[Math.round(v*section.length)], x=2*u-1;
    return [.101*x,y-.009*x**4,z];
  },true);
  const tray=mount(unit,[0,.513,-.064],-pi/2-.071);
  facing(tray,m.gold,[0,0,0],outline(.156,.206,.016),.021,edge);
  facing(tray,k.rubber,[0,0,.001],outline(.151,.201,.014),.01,edge);
  block(tray,k.alloy,[0,-.083,.002],[.092,.005,.003],edge*.6);
  facing(unit,m.hide,[0,.55,.272],outline(.183,.428,.042),.058,k.ride?0:.009).rotation.x=-pi/2;
  if(!k.ride) {
    for(const s of sides) {
      for(let i=0;i<39;i++) block(unit,m.gold,[s*.078,.5503,.09+i*.0095],[.0007,.00065,.005]);
    }
  }
  return stack;
}

function trim(k:RoadKit,m:Finishes) {
  const trim=k.part('trim');
  block(trim,k.rubber,[0,.281,-.025],[1.39,.01,1.84]);
  block(trim,k.black,[0,.463,-.86],[1.383,.371,.092]).rotation.x=-.18;
  block(trim,k.black,[0,.579,.838],[1.371,.593,.075]).rotation.x=.105;
  block(trim,k.carbon,[0,.842,.854],[1.32,.082,.222],k.ride?0:.019);
  for(const s of sides) {
    block(trim,m.hide,[s*.684,.341,-.02],[.033,.117,1.58],k.ride?0:.012);
    block(trim,k.alloy,[s*.685,.401,-.058],[.026,.004,.794],k.ride?0:.001);
    if(!k.ride) {
      const mat=facing(trim,k.rubber,[s*.373,.291,-.488],outline(.521,.59,.051),.006,.001);
      mat.rotation.x=-pi/2;
      for(let i=0;i<9;i++) {
        block(trim,k.black,[s*.373,.292,-.73+.032*i],[.421,.002,.009],.0008);
      }
      block(trim,k.black,[s*.383,.883,.847],[.366,.007,.111],.003);
      for(let i=0;i<7;i++) {
        block(trim,k.rubber,[s*.383,.888,.81+i*.013],[.338,.005,.006]);
      }
    }
  }
  const mirror=mount(trim,[0,1.166,-.092],.084);
  mirror.rotation.y=-.185;
  facing(mirror,k.black,[0,0,0],outline(.237,.066,.014),.024,k.ride?0:.003);
  // Only the optical surface receives the rear camera image. The glass is a
  // single XY face, with normalised UVs and no return cutting across its edge.
  const silver=finish(0x8899a4,.075,.89,.07);
  const face=new THREE.ShapeGeometry(outline(.227,.057,.012),k.ride?3:6);
  const uv=face.getAttribute('uv');
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)/.227+.5,uv.getY(i)/.057+.5);
  const lens=place(mirror,silver,face,[0,0,.001]);
  lens.userData.fleetMirror='centre';
  k.animate(lens,()=>{});
  // Anchor on the back plate, then bend around the upper lip. The stalk
  // remains aft of the windscreen and in front of the reflective surface.
  disc(mirror,k.black,[0,.012,-.027],.014,.012,k.ride?10:24);
  strip(trim,k.black,[[0,1.18,-.12],[0,1.194,-.129],[0,1.209,-.126],
    [0,1.219,-.105],[0,1.218,-.07]],.0085);
  facing(trim,k.black,[0,1.212,-.023],outline(.107,.124,.022),.027,
    k.ride?0:.002).rotation.x=pi/2;
  // Aluminium pedals with rubber inserts and the fixed left-foot rest.
  const {rest,brake,accelerator}=u9Pedals;
  for(const [pad,w,h] of [[rest,.096,.185],[brake,.103,.073],[accelerator,.063,.144]] as const) {
    const [x,y,z]=pad.at, [,py,pz]=u9Pivot;
    const arm=mount(trim,[x,py,pz]);
    const pedal=mount(arm,[0,y-py,z-pz],pad.tilt);
    facing(pedal,k.alloy,[0,0,0],outline(w,h,.009),.013,k.ride?0:.002);
    for(const n of [-2,-1,0,1,2]) {
      block(pedal,k.rubber,[n*w*.16,0,pad.face/2],[.004,h*.82,pad.face],k.ride?0:.0007);
    }
    if(pad===rest) {
      block(pedal,k.black,[0,.024,-.061],[.023,.146,.025],k.ride?0:.003).rotation.x=-.719;
      continue;
    }
    // Bend behind the rubber face before joining the backing plate.
    strip(arm,k.black,[[0,0,0],[0,(y-py)*.55,(z-pz)*.55-.04],[0,y-py-.002,z-pz-.013]],.01);
    k.animate(arm,()=>{
      arm.rotation.x=pad.travel*(pad===brake?k.pedals.brake:k.pedals.accelerator);
    });
  }
}

export function build(k:RoadKit):void {
  const m=finishes(k);
  const pod=dashboard(k,m),stack=consoleStack(k,m);
  displays(k,pod,stack);
  steering(k,m);
  buckets(k,m);
  trim(k,m);
}
