import * as THREE from 'three';
import { ribbon } from './space-shanghai-block';
import { riverFinish } from './space-bund-river-finish';
import { bundWalkFinish } from './space-bund-bundwalk-finish';
import { axis, bearingLine, centre, ease, halfSpan, level, limit, local, stations, walk } from './space-shanghai-bund-zhapu-bridge-grade';
import { curb, cuts, divisions, edge, ground, sides, type Mat, type Works } from './space-shanghai-bund-zhapu-bridge-kit';
import type { Vec3 } from './space-state';

const width=(z:number)=>{
  const end=z<centre?-1:1;
  return curb-(curb-3)*ease((z-bearingLine(end))/(limit(end)-bearingLine(end)));
};
const lane=(sign:number,z:number)=>axis(z)+sign*width(z);
const roadway=(x:number,z:number,d=.009):Vec3=>[x,level(z)+d,z];
const postX=3.383;
const first=centre-33.6, last=centre+33.6;

function pavement(k:Works,side:number,flags:Mat,kerb:Mat,warning:Mat,ridge:Mat) {
  const {g,m,loft}=k;
  const inner=(z:number)=>lane(side,z)+side*.178;
  function edging(x:(z:number)=>number,bottom:(z:number)=>number,top:(z:number)=>number,material:Mat,scale=1) {
    const row=side===1?[...stations].reverse():stations;
    ribbon(g,row.map(z=>[x(z),bottom(z),z]),row.map(z=>[x(z),top(z),z]),material,(u,v)=>[u*scale,v]);
  }
  const field=(a:number,b:number,left:(z:number)=>number,right:(z:number)=>number,mat:Mat,d=0)=>{
    const row=cuts(a,b);
    const p=(x:number,z:number):Vec3=>[x,walk(z)+d,z];
    const l=row.map(z=>p(left(z),z)),r=row.map(z=>p(right(z),z));
    // Stone courses stay parallel even where the lane narrows to 6 m.
    if(mat===flags) {
      const first=side===1?r:l,second=side===1?l:r;
      for(let i=1;i<row.length;i++) {
        k.quad(mat,first[i-1],second[i-1],second[i],first[i],(s,v)=>{
          const j=s>0?i:i-1;
          return [row[j]-a,edge-(v?second:first)[j][0]*side];
        });
      }
    } else ribbon(g,side===1?r:l,side===1?l:r,mat,(u,v)=>[u,v*Math.abs(right(0)-left(0))]);
  };
  field(limit(-1),limit(1),inner,()=>side*edge,flags);
  field(limit(-1),limit(1),z=>lane(side,z),inner,kerb,.001);
  edging(z=>lane(side,z),z=>level(z)-.01,walk,kerb);
  // Stone deck edge where the apron meets the abutment.
  edging(()=>side*edge,walk,z=>Math.max(-.14,level(z)-.182),m.buff);
  for(const end of sides) {
    const z=limit(end),x=lane(side,z),y=walk(z);
    const l=side*end===1?x:side*edge,r=side*end===1?side*edge:x;
    k.quad(m.buff,[l,-.16,z],[r,-.16,z],[r,y,z],[l,y,z]);
  }
  loft(m.buff,stations,z=>{
    const [l,r]=[lane(side,z),edge*side].sort((a,b)=>a-b);
    const y=level(z)-.176;
    return [[l,y,z],[r,y,z],[r,y+.081,z],[l,y+.081,z]];
  });
  // Four longitudinal, raised guidance ribs; the dotted tiles mark the
  // two ends. The guide is clear of both the kerb and the parapet.
  const a=limit(-1)+1.17,b=limit(1)-1.17;
  for (const [lo,hi] of [[a-.769,a],[b,b+.769]])
    field(lo,hi,()=>side*7.879,()=>side*8.381,warning,.004);
  for(const x of [7.976,8.075,8.174,8.273]) {
    field(a,b,()=>side*(x-.026),()=>side*(x+.026),ridge,.005);
  }
  for (const z of [-34,-24,-13,10,21,31]) {
    const x=side*(curb-.194),y=level(z);
    field(z-.341,z+.341,()=>x-side*.161,()=>x+side*.161,m.gap,y-walk(z)+.006);
    for (const t of divisions(z-.317,z+.317,10)) {
      g.box([.327,.014,.028],[x,level(t)+.009,t],m.iron);
    }
  }
}

function crossings({m,quad,loft}:Works,white:Mat) {
  // Keep the old asphalt and the south crossing (way 46975538). Place
  // the collision surface just below them. The dropped kerbs provide a
  // continuous route from both sidewalks through the two crossings.
  const [x0,z0]=local(-1511.7,853.2),[x1,z1]=local(-1514.2,857.8);
  for(const end of sides) {
    const start=limit(end),stop=start+end*(end<0?2.14:3.06);
    const a=Math.min(start,stop),b=Math.max(start,stop);
    const row=[a,a+.33,a+.799,b-.799,b-.33,b,...(z0>a && z0<b?[z0]:[])].sort((u,v)=>u-v);
    const x=(z:number)=>z>z0?x0+(x1-x0)*(z-z0)/(z1-z0):axis(z);
    const edgeY=(z:number)=>.026+(ground-.026)*ease(1-Math.min(z-a,b-z)/.799);
    const border=(z:number)=>Math.abs(z-z0)<.001?3.05:3.014;
    const deck=(z:number,u:number,h:number):Vec3=>[x(z)+u,h,z];
    loft(m.tide,row,z=>[
      deck(z,-border(z),-.12),deck(z,border(z),-.12),deck(z,border(z),.006),deck(z,-border(z),.006),
    ],true);
    for(const u of divisions(-2.594,2.594,7)) {
      const ends=[a+.096,...row.slice(1,-1),b-.096];
      for(let i=1;i<ends.length;i++) {
        const l=ends[i-1],r=ends[i];
        quad(white,deck(l,u-.19,.023),deck(r,u-.19,.023),deck(r,u+.19,.023),deck(l,u+.19,.023));
      }
    }
    for(const side of sides) {
      const lane=(z:number)=>x(z)+side*border(z);
      const sill=(z:number)=>x(z)+side*4.733;
      const strip=(inside:boolean)=>loft(m.buff,row,z=>{
        const u=inside?lane(z):sill(z),v=inside?sill(z):side*edge;
        const h=inside?edgeY(z):ground;
        const p:Vec3[]=[[u,-.132,z],[v,-.132,z],[v,ground,z],[u,h,z]];
        return side>0?p:p.reverse();
      },true);
      strip(true);
      strip(false);
    }
  }
}

function joints({g,m}:Works) {
  for (const p of [halfSpan,36]) for (const sign of sides) {
    const z=centre+sign*p;
    for(const [x,w,d] of [[0,2*curb,.013],[-7.647,2.385,.181],[7.647,2.385,.181]]) {
      const face=(offset:number):Vec3=>[x,level(z+offset)+d,z+offset];
      g.box([w,.018,.044],face(0),m.gap);
      for(const side of sides)g.box([w,.015,.026],face(side*.034),m.steel);
    }
  }
}

function markings(k:Works) {
  const {g,finish,quad}=k;
  const white=finish('lane paint',0xeeeae0,.021,.742,.096);
  const amber=finish('yellow stripe',0xf0c552,.026,.752,.146);
  function line(x:number,w:number,a:number,b:number,mat:Mat) {
    const row=cuts(a,b);
    ribbon(g,row.map(z=>roadway(x+w/2,z)),row.map(z=>roadway(x-w/2,z)),mat);
  }
  line(0,.126,centre-30.6,centre+28.76,white);
  for(const side of sides) {
    const x=1.563*side;
    line(side*(postX-.164),.127,first-.16,last+.16,side>0?amber:white);
    line(x,.195,centre+18.87,centre+21.269,white);
    const arrow=(u:number,v:number)=>roadway(x+side*u,centre+21.26+v,.013);
    const triangle=(a:Vec3,b:Vec3,c:Vec3,d:Vec3)=>{
      if(side>0)quad(white,a,b,c,d);else quad(white,d,c,b,a);
    };
    triangle(arrow(-.098,0),arrow(.56,.656),arrow(.8,.611),arrow(.098,-.075));
    triangle(arrow(.519,.493),arrow(.373,.807),arrow(1.076,.923),arrow(.834,.26));
    // Additional straight-ahead arrow on the approach side.
    line(x,.178,centre-23.91,centre-21.152,white);
    for (const sign of sides) {
      const head=(u:number,v:number)=>roadway(x+sign*u,centre-21.141+v,.012);
      const shape=[head(0,-.41),head(0,.997),head(.598,-.711),head(.208,-.516)];
      if (sign<0)shape.reverse();
      quad(white,shape[0],shape[1],shape[2],shape[3]);
    }
  }
  crossings(k,white);
}

// Bent metal hoops installed in 2022. Each loop follows the slope of
// its own two feet. Share the tube rings instead of adding hundreds of
// overlapping cylinders or filling the negative spaces with black cards.
function hoops({g,m}:Works,side:number,posts:number[]) {
  const x=side*postX,xyz:number[]=[],normal:number[]=[],uv:number[]=[],index:number[]=[];
  const section=(z:number,h:number,angle:number,join:boolean)=>{
    const root=xyz.length/3;
    for(let j=0;j<4;j++) {
      const a=Math.PI*(j/2+.25),dx=Math.cos(a),dy=Math.sin(a)*Math.sin(angle),dz=Math.sin(a)*Math.cos(angle);
      xyz.push(x+.017*dx,level(z)+h+.017*dy,z+.017*dz);
      normal.push(dx,dy,dz);
      uv.push(z,h);
      if (join) {
        const i=root+j,l=root+(j+1)%4;
        index.push(i-4,l-4,i,i,l-4,l);
      }
    }
  };
  for (let j=1;j<posts.length;j++) {
    const a=posts[j-1],b=posts[j],n=11,d=(b-a-.088)/n;
    for(let i=0;i<n;i++) {
      const p=a+.044+(i+.5)*d,r=.072;
      section(p-r,.183,Math.PI,false);
      for(let step=0;step<=4;step++) {
        const angle=Math.PI*(1-step/4);
        section(p+r*Math.cos(angle),.635+r*Math.sin(angle),angle,true);
      }
      section(p+r,.183,0,true);
      if(i<n-1) g.box([.019,.023,d-2*r],[x,level(p+d/2)+.538,p+d/2],m.iron);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setIndex(index);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.add(geo,m.iron);
}

function separators(k:Works) {
  const {m,g,slab}=k;
  const posts=divisions(first,last,24);
  for(const side of sides) {
    const x=side*postX;
    slab(m.iron,cuts(first,last),x,.045,t=>level(t)+.154,t=>level(t)+.204,true);
    hoops(k,side,posts);
    for(const [i,z] of posts.entries()) {
      const y=level(z);
      // A shallow pyramidal rubber foot under a square steel upright.
      const foot=new THREE.CylinderGeometry(.101,.238,.124,4).rotateY(Math.PI/4).scale(.94,1,1.207);
      g.add(foot,m.iron,[x,y+.068,z]);
      g.box([.333,.034,.419],[x,y+.028,z],m.gap);
      g.box([.082,.563,.082],[x,y+.391,z],m.iron);
      g.box([.105,.031,.104],[x,y+.676,z],m.steel);
      if(i%3===0)g.box([.034,.131,.092],[x-side*.043,y+.523,z],m.bronze);
    }
  }
}

export function deck(k:Works) {
  const {finish,loft}=k;
  const asphalt=riverFinish(finish('asphalt',0x424647,.036,.902,.059),'road');
  const flags=bundWalkFinish(finish('flamed flags',0xbebfc0,.032,.756,.082),'margin');
  const kerb=bundWalkFinish(finish('granite kerbs',0x9d9992,.04,.754,.047),'kerb');
  const warning=bundWalkFinish(finish('dotted tiles',0xaaa59a,.032,.726,.076),'warning');
  const ridge=bundWalkFinish(finish('guidance ribs',0xa19f97,.023,.76,.069),'ridge');
  loft(asphalt,stations,z=>{
    const l=lane(-1,z),r=lane(1,z),top=level(z)+.003;
    return [[l,top-.176,z],[r,top-.176,z],[r,top,z],[l,top,z]];
  },true);
  for(const side of sides) pavement(k,side,flags,kerb,warning,ridge);
  markings(k);
  joints(k);
  separators(k);
}
