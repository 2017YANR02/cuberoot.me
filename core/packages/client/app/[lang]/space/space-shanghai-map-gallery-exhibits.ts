import * as THREE from 'three';
import { localFace, onFace, panel, wall, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { cx, east, ed, floors, pi, rect, soffits, surface, tracks, type Kit } from './space-shanghai-map-gallery-kit';

// Static architectural studies of the December 2026 installations. The
// painted surfaces use independent colour studies, no photographs or audio.
function colours({m}:Kit) {
  return [m.berry,m.saffron,m.azure,m.coral,m.cyan,m.mint,m.red,m.indigo];
}

function tag({g,m}:Kit,f:Face,u:number,y:number) {
  panel(g,f,[.191,.142,.021],[u,y,.013],m.ivory);
  for(let i=0;i<3;i++) panel(g,f,[.134-.026*i,.009,.008],[u-.013*i,y+.037-i*.026,.028],m.steel);
}

function seat({g,m}:Kit,f:Face,y:number,w:number,light=false) {
  for(const sign of [-1,1])panel(g,f,[.17,.372,.498],[sign*(w/2-.262),y+.188,0],m.steel);
  panel(g,f,[w,.142,.604],[0,y+.401,0],light?m.ivory:m.slate);
  panel(g,f,[w-.16,.041,.584],[0,y+.319,0],m.dark);
}

function grid(k:Kit,x:number,z:number,y:number,w:number,d:number,n:number) {
  const {g,m}=k;
  g.box([w,.066,d],[x,y-.033,z],m.dark);
  for(let i=0;i<=n;i++)g.box([w-.045,.083,.053],[x,y-.103,z+(i/n-.5)*(d-.093)],m.steel);
  for(const u of [-.383,-.113,.113,.383]) {
    const a=x+w*u;
    tracks(k,y-.141,[a,z-d*.491],[a,z+d*.491],Math.ceil(d/3.8),.187);
  }
}

function groundHall(k:Kit) {
  const {g,m}=k;
  const x=-29.041, y=floors[0], z=3.488;
  grid(k,x,2.72,soffits[0],10.017,28.624,21);
  // A three-bay white tank with an independent, curved four-metre shark.
  const w=1.053,d=2.683,top=y+2.51;
  g.box([2.402,.259,5.667],[x,y+.132,z],m.white);
  g.box([2.301,.147,5.536],[x,top+.068,z],m.ivory);
  wall(g,rect(x-w,z-d,x+w,z+d),y+.25,top,m.fluid);
  for(const s of [-1,1]) {
    for(const i of [-1.5,-.5,.5,1.5]) {
      g.box([.171,2.29,.129],[x+s*w,y+1.38,z+i*d/1.5],m.white);
    }
    g.box([.12,.07,d*2],[x+s*w,top-.058,z],m.silver);
    g.box([.07,.025,d*1.971],[x+s*(w-.147),top-.076,z],m.lamp);
  }
  const fish=(t:number,a:number,r=0):Vec3=>{
    const h=.034+.448*Math.sin(pi*(.015+.96*t))**.64*(1.304-.988*t)+r;
    return [x+.158*Math.sin(6.283*t)+.861*Math.sin(a)*h,y+1.39+.11*t+Math.cos(a)*h,z+2.146-4.223*t];
  };
  surface(g,m.steel,10,22,(u,t)=>fish(t,(u-.5)*pi*1.136));
  surface(g,m.ivory,9,22,(u,t)=>fish(t,pi+(u-.5)*pi*.864));
  for(const s of [-1,1]) {
    g.add(new THREE.IcosahedronGeometry(.047,1),m.dark,fish(.114,s*1.206,.023));
    surface(g,m.midnight,9,1,(u,v)=>fish(.045+.086*u+v*.028,s*(1.56+.59*u),.013));
    for(let i=0;i<5;i++)surface(g,m.indigo,5,1,(u,v)=>fish(.157+i*.018+v*.004+.016*Math.sin(u*pi),
      s*(1.228+u*.92),.009));
    surface(g,m.steel,3,6,(u,v)=>[x+s*(.217+.613*v),y+1.29-.217*v+.071*Math.sin(u*pi),
      z+.763-1.043*v+u*(.563-.528*v)]);
    surface(g,m.steel,3,6,(u,v)=>[x-.071+.021*Math.sin(pi*u),y+1.486+s*v*(s===1?.73:.481),
      z-1.86-.52*v+u*(.312-.302*v)]);
  }
  surface(g,m.steel,2,4,(u,v)=>[x+.05+.058*Math.sin(u*pi),y+1.731+.552*v,z+.416-.392*v+u*(.56-.508*v)]);
  for(const t of [.234,.725]) {
    const [u,v,a]=fish(t,0);
    g.beam([u,v,a],[u,top,a],.012,m.silver);
  }
  // Framed coloured panels, writing ledges and a long wall bench.
  for(let i=0;i<3;i++) {
    const a=x+(i-1)*2.511;
    g.box([2.302,3.675,.101],[a,y+2.534,-11.781],m.dark);
    g.box([2.23,3.602,.03],[a,y+2.534,-11.723],m.indigo);
    for(let j=0;j<10;j++) {
      const v=(j+.5)*pi/5;
      const geo=new THREE.RingGeometry(.241,.807,4,1,v,.526);
      g.add(geo,colours(k)[(i*3+7*j)%8],[a,y+2.534,-11.694]);
    }
  }
  seat(k,localFace(-32.96,10.326,pi/2),y,4.26,true);
  tag(k,localFace(-24.741,-11.838,0),0,y+1.618);
}

function listeningHall(k:Kit) {
  const {g,m}=k;
  const y=floors[1];
  // The black carpet, wood islands and light stalks face a shallow disc
  // of offcuts and a transparent walk-in booth on the long gallery axis.
  g.box([10.167,.026,39.733],[-28.946,y+.012,1.626],m.dark);
  for(let i=-9;i<=9;i++)g.box([10.186,.299,.185],[-28.945,12.393,1.596+2.059*i],m.white);
  for(const x of [-32.693,-25.179])tracks(k,12.237,[x,-17.8],[x,20.904],9,.242);
  for(let i=0;i<3;i++) {
    const f=localFace(-29.156,-12.213+3.321*i,.046+.025*i);
    panel(g,f,[7.253,.145,3.425],[0,y+.088,0],i===1?m.sand:m.steel);
    for(let j=-1;j<=1;j++) {
      const x=2.21*j+.31*Math.cos(i*5+j), z=.437*Math.sin(i+2*j);
      const head=y+2.226+.523*Math.cos(i+j*.63);
      const base=f(x,y+.169,z), bend=f(x+.152,head-.86,z-.096), at=f(x-.052,head,z);
      g.beam(base,bend,.048,m.dark);
      g.beam(bend,at,.041,m.dark);
      g.add(new THREE.CylinderGeometry(.302,.211,.214,12),m.dark,at);
      g.add(new THREE.CylinderGeometry(.146,.295,.465,12),i===j?m.lamp:m.coral,[at[0],at[1]+.33,at[2]]);
    }
  }
  g.add(new THREE.CylinderGeometry(2.394,2.434,.21,36),m.midnight,[-28.944,y+.128,3.117]);
  for(let i=0;i<22;i++) {
    const u=2.399963*i, r=.34+1.12*((i*7)%19)/19;
    g.add(new THREE.BoxGeometry(.684+.75*(i%4)/4,.031+.011*(i%3),.099)
      .rotateX(.224*Math.sin(u)).rotateY(u*1.7),[m.steel,m.ivory,m.sand,m.slate][i%4],
      [-28.944+r*Math.sin(u),y+.249+.031*(i%3),3.117+r*Math.cos(u)]);
  }
  const x=-29.536,z=13.615;
  g.box([3.335,.177,3.968],[x,y+.108,z],m.steel);
  g.box([4.104,.186,4.317],[x,y+3.31,z],m.sand);
  for(const side of [-1,1]) {
    wall(g,[[x+side*1.608,z-1.874],[x+side*1.608,z+1.874]],y+.19,y+3.216,m.fluid,undefined,false);
    for(const end of [-1,0,1]) {
      g.box([.095,3.141,.095],[x+side*1.608,y+1.72,z+end*1.875],m.amber);
      g.box([.038,2.987,.032],[x+side*1.531,y+1.694,z+end*1.814],m.sky);
    }
    g.box([.15,.125,3.751],[x+side*1.427,y+3.166,z],m.cyan);
  }
  for(const z0 of [-2.211,5.563,14.609])seat(k,localFace(-33.053,z0,pi/2),y+.026,2.988,true);
}

function canopy(k:Kit) {
  const {g,m}=k;
  const y=floors[1],z=-16.079;
  // A single sagging membrane under tension. The seam lines sample the
  // very same surface as the canopy, including its displaced low point.
  const cloth=(u:number,v:number):Vec3=>{
    const x=2*u-1,d=2*v-1;
    const r=Math.hypot(x-.071,d+.099), a=Math.atan2(d+.099,x-.071);
    const h=2.42+2.679*(1-Math.exp(-3.17*r*r))+
      .151*Math.sin(r*13+a)*Math.min(1,r*5)+.057*Math.sin(21*a)*r;
    return [cx+8.296*x,y+h,z+7.675*d];
  };
  surface(g,m.coral,32,28,cloth);
  for(let j=0;j<3;j++) {
    surface(g,m.amber,34,1,(a,t)=>{
      const r=.12+j*.124+t*.0021;
      const p=cloth(.535+r*Math.cos(2*pi*a),.45+r*Math.sin(2*pi*a));
      p[1]-=.04;
      return p;
    });
  }
  for(let i=0;i<12;i++) {
    const c=Math.cos(i*pi/6),s=Math.sin(i*pi/6);
    surface(g,m.amber,20,1,(u,v)=>{
      const p=cloth(.535+u*c*.437+s*v*.0012,.45+u*s*.437-c*v*.0012);
      p[1]-=.029;
      return p;
    });
  }
  for(const sign of [-1,1])for(let i=-2;i<=2;i++) {
    for(const p of [cloth(.5+sign*.5,.5+i*.249),cloth(.5+i*.249,.5+sign*.5)]) {
      g.beam(p,[p[0],soffits[1],p[2]],.038,m.steel);
    }
  }
  g.box([16.632,.048,15.702],[cx,y+.024,z],m.sand);
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++) {
    const x=cx+2.777*i,a=z+3.442*j;
    const f=localFace(x,a,.3*Math.sin(i*7+j));
    panel(g,f,[1.414,.063,2.12],[0,y+.078,0],(i+j)%2?m.slate:m.ivory);
    panel(g,f,[.664,.104,.422],[.04,y+.153,-.712],m.amber);
  }
}

function theatre(k:Kit) {
  const {g,m}=k;
  const y=floors[1];
  panel(g,east,[37.01,.029,16.061],[44.287,y+.013,-8.317],m.dark);
  panel(g,east,[36.995,.146,16.08],[44.29,12.47,-8.316],m.midnight);
  // Gather the acoustic curtains between existing window reveals. The
  // high slit on the stage side and the two lower apertures stay clear.
  for(const [a,b,head] of [[25.826,30.402,12.412],[34.163,46.68,10.465],[46.68,55.061,12.412]]) {
    const folds=Math.ceil((b-a)/.387);
    surface(g,m.midnight,4*folds,2,(u,v)=>east(a+u*(b-a),y+.032+(head-y-.032)*v,
      -.884+.109*Math.sin(2*pi*u*folds)));
    panel(g,east,[b-a,.069,.079],[(a+b)/2,head,-.884],m.steel);
    for(const u of [a+.092,b-.092])g.beam(east(u,head,-.884),east(u,12.458,-.884),.043,m.steel);
  }
  for(const u of [32.406,40.974]) {
    panel(g,east,[.129,.084,8.33],[u,10.921,-8.33],m.lamp);
    for(const d of [4.165,12.495])g.beam(east(u,10.921,-d),east(u,12.461,-d),.034,m.steel);
  }
  for(const d of [4.165,12.495])panel(g,east,[8.562,.084,.121],[36.69,10.922,-d],m.lamp);
  panel(g,east,[8.723,.164,8.486],[36.69,y+.113,-8.33],m.steel);
  panel(g,east,[8.569,.016,8.362],[36.69,y+.199,-8.33],m.midnight);
  // The small upright is a silent object in the stage set.
  panel(g,east,[.527,1.282,1.725],[40.095,y+.834,-9.148],m.dark);
  panel(g,east,[.365,.114,1.722],[39.682,y+.908,-9.148],m.dark);
  panel(g,east,[.241,.059,1.568],[39.667,y+.987,-9.148],m.ivory);
  for(let i=0;i<27;i++)panel(g,east,[.136,.026,.021],[39.702,y+1.033,-8.435-i*.053],m.dark);
  for(const d of [8.349,9.947])panel(g,east,[.08,.771,.078],[39.571,y+.572,-d],m.dark);
  for(const u of [48.42,52.218]) {
    g.add(new THREE.CylinderGeometry(.684,.678,.155,24),m.dark,east(u,12.338,-6.798));
    g.add(new THREE.CylinderGeometry(.554,.529,.106,24),m.sky,east(u,12.221,-6.798));
    for(let j=0;j<25;j++) {
      const a=2*pi*j/25;
      const p=east(u+.528*Math.cos(a),12.197,-6.798+.528*Math.sin(a));
      g.beam(p,[p[0]+.047*Math.cos(a),y+.071,p[2]+.052*Math.sin(a)],.019,j%4?m.azure:m.cyan);
    }
  }
  for(const u of [30.012,46.521,56.246])seat(k,(a,v,d=0)=>east(a+u,v,d-14.772),y+.028,3.055);
}

function spin(k:Kit, f:Face, u:number, y:number, r:number, seed:number) {
  const {g,m}=k;
  const colours0=colours(k);
  onFace(g,f,new THREE.CylinderGeometry(r,r,.091,36).rotateX(pi/2).translate(u,y,.055),m.ivory);
  // Continuous polar coordinates keep the painted trails together while
  // varying the angular momentum, width and colour of each study.
  const count=21+4*(seed%3);
  const paint=(sector:number,t:number,z:number):Vec3=>{
    const angle=sector*2*pi/count;
    const a=angle+.803*seed+(seed%2 ? .418 : -.577)*t*t+.095*Math.sin(6*angle+2*t+seed);
    return [u+r*t*Math.cos(a),y+r*t*Math.sin(a),z];
  };
  for(let i=0;i<count;i++) {
    const ink=(3*i+seed*5+Math.floor(1.97+1.91*Math.sin(i*3+seed)))%8;
    surface(g,colours0[ink],6,1,(t,v)=>f(...paint(i+v,.032+.941*t,.106)));
    const tip=.617+.305*Math.cos(i*7.623+seed*1.76);
    surface(g,colours0[(ink+3)%8],4,1,(t,v)=>f(...paint(i+.398+(.041+.322*(1-t))*v,
      .093+(tip-.093)*t,.114)));
    if(i%2===0){
      const drop=new THREE.CircleGeometry(.012+.024*(i%5)/4,6).translate(...paint(i+.411,tip+.035,.121));
      onFace(g,f,drop,colours0[(ink+3)%8]);
    }
  }
  onFace(g,f,new THREE.CircleGeometry(.079*r,14).translate(u,y,.122),m.berry);
  tag(k,f,u+r+.225,y-r*.631);
}

function palette(k:Kit,f:Face,u:number,y:number,w:number,h:number,seed:number) {
  const {g,m}=k;
  panel(g,f,[w,h,.063],[u,y,.041],m.white);
  for(let i=0;i<6;i++)for(let j=0;j<4;j++) {
    const x=u+(i-2.5)*w*.144, v=y+(j-1.5)*h*.19;
    panel(g,f,[w*.122,h*.143,.013],[x,v,.077],colours(k)[(i*5+j*11+seed)%8]);
  }
  tag(k,f,u+w*.5+.22,y-.619);
}

function salon(k:Kit) {
  const {g,m}=k;
  const y=floors[2];
  const f=localFace(cx,-23.954,0);
  for(let i=-1;i<=1;i++)spin(k,f,4.286*i,y+2.226,1.463,i+2);
  for(const x of [-17.283,-12.437,-8.693,-3.812])
    tracks(k,soffits[2],[x,-23.47],[x,-8.626],6);
  g.box([8.18,.293,3.727],[cx,y+.146,-15.373],m.white);
  for(const side of [-1,1]) {
    for(const z of [-17.083,-13.66]) {
      const x=cx+side*3.84;
      g.box([.033,.462,.033],[x,y+.513,z],m.silver);
    }
    g.beam([cx-3.842,y+.722,-15.37+side*1.711],[cx+3.842,y+.722,-15.37+side*1.711],.018,m.steel);
    g.beam([cx+side*3.842,y+.722,-17.081],[cx+side*3.842,y+.722,-13.659],.018,m.steel);
  }
  g.box([1.174,.805,1.013],[cx,y+.689,-15.331],m.ivory);
  g.add(new THREE.CylinderGeometry(.356,.356,.067,28).rotateX(pi/2),m.dark,[cx,y+.781,-14.811]);
  seat(k,localFace(cx,-9.73,0),y,4.643,true);
  const yE:Face=(u,v,d=0)=>east(u,v,-16.398+d);
  for(const [q,u] of [33.365,38.941,52.592].entries())palette(k,yE,u,y+2.09,2.745,2.079,3*q);
  for(const u of [29.681,59.474])tracks(k,soffits[2],ed(u,1.442),ed(u,15.807),5);
}

function seaRoom(k:Kit) {
  const {g,m}=k;
  const y=floors[2];
  const x=-28.941;
  grid(k,x,1.463,25.095,10.125,39.761,26);
  for(let i=-3;i<=3;i++)for(const z of [-16.955,20.144])
    g.beam([x+1.446*i,25.093,z],[x+1.446*i,soffits[3]+.005,z],.051,m.steel);
  for(const z of [-18.284,21.516])g.box([10.163,6.093,.156],[x,y+3.054,z],m.indigo);
  g.box([.157,6.091,39.74],[-33.973,y+3.058,1.521],m.indigo);
  g.box([10.221,.043,39.823],[x,y+.021,1.556],m.midnight);
  // The blue room has islands of marine bronze on low ledges. Small
  // branching clusters break the silhouettes at the inspection distance.
  for(const [i,z] of [-12.143,-4.437,3.354,12.162].entries()) {
    const u=x+(i%2?1.524:-1.384), h=i%2 ? .91 : .614;
    g.box([3.286,.312,4.329],[u,y+.193,z],m.indigo);
    g.box([2.373,h,3.374],[u,y+.332+h/2,z],m.midnight);
    const base=y+.331+h;
    const rock=new THREE.IcosahedronGeometry(.789,1).scale(1,.584,1.231);
    g.add(rock,i%2?m.steel:m.amber,[u,base+.411,z]);
    for(let j=0;j<6;j++) {
      const a=j*2.4+i;
      const root:Vec3=[u+.287*Math.cos(a),base+.52,z+.343*Math.sin(a)];
      const high:Vec3=[u+.635*Math.cos(a),base+1.002+.367*Math.cos(j),z+.704*Math.sin(a)];
      g.beam(root,high,.064,j%2?m.mint:m.amber,.078,true);
      for(const sign of [-1,1]) {
        const tip:Vec3=[high[0]+sign*.148,high[1]+.274,high[2]+sign*.263*Math.sin(a)];
        g.beam(high,tip,.049,m.amber);
        g.add(new THREE.IcosahedronGeometry(.132),[m.steel,m.mint,m.amber][j%3],tip);
      }
    }
  }
  seat(k,localFace(-28.886,18.177,0),y+.043,3.174);
}

function library(k:Kit) {
  const {g,m}=k;
  const y=floors[3], z=-16.124;
  // The MAP digital centre uses freestanding high-gloss red screens,
  // light shelves and black touch terminals around two white readers.
  g.box([16.492,.243,15.636],[cx,y+4.482,z],m.white);
  for(let i=-3;i<=3;i++) {
    const x=cx+2.376*i;
    tracks(k,y+4.359,[x,-23.829],[x,-8.393],5,.216);
    g.beam([x,y+4.52,z],[x,soffits[3]+.005,z],.063,m.steel);
  }
  for(const s of [-1,1]) {
    const x=cx+s*4.192;
    g.box([.182,3.219,4.692],[x,y+1.608,z-s*2.086],m.red);
    g.box([1.912,3.218,.186],[x-s*.868,y+1.608,z-s*4.321],m.red);
    g.box([.927,.986,3.567],[cx+s*1.433,y+.493,z],m.white);
    g.box([1.251,.406,3.725],[cx+s*1.568,y+.202,z],m.ivory);
    for(let i=-1;i<=1;i++) {
      const u=cx+s*1.397;
      g.add(new THREE.BoxGeometry(.342,.059,.482).rotateZ(s*.275),m.dark,[u,y+1.079,z+1.127*i]);
      g.add(new THREE.BoxGeometry(.289,.022,.405).rotateZ(s*.275),m.cyan,[u-s*.013,y+1.118,z+1.127*i]);
      g.box([.082,.115,.129],[u,y+1.017,z+1.127*i],m.steel);
    }
    for(const end of [-1,1]) {
      const u=cx+s*5.793, v=z+end*4.967;
      g.box([.731,2.032,.44],[u,y+1.013,v],m.dark);
      g.box([.66,.481,.467],[u,y+1.619,v],m.azure);
      g.box([.531,.086,.474],[u,y+1.176,v],m.silver);
    }
    g.box([.287,.018,3.146],[cx+s*2.725,y+.011,z],m.red);
  }
  for(let j=0;j<3;j++) {
    const h=y+.803+.398*j;
    g.box([8.912,.071,.527],[cx,h,-23.668],m.white);
    g.box([8.869,.036,.053],[cx,h-.037,-23.423],m.lamp);
    for(let i=-6;i<=6;i++) {
      const u=cx+i*.655;
      g.box([.231,.303,.039],[u,h+.191,-23.619],colours(k)[(i+j+8)%8]);
      g.box([.142,.052,.012],[u,h+.244,-23.593],m.ivory);
    }
  }
  for(const side of [-1,1])seat(k,localFace(cx+side*2.657,-10.445,0),y,3.568);
}

function workroom(k:Kit) {
  const {g,m}=k;
  const y=floors[3];
  // The east studio is aligned to the oblique window wall. Leave a broad
  // central aisle to its three portals and keep every reveal behind it.
  panel(g,east,[36.898,.034,15.426],[44.285,y+.014,-8.193],m.slate);
  for(let i=0;i<23;i++) {
    const u=26.589+i*1.62;
    panel(g,east,[.283,.53,16.038],[u,26.641,-8.316],m.white);
    if(i%3===0) tracks(k,26.381,ed(u,1.311),ed(u,15.937),4);
  }
  const display:Face=(a,h,d=0)=>east(a,h,-16.398+d);
  for(let j=0;j<4;j++) {
    const u=33.656+j*2.754;
    palette(k,display,u,y+1.962,2.332,2.31,j);
  }
  for(let i=0;i<4;i++) {
    const u=31.398+i*8.612,d=5.395+2.519*(i%2);
    for(const x of [-1.481,1.481])for(const z of [-.531,.531]) {
      panel(g,east,[.083,.942,.083],[u+x,y+.489,-d+z],m.steel);
      panel(g,east,[.134,.078,.111],[u+x,y+.072,-d+z],m.dark);
    }
    for(const h of [.263,.992])panel(g,east,[3.258,.095,1.282],[u,y+h,-d],m.sand);
    for(let j=-2;j<=2;j++) {
      const v=u+j*.607,w=-d+.267*Math.cos(j+i*4), h=y+1.049;
      const r=.131+.028*(j%2);
      g.add(new THREE.CylinderGeometry(r,r*.975,.226,9),m.ivory,east(v,h+.11,w));
      g.add(new THREE.CylinderGeometry(r*.918,r*.921,.018,9),colours(k)[(j+4*i+8)%8],east(v,h+.229,w));
      if(j%2===0)g.beam(east(v,h+.221,w),east(v+.151,h+.58,w+.139),.027,m.steel);
    }
    const front:Face=(v,h,s=0)=>east(-v+u,h,-d-2.285-s);
    for(const side of [-1,1]) {
      g.beam(front(.718*side,y+.036,-.321),front(.718*side,y+2.237),.066,m.amber);
      g.beam(front(.653*side,y+.035,.462),front(.653*side,y+2.231),.071,m.sand);
    }
    panel(g,front,[1.939,.095,.311],[0,y+.694,0],m.sand);
    panel(g,front,[1.713,1.57,.084],[0,y+1.521,.039],m.ivory);
    for(let n=0;n<5;n++) {
      panel(g,front,[.291,1.23-.188*Math.abs(2-n),.028],[(n-2)*.307,y+1.5,.093],colours(k)[(i*2+n)%8]);
    }
  }
  for(const u of [26.47,61.942]) {
    for(let j=0;j<5;j++)panel(g,east,[.78,.07,6.684],[u,y+.112+j*.609,-8.27],m.sand);
    for(const v of [5.018,8.27,11.53])panel(g,east,[.753,2.665,.084],[u,y+1.364,-v],m.sand);
    for(let j=0;j<14;j++) {
      const d=-5.637-(j%7)*.871;
      panel(g,east,[.631,.381,.462],[u,y+.347+.609*Math.floor(j/7),d],j%3?m.ivory:m.cyan);
    }
  }
}

function topFloor(k:Kit) {
  const {g,m}=k;
  const y=floors[3];
  const inside:Face=(u,h,d=0)=>east(13.598-d,h,u);
  const centre=ed(8.9,46.4);
  // Two southern rooms share a cut-through, with a pair of display walls
  // sitting on the return between them, as in the fourth-floor guide.
  for(const [a,b] of [[3.135,6.668],[10.988,13.605]]) {
    panel(g,east,[b-a,7.239,.337],[(a+b)/2,y+3.619,-40.823],m.white);
  }
  for(const u of [4.57,8.205,11.824])tracks(k,soffits[3],ed(u,7.574),ed(u,74.093),16);
  for(const [i,d] of [10.658,15.826,20.76,35.835,49.536,55.831,68.079].entries()) {
    if(i<4)spin(k,inside,-d,y+2.249,1.516+.126*Math.cos(i*2.31),i);
    else palette(k,inside,-d,y+2.083,3.542,2.523,2*i);
  }
  for(const [i,d] of [15.883,36.737,51.563,68.621].entries()) {
    const f:Face=(u,v,o=0)=>east(8.067+o,v,-d-u);
    seat(k,f,y,3.245,i%2===0);
  }
  const [x,z]=centre;
  g.add(new THREE.CylinderGeometry(1.469,1.511,.693,36),m.white,[x,y+.351,z]);
  g.add(new THREE.CylinderGeometry(1.499,1.512,.077,36),m.steel,[x,y+.733,z]);
  for(let i=0;i<7;i++) {
    const t=i*2*pi/7;
    const a=x+.618*Math.cos(t), b=z+.618*Math.sin(t);
    g.add(new THREE.CylinderGeometry(.104,.091,.158,9),m.white,[a,y+.852,b]);
    g.add(new THREE.CircleGeometry(.091,9).rotateX(-pi/2),colours(k)[i],[a,y+.935,b]);
  }
}

export function exhibitions(k:Kit) {
  groundHall(k);
  listeningHall(k);
  canopy(k);
  theatre(k);
  seaRoom(k);
  salon(k);
  library(k);
  workroom(k);
  topFloor(k);
}
