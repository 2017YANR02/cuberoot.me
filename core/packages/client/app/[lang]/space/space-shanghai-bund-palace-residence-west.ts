import * as THREE from 'three';
import { both, clear, pi } from './space-shanghai-bund-palace-residence-plan';
import { soft, type House, type Mat } from './space-shanghai-bund-palace-residence-kit';
import { barrel, book, drawers, loungeChair, mug, pendant, readingChair, sketchbook, taskLight } from './space-shanghai-bund-palace-residence-objects';

function books(k:House,start:number,w:number,tier:number,seed:number) {
  const {m,box}=k;
  const stock=[m.indigo,m.grey,m.paper,m.teak,m.ochre,m.dark,m.moss,m.red,m.steel,m.ivory];
  // Keep the shelf books light. The exposed spine, not an invisible row
  // of six-sided boxes, carries the binding bands.
  const groups=new Map<Mat, number[]>();
  function sheet(mat:Mat,x:number,y:number,z:number,u:number,h:number,skew=0) {
    if(!groups.has(mat))groups.set(mat,[]);
    groups.get(mat)!.push(x,y,z,x+u,y,z,x+u+skew,y+h,z,
      x+u+skew,y+h,z,x+skew,y+h,z,x,y,z);
  }
  const y=.203+tier*.392;
  let offset=.066;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;offset<w-.112;i++){
    const size=.031+.047*random(),h=.194+.155*random();
    const x=start+offset,d=.311-.024*random();
    const skew=i%11===10?.026:0;
    const mat=stock[Math.floor(random()*stock.length)];
    sheet(mat,x,y,d,size,h,skew);
    if(i%3!==2)sheet(i%5?m.ivory:m.brass,x+.004+skew*.7,y+.69*h,d+.0018,size-.008,.008);
    offset+=size+.002+skew;
    if(i===4&&tier%3===2)offset+=.076;
  }
  box(m.teak,start+w/2,y+.117,.174,w-.083,.231,.219);
  for(const [mat,vertices] of groups) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));
    g.computeVertexNormals();
    k.add(mat,g);
  }
}

function stack(k:House,length:number,bays:number,seed:number) {
  const {m,box}=k;
  const w=length/bays;
  box(m.oak,0,1.504,.042,length,3.012,.085);
  box(m.teak,0,.081,.167,length,.156,.289);
  for(let j=0;j<=bays;j++)box(m.oak,-length/2+j*w,1.534,.179,.045,2.803,.351);
  for(let j=0;j<=7;j++)box(m.ivory,0,.187+j*.392,.193,length,.035,.378);
  for(let i=0;i<bays;i++)for(let j=0;j<7;j++) {
    const start=-length/2+i*w;
    if((j===3&&i%2===1)||(j===1&&i%3===0)) {
      for(let s=0;s<3;s++) {
        const x=start+.23+(w-.46)*s*.5;
        const y=.204+j*.392;
        box(s%2?m.grey:m.paper,x,y+.099,.194,.307,.193,.265);
        box(m.iron,x,y+.144,.334,.122,.051,.019);
        box(m.ash,x,y+.144,.346,.102,.023,.007);
      }
    }else if(j<5||i%2===1) books(k,start,w,j,seed+120*i+j*142);
    else {
      for(let n=0;n<4;n++)book(k,start+w*.34,.205+j*.392+.032*n,.224,.029*n,[m.indigo,m.red,m.dark,m.ash][n],.258,.216);
    }
  }
}

export function library(k:House) {
  const {m,fill,place,box,slab,post}=k;
  // Sightline runs from the west reading table to the three glazed faces
  // of the octagonal bay. Storage south of the lobby is not a public room.
  fill(m.ash,69.911,70.076,-.01,clear,-6.918,-.394);
  place(70.084,-3.739,-pi/2,()=>stack(k,5.994,5,1245));
  place(76.562,-4.124,pi/2,()=>stack(k,7.587,6,4567));
  place(73.476,-9.802,0,()=>stack(k,5.825,5,7821));
  // Central six-per-side reading table shown in the brochure plan.
  const x=73.292,z=-4.586;
  slab(m.teak,soft(x,z,1.718,5.891,.105,3),.681,.752);
  slab(m.oak,soft(x,z,1.727,5.908,.105,3),.752,.772);
  for(const s of both)for(const t of [-2.509,0,2.509])box(m.teak,x+s*.666,.343,z+t,.109,.685,.108);
  for(let i=0;i<6;i++){
    for(const s of both)readingChair(k,x+s*1.159,z-2.356+i*.952,s*pi/2);
    if(i%2===0) {
      book(k,x-.431,.773,z-2.329+i*.952,.218-i*.07,i===2?m.indigo:m.red);
      mug(k,x+.682,z-2.149+i*.962,.774,i===2?m.teak:m.ivory);
    } else sketchbook(k,x+.425,z-2.381+i*.962,.773,pi*.5);
  }
  for(const dz of [-1.942,0,1.942]){
    pendant(k,x,z+dz,2.253,.315);
    post(m.brass,x,z+dz,.772,.801,.112,.123,12);
    post(m.iron,x,z+dz,.794,1.122,.017,.014,8);
    post(m.lamp,x,z+dz,1.076,1.26,.204,.126,12);
    k.pool(x,1.068,z+dz);
  }
  loungeChair(k,73.648,1.118,pi-.134);
  taskLight(k,73.649,.689);
  for(const x of [71.13,75.432])for(const z of [-1.402,-4.704,-7.594])taskLight(k,x,z,.058);
  // Mark the opening with a pair of shallow oak jambs facing the gallery.
  for(const z of [-9.775,-6.913]) {
    box(m.oak,70.129,1.596,z,.223,3.199,.156);
    box(m.brass,70.008,1.663,z,.024,.818,.074);
  }
}

export function communalStudio(k:House) {
  const {m,box,fill,post,beam,slab,place}=k;
  const x=35.4;
  for(const s of both){
    const edge=x+s*4.683;
    fill(m.concrete,edge-.113,edge+.113,.001,clear+.008,-7.144,-.323);
    box(m.teak,x+s*2.914,1.669,-7.12,3.578,3.341,.126);
    box(m.frosted,x+s*2.914,1.876,-7.217,3.311,2.584,.084);
    box(m.frosted,x+s*2.914,1.878,-7.043,3.306,2.581,.079);
    box(m.steel,x+s*1.152,1.498,-7.102,.054,2.988,.213);
    box(m.glass,x+s*1.792,1.377,-6.986,1.123,2.753,.019);
    box(m.iron,x+s*1.268,1.071,-6.957,.033,.394,.042);
    box(m.oak,x+s*2.988,.312,-7.201,3.443,.548,.066);
  }
  box(m.ash,x,3.211,-7.108,9.41,.766,.177);
  box(m.iron,x,2.787,-7.101,2.237,.128,.242);
  for(let i=-2;i<=2;i++) {
    box(m.iron,x+i*.433,3.227,-7.202,.321,.142,.028);
    for(const a of both)box(m.grey,x+i*.433,3.227+a*.03,-7.221,.276,.011,.012);
  }
  // Communal cutting table, artist storage and printed studies.
  slab(m.oak,soft(x,-3.656,5.861,1.489,.116),.732,.823);
  slab(m.grey,soft(x,-3.656,5.711,1.343,.061),.821,.837);
  for(const s of both)for(const t of both)box(m.iron,x+s*2.603,.367,-3.656+t*.572,.084,.735,.088);
  for(const u of [-2.29,-.752,.744,2.284]) {
    pendant(k,x+u,-3.656,2.386,.352);
    barrel(k,x+u,-2.666,.055+u*.059);
    if(Math.abs(u)>1)barrel(k,x+u,-4.687,pi-.029*u);
    sketchbook(k,x+u,-3.514,.839,u*.237);
  }
  for(const s of both) {
    const x1=x+s*4.252;
    place(x1,-4.334,s*pi/2,()=>{
      drawers(k,0,0,1.151,.028,.759,4);
      drawers(k,1.164,0,1.151,.028,.759,4);
      box(m.oak,.581,.833,.058,2.362,.092,.677);
      box(m.teak,.584,1.676,-.231,2.355,.079,.403);
      for(let i=0;i<6;i++) {
        const t=-.331+.363*i;
        box([m.indigo,m.ochre,m.paper][i%3],t,1.848,-.268,.303,.267,.236);
        box(m.ash,t,1.854,-.141,.156,.051,.026);
      }
    });
  }
  const jars=[m.ochre,m.red,m.indigo,m.moss,m.teak];
  for(let i=0;i<jars.length;i++){
    const u=x-1.847+.177*i;
    post(jars[i],u,-4.064,.837,.971,.054,.061,9);
    post(m.iron,u,-4.064,.969,.981,.063,.061,9);
  }
  box(m.moss,x+1.673,.841,-3.846,.853,.009,.513);
  box(m.steel,x+1.666,.852,-3.944,.679,.013,.046);
  for(const s of both)beam(m.ochre,[x+1.711,.856,-3.748],[x+1.973,.856,-3.748+s*.083],.012);
  // A small letter tray and an open computer refer to the working tables
  // on pp. 26-27. The color studies on both are our own.
  place(x-.601,-4.049,-.051,()=>{
    box(m.teak,0,.854,0,.589,.034,.281);
    for(const s of both)box(m.oak,0,.874,s*.141,.588,.027,.012);
    for(let j=0;j<4;++j)for(let i=0;i<12;++i){
      const u=(i-5.5)*.048,d=(j-1.5)*.067;
      const height=.02+.008*((7*i+j)%3);
      box(jars[(i*3+j)%5],u,.869+height/2,d,.045,height,.061);
      box(m.paper,u+.007,.871+height,d+.01,.023,.004,.018);
    }
  });
  place(x+.481,-4.002,.199,()=>{
    box(m.steel,0,.847,0,.373,.019,.243);
    box(m.iron,0,.858,.036,.344,.006,.14);
    for(let j=0;j<4;++j)box(m.grey,0,.862,.012+j*.024,.305,.004,.014);
    box(m.grey,0,.857,-.071,.107,.004,.063);
    const tilt=.203;
    const lid=(mat:THREE.Material,w:number,h:number,t:number,y:number,d:number)=>{
      k.add(mat,new THREE.BoxGeometry(w,h,t).rotateX(tilt),0,.856+y,.111+Math.tan(tilt)*y+d);
    };
    lid(m.steel,.376,.247,.013,.12,0);
    lid(m.dark,.347,.219,.006,.123,-.009);
    lid(m.indigo,.326,.197,.004,.123,-.014);
    lid(m.ash,.199,.051,.003,.133,-.017);
    lid(m.ochre,.089,.007,.003,.079,-.017);
    mug(k,.282,-.025,.839,m.ivory);
  });
  // Locally designed abstract print series on the wall outside the bay.
  for(const [i,mat] of [m.indigo,m.ochre,m.red].entries()) {
    const z=-1.24-i*.844;
    box(m.teak,30.862,1.716,z,.063,.994,.772);
    box(m.paper,30.903,1.717,z,.033,.911,.701);
    k.add(mat,new THREE.CircleGeometry(.245,20).rotateY(pi/2),30.923,1.808,z);
    for(let j=0;j<5;j++)box(m.dark,30.929,1.412+.028*j,z,.004,.008,.423);
  }
}
