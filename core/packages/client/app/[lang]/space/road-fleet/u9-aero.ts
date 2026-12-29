import * as THREE from 'three';
import { samples, skin } from '../cybercab/shell-surface';
import type { RoadKit, XYZ } from './kit';
import { lamps } from './u9-aero-lighting';
import { mould, plate, sides, stud, type Point } from './u9-aero-surface';
import { doorHinge, ledge, mix, noseZ, rearSpine, tailZ } from './u9-shell-profile';

// The track kit has a larger, downturned splitter and a two-level diffuser.
// Silhouettes estimated from https://www.yangwangauto.com/en-bh/car/u9-xtreme
// and the launch photos at https://www.autohome.com.cn/news/202509/1309156.html
function splitter(k:RoadKit) {
  const part=k.part('splitter'), n=k.ride?32:92;
  const tip=(x:number)=>-2.494+.152*x*x+.202*x**6;
  const height=(x:number)=>.103+.008*x*x+.036*x**8;
  mould(part,k.carbon,n,k.ride?3:9,(u,v,w)=>{
    const x=(2*u-1)*(.988+.022*v);
    const y=height(x)+.011*v+.026*w+.007*Math.sin(Math.PI*v)*w;
    return [x,y,mix(tip(x),-1.957-.012*x*x,v)];
  });
  // An unbroken thin paint return around the leading edge.
  mould(part,k.accent,n,1,(u,v,w)=>{
    const x=(2*u-1)*.986;
    return [x,height(x)+.011+.007*v,tip(x)+.0015-.003*w];
  });
  mould(part,k.black,n,2,(u,v,w)=>{
    const x=(2*u-1)*.941;
    const y=.126+.045*w+.027*x**6;
    return [x,y,mix(noseZ(x,y)-.044+.037*w,-2.011,v)];
  });
  for (const s of sides) {
    // Split air around the front tyre. The upper blade rolls down towards
    // the outside edge and ends in a second, much thinner vertical fence.
    mould(part,k.carbon,k.ride?8:24,k.ride?3:9,(u,v,w)=>{
      const x=.662+.344*u-.024*v*(1-u);
      const y=.16+.056*Math.sin(2.6*u)+.028*v-.043*u**6+.017*w;
      return [s*x,y,mix(tip(x)+.016-.033*Math.sin(Math.PI*u),-1.984,v)];
    });
    plate(part,k.carbon,s*1.003,.014,[
      [-2.151,.163],[-2.116,.17],[-2.018,.207],[-1.976,.227],
      [-1.966,.214],[-1.968,.106],[-2.049,.103],[-2.132,.125],
    ],k.ride?0:.0015);
    if (!k.ride) {
      for (const z of [-2.09,-2.016]) stud(part,k.alloy,[s*1.011,.148,z],.004);
      for (const x of [.155,.393,.607,.785,.918]) {
        stud(part,k.alloy,[s*x,height(x)+.03,tip(x)+.026],.005,'y');
      }
    }
  }
}

function diffuser(k:RoadKit) {
  const part=k.part('diffuser'), span=k.ride?26:74;
  // The tunnel floor climbs smoothly from below the rear subframe.
  const lip=(x:number)=>2.492-.094*x*x-.124*x**6;
  const rise=(x:number,v:number)=>.111+(.12+.073*x*x)*v**1.8;
  mould(part,k.carbon,span,k.ride?5:14,(u,v,w)=>{
    const x=(u*2-1)*(.893+.073*v);
    return [x,rise(x,v)+w*.021,mix(1.941,lip(x),v)];
  });
  // The bridge above the venturi leaves a visible opening between levels.
  mould(part,k.carbon,span,k.ride?2:6,(u,v,w)=>{
    const x=(u*2-1)*(.927+.019*v);
    return [x,.313+.027*v+.025*w+.023*x*x,tailZ(x,.34)-.042+.161*v];
  });
  // Curved inlet wall between the two levels, set well back from the exits.
  // The ramp and roof intersect the wall even at the shorter outer tunnels.
  mould(part,k.black,span,k.ride?2:7,(u,v,w)=>{
    const x=(u*2-1)*.943;
    const z=tailZ(x,.34)-.029+.046*(1-v)**2+.009*w;
    const t=(z-1.941)/(lip(x)-1.941);
    return [x,mix(rise(x,t)+.013,.329+.023*x*x,v),z];
  });
  mould(part,k.accent,span,1,(u,v,w)=>{
    const x=(u*2-1)*.938;
    return [x,.351+.006*v+.023*x*x,tailZ(x,.34)+.118+.002*w];
  });
  for (const s of sides) {
    for (const x of [.109,.36,.625,.846,.947]) {
      const z=lip(x), end=tailZ(x,.34)+.102;
      // Twin fins overlap the lower ramp and pick up the upper bridge.
      const top=.349+.023*x*x;
      plate(part,k.carbon,s*x,x>.9?.018:.011,[
        [1.968,.129],[2.04,.167],[end-.069,top-.025],[end,top],
        [z-.005,rise(x,1)+.01],[z,.17+.029*x*x],
        [z-.046,.116],[z-.128,.1],[2.047,.097],[1.979,.109],
      ],k.ride?0:.0016);
      if (!k.ride) {
        for (const dz of [.047,.122]) stud(part,k.black,[s*(x+.008),.155,z-dz],.0053);
      }
    }
    // Side kickers turn up against the trailing shoulders.
    mould(part,k.black,k.ride?5:14,2,(u,v,w)=>{
      const x=.835+.129*u+.011*v;
      return [s*x,.252+.094*u+.016*w+.028*v,mix(2.064,lip(x),v)];
    });
  }
}

// Central number-plate cradle and the two side outlets. The cooling mesh
// belongs to the bumper. These separate, hollow ducts end just ahead of it.
function rearOutlets(k:RoadKit) {
  const part=k.part('diffuser');
  const point=(x:number,y:number,d:number):XYZ=>[x,y,tailZ(x,y)+d];
  for (const s of sides) {
    const wall=(u:number,t:number,d:number):XYZ=>{
      const y=mix(.355,.607,t);
      const x=mix(.201+.087*t,.724+.114*t,u);
      return point(s*x,y,d);
    };
    // Flared outlet lips and their deep return into the heat exchanger.
    for (const end of [0,1]) {
      mould(part,k.carbon,k.ride?2:8,k.ride?1:4,(u,v,w)=>{
        const t=end?1-.074*w:.095*w;
        return wall(u,t,mix(-.076,.011+.016*(1-u),v));
      });
      mould(part,k.carbon,k.ride?2:7,k.ride?1:3,(t,v,w)=>{
        const u=end?1-.049*w-.058*(1-v):.057*w+.013*(1-v);
        return wall(u,t,mix(-.079,.015+.012*(1-u),v));
      });
    }
    const vane=(u:number,v:number,w:number)=>{
      const t=.32+.21*u+.065*Math.sin(u*Math.PI)+.068*w+.11*(1-v);
      return wall(mix(.037,.973,u),t,mix(-.078,.003-.009*u,v));
    };
    mould(part,k.black,k.ride?3:14,k.ride?1:4,vane);
    if (!k.ride) {
      // Small vertical guide vanes have rounded leading edges, leaving
      // open channels through which the perforated backing can be seen.
      for (const offset of [.26,.62]) {
        mould(part,k.carbon,8,6,(t,v,w)=>wall(offset+.08*t-.055*v
          +(.017+.027*Math.sin(Math.PI*v))*(w-.5),t,-.074+.067*v));
      }
      skin(part,k.carbon,samples(0,1,14).map(u=>[
        vane(u,1.012,.1),vane(u,1.012,.92),
      ]),[0,0,1]);
    }
    // Carry the bumper split line up to the lower corner of the light bezel.
    const seam=(t:number,w:number)=>{
      const y=mix(.463,.656,t);
      return point(s*(.868+.023*t-.01*Math.sin(t*Math.PI)+.003*w),y,.0035);
    };
    skin(part,k.black,samples(0,1,k.ride?3:12).map(t=>[seam(t,0),seam(t,1)]),[0,0,1]);
    if (k.ride) skin(part,k.black,samples(0,1,4).map(t=>[
      point(s*(.868+.08*t),.463+.013*t,.003),
      point(s*(.868+.08*t),.466+.013*t,.003),
    ]),[0,0,1]);
  }
  mould(part,k.carbon,k.ride?3:12,k.ride?2:6,(u,v,w)=>{
    const x=(2*u-1)*(.22+.076*v);
    return point(x,mix(.357,.609,v),mix(-.077,.011,w));
  });
  // A shallow, straight-backed plinth on the curved carbon carrier.
  mould(part,k.black,1,1,(u,v,w)=>[(2*u-1)*.248,.397+.151*v,2.355+.046*w]);
  mould(part,k.rubber,1,1,(u,v,w)=>[(2*u-1)*.241,.403+.139*v,2.399+.005*w]);
  for (const x of [-.208,.208]) for (const y of [.419,.525]) {
    if (!k.ride) stud(part,k.alloy,[x,y,2.405],.0045,'z');
  }
  // Plain, metal-faced model designation, without a decal or texture.
  const nine=new THREE.Shape();
  nine.moveTo(.033,.013);
  nine.absarc(0,.013,.033,0,Math.PI*1.5);
  nine.lineTo(.013,-.02); nine.lineTo(-.01,-.046); nine.lineTo(.007,-.046);
  nine.lineTo(.029,-.018); nine.quadraticCurveTo(.033,-.012,.033,.013);
  const counter=new THREE.Path();
  counter.absarc(0,.013,.019,0,Math.PI*2,true);
  nine.holes.push(counter);
  const u=new THREE.Shape();
  u.moveTo(-.119,.045); u.lineTo(-.119,-.013);
  u.absarc(-.086,-.013,.033,Math.PI,2*Math.PI); u.lineTo(-.053,.045);
  u.lineTo(-.067,.045); u.lineTo(-.067,-.013);
  u.absarc(-.086,-.013,.019,0,-Math.PI,true); u.lineTo(-.105,.045);
  const x=new THREE.Shape([
    [.056,.045],[.073,.045],[.092,.014],[.113,.045],[.13,.045],
    [.101,0],[.131,-.045],[.114,-.045],[.092,-.014],[.071,-.045],
    [.054,-.045],[.084,0],
  ].map(([a,b])=>new THREE.Vector2(a,b)));
  const letters=new THREE.ShapeGeometry([u,nine,x],k.ride?4:12);
  letters.translate(-.006,.473,2.405);
  part.add(new THREE.Mesh(letters,k.alloy));
}

function wing(k:RoadKit) {
  const part=k.part('wing'), span=k.ride?18:52;
  // Dorsal fin follows the actual roof exit and the falling rear screen.
  // Its thin upper edge tapers down onto the main plane's centre section.
  mould(part,k.carbon,k.ride?20:62,k.ride?2:6,(u,v,w)=>{
    const z=mix(.668,mix(1.914,2.053,v),u);
    const crown=1.256-.029*u-.017*u*u;
    const y=mix(rearSpine(z)-.004,crown,v);
    return [(w-.5)*(.015+.019*(1-v)**3),y,z];
  });
  // Inverted, cambered section. Cosine spacing resolves the nose radius
  // without carrying that same vertex density over the flat trailing edge.
  const foil=(u:number,v:number,w:number):XYZ=>{
    const x=.945*(u*2-1), t=(1-Math.cos(Math.PI*v))/2;
    const chord=.365+.035*x*x;
    const z=2.043+.006*x*x+chord*t;
    const y=1.206+.031*x*x+.068*t-.019*Math.sin(Math.PI*t);
    const thickness=chord*(.38*Math.sqrt(t)*(1-t)*(.96-.51*t)+.013);
    return [x,y+thickness*(w-.65),z];
  };
  mould(part,k.carbon,span,k.ride?9:28,foil);
  // Small Gurney flap at the trailing edge.
  mould(part,k.black,span,1,(u,v,w)=>{
    const [x,y,z]=foil(u,1,0);
    return [x,y+.013*v,z-.004+.005*w];
  });
  for (const s of sides) {
    const x=s*.35;
    // The blades hang from above. Leave the entire pressure surface clear.
    const neck:Point[]=[
      [2.18,.836],[2.13,.914],[2.016,1.132],[2.006,1.173],[2.008,1.201],
      [2.022,1.222],[2.057,1.234],[2.19,1.241],[2.205,1.251],[2.198,1.281],
      [2.171,1.294],[2.019,1.281],[1.977,1.265],[1.952,1.241],
      [1.939,1.209],[1.942,1.159],[1.963,1.08],[2.019,.931],[2.031,.836],
    ];
    const slot:Point[]=[
      [2.063,.901],[2.109,.887],[2.076,.956],[1.986,1.128],
      [1.981,1.123],[2.034,.968],
    ];
    plate(part,k.carbon,x,.03,neck,k.ride?0:.002,[slot]);
    plate(part,k.black,x,.077,[
      [1.998,.805],[2.011,.84],[2.043,.856],[2.16,.856],
      [2.188,.844],[2.208,.815],[2.199,.805],
    ],k.ride?0:.003);
    plate(part,k.black,x,.043,[
      [2.066,1.219],[2.104,1.217],[2.202,1.229],[2.2,1.256],[2.087,1.249],
    ],k.ride?0:.001);
    const end:Point[]=[
      [1.995,1.248],[2.007,1.266],[2.081,1.281],[2.44,k.ride?1.351:1.3489],
      [2.465,1.341],[2.469,1.225],[2.454,1.191],[2.406,1.168],
      [2.183,1.117],[2.126,1.116],[2.087,1.136],[2.015,1.221],
    ];
    plate(part,k.carbon,s*.947,.017,end,k.ride?0:.002);
    plate(part,k.accent,s*.956,.0024,[
      [2.031,1.257],[2.43,1.337],[2.456,1.331],[2.456,1.31],
      [2.438,1.324],[2.105,1.263],
    ]);
    if (!k.ride) {
      for (const [z,y] of [[2.103,1.257],[2.174,1.264],[2.062,.874]]) {
        for (const side of sides) stud(part,k.alloy,[x+side*.016,y,z],.007);
      }
      for (const z of [2.056,2.148]) for (const side of sides) {
        stud(part,k.alloy,[x+side*.027,.857,z],.0065,'y');
      }
      for (const [z,y] of [[2.129,1.222],[2.387,1.269]]) {
        stud(part,k.alloy,[s*.957,y,z],.0063);
      }
    }
  }
}

function mirrors(k:RoadKit) {
  const back=new THREE.MeshStandardMaterial({color:0xa0bac6,metalness:.76,roughness:.072});
  const lens=new THREE.MeshStandardMaterial({color:0xd3e1ea,roughness:.17,metalness:.46});
  for (const s of sides) {
    // Both the mirror and the separate door assembly share a hinge in body
    // space so either one can be inspected at any point in the door travel.
    const {pivot,axis,travel}=doorHinge(s);
    const hinge=new THREE.Group(), part=new THREE.Group();
    hinge.position.set(...pivot);
    part.position.copy(hinge.position).negate();
    hinge.add(part);
    k.part('mirrors').add(hinge);
    k.motion(hinge,'open',travel,axis);
    // Fit the foot to the door ledge. The curved stalk narrows at the pivot.
    mould(part,k.rubber,k.ride?4:14,k.ride?2:6,(u,v,w)=>{
      const z=-.662+.153*u;
      const [x,y]=ledge(z,.165+.623*v*(.34+.66*Math.sin(Math.PI*u)));
      return [s*x,y-.005+.016*w,z];
    });
    mould(part,k.black,k.ride?4:12,k.ride?3:8,(u,v,w)=>{
      const r=(1-.52*u)*(.19+.81*Math.sin(Math.PI*v)**.57);
      const z=-.65+.13*v*(1-.52*u)+.061*u;
      const [x,y]=ledge(z,.216+.17*Math.sin(Math.PI*v));
      return [s*mix(x,.971,u),mix(y+.01,.869,u)+(.035*w-.007)*r,z];
    });
    // The mirror's local +Z faces the driver. The cowl follows the same plane
    // at its lip, keeping the left and right mirror rims equally deep.
    const slope=.0335/.114;
    const section=(angle:number,r:number,d:number):XYZ=>{
      const round=(v:number)=>Math.sign(v)*Math.abs(v)**.76;
      const a=r*round(Math.cos(angle)), b=r*round(Math.sin(angle));
      const rise=.054*b+.008*a-.006*a*a;
      return [s*(1.003+.114*a),.909+rise,-.501+.0335*a-.072*rise+d];
    };
    const step=k.ride?20:48;
    const hoop=(r:number,d:number,start=0,end=2*Math.PI)=>
      samples(start,end,step).map(t=>section(t,r,d));
    const cowl=k.ride?[[.03,-.113],[.68,-.086],[.93,-.056],[1,-.029],[1,0]]
      :[[.02,-.113],[.31,-.11],[.5,-.102],[.68,-.091],[.78,-.08],
        [.87,-.066],[.94,-.05],[.986,-.035],[1,-.019],[1,0]];
    skin(part,k.paint,cowl.map(([r,d])=>hoop(r,d)),[0,0,-1]);
    skin(part,k.black,[hoop(.035,-.114),hoop(.001,-.114)],[0,0,-1]);
    skin(part,k.black,[hoop(1,-.003),hoop(1.018,.002),hoop(.951,.007),hoop(.876,.004),
      hoop(.855,-.004)],[s,0,0]);
    const centre=new THREE.Vector3(s*1.003,.909,-.503);
    const right=new THREE.Vector3(1,0,s*slope).normalize();
    const normal=new THREE.Vector3(-s*slope,.072,1).normalize();
    const up=normal.clone().cross(right);
    const outline=hoop(.875,-.002).slice(0,-1).map(p=>{
      const v=new THREE.Vector3(...p).sub(centre);
      return new THREE.Vector2(v.dot(right),v.dot(up));
    });
    const mirror=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(outline)),back);
    mirror.position.copy(centre);
    mirror.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,up,normal));
    mirror.userData.fleetMirror=s<0?'left':'right';
    part.add(mirror);
    // Preserve the planar mesh for the driving scene's rear-view material.
    k.animate(mirror,()=>{});
    skin(part,k.carbon,[hoop(.936,-.061,Math.PI,2*Math.PI),hoop(1.011,-.027,Math.PI,2*Math.PI),
      hoop(1.012,0,Math.PI,2*Math.PI)],[-s,0,0]);
    skin(part,lens,[hoop(.953,-.059,-.066,.57),hoop(.967,-.052,-.066,.57)],[s,0,-1]);
    if (!k.ride) {
      for (const z of [-.63,-.545]) {
        const [x,y]=ledge(z,.262);
        stud(part,k.alloy,[s*x,y-.006,z],.004,'y');
      }
      const camera=new THREE.Mesh(new THREE.CylinderGeometry(.007,.01,.007,18),k.black);
      camera.position.set(s*1.003,.855,-.532);
      part.add(camera);
    }
  }
}

export function build(k:RoadKit):void {
  splitter(k);
  diffuser(k);
  rearOutlets(k);
  wing(k);
  mirrors(k);
  lamps(k);
}
