import { type Face, type Plan } from './space-shanghai-block';
import { at, soffit } from './space-shanghai-w-hotel-kit';
import { circle, kitchen, kitchenY, samples, type Dining } from './space-shanghai-w-dining-kit';
import { showKitchen } from './space-shanghai-w-dining-pass';
import { bottle, cafeTable } from './space-shanghai-w-dining-tables';

const ceiling = soffit-.112-kitchenY;

// A black tile return at the end of the existing west screen. Thin white
// ceramic strokes suggest the old river craft, lane lights and factory
// windows of Hongkou. No image, lettering or traced artwork is applied.
function hongkou(k: Dining) {
  const { m, box }=k;
  const f=at(kitchen,-16.884,85.284);
  box(f,[10.612,ceiling,.218],[0,ceiling/2,0],m.shadow);
  box(f,[10.576,.938,.128],[0,.477,.169],m.walnut);
  box(f,[10.6,.069,.156],[0,.962,.179],m.brass);
  for(let i=-14;i<=14;i++) box(f,[.011,3.693,.009],[i*.356,2.889,.111],m.coal);
  for(let i=0;i<=10;i++) box(f,[10.51,.012,.012],[0,1.094+.356*i,.109],m.coal);
  for(const h of [1.021,4.734]) box(f,[10.548,.037,.081],[0,h,.137],m.filament);
  const stroke=(p:Plan,w=.033,ink=m.china) => k.inlay(f,p,w,.117,ink);
  // The art is composed at the size of the fitted wall.
  for(let j=0;j<4;j++) {
    stroke(samples(25,i=>[-4.998+i*.416,1.218+j*.128+.042*Math.sin(i*1.737+j*.837)]),.018);
  }
  stroke([[-4.91,2.126],[-4.408,1.721],[-2.19,1.737],[-1.596,2.134],[-2.021,2.012],[-4.115,2.002],[-4.91,2.126]],.053);
  stroke([[-4.022,2.013],[-3.912,2.349],[-2.67,2.349],[-2.418,2.045]],.036);
  stroke([[-3.661,2.368],[-3.661,3.791],[-2.739,2.451],[-3.639,2.431]],.037);
  stroke([[-3.838,3.44],[-4.444,2.483],[-3.844,2.497],[-3.838,3.44]],.027);
  for (let j=0;j<3;j++) {
    const x=1.464+j*1.077;
    stroke([[x,1.821],[x,3.289],[x+.651,3.692],[x+.651,3.23],[x+1.069,3.294],[x+1.069,1.966]]);
    for (let r=0;r<2;r++)for(let c=0;c<2;c++) {
      const a=x+.184+.396*c, h=2.121+.511*r;
      stroke([[a,h],[a,h+.295],[a+.264,h+.295],[a+.264,h]],.025);
    }
  }
  for(const x of [-1.684,-.52,.643]) {
    stroke([[x,1.709],[x,3.041],[x+.059,3.318],[x+.186,3.53],[x+.533,3.59],[x+.637,3.408]],.04);
    stroke([[x+.478,3.281],[x+.628,3.432],[x+.835,3.289],[x+.478,3.281]],.026,m.honey);
    for (const yy of [1.891,2.183]) stroke([[x-.113,yy],[x+.126,yy]],.053);
  }
  for(const y of [3.934,4.031]) {
    stroke(samples(28,i=>[-4.938+i*.371,y+.171*Math.sin(i*.428)]),.024);
  }
  for(const x of [-2.38,.091,2.171,3.843]) {
    stroke([[x-.22,4.383],[x,4.238],[x+.238,4.375]],.038);
  }
  box(f,[.236,ceiling,.419],[5.377,ceiling/2,-.031],m.brass);
  box(f,[.22,ceiling,16.391],[-5.193,ceiling/2,8.297],m.walnut);
  for(let i=0;i<=12;i++) box(f,[.088,ceiling-.033,.046],[-5.069,ceiling/2,.466+1.29*i],m.brass);
  for(const x of [-4.302,4.291]) {
    box(f,[.119,.126,14.85],[x,4.405,7.45],m.coal);
    for(const v of [.849,6.784,13.6]) box(f,[.049,ceiling-4.437,.05],[x,(ceiling+4.437)/2,v],m.coal);
  }
  for(let j=0;j<17;j++) {
    const v=.71+j*.836;
    box(f,[8.931,.166,.073],[0,4.28,v],m.oak);
    if (j%4===0) box(f,[7.881,.044,.079],[.012,4.195,v],m.opal);
  }
}

function kettleColumn(k:Dining, f:Face, angle:number) {
  const { m, disc, batch, turned }=k;
  disc(f(0,.121),.406,.242,m.coal,12,.422);
  disc(f(0,.252),.447,.038,m.brass,12,.419);
  // Stacked everyday objects cast in gold, as described by SEGD.
  for(let j=0;j<3;j++) {
    const h=.271+j*.951, b=at(f,0,0,angle+j*1.496);
    turned(b(0,h),[[.162,0],[.359,.166],[.363,.199],[.292,.227]],m.brass,12,true);
    turned(b(0,h+.224),[[.224,0],[.273,.165],[.237,.312],[.143,.389]],m.honey,12);
    disc(b(0,h+.633),.099,.043,m.brass,10,.186);
    disc(b(0,h+.684),.079,.079,m.honey,8,.041);
    batch(m.honey).chain([b(.187,h+.312),b(.386,h+.349),b(.519,h+.541)],.086,6);
    batch(m.brass).chain(samples(7,i=>b(-.199-.191*Math.sin(i*Math.PI/6),h+.434+.168*Math.cos(i*Math.PI/6))),.046,6);
    disc(b(0,h+.735),.25,.039,m.honey,10,.223);
    disc(b(0,h+.847),.144,.215,m.brass,10,.235);
  }
  const h=3.125;
  disc(f(0,h),.348,.051,m.honey,12,.184);
  for(let i=0;i<6;i++) {
    const t=i*circle/6;
    batch(m.honey).strut(f(.087*Math.cos(t),h,.085*Math.sin(t)),f(.298*Math.cos(t),h+.462+.176*(i%2),.298*Math.sin(t)),.029,6);
  }
}

// No second counter. Fit the bottle shelves behind the seven existing
// bar stools, on the inside of the marble columns at u=9.447.
function backBar(k:Dining) {
  const { m,box,disc }=k;
  const f=at(kitchen,8.743,59.22,Math.PI/2);
  box(f,[9.816,3.503,.159],[0,1.753,0],m.coal);
  for(const u of [-4.772,-2.386,0,2.386,4.772]) {
    box(f,[.052,3.503,.434],[u,1.755,.195],m.brass);
  }
  box(f,[9.732,.954,.573],[0,.487,.284],m.walnut);
  for(const h of [1.166,1.922,2.678]) {
    box(f,[9.691,.068,.358],[0,h,.228],m.oak);
    box(f,[9.631,.027,.033],[0,h-.031,.411],m.filament);
    for(let j=0;j<4;j++) {
      const u=(j-1.5)*2.386;
      bottle(k,f,u-.331,h+.034,.227,Math.floor(h*9)+j);
      bottle(k,f,u+.207,h+.034,.228,Math.floor(h*6)+j);
    }
  }
  for(let i=-3;i<=3;i++) {
    const x=i*1.543;
    disc(f(x,1.114,2.241),.097,.015,m.blue,8);
    k.turned(f(x,1.122,2.241),[[.039,0],[.046,.077],[.041,.081],[.037,.017]],m.china,8,true);
  }
}

export function kitchenTable(k:Dining) {
  showKitchen(k,at(kitchen,-8.618,59.251,-Math.PI/2),ceiling,true);
  backBar(k);
  kettleColumn(k,at(kitchen,-3.148,66.693),.34);
  kettleColumn(k,at(kitchen,3.183,66.693),2.72);
  hongkou(k);
  for(const [x,v,t,n] of [[-18.739,89.63,.273,4],[-11.391,89.54,-.223,2],[-16.772,95.478,.42,4],
    [-11.351,95.262,-.331,2],[-18.702,100.689,.396,2]]) {
    const f=at(kitchen,x,v,t);
    cafeTable(k,f,k.m.amber,n);
    k.batch(k.m.coal).strut(f(0,2.656),f(0,ceiling),.025,6);
    k.disc(f(0,2.635),.116,.195,k.m.brass,8,.303);
    k.disc(f(0,2.504),.296,.084,k.m.opal,10,.193);
  }
}
