import { both, escRun, lanes, levels } from './space-shanghai-super-brand-plan';
import type { Atrium } from './space-shanghai-super-brand-kit';
import type { Vec3 } from './space-state';

// Keep both runs on their own vertical stack. Changing the sign of the
// incline on alternate FLOORS would put the next truss at head height.
function flight({m}:Atrium,floor:number,lane:number) {
  const low=levels[floor],high=levels[floor+1],s=lane?1:-1;
  const centre=lanes[lane],rise=high-low,n=Math.ceil(rise/.19);
  const run=rise*Math.sqrt(3),dx=run/n;
  const a=-run/2,b=run/2;
  const p=(u:number,y:number,d:number):Vec3=>[centre+s*u,y,s*d];
  const tread=(start:number,end:number,h:number)=>{
    const strip=(lo:number,hi:number,y:number,warning=false)=>{
      const mat=warning?m.saffron:m.tread;
      mat.quad(p(-.711,y,lo),p(-.711,y,hi),p(.711,y,hi),p(.711,y,lo));
    };
    strip(start,end,h);
    strip(start+.003,start+.029,h+.002,true);
  };
  for(let j=0;j<n;j++){
    const z=a+dx*j,y=low+rise*j/n,t=low+rise*(j+1)/n;
    m.metal.quad(p(-.711,y,z),p(-.711,t,z),p(.711,t,z),p(.711,y,z));
    tread(z,z+dx,t);
  }
  for(const end of both) {
    const at=end>0?high:low;
    const l=end>0?b:-escRun,r=end>0?escRun:a;
    m.metal.quad(p(-.711,at+.006,l),p(-.711,at+.006,r),p(.711,at+.006,r),p(.711,at+.006,l));
    // Ends of the comb plates meet the flat landings on either side.
    const tooth=end>0?b+.024:a-.024;
    m.charcoal.strut(p(-.688,at+.011,tooth),p(.688,at+.011,tooth),.017,4,.048);
    if(floor<3)for(let j=-4;j<=4;j++){
      const u=j*.137;
      m.tread.quad(p(u,at+.009,l+.063),p(u,at+.009,r-.063),
        p(u+.016,at+.009,r-.063),p(u+.016,at+.009,l+.063));
    }
  }
  // A single shallow underside spans both folded side plates. Their
  // offsets leave room for a continuous yellow edge and inset comb.
  m.metal.quad(p(-.778,low-.583,a),p(.778,low-.583,a),p(.778,high-.583,b),p(-.778,high-.583,b));
  for(const side of both){
    const at=(z:number,y:number)=>p(side*.778,y,z);
    const q=(z:number,y:number)=>p(side*.721,y,z);
    const plate=(d:number,h:number,e:number,k:number)=>{
      m.metal.quad(at(d,h-.583),at(d,h+.264),at(e,k+.264),at(e,k-.583));
      m.glass.quad(at(d,h+.237),at(d,h+1.105),at(e,k+1.105),at(e,k+.237));
      m.metal.quad(at(d,h+.264),q(d,h+.264),q(e,k+.264),at(e,k+.264));
      m.tread.quad(q(d,h),q(d,h+.264),q(e,k+.264),q(e,k));
      m.warm.strut(q(d,h+.202),q(e,k+.202),.043);
    };
    plate(-escRun,low,a,low);plate(a,low,b,high);plate(b,high,escRun,high);
    for(const end of both) {
      const y=end>0?high:low,z=end*escRun;
      const curve:Vec3[]=[];
      for(let j=0;j<=6;j++){
        const u=j*Math.PI/6;
        const v=at(z+.377*end*Math.sin(u),y+.732+.377*Math.cos(u));
        curve.push(v);
        if(j)m.glass.triangle(at(z,y+.732),curve[j-1],v);
      }
      m.belt.chain(curve,.092,4,false,.082);
      m.metal.strut(at(z,y+.355),at(z,y+.062),.09);
      if(side<0){
        m.metal.quad(p(-.778,y-.583,z),p(.778,y-.583,z),p(.778,y,z),p(-.778,y,z));
        const edge=end<0?a:b;
        m.metal.quad(p(-.778,y-.583,z),p(-.778,y-.583,edge),p(.778,y-.583,edge),p(.778,y-.583,z));
      }
    }
    m.belt.chain([at(-escRun,low+1.109),at(a,low+1.109),at(b,high+1.109),at(escRun,high+1.109)],.092,4,false,.082);
  }
}

export function travel(k:Atrium) {
  for(let i=0;i<levels.length-1;i++)for(let lane=0;lane<2;lane++)flight(k,i,lane);
}
