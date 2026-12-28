import * as THREE from 'three';
import { between, length, offsetPoint, panel, ribbon, type Point } from './space-shanghai-block';
import { plantMaterial, tree } from './space-shanghai-planting';
import { riverFinish } from './space-bund-river-finish';
import { heritageFinish } from './space-bund-heritage-finish';
import { bundWalkFinish } from './space-bund-bundwalk-finish';
import { divisions, sides, type Mat, type Works } from './space-shanghai-bund-zhapu-bridge-kit';
import { banks, frame, surface, type Section } from './space-shanghai-bund-zhapu-bridge-shoreline';
import { lantern, rescue, seat } from './space-shanghai-bund-zhapu-bridge-lanterns';
import { inscription } from './space-shanghai-bund-zhapu-bridge-parapets';
import type { Vec3 } from './space-state';

type Frame=ReturnType<typeof frame>;
function paving({g,m,quad}:Works,rows:Section[],end:number,stone:Mat) {
  for(let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i],steps=a.landing||b.landing?12:2;
    const row=divisions(0,1,steps);
    const edge=(p:Section)=>row.map(v=>surface(p,v));
    ribbon(g,edge(end>0?b:a),edge(end>0?a:b),stone);
    const A=surface(a,1),B=surface(b,1);
    const foot=([x,,z]:Vec3):Vec3=>[x,-.429,z];
    if(end>0)quad(m.buff,A,foot(A),foot(B),B);
    else quad(m.buff,B,foot(B),foot(A),A);
    if(!b.landing && i===rows.length-1 && end<0 && b.front[0]>0) {
      const r=surface(b,0);
      quad(m.tide,r,foot(r),foot(B),B);
    }
  }
}

// On the right as a boat enters the bridge, the characters are painted
// on the flood wall with one projecting lamp per character.
function floodName(k:Works,{f,span}:Frame) {
  const {g,m}=k;
  const width=Math.min(span-.86,4.53),pitch=width/4,h=.528;
  inscription(k,(u,y,d=0)=>f(u,y+.012,.257+d),width,h,.012);
  for(let i=0;i<4;i++) {
    const u=(i-1.5)*pitch;
    const field=divisions(u-pitch/2,u+pitch/2,4);
    ribbon(g,field.map(x=>f(x,.357,.248)),field.map(x=>f(x,-.443,.248)),m.buff,
      (t,v)=>[256+(t-pitch/2)*.672,256-.8*v-.051]);
    panel(g,f,[.084,.082,.224],[u,.388,.325],m.iron);
    panel(g,f,[.137,.123,.136],[u,.361,.439],m.steel);
    panel(g,f,[.122,.033,.111],[u,.298,.422],m.lamp);
  }
  for(const s of sides)panel(g,f,[.043,.852,.031],[s*(width/2+.038),.017,.238],m.tide);
}

function quayRail(k:Works,frame:Frame,name:boolean,south:boolean,cap:Mat) {
  const {f,span}=frame,{g,m,light}=k;
  const dh=name?.458:.197;
  panel(g,f,[span+.057,dh+1.2,.458],[0,(dh-1.2)/2,0],m.tide);
  panel(g,f,[span+.065,.084,.552],[0,dh-.023,0],m.buff);
  const n=Math.ceil(span/1.963);
  const at=(u:number,h:number)=>f(u,h,south && !name?.168*h-.347:.158*h-.157);
  for(const y of [dh+.135,dh+.298,dh+.464,.997,1.104])
    if(y<1.09)g.beam(at(-span/2,y),at(span/2,y),.025,m.steel,.022);
    else g.beam(at(-span/2,y),at(span/2,y),.086,cap,.061);
  for(let i=0;i<=n;i++) {
    const u=span*(i/n-.5);
    g.beam(at(u,dh),at(u,1.12),.053,m.iron,.069);
    panel(g,f,[.167,.047,.241],[u,dh+.039,south && !name?-.234:-.096],m.steel);
    if(i<n && i%2===0) {
      panel(g,f,[span/n-.226,.029,.036],[u+span/(2*n),1.046,south && !name?-.184:-.027],m.lamp);
      light.lamp(f(u+span/(2*n),0,-.48),2.312,.136);
    }
  }
  if(name) floodName(k,frame);
  else if (south && span>6) {
    for(const u of divisions(-.42*span,.42*span,3)) {
      panel(g,f,[.117,.463,.103],[u,-.164,.273],m.iron);
      panel(g,f,[.067,.303,.046],[u,-.148,.343],m.lamp);
    }
  }
}

function colonnade(k:Works,frame:Frame,count:number,phase:number) {
  const {g,m}=k,{f,span}=frame;
  panel(g,f,[span+.096,1.526,.479],[0,-.559,.021],m.tide);
  panel(g,f,[span+.133,.124,.529],[0,.197,.019],m.buff);
  // Two courses at the waterline, followed by the maintenance sill.
  panel(g,f,[span+.062,.084,.177],[0,-.006,.302],m.buff);
  panel(g,f,[span+.027,.426,.609],[0,-.392,.426],m.tide);
  for (const h of [.404,.616,.829,1.042,1.159]) {
    panel(g,f,[span,h>1.14?.069:.03,h>1.14?.076:.035],[0,h,.019],m.steel);
  }
  const pitch=span/count;
  for(let i=0;i<count;i++) {
    const u=pitch*(i-count/2),n=phase+i;
    panel(g,f,[.372,1.203,.423],[u,.695,.036],m.stone);
    panel(g,f,[.436,.145,.495],[u,.332,.036],m.buff);
    panel(g,f,[.419,.088,.482],[u,1.211,.036],m.buff);
    panel(g,f,[.492,.082,.556],[u,1.301,.036],m.trim);
    const cap=new THREE.BoxGeometry(.416,.071,.467);
    const pos=cap.attributes.position;
    for(let v=0;v<pos.count;v++) if(pos.getY(v)>0) pos.setXYZ(v,pos.getX(v)*.696,pos.getY(v),pos.getZ(v)*.696);
    cap.computeVertexNormals();
    g.add(cap.rotateY(-frame.angle),m.stone,f(u,1.373,.036));
    if(n%3===1)lantern(k,f(u,1.397,.036));
    for(const j of [1,2])panel(g,f,[.031,.934,.054],[u+j*pitch/3,.706,.019],m.iron);
    if(n%2===1) {
      panel(g,f,[.128,.168,.117],[u,.066,.328],m.iron);
      panel(g,f,[.069,.115,.057],[u,.048,.399],m.lamp);
    }
  }
}

// Continue the rounded ceramic coping found farther west. The finish
// expects physical tile pitches rather than one full UV square per bay.
function tiledSill(k:Works,frame:Frame,tiles:Mat,rows:Section[],index:number) {
  const {f,span}=frame,{g,m,light}=k;
  const section:Point[]=[
    [.219,-.568],[.219,.945],[.211,.997],[.187,1.021],[.142,1.033],
    [-.14,1.033],[-.186,1.018],[-.214,.983],[-.223,.947],
    [-.223,.139],[-.239,.089],[-.269,.047],[-.32,.018],[-.399,.009],[-.688,.009],
  ];
  const rim=rows.map(r=>r.front);
  const point=(i:number,[out,h]:Point):Vec3=>{
    const [x,z]=offsetPoint(rim,i,-out);
    return [x,rows[i].faceY+h,z];
  };
  let v=0;
  for(let i=1;i<section.length;i++) {
    const a=section[i-1],b=section[i];
    const start=v,d=length(a,b);v+=d;
    const pair=(p:Point)=>[point(index,p),point(index-1,p)];
    ribbon(g,pair(b),pair(a),tiles,(u,t)=>[u*.60/.116,(start+(1-t)*d)*.30/.116]);
  }
  if(index===rows.length-2) {
    panel(g,f,[.249,1.342,.479],[-span/2,.364,0],m.buff);
    panel(g,f,[.272,.061,.485],[-span/2,1.037,0],m.trim);
  }
  const count=Math.round(span/3.03);
  for(let i=0;i<count;i++) {
    const u=span*((i+.5)/count-.5);
    panel(g,f,[.165,.017,.147],[u,.012,-.492],m.iron);
    panel(g,f,[.117,.013,.089],[u,.023,-.492],m.lamp);
    light.lamp(f(u,.016,-.523),2.148,.193);
  }
}

// Use the back of the actual pavement for planting and furniture. The
// section width varies by over two metres through the north road bend.
function verge(k:Works,rows:Section[],wood:Mat,bark:Mat,leaf:Mat,end:number) {
  const {g,m,light}=k;
  for(let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i];
    if(a.landing || b.landing)continue;
    const angle=Math.atan2(b.rear[1]-a.rear[1],b.rear[0]-a.rear[0])+(end>0?Math.PI:0);
    const span=length(a.rear,b.rear);
    if(span<10) continue;
    const along=(t:number,d:number):Vec3=>{
      const lane=between(a.front,b.front,t),back=between(a.rear,b.rear,t);
      const s=1-d/length(lane,back);
      const [x,z]=between(lane,back,s);
      return [x,surface(a,s)[1]*(1-t)+surface(b,s)[1]*t,z];
    };
    const n=Math.ceil(span/16.76);
    for(let j=0;j<n;j++) {
      const t=(j+.5)/n,h=7.86+1.584*Math.cos(i*3.2+j);
      const p=along(t,.823),[x,y,z]=p;
      const grate=(w:number,d:number,u:number,v:number,h:number,mat:Mat)=>{
        const geo=new THREE.BoxGeometry(w,.043,d).translate(u,0,v).rotateY(-angle);
        g.add(geo,mat,[x,y+h,z]);
      };
      grate(1.367,1.245,0,0,-.004,m.gap);
      for(const side of sides) {
        grate(1.357,.04,0,side*.602,.004,m.iron);
        grate(.04,1.153,side*.659,0,.004,m.iron);
        for(const u of divisions(-.596,.596,11)) {
          const w=Math.abs(u)>.235?.56:.341;
          grate(.057,w,u,side*(.571-w/2),.002,m.iron);
        }
      }
      tree(g,[x,y+.013,z],h,2.247+.417*Math.cos(j*2.71+i),bark,leaf);
      light.shade(p,1.74,1.712,angle);
      if (j===0 && span>12)seat(k,along(t+2.79/span,.808),angle,wood);
    }
  }
}

// Continue the adjoining garden's rhythm of lanterns at the inner rail.
function gardenLight(k:Works,{f,span}:Frame) {
  if(span<12) return;
  const {g,m,light}=k;
  const at=f(0,0,-1.072),[x,y,z]=at;
  g.add(new THREE.CylinderGeometry(.149,.274,.35,8),m.tide,[x,y+.154,z]);
  g.add(new THREE.CylinderGeometry(.086,.143,1.473,8),m.iron,[x,y+1.055,z]);
  for (const h of [.321,.468,1.705])g.add(new THREE.CylinderGeometry(.156,.164,.048,8),m.bronze,[x,y+h,z]);
  lantern(k,[x,y+1.764,z]);
  light.shade(at,.754,.74);
}

export function shore(k:Works,end:number) {
  const {m,finish}=k;
  const pavers=riverFinish(finish('river paving',0xbeb4a6,.033,.823,.047),'esplanade');
  const tile=bundWalkFinish(finish('small tiles',0xd0c8ba,.077,.513,.068),'margin');
  const orange=finish('lifebuoy',0xf35722,.055,.589,.137);
  const timber=heritageFinish(finish('teak',0x8c6041,.054,.571,.096),'wood');
  const bark=finish('plane tree',0x746356,.041,.886,.045);
  const leaf=plantMaterial(finish('canopy',0xf2f1db,.012,.825,.041));
  const [west,east]=banks(end);
  for(const rows of [west,east]) {
    paving(k,rows,end,pavers);
    let phase=0;
    for(let i=1;i<rows.length;i++) {
      const a=rows[i-1],b=rows[i];
      const segment=frame(a,b,end);
      const name=end===1?b.landing:a.landing;
      if(rows===west && !name && end===-1 && !b.landing) {
        const count=Math.round(segment.span/4.311);
        colonnade(k,segment,count,phase);
        phase+=count;
      } else if(rows===west && !name && end===1) {
        tiledSill(k,segment,tile,rows,i);
      } else {
        quayRail(k,segment,!!name,end===1,timber);
        if(rows===east && !name)gardenLight(k,segment);
      }
      if(rows===west && (i===2 || i===5)) rescue(k,segment.f,.125*segment.span,segment.angle,orange,m.trim);
    }
  }
  verge(k,west,timber,bark,leaf,end);
  if(end>0)verge(k,east,timber,bark,leaf,end);
  return k.build(pavers);
}
