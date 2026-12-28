import * as THREE from 'three';
import { onFace, panel, removeCollinearCaps, ribbon, wordmark, type Face, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { bearingLine, level, limit, walk } from './space-shanghai-bund-zhapu-bridge-grade';
import { corner, cuts, divisions, edge, sides, turn, wallX, type Works } from './space-shanghai-bund-zhapu-bridge-kit';

// The shared city font does not contain the first character of the
// inscription. Model its five strokes as a single closed silhouette.
const zha:Point[]=[
  [.329,1],[.448,.945],[.412,.886],[.354,.794],[.779,.862],[.865,.901],
  [.986,.828],[.98,.768],[.787,.752],[.49,.716],[.489,.538],[.723,.588],
  [.802,.613],[.892,.556],[.9,.497],[.49,.441],[.493,.288],[.779,.338],
  [.863,.365],[.956,.3],[.948,.243],[.491,.189],[.491,.039],[.439,0],
  [.366,.052],[.369,.696],[.29,.682],[.168,.565],[.045,.506],[.011,.557],
  [.17,.737],[.289,.93],
];
export function inscription({g,font,m}:Works,f:Face,width:number,height:number,depth:number) {
  const pitch=width/4;
  for (const [i,letter] of [...'乍浦路桥'].entries()) {
    const shapes=i===0 ? [new THREE.Shape(zha.map(p=>new THREE.Vector2(...p)))] : font.generateShapes(letter,1);
    const geo=new THREE.ExtrudeGeometry(shapes,{depth,bevelEnabled:false,curveSegments:2});
    removeCollinearCaps(geo);
    geo.computeBoundingBox();
    const size=geo.boundingBox!.getSize(new THREE.Vector3());
    const middle=geo.boundingBox!.getCenter(new THREE.Vector3());
    geo.translate(-middle.x,-middle.y,0);
    geo.scale(.841*pitch/size.x,height/size.y,1);
    geo.translate((i-1.5)*pitch,0,0);
    onFace(g,f,geo,m.red);
  }
}

// The shallow recess under the cap and the rolled base continue all
// the way around the returns. Positive d is towards the pedestrian.
const section:Point[]=[
  [-.129,-.18],[.114,-.18],[.205,.002],[.204,.041],[.193,.077],[.164,.098],
  [.119,.113],[.119,.829],[.107,.846],[.107,.867],[.133,.884],
  [.133,1.059],[.121,1.074],[-.129,1.074],[-.149,1.051],
  [-.149,.949],[-.127,.943],[-.127,.858],[-.143,.848],
];

const bend=(side:number,end:number,t:number,d:number,h:number):Vec3=>{
  const z=bearingLine(end)+end*turn*Math.sin(t);
  return [side*(corner-(turn+d)*Math.cos(t)),walk(z)+h,z+end*d*Math.sin(t)];
};
export const landingZ=(end:number)=>bearingLine(end)+end*turn;

function returnSlab({loft,m}:Works,side:number,end:number) {
  const start=bearingLine(end),finish=landingZ(end);
  const outer=(z:number)=>corner-Math.sqrt(Math.max(0,turn*turn-(z-start)**2));
  const curve=divisions(.193,Math.PI/2,20).map(t=>start+end*turn*Math.sin(t));
  const row=[...curve,...cuts(Math.min(finish,limit(end)),Math.max(finish,limit(end)))
    .filter(t=>Math.abs(t-finish)>.001)].sort((a,b)=>a-b);
  loft(m.stone,row,z=>{
    const x=side*outer(z),n=side*(edge-.087),y=walk(z)-.006;
    const l=Math.min(n,x),r=Math.max(n,x);
    return [[l,-.349,z],[r,-.349,z],[r,y,z],[l,y,z]];
  },true);
}

function plaque(k:Works,side:number,end:number) {
  const {g,m}=k;
  const at=(u:number,y:number,d=0)=>bend(side,end,.792+side*end*u/turn,.119+d,y);
  const face:Face=(u,y,d=0)=>at(u,.503+y,.022+d);
  // Six concealed lights graze the cast bridge name from below.
  const width=2.108;
  for (const x of [-width/2,width/2]) panel(g,at,[.047,.626,.036],[x,.503,.017],m.trim);
  const band=(h:number)=>{
    const u=divisions(-width/2,width/2,20);
    ribbon(g,u.map(i=>at(i,h+.015,.038)),u.map(i=>at(i,h-.015,.038)),m.trim);
    ribbon(g,u.map(i=>at(i,h+.015,-.001)),u.map(i=>at(i,h+.015,.038)),m.trim);
    ribbon(g,u.map(i=>at(i,h-.015,.038)),u.map(i=>at(i,h-.015,-.001)),m.buff);
  };
  band(.203);
  band(.801);
  const pitch=width/6;
  for(let i=0;i<6;i++) {
    const l=pitch*(i-3),r=l+pitch;
    const us=divisions(l,r,3);
    const sample=(u:number,h:number)=>at(u,h,.012);
    ribbon(g,us.map(u=>sample(u,.792)),us.map(u=>sample(u,.212)),m.stone,
      (s,v)=>[256+1.35*(s-pitch/2),256+(1-v)*.59+.044]);
    const t=(l+r)/2,point=at(t,0,.236);
    const [x,,z]=point,y=walk(z)-.005;
    g.add(new THREE.CylinderGeometry(.064,.066,.03,10),m.iron,[x,y+.003,z]);
    g.add(new THREE.CylinderGeometry(.046,.046,.017,10),m.lamp,[x,y+.019,z]);
  }
  inscription(k,face,1.913,.456,.02);
  // A flat bronze plate sits on a chord of the curved return. Only
  // retain the listed status and construction year at this scale.
  const u=-1.539;
  const plate:Face=(t,h,d=0)=>{
    const a=at(u-.305,.497+h,.041+d),b=at(u+.305,.497+h,.041+d);
    const f=.5+t/.61;
    return [a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),a[2]+f*(b[2]-a[2])];
  };
  panel(g,plate,[.61,.301,.04],[0,0,-.02],m.iron);
  for(const s of sides) {
    panel(g,plate,[.525,.009,.008],[0,s*.119,.002],m.bronze);
    panel(g,plate,[.008,.242,.008],[s*.262,0,.002],m.bronze);
    for (const sign of sides)panel(g,plate,[.017,.017,.013],[s*.281,sign*.131,.004],m.steel);
  }
  const legend=(text:string,w:number,h:number,y:number)=>
    wordmark(g,plate,k.font,text,[0,y,-.001],w,h,m.bronze,{weight:0,curveSegments:1,depth:.005});
  legend('上海市',.148,.043,.068);
  legend('优秀历史建筑',.448,.06,0);
  legend('1927',.108,.032,-.068);
}

export function parapets(k:Works) {
  const {m,loft,slab}=k;
  const row=cuts(bearingLine(-1),bearingLine(1));
  for(const side of sides) {
    loft(m.stone,row,z=>{
      const loop:Vec3[]=section.map(([d,h])=>[side*(wallX-d),walk(z)+h,z]);
      return side===1?loop.reverse():loop;
    });
    slab(m.trim,row,side*wallX,.266,z=>walk(z)+1.069,z=>walk(z)+1.087);
    slab(m.buff,row,side*9.064,.034,z=>level(z)+.53,z=>level(z)+.565);
    for(const end of sides) {
      returnSlab(k,side,end);
      loft(m.stone,divisions(0,Math.PI/2,31),t=>{
        const loop=section.map(([d,h])=>bend(side,end,t,d,h));
        return side*end>0?loop.reverse():loop;
      });
      if(side*end<0)plaque(k,side,end);
    }
  }
}
