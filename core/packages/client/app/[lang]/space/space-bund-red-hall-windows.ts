import * as THREE from 'three';
import { onFace, type Face, type Point } from './space-shanghai-block';
import { arc, at, both, each, lightOpening, rect, type Mat, type Studio } from './space-bund-red-hall-craft';

type Opening = {
  x:number; bottom:number; top:number; w:number; rise?:number; paint?:Mat;
  kind?:'keystone'|'hood'|'shutter'|'round'|'door'|'portal'|'hall'|'sash'|'framed'|'basement';
};
const hole=(a:Opening)=>lightOpening(a.x,a.bottom,a.top,a.w,a.rise);

// Full depth wall perforations. One extruded fascia per masonry plane,
// with real soffits, sash bars, sills and glazed fanlights set behind.
export function windowWall(yard:Studio,f:Face,outline:Point[],openings:Opening[],mat:Mat,back=-.233) {
  const {m,skin,box,rod,ring,arch}=yard;
  skin(f,outline,back,0,mat,openings.map(hole));
  for(const [i,a] of openings.entries()) {
    const {x,w,bottom,top,rise=0,kind}=a;
    const facade=at(f,x),h=top-bottom,spring=top-rise,z=back+.049;
    const stone=kind==='hood'||kind==='shutter'||kind==='keystone'||kind==='round';
    const door=kind==='door'||kind==='portal', shutters=kind==='shutter'||kind==='round';
    const light=a.paint??m.window[(i+Math.round(3*x)+Math.round(7*bottom)+533)%4];
    const frame=stone||kind==='hall'||door ? m.frame : m.rail;
    const fill=hole({...a,x:0});
    const glass=new THREE.ShapeGeometry(new THREE.Shape(fill.map(([u,v])=>new THREE.Vector2(u,v))));
    onFace(yard.g,facade,glass.translate(0,0,back+.013),light);
    // Timbers meet a curved fanlight without clipping its intrados.
    const n=kind==='hood'?3:door?2:kind==='sash'?w>1.51?4:2:w>1.54?3:2;
    const rail=kind==='sash'?.044:door?.091:.055;
    for (const j of each(n+1)) {
      const dx=(w-rail)*(j/n-.5);
      const upper=j===0||j===n||stone?spring:door?spring:spring+rise*Math.sqrt(Math.max(0,1-(dx/(w*.5))**2));
      box(facade,dx,(upper+bottom)*.5,z,rail,upper-bottom,.082,frame);
    }
    box(facade,0,bottom+.042,z+.004,w,.084,.092,frame);
    const transom=rise>.32?spring:top-h*.229;
    box(facade,0,transom,z+.012,w,door?.122:.065,.082,frame);
    if (!rise) box(facade,0,top-.035,z,w,.07,.084,frame);
    else arch(facade,0,spring,back+.019,w*.5-.06,rise-.06,.06,.083,frame,rise>.4?14:8);
    if(kind==='basement') continue;
    const upper=stone?spring:transom;
    if(kind==='sash') {
      box(facade,0,bottom+.175*h,z+.009,w,.035,.066,frame);
      box(facade,0,bottom-.039,.017,w+.123,.082,.166,m.ochre);
    }
    if(door||kind==='hall') {
      const q=door?.669:.447;
      box(facade,0,bottom+q/2,z+.025,w-.084,q,.072,frame);
      for(const side of both) {
        const u=side*w*.244;
        box(facade,u,bottom+q*.479,z+.078,w*.403,q*.604,.048,m.oak);
        box(facade,u,bottom+q*.479,z+.116,w*.364,q*.453,.032,m.frame);
        if(kind==='door'){
          box(facade,side*.112,bottom+1.273,z+.189,.042,.498,.048,m.brass);
          for(const y of [1.06,1.476])box(facade,side*.112,bottom+y,z+.119,.044,.043,.156,m.brass);
        }
      }
      for(const y of [q+.034,(transom-bottom+q)*.5])box(facade,0,bottom+y,z+.026,w,.049,.068,frame);
      if(rise>.29) for(const j of [-2,-1,0,1,2]) {
        const angle=j*Math.PI/7;
        rod(facade,[0,transom,z+.044],[Math.sin(angle)*w*.495,transom+rise*Math.cos(angle),z+.044],.036,frame);
      }
    }
    if(shutters) {
      // Tilt the blades into the reveal and leave a small gap at each
      // jamb so the glazing remains visible behind the timber shutters.
      const to=kind==='round'?transom-.034:upper-.029;
      for(const s of both){
        const dx=s*w*.248;
        const n=Math.max(5,Math.floor((to-bottom)/.137));
        box(facade,dx,(to+bottom)/2,z+.031,w*.435,to-bottom,.026,m.frame);
        for(let j=0;j<n;j++) {
          const y=bottom+(j+.5)*(to-bottom)/n;
          const blade=new THREE.BoxGeometry(w*.399,.091,.027).rotateX(-.33);
          onFace(yard.g,facade,blade.translate(dx,y,z+.058),m.oak);
        }
        for(const y of [bottom+.079,to-.059])box(facade,dx,y,z+.069,w*.438,.053,.044,m.frame);
      }
      if(kind==='round')ring(facade,0,transom+(top-transom)*.469,z+.051,.231,.036,m.frame,18);
    }
    if(kind==='framed') {
      for(const s of both)box(facade,s*(w/2+.053),bottom+h/2,.065,.107,h+.158,.163,m.carve);
      for(const y of [bottom-.069,top+.069])box(facade,0,y,.056,w+.329,.135,.233,m.light);
    }
    if(!stone)continue;
    box(facade,0,bottom-.083,.045,w+.197,.162,.261,m.carve);
    box(facade,0,bottom-.028,.084,w+.276,.063,.263,m.light);
    const radius=w/2;
    // Rolled brick lintel, radiating stone keys and alternating quoins.
    arch(facade,0,spring,.009,radius,rise,.211,.059,m.red);
    const courses=kind==='hood'?7:5;
    for(const j of each(courses)) {
      const inset=.012,a=Math.PI*j/courses,b=Math.PI*(j+1)/courses;
      arch(facade,0,spring,.044,radius-.017,rise-.017,j===Math.floor(courses/2)?.321:.228,.093,
        j%2===1||j===Math.floor(courses/2)?m.carve:m.brick,3,a+inset,b-inset);
    }
    skin(facade,[[-.079,top-.034],[.079,top-.034],[.156,top+.325],[-.156,top+.325]],.085,.181,m.light);
    if(kind==='round'||kind==='keystone') {
      const count=Math.floor((spring-bottom)/.461);
      for(const s of both)for(const j of each(count)) {
        const height=(spring-bottom)/count;
        const width=j%2?.189:.245;
        box(facade,s*(radius+width/2),bottom+height*(j+.5),.044,width,height-.011,.111,j%2?m.red:m.carve);
      }
    }
    if(kind==='hood') {
      arch(facade,0,spring+.049,.009,radius+.263,rise+.258,.111,.162,m.red);
      arch(facade,0,spring+.049,.093,radius+.374,rise+.368,.042,.137,m.ochre);
      for(const s of both) {
        const u=s*(radius+.183);
        box(facade,u,spring+.029,.066,.427,.104,.23,m.carve);
        box(facade,u,spring-.061,.041,.334,.076,.199,m.red);
        box(facade,u,top+.392,.079,.397,.204,.149,m.red);
      }
      box(facade,0,top+.589,.077,w+1.24,.09,.186,m.ochre);
    }
    if(kind==='shutter') {
      for(const j of each(5))box(facade,(j-2)*.224,bottom-.212,.041,.116,.16,.174,m.red);
      arch(facade,0,spring+.051,.021,radius+.187,rise+.241,.104,.134,m.red);
    }
  }
}

// A half-round ovolo moulding frames every arch in the two-storey gallery.
export function roundMould(yard:Studio,f:Face,x:number,y:number,z:number,rx:number,ry:number,r:number,mat:Mat) {
  const path=new THREE.CatmullRomCurve3(arc(x,y,rx,ry).map(([u,h])=>new THREE.Vector3(u,h,z)));
  onFace(yard.g,f,new THREE.TubeGeometry(path,14,r,5,false),mat);
}

// Stop the narrow rustication bands at both window reveals. Running a
// string across every opening would turn the sill into a row of bars.
export function bedJoints(yard:Studio,f:Face,w:number,openings:Opening[]) {
  for(const j of each(9)) {
    const y=.438+.599*j;
    let start=-w/2;
    const segment=(end:number)=>{
      if(end>start)yard.box(f,(start+end)/2,y,.029,end-start,.031,.089,yard.m.ochre);
    };
    for(const a of openings) {
      if(y<a.bottom||y>a.top)continue;
      segment(a.x-a.w/2);
      start=a.x+a.w/2;
    }
    segment(w/2);
  }
}

export function perimeter(yard:Studio) {
  const {m,box,gutter}=yard;
  for(const side of both) {
    const f=(x:number,y:number,v=0):[number,number,number]=>[side*(18.9+v),y,-side*x];
    const holes:Opening[]=[];
    for(const i of each(6)) {
      const x=(i-2.5)*3.174;
      holes.push(
        {x,bottom:1.369,top:4.068,w:1.135,kind:'basement',paint:m.window[0]},
        {x,bottom:6.52,top:9.175,w:1.361,rise:.213,kind:'round',paint:m.window[3]},
        {x,bottom:11.342,top:14.064,w:1.438,rise:.703,kind:'hood',paint:m.window[i%4]},
        {x,bottom:16.034,top:17.998,w:1.389,rise:.221,kind:'shutter',paint:m.window[1]},
      );
    }
    windowWall(yard,f,rect(0,-.417,5.325,23.6),holes.filter(h=>h.kind==='basement'),m.white);
    windowWall(yard,f,rect(0,5.325,19.664,23.6),holes.filter(h=>h.kind!=='basement'),m.brick);
    for(const j of each(7)){
      const x=(j-3)*3.174;
      box(f,x,7.854,.027,.874,4.947,.116,m.red);
      for(const k of each(10))box(f,x,5.598+k*.459,.101,.867,.417,.061,m.red);
      box(f,x,10.992,.06,.883,1.217,.122,m.red);
      box(f,x,11.615,.083,.963,.109,.193,m.ochre);
      box(f,x,17.064,.049,.593,2.943,.117,m.red);
      for(const [y,w,h] of [[18.197,.671,.138],[18.37,.902,.209],[18.529,.94,.081]]) {
        box(f,x,y,.118,w,h,.201,m.carve);
      }
    }
    for(const s of both) {
      gutter(f,s*10.293,-.39,19.588,.244);
      box(f,s*11.239,12.199,.049,1.083,13.738,.144,m.red);
    }
    bedJoints(yard,f,23.592,holes.filter(h=>h.kind==='basement'));
    for(const j of each(6))box(f,(j-2.5)*3.174,5.114,.136,.335,.117,.139,m.gutter);
  }
}
