import * as THREE from 'three';
import { length, onFace, panel, ribbon, type Face, type Point } from './space-shanghai-block';
import { span, type AvenueKit } from './space-shanghai-lujiazui-public-street-kit';

// The original door schedule is in the court's own local axes. The four
// lower glazed doors sit 124 mm back from their stone rough openings.
export function daylightDoor(k:AvenueKit,a:Point,b:Point,y:number,height:number,upper=false) {
  const {g,m}=k, f=span(a,b),w=length(a,b),half=w/2, gap=w*.259;
  const frame=upper?m.bronze:m.graphite;
  const lintel=2.68;
  for(const sign of [-1,1]) {
    const mid=sign*(gap+half)/2, wing=half-gap;
    panel(g,f,[wing-.075,lintel-.04,.032],[mid,y+lintel/2,-.026],m.glass);
    for(const x of [gap,half-.039])
      panel(g,f,[.074,lintel,.127],[sign*x,y+lintel/2,0],frame);
    // Paired powered sliders parked over the fixed side lights.
    panel(g,f,[wing-.117,lintel-.175,.028],[mid,y+lintel/2,.074],m.glass);
    for(const hi of [.072,lintel-.082]) panel(g,f,[wing-.088,.087,.077],[mid,y+hi,.075],frame);
    for(const hi of [.98,1.09]) panel(g,f,[wing-.11,.034,.011],[mid,y+hi,.095],m.nacre);
    panel(g,f,[.044,lintel-.13,.063],[sign*(gap+.068),y+lintel/2,.095],m.nickel);
    if(upper) panel(g,f,[.033,.617,.081],[sign*(gap+.169),y+1.157,.113],m.mirror);
  }
  panel(g,f,[w,height-lintel-.137,.042],[0,y+(height+lintel)/2+.022,0],m.glass);
  for(const t of [-.5,-.249,0,.249,.5])
    panel(g,f,[.07,height-lintel,.112],[t*(w-.07),y+(height+lintel)/2,0],frame);
  for(const h of [lintel,height-.049]) panel(g,f,[w,.095,.146],[0,y+h,0],frame);
  panel(g,f,[w,.104,.204],[0,y+lintel-.067,.017],m.nickel);
  panel(g,f,[w,.011,.102],[0,y+.007,-.031],frame);
  panel(g,f,[.385,.127,.22],[0,y+lintel-.083,.034],m.graphite);
  panel(g,f,[.083,.021,.007],[0,y+lintel-.08,.148],m.green);
}

// Planes with a soft light box, pin suspension and a directional arrow.
// Keep the level in the dark corner; the walk routes do not advertise a
// connection through the unconfirmed SWFC branch.
export function suspended(k:AvenueKit,f:Face,y:number,ceiling:number,zh:string,en:string,level:string) {
  const {g,m,print}=k;
  for(const x of [-.72,.72]) k.beam(m.nickel,f(x,y+.21),f(x,ceiling),.02);
  panel(g,f,[2.43,.424,.104],[0,y,0],m.slate);
  panel(g,f,[2.38,.013,.115],[0,y-.211,0],m.mirror);
  panel(g,f,[.432,.403,.007],[.99,y,.055],m.graphite);
  print(f,m.lamp,level,[.994,y,.063],.26,.174);
  print(f,m.lamp,zh,[-.066,y+.052,.059],Math.min(1.3,zh.length*.157),.133);
  print(f,m.lamp,en,[-.066,y-.086,.059],Math.min(1.35,en.length*.061),.07);
  const arrow=[[-1,-.09],[-1,.089],[-1.078,.01],[-1,.089],[-.922,.01]];
  for(const i of [1,2,4]) k.beam(m.lamp,f(arrow[i-1][0],y+arrow[i-1][1],.061),f(arrow[i][0],y+arrow[i][1],.061),.022);
}

// The transport hall and the shorter Jin Mao flight share a glass newel.
// Estimated return radius, kept inside the original 550 mm landing extension.
function escalatorGuard(k:AvenueKit,f:Face,u:number,bottom:number,top:number,run:number) {
  const {g,m}=k;
  const axis=.142, center=.602, inner=.346, outer=.405, half=.042;
  // Trace the belt in side elevation from its lower re-entry to the upper
  // one. The glass is cut from the same inner edge as the rubber belt.
  const outline=(radius:number)=>{
    const arc=(z:number,y:number,offset:number)=>Array.from({length:13},(_,i)=>{
      const a=offset+i*Math.PI/12;
      return new THREE.Vector2(z+radius*Math.sin(a),y+center+radius*Math.cos(a));
    });
    return [...arc(-axis,bottom,-Math.PI),new THREE.Vector2(0,bottom+center+radius),
      new THREE.Vector2(run,top+center+radius),...arc(run+axis,top,0)];
  };
  const rim=outline(inner),crown=outline(outer);
  const edge=(line:THREE.Vector2[],x:number)=>line.map(p=>f(u+x,p.y,p.x));
  const belt=[edge(crown,half),edge(crown,-half),edge(rim,-half),edge(rim,half)];
  belt.forEach((line,i)=>ribbon(g,line,belt[(i+1)%belt.length],m.graphite));
  const sill=center-inner;
  const pane=new THREE.Shape([...rim,new THREE.Vector2(run,top+sill),new THREE.Vector2(0,bottom+sill)]);
  onFace(g,(z,y)=>f(u,y,z),new THREE.ShapeGeometry(pane),m.glass);

  // Fold the steel skirt over the step ends. Its bevel seats the glass
  // and the dark channel receives the returning belt below both newels.
  const lip=center-outer;
  const foot:Point[]=[[.047,-.09],[.047,.177],[half,lip],[-half,lip],[-.047,.177],[-.047,-.09]];
  const section=[...foot.slice(0,3),[half,sill],[-half,sill],...foot.slice(3)].map(([x,h])=>[
    f(u+x,bottom+h,-axis),f(u+x,bottom+h),f(u+x,top+h,run),f(u+x,top+h,run+axis),
  ]);
  [m.nickel,m.mirror,m.nickel,m.graphite,m.nickel,m.mirror,m.nickel].forEach((mat,i)=>
    ribbon(g,section[i],section[i+1],mat));
  const end=new THREE.Shape(foot.map(([x,h])=>new THREE.Vector2(x,h)));
  for(const [y,z] of [[bottom,-axis],[top,run+axis]]) {
    onFace(g,(x,h)=>f(u+(z<0?-x:x),y+h,z),new THREE.ShapeGeometry(end),m.nickel);
  }
}

export function stair(k:AvenueKit,f:Face,bottom:number,top:number,n:number,run:number,width:number,moving:boolean) {
  const {g,m,beam}=k, pitch=run/n,h=(top-bottom)/n;
  const plate=moving?m.slate:m.pearl;
  // Tread and riser are a single folded surface. The stringers and a
  // continuous underpan close the flight without coplanar internal faces.
  const profile:Point[]=[[0,bottom]];
  for(let i=0;i<n;i++) {
    const y=bottom+(i+1)*h;
    profile.push([pitch*i,y],[pitch*(i+1),y]);
    panel(g,f,[width-.065,.009,moving?.037:.024],[0,y+.005,pitch*i+.023],moving?m.gold:m.slate);
    if(moving) for(const x of [-1,1])
      panel(g,f,[.018,.008,pitch-.057],[x*(width/2-.08),y+.005,pitch*(i+.57)],m.gold);
  }
  const side=(x:number)=>profile.map(([z,y])=>f(x,y,z));
  ribbon(g,side(width/2),side(-width/2),plate);
  ribbon(g,[f(-width/2,bottom-.236,0),f(-width/2,top-.236,run)],[f(width/2,bottom-.236,0),f(width/2,top-.236,run)],m.graphite);
  for(const sign of [-1,1]) {
    const x=sign*width/2;
    // Every tooth meets the straight soffit at its two stations.
    // Explicit triangles avoid near-collinear faces on long runs.
    const positions:number[]=[],uv:number[]=[];
    const add=(z:number,y:number)=>{positions.push(...f(x,y,z));uv.push(z,y);};
    for(let j=0;j<n;j++) {
      const a=j*pitch,b=(j+1)*pitch,lo=bottom+j*h,hi=bottom+(j+1)*h;
      add(a,lo);
      if(sign>0){add(a,hi);add(b,hi);}
      else {add(b,hi);add(a,hi);}
    }
    const teeth=new THREE.BufferGeometry();
    teeth.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    teeth.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    teeth.computeVertexNormals();
    g.add(teeth,m.nickel);
    const rise=[f(x,bottom),f(x,top,run)],under=[f(x,bottom-.236),f(x,top-.236,run)];
    ribbon(g,sign<0?rise:under,sign<0?under:rise,m.nickel);
    beam(moving?m.graphite:m.nickel,f(x,bottom-.187),f(x,top-.187,run),.094,.217);
    const u=sign*(width/2-.021);
    if (moving) {
      escalatorGuard(k,f,u,bottom,top,run);
      continue;
    }
    for(let i=0;i<=n;i+=4) beam(m.nickel,f(u,bottom+i*h,i*pitch),f(u,bottom+i*h+.975,i*pitch),.043,.043,true);
    for(const v of [.608,.975]) {
      const path=[f(u,bottom+v,-.55),f(u,bottom+v),f(u,top+v,run),f(u,top+v,run+.55)];
      for(let j=1;j<path.length;j++) beam(m.mirror,path[j-1],path[j],.058,.058,true);
    }
  }
  if(moving) for(const [y,z] of [[bottom,-.381],[top,run+.381]]) {
    panel(g,f,[width-.047,.012,.75],[0,y+.008,z],m.nickel);
    for(let j=-2;j<3;j++) panel(g,f,[width-.142,.005,.017],[0,y+.016,z+.097*j],m.graphite);
  }
}

export function lobbyFrame(k:AvenueKit,face:Face,bottom:number,w:number,height:number,closed:boolean) {
  const {g,m}=k;
  panel(g,face,[w,height-2.65,.27],[0,bottom+(height+2.65)/2,0],m.nickel);
  for(const s of [-1,1]) {
    const width=(w-2.55)/2;
    panel(g,face,[width,2.65,.18],[s*(w-width)/2,bottom+1.325,0],m.coffee);
    panel(g,face,[width-.13,2.3,.034],[s*(w-width)/2,bottom+1.287,.108],m.canopy);
    panel(g,face,[.087,2.65,.25],[s*1.266,bottom+1.325,.028],m.mirror);
    if(closed) {
      panel(g,face,[1.209,2.55,.034],[s*.604,bottom+1.304,0],m.glass);
      panel(g,face,[.051,2.61,.107],[s*.026,bottom+1.305,0],m.mirror);
      panel(g,face,[.029,.572,.077],[s*.136,bottom+1.072,.059],m.mirror);
      for(const y of [1.13,1.242]) panel(g,face,[1.164,.041,.018],[s*.611,bottom+y,.025],m.nacre);
    }
  }
  if(closed) panel(g,face,[2.55,2.65,.092],[0,bottom+1.325,-.368],m.graphite);
}

