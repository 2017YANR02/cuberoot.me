import * as THREE from 'three';
import { localFace, onFace, panel, ribbon, type Face } from './space-shanghai-block';
import { segment } from './space-bund-telegraph-craft';
import { deckY, signs, type Terrace } from './space-shanghai-bund07-terrace-kit';

// Great Northern's glass is a shaded backing. Fit the blades into the
// reveal, between that backing and the black meeting rail already there.
function blinds(k:Terrace,f:Face,width:number,b:number,t:number,tilt:number,lit:boolean) {
  const {m,g}=k;
  const n=Math.round((t-b)/.047);
  const h=(t-b)/n;
  for(const s of signs){
    const u=s*(width/2+.029)/2;
    const span=width/2-.034;
    for(let i=0;i<n;i++){
      const slat=new THREE.BoxGeometry(span,.005,.043);
      slat.rotateX(tilt).translate(u,b+(i+.5)*h,.022);
      onFace(g,f,slat,lit&&i%6!==2?m.warm:m.cedar);
    }
    for(const d of signs)panel(g,f,[.007,t-b,.004],[u+d*span*.312,(b+t)/2,.04],m.cedar);
    for(const y of [b,t])panel(g,f,[span,.022,.051],[u,y,.025],m.iron);
  }
}

function hoods(k:Terrace) {
  const {g,m}=k;
  const spring=22.02-deckY;
  for(let i=-2;i<=2;i++){
    const x=i*2.983, w=i?1.168:1.291;
    const sash=localFace(x,-3.3265,0);
    blinds(k,sash,w-.097,21.044-deckY,21.979-deckY,.783+.126*i,i!==1);
    for(const s of signs) {
      panel(g,sash,[.033,.968,.048],[s*(w/2-.036),.959,.022],m.iron);
      panel(g,sash,[.019,.116,.028],[.059*s,.931,.041],m.zinc);
      panel(g,sash,[.015,.091,.018],[.059*s,.925,.059],m.iron);
    }
    if(!i)continue;
    // Wrap the exposed lip of each original fourteen-segment barrel hood.
    const curve=(span:number,h:number,z:number)=>{
      const y=segment(span,spring+h,h+.016);
      return Array.from({length:15},(_,j)=>{
        const u=(j/14-.5)*span;
        return sash(u,y(u),z);
      });
    };
    const outer=curve(w+.263,.632,.092);
    ribbon(g,outer,curve(w+.212,.602,.092),m.verdigris);
    ribbon(g,curve(w+.263,.632,.057),outer,m.verdigris);
    for(const s of signs){
      panel(g,sash,[.061,.091,.081],[s*(w+.239)/2,spring-.039,.055],m.verdigris);
      panel(g,sash,[.034,.249,.029],[s*(w+.149)/2,spring-.179,-.121],m.verdigris);
    }
  }
}

function corner(k:Terrace,s:number){
  const {g,m,edge,tube}=k;
  // Each inner cheek of the drum has one full casement facing the deck.
  const side=localFace(s*edge,-2.483,s*Math.PI*.5);
  const pane:Face=(x,y,z=0)=>side(x,y,z-.261);
  blinds(k,pane,.965,20.866-deckY,22.107-deckY,.767,s<0);
  for(const sign of signs){
    panel(g,pane,[.019,.116,.044],[.061*sign,.843,.071],m.zinc);
    panel(g,pane,[.015,.101,.023],[.061*sign,.839,.102],m.iron);
  }
  // Drainpipe from the overhanging cornice to the roof, with three collars.
  const drain=(z:number)=>side(s*z,0,.085);
  const [px,,pz]=drain(.849);
  const vertical=(y:number,out=0)=>[px-s*out,y,pz] as [number,number,number];
  tube([vertical(-.003),vertical(1.523),vertical(1.638,.018),vertical(1.757,.071),
    vertical(1.866,.09),vertical(2.32,.09)],.039,m.zinc,36,10);
  for(const y of [.086,.418,1.515]) {
    g.add(new THREE.CylinderGeometry(.046,.046,.033,12),m.iron,vertical(y));
    g.box([.073,.032,.032],[px+s*.066,y,pz],m.zinc);
  }
  const [cx,,cz]=drain(.968);
  tube([[cx,-.003,cz],[cx,.72,cz],[cx,1.742,cz],[cx,1.838,cz-.088],
    [cx,1.868,cz-.396],[cx,1.831,cz-1.453],[cx,1.864,cz-1.839],
    [cx+s*.094,1.923,cz-1.94]],.012,m.iron,32);
  for(const dz of [-.804,0,.719]){
    panel(g,side,[.024,.081,.134],[s*dz,1.858,.053],m.zinc);
  }
  // The original circle guard terminates just short of both clipped drums.
  // Return the corner bars to the drum, leaving the view between them open.
  const post=(u:number,y:number)=>[s*(6.969+(edge-6.969)*u),y,-.462-.956*u] as [number,number,number];
  for(const y of [.681,1.136])g.beam(post(0,y),post(1,y),.034,m.iron,.042);
  for(let i=0;i<=5;i++){
    const u=i/5;
    g.beam(post(u,i===0?.611:i===5?.663:0),post(u,1.155),i%5?.021:.043,m.iron);
  }
  // Compact floodlight on the coping, pointed back at the zinc eave.
  const bracket=localFace(s*6.702,-.672,s*Math.PI*.5);
  panel(g,bracket,[.207,.021,.162],[0,.64,0],m.iron);
  for(const j of signs){
    panel(g,bracket,[.018,.16,.041],[j*.091,.723,0],m.iron);
    onFace(g,bracket,new THREE.CylinderGeometry(.019,.019,.014,8).rotateZ(Math.PI*.5).translate(j*.105,.793,0),m.zinc);
  }
  const light=(w:number,h:number,d:number,z:number,mat:THREE.Material)=>{
    const shape=new THREE.BoxGeometry(w,h,d).translate(0,0,z).rotateX(-.923).rotateY(Math.PI).translate(0,.793,0);
    onFace(g,bracket,shape,mat);
  };
  light(.164,.112,.09,0,m.iron);
  light(.143,.091,.009,.047,m.zinc);
  light(.122,.074,.006,.052,m.glow);
  tube([bracket(.061,.765,-.018),bracket(.129,.668,.048),bracket(.18,.639,-.127),
    [s*7.024,.635,-.758],[s*7.121,.637,-.822],post(.572,.684),post(1,.684)],.009,m.iron,18);
}

function joins(k:Terrace) {
  const {g,m}=k;
  // The board shader already draws the long seams at 154 mm intervals.
  // Only the staggered end grain and paired countersinks are missing.
  for(let i=0;i<18;i++){
    const z=-3.764+(i+.5)*.154;
    for(let x=-6.7+.79*(i%3);x<7.2;x+=2.37){
      if(z<-3.23&&Math.abs(x-2.983*Math.round(x/2.983))<.763)continue;
      if(z> -1.25&&Math.abs(Math.abs(x)-2.214)<.267)continue;
      g.add(new THREE.PlaneGeometry(.005,.152).rotateX(-Math.PI/2),m.shade,[x,.0018,z]);
      for(const dx of signs)for(const dz of signs) {
        g.add(new THREE.CircleGeometry(.0051,6).rotateX(-Math.PI/2),m.zinc,[x+dx*.036,.0021,z+dz*.039]);
      }
    }
  }
}

export function terraceFittings(k:Terrace){
  hoods(k);
  for(const s of signs)corner(k,s);
  joins(k);
}
