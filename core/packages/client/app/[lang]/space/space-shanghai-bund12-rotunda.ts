import * as THREE from 'three';
import type { Point } from './space-shanghai-block';
import { apothem, centre, floor, halfBay, mould, oct, octagon, polar, ring, series, sides, type Bay, type Kit, type Mat } from './space-shanghai-bund12-kit';

// Star mosaic after the radial setting-out in the 1923 general-office plan.
// Every dark/light junction terminates on the neighbouring ray's endpoint.
function pavement(k:Kit) {
  const {m}=k, b=k.at();
  const y=floor+.004;
  const fill=(mat:Mat,points:Point[],height=y) => {
    const contour=points.map(([x,z])=>new THREE.Vector2(x,-z));
    b.add(mat,new THREE.ShapeGeometry(new THREE.Shape(contour)).rotateX(-Math.PI/2),0,height,0);
  };
  for (const [a,r,h,mat] of [
    [0,.417,.004,m.cream],[.417,.478,.005,m.ink],[.478,.531,.004,m.ochre],
    [.531,.594,.005,m.ink],[.594,.924,.004,m.red],[.924,1.018,.005,m.ink],
    [1.018,1.076,.006,m.cream],[1.076,1.104,.004,m.edge],
  ] as const) ring(b,mat,0,centre,floor+h,a,r);
  for(const i of series(16)) {
    const a=i*oct/2, r=i%2?3.517:4.219;
    const head=polar(r,a), root=polar(1.105,a), tail=polar(2.17,a+oct/4);
    for(const side of sides) {
      const toe=polar(1.105,a+side*oct/4);
      fill(side<0?m.ink:m.ochre,[root,toe,head]);
      const fork=polar(r-.391,a+side*.018);
      fill(m.cream,[polar(1.257,a+side*.071),polar(1.118,a+side*.153),fork],y+.002);
    }
    fill(i%2?m.leaf:m.red,[polar(1.611,a+.112),tail,polar(1.611,a+oct/2-.112)],y+.003);
    const lozenge=polar(3.885,a+oct/4);
    fill(m.ink,[polar(2.407,a+oct/4),polar(3.365,a+.106),lozenge,polar(3.365,a+oct/2-.106)]);
    fill(m.cream,[polar(2.737,a+oct/4),polar(3.32,a+.151),polar(3.604,a+oct/4),polar(3.32,a+oct/2-.151)],y+.003);
    const p=polar(.771,a);
    ring(b,m.cream,p[0],p[1],y+.002,0,.074,8);
  }
  for(const [a,r,mat] of [[4.256,4.31,m.ink],[4.31,4.442,m.ochre],[4.442,4.51,m.ink],
    [4.51,4.773,m.cream],[4.773,4.926,m.red],[4.926,4.968,m.ink]] as const) {
    ring(b,mat,0,centre,y,a,r,8,oct/2);
  }
  for(const i of series(8)) {
    const arch=k.radial(i*oct,4.318);
    for(let j=-7;j<=7;j++) {
      const geo=new THREE.PlaneGeometry(.096,.096).rotateZ(Math.PI/4).rotateX(-Math.PI/2);
      arch.add(j%2?m.ink:m.ochre,geo,j*.219,y+.003,.033);
    }
  }
}

// The bronze neck bells are independent of the wall behind them, just as
// the eight old monolithic entrance columns are drawn on the ground plan.
function ochreColumn(k:Kit,angle:number) {
  const {m}=k, b=k.radial(angle,5.851);
  b.box(m.deep,0,floor+.079,0,1.191,.158,1.191);
  b.box(m.bronze,0,.475,0,1.098,.127,1.098);
  b.lathe(m.bronze,0,0,[[.546,.531],[.531,.588],[.496,.618],[.479,.688],[.456,.723],[.456,.869],[.49,.901],[.481,.983],[.411,1.048]],24);
  b.lathe(m.edge,0,0,[[.476,.657],[.511,.671],[.517,.707],[.462,.741]],24);
  b.lathe(m.blush,0,0,[[.416,1.026],[.428,1.38],[.428,2.683],[.412,4.255],[.381,5.683],[.379,6.142]],24);
  b.lathe(m.bronze,0,0,[[.378,6.072],[.416,6.125],[.418,6.206],[.384,6.232],[.428,6.389],[.49,6.532],[.573,6.676],[.58,6.729]],24);
  b.lathe(m.edge,0,0,[[.414,6.142],[.437,6.161],[.439,6.182],[.416,6.206]],24);
  for (let i=0;i<16;i++) {
    const a=angle+2*oct*i/4;
    const [x,z]=polar(5.851,angle), [u,d]=polar(.413,a,0);
    const leaf=k.at(x+u,z+d,a);
    // Fold each acanthus leaf along its midrib for a raised bronze highlight.
    const xyz:number[]=[],uv:number[]=[];
    for(const [h,w,depth] of [[6.236,.022,-.013],[6.393,.068,.052],[6.565,.087,.134],[6.604,.046,.183],[6.569,.011,.214]]) {
      for(const side of [-1,0,1]) {
        xyz.push(w*side,h,depth+(side?0:.029));
        uv.push(.5+side/2,h);
      }
    }
    const geo=new THREE.BufferGeometry(), ids:number[]=[];
    for (let j=0;j<4;j++)for(const q of [j*3,j*3+1])ids.push(q,q+1,q+3,q+1,q+4,q+3);
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(ids);geo.computeVertexNormals();
    leaf.add(i%2?m.bronze:m.edge,geo);
  }
  b.box(m.bronze,0,6.763,0,1.151,.091,1.151);
  b.box(m.edge,0,6.828,0,1.18,.048,1.18);
  b.box(m.ivory,0,6.952,0,1.217,.209,1.217);
  b.box(m.ash,0,7.115,0,1.268,.121,1.268);
  b.box(m.ivory,0,7.284,0,1.36,.218,1.36);
}

export function throughArch(b:Bay,mat:Mat,half:number,base:number,spring:number,r:number,cap:number,thick:number,sharedEnds=false) {
  const wall=new THREE.Shape().moveTo(-half,base).lineTo(-r,base).lineTo(-r,spring)
    .absarc(0,spring,r,Math.PI,0,true).lineTo(r,base)
    .lineTo(half,base).lineTo(half,cap).lineTo(-half,cap).closePath();
  const geo=new THREE.ExtrudeGeometry(wall,{depth:thick,bevelEnabled:false,curveSegments:12});
  if(sharedEnds) {
    // A continuous window wall has no hidden triangles at the meeting
    // planes between adjoining arches. Its outer ends meet solid piers.
    const p=geo.getAttribute('position'),keep:number[]=[];
    for(let i=0;i<p.count;i+=3) {
      if(sides.some(s=>Math.abs(p.getX(i)-s*half)<1e-5 &&
        Math.abs(p.getX(i+1)-s*half)<1e-5 && Math.abs(p.getX(i+2)-s*half)<1e-5))continue;
      keep.push(i,i+1,i+2);
    }
    geo.clearGroups();
    geo.setIndex(keep);
  }
  b.add(mat,geo,0,0,-thick);
}

function arcade(k:Kit,i:number) {
  const {m}=k, b=k.radial(i*oct);
  const spring=3.904,r=2.073;
  throughArch(b,m.ash,halfBay+.184,floor-.021,spring,r,7.523,.432);
  for(const s of sides) {
    b.box(m.deep,s*2.586,.449,.052,1.063,.397,.121);
    b.box(m.ivory,s*2.616,.685,.076,.997,.091,.152);
    b.box(m.blush,s*2.579,2.276,.041,.728,3.074,.109);
    b.frame(m.ivory,s*2.579,2.28,.106,.578,2.87,.054,.038);
    b.box(m.ivory,s*2.149,2.184,.048,.153,3.38,.126);
    b.box(m.deep,s*2.605,spring-.054,.075,1.144,.172,.202);
    b.box(m.ivory,s*2.605,spring+.064,.071,1.109,.069,.163);
    b.box(m.bronze,s*2.113,2.214,.102,.052,3.207,.062);
  }
  mould(b,m.ivory,0,spring,0,[[r+.332,0],[r+.34,.105],[r+.307,.154],[r+.245,.155],[r+.237,.109],[r+.051,.118],[r,.08]]);
  mould(b,m.bronze,0,spring,0,[[r+.135,.121],[r+.136,.147],[r+.092,.151],[r+.084,.115]]);
  b.box(m.ivory,0,6.162,.108,.371,.576,.163);
  b.box(m.edge,0,6.161,.211,.189,.219,.044);
  // Each arc is open right through. The five western passages connect to
  // the counter hall. Above them the stone band carries the mosaic drum.
  b.box(m.deep,0,6.701,.055,6.11,.173,.163);
  b.box(m.ivory,0,6.829,.122,6.059,.085,.264);
  b.box(m.ivory,0,7.308,.189,6.061,.143,.384);
  b.box(m.ochre,0,7.159,.069,6.038,.132,.16);
  for(const j of series(19))b.box(m.ivory,(j-9)*.308,7.135,.172,.204,.129,.147);
  const back=k.radial(i*oct,apothem+.434);
  mould(back,m.ivory,0,spring,0,[[r,-.034],[r+.039,-.109],[r+.15,-.117],[r+.163,0]]);
}

export function rotunda(k:Kit) {
  pavement(k);
  for (const i of series(8)) {
    arcade(k,i);
    ochreColumn(k,(i+.5)*oct);
    const cove=k.radial(i*oct,5.418);
    cove.disc(k.m.bronze,0,7.338,0,.153,.111,.166,12);
    cove.disc(k.m.edge,0,7.287,0,.142,.026,.149,12);
    cove.disc(k.m.milk,0,7.271,0,.111,.014,.122,12);
  }
  const {g,m}=k;
  // Within the original shell the gallery soffit closes against the
  // marble drum. The stepped octagonal lip binds the column capitals.
  for(const [base,h,r,mat] of [[7.373,.129,5.137,m.ivory],[7.501,.087,5.058,m.deep],[7.585,.117,5.151,m.ochre],
    [7.7,.183,5.263,m.ivory],[7.878,.158,5.511,m.ash],[8.033,.157,5.674,m.ivory]] as const) {
    g.extrude({points:octagon(apothem+.442),holes:[octagon(r)]},base,h,mat);
  }
}
