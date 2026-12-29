import * as THREE from 'three';
import { hairpin, tau, turn } from '../cybercab/drive-machining';
import { block } from '../cybercab/interior-forms';
import { box, mesh, rod } from '../vessels/kit';
import { specs, type RoadKit, type XYZ } from './kit';
import { driveCorner, gearsets, reduction } from './u9-power-reducer';

// BYD's U9 Xtreme uses four 30,000 rpm e4 machines and a 1200 V platform.
// https://media.byd.com/section/technology/e4-platform/?lang=eng
// https://ehfcv.com/all-electric-supercar-yangwang-u9-tech-demo/
// The section cuts, winding pattern, cells, gears and plumbing are illustrative.
const sides = [-1, 1] as const;
const motorX = .381;
const slotCount = 18;
const innerRace = .018, outerRace = .027;
const ballPitch = (innerRace + outerRace)/2;
const ballRadius = (outerRace - innerRace)/2;
const finish = (color:number, metalness:number, roughness:number) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness });

function materials(k:RoadKit) {
  return {
    black:k.black, alloy:k.alloy, rubber:k.rubber, carbon:k.carbon,
    casting:finish(0x99a5aa, .63, .41), steel:finish(0x536373, .76, .32),
    copper:finish(0xf4974c, .69, .28), enamel:finish(0xb44e21, .57, .26),
    orange:finish(0xf96716, .09, .37), board:finish(0x125449, .22, .45),
    ceramic:finish(0xeee5cc, .14, .39), hose:finish(0x2384a0, .36, .33),
  };
}
type Finishes = ReturnType<typeof materials>;
type Surface = THREE.MeshStandardMaterial;

function group(parent:THREE.Group, x:number, y:number, z:number) {
  const g = new THREE.Group();
  g.position.set(x,y,z);
  parent.add(g);
  return g;
}

function radial(g:THREE.Group, mat:Surface, x:number, r:number, angle:number, size:XYZ) {
  return box(g,mat,[x,r*Math.cos(angle),r*Math.sin(angle)],size,[angle,0,0]);
}

function sleeve(g:THREE.Group, mat:Surface, x:number, w:number, r:number, bore:number, steps=22) {
  const a = x - w/2, b = x + w/2;
  mesh(g,mat,turn([[a,bore],[a,r],[b,r],[b,bore],[a,bore]],steps));
}

function hose(g:THREE.Group, mat:Surface, r:number, path:XYZ[], detail=2) {
  const curve = new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p)));
  mesh(g,mat,new THREE.TubeGeometry(curve,detail*(path.length-1),r,7));
}

// Share hairpin geometry across the four drives, with per-stator instance
// buffers so the workshop can isolate one wheel's windings and its rotor.
function stator(k:RoadKit, m:Finishes, side:number, z:number, y:number, loop:THREE.BufferGeometry) {
  const g = group(k.part('motors'),side*motorX,y,z);
  g.userData.unit=driveCorner(z,side);
  const coils = [m.enamel,m.copper].map(mat=>{
    const winding = new THREE.InstancedMesh(loop,mat,slotCount);
    g.add(winding);
    return winding;
  });
  const end = Math.sign(z);
  const step = tau/24;
  const cut = end*step*4;
  const start = cut + 5*step, sweep = step*14;
  const core = cut + 4.5*step;
  const coreSpan = 15*step;
  // Stagger the water jacket, laminations and coil windows so that the
  // rotor, copper end turns and cast-aluminium ribs can all be inspected.
  mesh(g,m.casting,turn([[-.099,.116],[-.099,.136],[-.091,.136],[-.087,.127],
    [.087,.127],[.091,.136],[.099,.136],[.099,.116],[-.099,.116]],30,start,sweep));
  mesh(g,m.steel,turn([[-.073,.106],[-.073,.117],[.073,.117],[.073,.106],[-.073,.106]],
    30,core,coreSpan));
  for (let i=0; i<=14; i++) radial(g,m.alloy,0,.129,start+i*step,[.18,.006,.004]);
  for (const a of [start,start+sweep]) radial(g,m.alloy,0,.121,a,[.198,.012,.0015]);
  for (const a of [core,core+coreSpan]) radial(g,m.casting,0,.1115,a,[.146,.011,.0015]);
  for (const x of [-.065,.065]) {
    const band = turn([[x-.002,.104],[x-.002,.108],[x+.002,.108],[x+.002,.104],
      [x-.002,.104]],24,cut+step*3,step*18);
    mesh(g,m.steel,band);
  }
  const placement = new THREE.Matrix4();
  for (let i=0; i<slotCount; i++) {
    const a = cut + (i+3.5)*step;
    radial(g,m.steel,0,.091,a,[.146,.032,.007]);
    if (i>0 && i<slotCount-1) radial(g,m.casting,0,.0745,a,[.146,.005,.015]);
    for (const [layer,r] of [.084,.098].entries()) {
      placement.makeRotationX(a).setPosition(0,r*Math.cos(a),r*Math.sin(a));
      coils[layer].setMatrixAt(i,placement);
    }
  }
  // With the outer race fixed, no slip at both contacts puts the ball
  // centres at half the inner race's tangential speed. Share a pivot
  // between the two identical cages, leaving the outer races on the bell.
  const cage = group(g,0,0,0);
  cage.userData.driveCorner = driveCorner(z,side);
  k.motion(cage,'electric',innerRace/(2*ballPitch));
  const ball = new THREE.SphereGeometry(ballRadius,6,4);
  for (const s of sides) {
    // Cast feet land on the rubber isolators on the two cradle crossrails.
    box(g,m.casting,[-side*.049,-.114,s*.11],[.047,.024,.09],[.355*s,0,0]);
    rod(g,m.casting,[-side*.049,-.134,s*.149],[-side*.049,-.115,s*.149],.026,10);
    rod(g,m.steel,[-side*.049,-.115,s*.149],[-side*.049,-.109,s*.149],.011,6);
    const x = .093*s;
    const web = turn([[-.004,.029],[-.004,.117],[.004,.117],[.004,.029],[-.004,.029]],
      24,start,sweep);
    mesh(g,m.casting,web).position.x = x;
    for (let i=0; i<=7; i++) {
      const a = start + sweep*i/7;
      const b = .124*Math.cos(a), c = .124*Math.sin(a);
      radial(g,m.alloy,x+.006*s,.074,a,[.005,.09,.005]);
      rod(g,m.steel,[.099*s,b,c],[.104*s,b,c],.005,6);
    }
    sleeve(g,m.steel,x,.014,.034,outerRace,20);
    sleeve(cage,m.alloy,s*.090,.002,.025,.020,18);
    for (let i=0; i<10; i++) {
      const a = tau*i/10;
      const roller = mesh(cage,m.alloy,ball);
      roller.position.set(s*.0955,ballPitch*Math.cos(a),ballPitch*Math.sin(a));
      roller.rotation.x = a;
      radial(cage,m.alloy,s*.094,ballPitch,a+tau/20,[.006,.005,.0035]);
    }
  }
  for (let i=0; i<3; i++) {
    const x = side*(.309+.034*i-motorX);
    rod(g,m.ceramic,[x,.116,-.044*end],[x,.143,-.044*end],.010,10);
    rod(g,m.copper,[x,.143,-.044*end],[x,.155,-.044*end],.006,8);
  }
}

function rotor(k:RoadKit, m:Finishes, side:number, z:number, y:number) {
  const g = group(k.part('rotors'),side*motorX,y,z);
  g.userData.unit = g.userData.driveCorner = driveCorner(z,side);
  k.motion(g,'electric');
  const shaft = turn([[-.116,0],[-.116,.009],[-.113,.011],[-.073,.011],
    [-.069,.018],[.069,.018],[.073,.011],[.147,.011],[.147,0]],24);
  if (side<0) shaft.rotateY(Math.PI);
  mesh(g,m.alloy,shaft);
  mesh(g,m.steel,turn([[-.072,.017],[-.072,.065],[-.068,.069],[.068,.069],
    [.072,.065],[.072,.017],[-.072,.017]],40));
  // Skewed stacks, V-shaped embedded magnet pockets and balancing bores.
  for (let i=0; i<8; i++) {
    const a = tau*i/8;
    for (const s of sides) {
      for (const wing of sides) {
        const angle = a+wing*.182;
        radial(g,m.black,.0723*s,.051,angle,[.001,.008,.017]).rotation.x += wing*.49;
        radial(g,m.alloy,.0729*s,.051,angle,[.0008,.005,.015]).rotation.x += wing*.49;
      }
      // Stagger the four packs across the existing three retaining bands.
      radial(g,m.casting,.017*s,.0684,a+.014*s,[.030,.0016,.022]);
      radial(g,m.casting,.050*s,.0684,a+.042*s,[.030,.0016,.022]);
      const b = .032*Math.cos(a), c = .032*Math.sin(a);
      rod(g,m.black,[.072*s,b,c],[.073*s,b,c],.004,7);
    }
  }
  for (const s of sides) {
    sleeve(g,m.casting,s*.074,.005,.024,.0115);
    // The shaft already fills the bore. Only the two shoulders and
    // rolling surface of the inner race are exposed.
    const race = turn([[-.007,.011],[-.007,innerRace],[.007,innerRace],[.007,.011]],18);
    mesh(g,m.alloy,race).position.x = s*.093;
  }
  for (const x of [-.034,0,.034]) sleeve(g,m.black,x,.002,.070,.068,28);
}

function inverter(k:RoadKit, m:Finishes, s:number, end:number) {
  const g = k.part('inverters');
  const x = s*.29, z = end*1.409;
  block(g,m.steel,[x,.515,z],[.225,.016,.209],.005);
  block(g,m.casting,[x,.531,z],[.218,.019,.203],.005);
  if (k.ride) {
    box(g,m.black,[x,.554,z],[.209,.038,.193]);
  } else {
    // An open half-lid shows three power bridges and the DC-link bus pair.
    box(g,m.board,[x,.543,z],[.206,.006,.189]);
    block(g,m.steel,[s*.226,.559,z],[.087,.033,.199],.004);
    for (let i=0; i<6; i++) box(g,m.alloy,[s*(.193+i*.013),.577,z],[.005,.004,.168]);
    for (const e of sides) {
      box(g,m.casting,[x,.554,z+e*.097],[.215,.028,.007]);
      box(g,m.casting,[x+e*.106,.554,z],[.007,.028,.201]);
      box(g,m.copper,[s*.331,.551,z+e*.078],[.123,.008,.012]);
      for (const p of sides) {
        const b = x+p*.104, c = z+e*.095;
        rod(g,m.black,[b,.567,c],[b,.572,c],.005,6);
      }
      for (let i=0; i<3; i++) {
        const b = s*(.294+i*.037), c = z+e*.033;
        box(g,m.ceramic,[b,.549,c],[.031,.006,.056]);
        box(g,m.black,[b,.556,c],[.024,.008,.037]);
        box(g,m.copper,[b,.556,z+e*.065],[.011,.005,.032]);
        box(g,m.alloy,[b,.562,c],[.018,.004,.026]);
      }
    }
  }
  for (const p of sides) {
    const b = s*(.22+.016*p);
    rod(g,m.black,[b,.549,end*1.315],[b,.549,end*1.278],.016,8);
    rod(g,m.orange,[b,.549,end*1.298],[b,.549,end*1.286],.017,8);
    hose(g,m.orange,.010,[[b,.204,end*1.006],[b,.208,end*1.075],[b,.252,end*1.12],
      [b,.505,end*1.193],[b,.548,end*1.225],[b,.549,end*1.28]],k.ride ? 1 : 3);
  }
  box(g,m.black,[s*.22,.205,end*1.014],[.076,.061,.024]);
}

function pack(k:RoadKit, m:Finishes) {
  const tray = k.part('battery');
  // The upper skin is sectioned on the service side. Keep the lid, blade
  // groups and twin cold plates in different removable assemblies.
  box(tray,m.steel,[0,.141,0],[1.37,.012,2.008]);
  for (const s of sides) {
    box(tray,m.steel,[s*.671,.198,0],[.031,.106,2.016]);
    box(tray,m.casting,[0,.198,s*.992],[1.314,.106,.032]);
    box(tray,m.rubber,[s*.671,.252,0],[.031,.004,2.01]);
    box(tray,m.alloy,[s*.668,.256,0],[.044,.004,2.015]);
  }
  if (k.ride) {
    box(tray,m.black,[0,.253,0],[1.308,.009,2.008]);
    return;
  }
  const blades = k.part('modules');
  const cooling = k.part('coolant');
  box(cooling,m.casting,[0,.153,0],[1.3,.011,1.939]);
  box(cooling,m.steel,[-.338,.246,0],[.62,.009,1.784]);
  box(cooling,m.hose,[.032,.245,0],[.013,.01,1.794]);
  box(tray,m.carbon,[-.338,.2545,0],[.619,.007,1.784]);
  box(tray,m.black,[0,.203,0],[.045,.103,1.79]);
  for (let i=0; i<8; i++) box(tray,m.steel,[-.078-i*.074,.259,0],[.021,.003,1.708]);
  for (const s of sides) {
    for (let i=-8; i<=8; i++) {
      rod(tray,m.steel,[s*.671,.258,i*.119],[s*.671,.263,i*.119],.007,6);
    }
    for (let segment=0; segment<6; segment++) {
      const center = (segment-2.5)*.298;
      for (let j=0; j<14; j++) {
        const z = center+(j-6.5)*.02045;
        box(blades,m.orange,[s*.33,.199,z],[.563,.079,.0195]);
        box(blades,m.casting,[s*.33,.239,z],[.511,.0018,.011]);
        const b = s*(j%2 ? .052 : .608);
        box(blades,m.copper,[b,.235,z+.0102],[.026,.011,.028]);
      }
      for (const p of sides) {
        box(blades,m.steel,[s*.33,.2,center+p*.145],[.593,.082,.004]);
      }
      box(blades,m.board,[s*.638,.22,center],[.024,.009,.268]);
      for (let j=-2; j<=2; j++) {
        box(blades,m.black,[s*.638,.228,center+j*.048],[.017,.009,.021]);
      }
      if (s>0) box(cooling,m.hose,[.332,.245,center-.146],[.613,.007,.008]);
    }
    box(cooling,m.hose,[s*.638,.244,0],[.018,.011,1.811]);
    box(cooling,m.hose,[0,.244,s*.9],[1.285,.011,.013]);
    box(tray,m.steel,[0,.255,s*.99],[1.302,.007,.032]);
    for (let j=-5; j<=5; j++) {
      rod(tray,m.black,[j*.116,.258,s*.99],[j*.116,.263,s*.99],.006,6);
    }
    // End contactors and a removable service disconnect.
    box(blades,m.board,[0,.168,s*.935],[1.281,.017,.074]);
    for (const p of sides) {
      for (const b of [.201,.256]) {
        rod(blades,m.steel,[p*b,.176,s*.935],[p*b,.235,s*.935],.023,12);
        box(blades,m.copper,[p*b,.236,s*.948],[.019,.005,.042]);
      }
      box(blades,m.black,[p*.448,.205,s*.934],[.26,.059,.055]);
      for (let j=0; j<5; j++) {
        box(blades,m.alloy,[p*(.343+j*.05),.236,s*.934],[.014,.007,.048]);
      }
    }
    box(blades,m.orange,[0,.209,s*.935],[.102,.063,.05]);
    box(blades,m.black,[0,.242,s*.935],[.063,.006,.033]);
  }
}

function radiator(k:RoadKit, m:Finishes, end:number) {
  const g = k.part('coolant');
  const y = .35, z = end*1.819;
  box(g,m.black,[0,y,z],[.685,.19,.033]);
  for (const s of sides) {
    box(g,m.casting,[s*.354,y,z],[.028,.21,.051]);
    box(g,m.steel,[0,y+s*.1,z],[.687,.009,.05]);
  }
  if (k.ride) return;
  for (let i=-34; i<=34; i++) box(g,m.steel,[i*.0098,y,z],[.003,.193,.039]);
  for (let i=-4; i<=4; i++) box(g,m.alloy,[0,y+i*.021,z],[.69,.0018,.042]);
  for (const s of sides) {
    const x = s*.18;
    // The radiator mounts to the two forward stays at the same points
    // on each cradle. The fan's struts are stationary behind the impeller.
    box(g,m.casting,[s*.41,.374,z],[.093,.027,.031]);
    rod(g,m.rubber,[s*.406,.351,z],[s*.406,.395,z],.021,10);
    rod(g,m.alloy,[s*.406,.394,z],[s*.406,.401,z],.012,6);
    const ring = turn([[-.017,.091],[-.017,.096],[.017,.096],[.017,.091],[-.017,.091]],28);
    mesh(g,m.black,ring.rotateY(Math.PI/2)).position.set(x,y,end*1.862);
    const fan = group(g,x,y,end*1.861);
    k.animate(fan,p=>{fan.rotation.z = s*p.time*18;});
    rod(fan,m.steel,[0,0,-.014],[0,0,.014],.025,14);
    for (let j=0; j<3; j++) {
      const a = tau*j/3;
      box(g,m.black,[x+.052*Math.sin(a),y+.052*Math.cos(a),end*1.846],
        [.011,.078,.006],[0,0,-a]);
    }
    for (let i=0; i<7; i++) {
      const blade = group(fan,0,0,0);
      blade.rotation.z = tau*i/7;
      box(blade,m.casting,[.008,.054,0],[.023,.067,.004],[0,.5,-.25]);
    }
  }
}

function bridge(k:RoadKit, m:Finishes, end:number) {
  const g = k.part('motors');
  // Ribbed bridge between the inboard end bells, clear of the shaft tips.
  block(g,m.casting,[0,.284,end*1.473],[.582,.034,.086],.005);
  for (const s of sides) {
    box(g,m.alloy,[0,.302,end*(1.473+s*.036)],[.57,.009,.007]);
    for (let i=0; i<5; i++) {
      const x = s*(.024+i*.055);
      box(g,m.steel,[x,.303,end*1.473],[.007,.005,.068]);
    }
    box(g,m.casting,[s*.075,.345,end*1.531],[.038,.132,.022],[end*.58,0,0]);
    rod(g,m.black,[s*.075,.396,end*1.562],[s*.075,.409,end*1.562],.026,12);
  }
}

function plumbing(k:RoadKit, m:Finishes, side:number, end:number) {
  const g = k.part('coolant');
  const tube = (mat:Surface, points:XYZ[]) =>
    hose(g,mat,.009,points.map(([x,y,z])=>[x*side,y,z*end]));
  // Each quadrant has a pump, heat exchanger, motor jacket, inverter
  // cold plate and return leg. Cross above the steering rack at the nose.
  tube(m.hose,[[.071,.156,.925],[.071,.174,.974],[.071,.182,1.065],[.074,.343,1.199],
    [.075,.424,1.38],[.075,.428,1.523]]);
  rod(g,m.steel,[side*.075,.428,end*1.521],[side*.075,.428,end*1.602],.034,14);
  for (const z of [1.533,1.59]) {
    rod(g,m.alloy,[side*.075,.428,end*z],[side*.075,.428,end*(z+.006)],.037,14);
  }
  tube(m.hose,[[.075,.428,1.6],[.075,.429,1.69],[.11,.428,1.744],[.11,.428,1.807]]);
  tube(m.rubber,[[.352,.418,1.8],[.352,.42,1.733],[.389,.448,1.659],[.418,.51,1.583],
    [.431,.535,1.49],[.431,.528,1.406],[.431,.49,1.396]]);
  rod(g,m.casting,[side*.431,.47,end*1.396],[side*.431,.497,end*1.396],.015,10);
  tube(m.rubber,[[.399,.461,1.37],[.417,.483,1.325],[.402,.51,1.299],[.362,.516,1.311]]);
  tube(m.hose,[[.178,.514,1.391],[.14,.512,1.39],[.117,.492,1.341],[.116,.402,1.206],
    [.119,.23,1.088],[.119,.224,.973],[.119,.244,.896]]);
  for (const [x,y,z] of [[.071,.174,1.006],[.119,.224,1.006],[.352,.418,1.776],
    [.11,.428,1.777],[.431,.534,1.493],[.399,.461,1.368]]) {
    rod(g,m.alloy,[side*x,y,end*(z-.009)],[side*x,y,end*(z+.009)],.013,10);
  }
}

export function build(k:RoadKit):void {
  const m = materials(k);
  pack(k,m);
  const internals = k.ride ? undefined : {
    coils:hairpin().scale(.637,1.95,1),
    gears:gearsets(),
  };
  for (const {z,radius} of specs.u9x.axles) {
    const end = Math.sign(z);
    radiator(k,m,end);
    if (internals) bridge(k,m,end);
    for (const s of sides) {
      inverter(k,m,s,end);
      if (internals) {
        stator(k,m,s,z,radius,internals.coils);
        rotor(k,m,s,z,radius);
        reduction(k,m,s,z,radius,internals.gears);
        plumbing(k,m,s,end);
      } else {
        const shell = group(k.part('motors'),s*motorX,radius,z);
        sleeve(shell,m.casting,0,.199,.126,0,18);
        for (const p of sides) sleeve(shell,m.steel,p*.094,.014,.135,.125,18);
        const gear = group(k.part('reduction'),0,radius,z);
        sleeve(gear,m.steel,s*.537,.11,.094,0,16);
        sleeve(gear,m.alloy,s*.58,.03,.033,0,12);
      }
    }
  }
}
