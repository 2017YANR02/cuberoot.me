import * as T from 'three';
import type { Face, Plan } from './space-shanghai-block';
import { frame, pair, pi, series, shop, type Kit, type Mat } from './space-shanghai-bund-waldorf-kit';

export function joinery(k: Kit, f: Face) {
  const {m}=k;
  const {drum,add,rod,oval,source}=shop(k,f);
  function turned(mat: Mat, x: number,y: number,z: number, profile: Plan, n=12) {
    const rail=profile.map(([r,h])=>new T.Vector2(r,h));
    add(mat,[x,y,z],new T.LatheGeometry(rail,n));
  }
  function pine(x: number,y: number,z: number, size=1) {
    const s=size;
    turned(m.enamel,x,y,z,[[.147,0],[.223,.065],[.314,.339],[.277,.475],[.232,.454]].map(
      ([r,h])=>[r*s,h*s]),10);
    drum(m.bronze,x,y+.442*s,z,.276*s,.033*s,.279*s,10);
    drum(m.oak,x,y+.825*s,z,.036*s,.882*s,.055*s,7);
    for (const i of series(5)) {
      const a=2.398*i;
      oval(i%2 ? m.evergreen:m.spring,x+.165*s*Math.cos(a),y+(1.193+i*.084)*s,z+.172*s*Math.sin(a),s*.295,s*.321,s*.289,6);
    }
  }
  function stems(x:number,y:number,z:number,size:number,count=7) {
    const s=size;
    turned(m.marble,x,y,z,[[.08,0],[.119,.08],[.14,.278],[.12,.356],[.106,.344]].map(
      ([r,h])=>[r*s,h*s]),9);
    for (const i of series(count)) {
      const a=i*2.399, r=.18*(1-i/count)*s;
      const u=x+r*Math.cos(a), v=z+r*Math.sin(a), h=y+s*(.392+i*.296/count);
      rod(m.evergreen,[x,y+s*.249,z],[u,h,v],s*.009);
      const mat=i%4===2?m.cream:i%3===0?m.spring:m.peonies;
      oval(mat,u,h,v,s*.067,s*(i>count*.6?.159:.068),s*.068,6);
    }
  }
  function standard(x:number,y:number,z:number,h:number,r:number,black=false) {
    drum(m.bronze,x,y+.025,z,r*.81,.05,r*.934);
    drum(m.iron,x,y+h*.398,z,.017,h*.795,.028);
    const lampHeight=r*1.354;
    const cy=y+h-lampHeight*.5;
    drum(m.gold,x,cy-lampHeight*.691,z,.031,.092,.051);
    drum(black?m.enamel:m.light,x,cy,z,r*.713,lampHeight,r,13);
    for (const q of pair) drum(m.gold,x,cy+q*lampHeight*.482,z,q<0?r*1.006:r*.736,.012);
    drum(m.light,x,cy-lampHeight*.516,z,r*.763,.012);
    source(x,cy-lampHeight*.62,z);
  }
  function sideTable(x:number,y:number,z:number,r:number,h:number,mat=m.oak) {
    turned(mat,x,y,z,[[r*.702,0],[r*.737,.033],[r*.34,.084],[r*.171,h*.317],
      [r*.185,h*.694],[r*.631,h-.053],[r*.679,h-.037]],12);
    drum(m.gold,x,y+h-.055,z,r*.983,.022,r*.977,14);
    drum(mat,x,y+h-.027,z,r,.054,r,16);
  }
  function cup(x:number,y:number,z:number,s=1) {
    drum(m.silk,x,y+.006*s,z,.086*s,.013*s,.075*s,12);
    turned(m.silk,x,y+s*.013,z,[[.028,0],[.042,.018],[.049,.068],[.045,.068],[.039,.024]].map(
      ([r,h])=>[r*s,h*s]),12);
    drum(m.oak,x,y+.061*s,z,.043*s,.003,.042*s,12);
    add(m.silk,[x+.051*s,y+.058*s,z],new T.TorusGeometry(.016*s,.004*s,4,8));
  }
  return {turned,pine,stems,standard,sideTable,cup};
}

// Curved seat back in local +z-facing chair coordinates. Upholstery turns
// smoothly around the corners instead of shearing the entire box.
export function seat(k: Kit, f: Face, mat: Mat, wide = false) {
  const {m}=k;
  const {add,box,rod}=shop(k,f);
  const scale=wide ? 1.36:1;
  const h=wide?.89:.822, w=.523*scale;
  const back=new T.CylinderGeometry(.314*scale,.31*scale,h-.396,9,1,true,pi*.58,pi*.84);
  back.scale(1,1,.81);
  add(mat,[0,h/2+.17,-.033],back);
  const inner=new T.CylinderGeometry(.277*scale,.269*scale,h-.427,9,1,true,pi*.58,pi*.84);
  inner.scale(1,1,.798);
  const arr=inner.index!.array;
  for (let i=0;i<arr.length;i+=3) [arr[i],arr[i+1]]=[arr[i+1],arr[i]];
  inner.computeVertexNormals();
  add(mat,[0,h/2+.181,-.027],inner);
  const trim=new T.TorusGeometry(.294*scale,.022*scale,4,10,.84*pi);
  add(m.sand,[0,h-.025,-.03],trim.rotateZ(.08*pi).rotateX(-pi/2).scale(1,1,.817));
  box(m.oak,0,.357,0,w,.117,.445*scale);
  box(mat,0,.437,.036,w+.033,.142,.507*scale,wide?.062:0);
  for (const q of pair) for (const d of pair) {
    rod(m.oak,[q*w*.407,.005,d*.179*scale],[q*w*.37,.338,d*.152*scale],.043);
  }
  if (wide) box(m.sea,0,.619,-.102,.416,.279,.131,.054,-.206,.035);
}

export function column(k: Kit, f: Face, x: number, z: number, h: number, r=.633, flutes=0) {
  const {m}=k;
  const {drum,add}=shop(k,f);
  if (flutes) {
    const straight=new T.CylinderGeometry(r,r,h-.33,flutes*3,1,true);
    const p=straight.attributes.position;
    for (let i=0;i<p.count;i++) {
      const rib=(i%(flutes*3+1))%3===0?1.024:.984;
      p.setX(i,p.getX(i)*rib);
      p.setZ(i,p.getZ(i)*rib);
    }
    straight.computeVertexNormals();
    add(m.ash,[x,h/2+.07,z],straight);
  } else drum(m.ash,x,h*.5,z,r,h,r,12);
  for (const y of [.125,h-.061]) {
    drum(m.marble,x,y,z,r*1.026,y>.2?.122:.253,r*1.052,14);
    drum(m.bronze,x,y+(y>.2?-.053:.122),z,r*1.033,.022,r*1.034,14);
  }
}

export function panelFrame(k: Kit,f: Face,x: number,y: number,z: number,w:number,h:number,
  border:number, depth:number,mat:Mat) {
  const {box}=shop(k,f);
  for (const sign of pair) {
    box(mat,x,y+sign*(h-border)*.5,z,w,border,depth);
    box(mat,x+sign*(w-border)*.5,y,z,border,h-border*2+.0008,depth);
  }
}

// A string of prismatic drops on a separate wire. The facet normals give
// highlights even with the existing single spotlight switched elsewhere.
export function chandelier(k: Kit, f: Face, bottom: number, top: number, radius: number, long=false) {
  const {m}=k;
  const {drum,add,source}=shop(k,f);
  const height=top-bottom;
  const profile=long ? [[.15,.955],[.417,.859],[.671,.616],[.796,.418],[.844,.26],[.771,.13],[.398,.07]]
    : [[.202,.874],[.313,.624],[.71,.442],[.877,.356],[.797,.251],[.441,.126],[.159,.041]];
  drum(m.bronze,0,top-.06,0,radius*.32,.121,radius*.28);
  drum(m.steel,0,top-.186,0,.033,.325,.032,8);
  const samples=long?29:21;
  for (let j=0;j<profile.length-1;j++) {
    const [a,v]=profile[j], [b,u]=profile[j+1];
    const pane=new T.CylinderGeometry(a*radius,b*radius,(v-u)*height,samples,1,true);
    if (long) {
      const p=pane.attributes.position;
      for (let i=0;i<p.count;i++) p.setY(i,p.getY(i)+p.getX(i)*.245*(1-u));
      pane.computeVertexNormals();
    }
    add(m.crystal,[0,bottom+(v+u)*height/2,0],pane);
  }
  const [rad,t]=profile[3];
  drum(m.bronze,0,bottom+t*height,0,rad*radius*1.015,.051,rad*radius*1.018,samples);
  drum(m.light,0,bottom+height*.43,0,.25*radius,height*.557,.35*radius,10);
  for (const i of series(samples)) {
    const a=i*2*pi/samples;
    const x=Math.cos(a)*radius*.626, z=Math.sin(a)*radius*.626;
    const d=(.091+.108*(i%3)/2)*height;
    add(i%5===0?m.light:m.crystal,[x,bottom+.231*height-d*.43,z],new T.OctahedronGeometry(1).scale(.051*radius,d*.56,.05*radius));
  }
  if (long) for (const i of series(13)) {
    const a=i*2*pi/13;
    const l=.136+height*(i%4)*.047;
    drum(m.crystal,.227*Math.cos(a),bottom+.372-l*.5,.227*Math.sin(a),.018,l,.009,5);
  }
  source(0,bottom+.25,0);
  source(0,bottom+height*.635,0);
}

export function tableCluster(k: Kit,f: Face,s=1) {
  const {m}=k;
  const {sideTable,stems}=joinery(k,f);
  sideTable(0,0,0,.443*s,.537,m.oak);
  stems(0,.537,0,.454);
  for (const d of pair) seat(k,frame(f,d*.965*s,0,0,d*pi*.36),m.sand,true);
}

