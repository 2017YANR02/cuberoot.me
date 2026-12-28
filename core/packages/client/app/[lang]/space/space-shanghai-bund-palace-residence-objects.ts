import * as THREE from 'three';
import type { Plan } from './space-shanghai-block';
import { both, clear, pi } from './space-shanghai-bund-palace-residence-plan';
import { type House, type Mat, row, soft } from './space-shanghai-bund-palace-residence-kit';

export function taskLight(k:House,x:number,z:number,r=.064,height=clear) {
  const {m,post,pool}=k;
  post(m.steel,x,z,height-.026,height+.001,r,r,8);
  post(m.wick,x,z,height-.032,height-.025,r*.699,r*.698,8);
  pool(x,height-.058,z);
}

// Pressed metal pendants over the pear-shaped table. The inside is a pale
// reflector, not a second glowing cylinder casting through the shade.
export function pendant(k:House,x:number,z:number,bottom:number,r:number,ceiling=clear) {
  const {post,turn,pool,m}=k;
  post(m.iron,x,z,ceiling-.035,ceiling+.01,.076,.076,10);
  post(m.dark,x,z,bottom+r*.56,ceiling-.031,.009,.009,6);
  post(m.iron,x,z,bottom+r*.51,bottom+r*.765,.061,.052,10);
  turn(m.iron,x,z,[[r,bottom],[r*.955,bottom+r*.177],[r*.754,bottom+r*.361],
    [r*.447,bottom+r*.517],[r*.15,bottom+r*.555]],16);
  turn(m.ash,x,z,[[r*.16,bottom+r*.491],[r*.694,bottom+r*.317],[r*.965,bottom+.004]],16);
  post(m.lamp,x,z,bottom+.035,bottom+.057,r*.863,r*.823,16);
  post(m.wick,x,z,bottom-.018,bottom+.068,.046,.054,8);
  pool(x,bottom-.053,z);
}

// Distinctive red barrel stools. The recessed handle and steel pull face
// the aisle. The lower ring is the foot rest.
export function barrel(k:House,x:number,z:number,heading:number) {
  const {m,post,place,turn,box}=k;
  place(x,z,heading,()=>{
    turn(m.red,0,0,[[.226,.009],[.241,.037],[.239,.114],[.209,.143],
      [.174,.498],[.182,.548],[.165,.57]],16);
    post(m.dark,0,0,.003,.026,.221,.226,14);
    post(m.teak,0,0,.568,.591,.159,.166,16);
    post(m.iron,0,0,.59,.617,.164,.149,16);
    box(m.dark,0,.473,.178,.133,.035,.014);
    box(m.steel,0,.49,.189,.14,.012,.019);
    for(const s of both)box(m.steel,s*.065,.477,.187,.011,.027,.016);
  });
}

export function loungeChair(k:House,x:number,z:number,angle:number) {
  const {m,place,beam,round,box,add}=k;
  place(x,z,angle,()=>{
    // Narrow laminated timber lends the side frame the same curved shape
    // as the continuous runner visible from the rear in the hotel archive.
    const side:Plan=[[-.278,.038],[.267,.038],[.32,.058],[.34,.124],
      [.224,.527],[.186,.557],[-.158,.559],[-.291,.491],[-.34,.151],[-.324,.071],[-.278,.038]];
    for(const s of both) {
      const u=s*.34;
      for(let j=0;j<side.length-1;++j) {
        const [p,y]=side[j], [q,h]=side[j+1];
        beam(m.oak,[u,y,p],[u,h,q],.041,.047);
      }
    }
    for(const z of [-.267,.204])box(m.oak,0,.039,z,.641,.038,.046);
    box(m.iron,0,.27,.035,.693,.054,.495);
    const backing=new THREE.CylinderGeometry(.361,.326,.383,16,1,true,pi/2,pi)
      .scale(1,1,.935);
    add(m.iron,backing,0,.491,-.004);
    // Thin cane cross bands follow the shell, leaving the top of the
    // cream leather cushion exposed rather than filling the arm opening.
    for(const height of [.357,.459,.561,.651]) {
      const r=.326+(height-.305)*.097;
      const mat=height>.64?m.teak:m.grey;
      add(mat,new THREE.CylinderGeometry(r+.002,r,.013,14,1,true,pi/2,pi).scale(1.019,1,.951),0,height,-.003);
    }
    round(m.leather,0,.373,.062,.622,.158,.548,.063);
    round(m.leather,0,.627,-.21,.596,.417,.155,.071,-.156);
  });
}

export function table(k:House,x:number,z:number,r:number,h:number,pedestal=false) {
  const {m,box,post}=k;
  post(m.ivory,x,z,h-.034,h,r,r,22);
  if(pedestal) {
    post(m.steel,x,z,.024,h-.034,.037,.041,10);
    post(m.steel,x,z,.002,.026,r*.61,r*.49,18);
  } else {
    const a=r*.552;
    for(const s of both) {
      for(const t of both) box(m.steel,x+s*a,h/2-.011,z+t*a,.015,h-.033,.015);
      box(m.steel,x,.013,z+s*a,a*2,.017,.016);
      box(m.steel,x+s*a,.014,z,.016,.017,a*2);
    }
  }
}

export function book(k:House,x:number,y:number,z:number,heading:number,mat:Mat,w=.198,d=.268) {
  const {box,m,place}=k;
  place(x,z,heading,()=>{
    box(mat,0,y+.015,0,w,.03,d);
    box(m.paper,.006,y+.015,0,w-.008,.022,d-.009);
    box(m.ivory,-w*.111,y+.031,-d*.323,w*.497,.0022,.012);
    box(m.ivory,-w*.203,y+.0313,-d*.222,w*.312,.002,.007);
  });
}

export function mug(k:House,x:number,z:number,y:number,mat:Mat) {
  const {m,turn,post,add}=k;
  turn(mat,x,z,[[.032,y],[.041,y+.016],[.044,y+.087],[.037,y+.089],[.036,y+.075]],10);
  post(m.teak,x,z,y+.056,y+.078,.035,.037,10);
  add(mat,new THREE.TorusGeometry(.027,.005,4,7,pi*1.13).rotateZ(-pi*.564),x+.039,y+.047,z);
}

export function sketchbook(k:House,x:number,z:number,y:number,angle:number) {
  const {m,place,box,add}=k;
  place(x,z,angle,()=>{
    box(m.teak,0,y+.005,0,.423,.009,.276);
    for(const s of both) {
      box(m.paper,s*.105,y+.012,0,.205,.008,.265);
      for(const i of row(5)) {
        const w=.114+.039*Math.cos(4*i+s);
        box(i===1?m.red:m.grey,s*.105,y+.017,.078-.014*i,w,.0015,.0029);
      }
    }
    for(const [j,mat] of [m.indigo,m.moss,m.red,m.ochre].entries())
      add(mat,new THREE.CircleGeometry(.021-j*.001,7).rotateX(-pi/2),-.127+.073*j,y+.018,-.059);
  });
}

export function drawers(k:House,x:number,z:number,w:number,lo:number,height:number,n=3) {
  const {box,m}=k;
  box(m.teak,x,lo+height/2,z,w,height,.413);
  const gap=height/n;
  for(const j of row(n)){
    const y=lo+(j+.5)*gap;
    box(m.ash,x,y,z+.215,w-.014,gap-.01,.02);
    box(m.iron,x,y+.026,z+.233,.116,.012,.024);
  }
}

// A simple pressed seat used in the library. Dress only the visible sides.
export function readingChair(k:House,x:number,z:number,a:number) {
  const {m,place,slab,beam,round}=k;
  place(x,z,a,()=>{
    for(const i of both)for(const j of both){
      beam(m.teak,[i*.218,.004,j*.217],[i*.175,.435,j*.17],.03);
    }
    slab(m.oak,soft(0,0,.487,.446,.074,2),.416,.445);
    for(const s of both)beam(m.teak,[s*.169,.428,-.171],[s*.193,.793,-.22],.028);
    round(m.oak,0,.766,-.221,.487,.151,.041,.018,-.14);
  });
}
