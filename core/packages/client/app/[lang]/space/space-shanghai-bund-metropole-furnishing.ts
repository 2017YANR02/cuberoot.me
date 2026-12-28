import * as THREE from 'three';
import { onFace, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import { at, indices, sides, type Mat, type Metropole } from './space-shanghai-bund-metropole-kit';

export function furnishing(k: Metropole) {
  const {m,box,cyl,oval,bar,plane,lights}=k;
  function cushion(f: Face, x: number,y: number,z: number, w: number,h: number,d: number, mat: Mat, tilt=0, roll=0) {
    const geo=new THREE.SphereGeometry(1,11,7);
    const p=geo.attributes.position;
    const soft=(v:number)=>Math.abs(v)<.00001?0:Math.sign(v)*Math.abs(v)**.413;
    for (let i=0;i<p.count;i++) {
      const a=soft(p.getX(i)), b=soft(p.getY(i)), v=soft(p.getZ(i));
      p.setXYZ(i,w*a*.5,h*b*.5,d*v*(.494+.021*Math.cos(9*a+1.7*b)));
    }
    onFace(k.g,f,geo.rotateX(tilt).rotateZ(roll).translate(x,y,z),mat);
  }
  // A single continuously curved back with a turned hardwood outer shell.
  // The flat seat inside follows the same oval as the top welt.
  function chair(f: Face, y: number, mat=m.taupe, w=.852, wicker=false) {
    const a=w/2,d=.37;
    const frame=wicker?m.taupe:m.wood;
    k.contact(f,0,y,0,a*1.48,.491);
    const shell=(r: number):Plan=>indices(15).map((i):Point=>{
      const t=(i-7)*.289;
      return [Math.sin(t)*a*r,-Math.cos(t)*d*r];
    });
    const edge=(r: number,lo: number, hi: number)=>shell(r).map(([x,z])=>f(x,y+lo+(hi-lo)*Math.max(0,-z/d),z));
    const out=edge(1,.658,.841), inside=edge(.848,.648,.831);
    ribbon(k.g,edge(1,.235,.235),out,frame);
    ribbon(k.g,out,inside,m.taupe);
    ribbon(k.g,inside,edge(.848,.292,.292),wicker?m.taupe:mat);
    if (wicker) {
      for (const i of indices(9)) {
        const u=.267+.038*i;
        ribbon(k.g,edge(1.004,u,u+.147),edge(1.004,u+.012,u+.159),m.cream);
      }
      for (const j of indices(15)) k.g.beam(edge(1.007,.263,.263)[j],out[j],.012,m.brass);
    }
    for (const j of [0,14]) {
      const a=out[j], b=inside[j];
      k.g.beam([a[0],y+.294,a[2]],a,.042,frame);
      k.g.beam(a,b,.036,m.brass);
    }
    for (const s of sides) for (const r of sides) {
      bar(f,[s*a*.623,y,r*.235],[s*a*.503,y+.31,r*.181],wicker?.024:.045,frame);
    }
    cyl(f,0,y+.282,0,.327,.311,.097,frame,12);
    cushion(f,0,y+.388,.058,w*.837,.151,.592,mat);
    if (!wicker) cushion(f,0,y+.573,-.159,w*.584,.354,.143,mat===m.taupe?m.linen:m.plum,-.194);
  }
  function sideTable(f: Face,y: number,r: number,mat=m.ivory) {
    k.contact(f,0,y,0,r,r);
    cyl(f,0,y+.027,0,r*.657,r*.655,.05,m.nero,16);
    cyl(f,0,y+.272,0,.047,.064,.466,m.brass,10);
    cyl(f,0,y+.519,0,r,r*.886,.058,mat,18);
    cyl(f,0,y+.504,0,r+.004,r+.002,.017,m.brass,18);
  }
  function flowers(f: Face, x: number, y: number,z: number, scale=1) {
    const t=scale;
    cyl(f,x,y+.104*t,z,.073*t,.105*t,.204*t,m.brass,10);
    for (const i of indices(7)) {
      const dir=i*2.3999, dx=Math.sin(dir)*.124*t, dz=Math.cos(dir)*.128*t;
      const h=.342*t+.072*t*Math.cos(dir*1.84);
      bar(f,[x,y+.187*t,z],[x+dx,y+h,z+dz],.012*t,m.leaf);
      oval(f,x+dx,y+h,z+dz,.076*t,.071*t,.069*t,m.rose,5);
    }
  }
  function glass(f: Face, x: number, y: number,z: number, mat=m.plum) {
    cyl(f,x,y+.007,z,.044,.046,.012,m.brass,8);
    cyl(f,x,y+.069,z,.007,.009,.121,m.brass,6);
    cyl(f,x,y+.167,z,.073,.01,.092,m.glass,9);
    cyl(f,x,y+.163,z,.06,.007,.066,mat,9);
  }
  // Tiered, faceted drums are backed by milk glass. Each prism is an
  // individual piece silhouetted below the brass rim.
  function chandelier(f: Face,x: number,y: number,z: number,size=1) {
    const d=at(f,x,z);
    const t=size;
    cyl(d,0,y-.091*t,0,.049,.032,.181*t,m.brass,10);
    for (const j of indices(3)) {
      const a=(.46-.082*j)*t, level=y-(.196+.166*j)*t;
      cyl(d,0,level,0,a,a,.046*t,m.brass,20);
      cyl(d,0,level-.092*t,0,a*.933,a*.924,.153*t,m.glow,20);
      const count=22-j*4;
      for (const i of indices(count)) {
        const q=i*2*Math.PI/count;
        const h=(.212+.036*Math.cos(i*3))*t;
        const x=a*.973*Math.sin(q),z=a*.973*Math.cos(q);
        const prism=at(d,x,z,-q);
        box(prism,0,level-.01-h/2,0,.047*t,h,.031*t,i%4===3?m.brass:m.wick);
      }
    }
    lights(f,x,y-.458*t,z);
    cyl(d,0,y-.704*t,0,.138*t,.038*t,.086*t,m.wick,12);
  }
  function cove(f: Face,w: number,d: number, y: number) {
    for (const s of sides) {
      box(f,s*w/2,y-.092,0,.281,.185,d+.246,m.cream);
      box(f,0,y-.091,s*d/2,w-.259,.183,.268,m.cream);
      box(f,s*(w/2-.156),y-.051,0,.038,.059,d-.279,m.glow);
      box(f,0,y-.051,s*(d/2-.154),w-.339,.059,.037,m.glow);
      box(f,s*(w/2-.084),y-.177,0,.062,.054,d-.24,m.ivory);
      box(f,0,y-.172,s*(d/2-.072),w-.248,.053,.057,m.ivory);
    }
  }
  function curtain(f: Face,x: number,z: number,bottom: number,top: number,w: number,mat=m.taupe) {
    const n=Math.ceil(w/.053);
    const edge=(y:number, amount:number,d:number)=>indices(n+1).map(i=>
      f(x+(i/n-.5)*w*amount,y,z+d+Math.cos(i*2.177)*.06*amount));
    for (const d of [0,-.012]) {
      const high=edge(top,1,d), mid=edge(bottom+.72,.781,d), low=edge(bottom,1.09,d);
      for (const [a,b] of [[high,mid],[mid,low]]) {
        if (d===0) ribbon(k.g,a,b,mat);
        else ribbon(k.g,b,a,m.linen);
      }
    }
    box(f,x,bottom+.731,z,w*.836,.054,.154,m.brass);
  }
  // Stylised period portraits and lithographs assembled from opaque
  // veneers so the frames hold their colours through the Blender round trip.
  function print(f:Face,x:number,y:number,z:number,w:number,h:number,variation:number) {
    const a=at(f,x,z);
    box(a,0,y,0,w+.067,h+.067,.04,m.wood);
    box(a,0,y,.022,w,h,.018,m.brass);
    plane(a,0,y,.035,w-.06,h-.065,m.cream);
    plane(a,0,y,.04,w*.854,h*.89,variation===0?m.nero:m.blue);
    const ellipse=(u:number,v:number,rx:number,ry:number,z:number,mat:Mat) =>
      k.relief(a,indices(16).map((j):Point=>[w*(u+rx*Math.sin(j*Math.PI/8)),y+h*(v+ry*Math.cos(j*Math.PI/8))]),z,0,mat);
    if (h>1.71) {
      const facing=variation>0?-1:1;
      const motif=(curve:Plan,layer:number,mat:Mat)=>k.relief(a,curve.map(([u,v])=>[u*w*facing,y+h*v]),layer,0,mat);
      const dress=[m.leaf,m.plum,m.rose][variation+1];
      ellipse(0,.121,.333,.19,.043,m.brass);
      ellipse(-.039*facing,.117,.241,.152,.046,m.nero);
      motif([[-.161,.106],[.08,.157],[.16,.084],[.201,.065],[.164,.053],[.135,-.004],
        [.061,-.002],[.054,-.07],[.133,-.089],[-.121,-.143],[-.067,.017]],.049,m.taupe);
      motif([[-.31,-.418],[-.248,-.162],[-.117,-.053],[.17,-.104],[.271,-.194],[.347,-.418]],.052,dress);
      for (const s of sides) for (const i of indices(3)) {
        const v=.296+.038*i;
        k.strap(a,[s*.337*w,y+v*h],[s*(.279-.057*i)*w,y+(v+.048)*h],.056,.017,m.linen);
      }
      k.strap(a,[.083*w*facing,y-.071*h],[-.075*w*facing,y-.145*h],.055,.014,m.brass);
      for (const j of indices(6)) ellipse(-.075*facing,-.155-j*.043,.015,.008,.057,m.cream);
      ellipse(-.121*facing,.042,.026,.014,.058,m.cream);
      return;
    }
    const side=variation===1?-1:1;
    ellipse(.096*side,.094,.184*Math.min(w,h)/w,.184*Math.min(w,h)/h,.043,m.brass);
    for (const j of indices(7)) {
      const u=(j-3)*w*.106, h1=(.22+.117*Math.sin(j*1.5+variation))*h;
      plane(a,u,y-.412*h+h1/2,.045,w*.084,h1,j%2===0?m.plum:m.wood);
      plane(a,u,y-.405*h+h1,.047,w*.063,h1*.11,m.taupe);
    }
    for (let i=0;i<5;i++) k.strap(a,[-.361*w*side,y+h*(.183+.034*i)],[-.04*w*side,y+h*(.329+.012*i)],.048,.012,m.linen);
  }
  return {cushion,chair,sideTable,flowers,glass,chandelier,cove,curtain,print};
}
export type Furniture = ReturnType<typeof furnishing>;
