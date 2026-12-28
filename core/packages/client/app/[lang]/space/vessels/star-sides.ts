import * as THREE from 'three';
import { box, mesh, type ShipKit } from './kit';
import { vesselSpecs } from './specs';
import { levels, pane, type StarMaterials } from './star-decks';

const stern=vesselSpecs.star.length/2;
const gateCenter=16.52, leaf=.88;
const [main,gallery,bridge]=levels;

// The moored ship in ../space-shanghai-star.ts uses metres forward from the
// transom. Retain its photographed window stations, adapting the vertical
// rebates to the working decks and cutting a real opening at the boarding gate.
function silhouette() {
  const body=new THREE.Shape();
  body.moveTo(2.19,main);
  body.lineTo(stern-gateCenter-leaf,main);
  const aft=new THREE.Path();
  aft.moveTo(stern-gateCenter-leaf,main);
  aft.lineTo(stern-gateCenter-leaf,1.839); aft.lineTo(3.122,1.839);
  aft.lineTo(4.16,4.247); aft.lineTo(9.417,4.247);
  aft.quadraticCurveTo(11.112,4.218,12.796,1.839);
  aft.lineTo(stern-gateCenter+leaf,1.839); aft.lineTo(stern-gateCenter+leaf,main);
  body.curves.push(...aft.curves);
  body.currentPoint.copy(aft.currentPoint);
  body.lineTo(35.311,main); body.lineTo(39.931,main);
  body.lineTo(39.931,4.422); body.lineTo(42.15,4.478);
  body.bezierCurveTo(41.929,5.081,40.063,7.874,35.311,7.874);
  body.lineTo(7.43,7.874); body.lineTo(6.233,7.874); body.lineTo(5.41,7.259);
  body.lineTo(7.43,7.231); body.lineTo(13.812,7.137);
  body.lineTo(16.286,6.164); body.lineTo(12.763,4.713);
  body.lineTo(2.65,4.713); body.closePath();

  const mainWindow=new THREE.Path();
  mainWindow.moveTo(23.633,1.839); mainWindow.lineTo(35.521,1.839);
  mainWindow.lineTo(37.862,3.411);
  mainWindow.quadraticCurveTo(39.721,4.247,41.193,4.667);
  mainWindow.bezierCurveTo(38.654,6.831,37.46,7.164,34.452,7.164);
  mainWindow.lineTo(22.07,7.164);
  mainWindow.bezierCurveTo(19.391,7.164,18.104,6.374,16.483,4.713);
  mainWindow.bezierCurveTo(19.194,4.72,20.862,4.538,23.633,1.839);

  const lower=new THREE.Path();
  lower.moveTo(15.788,1.883); lower.lineTo(20.944,1.883);
  lower.quadraticCurveTo(19.115,4.327,17.706,4.327);
  lower.lineTo(12.872,4.327); lower.closePath();
  body.holes=[mainWindow,lower];

  const crown=new THREE.Shape();
  crown.moveTo(11.068,7.792); crown.lineTo(15.662,7.792);
  crown.bezierCurveTo(19.387,8.867,18.748,10.53,23.429,10.61);
  crown.lineTo(11.52,10.61); crown.lineTo(10.57,10.61);
  crown.lineTo(9.781,10.61); crown.lineTo(12.441,9.556); crown.closePath();
  const recess=new THREE.Shape();
  recess.moveTo(15.11,7.798); recess.lineTo(19.896,7.798);
  recess.quadraticCurveTo(19.08,9.124,18.279,9.36);
  recess.lineTo(15.065,9.36); recess.closePath();
  return {body,crown,recess,trim:[mainWindow,lower,aft]};
}

// Turn the upper lips into the radiused deck corners. Keep both the trim
// and the shell on the same surface as the bow starts to narrow.
function breadth(x:number,y:number,z:number) {
  const bow=THREE.MathUtils.smoothstep(-z,10.42,15)*.197
    +THREE.MathUtils.smoothstep(-z,15,17.2)*.49;
  const aft=THREE.MathUtils.smoothstep(z,17.52,19.56)
    *THREE.MathUtils.smoothstep(y,5.5,7.215)*.923;
  const sun=THREE.MathUtils.smoothstep(y,9.576,10.55)
    *(.204+1.152*THREE.MathUtils.smoothstep(z,13.43,15.17));
  return x-Math.sign(x)*(bow+aft+sun);
}

function moulding(group:THREE.Group,mat:THREE.Material,outline:THREE.Shape,x:number,n:number) {
  const geometry=new THREE.ExtrudeGeometry(outline,{depth:.214,curveSegments:n,bevelEnabled:false});
  geometry.rotateY(Math.PI/2).translate(x-.107,0,stern);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++)p.setX(i,breadth(p.getX(i),p.getY(i),p.getZ(i)));
  geometry.computeVertexNormals();
  mesh(group,mat,geometry);
}

// Flat luminous ribbon, two triangles per span. Averaging adjacent tangents
// keeps the thin light continuous through the rounded corners at a distance.
function strip(group:THREE.Group, mat:THREE.Material, path:THREE.Path, x:number,n:number,w:number) {
  const positions:number[]=[],index:number[]=[];
  const points=path.getPoints(n);
  const count=points.length-1;
  const closed=points[0].equals(points[count]);
  for(let i=0;i<=count;i++) {
    const a=points[i===0 ? (closed?count-1:0) : i-1];
    const b=points[i===count ? (closed?1:count) : i+1];
    const normal=new THREE.Vector2(a.y-b.y,b.x-a.x).setLength(w/2);
    const p=points[i];
    const offset=breadth(x,p.y,stern-p.x);
    positions.push(offset,Math.max(main,p.y-normal.y),stern-p.x+normal.x,
      offset,Math.max(main,p.y+normal.y),stern-p.x-normal.x);
    if(i>0) {
      const j=i*2;
      if(x>0)index.push(j-2,j,j-1,j-1,j,j+1);
      else index.push(j-2,j-1,j,j-1,j+1,j);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  mesh(group,mat,geometry);
}

export function fairings(kit:ShipKit,m:StarMaterials) {
  const profile=silhouette();
  for(const side of [-1,1]) {
    const group=side<0
      ? kit.part('star-port-fairing','decks','左舷曲面围板','Port fairing',[-6.4,1.8,0])
      : kit.part('star-starboard-fairing','decks','右舷曲面围板','Starboard fairing',[6.4,1.8,0]);
    const n=kit.detail?10:3;
    moulding(group,m.enamel,profile.body,side*6.877,n);
    moulding(group,m.enamel,profile.crown,side*6.71,n);
    for(const path of profile.trim) {
      strip(group,m.blue,path,side*(kit.detail?6.989:6.997),n,kit.detail?.064:.124);
    }
    if(!kit.detail)continue;
    moulding(group,m.frame,profile.recess,side*6.642,n);
    for(let k=0;k<4;k++) {
      const s=17.15+.653*k;
      const gill=new THREE.Path();
      gill.moveTo(s,7.89);
      gill.quadraticCurveTo(s-.612,7.998,s-1.191,8.44+.196*k);
      strip(group,m.blue,gill,side*6.838,6,.108);
    }
    // Mounting feet for the operator and ship name plates.
    box(group,m.steel,[side*6.861,7.838,14.57],[.254,.114,5.628]);
    box(group,m.steel,[side*6.623,10.512,2.21],[.267,.111,10.06]);
    for(let i=-2;i<=2;i++) {
      const z=2.21+i*2.17;
      box(group,m.steel,[side*6.589,10.989,z],[.061,1.366,.082]);
      box(group,m.steel,[side*6.424,10.787,z],[.523,.093,.085]);
    }
  }
}

// The fixed lights either side of each gate are on a separate track. Moving
// the paired leaves into the pockets does not reveal a pane across the opening.
export function slidingEntry(kit:ShipKit,group:THREE.Group,m:StarMaterials,
  x:number, y:number, z:number, yaw:number, half=1) {
  const frame=new THREE.Group();
  frame.position.set(x,y,z);
  frame.rotation.y=yaw;
  group.add(frame);
  const h=2.24;
  box(frame,m.frame,[0,h+.063,0],[half*4,.126,.217]);
  box(frame,m.warm,[0,h+.055,.111],[half*1.946,.033,.016]);
  box(frame,m.steel,[0,.013,0],[half*2,.026,.167]);
  pane(frame,m,[[-half,0],[half,0]],h+.126,2.82);
  for(const side of [-1,1]) {
    const panel=new THREE.Group();
    frame.add(panel);
    panel.position.set(side*half/2,0,.109);
    if(!kit.ride)kit.motion(panel,'slide',half+.027,[side,0,0]);
    pane(panel,m,[[-half/2+.027,0],[half/2-.027,0]],.067,h-.067);
    for(const edge of [-1,1]) {
      box(panel,m.steel,[edge*(half/2-.021),h/2,0],[.042,h-.036,.068]);
      box(panel,m.frame,[0,h/2+edge*(h/2-.06),0],[half-.062,.08,.074]);
    }
    // Overlapping weather seal at the centreline of the two closed leaves.
    if(side<0)box(panel,m.frame,[half/2,h/2,0],[.013,h-.036,.076]);
    const handle=-side*(half/2-.123);
    box(panel,m.steel,[handle,1.054,.086],[.034,.685,.038]);
    for(const height of [.781,1.327]) box(panel,m.steel,[handle,height,.048],[.027,.028,.081]);
    box(panel,m.warm,[0,1.479,.021],[half-.084,.025,.008]);
    box(frame,m.steel,[side*(half+.026),1.41,0],[.052,2.82,.081]);
  }
}

export function sideGlazing(kit:ShipKit,group:THREE.Group,m:StarMaterials) {
  for(const side of [-1,1]) {
    const x=6.423*side;
    const sill=main+.048;
    function wall(a:number,b:number,low:number,high:number,count:number) {
      const center=(a+b)/2, mid=(low+high)/2;
      pane(group,m,[[x,a],[x,b]],low,high);
      if(!kit.detail)return;
      for(let i=0;i<=count;i++) {
        const z=a+(b-a)*i/count;
        box(group,m.frame,[x,mid,z],[.132,high-low,.113]);
        box(group,m.steel,[x+.069*side,mid,z],[.016,high-low,.022]);
      }
      for(const y of [low+.054,high-.054])box(group,m.frame,[x,y,center],[.117,.108,b-a]);
    }
    wall(-14.865,gateCenter-leaf,sill,gallery-.18,14);
    wall(gateCenter+leaf,18,sill,gallery-.18,1);
    wall(-14.865,16.8,gallery,bridge-.18,15);
    if(kit.detail) {
      slidingEntry(kit,group,m,x,main,gateCenter,side*Math.PI/2,leaf);
      box(group,m.frame,[x,4.568,.982],[.231,.247,31.87]);
      box(group,m.steel,[x,main+.027,.388],[.127,.054,30.51]);
    } else {
      pane(group,m,[[x,gateCenter-leaf],[x,gateCenter+leaf]],sill,gallery-.18);
      for(let k=0;k<13;k++)box(group,m.frame,[x,4.56,-14.83+2.624*k],[.15,5.82,.125]);
    }
  }
}
