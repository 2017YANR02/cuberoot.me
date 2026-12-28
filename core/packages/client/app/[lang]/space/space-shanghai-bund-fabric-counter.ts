import type { Face } from './space-shanghai-block';
import { pi, shift, type Market } from './space-shanghai-bund-fabric-kit';
import { swatches } from './space-shanghai-bund-fabric-tailors';
import type { Members } from './space-shanghai-tower-members';

// The table and tools are sized to be seen close up from the fitting aisle.
export function cuttingTable(k:Market, f:Face, x:number, floor:number, d:number) {
  const p=shift(f,x,d), {m,box}=k;
  const top=floor+.886;
  box(m.wood,p,0,top-.039,0,1.622,.078,.756);
  for (const side of [-1,1]) {
    box(m.steel,p,.688*side,top-.482,0,.051,.812,.663);
    box(m.taupe,p,.688*side,top-.861,0,.059,.042,.7);
  }
  box(m.wood,p,0,top-.515,0,1.348,.044,.574);
  swatches(k,p,-.324,top-.492,-.009,2,5);
  swatches(k,p,.329,top-.492,-.006,4,4);
  // Half a paper bodice pattern, a folded length of worsted and a chalk mark.
  box(m.navy,p,-.1,top+.013,.027,1.284,.026,.638);
  const a=(u:number,z:number,h=.029)=>p(u,top+h,z);
  const pattern=[[-.61,-.207],[-.203,-.149],[-.183,.114],[-.295,.114],
    [-.399,.195],[-.403,.232],[-.57,.263],[-.569,.193],[-.613,.162]];
  for(let j=0;j<pattern.length;j++){
    const [u,z]=pattern[j],[v,w]=pattern[(j+1)%pattern.length];
    m.ivory.triangle(a(-.448,.053),a(u,z),a(v,w));
  }
  for(let j=0;j<8;j++) {
    const z=-.113+.044*j;
    m.taupe.strut(a(-.516,z,.032),a(-.513,z+.026,.032),.005);
  }
  m.ivory.strut(a(-.15,-.224),a(-.126,.28),.006);
  m.ivory.triangle(a(-.056,.184),a(.004,.133),a(-.007,.209));
  // Two intersecting steel blades, brass hinge and offset finger loops.
  for(const side of [-1,1]) {
    m.silver.triangle(a(.023,-.017+side*.074,.035),a(.309,-.004,.035),a(.293,-.042*side,.035));
    m.steel.strut(a(.284,-.021*side,.035),a(.351,-.063*side,.035),.016);
    const u=.39+(side<0 ? .044 : 0), w=side<0 ? .074 : .049;
    const grip=(i:number)=>a(u+w*Math.cos(i*pi/6),-.073*side+.037*Math.sin(i*pi/6),.035);
    for(let j=0;j<12;j++) m.steel.strut(grip(j),grip(j+1),.014);
  }
  m.gold.strut(a(.246,.002,.027),a(.246,.002,.053),.021,6);
  // The tape lies across the table, rolls over its front edge and hangs free.
  const tape=(u:number,t:number) => t<.57 ? a(u,-.187+t,.004) : a(u,.383,.574-t);
  for(const [lo,hi] of [[0,.57],[.57,1.238]]) {
    m.saffron.quad(tape(.588,lo),tape(.632,lo),tape(.632,hi),tape(.588,hi));
    for(let t=lo+.018,j=0;t<hi-.007;t+=.027,j++) {
      const tick=(u:number,v:number)=> t<.57 ? a(u,-.187+v,.007) : a(u,.386,.574-v);
      const end=j%4 ? .602 : .619;
      m.ink.quad(tick(.588,t),tick(end,t),tick(end,t+.004),tick(.588,t+.004));
    }
  }
}

export function sewingMachine(k:Market,f:Face,x:number,y:number,d:number) {
  const {m,box}=k, p=shift(f,x,d);
  box(m.wood,p,0,y+.804,0,1.058,.076,.603);
  for(const u of [-.412,.412]) box(m.steel,p,u,y+.386,0,.047,.772,.5);
  box(m.ink,p,0,y+.865,0,.685,.046,.345);
  box(m.plaster,p,.195,y+1.062,0,.145,.368,.236);
  box(m.plaster,p,-.017,y+1.188,0,.54,.139,.236);
  box(m.plaster,p,-.214,y+1.076,0,.148,.194,.173);
  m.steel.strut(p(-.211,y+.986),p(-.211,y+.89),.014);
  for(const [a,b,w] of [[.244,.318,.143],[.313,.339,.101]])
    m.silver.strut(p(a,y+1.175),p(b,y+1.175),w,10);
  box(m.wine,p,-.234,y+.898,0,.26,.018,.462);
  box(m.wine,p,-.234,y+.814,.311,.26,.188,.012);
  m.wine.quad(p(-.364,y+.89,.228),p(-.104,y+.89,.228),p(-.104,y+.903,.311),p(-.364,y+.903,.311));
  m.steel.strut(p(.12,y+1.221),p(.12,y+1.374),.016,5);
  m.wine.strut(p(.12,y+1.259),p(.12,y+1.344),.066,8);
  m.silver.strut(p(.12,y+1.337),p(-.225,y+1.26),.004);
}

// Mounts for colour books at the end of a run of stalls. Each strip turns
// over a brass ring. A small scallop exposes the colour on the page below.
export function shadeCard(k:Market,f:Face,x:number,y:number,d:number,seed:number) {
  const {m,cloth,box,facePanel}=k, p=shift(f,x,d);
  box(m.wood,p,0,y+1.417,0,1.142,1.373,.054);
  facePanel(m.ivory,p,0,y+1.42,.029,1.073,1.307);
  for(let j=0;j<4;j++) {
    const u=(j-1.5)*.248;
    for(let i=0;i<8;i++){
      const mid=y+1.906-.136*i;
      const b=cloth[(seed+j*3+i)%cloth.length];
      const top=.042+.003*i;
      b.quad(p(u-.107,mid+.065,top),p(u+.107,mid+.065,top),
        p(u+.107,mid-.065,top+.039),p(u-.107,mid-.065,top+.039));
      b.triangle(p(u+.107,mid-.065,top+.039),p(u-.107,mid-.065,top+.039),p(u,mid-.107,top+.027));
    }
    m.gold.strut(p(u,y+2.024,.018),p(u,y+1.933,.056),.014);
  }
}

export function ties(k:Market, f:Face, u:number, y:number, d:number, seed:number, backing:Members) {
  const {m,cloth,box}=k, p=shift(f,u,d);
  box(backing,p,0,y+.923,0,.69,1.846,.106);
  k.across(m.gold,p,-.323,.323,y+1.72,.071,.029);
  for(let j=0;j<6;j++) {
    const x=(j-2.5)*.105, b=cloth[(j*3+seed)%7], hem=y+.846+.067*(j%3);
    b.quad(p(x-.021,y+1.717,.096),p(x+.021,y+1.717,.096),p(x+.045,hem,.108),p(x-.045,hem,.108));
    b.triangle(p(x+.045,hem,.108),p(x-.045,hem,.108),p(x,hem-.048,.102));
    if(j%2) for(let g=0;g<3;g++){
      const h=hem+.082+g*.116;
      m.gold.quad(p(x-.036,h,.112),p(x+.036,h+.046,.112),p(x+.036,h+.055,.112),p(x-.036,h+.009,.112));
    }
  }
}
