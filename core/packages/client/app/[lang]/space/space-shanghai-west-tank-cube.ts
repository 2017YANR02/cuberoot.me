import type { Plot } from './space-xuhui-plot';
import type { Plan } from './space-shanghai-block';
import { ring } from './space-xuhui-kit';
import { facade, type Facade } from './space-xuhui-elements';
import { deck, innerFour as r, pair, spot } from './space-shanghai-west-tank-kit';
import { fourth, fourFloors as floors, terraceSoffit } from './space-shanghai-west-tank-plan';
import { lining } from './space-shanghai-west-tank-lining';
import { westStair, circulation } from './space-shanghai-west-tank-stairs';

function whiteCube(p:Plot, y:number, h:number) {
  // Three corner openings, matching the L-shaped northwest display wall
  // and two detached hanging walls in OPEN's ground and upper floor plans.
  for(const [x,z,w,d] of [[-8.49,-.993,.542,14.96],[-.971,-8.487,14.49,.526],
    [8.481,0,.618,12.683],[0,8.462,12.452,.714]]){
    p.box('joint',x,y+.053,z,w-.071,.106,d-.071);
    p.box('gesso',x,y+(h+.077)/2,z,w,h-.077,d);
    p.box('milk',x,y+.088,z,w+.006,.013,d+.006);
  }
  for(const s of pair) {
    p.box('track',s*5.732,y+.279,8.099,.256,.127,.036);
    for(const t of pair)p.box('carbon',s*5.732+t*.058,y+.282,8.079,.056,.059,.008);
  }
}

function lights(p:Plot, y:number, ceiling:number) {
  const recess:Plan=[[-4.896,-4.896],[4.896,-4.896],[4.896,4.896],[-4.896,4.896]];
  p.g.extrude({points:ring(0,0,r+.012,144),holes:[westStair,recess]},
    ceiling,.207,p.finishMaterial('gesso'));
  p.box('carbon',0,ceiling+.18,0,9.801,.059,9.801);
  for(const axis of pair){
    p.box('track',0,ceiling+.033,axis*4.88,9.738,.071,.032);
    p.box('track',axis*4.88,ceiling+.033,0,.032,.071,9.795);
    for(const u of [-6.748,6.748]) {
      if(axis>0)p.box('track',u,ceiling-.008,0,.049,.021,15.21);
      else p.box('track',0,ceiling-.008,u,15.21,.021,.049);
    }
  }
  // Independent black-void grid and white perimeter rails as seen from
  // the east porthole. The cones come from actual ceiling fixtures.
  for(let j=-3;j<=3;j++){
    const z=j*1.386;
    p.box('track',0,ceiling+.083,z,9.796,.065,.077);
    for(let i=0;i<3;i++){
      const x=(i-1)*3.411+(j%2===0?.425:-.242);
      p.box('carbon',x,ceiling+.038,z,.202,.097,.09);
      spot(p,[x,ceiling+.004,z],[x*1.59,y,j*2.76],'milk',.912);
    }
  }
  for (const s of pair){
    for(let j=-2;j<=2;j++) {
      const u=j*2.569;
      p.box('carbon',u,ceiling-.039,s*6.748,.194,.055,.053);
      p.box('carbon',s*6.748,ceiling-.039,u,.053,.055,.194);
      spot(p,[u,ceiling-.052,s*6.748],[u,y+1.543,s*8.18],'milk',.916);
      spot(p,[s*6.748,ceiling-.052,u],[s*8.16,y+1.528,u],'milk',.916);
    }
    p.box('track',10.79,ceiling-.013,2.349*s,.061,.027,4.676);
    for(let j=0;j<3;j++){
      const z=s*(j+.5)*1.496;
      spot(p,[10.79,ceiling-.021,z],[8.949,y+1.93,z],'milk',.706);
    }
  }
  // The continuous ceiling is stopped at the western stair opening.
  for(let j=0;j<9;j++){
    const x=-6.48+j*1.62, z=-10.041;
    if(j%2===0)p.box('opal',x,ceiling-.024,z,.131,.046,.123);
    p.box('track',x,ceiling-.031,10.164,.421,.067,.086);
  }
}

// Original relief prints in the proportions of the hanging work visible
// opposite the bench. The inked colour layers sit on separate planes.
function canvas(p:Plot,f:Facade,u:number,h:number,w:number,b:number,phase:number,blue=false){
  f.box('carbon',u,h,0,w+.048,b+.048,.048);
  f.box('paper',u,h,.028,w+.012,b+.011,.029);
  const colors=blue?
    ['paper','indigo','track','turquoise','milk','ochre','carbon','indigo','turquoise','chalk stone','track']:
    ['indigo','ochre','clay','vermilion','earth','ochre','paper','track','vermilion','clay','indigo'];
  const xy=(i:number,j:number,depth:number)=>{
    const a=i/45;
    const frequency=.46+.27*Math.cos(.7*j+phase);
    const sine=Math.sin((a*7.47+phase)*frequency+j*.14);
    const broken=.012*Math.sin(59*a+.68*j+phase)+.017*Math.sin(13.2*a+.56*j);
    const t=j/colors.length;
    const q=t+Math.sin(Math.PI*t)*(.042*sine+broken+.102*Math.cos(4.3*a+phase));
    return f.at(u+w*(a-.5)*.963,h+b*(q-.5)*.944,depth);
  };
  for(const [j,k] of colors.entries()){
    for(let i=0;i<45;i++){
      const z=.046+.00051*j;
      p.quad(k,xy(i,j,z),xy(i+1,j,z),xy(i+1,j+1,z),xy(i,j+1,z));
      if((i*5+j)%7===0 && j>0)
        p.beam(blue?'ochre':'paper',xy(i,j,.053),xy(i+1,j,.053),.007,4,.005);
    }
  }
  for(let i=0;i<44;i++){
    const a=(i+.5)/44;
    const t=.49+.133*Math.sin(a*7.53+phase);
    const len=.017+.169*p.random();
    f.box(i%6===0?'vermilion':blue?'paper':'indigo',u+w*(a-.5)*.896,h+b*(t-.5),.057,
      w*.0067,b*len,.003);
  }
  f.box('paper',u+w/2+.269,h-.469,.013,.225,.139,.018);
  for(let i=0;i<4;i++)
    f.box('ink',u+w/2+.241,h-.427-.023*i,.024,i===0?.067:.137,i===0?.013:.005,.004);
}

function bench(p:Plot,x:number,y:number,z:number,a:number) {
  const f=facade(p,x,z,a);
  f.box('carbon',0,y+.419,0,2.846,.087,.667);
  for(const s of pair){
    f.box('carbon',1.369*s,y+.206,0,.108,.408,.657);
    f.box('track',1.369*s,y+.018,0,.092,.036,.611);
    f.box('joint',0,y+.366,.29*s,2.676,.044,.044);
  }
}

// The upper office and private reception suite are closed to the public.
// Build the landing and visible enclosure only.
function upper(p:Plot) {
  const y=floors[2], h=terraceSoffit-y;
  for(const s of pair) {
    p.box('milk',s*8.477,y+h/2,0,.427,h,16.41);
    p.box('gesso',0,y+h/2,s*8.398,17.381,h,.394);
    for(let i=0;i<7;i++){
      p.box('joint',-7.299+i*2.427,y+h/2,s*8.601,.015,h-.041,.012);
    }
  }
  p.box('carbon',-8.708,y+1.187,2.313,.074,2.371,1.326);
  p.box('track',-8.756,y+1.163,2.313,.054,2.283,1.203);
  p.box('nickel',-8.794,y+1.028,1.889,.084,.436,.043);
  p.box('carbon',-8.72,y+1.604,1.241,.088,.213,.559);
  p.text('paper','PRIVATE',-8.772,y+1.612,1.242,.453,.069,Math.PI/2,.009);
  for(let j=0;j<4;j++)p.box('opal',-10.09,terraceSoffit-.038,-4.86+2.114*j,.125,.061,.124);
}

export function cube(p:Plot) {
  const [first,second,third]=floors;
  deck(p,r+.028,first);
  deck(p,r+.028,second,[westStair]);
  deck(p,r+.028,third,[westStair]);
  lining(p,fourth);
  for(const [i,y] of [first,second].entries()) {
    const top=floors[i+1]-.407;
    whiteCube(p,y,top-y);
    lights(p,y,top);
    const back=facade(p,0,-8.176);
    const west=facade(p,-8.164,0,-Math.PI/2);
    canvas(p,back,-.438,y+1.946,5.076,2.711,.83+i*1.6,i===0);
    canvas(p,west,-.076,y+1.81,3.722,2.49,1.8+i*2.167,i!==0);
    const east=facade(p,8.113,0,Math.PI/2);
    canvas(p,east,1.601,y+1.731,2.735,2.713,5.372+i*1.13);
    canvas(p,east,-2.436,y+1.731,2.034,2.713,1.549+i*1.04,true);
    bench(p,i===0?-2.621:-.64,y,i===0?-2.168:-.362,i===0?Math.PI/2:0);
  }
  upper(p);
  circulation(p);
}
