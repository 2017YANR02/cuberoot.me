import * as THREE from 'three';
import { avenueTree } from './space-shanghai-avenue';
import { localFace, onFace, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import { at, course, local, walk, type Route, type Street } from './space-shanghai-pudong-century-street-kit';

const pi = Math.PI;

// The frame follows the long side of the furniture. Offsets are measured
// to the right when following the plan in north-up map coordinates.
function frame(p: Point, yaw: number) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const point=(x:number,z:number):Point => [p[0]+x*c-z*s,p[1]+x*s+z*c];
  const ring=(a:number,b:number,k:number,z=0):Plan => [
    point(-a+k,z-b),point(a-k,z-b),point(a,z-b+k),point(a,z+b-k),
    point(a-k,z+b),point(-a+k,z+b),point(-a,z+b-k),point(-a,z-b+k),
  ];
  return {point,ring,f:localFace(...local(p),yaw)};
}

export function plant({g,m,top,run}: Street, p: Point, yaw: number, scale=1, kind: 0|6|8=0, y=walk) {
  const seed=Math.round(1123*p[0]+1379*p[1]);
  const v=.5+.5*Math.sin(seed);
  const [x,z]=local(p);
  const spread=scale*(kind===8 ? 2.52 : 3.31+.41*v);
  avenueTree(g,[x,y,z,3.39+.38*v,scale*(5.37+1.23*v),spread,spread*.91,yaw,kind,seed],m.bark,
    kind===8 ? m.fan : kind===6 ? m.evergreen : m.crown);
  // Slotted grilles stay nearly flush. Their central octagon leaves room
  // for the taper and buttress of each trunk above the soil.
  const {ring,point}=frame(p,yaw);
  if(y<.2) {
    top(ring(.79,.702,.052),y+.008,m.iron);
    top(ring(.73,.645,.042),y+.011,m.granite);
    const r=course([point(-.7,0),point(.7,0)]);
    for(let j=-4;j<=4;j++) {
      const d=j*.133;
      const gap=Math.sqrt(Math.max(0,.29**2-d*d));
      if(gap) {
        run(r,.024,.7-gap,d-.021,d+.021,y+.013,m.iron);
        run(r,.7+gap,1.376,d-.021,d+.021,y+.013,m.iron);
      } else run(r,.024,1.376,d-.021,d+.021,y+.013,m.iron);
    }
    top(ring(.295,.295,.174),y+.014,m.bark);
  }
  g.add(new THREE.CylinderGeometry(.13,.287,.41,7,1,true),m.bark,at(p,y+.189));
}

export function trees(k: Street, r: Route, stations: number[], d: number, scale=1, kind: 0|6|8=0, y=walk) {
  for(const u of stations) plant(k,r.pos(u,d),r.yaw(u),scale,kind,y);
}

export function bed({g,m,slab}: Street, p: Point, yaw: number, long: number, wide: number,
  flower: 0|1|2=0, y=walk) {
  const {ring,point}=frame(p,yaw);
  const a=long/2,b=wide/2,corner=Math.min(.38,b*.54);
  slab(ring(a,b,corner),Math.min(y-.025,.008),y+.224,m.granite);
  slab(ring(a+.028,b+.028,corner),y+.224,y+.29,m.kerb);
  slab(ring(a-.087,b-.087,corner*.9),y+.29,y+.391,m.privet);
  const count=Math.max(3,Math.ceil(long/1.07));
  const dome=(a:number,b:number,c:number,twist:number) => {
    const geo=new THREE.IcosahedronGeometry(1,0);
    geo.rotateY(twist);
    geo.setAttribute('normal',geo.getAttribute('position').clone());
    return geo.scale(a,b,c);
  };
  for(let j=0;j<count;j++) {
    const d=(j+.5)/count;
    const u=(d-.5)*(long-.46);
    const t=Math.sin(p[0]+j*23.8);
    // Overlapping clipped shrubs, with a lower band of flowers along
    // the street edge. Only the sprays in the tree canopy use alpha.
    const shrub=dome((long-.29)/count*.83,.303+.067*t,(wide-.215)*(flower?.41:.56),t);
    g.add(shrub,t>.58?m.lime:m.privet,at(point(u,flower?b*.23:0),y+.417));
    if(!flower) continue;
    const q=dome((long-.38)/count*.794,.135+.038*t,(wide-.19)*.235,t*2.576);
    const pale=(j%5===0)===(flower===2);
    g.add(q,pale?m.blush:m.scarlet,at(point(u,-b*.535),y+.465));
    // Short, staggered flower heads break up the clipped hedge silhouette.
    // The lower halves nest in the mound without separate stem geometry.
    for(let n=0;n<3;n++){
      const phase=13.831*p[0]+2.49*n+5.89*j;
      const x=u+(n-1)*.23+.072*Math.sin(phase);
      const z=-b*(.535+.133*Math.cos(phase));
      const h=.566+.031*t+.026*Math.sin(phase);
      const head=new THREE.OctahedronGeometry(.091+.017*Math.cos(phase)).rotateY(phase);
      g.add(head,(n===1)!==pale?m.blush:m.scarlet,at(point(x,z),y+h));
    }
  }
}

export function bench({g,m}: Street, p: Point, yaw: number, y=walk) {
  const {f}=frame(p,yaw);
  for (const u of [-.87,.87]) {
    panel(g,f,[.098,.391,.416],[u,y+.186,0],m.iron);
    panel(g,f,[.16,.043,.526],[u,y+.022,0],m.silver);
    g.beam(f(u,y+.346,-.203),f(u,y+.827,-.291),.064,m.iron);
    g.beam(f(u,y+.403,.166),f(u,y+.579,.166),.036,m.silver);
    g.beam(f(u,y+.579,.166),f(u,y+.609,-.225),.036,m.silver);
  }
  for (let j=-2;j<=2;j++) panel(g,f,[2.147,.064,.087],[0,y+.404,j*.099],m.timber);
  for (let j=0;j<3;j++) panel(g,f,[2.127,.091,.052],[0,y+.549+j*.106,-.202-j*.02],m.timber);
}

function post({g,m}: Street, p: Point, y: number, h: number, diameter: number) {
  const r=diameter/2;
  g.add(new THREE.CylinderGeometry(r*.71,r,h,8,1,true),m.powder,at(p,y+h/2));
  g.add(new THREE.CylinderGeometry(r*1.23,r*1.55,.384,8),m.silver,at(p,y+.183));
  g.add(new THREE.CylinderGeometry(r*1.1,r*1.22,.081,7,1,true),m.iron,at(p,y+.412));
}

// Discrete tapered arms leave the underside of the housing free for its lens.
export function lamp(k: Street, p: Point, yaw: number, right: number, y=walk, twin=false) {
  const {g,m,slab}=k;
  const h=8.28+ (twin?1.03:0);
  post(k,p,y,h,.217);
  g.add(new THREE.CylinderGeometry(.082,.098,.063,9),m.silver,at(p,y+h));
  const {f,point}=frame(p,yaw);
  const arm=(a: THREE.Vector3Tuple,b: THREE.Vector3Tuple,r: number) => {
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),axis=end.clone().sub(start);
    const tube=new THREE.CylinderGeometry(r*.933,r,axis.length()+.021,7,1,true);
    const align=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
    g.add(tube,m.powder,start.lerp(end,.5).toArray(),align);
  };
  for(const side of twin ? [-1,1] : [right]) {
    const a=f(0,y+h-.872,0), b=f(0,y+h-.311,side*.437), c=f(0,y+h-.052,side*1.004);
    arm(a,b,.057);
    arm(b,c,.053);
    arm(c,f(0,y+h+.105,side*1.762),.047);
    const head=frame(point(0,2.047*side),yaw);
    slab(head.ring(.214,.514,.141),y+h+.049,y+h+.176,m.silver);
    panel(g,head.f,[.339,.059,.783],[0,y+h+.049,.023*side],m.iron);
    panel(g,head.f,[.285,.052,.679],[0,y+h+.005,.053*side],m.light);
  }
}

export function lamps(k: Street, r: Route, stops: number[], d: number, right: number, y=walk) {
  for(const s of stops) lamp(k,r.pos(s,d),r.yaw(s),right,y);
}

export function drain({m,run}: Street, r: Route, u: number, d: number, y=walk) {
  run(r,u-.49,u+.49,d-.153,d+.153,y+.006,m.iron);
  for(let i=-5;i<=5;i++) run(r,u+i*.081-.017,u+i*.081+.017,d-.131,d+.131,y+.009,m.silver);
}

// Printed traffic labels are flat die-cut faces on each side of the enamel.
// Set the lettering after checking the project's fixed source font.
function print(k: Street, f: Face, text: string, x: number, y: number, z: number, width: number, height: number) {
  for(const ch of text) if(!k.font.data.glyphs[ch]) throw Error('Missing street plate glyph '+ch);
  const geo=new THREE.ShapeGeometry(k.font.generateShapes(text,1),/^[A-Z ]+$/.test(text) ? 2 : 1);
  geo.computeBoundingBox();
  const box=geo.boundingBox!, size=box.getSize(new THREE.Vector3()), centre=box.getCenter(new THREE.Vector3());
  geo.translate(-centre.x,-centre.y,0).scale(width/size.x,height/size.y,1);
  // Discard sub-pixel slivers from collinear font contours before the
  // rotated letters are converted to Float32 for Blender.
  const pos=geo.attributes.position, source=geo.index!.array;
  const keep:number[]=[];
  for(let i=0;i<source.length;i+=3) {
    const a=source[i],b=source[i+1],c=source[i+2];
    const area=(pos.getX(b)-pos.getX(a))*(pos.getY(c)-pos.getY(a))-
      (pos.getY(b)-pos.getY(a))*(pos.getX(c)-pos.getX(a));
    if(Math.abs(area)>1.4e-7) keep.push(a,b,c);
  }
  geo.setIndex(keep);
  const v=f(1,0),o=f(0,0);
  geo.rotateY(-Math.atan2(v[2]-o[2],v[0]-o[0]));
  k.g.add(geo,k.m.paint,f(x,y,z));
}

const names={
  east: ['陆家嘴东路','E LUJIAZUI RD','西','W','东','E'],
  ring: ['陆家嘴环路','LUJIAZUI RING RD','北','N','南','S'],
  pudong: ['浦东南路','S PUDONG RD','北','N','南','S'],
  century: ['世纪大道','CENTURY AVE','西','W','东','E'],
  jinzhou: ['金洲街','JINZHOU ST','北','N','南','S'],
} as const;

export function plate(k: Street, p: Point, yaw: number, key: keyof typeof names) {
  const {g,m}=k;
  post(k,p,walk,2.606,.141);
  const {f}=frame(p,yaw);
  const [zh,en,left,l,right,r]=names[key];
  panel(g,f,[2.348,.794,.088],[0,2.998,0],m.silver);
  panel(g,f,[.414,.084,.112],[0,2.578,0],m.silver);
  for (const face of [f,frame(p,yaw+pi).f]) {
    panel(g,face,[2.31,.759,.011],[0,2.998,.048],m.sign);
    for(const a of [-1,1]) {
      panel(g,face,[2.24,.016,.008],[0,2.998+.344*a,.055],m.paint);
      panel(g,face,[.016,.681,.008],[1.114*a,2.998,.055],m.paint);
      panel(g,face,[.013,.638,.008],[.823*a,2.998,.055],m.paint);
      const forward=(a>0)===(face===f);
      print(k,face,forward?right:left,.969*a,3.075,.061,.15,.162);
      print(k,face,forward?r:l,.969*a,2.877,.061,.105,.113);
    }
    print(k,face,zh,0,3.104,.061,zh.length===3?1.09:1.441,.283);
    print(k,face,en,0,2.829,.061,1.344,.141);
  }
}

export function stop(k: Street, p: Point, yaw: number) {
  const {g,m}=k;
  const {point,f}=frame(p,yaw);
  // The pole and roof sit behind the boarding strip. Omit route numbers
  // and schedules, which have changed since the tunnel works.
  for(const x of [-3.481,0,3.481]) {
    post(k,point(x,.623),walk,2.76,.126);
    g.beam(f(x,2.355,.623),f(x,2.814,-.251),.082,m.silver);
    panel(g,f,[.086,.112,1.861],[x,2.813,.008],m.silver);
  }
  panel(g,f,[7.891,.096,1.952],[0,2.914,0],m.powder);
  for(const z of [-.956,.956]) panel(g,f,[7.896,.188,.066],[0,2.907,z],m.silver);
  for(const x of [-1.742,1.742]) {
    onFace(g,f,new THREE.PlaneGeometry(3.376,1.891).translate(x,1.463,.654),m.screen);
    for (const y of [.517,2.409]) panel(g,f,[3.473,.064,.091],[x,y,.654],m.silver);
    for (const y of [1.235,1.323]) panel(g,f,[3.375,.029,.014],[x,y,.654],m.paint);
    panel(g,f,[2.616,.035,.181],[x,2.836,-.292],m.light);
    bench(k,point(x,.213),yaw+pi);
  }
  const marker=point(-4.92,-.632);
  post(k,marker,walk,2.59,.134);
  for(const side of [1,-1]) {
    const fm=frame(marker,yaw+(side>0?0:pi)).f;
    panel(g,fm,[.831,1.597,.051],[0,1.698,.083],m.silver);
    panel(g,fm,[.788,1.528,.028],[0,1.701,.12],m.sign);
    print(k,fm,'公交站',0,2.203,.141,.572,.153);
    print(k,fm,'BUS',0,1.989,.141,.334,.122);
    panel(g,fm,[.716,.836,.023],[0,1.42,.141],m.paint);
    for(const z of [1.169,1.419,1.669]) {
      panel(g,fm,[.593,.024,.01],[0,z,.158],m.sign);
      for(let i=-2;i<=2;i++) panel(g,fm,[.021,.07,.011],[i*.115,z-.027,.162],m.sign);
    }
  }
  const board=frame(point(0,-.99),yaw+pi).f;
  panel(g,board,[3.203,.315,.052],[0,2.914,0],m.sign);
  print(k,board,'陆家嘴东路浦东南路',0,2.916,.032,2.565,.229);
}
