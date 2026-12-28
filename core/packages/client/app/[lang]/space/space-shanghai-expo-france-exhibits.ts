import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { firstRamp, lapRise, south, type France } from './space-shanghai-expo-france-kit';

// The November 2026 installation uses a low teal dado, pale fluted door
// surround, gilt frames, and marble heads on freestanding white pedestals.
// These are small, modelled studies of the exhibition, without image maps.
// https://ca.trip.com/moments/detail/shanghai-2-158114363/
// https://feng.ifeng.com/c/8xfvvUwmKd4
const level=(x:number)=>firstRamp+2*lapRise+(x-19.2)*lapRise/(4*35.4);

function arch(k: France) {
  const { m,panel }=k;
  const door=localFace(4.02,-18.75,-Math.PI/2);
  const y=level(4.02), h=y+2.042, r=.934;
  const e=(x:number,a:number,d:number)=>door(x,h+a,d);
  const at=(t:number,r:number,z:number)=>e(r*Math.cos(t),r*Math.sin(t),z);
  for (const side of [-1,1]) {
    const u=side*(4.312+r)/2;
    panel(m.teal,door,u,y+1.663,0,4.312-r,3.422,.159);
    panel(m.sage,door,u,y+.354,.012,4.321-r,.737,.217);
    panel(m.teal,door,u,y+.757,.013,4.333-r,.078,.273);
    for (const sign of [-1,1]) {
      const x=side*1.061,d=.124*sign;
      for (const [cy,w,th,dp] of [
        [.101,.428,.216,.27],[.358,.362,.311,.223],[.547,.407,.073,.234],
        [.604,.342,.067,.221],[1.217,.302,1.188,.185],
        [1.828,.369,.072,.242],[1.927,.317,.139,.213],[2.016,.429,.073,.267],
      ]) panel(m.plaster,door,x,y+cy,d,w,th,dp);
      panel(m.plinth,door,x,y+.36,.244*sign,.25,.241,.039);
      panel(m.plaster,door,x,y+.36,.261*sign,.19,.179,.039);
      for (let i=-3;i<=3;i++) {
        panel(m.plinth,door,x+i*.036,y+1.203,.218*sign,.013,1.113,.016);
      }
    }
  }
  const profile=[[r,.103],[r,.224],[.968,.224],[.978,.194],[1.013,.194],
    [1.031,.219],[1.073,.219],[1.086,.19],[1.138,.193],[1.167,.221],[1.213,.221],[1.213,.079]];
  for (let j=0;j<24;j++) {
    const a=j*Math.PI/24,b=(j+1)*Math.PI/24;
    m.plaster.quad(at(a,r,-.11),at(a,r,.11),at(b,r,.11),at(b,r,-.11));
    for (const side of [-1,1]) {
      const d=.079*side;
      m.teal.quad(at(a,r,d),at(b,r,d),e(r*Math.cos(b),1.332,d),e(r*Math.cos(a),1.332,d));
      for (let i=1;i<profile.length;i++) {
        const [r0,d0]=profile[i-1], [r1,d1]=profile[i];
        m.plaster.quad(at(a,r0,d0*side),at(a,r1,d1*side),at(b,r1,d1*side),at(b,r0,d0*side));
      }
    }
  }
  for (const side of [-1,1]) {
    const d=side*.238;
    m.plaster.quad(e(-.116,.904,d),e(.116,.904,d),e(.217,1.218,d),e(-.217,1.218,d));
  }
  panel(m.teal,door,0,y+3.379,0,1.869,.022,.16);
}

type Cut = [height: number, halfWidth: number, halfDepth: number, shift: number, forward: number];
function bust(k: France, x: number, z: number, y: number, heading: number, variant: number) {
  const { m,box,g }=k;
  const frame=localFace(x,z,heading), hood=variant===1, small=variant===2;
  const height=small?1.207:1.071, w=small?.702:.86;
  const mat=small?m.bronze.material:m.plaster.material;
  const factor=small?.511:hood?.855:1.073;
  box(m.dark,x,y-.009,z,w-.044,.106,w-.042);
  box(m.plaster,x,y+height/2+.019,z,w,height-.039,w);
  box(m.frame,x,y+height-.094,z+w*.5,.093,.112,.014);
  if (small) {
    for (let j=0;j<4;j++) {
      const f=localFace(x,z,Math.PI*j/2);
      k.pane(m.clear,f,-w*.48,w*.48,y+height,y+height+.793,w*.48);
    }
    const h=y+height+.793,d=w*.48;
    m.glass.quad([x-d,h,z-d],[x-d,h,z+d],[x+d,h,z+d],[x+d,h,z-d]);
  }
  const toWorld = (a:number,b:number,c:number) => frame(a*factor,y+height+b*factor,c*factor);
  function section(cuts: Cut[], n: number, drape=0, face=false) {
    const positions:number[]=[], uv:number[]=[], indices:number[]=[];
    for (let i=0;i<cuts.length;i++) {
      const [h,rx,rz,dx,dz]=cuts[i];
      for (let j=0;j<n;j++) {
        const t=j*2*Math.PI/n, s=Math.sin(t), c=Math.cos(t);
        const fold=1+drape*Math.cos(t*7+h*5.22);
        let forward=dz+rz*c*fold, across=dx+rx*s*fold;
        if (face && c>.36) {
          const line=Math.max(0,1-Math.abs(h-.705)/.062);
          forward+=.054*line*Math.max(0,1-Math.abs(s)*4.8);
          forward-=.019*Math.max(0,1-Math.abs(h-.756)/.026)*Math.abs(s);
          across+=.015*(h-.637);
        }
        positions.push(...toWorld(across,h,forward));
        uv.push(j/n,h);
        const a=i*n+j,b=i*n+(j+1)%n;
        if (i) indices.push(a-n,b-n,b,a-n,b,a);
      }
    }
    const last=(cuts.length-1)*n;
    for (let i=1;i<n-1;i++) indices.push(0,i+1,i,last,last+i,last+i+1);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    g.add(geo,mat);
  }
  if (hood) {
    box(m.dark,x,y+height+.052,z,.493,.104,.39);
  } else {
    section([[0,.177,.163,0,0],[.048,.177,.163,0,0],[.076,.136,.131,0,0],
      [.117,.084,.085,0,0],[.166,.127,.117,0,0]],14);
  }
  section([[.119,hood?.291:.125,.151,0,0],[.203,.199,.158,.014,0],
    [.302,.256,.146,.014,0],[.414,.274,.14,-.019,-.007],
    [.462,.229,.129,-.028,-.008],[.524,.11,.093,-.028,-.017],
    [.593,.083,.086,-.021,-.009],[.663,.094,.099,-.019,-.018]],14,.087);
  section([[.603,.041,.043,-.026,.076],[.635,.077,.086,-.022,.049],
    [.674,.108,.116,-.023,.033],[.696,.112,.123,-.029,.024],
    [.713,.123,.126,-.031,.019],[.754,.126,.126,-.033,.013],
    [.781,.131,.143,-.038,.007],[.837,.129,.143,-.037,-.008],
    [.886,.102,.114,-.046,-.01],[.911,.053,.067,-.044,-.011]],18,0,true);
  if (hood) {
    const border=(j:number,h:number,w:number,d:number):Vec3 => {
      const t=(j/12-.5)*Math.PI*1.44;
      return toWorld(Math.sin(t)*w-.03,h+.021*Math.cos(4*t),-.019-Math.cos(t)*d);
    };
    const rows=[[.115,.269,.224],[.459,.234,.189],[.756,.174,.183],[.896,.146,.149],[.951,.039,.042]];
    for (let i=0;i<rows.length-1;i++) for(let j=0;j<12;j++) {
      const p=(a:number,b:number)=>border(a,rows[b][0],rows[b][1],rows[b][2]);
      m.plaster.quad(p(j,i),p(j+1,i),p(j+1,i+1),p(j,i+1));
    }
    for (const offset of [0,.041,.083]) {
      m.plaster.chain([toWorld(-.213,.573,.108),toWorld(-.093,.336+offset,.184),
        toWorld(.042,.276+offset,.177),toWorld(.17,.56+offset,.116)],.024);
    }
  } else {
    section([[.788,.128,.125,-.051,-.058],[.862,.158,.151,-.038,-.051],
      [.951,.114,.107,-.038,-.046],[.987,.068,.077,-.011,-.064]],13,.093);
    section([[.699,.058,.087,-.033,-.144],[.786,.091,.089,-.046,-.158],
      [.867,.068,.059,-.058,-.161]],10,.112);
  }
}

function giltFrame(k: France,f: Face,x:number,y:number,z:number,s:number) {
  const {m,panel}=k;
  panel(m.recess,f,x,y,z,1.152*s,1.706*s,.061);
  for (const sign of [-1,1]) {
    panel(m.brass,f,x+.558*s*sign,y,z+.043,.088*s,1.791*s,.087);
    panel(m.brass,f,x,y+.849*s*sign,z+.047,1.065*s,.093*s,.101);
  }
  // Muted blocks of colour suggest the portraits in the back of the
  // room without incorporating photographic reproductions.
  const p=(a:number,b:number,d=.037) => f(x+a*s,y+b*s,z+d);
  m.dark.quad(p(-.311,-.684),p(.274,-.702),p(.174,.276),p(-.177,.319));
  m.oak.quad(p(-.112,.296,.046),p(.098,.3,.046),p(.109,.506,.046),p(-.088,.562,.046));
  m.rose.quad(p(-.182,.324,.05),p(.234,-.07,.05),p(.224,-.17,.05),p(-.18,.213,.05));
}

export function exhibits(k: France) {
  const { m,box }=k;
  arch(k);
  // Stand the art on the pitched slab. A continuous aisle remains
  // between the plinths, through the arch and around the corner.
  const slope=1.2/35.4;
  for (const [x,z,variant,heading] of [
    [14.33,-20.371,0,-.427], [9.341,-16.861,1,-2.681], [6.47,-21.08,2,-.392],
    [-1.487,-20.626,1,-1.137],
  ]) bust(k,x,z,level(x),heading,variant);
  const wallY=level(11.61);
  box(m.teal,11.614,wallY+1.593,-23.015,15.031,3.725,.085);
  for (const [x,w] of [[7.331,.92],[10.64,1.041],[15.118,1.274]]) {
    giltFrame(k,south,x,wallY+1.901+(x-11.61)*slope,-22.935,w);
  }
  const returnFace=localFace(-3.598,-21.031,-Math.PI/2);
  box(m.rose,-3.598,level(-3.598)+1.667,-21.031,.151,3.363,3.926);
  giltFrame(k,returnFace,0,level(-3.598)+1.701,.109,1.526);
  // Additional study cases beside the lower turns, not an inventory of
  // the works on display. Cases are dimensioned to the walking surface.
  bust(k,-22.216,23.916,firstRamp+2.4,2.398,2);
  bust(k,25.711,24.427,firstRamp+1.2+lapRise,2.177,0);
  bust(k,-22.111,-20.185,firstRamp+3.6,-.828,1);
}
