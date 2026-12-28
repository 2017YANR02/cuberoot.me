import { localFace, type Face, type Plan } from './space-shanghai-block';
import { grade as y, pi, podium, sides, type Kit } from './space-shanghai-rui-yuan-kit';
import type { Vec3 } from './space-state';

const ceiling = y+4.47;

// Clad each face separately so there is no solid backing across any door.
// The small, tall windows span the two red granite storeys seen on the east.
function masonry(k: Kit, f: Face, start:number, end:number, base:number, high:number, count:number, col:number) {
  const { m,pane,batch }=k;
  const width=(end-start)/count;
  const hat=high-.561, foot=base+.884;
  const reveal=batch(m.shadow);
  pane(m.stone,f,start,end,base,foot);
  pane(m.stone,f,start,end,hat,high);
  for(let j=0;j<count;j++) {
    const a=start+width*j, b=a+width;
    const l=a+width*.301, r=b-width*.301;
    pane(m.stone,f,a,l,foot,hat); pane(m.stone,f,r,b,foot,hat);
    pane(m.window,f,l,r,foot,hat,-.217,col+j,base>4?42:41,1);
    reveal.quad(f(l,foot,-.22),f(l,hat,-.22),f(l,hat),f(l,foot));
    reveal.quad(f(r,foot),f(r,hat),f(r,hat,-.22),f(r,foot,-.22));
    reveal.quad(f(l,foot),f(r,foot),f(r,foot,-.22),f(l,foot,-.22));
    reveal.quad(f(l,hat,-.22),f(r,hat,-.22),f(r,hat),f(l,hat));
    if (base<4) for(const h of [y+1.108,y+1.573]) {
      pane(m.cream,f,a,l,h,h+.118,.022); pane(m.cream,f,r,b,h,h+.118,.022);
    }
  }
}

function plinth(k: Kit) {
  const { m,slab,box }=k;
  const footprint:Plan=[[-26.55,8.031],[-26.55,-7.82],[-16.62,-7.82],[-16.62,-13.49],
    [-8.94,-13.49],[-8.94,-7.82],[7.63,-7.82],[7.63,-13.36],[14.87,-13.36],[14.87,-7.82],
    [26.55,-7.82],[26.55,8.031]];
  slab(m.stone,footprint,-.327,.483);
  slab(m.stone,footprint,podium-.422,.422);
  slab(m.shadow,footprint,ceiling,.184);
  for(const [bottom,top] of [[.156,ceiling],[ceiling+.184,podium-.422]]) {
    const second=bottom>4;
    const south=localFace(0,8.031,0);
    const east=localFace(26.55,0,-pi/2);
    if(second) {
      masonry(k,south,-26.55,26.55,bottom,top,14,0);
      masonry(k,east,-8.031,7.82,bottom,top,4,16);
    } else {
      masonry(k,south,-26.55,-23.61,bottom,top,1,0);
      masonry(k,south,7.86,26.55,bottom,top,5,10);
      masonry(k,east,-8.031,1.43,bottom,top,2,16);
      masonry(k,east,3.97,7.82,bottom,top,1,19);
      box(m.stone,26.44,4.083,-2.7,.22,1.194,2.54);
    }
    masonry(k,localFace(-26.55,0,pi/2),-7.82,8.031,bottom,top,4,20);
    for (const [j,[l,r,z]] of [[-26.55,-16.62,-7.82],[-16.62,-8.94,-13.49],
      [-8.94,7.63,-7.82],[7.63,14.87,-13.36],[14.87,26.55,-7.82]].entries()) {
      masonry(k,localFace(0,z,pi),-r,-l,bottom,top,j===2?4:2,24+5*j);
      if(j===1||j===3) {
        box(m.stone,l+.064,(bottom+top)/2,(z-7.82)/2,.128,top-bottom,-7.82-z);
        box(m.stone,r-.064,(bottom+top)/2,(z-7.82)/2,.128,top-bottom,-7.82-z);
      }
    }
  }
  for (const s of sides) {
    box(m.shadow,26.573*s,7.937,.105,.179,.153,16.123);
    box(m.stone,26.558*s,4.767,.105,.111,.196,16.078);
  }
  box(m.shadow,0,7.924,8.062,53.201,.132,.158);
  box(m.stone,.024,4.761,8.054,53.242,.174,.083);
}

// The end-wall canopy is an independent barrel vault. The landing is
// three steps above grade. A short internal stair returns to the lobby.
function eastEntrance(k: Kit) {
  const { box,m,beam,batch,pane }=k;
  const level=y+.45;
  const a=26.46, b=29.52;
  const point=(x:number,i:number):Vec3=>[x,3.531+1.174*Math.sin(i*pi/14),-2.7+2.869*Math.cos(i*pi/14)];
  for(let j=0;j<=4;j++) {
    const x=a+(b-a)*j/4;
    batch(m.aluminium).chain(Array.from({length:15},(_,i)=>point(x,i)),.075);
    if(!j) continue;
    const x0=a+(b-a)*(j-1)/4;
    for(let i=0;i<14;i++) batch(m.glass).quad(point(x0,i),point(x,i),point(x,i+1),point(x0,i+1));
  }
  for(const s of sides) {
    const z=-2.7+2.864*s;
    beam(m.aluminium,[a,3.517,z],[b+.048,3.517,z],.091);
    box(m.aluminium,29.453,(3.53+y)/2,z,.111,3.53-y,.11);
    box(m.stone,26.609,2.065,-2.7+s*1.271,.225,2.86,.171);
  }
  box(m.stone,26.43,3.432,-2.7,.319,.134,2.561);
  box(m.granite,27.382,(y+level)/2,-2.7,1.675,level-y,3.426);
  for(let i=0;i<2;i++) box(m.granite,28.437+i*.43,y+.075*(2-i),-2.7,.43,.15*(2-i),3.426);
  for(const s of sides) {
    const z=-2.7+s*1.281;
    box(m.marble,17.244,y+1.564,z,18.55,3.127,.144);
    box(m.wood,17.24,y+.307,z-.113*s,18.5,.194,.084);
    for(let i=0;i<5;i++) box(m.oak,10.294+i*3.53,y+1.748,z-.073*s,.124,2.735,.048);
    pane(m.clear,localFace(26.424,-2.7,-pi/2),s*.823-.298,s*.823+.298,level,3.355);
    box(m.brass,26.424,1.98,-2.7+s*.524,.047,2.672,.047);
  }
  box(m.marble,15.769,y-.044,-2.7,15.822,.088,2.483);
  for(let i=0;i<2;i++) box(m.marble,23.881+i*.404,y+.075*(i+1),-2.7,.404,.15*(i+1),2.487);
  box(m.marble,25.519,y+.225,-2.7,2.068,.45,2.487);
  box(m.plaster,17.202,y+3.174,-2.7,18.645,.138,2.504);
  for(let j=0;j<6;j++) k.disc(m.lamp,9.71+3.049*j,y+3.089,-2.7,.116,.033);
}

// The reading room projects beyond the masonry beneath the west bays.
// Radiused awning ribs become the uprights of the glass wall below.
function readingBay(k: Kit) {
  const { m,box,beam,pane,batch }=k;
  const start=-23.61, end=-7.82, face=localFace(0,9.689,0);
  const arc=(x:number,i:number):Vec3=>[x,2.599+2.057*Math.sin(i*pi/20),7.689+2*Math.cos(i*pi/20)];
  box(m.marble,-15.706,y-.276,6.225,15.802,.552,6.992);
  box(m.wood,-15.703,y+.366,9.391,15.803,.731,.593);
  box(m.marble,-15.701,y+.788,9.332,15.797,.112,.71);
  box(m.stone,-23.527,2.438,5.208,.188,4.476,4.966);
  box(m.stone,-23.527,1.407,8.693,.188,2.423,2.012);
  box(m.stone,-7.897,1.407,8.761,.151,2.423,1.855);
  for (let i=0;i<10;i++) {
    const p=arc(-23.61,i),q=arc(-23.61,i+1);
    batch(m.stone).triangle([-23.61,2.599,7.69],p,q);
    batch(m.stone).triangle([-23.42,2.599,7.69],[-23.42,q[1],q[2]],[-23.42,p[1],p[2]]);
    const a=arc(-7.82,i),b=arc(-7.82,i+1);
    batch(m.clear).triangle([-7.82,2.599,7.69],a,b);
  }
  box(m.stone,-15.707,2.442,2.77,15.783,4.479,.201);
  box(m.plaster,-15.701,4.609,5.186,15.79,.133,5.095);
  beam(m.aluminium,[-7.82,2.597,9.696],[-7.82,2.597,7.684],.089);
  for(let j=0;j<=9;j++) {
    const x=start+(end-start)*j/9;
    const a=start+(end-start)*(j-1)/9;
    batch(m.aluminium).chain(Array.from({length:11},(_,i)=>arc(x,i)),.098);
    beam(m.aluminium,[x,y+.827,9.689],arc(x,0),.095);
    if(!j) continue;
    pane(m.clear,face,a,x,y+.836,2.59);
    beam(m.aluminium,arc(a,0),arc(x,0),.105,.065);
    for(let i=0;i<10;i++) {
      const mat=j%3===1 ? m.clear : m.cream;
      const p=arc(a,i),q=arc(x,i),r=arc(x,i+1),s=arc(a,i+1);
      batch(mat).quad(p,q,r,s);
      if(mat!==m.clear) {
        const below=([u,v,w]:Vec3):Vec3=>[u,v-.037,w-.039];
        batch(m.plaster).quad(below(s),below(r),below(q),below(p));
      }
    }
  }
}

function lobbyShell(k: Kit) {
  const { m,box,beam,pane,disc }=k;
  // Tall bronze mullions separate the two pairs of sliding doors.
  const face=localFace(0,7.94,0);
  box(m.marble,0,y-.081,1.345,15.733,.162,13.321);
  box(m.plaster,0,4.633,1.312,15.688,.092,13.375);
  box(m.marble,.012,2.437,-5.268,15.731,4.465,.173);
  for(const s of sides) {
    const x=7.762*s;
    const a=s<0?3.327:-3.921, b=s<0?5.602:-1.478;
    box(m.marble,x,2.427,(-5.272+a)/2,.184,4.45,a+5.272);
    box(m.marble,x,2.427,(b+7.998)/2,.184,4.45,7.998-b);
    box(m.marble,x,3.996,(a+b)/2,.184,1.321,b-a);
    const edge=s*7.194;
    box(m.stone,edge,2.427,7.998,1.327,4.452,.494);
    box(m.marble,edge,2.427,7.668,1.324,4.452,.187);
    const span=localFace(3.598*s,7.936,0);
    pane(m.clear,span,-2.89,2.89,2.915,4.389);
    for(const t of sides) {
      const u=3.598*s+t*2.067;
      pane(m.clear,face,u-.839,u+.839,y,2.916);
      const post=3.598*s+t*1.187;
      box(m.bronze,post,2.334,7.933,.094,4.261,.121);
      box(m.brass,post-t*.067,1.497,7.826,.039,1.298,.038);
      for(const h of [.968,2.014]) beam(m.brass,[post,h,7.938],[post-t*.065,h,7.818],.029);
      disc(m.brass,post-t*.081,y+.037,7.962,.061,.074);
    }
    box(m.bronze,3.598*s,2.918,7.934,5.887,.107,.148);
    box(m.bronze,3.598*s,4.442,7.934,5.864,.134,.163);
    box(m.cream,3.598*s,4.558,7.973,5.878,.166,.28);
    box(m.red,3.598*s,y+.01,7.007,2.231,.021,1.492);
  }
  box(m.marble,0,2.432,7.847,1.404,4.447,.761);
  box(m.dark,0,y+.349,7.818,1.454,.69,.889);
  box(m.marble,0,4.135,7.863,1.542,.124,.92);
  box(m.marble,0,4.311,7.871,1.707,.228,1.043);
  // The driveway cover stops short of the mapped public footway.
  box(m.granite,0,-.064,10.855,15.814,.548,5.736);
  box(m.cream,0,4.288,10.344,15.998,.248,4.817);
  box(m.bronze,0,4.449,10.328,16.078,.093,4.939);
  for(let j=-5;j<=5;j++) box(m.cream,j*1.512,4.051,10.345,.125,.246,4.813);
  for (const s of sides) {
    box(m.cream,7.265*s,2.137,12.098,.334,3.907,.34);
    box(m.stone,7.265*s,.544,12.098,.443,.683,.456);
    box(m.cream,7.265*s,4.08,12.098,.488,.179,.476);
    box(m.cream,0,4.033,10.182+s*1.728,15.891,.21,.116);
    for(let j=0;j<3;j++) disc(m.lamp,s*(.758+j*2.997),4.147,10.325,.136,.047);
  }
}

export function ruiYuanPodium(k: Kit) {
  plinth(k);
  eastEntrance(k);
  readingBay(k);
  lobbyShell(k);
}
