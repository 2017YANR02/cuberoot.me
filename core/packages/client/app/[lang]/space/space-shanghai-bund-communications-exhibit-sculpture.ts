import * as THREE from 'three';
import { onFace, type Face } from './space-shanghai-block';
import { at, both, frame } from './space-shanghai-bund-communications-hall-kit';
import { turn, type Mat, type Museum } from './space-shanghai-bund-communications-exhibit-kit';
import { themeWords } from './space-shanghai-bund-communications-exhibit-letters';
import { flower } from './space-shanghai-bund-communications-exhibit-plants';

// Faceted, anonymous figures on a two-level plinth. The bicycles, pole
// and broom are props on the plinth and leave the gallery aisle clear.
function worker(k:Museum,f:Face,index:number) {
  const {g,box,round,m}=k;
  const coat=[m.blue,m.grey,m.sage,m.steel,m.navy,m.azure,m.blue][index];
  const trousers=index===1?m.grey:index===6?m.blue:m.navy;
  const head=index===1?m.white:index===5?m.azure:m.shadow;
  const stride=.036*Math.sin(1.42*index);
  const lean=.021*Math.cos(index*1.98);
  const beam=(u:number,y:number,d:number,v:number,h:number,z:number,r:number,mat:Mat)=>
    g.beam(at(f,u,y,d),at(f,v,h,z),r,mat,r,true);
  for(const s of both) {
    const toe=.049*s+s*Math.abs(stride),knee=.052*s,step=s*stride;
    beam(toe,.055,step,knee,.231,.51*step-.021,.069,trousers);
    beam(knee,.231,.51*step-.021,.043*s,.443,0,.086,trousers);
    box(f,toe,.001,step-.013,.069,.052,.121,m.shadow);
    const x=lean+s*.091,elbow=(.122+.022*Math.sin(index))*s;
    beam(x,.635,.015,elbow,.535,-.008,.061,coat);
    let end=s*.111,y=.416,d=-.044;
    if(index===2 || index===3 || index===6) {
      if(s<0) { end=-.031; y=.534; d=-.106; }
      if(s>0 && index===6) { end=.066; y=.454; d=-.099; }
    }
    if(index===4 && s<0) { end=-.037; y=.555; d=-.066; }
    beam(elbow,.535,-.008,end,y,d,.058,coat);
    onFace(g,f,new THREE.IcosahedronGeometry(.032,0).scale(.82,1.19,.82).translate(end,y-.012,-d),m.maple);
  }
  onFace(g,f,new THREE.CylinderGeometry(.107,.091,.246,7).scale(.924,1,.551)
    .rotateZ(-lean*2.3).translate(lean*.5,.534,0),coat);
  round(f,lean,.633,0,.028,.087,m.maple,.03,7);
  onFace(g,f,new THREE.IcosahedronGeometry(.062,0).scale(.878,1.193,.942).translate(lean,.727,.005),m.maple);
  onFace(g,f,new THREE.IcosahedronGeometry(.061,0).scale(.932,.669,1.061).translate(lean,.765,-.002),head);
  if(index===1 || index===5)round(f,lean,.75,-.016,.063,.012,head,.059,9);
  beam(lean-.046,.655,-.03,lean,.591,-.063,.012,m.white);
  beam(lean+.046,.655,-.03,lean,.591,-.063,.012,m.white);
  box(f,lean+.046,.579,-.053,.022,.016,.005,m.gold);
  if(index===3) {
    beam(-.102,.916,-.108,.041,.045,-.107,.018,m.zinc);
    box(f,-.104,.898,-.108,.043,.031,.05,m.steel);
  }
  if(index===6) {
    beam(-.055,.558,-.112,.229,.106,-.101,.013,m.oak);
    for(let j=-2;j<=2;j++)beam(.211+j*.002,.147,-.104,.289+j*.029,.007,-.098,.018,m.maple);
  }
}

function scooter(k:Museum,f:Face) {
  const {g,m,box,ring}=k;
  for(const s of both) {
    const x=.213*s;
    onFace(g,f,new THREE.TorusGeometry(.086,.017,4,15).translate(x,.109,0),m.shadow);
    ring(f,x,.109,-.007,.068,.012,m.zinc,14);
    for(let j=0;j<7;j++) {
      const a=j*Math.PI*2/7;
      g.beam(f(x,.109),f(x+.067*Math.sin(a),.109+.067*Math.cos(a)),.004,m.steel);
    }
    g.beam(f(x,.109),f(x*.764,.173),.017,m.steel);
  }
  box(f,0,.137,0,.344,.047,.105,m.sage);
  g.beam(f(.213,.109),f(.132,.404),.024,m.steel);
  g.beam(f(.101,.398),f(.182,.398),.026,m.shadow);
  g.beam(f(-.093,.154),f(-.131,.28),.04,m.steel);
  box(f,-.119,.262,0,.113,.034,.118,m.shadow);
  box(f,-.218,.231,0,.163,.122,.158,m.azure);
  box(f,-.218,.347,0,.173,.019,.165,m.navy);
}

export function sculpture(k:Museum) {
  const {entry,box,m}=k;
  const f=frame(entry,6.631,turn-.008);
  box(f,0,.002,-.052,4.771,2.667,.101,m.orange);
  themeWords(k,frame(f,0,-.112));
  box(f,0,.053,-.514,4.534,.316,.814,m.grey);
  box(f,0,.348,-.536,4.61,.043,.883,m.white);
  box(f,0,.381,-.514,2.629,.233,.796,m.grey);
  box(f,0,.606,-.527,2.683,.043,.814,m.steel);
  box(f,0,.641,-.363,2.442,.083,.382,m.shadow);
  box(f,.733,.647,-.875,.132,.189,.024,m.pale);
  for(let i=0;i<7;i++) {
    const x=(i-3)*.333,scale=[.952,1.09,.975,1.062,.934,1.016,.929][i];
    const z=i===0 || i===6?-.646:-.367;
    worker(k,(u,y,t=0)=>f(x+u*scale,(z<-.6?.649:.724)+y*scale,t*scale-z),i);
  }
  const bike=frame(f,-.388,-.742);
  scooter(k,(u,y,t=0)=>bike(u,y+.649,t));
  for(let i=-5;i<=5;i++)flower(k,f,.365*i,-1.098,.715,i);
}
