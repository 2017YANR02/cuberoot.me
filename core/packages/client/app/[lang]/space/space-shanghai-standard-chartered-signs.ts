import * as THREE from 'three';
import type { Face, Plan } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import type { Kit } from './space-shanghai-standard-chartered-kit';

// The shared subset has 银行大厦, but lacks the two preceding characters.
// The missing strokes and the interlaced fascia ribbons are shop geometry,
// drawn in the local tangent plane of the fascia, not runtime font data.
const first: Plan[] = [
  [[.064,.855],[.123,.923],[.281,.808],[.22,.728]],
  [[.014,.592],[.067,.669],[.243,.57],[.185,.483]],
  [[.058,.095],[.233,.398],[.303,.336],[.144,.018]],
  [[.307,.853],[.581,.853],[.581,.974],[.677,.974],[.677,.853],[.957,.853],[.957,.769],
    [.731,.769],[.827,.687],[.994,.607],[.943,.528],[.794,.617],[.677,.731],[.677,.574],
    [.581,.574],[.581,.728],[.443,.599],[.3,.514],[.248,.59],[.408,.68],[.521,.769],[.307,.769]],
  [[.368,.525],[.891,.525],[.891,.161],[.802,.161],[.802,.19],[.455,.19],[.455,.158],[.368,.158]],
  [[.271,.11],[.98,.11],[.98,.025],[.271,.025]],
];
const second: Plan[] = [
  [[.036,.764],[.213,.764],[.213,.974],[.311,.974],[.311,.764],[.457,.764],[.457,.672],
    [.311,.672],[.311,.497],[.457,.555],[.461,.466],[.311,.401],[.311,.133],[.299,.064],
    [.247,.031],[.092,.031],[.066,.125],[.183,.12],[.213,.145],[.213,.362],[.043,.302],
    [.018,.395],[.213,.462],[.213,.672],[.036,.672]],
  [[.473,.881],[.977,.881],[.977,.785],[.782,.785],[.782,.158],[.769,.088],[.71,.042],
    [.505,.042],[.477,.145],[.65,.141],[.681,.164],[.681,.785],[.473,.785]],
];

function relief(k: Kit, b: Members, f: Face, shapes: Plan[], at: Vec3, unit: number, depth: number,
  holes = false) {
  const loop = (path:Plan) => path.map(([x,y])=>new THREE.Vector2((x-.5)*unit,(y-.5)*unit));
  const [x,y,z]=at, a=f(x-.01,0), c=f(x+.01,0);
  const yaw=-Math.atan2(c[2]-a[2],c[0]-a[0]);
  const result=shapes.map((path,i)=>{
    const s=new THREE.Shape(loop(path));
    if (holes && i===4) for (const v of [.263,.383]) {
      s.holes.push(new THREE.Path(loop([[.455,v],[.455,v+.068],[.802,v+.068],[.802,v]])));
    }
    return s;
  });
  const geo=new THREE.ExtrudeGeometry(result,{ depth,bevelEnabled:false,steps:1 });
  k.g.add(geo.rotateY(yaw),b.material,f(x,y,z));
}

export function characters(k: Kit, b: Members, face: Face, at: Vec3, h: number, advance: number,
  tower: boolean, depth = .046) {
  const [x,y,z]=at, start=x-(tower?2.5:1.5)*advance;
  relief(k,b,face,first,[start,y,z],h,depth,true);
  relief(k,b,face,second,[start+advance,y,z],h,depth);
  for (const [i,c] of [...(tower?'银行大厦':'银行')].entries()) {
    const u=start+(i+2)*advance;
    if (h>.4 && h<1) k.text(b,face,c,[u,y,z],h*1.057,h*.94,depth);
    else k.print(b,face,c,[u,y,z+depth*.74],h*.932,h*.94);
  }
}

// Disjoint paths retain the folded returns and narrow white reveals on the
// current stacked entrance plaque. The older crown has the longer terminals.
export function ribbonMark(k: Kit, face: Face, [x,y,z]: Vec3, h: number, depth = .037) {
  const blue: Plan[]=[
    [[.527,.992],[.592,.898],[.601,.854],[.574,.814],[.376,.696],[.761,.473],[.808,.413],
      [.809,.323],[.762,.24],[.233,.552],[.19,.614],[.19,.712],[.233,.793]],
    [[.253,.211],[.432,.107],[.259,.008],[.199,.092],[.195,.16]],
  ];
  const green: Plan[]=[
    [[.758,.79],[.579,.681],[.746,.585],[.808,.659],[.811,.724]],
    [[.239,.499],[.751,.199],[.798,.137],[.801,.072],[.745,.004],[.237,.301],[.19,.37],[.19,.425]],
  ];
  relief(k,k.m.blue,face,blue,[x,y,z],h,depth);
  relief(k,k.m.lime,face,green,[x,y,z],h,depth);
}

export function branchPlaque(k: Kit, f: Face, x: number, y: number, z: number, size: number) {
  const { m,panel,print }=k;
  panel(m.alloy,f,x,y,z,4.88*size,size*1.037,.199);
  panel(m.navy,f,x,y,z+.1,4.84*size,size,.088);
  ribbonMark(k,f,[x-.646*size,y,z+.147],size*.819,.035);
  for (const [i,name] of ['standard','chartered'].entries())
    print(m.lamp,f,name,[x+.193*size,y+(.288-i*.264)*size,z+.155],1.084*size,.213*size);
  characters(k,m.lamp,f,[x+.031*size,y-.266*size,z+.148],.21*size,.222*size,false,.03);
}

