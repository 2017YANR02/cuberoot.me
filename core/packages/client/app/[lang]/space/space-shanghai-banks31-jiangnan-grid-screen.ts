import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { lattice, signs, type Yard } from './space-shanghai-banks31-jiangnan-kit';

// Clip each diagonal pair to the real panel bounds. Tight secondary
// sets interrupt the larger diamonds, as on the two folded side walls.
type Grid = { aluminium: Members; edge: Members; blue: Members; white: Members };
export function gridLines(m: Grid, f: Face, left:number, right:number, low:number, high:number,
  out:number,pitch:number,display=false) {
  const [x,,z]=f(0,0),[u,,v]=f(0,0,1);
  const normal:Vec3=[u-x,0,v-z];
  function line(x0:number,k:number,width:number,mat:Members,lift:number) {
    const a=(left-x0)/k,b=(right-x0)/k;
    const i=Math.max(0,Math.min(a,b)),j=Math.min(high-low,Math.max(a,b));
    if(j-i<.092)return;
    lattice(mat,f(x0+k*i,low+i,out+lift),f(x0+k*j,low+j,out+lift),width,normal);
  }
  for(const s of signs) {
    const slope=s*(display ? .961 : .824);
    const first=s>0 ? left-(high-low)*slope : left;
    const last=s>0 ? right : right-(high-low)*slope;
    let j=0;
    for(let p=first+.334;p<last+.063;p+=pitch,j++) {
      const bright=display || j%3===1;
      const bias=s>0 ? .008 : 0;
      line(p,slope,display ? .18 : .223,m.aluminium,.011+bias);
      line(p,slope,display ? .139 : .114,bright ? m.blue : m.edge,.037+bias);
      line(p,slope,display ? .069 : .057,bright ? m.white : m.aluminium,.068+bias);
      if(!display) {
        line(p+pitch*.5,slope,.052,m.aluminium,.038+bias);
        line(p+pitch*.5+.157,slope,.024,m.edge,.046+bias);
      }
      if(j%3!==1)continue;
      for(const side of signs) {
        const gap=display ? .37 : .485;
        line(p+side*gap,slope,.075,m.edge,.066+bias);
        line(p+side*gap,slope,.032,m.white,.087+bias);
        if(!display)line(p+side*2*gap,slope,.071,m.aluminium,.046+bias);
      }
    }
  }
}

// Atelier Brückner's approximately 15 m square display walls sit INSIDE
// the hall. Here the outer skin follows the visible diagonal envelope.
// A single static lighting cue preserves the day/night transition.
// https://www.atelier-brueckner.com/zh-hans/gongcheng/guo-jia-dian-wang-guan
// https://mixinfo.id-china.com.cn/a-213-1.html
export function energyScreen(k:Yard,f:Face,m:Grid & {silver:Members; shade:Members; trim:Members}) {
  const {box}=k;
  const lo=6.013,hi=26.628,w=22.271,d=27.318;
  box(m.silver,0,(hi+lo)/2,-d/2,w,hi-lo,d,f);
  // Small polished modules pick up darker ground reflections low on the
  // west half. Individual pixels use the existing metal batches.
  const nx=48,ny=44;
  for(let i=0;i<nx;i++) {
    const a=w*(i/nx-.5),b=w*((i+1)/nx-.5);
    for(let j=0;j<ny;j++) {
      const y=lo+j*(hi-lo)/ny,t=lo+(j+1)*(hi-lo)/ny;
      const count=j<18 ? 2 : 1;
      for(let p=0;p<count;p++)for(let q=0;q<count;q++) {
        const l=a+p*(b-a)/count,r=a+(p+1)*(b-a)/count;
        const bottom=y+q*(t-y)/count,top=y+(q+1)*(t-y)/count;
        const seed=Math.sin((i+p/count)*29.314+(j+q/count)*71.679)*2371.113;
        const grain=seed-Math.floor(seed);
        const shadow=.344-.088*Math.abs(i/nx-.178)-.392*Math.max(0,i/nx-.463)
          +.033*Math.cos(.342*i)-j/ny;
        const mat=shadow>grain*.207 ? (grain<.458 ? m.shade : m.edge)
          : grain<.211 ? m.aluminium : m.silver;
        sheet(mat,f,bottom+.006,top-.006,l+.005,r-.005,.036,l,bottom,r,top);
      }
    }
    sheet(m.edge,f,lo,hi,a-.013,a+.013,.045);
  }
  for(let j=0;j<=ny;j+=2) {
    const y=lo+j*(hi-lo)/ny;
    sheet(m.edge,f,y-.009,y+.009,-w/2,w/2,.058);
  }
  gridLines(m,f,-w/2,w/2,lo,hi,.069,6.418,true);
  for(const s of signs) {
    // The glazed box is carried on both long sides. The connecting
    // zones remain dark so its outline is legible from the plaza.
    box(m.trim,s*11.887,14.794,-14.193,2.183,12.66,21.136,f);
    box(m.edge,s*11.981,8.121,-14.061,2.324,.884,22.615,f);
    box(m.aluminium,s*(w/2-.073),hi+.048,-d/2,.172,.163,d+.094,f);
    box(m.aluminium,0,hi+.037,-d/2+s*(d/2-.094),w,.179,.179,f);
    for(let i=0;i<8;i++)
      box(m.shade,s*11.746,21.318,-5.423-i*2.316,1.561,.412,.278,f);
  }
  for(let j=0;j<16;j++) {
    const z=-d*(j+.5)/16;
    box(m.edge,0,hi+.041,z,w-.293,.097,.077,f);
    box(m.edge,0,lo-.03,z,w,.084,.073,f);
    if(j%3===1)box(m.white,0,lo-.094,z,w-.442,.045,.071,f);
  }
  for(let n=-5;n<=5;n++) {
    box(m.shade,n*2.01,lo-.048,-d/2,.037,.079,d-.187,f);
    box(m.aluminium,n*2.01,hi+.047,-d/2,.072,.084,d-.262,f);
  }
}
