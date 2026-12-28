import { front, length, localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { at, ground, level, office, officeLevel, parapet, pi, polar, range, type Tower } from './space-shanghai-pudong-shimao-kit';

const counts=100;
function normal(plan: Plan, i: number): Point {
  const a=plan[(i+counts-1)%counts], b=plan[(i+1)%counts], d=length(a,b);
  return [(b[1]-a[1])/d,(a[0]-b[0])/d];
}

// One unit of UV per panel. The north wing has clear panes on both sides
// of its corner, with the intermediate rails visible in the leasing photos.
function glazing(k: Tower, plan: Plan, n: number) {
  const {m}=k;
  const floor=level(n), top=level(n+1)-1.205;
  for(let i=0;i<counts;i++) {
    const a=plan[i], b=plan[(i+1)%counts];
    const clear=n===officeLevel && (i>=92 || i<19);
    const pane=clear?m.clear:m.curtain;
    pane.quad(at(a,floor),at(a,top),at(b,top),at(b,floor),i,n,i+1,n+1);
    if(!clear) continue;
    const f=k.frame(front(a,b)), w=length(a,b);
    f.box(m.frame,0,office+.039,-.035,w,.082,.148);
    f.box(m.frame,0,top-.067,-.046,w,.117,.162);
    f.box(m.frame,w/2,office+1.507,-.038,.078,3.016,.136);
    f.box(m.frame,0,office+1.065,-.152,w-.12,.039,.049);
    for(const side of [-1,1]) f.box(m.frame,side*(w/2-.077),office+.543,-.149,.032,1.059,.035);
  }
}

// Both light and shade are modelled in section. The leading edge rolls out
// beneath each white cassette, one wave travelling around the three ends.
// The lower lip always starts on the glazing of the storey below it.
function ribbon(k: Tower, plan: Plan, previous: Plan, n: number) {
  const {m}=k;
  const base=level(n), last=n===24;
  const vertices=plan.map(([x,z],i)=>{
    const [nx,nz]=normal(plan,i);
    const t=2*pi*i/counts;
    const phase=3*t+.16*n+.43*Math.sin(t+.2*n);
    const depth=.285+.32*(.5+.5*Math.cos(phase))+.102*Math.sin(5*t-.16*n);
    const shift=.112*Math.sin(phase-.4);
    const edge=(d:number,h:number):Vec3=>[x+d*nx,base+h,z+d*nz];
    const bottom=-1.058+shift*.58;
    const top=last?parapet-base:-.116+shift*.56;
    return [
      at(previous[i],base-1.205),edge(depth,bottom),edge(depth+.018,top),
      edge(0,last?top+.068:0),
      edge(depth+.03,bottom+.031),edge(depth+.032,bottom+.097)
    ];
  });
  for(let i=0;i<counts;i++) {
    const a=vertices[i], b=vertices[(i+1)%counts];
    function strip(l: number,r: number,mat: Members) {
      mat.quad(a[l],a[r],b[r],b[l],i,0,i+1,1);
    }
    strip(0,1,m.bevel);
    strip(1,2,m.pearl);
    strip(2,3,m.bevel);
    strip(4,5,m.edge);
  }
}

function channels(k: Tower, facade: Face, factor=1) {
  const {m}=k;
  const centre=level(24)+.94;
  const face: Face=(u,y,d=0)=>facade(u*factor,y,d);
  const text=k.frame(face).text;
  text(m.gold,'S',-9.51/factor,centre,.88,2.26*factor,3.23*factor,.236);
  text(m.gold,'HIMA',-4.524/factor,centre-.285*factor,.88,7.88*factor,2.43*factor,.22);
  text(m.gold,'世茂',6.63/factor,centre+.019,.88,7.85*factor,3.442*factor,.24);
  // A round globe closes the Latin lettering. Its incised meridians are
  // small enough to catch specular light even in the tower-top view.
  const atGlobe=(x:number,y:number,z:number)=>facade(x*factor+1.07,centre+y*factor,z);
  for(let j=0;j<32;j++) {
    const a=j*pi/16,b=(j+1)*pi/16;
    const point=(t:number,r:number,d:number)=>atGlobe(Math.cos(t)*r,Math.sin(t)*r,d);
    m.gold.quad(point(a,1.71,.88),point(b,1.71,.88),point(b,1.71,1.123),point(a,1.71,1.123));
    m.gold.triangle(atGlobe(0,0,1.123),point(a,1.71,1.123),point(b,1.71,1.123));
    m.gold.triangle(atGlobe(0,0,.88),point(b,1.71,.88),point(a,1.71,.88));
  }
  for (const t of [-.75,-.38,0,.38,.75]) {
    const pole=1.59*Math.sqrt(1-t*t);
    m.bronze.strut(atGlobe(-pole,1.59*t,1.135),atGlobe(pole,1.59*t,1.135),.041,4);
    m.bronze.chain(range(11).map(j=>atGlobe(1.59*t*Math.sin(j*pi/10),1.59*Math.cos(j*pi/10),1.135)),.04);
  }
  for(let i=-4;i<=4;i++) {
    const x=i*2.23;
    m.bevel.strut(facade(x,centre-.62,.058),facade(x,centre-.62,.91),.147);
    m.bevel.strut(facade(x,centre-.64,.865),facade(x,centre+.778,.854),.096);
  }
}

function roof(k: Tower) {
  const {m}=k;
  const {cx,cz,plan,north,radius}=k.profile(24);
  const h=parapet+.068;
  k.slab(m.bevel,plan,h-.19,h);
  const arc: Face=(u,y,d=0)=>{
    const [x,z]=polar(cx,cz,radius+d,pi*.75-u/radius);
    return [x,y,z];
  };
  channels(k,arc);
  channels(k,localFace(-1.68,north,pi),.942);

  // The glass plant screen sits well behind the brighter white fascia.
  // Its long convex side follows the southern arc seen in the aerial view.
  const f=k.entry, wall: Plan=[];
  for(let j=0;j<=36;j++) wall.push(f.point(-19.3+j*.91,-5.72-.0129*(j-18)**2));
  wall.push(f.point(9.65,-15.68),f.point(-1,-27.6),f.point(-24.11,-14.79));
  wall.reverse();
  k.slab(m.bevel,wall,h-.017,h+3.88);
  k.slab(m.steel,wall,h+3.91,h+4.01);
  for(let i=0;i<wall.length;i++) {
    const a=wall[i], b=wall[(i+1)%wall.length];
    const u=k.frame(front(a,b)), l=length(a,b);
    if(l<2) {
      u.pane(m.clear,-l/2,l/2,h+.13,h+3.89,.134);
      u.box(m.steel,l/2,h+2.004,.112,.068,3.97,.179);
      u.box(m.pearl,0,h+3.894,.074,l,.124,.178);
    } else {
      for(let j=0;j<13;j++) u.box(m.frame,0,h+.26+j*.264,.064,l-.18,.104,.201);
      for(let j=1;j<l;j+=2.54) u.box(m.steel,j-l/2,h+1.996,.158,.075,3.86,.075);
    }
  }
  for (let i=0;i<3;i++) {
    const t=f.sub(-9.4+i*5.07,-13.56);
    t.box(m.bevel,0,h+4.255,0,4.35,.56,3.251);
    for(const x of [-1.07,1.07]) {
      t.round(m.frame,x,h+4.556,0,.865,.119,.865,18);
      t.round(m.steel,x,h+4.667,0,.194,.19);
      for(let j=0;j<9;j++) t.sub(x,0,j*pi/4.5).box(m.bevel,.50,h+4.662,0,.624,.053,.087);
    }
  }
}

function baseGlass(k: Tower) {
  const {m,base}=k, high=level(3)-1.205;
  for(let i=0;i<counts;i++) {
    const a=base[i], b=base[(i+1)%counts];
    const entrance=(i>=67&&i<71)||(i>=40&&i<44);
    const mat=i>=36&&i<97?m.clear:m.curtain;
    const f=k.frame(front(a,b)), span=length(a,b);
    if(!entrance) {
      mat.quad(at(a,ground),at(a,high),at(b,high),at(b,ground),i,0,i+1,1);
      f.box(m.bronze,0,ground+.093,-.029,span,.169,.148);
      f.box(m.bronze,0,ground+3.834,.043,span,.681,.102);
      f.box(m.bronze,0,ground+3.834,-.088,span-.072,.677,.098);
    } else {
      f.pane(m.clear,-span/2,span/2,ground+3.47,high,0);
      f.box(m.bronze,0,ground+3.833,.028,span,.705,.19);
    }
    const start=entrance&&i!==40&&i!==67?ground+3.45:ground;
    f.box(m.bronze,span/2,(start+high)/2,-.043,.101,high-start+.036,.249);
    f.box(m.bronze,0,high-.075,-.033,span,.15,.15);
  }
  k.slab(m.marble,base,-.018,ground);
  k.slab(m.white,base,7.387,7.508);
  const soffit=k.profile(3).plan;
  k.slab(m.bevel,soffit,high,high+.097);
}

export function envelope(k: Tower) {
  baseGlass(k);
  let previous=k.profile(3).plan;
  for(let n=3;n<=24;n++) {
    const plan=k.profile(n).plan;
    if(n<24) glazing(k,plan,n);
    ribbon(k,plan,previous,n);
    previous=plan;
  }
  roof(k);
}
