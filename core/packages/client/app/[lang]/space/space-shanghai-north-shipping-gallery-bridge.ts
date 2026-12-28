import type { Face } from './space-shanghai-block';
import { localFace } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { both, pi, seq, type Gallery } from './space-shanghai-north-shipping-gallery-kit';

const cx=-6.187, cz=-1.107, radius=3.451;
const panorama: Face = (u,h,d=0) => [cx+(radius-d)*Math.sin(u/radius),h,cz-(radius-d)*Math.cos(u/radius)];

// A static working-scale ship's bridge. The rim lighting, powder-blue
// binnacle and bank of sloping displays follow the Fudan simulator image.
export function bridge(room:Gallery) {
  const {m,box,drum,patch,light} = room;
  box(m.dark,[cx,2.015,-7.32],[7.381,4.03,.098]);
  box(m.dark,[-9.844,2.035,-1.68],[.172,4.07,11.422]);
  box(m.ink,[cx,4.065,-1.62],[7.337,.228,11.439]);
  box(m.gun,[cx,.026,-1.186],[7.249,.052,10.357]);
  box(m.dark,[cx,.059,-1.196],[7.233,.014,10.333]);
  for (const side of both) {
    const x=cx+side*3.514;
    box(m.ink,[x,2.032,-5.553],[.174,4.064,3.317]);
    // Pleated blackout returns at the two ends of the visual field.
    patch(m.linen,55,7,(u,v)=>{
      const h=.072+3.726*v;
      return [cx+side*(3.275+.101*Math.sin(u*18*pi+.22*v)),h,-.067+1.17*u];
    });
    box(m.ink,[cx+side*3.375,3.811,.494],[.358,.117,1.402]);
    light([cx+side*2.961,1.619,-1.953],.537);
  }
  drum(m.dark,[cx,3.774,cz],3.532,.197,64);
  for (const [i,r] of [3.368,2.812,2.267,1.721].entries()) {
    patch(i===2?m.white:m.violet,64,1,(a,b)=>{
      const t=2*pi*a, w=r+.055*(.5-b);
      return [cx+w*Math.sin(t),3.667,cz-w*Math.cos(t)];
    });
    for(const j of seq(8)) {
      const t=pi*j/4;
      light([cx+r*Math.sin(t),3.603,cz-r*Math.cos(t)],.097);
    }
  }
  skyline(room);
  for (const j of [-2,-1,0,1,2]) panel(room,j);
  wheel(room);
  // Rear service panel and a raised chart shelf under two reading lights.
  const rear=localFace(cx,3.999,pi);
  box(m.ink,[0,1.548,.075],[6.926,3.062,.098],rear);
  box(m.abyss,[0,1.612,.136],[4.227,1.43,.038],rear);
  for(const j of seq(10)) {
    const x=(j-4.5)*.403;
    box(m.sea,[x,1.611,.163],[.008,1.311,.011],rear);
  }
  for (const j of seq(5)) box(m.sea,[0,1.609+.285*(j-2),.163],[4.031,.008,.012],rear);
  for (const j of seq(3)) {
    const path=seq(25).map(i=>rear((i-12)*.157,1.618+.278*Math.cos(i*.37+j)+.222*(j-1),.197));
    (j===1?m.line:m.dawn).chain(path,.012);
  }
  box(m.teal,[0,.791,.319],[4.473,.097,.43],rear);
  for (const s of both) {
    box(m.gun,[s*1.879,.401,.337],[.166,.764,.301],rear);
    box(m.cloud,[s*1.373,2.413,.274],[.691,.054,.227],rear);
    box(m.white,[s*1.373,2.379,.32],[.622,.013,.067],rear);
    light(rear(s*1.373,2.328,.344),.438);
  }
}

function skyline({m,patch,light}:Gallery) {
  // A small, newly drawn harbour scenario on the simulator display, kept
  // inside its curved screen. These shapes have no world-space counterpart.
  const span=5.958;
  const layer=(mat:typeof m.ink,x:number,y:number,w:number,h:number,d:number,n=1)=>
    patch(mat,n,1,(u,v)=>panorama(x+w*(u-.5),y+h*(v-.5),d));
  layer(m.sea,0,.661,span*2,1.218,0,72);
  layer(m.cyan,0,1.391,span*2,.242,0,72);
  layer(m.dawn,0,2.616,span*2,2.208,0,72);
  layer(m.pale,0,1.561,span*2,.13,.013,72);
  for (const j of seq(39)) {
    const x=(j-19)*.296;
    const h=.197+.46*(.5+.5*Math.cos(j*2.091));
    layer(j%3===1?m.cloud:m.alloy,x,1.57+h*.5,.272,h,.032,3);
    layer(m.pale,x-.117,1.57+h*.5,.037,h,.044);
  }
  // A pale hotel with a rooftop radome, a low embankment and a ferry
  // provide the near-field cues visible above the simulator console.
  const tower=1.378;
  layer(m.pale,tower,2.269,1.332,1.368,.069,12);
  layer(m.amber,tower+.41,2.264,.609,1.324,.09,5);
  for(const i of seq(9)) {
    const x=tower+(i-4)*.137;
    layer(i>5?m.red:m.gold,x,2.268,.037,1.284,.109);
    for (let j=0;j<8;j++) layer(m.gun,x+.046,1.782+j*.14,.046,.066,.128);
  }
  layer(m.ink,tower,2.952,1.451,.074,.098,12);
  layer(m.cloud,tower-.112,3.009,.931,.067,.089,9);
  layer(m.gun,tower-.329,3.115,.248,.157,.093,3);
  for (const i of seq(12)) {
    const y=(i-5.5)/6;
    layer(m.red,tower-.324,3.313+y*.168,.491*Math.sqrt(1-y*y),.029,.128,6);
  }
  for(const x of [-4.663,-3.104,-.608,3.619]) {
    layer(m.pale,x,1.882,1.011,.592,.075,8);
    for(const j of seq(5)) layer(j===4?m.cloud:m.blue,x,1.688+j*.107,.931,.044,.093,8);
  }
  for(const i of seq(52)) {
    const x=(i-25.5)*.226;
    const y=1.611+.071*Math.cos(i*2.911);
    layer(i%3===0?m.teal:m.cyan,x,y,.189,.088,.15,2);
  }
  layer(m.alloy,0,1.538,11.831,.044,.17,72);
  layer(m.ink,0,1.493,11.831,.042,.179,72);
  const ferry=-1.989;
  layer(m.pale,ferry,1.284,1.471,.251,.217,12);
  layer(m.pale,ferry-.168,1.473,.947,.209,.223,9);
  layer(m.teal,ferry,1.213,1.47,.047,.226,12);
  for (const i of seq(9)) layer(m.gun,ferry-.624+i*.114,1.516,.071,.068,.239);
  for(const i of seq(58)) {
    const u=(i%17-8)*.644, h=.173+1.185*(.5+.5*Math.sin(i*13.851));
    layer(i%3===2?m.dawn:m.cyan,u+.163*Math.sin(i*29),h,.381+.267*Math.cos(i),.016,.022,4);
  }
  light(panorama(.27,2.857,.325),.483);
}

function panel(room: Gallery,n:number) {
  const { m, box, drum, light }=room;
  const a=n*.36, R=1.966;
  const f0=localFace(cx+R*Math.sin(a),cz+.811-R*Math.cos(a),a);
  const f:Face=(x,y,d=0)=>f0(x*(1-d/R),y,d);
  const w=2*R*Math.tan(.18)-.009;
  // Tapered blue cabinets follow the arc. The working surface is horizontal,
  // the radar inset is raked back and the handrail is proud of the counter.
  box(m.ink,[0,.124,-.032],[w-.038,.112,.601],f);
  box(m.teal,[0,.512,-.03],[w,.682,.619],f);
  box(m.gun,[0,.521,.286],[w-.069,.589,.024],f);
  box(m.teal,[0,.526,.306],[w-.088,.567,.023],f);
  for (const j of seq(7)) box(m.gun,[0,.331+.029*j,.322],[.287,.012,.016],f);
  box(m.teal,[0,.894,.012],[w+.002,.087,.944],f);
  box(m.teal,[0,1.136,-.379],[w-.019,.426,.117],f);
  const slope:Face=(x,y,z=0)=>f(x,1.161+.772*y+.636*z,-.261-.636*y+.772*z);
  box(m.teal,[0,0,-.038],[w,.632,.083],slope);
  box(m.ink,[0,.022,.012],[.582,.464,.023],slope);
  box(m.abyss,[0,.022,.028],[.537,.411,.014],slope);
  const dial=(x:number,y:number,d=.044)=>slope(x,y,d);
  for(const i of seq(4)) {
    const r=(i+1)*.042;
    const ring=seq(19).map(k=>dial(-.034+r*Math.cos(pi*k/9),.022+r*Math.sin(pi*k/9)));
    (i%2===0?m.cyan:m.teal).chain(ring,.0037,4);
  }
  for (const j of seq(8)) {
    const t=pi*j/4;
    m.teal.strut(dial(-.034,.022),dial(-.034+.166*Math.cos(t),.022+.166*Math.sin(t)),.0036);
    box(j===n+3?m.gold:m.dawn,[.2,.163-j*.042,.047],[.053,.012,.008],slope);
    box(m.cloud,[-.231,.131-j*.034,.047],[.021,.009,.008],slope);
  }
  const angle=.731+1.156*n;
  m.line.strut(dial(-.034,.022,.053),dial(-.034+.081*Math.cos(angle),.022+.128*Math.sin(angle),.053),.006);
  box(m.ink,[0,-.241,.022],[.396,.024,.017],slope);
  for(const j of seq(6)) box(j===1?m.line:m.gun,[(j-2.5)*.052,-.242,.032],[.028,.012,.011],slope);
  box(m.gun,[-.111,.946,.159],[.287,.016,.242],f);
  box(m.ink,[.157,.947,.137],[.202,.019,.195],f);
  for(const x of [-.521,.521]) {
    const p=f(x*.147,.865,.451), q=f(x*.147,.807,.587);
    m.ink.strut(p,q,.033,6);
  }
  m.ink.strut(f(-w/2,.807,.592),f(w/2,.807,.592),.033,8);
  if(n===1) {
    for(const k of both) {
      const x=-.118+k*.063;
      box(m.ink,[x,.981,.16],[.063,.047,.214],f);
      m.alloy.strut(f(x,.995,.159),f(x,1.131,.196),.022,7);
      m.ink.strut(f(x-.041,1.137,.199),f(x+.041,1.137,.199),.037,9);
      box(m.red,[x,1.155,.193],[.039,.008,.012],f);
    }
  } else if(n!==-1) for(const j of seq(12)) {
    const x=-.211+j%4*.067, z=.084+.066*Math.floor(j/4);
    if (n===-2 && j%4===0) drum(m.ink,f(x,.977,z),.021,.043,8);
    else box(j===n+4?m.red:j%3===0?m.cloud:m.ink,[x,.962,z],[.042,.014,.043],f);
  }
  for(const j of seq(6)) box(j===1?m.red:j%3===1?m.gold:m.gun,
    [.102+j%3*.056,.967,.097+Math.floor(j/3)*.058],[.038,.014,.044],f);
  light(f(0,1.279,.082),.09);
}

function wheel({ m, drum, box }:Gallery) {
  const hub:Vec3=[cx+.078,1.013,cz-.501];
  const at=(u:number,v:number,w:number):Vec3=>[hub[0]+u,hub[1]+.79*v+.613*w,hub[2]-.613*v+.79*w];
  m.gun.strut(at(0,0,-.252),at(0,0,.059),.081,10);
  m.ink.strut(at(0,0,.051),at(0,0,.092),.109,14);
  m.alloy.strut(at(0,0,.092),at(0,0,.099),.076,14);
  m.ink.chain(seq(24).map(i=>at(.178*Math.cos(pi*i/12),.178*Math.sin(pi*i/12),.085)),.027,8,true);
  for (const i of seq(3)) {
    const a=pi*(.5+i*2/3);
    m.alloy.strut(at(0,0,.079),at(.176*Math.cos(a),.176*Math.sin(a),.081),.029,6);
  }
  const x=cx-.647, z=cz-.904;
  box(m.ink,[x,.97,z],[.224,.039,.255]);
  drum(m.gun,[x,1.012,z],.087,.054,14,.061);
  m.ink.strut([x,1.024,z],[x+.029,1.163,z+.038],.041,9);
  m.red.strut([x+.028,1.152,z+.036],[x+.036,1.188,z+.045],.061,9);
}
