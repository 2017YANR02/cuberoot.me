import * as THREE from 'three';
import { samples, skin } from '../cybercab/shell-surface';
import { specs, type RoadKit, type XYZ } from './kit';
import { cabForms, joint, mount, panel, sides, type CabForms, type Side } from './t-cab-forms';
import { fenders } from './t-cab-fenders';
import { roofAndMirrors } from './t-cab-roof';

// Deere 6R brochure JD1448, pp. 12, 28–29 and 39. ComfortView cab with
// the optional left B-post and the panoramic door on the console side.
// Pillar rake, weather seals, lamp housings and hinge travel are estimates.
const {lerp,smoothstep}=THREE.MathUtils;
const rear=specs.tractor.axles[1];
const sill=1.269, head=2.886, bPost=.949;
const height=(y:number)=>(y-sill)/(head-sill);
const frontZ=(u:number,y:number)=>-.215+.181*height(y)+.069*u*u;
const rearZ=(u:number,y:number)=>1.764-.106*height(y)-.038*u*u;
const doorX=(z:number,y:number)=>.814-.04*height(y)+.028*Math.sin((z+.12)*1.74);
const arch=(z:number)=>Math.max(sill,rear.radius+
  Math.sqrt(Math.max(0,1.069**2-(z-rear.z)**2)));
const backEdge=(u:number)=>1.795+.139*u*u;

function floor(f:CabForms) {
  const {k,ride,box,trim}=f;
  const cab=k.part('cab');
  const deck=[[0,-.212],[.538,-.194],[.777,-.15],[.82,-.079],[.82,.348],
    [.793,.395],[.582,.399],[.56,.45],[.56,1.647],[.494,1.724]];
  const path=[...deck,...deck.slice(1).reverse().map(([x,z])=>[-x,z])];
  const shape=new THREE.Shape(path.map(([x,z])=>new THREE.Vector2(x,-z)));
  const plate=new THREE.ExtrudeGeometry(shape,{depth:.049,bevelEnabled:true,
    bevelThickness:.008,bevelSize:.003,bevelSegments:ride?1:3});
  plate.rotateX(-Math.PI/2).translate(0,1.183,0);
  cab.add(new THREE.Mesh(plate,k.rubber));
  const rearColumns=ride?[-1,-.76,0,.76,1]:samples(-1,1,14);
  // Keep the bulkhead between the tyres until it clears their crowns.
  panel(cab,k.black,rearColumns,[0,.81,.91,1],(u,v,w)=>{
    const y=lerp(1.234,backEdge(u),v);
    return [u*lerp(.556,.785,smoothstep(v,.81,1)),y,rearZ(u,y)-.04*(1-w)];
  });
  box(cab,trim,[0,1.511,1.653],[1.104,.541,.071],.033);
  for(const s of sides) {
    box(cab,k.black,[s*.551,1.512,1.685],[.046,.558,.089],.016);
    box(cab,f.graphite,[s*.434,1.549,1.742],[.085,.396,.063],.016);
    if(ride) continue;
    for(const y of [1.382,1.716]) {
      f.rod(cab,k.black,[s*.434,y,1.77],[s*.434,y,1.778],.025);
      f.rod(cab,k.alloy,[s*.434,y,1.777],[s*.434,y,1.785],.014,.014,6);
    }
    for(const y of [1.607,1.662]) box(cab,k.black,[s*.243,y,1.765],[.271,.025,.024],.009);
  }
  // Bellows and the firewall continue the bonnet up to the bowed screen.
  panel(cab,k.black,ride?[-1,-.87,0,.87,1]:samples(-1,1,16),[0,1],(u,v,w)=>{
    const y=lerp(1.225,1.904-.029*u**8,v);
    return [.548*u,y,lerp(-.256,frontZ(u*.71,y)+.015,w)];
  });
  panel(cab,k.rubber,ride?[-1,-.85,0,.85,1]:samples(-1,1,18),[0,1],(u,v,w)=>
    [.534*u,1.923-.076*u**8-.037*(1-w)-.024*v,lerp(-.25,-.135+.034*u*u,v)]);
  // Low dash brow and twin demister slots remain in the driving model.
  box(cab,f.graphite,[0,1.879,-.096],[.934,.054,.108],.019);
  for(const s of sides) {
    box(cab,k.black,[s*.309,1.908,-.096],[.201,.009,.049],.004);
    for(const dx of samples(-.08,.08,5)) {
      box(cab,f.graphite,[s*.309+dx,1.913,-.094],[.007,.006,.041]).rotation.y=-s*.14;
    }
  }
  for(const s of sides) {
    const end=1.691;
    const stations=[.379,...samples(.431,end,ride?9:25)];
    panel(cab,trim,stations,[0,1],(z,v,w)=>
      [s*(.538+w*.033),lerp(1.222,arch(z)-.027,v),z]);
    panel(cab,f.graphite,stations,[0,1],(z,v,w)=>{
      const y=arch(z);
      return [s*lerp(.537,doorX(z,y),v),y-.062+.049*w,z];
    });
    box(cab,k.black,[s*.79,1.242,.123],[.082,.052,.498],.012);
    if (ride) continue;
    for(const z of samples(-.045,.347,13)) {
      box(cab,f.graphite,[s*.669,1.244,z],[.153,.009,.012],.003);
    }
    for(const z of samples(.485,1.532,8)) {
      const hi=arch(z)-.062;
      box(cab,f.liner,[s*.536,(hi+1.258)/2,z],[.012,hi-1.258,.013],.005);
    }
    for(const x of [.35,.492]) box(cab,f.graphite,[s*x,1.244,.74],[.014,.008,1.261]);
  }
}

function screens(f:CabForms) {
  const {k,ride,rod,rail}=f;
  const cab=k.part('cab'),glass=k.part('glass');
  const columns=ride?[-1,-.8,-.731,-.665,0,.665,.731,.8,1]:
    [-1,-.97,-.91,-.846,-.784,-.731,-.703,-.665,...samples(-.61,.61,12),.665,.703,.731,.784,.846,.91,.97,1];
  const vertical=ride?[0,.5,1]:samples(0,1,6);
  for (const front of [true,false]) {
    const z=front?frontZ:rearZ;
    const point=(u:number,v:number):XYZ=>{
      const base=front?sill+.634*(1-smoothstep(Math.abs(u),.665,.731)):backEdge(u);
      const y=lerp(base,head-.016*u**8,v);
      return [u*(.774+.005*height(y)),y,z(u,y)];
    };
    skin(glass,f.pane,columns.map(u=>vertical.map(v=>point(u,v))),[0,0,front?-1:1]);
    for(const v of [0,1]) {
      const edge=columns.map(u=>point(u,v));
      rail(cab,k.black,edge,v===0?.024:.034);
    }
    for(const s of sides) {
      const base=point(s,0), top=point(s,1);
      rod(cab,k.black,base,top,front?.056:.066,front?.048:.055);
      if(!front) {
        // Lower sockets wrap around the fender ledge at both rear posts.
        rod(cab,k.black,[s*.775,1.871,1.687],[s*.775,1.991,1.681],.084,.062);
        f.box(cab,k.black,[s*.753,2.853,1.596],[.132,.083,.147],.021);
        f.box(glass,k.black,[s*.477,2.849,1.676],[.136,.069,.051],.016);
        rod(glass,k.black,[s*.477-.057,2.876,1.687],[s*.477+.057,2.876,1.687],.021);
        rod(glass,k.black,[s*.718,2.724,1.657],[s*.714,2.135,1.713],.014);
        rod(glass,k.alloy,[s*.714,2.135,1.713],[s*.714,2.011,1.723],.007);
      }
      if(ride) continue;
      const inner=([x,y,p]:XYZ):XYZ=>[x-s*.029,y,p+(front?.029:-.03)];
      rod(cab,f.liner,inner(base),inner(top),.028);
      rail(cab,k.rubber,vertical.map(v=>point(s*.94,v)),.008);
    }
  }
  // Wipers are parked against the edge of the forward field of view.
  function wiper(front:boolean) {
    const point=(x:number,y:number,d:number):XYZ=>
      [x,y,front?frontZ(x/.778,y)-d:rearZ(x/.778,y)+d];
    const hub=point(front?-.617:0,2.848,.037);
    const knee=point(front?-.675:-.193,2.733,.042);
    const joint=point(front?-.652:-.439,front?2.141:2.446,.038);
    rod(glass,k.black,point(hub[0],hub[1],0),hub,.029);
    rod(glass,k.black,hub,knee,.018,.01);
    rod(glass,k.black,knee,joint,.012,.008);
    if (front) {
      rod(glass,k.rubber,point(-.67,1.61,.015),point(-.632,2.665,.015),.011);
      rod(glass,k.black,knee,point(-.653,2.723,.037),.007);
      rod(glass,k.black,point(-.653,2.723,.037),point(-.624,2.14,.035),.005);
      rod(glass,k.black,point(-.624,2.14,.035),joint,.008);
    } else {
      rod(glass,k.rubber,point(-.692,2.212,.021),point(-.171,2.689,.021),.01);
    }
    rod(glass,k.black,joint,point(joint[0],joint[1],.009),.014);
  }
  wiper(true);
  wiper(false);
  const latch=mount(glass,[0,1.819,1.711]);
  f.box(latch,k.black,[0,0,0],[.176,.062,.065],.015);
  rail(latch,k.black,[[-.076,.019,-.021],[-.055,.079,-.034],[.055,.079,-.034],[.076,.019,-.021]],.011);
}

function sideGlass(f:CabForms,s:Side) {
  const {k,ride,rod,box,rail}=f;
  const cab=k.part('cab'), glass=k.part('glass');
  const split=s===-1;
  const hingeZ=split?bPost:1.649;
  const slope=split?.114:.09;
  const {pivot,leaf}=joint(glass,[s*.839,2.372,hingeZ]);
  const axis=new THREE.Vector3(-s*slope,1,split?0:-.067).normalize();
  const travel=-s*(split?1.168:1.028);
  k.motion(pivot,'open',travel,axis.toArray());
  const point=(z:number,v:number):XYZ=>{
    const y=lerp(arch(z)+.018*smoothstep(z,1.455,1.687),head-.037,v);
    const depth=z+v*(.173*(1-smoothstep(z,-.123,.32))-.071*smoothstep(z,1.04,1.687));
    return [s*doorX(depth,y),y,depth];
  };
  // Seat the front seal on the rear face of the A-post, clear of the
  // fixed mirror foot above and the step handrail below.
  // Leave the centre of the post to the hinge. The top of the inclined
  // moving seal swings slightly farther aft than its lower end.
  const lower=[-.087,.058,.267,.367,.394,.446,.532,.646,.795,bPost-.038];
  const upper=[bPost+.045,1.144,1.374,1.551,1.655];
  function glazing(frame:THREE.Group,outline:number[]) {
    const columns=ride?outline:outline.flatMap((z,i)=>i?[(outline[i-1]+z)*.5,z]:[z]);
    const rows=ride?[0,.5,1]:samples(0,1,7);
    skin(frame,f.pane,columns.map(z=>rows.map(v=>point(z,v))),[s,0,0]);
    for(const v of [0,1]) {
      rail(frame,k.black,columns.map(z=>point(z,v)),v?.021:.024);
      if(!ride) rail(frame,k.rubber,columns.map(z=>point(z,v?.983:.021)),.007);
    }
    for(const z of [columns[0],columns[columns.length-1]]) {
      rail(frame,k.black,rows.map(v=>point(z,v)),.022);
    }
  }
  if(split) {
    glazing(leaf,lower);
    glazing(glass,upper);
    rod(cab,k.black,point(bPost,0),point(bPost,1),.032);
  } else glazing(leaf,[...lower,...upper]);
  rail(cab,k.black,[-.123,.41,.91,1.34,1.687].map(z=>{
    const [x,y,depth]=point(z,1);
    return [x-s*.021,y+.031,depth];
  }),.031);
  // Control the door by its real rear edge, retaining both hinge blocks
  // and the reinforcement on the opening glass when the cab is stripped.
  for(const y of [2.038,2.706]) {
    const x=s*(.839-(y-2.372)*slope);
    const z=hingeZ+(split?0:-(y-2.372)*.067);
    box(leaf,k.black,[x-s*.014,y,z-.072],[.053,.064,.127],.013);
    rod(cab,k.black,[x+s*.048*slope,y-.048,z],[x-s*.048*slope,y+.048,z],.022);
    if(!ride) rod(cab,k.alloy,[x,y+.047,z],[x,y+.056,z],.014,.014,6);
  }
  const grab=(z:number,y:number):XYZ=>[s*(doorX(z,y)-.042),y,z];
  rail(leaf,k.black,[grab(.007,1.817),grab(.32,1.943),grab(.603,2.021),grab(.755,2.012),
    grab(.822,1.921),grab(.568,1.724),grab(.315,1.417),grab(.268,1.359),grab(.019,1.353)],.015);
  box(leaf,k.black,[s*.832,1.728,.014],[.046,.228,.076],.018);
  rod(leaf,k.alloy,[s*.848,1.775,.014],[s*.863,1.775,.014],.018);
  rail(leaf,k.black,[[s*.844,1.799,.022],[s*.891,1.794,.034],
    [s*.895,1.68,.03],[s*.844,1.657,.02]],.015);
  // A body-mounted gas spring follows the opening pane. The visible
  // piston slides inside a fixed-length barrel instead of scaling both.
  const anchor=mount(glass,[s*.762,2.761,hingeZ-.159]);
  const tip=new THREE.Vector3(s*.785,2.766,hingeZ-.572);
  const delta=tip.clone().sub(pivot.position), up=new THREE.Vector3(0,1,0);
  const v=new THREE.Vector3();
  rod(anchor,k.black,[0,0,0],[0,.273,0],.013);
  const piston=rod(anchor,k.alloy,[0,0,0],[0,1,0],.006);
  box(leaf,k.black,tip.toArray(),[.057,.051,.052],.012);
  box(cab,k.black,[s*.761,2.791,hingeZ-.159],[.062,.105,.054],.012);
  k.animate(anchor,p=>{
    v.copy(delta).applyAxisAngle(axis,travel*p.open)
      .add(pivot.position).sub(anchor.position);
    piston.scale.y=v.length()-.273;
    piston.position.y=.273+piston.scale.y*.5;
    anchor.quaternion.setFromUnitVectors(up,v.normalize());
  });
  if(ride) return;
  for(const y of [1.354,1.828]) rod(leaf,k.black,[s*.768,y,.018],[s*.846,y,.018],.025);
  rail(leaf,k.black,[grab(.018,1.803),[s*.706,1.811,.066],[s*.71,1.845,.194]],.016);
  for (const z of [.015,.29,.719]) {
    const y=z<.5?1.35:2.011;
    const x=doorX(z,y);
    rod(leaf,k.black,[s*(x-.043),y,z],[s*(x+.01),y,z],.019);
    rod(leaf,k.alloy,[s*(x+.01),y,z],[s*(x+.013),y,z],.009,.009,6);
  }
}

function frontPost(f:CabForms,s:Side) {
  const {k,ride,rail,rod,box,lamp}=f;
  const cab=k.part('cab');
  // Moulded A-post cladding faces the driver, including the recessed
  // left grab handle and the seat-belt pictogram seen in the 6R cab.
  const post=mount(cab,[s*.742,2.067,frontZ(1,2.067)+.031]);
  post.rotation.set(.111,-s*.7,0,'XYZ');
  box(post,f.liner,[0,0,0],[.107,1.574,.059],.018);
  if(s===-1) {
    box(post,f.trim,[0,.083,.034],[.066,.25,.014],.006);
    box(post,f.graphite,[0,.083,.042],[.034,.189,.004]);
    rail(post,f.liner,[[0,-.017,.044],[0,.003,.069],[0,.163,.069],[0,.183,.044]],.011);
    for(const y of [.358,-.124]) {
      box(post,k.black,[0,y,.032],[.07,.131,.005],.002);
      box(post,k.accent,[0,y,.035],[.064,.125,.003]);
      for(const sign of sides) {
        box(post,k.black,[sign*.012,y+.034,.037],[.004,.052,.002]).rotation.z=sign*.47;
      }
      box(post,k.black,[0,y+.01,.037],[.049,.004,.002]);
      box(post,k.black,[0,y+.034,.037],[.005,.018,.002]);
      box(post,k.black,[0,y+.02,.037],[.005,.005,.002]);
      if(y>0) {
        for(const v of sides) {
          box(post,k.black,[v*.012,y-.025,.037],[.021,.031,.002]).rotation.z=-v*.18;
          box(post,k.accent,[v*.012,y-.025,.039],[.016,.026,.002]).rotation.z=-v*.18;
        }
      } else {
        rod(post,k.black,[0,y-.01,.036],[0,y-.01,.038],.007,.007,8);
        box(post,k.black,[0,y-.033,.037],[.03,.029,.002]);
        box(post,k.accent,[0,y-.033,.039],[.004,.042,.002]).rotation.z=-.81;
      }
    }
  } else rod(post,f.trim,[0,.472,.028],[0,.472,.044],.035);
  const base=mount(cab,[s*.78,1.844,-.175]);
  box(base,k.black,[0,0,.024],[.239,.115,.132],.037);
  lamp(base,[-s*.042,.111,-.018],Math.PI-s*.096,.105,.596);
  const indicator=mount(base,[s*.063,0,-.061]);
  indicator.rotation.set(0,Math.PI-s*.16,s*Math.PI/2,'YXZ');
  f.marker(indicator,true);
  rail(cab,k.black,[[s*.808,1.337,-.139],[s*.863,1.437,-.172],
    [s*.861,1.81,-.13],[s*.849,2.217,-.091],[s*.794,2.285,-.04]],.015);
  if(ride) return;
  rod(base,k.black,[s*.099,.04,0],[s*.099,.04,.056],.015);
  rod(base,k.alloy,[s*.104,-.076,.046],[s*.104,-.061,.046],.009,.009,6);
  rod(base,k.black,[-s*.041,.05,.008],[-s*.041,.086,.008],.033);
}

export function build(k:RoadKit):void {
  const f=cabForms(k);
  floor(f);
  screens(f);
  for (const s of sides) {
    sideGlass(f,s);
    frontPost(f,s);
  }
  roofAndMirrors(f);
  fenders(f);
  // All lamps of a given type share an emitter. No per-lens animation or
  // scene lights are needed when switching between day and night.
  k.animate(k.part('tailLights'),p=>{
    f.white.emissiveIntensity=p.lights?2.15:.16;
    // Use the two aft-facing work lamps for backing up. The workshop
    // light switch still illuminates the entire assembly for inspection.
    f.rearWork.emissiveIntensity=k.signals.reverse?3.6:k.ride?.06:f.white.emissiveIntensity;
    f.red.emissiveIntensity=k.signals.stop?3.8:p.lights?.82:.19;
    f.amber.emissiveIntensity=p.lights?.55:.15;
    f.beacon.emissiveIntensity=p.lights?.34+2.1*Math.max(0,Math.cos(p.time*9))**5:.18;
  });
}
