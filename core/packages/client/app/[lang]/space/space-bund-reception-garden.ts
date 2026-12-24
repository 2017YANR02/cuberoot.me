import * as THREE from 'three';
import type { Plan, Point } from './space-shanghai-block';
import { tree } from './space-shanghai-planting';
import { axis, halls, level, pair, seq, tau, type Hall, type Studio } from './space-bund-reception-kit';

function oval(u:number,v:number,a:number,b:number,segments=44):Plan {
  return seq(segments).map(i=>[u+a*Math.cos(tau*i/segments),v+b*Math.sin(tau*i/segments)]);
}

// Low, clipped foliage needs a scalloped silhouette at eye level, where
// a tree-sized leaf card is as large as the planter that holds the shrub.
function tuft(s:Studio,x:number,y:number,z:number,r:number,h:number,m:THREE.Material) {
  const crown=new THREE.IcosahedronGeometry(1,0);
  crown.rotateY(15*Math.cos(31*x+19*z)).scale(r,h,.927*r);
  s.g.add(crown,m,axis(x,y,z));
}
function boxwood(s:Studio,u:number,v:number,r:number) {
  const {m,column,g}=s;
  const y=level+.557;
  column(axis(u,level+.136,v),.387,.251,m.plinth,.427,14);
  column(axis(u,level+.389,v),.418,.366,m.limestone,.526,14);
  column(axis(u,y-.042,v),.543,.069,m.rim,.553,14);
  column(axis(u,y+.023,v),.516,.087,m.plinth,.545,14);
  column(axis(u,y+.13,v),.083,.324,m.bark,.06,8);
  const height=y+.104+.618*r;
  const form=new THREE.SphereGeometry(r,16,9).scale(.952,.796,.952);
  g.add(form,m.hedge,axis(u,height,v));
  // Short folded leaves retain a legible silhouette next to the signs.
  // Each blade twists in a frame tangent to its point on the clipped core.
  for (const j of seq(261)) {
    const a=j*2.39996+(u+v)*.173;
    const t=.997-1.727*(j+.5)/261,w=Math.sqrt(1-t*t);
    const x=Math.cos(a),z=Math.sin(a);
    const turn=5.571*Math.sin(j*3.417+v);
    const n=.968+.024*Math.sin(j*4.712+u);
    const leaf=(rad:number,d:number,e:number)=>{
      const p=d*Math.cos(turn)-e*Math.sin(turn);
      const q=d*Math.sin(turn)+e*Math.cos(turn);
      return axis(u+r*(x*(w*rad+t*q)-p*z),height+.832*r*(t*rad-w*q),v+r*(z*(w*rad+t*q)+p*x));
    };
    const material=j%13===3?m.shoots:j%3?m.turf:m.hedge;
    s.quad(leaf(.901,-.096,0),leaf(n,-.011,-.038),leaf(n+.026,.087,0),leaf(n,.013,.041),material);
  }
}

// A continuous garden edge on a concealed bronze curb. The fine inner rail
// runs just above a line of clipped box with square stone panels beneath.
function parapet(s:Studio,from:number,to:number,v:number,flowers:boolean) {
  const {cube,m}=s;
  const n=Math.round((to-from)/2.424),w=(to-from)/n;
  for (const k of seq(n)) {
    const x=from+(k+.5)*w;
    cube(x,level+.316,v,w-.019,.633,.176,m.limestone);
    cube(x,level+.229,v+.623,w-.014,.436,1.114,m.plinth);
    cube(x,level+.65,v,w,.052,.133,m.rim);
    cube(x,level+.848,v,w,.033,.059,m.bronze);
    cube(x,level+1.12,v,w,.079,.141,m.rim);
    cube(x-w*.5,level+.568,v,.086,1.146,.189,m.bronze);
    cube(x,level+.515,v+.601,w-.008,.357,1.016,m.hedge);
    for (const j of seq(3)) {
      const u=x+w*(j-1)*.318;
      const h=.23+.037*Math.sin(x*1.72+j*3.906);
      tuft(s,u,level+.638,v+.527+.045*j,.506,h,flowers&&j===1?m.flower:(k+j)%3?m.hedge:m.turf);
    }
  }
  cube(to,level+.567,v,.086,1.146,.183,m.bronze);
}

// Irregular sweeps of seasonal colour flank the raised arrival courts.
// Use sampled contours instead of a full-wall repeating flower decal.
function parterre(s:Studio,b:Hall,side:number) {
  const {m,slab}=s;
  const left=b.primary?10.87:9.623,right=b.width/2-2.298;
  const z=b.v+b.depth/2+1.657;
  const p=(k:number,d:number):Point=>{
    const x=left+k*(right-left);
    const taper=Math.pow(Math.sin(k*Math.PI),.564);
    return [b.u+side*x,z+2.93+.687*Math.sin(k*tau*1.34-.94)+d*(.159+taper*(1.221+.347*Math.cos(k*tau*2.27)))];
  };
  function line(width:number) {
    const upper=seq(22).map(k=>p(k/21,width));
    const lower=seq(20).map(k=>p((k+1)/21,-width));
    return [...upper,...lower.reverse()];
  }
  slab(line(1.382),level-.036,level+.133,m.bronze);
  slab(line(1.338),level+.129,level+.203,m.shoots);
  // Vary the crown in both directions, so the edge reveals the shoots
  // underneath. Clamp the rims down into the planting soil.
  const steps=Math.ceil((right-left)/.342),rows=9;
  const point=(i:number,j:number)=>{
    const t=i/steps;
    const d=(j/rows-.5)*2;
    const [u,v]=p(t,d*(1.104+.062*Math.cos(i*1.911)));
    const envelope=Math.sqrt(Math.sin(t*Math.PI))*(1-d*d);
    const height=level+.184+envelope*(.287+.044*Math.cos(i*1.96+j*1.427));
    return axis(u,height,v);
  };
  for (const i of seq(steps))for (const j of seq(rows)) {
    const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
    if(side>0)s.quad(d,c,b,a,m.flower);
    else s.quad(a,b,c,d,m.flower);
  }
}
function entrance(s:Studio,b:Hall) {
  const front=b.v+b.depth/2;
  for(const side of pair) {
    boxwood(s,b.u+8.905*side,front+1.822,.819);
    boxwood(s,b.u+11.981*side,front+1.418,.698);
    parterre(s,b,side);
  }
}

function eastLawn(s:Studio) {
  const {m,slab,g,cube}=s;
  const x=249.019,z=-16.633;
  const edge=(k:number,t:number):Point=>{
    const a=-1.373+3.658*k;
    const r=13.847+t*(.593+6.879*Math.pow(Math.sin(Math.PI*k),.586));
    return [x+r*Math.cos(a),z+r*1.102*Math.sin(a)];
  };
  const bed=(a:number,b:number)=>{
    const rim=seq(42).map(i=>edge(i/41,a));
    const wall=seq(42).map(i=>edge(1-i/41,b));
    return [...rim,...wall];
  };
  slab(oval(x-.196,z,12.443,14.495),level-.038,level+.108,m.sill);
  slab(oval(x-.196,z,12.309,14.328),level+.105,level+.165,m.turf);
  slab(bed(0,1),level-.087,level+.367,m.sill);
  slab(bed(.03,.962),level+.351,level+.782,m.hedge);
  slab(bed(.045,.193),level+.755,level+.997,m.shoots);
  slab(bed(.379,.831),level+.746,level+1.316,m.hedge);
  for (const j of seq(42)) {
    const [u,v]=edge((j+.5)/42,.317+.466*Math.sin(j*1.579)**2);
    tuft(s,u,level+1.185,v,1.063,.44+.374*Math.cos(j*1.173)**2,j%4?m.hedge:m.turf);
  }
  for (const k of seq(10)) {
    const [u,v]=edge((k+.59)/11,.491+.233*Math.cos(k*2.19));
    tree(g,axis(u,level+.591,v),5.646+1.82*Math.sin(k*1.147+.313),2.06+.524*Math.cos(.542*k),m.bark,m.branch);
    const [a,b]=edge((k+.791)/11,.227);
    cube(a,level+1.062,b,.263,.187,.278,m.bronze);
    cube(a,level+1.163,b,.194,.066,.187,m.milk);
  }
  for(const d of pair)boxwood(s,234.413,halls[2].v+8.737*d,.693);
  // Six unflagged stainless masts border the south end of the east lawn.
  // Retain the uninterrupted path between the sockets and the doorway.
  const mast=236.517;
  cube(mast,level+.037,-5.305,.522,.074,12.209,m.limestone);
  for(const i of seq(6)) {
    const v=-10.98+2.271*i;
    const foot=level+.066,h=10.433;
    s.column(axis(mast,foot+.057,v),.219,.119,m.plinth,.201);
    s.column(axis(mast,foot+.149,v),.151,.159,m.steel,.12);
    s.column(axis(mast,foot+.127+h/2,v),.088,h,m.steel,.052);
    s.column(axis(mast,foot+h+.153,v),.104,.086,m.steel,.128);
    s.column(axis(mast,foot+h+.21,v),.129,.079,m.steel,.058);
    cube(mast-.086,foot+1.077,v,.075,.189,.045,m.iron);
    cube(mast-.112,foot+1.081,v,.031,.047,.179,m.rim);
  }
  for(const [u,v] of [[241,-38.041],[245,-36.238],[251.411,-37.864],[259.235,-36.718]]) {
    slab(oval(u,v,1.661,1.317,16),level-.013,level+.33,m.limestone);
    slab(oval(u,v,1.574,1.224,16),level+.317,level+.457,m.turf);
    tree(g,axis(u,level+.271,v),6.313+.61*Math.sin(u),1.847,m.bark,m.branch);
  }
}

export function gardens(s:Studio) {
  const {m,cube,slab}=s;
  for(const b of halls)entrance(s,b);
  const points=[22.8,47.8,90.94,124.93,154.772,189.91,219.86,241.45];
  for(let i=0;i<points.length-1;i++) {
    const from=points[i],to=points[i+1];
    const width=to-from;
    if(i%2===0) {
      parapet(s,from+.046,to-.046,24.187,false);
      cube((from+to)/2,level+.157,28.721,width,.339,6.791,m.plinth);
      cube((from+to)/2,level+.371,28.827,width-.335,.268,6.223,m.turf);
      for (const v of [26.79,30.997])cube((from+to)/2,level+.526,v,width-.617,.386,1.742,m.hedge);
      for(const x of [from+.084,to-.084]) {
        cube(x,level+.319,28.183,.215,.651,8.118,m.limestone);
        cube(x,level+.646,28.183,.177,.07,8.068,m.rim);
        cube(x,level+1.111,28.183,.14,.077,8.066,m.rim);
        for(const k of seq(4))cube(x,level+.788,24.321+2.589*k,.075,.644,.078,m.bronze);
      }
    }
    parapet(s,from+.041,to-.042,32.396,i%2===0);
    const k=Math.ceil(width/7.5);
    for(const j of seq(k)) {
      const x=from+(j+.5)*width/k;
      cube(x,level+.321,34.226,.774,.558,.643,m.plinth);
      cube(x,level+.626,34.226,.611,.088,.476,m.milk);
    }
  }
  // Oval forecourt bed seen from above the river.
  slab(oval(67.5,23.643,6.173,2.295),level-.014,level+.142,m.bronze);
  slab(oval(67.5,23.643,6.036,2.172),level+.133,level+.212,m.hedge);
  slab(oval(67.5,23.643,5.774,1.968),level+.195,level+.297,m.flower);
  eastLawn(s);
}
