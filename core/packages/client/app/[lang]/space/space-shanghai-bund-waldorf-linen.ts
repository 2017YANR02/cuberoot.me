import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Face } from './space-shanghai-block';
import { frame, pair, pi, series, shop, type Kit, type Mat } from './space-shanghai-bund-waldorf-kit';
import { joinery, panelFrame } from './space-shanghai-bund-waldorf-furniture';

// Work from the mattress centre, with the headboard on positive z. The
// outer stitches turn down over the piping and hang free at the two sides.
function bedspread(k: Kit,f:Face) {
  const {m}=k,{add,box,oval}=shop(k,f);
  const top=(s:number,t:number,lift=0)=>{
    const u=Math.abs(s),v=Math.max(0,(u-.814)/.186);
    // The free hem must stay outside the 1.0035 m half-frame even
    // at the deepest pleat. Offset each overlay along the turn to keep it
    // outside its backing when the textile hangs straight.
    const theta=v*pi/2;
    const x=Math.sign(s)*(Math.min(u,.814)*1.132+(.133+lift)*Math.sin(theta));
    const z=.611-t*1.601;
    const p=.021*Math.sin(x*12.076+t*3.005)+.013*Math.sin(x*23.031-t*5.202)+.006*Math.cos(z*20.02);
    const y=.686+.036*Math.cos(x*1.226)+p*(.26+.47*t+.51*v)-.456*(1-Math.cos(theta))+lift*Math.cos(theta);
    return [x+Math.sign(s)*v*.016*Math.sin(z*27),y,z];
  };
  const sheet=(mat:Mat,from:number,to:number,lift:number,rows:number)=>{
    const mesh=new T.PlaneGeometry(1,1,46,rows);
    const p=mesh.attributes.position;
    for (let i=0;i<p.count;i++) {
      const s=p.getX(i)*2,t=(.5-p.getY(i))*(from-to)+to;
      const [x,y,z]=top(s,t,lift);
      p.setXYZ(i,x,y,z);
    }
    mesh.computeVertexNormals();
    add(mat,[0,0,0],mesh);
  };
  sheet(m.silk,0,1,0,24);
  sheet(m.sand,.581,.926,.014,10);
  sheet(m.cream,.065,.197,.027,6);
  for (const t of [.584,.92]) sheet(m.gold,t,t+.008,.017,1);
  for (const [a,b] of [[-.641,.738],[0,.743],[.617,.717]]) {
    for (const j of series(7)) {
      const ang=2*pi*j/7;
      const [x,y,z]=top(a+.078*Math.cos(ang),b+.054*Math.sin(ang));
      oval(j%3===0?m.peonies:m.cream,x,y+.019,z,.049,.0049,.046,7);
    }
  }
  // Pillows lose height at the seam and rise gently towards the middle.
  for (const side of pair) for (const j of [0,1]) {
    const mesh=new RoundedBoxGeometry(.956,.188,.581,3,.084);
    const p=mesh.attributes.position;
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const height=1.27-.862*Math.pow(x/.478,4)-.216*Math.pow(z/.291,4);
      p.setY(i,y*height+.013*Math.sin(13*x+z)*Math.cos(4.12*z));
    }
    mesh.computeVertexNormals();
    mesh.rotateX(-.94-j*.104).rotateY(side*.031);
    add(m.silk,[side*.479,.867+j*.046,.638+j*.171],mesh);
  }
  box(m.silk,0,.649,.654,1.907,.133,.472,.058);
  add(m.sand,[0,.848,.277],new T.CylinderGeometry(.112,.112,.864,20).rotateZ(pi/2));
  for (const side of pair) for (const x of [.196,.429]) {
    add(m.bronze,[x*side,.848,.277],new T.TorusGeometry(.112,.007,4,18).rotateY(pi/2));
  }
}

function sidelight(k:Kit,f:Face) {
  const {m}=k, {box,oval,drum,source}=shop(k,f);
  box(m.oak,0,.338,0,.611,.581,.511,.039);
  box(m.enamel,0,.643,.012,.669,.052,.54,.022);
  box(m.gold,0,.609,.013,.642,.017,.53);
  box(m.oak,0,.067,0,.538,.119,.426);
  for (const y of [.177,.348,.519]) {
    box(m.oak,0,y,-.262,.567,.152,.029,.011);
    oval(m.steel,0,y,-.291,.024,.024,.021);
  }
  box(m.steel,0,.701,.018,.159,.067,.153);
  joinery(k,f).turned(m.steel,0,.726,.021,[[.066,0],[.031,.052],[.037,.106],[.013,.147],
    [.018,.352],[.015,.396],[.031,.408],[.031,.442],[.016,.456],[.013,.578]],12);
  drum(m.light,0,1.312,.021,.182,.222,.196,20);
  for (const d of pair) drum(m.gold,0,1.312+d*.108,.021,d>0?.186:.197,.009,d>0?.186:.198,20);
  source(0,1.184,-.021);
}

function trees(k:Kit,f:Face) {
  const {m}=k, {box,oval,rod}=shop(k,f);
  box(m.nero,0,0,0,1.931,.383,.053);
  panelFrame(k,f,0,0,.028,1.964,.414,.025,.053,m.gold);
  // A shallow relief of pale tree canopies, laid out in two overlapping rows.
  for (const i of series(14)) {
    const x=(i-6.5)*.133,y=.046+.031*Math.cos(i*2.123);
    const d=.043+i*.002;
    rod(m.sand,[x,-.143,d],[x+.012,y,d],.013,.011);
    for (const s of pair) {
      rod(m.cream,[x,-.052,d],[x+.043*s,y,d],.006);
      oval(i%3?m.sand:m.cream,x+s*.038,y,d,.058,.072+.013*Math.sin(i),.015,7);
    }
  }
  rod(m.cream,[-.921,-.137,.073],[.921,-.137,.073],.016);
}

export function king(k:Kit,room:Face) {
  const {m}=k;
  const f=frame(room,6.875,0,1.031);
  const {box,add}=shop(k,f);
  box(m.oak,0,.267,0,2.007,.338,2.08,.071);
  box(m.enamel,0,.109,0,1.881,.167,1.886,.037);
  box(m.silk,0,.504,0,1.979,.247,2.046,.104);
  box(m.oak,0,.66,1.041,2.192,1.298,.135,.05);
  box(m.sand,0,.826,.964,2.103,1.006,.129,.057,.066);
  box(m.oak,0,.399,-1.052,2.126,.694,.087,.04);
  add(m.oak,[0,.751,-1.054],new T.CylinderGeometry(.043,.043,2.175,10).rotateZ(pi/2));
  bedspread(k,f);
  for (const d of pair) {
    sidelight(k,frame(f,d*1.512,0,.836));
    box(m.bronze,d*1.059,.348,-1.061,.021,.563,.012);
  }
  trees(k,frame(f,0,1.923,1.102,pi));
  // Pleated bench below the rolled footboard.
  const bench=shop(k,frame(f,0,0,-1.383));
  const apron=new T.CylinderGeometry(1,1,.376,88,1,true);
  const p=apron.attributes.position;
  for (let i=0;i<p.count;i++) {
    const x=p.getX(i),z=p.getZ(i),pleat=.019*Math.cos((i%89)*pi*.635);
    const sx=Math.sign(x)*Math.pow(Math.abs(x),.5);
    const sz=Math.sign(z)*Math.pow(Math.abs(z),.5);
    p.setXYZ(i,.636*sx+pleat*x,p.getY(i),.201*sz+pleat*z);
  }
  apron.computeVertexNormals();
  bench.add(m.sea,[0,.203,0],apron);
  bench.box(m.bronze,0,.364,0,1.307,.024,.447,.011);
  bench.box(m.sage,0,.43,0,1.307,.134,.447,.061);
}

export function chandelier(k:Kit,f:Face) {
  const {m}=k,{add,drum,oval,rod,source}=shop(k,f);
  joinery(k,f).turned(m.crystal,0,2.228,0,[[.02,0],[.139,.058],[.133,.074],[.109,.098],[.072,.147],
    [.035,.188],[.057,.263],[.047,.324],[.027,.347],[.034,.376],[.015,.409],[.021,.482],[.047,.534]],16);
  drum(m.bronze,0,2.775,0,.061,.041,.031);
  drum(m.bronze,0,2.286,0,.137,.022,.118,18);
  for (const i of series(8)) {
    const angle=i*pi/4;
    const arm=shop(k,frame(f,0,0,0,angle));
    const profile=new T.CatmullRomCurve3([new T.Vector3(.051,2.34,0),new T.Vector3(.183,2.235,0),
      new T.Vector3(.288,2.253,0),new T.Vector3(.338,2.389,0)]);
    arm.add(m.crystal,[0,0,0],new T.TubeGeometry(profile,10,.017,6,false));
    arm.drum(m.crystal,.338,2.377,0,.06,.044,.037,10);
    arm.drum(m.line,.338,2.473,0,.019,.179,.021,10);
    const shade=new T.CylinderGeometry(.063,.091,.132,14,1,true);
    arm.add(m.enamel,[.338,2.552,0],shade);
    arm.drum(m.gold,.338,2.49,0,.089,.011,.092,14);
    arm.drum(m.light,.338,2.611,0,.064,.014,.065,14);
    for (const sign of pair) {
      for (const j of series(3)) arm.oval(m.crystal,.331,2.345-j*.032,.038*sign,.011,.014,.011,6);
      arm.add(m.crystal,[.331,2.238,.038*sign],new T.OctahedronGeometry(1).scale(.017,.035,.017));
    }
    const a=angle+pi/4;
    for(const j of series(7)) {
      const t=j/7,u=angle+t*pi/4;
      oval(m.crystal,.233*Math.cos(u),2.244-.091*Math.sin(t*pi),.233*Math.sin(u),.011,.012,.011,6);
    }
    rod(m.bronze,[.234*Math.cos(angle),2.179,.234*Math.sin(angle)],[.234*Math.cos(a),2.179,.234*Math.sin(a)],.005);
    arm.add(m.crystal,[.232,2.128,0],new T.OctahedronGeometry(1).scale(.024,.047,.023));
  }
  add(m.crystal,[0,2.165,0],new T.OctahedronGeometry(1).scale(.044,.082,.044));
  source(0,2.102,0);
  source(0,2.691,0);
}
