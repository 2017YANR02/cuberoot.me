import * as THREE from 'three';
import { length, localFace, offsetPoint, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { north, skew } from './space-shanghai-bund-post-bridge-grade';
import { outer } from './space-shanghai-bund-post-bridge-deck';
import { evenly, pair, seq, type Works } from './space-shanghai-bund-post-bridge-kit';

// Mapped outline from the two edges of way/8002009. Each shore stops well
// short of the next bridge. North Suzhou Road stays a continuous cycleway.
const northWest:Plan=[[-47.3,-17.868],[-18.632,-29.725],[-13.861,-32.396],[-outer,-33.301]];
const northEast:Plan=[[outer,-36.845],[9.914,-36.993],[15.18,-38.38],[42.63,-43.604]];
const ground=.21;
const centre=(a:Point,b:Point)=>localFace((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0]));

function lifebuoy({g,m,light}:Works,f:Face,u:number,side:number) {
  const v=-side*.383,p=f(u,.93,v);
  const angle=Math.atan2(f(1,0)[2]-f(0,0)[2],f(1,0)[0]-f(0,0)[0]);
  for (const i of seq(8)) {
    const geo=new THREE.TorusGeometry(.269,.068,6,6,(i%2?.307:.193)*Math.PI);
    geo.rotateZ((Math.floor(i/2)*.5+(i%2?.193:0))*Math.PI);
    geo.rotateY(-angle);
    g.add(geo,i%2?m.orange:m.white,p);
  }
  const out=(z:number)=>v+side*z;
  panel(g,f,[.713,.078,.108],[u,.676,out(.033)],m.iron);
  for (const x of pair) {
    panel(g,f,[.061,.184,.182],[u+x*.234,.675,out(.021)],m.steel);
    panel(g,f,[.042,.412,.049],[u+x*.218,.859,out(.076)],m.iron);
  }
  g.add(new THREE.TorusGeometry(.357,.011,5,32).rotateY(-angle),m.white,p);
  light.shade(p,.72,.62);
}

function northWall(k:Works,shore:Plan) {
  const {g,m,light}=k;
  for(let j=1;j<shore.length;++j) {
    const p=shore[j-1],q=shore[j],l=length(p,q),f=centre(p,q);
    const count=Math.max(1,Math.round(l/1.62));
    const top=1.08;
    panel(g,f,[l+.041,top+.327,.36],[0,(top-.327)/2,0],m.pier);
    panel(g,f,[l+.048,.138,.438],[0,top+.018,0],m.granite);
    panel(g,f,[l+.039,.044,.415],[0,top-.075,.008],m.relief);
    for (const i of seq(count)) {
      const u=l*((i+.5)/count-.5);
      panel(g,f,[l/count-.018,top-.243,.048],[u,top/2+.029,.194],m.granite);
      panel(g,f,[l/count-.013,top-.216,.042],[u,top/2+.02,-.194],m.quay);
      if (i%2===0 && l>3.5) {
        panel(g,f,[.301,.106,.071],[u,.366,-.232],m.iron);
        panel(g,f,[.239,.042,.076],[u,.352,-.238],m.wash);
        light.lamp(f(u,.32,-.441),2.88,.168);
      }
    }
    const sections=Math.max(1,Math.round(l/7.6));
    for(const y of [1.237,1.39]) g.beam(f(-l/2,y),f(l/2,y),.038,m.steel,.038,true);
    for (const i of seq(sections)) {
      const u=l*(i/sections-.5);
      if (l<1.4) continue;
      panel(g,f,[.322,1.406,.386],[u,.702,0],m.shell);
      panel(g,f,[.405,.099,.463],[u,1.395,0],m.relief);
      panel(g,f,[.439,.055,.504],[u,1.471,0],m.granite);
      panel(g,f,[.381,.045,.435],[u,1.512,0],m.relief);
      if(l/sections>4)for(const t of [1/3,2/3])
        panel(g,f,[.038,.307,.052],[u+t*l/sections,1.242,0],m.steel);
    }
    if (j===shore.length-1 && l>3) {
      panel(g,f,[.242,1.372,.364],[l/2,.692,0],m.shell);
      panel(g,f,[.311,.121,.426],[l/2,1.415,0],m.granite);
    }
    if(l>18) lifebuoy(k,f,.106*l,1);
  }
}

function postalBank(k:Works) {
  const {g,m,light}=k;
  function slab(points:Plan,h=ground,mat=m.paving) {
    g.extrude({points},-.252,h+.252,mat);
  }
  slab([...northWest,[-outer,-41.344],[-30.17,-35.703],[-47.3,-28.637]]);
  slab([...northEast,[42.63,-50.38],[10.725,-45.498],[outer,-45.292]]);
  northWall(k,northWest);
  northWall(k,northEast);
  // Bound this apron by three existing vertices of the post office
  // landing. The five steps, post box and bronze door stay untouched.
  slab([[-5.5,north],[-5.41,-49.6],[-5.17,-54.759],[-7.7143,-54.7709],
    [-9.1085,-50.6755],[-12.0964,-47.1865],[-14.1207,north],[-17.0341,-44.6509],[-14.907,-44.67],
    [-10.641,-45.818],[-outer,north]]);
  // Keep the mapped cycleway visible and unobstructed. The two shallow
  // crossing slabs support walking when its city chunk is unloaded.
  slab([[-14.877,-44.878],[-11.027,-45.913],[-11.027,-40.684],[-14.877,-39.669]],.006,m.tiles);
  slab([[5.5,north],[5.665,-49.453],[10.595,-50.261],[10.595,-45.343],[outer,-45.129],[outer,north]],.006,m.tiles);
  slab([[5.665,-49.292],[5.729,-50.71],[10.595,-51.383],[10.595,-50.101]]);
  for(const side of pair) {
    const z=side<0?-43.68:-45.453;
    for(const i of seq(4)) {
      const x=side<0?-11.5-i*.992:6.216+i*.795;
      const t=side<0?z+i*.264:z-2.07-i*.125;
      const f=localFace(x,t,side<0?-.263:-.15);
      panel(g,f,[.112,.014,2.11],[0,.018,0],m.white);
    }
  }
  for(const [x,z] of [[-19.66,-33.606],[-41.38,-24.656],[16.858,-41.282],[39.741,-46.712]]) {
    lowLamp(k,x,z);
    light.shade([x,ground,z],.612,.612);
  }
}

function lowLamp({m,g,barrel,light}:Works,x:number,z:number) {
  const p=(h:number):Vec3=>[x,h+ground,z];
  barrel(p(.119),.163,.247,m.iron,.142);
  barrel(p(1.484),.069,2.721,m.iron,.045);
  for(const y of [.251,.347,2.749])barrel(p(y),.084,.047,m.steel);
  barrel(p(2.801),.081,.185,m.iron,.163,12);
  barrel(p(2.916),.226,.071,m.lamp,.322,16);
  barrel(p(2.983),.344,.065,m.iron,.317,16);
  barrel(p(3.061),.318,.094,m.steel,.071,16);
  for(const s of pair)g.beam([x+.166*s,ground+2.885,z],[x+.254*s,ground+2.986,z],.019,m.iron);
  light.lamp(p(.01),5.86,.371);
}

// The rounded tiled sill, wall and first rows of paving are a continuous
// surface on South Suzhou Road. Use the square joints seen in photographs,
// wrapping the courses around the cove rather than projecting onto XZ.
function southWall(k:Works,line:Plan) {
  const {m,quad,g,light}=k;
  const profile:Plan=[[-.218,-.242],[-.218,1.178],[-.197,1.216],[-.164,1.235],
    [-.136,1.242],[.147,1.242],[.189,1.228],[.217,1.198],[.221,1.167],
    [.221,.353],[.235,.295],[.264,.255],[.304,.225],[.355,.218],[.981,.218]];
  const pt=(i:number,j:number):Vec3=>{
    const [d,y]=profile[j],[x,z]=offsetPoint(line,i,d);
    return [x,y,z];
  };
  const uv=(u:number,v:number):Point=>[u*.60/.116,v*.30/.116];
  let u=0;
  for(let i=1;i<line.length;i++) {
    const span=length(line[i],line[i-1]),right=u+span;
    let v=0;
    for(let j=1;j<profile.length;j++) {
      const t=v+length(profile[j],profile[j-1]);
      quad(m.terrazzo,pt(i-1,j-1),pt(i-1,j),pt(i,j),pt(i,j-1),
        [uv(u,v),uv(u,t),uv(right,t),uv(right,v)]);
      v=t;
    }
    u=right;
    const f=centre(line[i-1],line[i]);
    const n=Math.max(1,Math.round(span/2.875));
    for(const j of seq(n)) {
      const x=((j+.5)/n-.5)*span;
      panel(g,f,[.174,.017,.144],[x,.219,.469],m.iron);
      panel(g,f,[.103,.015,.092],[x,.228,.469],m.wash);
      light.lamp(f(x,.217,.593),2.312,.159);
    }
    if(i===3||i===7)lifebuoy(k,f,.102*span,-1);
  }
  for (const i of [0,line.length-1]) {
    const f=centre(line[Math.max(i-1,0)],line[Math.min(i+1,line.length-1)]);
    const end=(i===0?-1:1)*length(line[i],line[i===0?1:i-1])*.5;
    panel(g,f,[.041,1.459,.417],[end,.492,0],m.granite);
  }
}

// The south-bank path (way/1467932130) has no road junction with the
// bridge. Keep a separate lower footway and the crossing further south.
// Levels and the small shift towards the water are estimates. The fixed
// road and water meshes have no terrain survey beneath this opening.
function southBank(k:Works) {
  const {m,g,quad,light}=k;
  const line:Plan=[
    [-37.48,42.213],[-30.257,39.478],[-25.054,38.178],[-16,35.682],
    [-10.6,31.57+skew*10.6],[10.6,31.57-skew*10.6],
    [16,27.907],[23.233,26.109],[32.956,23.682],
  ];
  const rear=[47.683,44.716,43.592,40.309,33.932+skew*10.6,
    33.932-skew*10.6,32.472,31.764,28.128];
  for(let i=1;i<line.length;i++) {
    const [a,u]=line[i-1],[b,v]=line[i],l=rear[i-1],r=rear[i];
    quad(m.paving,[a,ground,u],[a,ground,l],[b,ground,r],[b,ground,v]);
    quad(m.pier,[a,-.244,l],[b,-.244,r],[b,ground,r],[a,ground,l]);
    if(i===1)quad(m.pier,[a,-.244,u],[a,-.244,l],[a,ground,l],[a,ground,u]);
    if(i===line.length-1)quad(m.pier,[b,-.244,v],[b,ground,v],[b,ground,r],[b,-.244,r]);
  }
  southWall(k,line);
  const guide=centre([-10.6,rear[4]],[10.6,rear[5]]);
  const run=2*10.6*Math.hypot(1,skew);
  panel(g,guide,[run,1.559,.176],[0,.797,.069],m.quay);
  panel(g,guide,[run,.14,.205],[0,.141,.056],m.pier);
  panel(g,guide,[run,.062,.088],[0,1.35,-.048],m.iron);
  panel(g,guide,[run-.18,.029,.046],[0,1.324,-.086],m.wash);
  g.beam(guide(-run/2,.904,-.152),guide(run/2,.904,-.152),.052,m.steel,.052,true);
  for (const dir of pair) {
    const end=dir*run/2;
    g.beam(guide(end,.904,-.152),guide(end,.904,.045),.052,m.steel,.052,true);
  }
  for (const u of evenly(-run/2+.19,run/2-.19,12)){
    panel(g,guide,[.042,.053,.153],[u,.897,-.084],m.iron);
    light.lamp(guide(u,.21,-.647),2.51,.122);
    light.shade(guide(u,.21,-.373),1.74,1.599,.13,.386);
  }
  // Footways along the two bridge returns meet the lower promenade
  // at the taper. No foundations or planting are added to the east park.
  for(const side of pair) {
    const a=side*10.6,b=side*16;
    const lo=side<0?rear[4]:rear[5],hi=side<0?rear[3]:rear[6];
    const points:Plan=[[side*outer,33.932-skew*side*outer],[a,lo],[b,hi],[side*(side>0?14.32:16),side>0?34.88:45.72],
      [side*(side>0?10.598:14.375),side>0?39.909:48.252],
      [side*13.461,54.346],[side*13.22,62.786],[side*outer,62.786],[side*outer,62.04]];
    g.extrude({points},-.21,ground+.21,m.path);
  }
  for (const [x,z] of [[-34.5,44.565],[-19.38,39.214],[21.361,30.97],[31.372,27.517]])lowLamp(k,x,z);
}

export function creekBanks(k:Works) {
  postalBank(k);
  southBank(k);
}
