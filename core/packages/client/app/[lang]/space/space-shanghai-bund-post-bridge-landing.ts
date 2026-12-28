import * as THREE from 'three';
import { localFace, panel, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { abutment, north } from './space-shanghai-bund-post-bridge-grade';
import { footHeight, outer } from './space-shanghai-bund-post-bridge-deck';
import { along, cuts, evenly, pair, seq, type Works } from './space-shanghai-bund-post-bridge-kit';

// Where the approaches meet street level the rail ends before the
// crossing. The two south flights drop separately to the lower quay.
const stairZ=50.625;
const run=.318;
const half=1.061;
const count=4;

function returns(k:Works,side:number) {
  const {m,band,g}=k;
  const x=side*(outer+.042);
  for(const [a,b] of [
    [north+1.04,along(-abutment,x)-.163],
    [along(abutment,x)+.177,stairZ-half],
    [stairZ+half,55.943],
  ]) {
    const row=cuts(a,b);
    band(m.granite,row,x,.203,()=>-.212,z=>footHeight(z)+.074,true);
    band(m.relief,row,x,.247,z=>footHeight(z)+.061,z=>footHeight(z)+.139,true);
    const posts=evenly(a+.047,b-.047,Math.ceil((b-a)/1.686));
    for(const z of posts) {
      const y=footHeight(z);
      g.box([.073,1.04,.073],[x,y+.587,z],m.iron);
      g.box([.142,.136,.145],[x,y+.192,z],m.steel);
      g.box([.088,.042,.092],[x,y+1.05,z],m.steel);
    }
    for(const h of [.284,.474,.679,.887,1.097])
      band(h>1?m.steel:m.iron,row,x,h>1?.071:.038,z=>footHeight(z)+h-.021,z=>footHeight(z)+h+.022,true);
    for(let i=1;i<posts.length;i++) {
      for(const j of [1,2]) {
        const z=(posts[i-1]*(3-j)+posts[i]*j)/3;
        g.box([.027,.951,.031],[x,footHeight(z)+.621,z],m.iron);
      }
    }
  }
}

function stair({g,m,light,sweep}:Works,side:number) {
  const high=footHeight(stairZ),rise=(high-.21)/count;
  const apron=outer+.451;
  const row=cuts(stairZ-half,stairZ+half);
  sweep(m.tiles,row,z=>{
    const y=footHeight(z);
    return side>0?[[outer,.147,z],[apron,.147,z],[apron,high,z],[outer,y,z]]:
      [[-apron,.147,z],[-outer,.147,z],[-outer,y,z],[-apron,high,z]];
  },true);
  for (const i of seq(count)) {
    const y=high-i*rise,x=side*(apron+run*(i+.5));
    g.box([run+.002,y-.162,half*2],[x,(y+.162)*.5,stairZ],m.granite);
    g.box([.061,.012,2*half-.064],[x+side*(run/2-.041),y+.001,stairZ],m.iron);
    for(const k of pair) {
      g.box([.041,.052,.201],[x+side*(run/2-.012),y-.072,stairZ+k*(half-.23)],m.wash);
    }
  }
  for(const dir of pair) {
    const z=stairZ+dir*(half-.016),end=apron+count*run;
    const rail=(x:number,y:number):Vec3=>[side*x,y,z];
    for (const h of [.457,.918]) {
      g.beam(rail(outer,high+h),rail(apron,high+h),.05,m.steel,.05,true);
      g.beam(rail(apron,high+h),rail(end,.21+h),.05,m.steel,.05,true);
      g.beam(rail(end,.21+h),rail(end+.247,.21+h),.05,m.steel,.05,true);
    }
    for(const [x,y] of [[apron,high],[apron+run*2,high-rise*2],[end+.241,.21]]) {
      g.beam(rail(x,y-.011),rail(x,y+.92),.05,m.iron,.05,true);
    }
  }
  light.lamp([side*(apron+count*run),.215,stairZ],2.872,.168);
}

function signal(k:Works,x:number,z:number,heading:number) {
  const {g,m,light,barrel,lens}=k;
  const f=localFace(x,z,heading);
  const base:Vec3=[x,.21,z];
  barrel(f(0,.344),.168,.32,m.iron,.146);
  barrel(f(0,2.143),.088,3.67,m.iron,.073);
  for(const h of [.541,.598,2.246,3.734])barrel(f(0,h),.105,.052,m.steel);
  light.shade(base,.481,.481);
  for(const [face,y] of [[f,3.154],[localFace(x,z,heading+Math.sign(x)*Math.PI/2),1.783]] as [Face,number][]) {
    const large=y>3;
    const count=large?3:2;
    const h=count*.31+.116;
    for(const s of pair)panel(g,face,[.071,.067,.235],[0,y+s*(h/2-.093),.144],m.iron);
    panel(g,face,[.399,h,.156],[0,y,.32],m.gap);
    for(const j of seq(count)) {
      const v=y+((count-1)*.5-j)*.31;
      const a=face(0,0),b=face(0,0,1);
      const yaw=Math.atan2(b[0]-a[0],b[2]-a[2]);
      const visor=new THREE.CylinderGeometry(.138,.141,.171,12,1,true,-Math.PI/2,Math.PI)
        .rotateX(-Math.PI/2).rotateY(yaw);
      g.add(visor,m.iron,face(0,v,.483));
      const bulb=new THREE.CylinderGeometry(.115,.122,.051,14).rotateX(Math.PI/2);
      bulb.rotateY(yaw);
      const on=large?j===2:j===0;
      g.add(bulb,on?(large?m.green:m.red):m.iron,face(0,v,.412));
      if(on)lens(face(0,v,.438),.034,.04,.024,large?m.green:m.red);
    }
  }
}

export function landings(k:Works) {
  for(const side of pair) {
    returns(k,side);
    stair(k,side);
  }
  signal(k,-10.51,-39.568,-.147);
  signal(k,10.71,-42.857,.013);
}
