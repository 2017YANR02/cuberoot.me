import * as THREE from 'three';
import { panel, type Face } from './space-shanghai-block';
import { along, exhibit, legend, plate, stations, type Finish, type Gallery } from './space-shanghai-sh-tower-base-kit';
import { towerComparison } from './space-shanghai-sh-tower-base-compare';
import { profile } from './space-shanghai-sh-tower-base-city';

// The mirrored projection niche is modelled as two curved reflector surfaces
// around a narrow centre ledge. Its colours represent a static moment of the
// projection. No projector texture, media file or extra reflection pass.
function eye(k:Gallery) {
  const {g,m,q}=k;
  const f=exhibit(95.34,1,.135);
  const rings=36;
  const radius=(u:number)=>Math.sqrt(Math.max(.003,1-(u/3.63)**2));
  const lens=(u:number,t:number,d=0)=>f(u,1.904+t*radius(u),.281+d+.461*radius(u)*Math.cos(t*.916));
  for(let i=0;i<rings;i++){
    const u=7.24*i/rings-3.62,v=7.24*(i+1)/rings-3.62;
    plate(q.ink,f,u,.03,v,3.851,.029);
    for(const side of [-1,1]) {
      const x=side<0?v:u,z=side<0?u:v;
      for(const [j,tone] of (['indigo','blue','indigo','felt','indigo'] as Finish[]).entries()) {
        const t=side*(j*.283+.024),r=t+side*.283;
        q[tone].quad(lens(x,t),lens(z,t),lens(z,r),lens(x,r));
      }
      q.gold.strut(lens(x,side*1.438),lens(z,side*1.438),.021);
      const curve=(a:number,t:number)=>lens(a,t+.094*Math.sin(a*2.1)+.078*Math.sin(a*3.134),.021);
      const c=side*(.477+.067*Math.sin((x+3.62)*2.7));
      const d=side*(.477+.067*Math.sin((z+3.62)*2.7));
      q.yellow.quad(curve(x,c),curve(z,d),curve(z,d+side*.052),curve(x,c+side*.052));
    }
    q.gold.strut(lens(u,0),lens(v,0),.033);
  }
  // The illuminated city and its inverted reflection share the curved lens.
  for(const side of [-1,1]) {
    const face:Face=(u,h,d=0)=>lens(side*u,side*(.053+h),.047+d);
    for(const [tower,x,h] of [['pearl',-1.573,.873],['jinmao',.281,.782],['swfc',.641,.91],
      ['tower',1.228,1.17]] as const) {
      profile(k,face,tower,x*side,0,h,.012,side>0?'milk':'blue');
    }
  }
  for(let j=0;j<5;j++){
    const x=(j-2)*1.058;
    panel(g,f,[.226,.189,.32],[x,3.736,.467],m.ink);
    panel(g,f,[.161,.094,.043],[x,3.689,.636],m.silver);
    q.milk.strut(f(x,3.664,.627),f(x,3.664,.699),.057,8);
  }
  for(const h of [.076,3.776]) {
    const line=Array.from({length:24},(_,j)=>f(-3.593+j*.312,h,.166));
    q.ink.chain(line,.138,4,false,.156);
  }
}

function memorabilia(k:Gallery) {
  const {g,m,q}=k;
  const at=exhibit(105.4,-1,.207);
  const f:Face=(u,h,d=0)=>at(u,h,d);
  // Three adjacent vitrines. Segmented returns fit the inner radius without
  // pushing the ball or the two cues through the masonry.
  for(let i=-3;i<=3;i++) {
    const u=i*.844;
    panel(g,f,[.849,2.93,.089],[u,1.739,.022],m.felt);
    for(const y of [.358,3.076])panel(g,f,[.854,.091,.601],[u,y,.297],m.ink);
    plate(q.case,f,u-.419,.402,u+.419,3.029,.562);
    q.light.strut(f(u-.418,3.019,.121),f(u+.418,3.019,.121),.029);
    q.ink.strut(f(u+.421,.372,.561),f(u+.421,3.036,.561),.021);
  }
  for(const side of [-1,1])panel(g,f,[.071,2.911,.603],[2.951*side,1.739,.298],m.ink);
  for(const u of [-1.354,-.133,.882,1.387]) {
    panel(g,f,[.248,.069,.024],[u,1.261,.128],m.alabaster);
    plate(q.mortar,f,u-.082,1.257,u+.08,1.268,.146);
    panel(g,f,[.12,.039,.169],[u,1.337,.195],m.silver);
  }
  // Leather ball suspended on a small bracket, with recessed seam paths.
  const p=f(-1.354,1.785,.257);
  g.add(new THREE.SphereGeometry(.127,20,12),m.brick,p);
  const ball=([a,b,c]:number[])=>[p[0]+a*.128,p[1]+b*.128,p[2]+c*.128] as [number,number,number];
  for(const angle of [0,.866,Math.PI/2]) {
    const ring=Array.from({length:28},(_,i)=>{
      const a=i*Math.PI/14;
      return ball([Math.cos(a),Math.sin(a)*Math.cos(angle),Math.sin(a)*Math.sin(angle)]);
    });
    q.ink.chain(ring,.0034,4,true);
  }
  q.silver.strut(f(-1.354,1.667,.263),f(-1.354,1.667,.088),.043,6);
  panel(g,f,[.241,.022,.134],[-1.354,1.656,.218],m.ink);
  // The opposed blades of the torch twist around a narrow handle.
  for(const side of [-1,1]){
    const fin=(j:number,t:number)=>{
      const a=j*.092+t*2.793+(side<0?Math.PI:0);
      const r=.025+.054*(j/18)**1.92;
      return f(-.133+Math.cos(a)*r,1.418+j*.045, .218+Math.sin(a)*r);
    };
    for(let j=0;j<18;j++)for(let i=0;i<5;i++){
      const ink=side>0?q.white:q.gold;
      ink.quad(fin(j,i/5),fin(j+1,i/5),fin(j+1,(i+1)/5),fin(j,(i+1)/5));
    }
  }
  panel(g,f,[.176,.063,.163],[-.133,1.821,.164],m.case);
  // Ivory tips, a black ferrule and textured lower shaft on the two cues.
  for(const [i,u] of [.882,1.387].entries()){
    const x=u+.007;
    for(const [y,w,r,mat] of [[.571,.352,.022,m.ink],[.928,.131,.019,m.gold],[1.063,1.178,.013,m.alabaster],
      [2.241,.021,.009,m.silver]] as const) {
      g.add(new THREE.CylinderGeometry(r*.74,r,w,8,1,true),mat,f(x,y+w/2,.231));
    }
    for(const y of [.886,1.917]) {
      panel(g,f,[.094,.031,.183],[x,y,.154],m.case);
      q.silver.strut(f(x-.059,y,.257),f(x+.061,y,.257),i?.013:.011);
    }
  }
  for(const u of [-2.299,2.272]) {
    panel(g,f,[.496,1.231,.094],[u,1.581,.082],m.mortar);
    for(const y of [1.248,1.727]){
      plate(q.alabaster,f,u-.157,y,u+.157,y+.263,.135);
      for(let j=0;j<4;j++)plate(q.stone,f,u-.091,y+.084+j*.021,u+.111,y+.092+j*.021,.142);
    }
  }
}

// 24 individually framed sectors in four seasonal families. Keep the entire
// walking surface flat, including the flush brass perimeter inlay.
function calendar({q}:Gallery) {
  const middle=stations.fourth+8.01;
  const tau=2*Math.PI;
  const p=(t:number,r:number,h:number)=>along(middle+r*Math.cos(t),h,r*Math.sin(t));
  const dome=(t:number,r:number)=>p(t,r,4.524-1.176*(r/3.34)**2.24);
  const colours:Finish[]=['jade','blue','yellow','indigo'];
  const secondary:Finish[]=['pink','milk','red','blue'];
  for(let i=0;i<24;i++){
    const season=Math.floor(i/6),angle=tau*i/24;
    const frame=Array.from({length:8},(_,j)=>dome(angle,.19+.446*j));
    q.gold.chain(frame,.041);
    for(let j=0;j<3;j++){
      const a=angle+tau*j/72,b=angle+tau*(j+1)/72;
      q.milk.triangle(dome(a,0),dome(a,.19),dome(b,.19));
      for(let k=0;k<7;k++){
        const r=.19+.446*k,s=r+.446;
        const ink=k===0||k===6?q.silver:k===2||j===1?q[colours[season]]:q[secondary[season]];
        ink.quad(dome(a,r),dome(a,s),dome(b,s),dome(b,r));
      }
      q.felt.quad(dome(a,3.312),p(a,3.312,3.173),p(b,3.312,3.173),dome(b,3.312));
      q.light.strut(p(a,3.302,3.176),p(b,3.302,3.176),.037);
      q.gold.quad(p(a,3.14,.004),p(b,3.14,.004),p(b,3.181,.004),p(a,3.181,.004));
    }
    const t=angle+tau/48;
    const lo=2.91+.073*Math.cos(i*1.309);
    q.gold.strut(p(t,3.245,lo),p(t,3.245,3.201),.015);
    q[colours[season]].quad(p(t,3.243,lo-.163),p(t-.022,3.231,lo-.062),
      p(t,3.245,lo+.023),p(t+.022,3.231,lo-.062));
    q.gold.strut(p(t,3.05,.006),p(t,3.223,.006),.012);
  }
}

export function galleryArt(k:Gallery) {
  towerComparison(k);
  eye(k);
  memorabilia(k);
  calendar(k);
  const f=exhibit(stations.fourth+15.283,-1,.122);
  panel(k.g,f,[3.811,.592,.181],[0,1.847,.066],k.m.ink);
  legend(k,f,'B2',-1.304,1.845,.167,.516,.221);
  legend(k,f,'118 F',.127,1.843,.167,1.332,.207);
  k.q.milk.strut(f(1.106,1.844,.178),f(1.637,1.844,.178),.029);
  for(const side of [-1,1])k.q.milk.strut(f(1.483,1.844+.133*side,.178),f(1.637,1.844,.178),.029);
}
