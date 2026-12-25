import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { Plants, leaf } from './space-xuhui-botany';
import { pathLight, slattedSeat } from './space-xuhui-elements';
import { offset, tau } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { ease, heading, mix, plaza, right } from './space-xuhui-survey';

type Trace=(z:number)=>Point;

function riprap(p:Plot,x:number,y:number,z:number,r:number){
  const a=p.random()*tau;
  const colour=p.random()>.54?'weathered':p.random()>.47?'seam':'lip';
  // Five fractured faces around an inclined cap. Use the boulder's
  // original bearing for the irregular cut, keeping the reeds deterministic.
  const upper:Vec3[]=[],lower:Vec3[]=[];
  const span=.686+.148*Math.sin(4*a);
  const rise=.578+.125*Math.cos(3*a);
  for(let i=0;i<5;i++){
    const t=a+tau*i/5;
    const edge=r*(.957+.156*Math.sin(t*8.474));
    const cap=edge*(.498+.119*Math.cos(2*t));
    lower.push([x+edge*Math.cos(t),y-r*.261,z+span*edge*Math.sin(t)]);
    upper.push([x+cap*Math.cos(t+.14),y+r*(rise+.144*Math.sin(t+1.84)),
      z+span*cap*Math.sin(t+.14)]);
  }
  for(let i=0;i<5;i++){
    const j=(i+1)%5;
    p.quad(colour,lower[i],upper[i],upper[j],lower[j]);
    if(i>0&&i<4)p.tri(colour,upper[0],upper[j],upper[i]);
  }
}

// Deposited silt and reed beds occupy the sheltered reaches between
// crossings. Neither the central flight of the ramp nor its approaches
// pass through an emergent bed.
function inlet(p:Plot,plants:Plants,shore:Trace,inner:Trace){
  const height=-.493;
  p.surface('inlet','basin',0x465c5b,.549,.213,.039);
  p.patch('inlet',37,1,(u,v)=>{
    const z=mix(194.971,409.606,u);
    return [mix(shore(z)[0]-.131,inner(z)[0]+.451,v),height,z];
  });
  for(let i=0;i<434;i++){
    const z=mix(215.772,406.671,p.random());
    const dx=p.random()**2*3.372+.419;
    const r=.153+.324*p.random();
    // Keep the tops of the bank stones below the five sloping bridge
    // mouths. The two oblique legs also project beyond their landing.
    const underRamp=z>222.2&&z<230.7||z>234.4&&z<249.7||z>266.95&&z<283.7||
      z>331.1&&z<340.151||z>385.616&&z<394;
    const base=underRamp?Math.min(height-.066,plaza-.03-.85*r):height-.066;
    riprap(p,shore(z)[0]+dx,base,z,r);
    if(i%3===1)riprap(p,inner(z)[0]-dx*.62,height-.104,z,r*.928);
  }
  const reach=(a:number,b:number,gap1:number,gap2:number)=>{
    const at=(t:number,s:number,y:number):Vec3=>{
      const z=mix(a,b,t);
      const wiggle=.674*Math.sin(t*14.059)+.417*Math.cos(t*27.871);
      const edge=shore(z)[0]+gap1+wiggle;
      const bank=inner(z)[0]-gap2-.812*wiggle;
      const spread=.72+.28*Math.sin(Math.PI*t);
      const x=mix(edge,bank,.5+(s-.5)*spread);
      const delta=.095+.089*Math.sin(x*1.15+z*.271)+.078*Math.cos(x*.445-z*.613);
      const rim=Math.min(t,1-t,s,1-s);
      return [x,y+delta*ease(0,.13,rim)-.172*(1-ease(0,.08,rim)),z];
    };
    p.patch('silt',32,9,(u,v)=>at(u,v,height+.025));
    const n=Math.floor((b-a)*18.711);
    for(let i=0;i<n;i++){
      const s=.027+p.random()*.948,t=.025+p.random()*.951;
      const [x,y,z]=at(t,s,height+.016);
      const cluster=Math.sin(x*.52-z*.28)+.561*Math.sin(z*.77+x*.148);
      const h=.992+.232*cluster+.562*p.random();
      const tile=i%23===4?leaf.gold:cluster>.734?leaf.panicle:cluster<-.851?leaf.blade:leaf.silver;
      plants.tuft(tile,x,y,z,1.26+p.random()*.85,h,3,.231);
      if(i%29===0)riprap(p,x,y,z,.363);
    }
  };
  reach(286.675,329.563,1.821,5.471);
  reach(341.82,384.27,2.328,2.081);
  reach(395.76,408.141,5.68,3.911);
}

// A low bank lifts the tree canopy off the paving. Render the tapered
// ends instead of terminating the verge against the paving at a right angle.
function berm(p:Plot,plants:Plants,a:number,b:number,shore:Trace,width:number,n:number){
  const at=(t:number,u:number):Vec3=>{
    const z=mix(a,b,t);
    const scale=Math.sin(Math.PI*t);
    const rim=.067+Math.pow(Math.max(0,scale),.681);
    const c=shore(z)[0]-10.957+1.326*Math.sin(t*5.308);
    const x=c+width*rim*(u-.5);
    const y=plaza+.107+.848*Math.sin(u*Math.PI)*scale;
    return [x,y,z];
  };
  p.patch('turf',28,8,at);
  const edge=(side:number)=>Array.from({length:29},(_,j)=>{
    const [x,,z]=at(j/28,side);return [x,z] as Point;
  });
  const bank:Plan=[...edge(0),...edge(1).reverse()];
  p.slab('verge',bank,plaza-.032,plaza+.077);
  p.line('zinc',bank,plaza+.108,.159,.104,true);
  for(let i=0;i<n;i++){
    const t=(i+.586)/(n+.178);
    const [x,y,z]=at(t,.326+.309*p.random());
    const h=4.93+p.random()*2.847;
    plants.tree(i%3?'lime':'camphor',x,y-.083,z,h,h*(.242+.063*p.random()),true,i%4===0);
    if(i%3===1){
      const [u,,v]=at(t,1);
      slattedSeat(p,u+.577,plaza,v,2.588,-right+.105,true);
    }
  }
  const count=Math.ceil((b-a)*width*1.815);
  for(let i=0;i<count;i++){
    const t=.055+p.random()*.887,u=.028+.944*p.random();
    const [x,y,z]=at(t,u);
    const lobe=Math.sin(z*.731+x*.274);
    if(u>.721||t<.107){
      const h=.431+.227*p.random()+.085*lobe;
      plants.tuft(lobe>.819?leaf.gold:lobe<-.535?leaf.purple:leaf.panicle,x,y-.032,z,.698,h,2);
    }else if(u<.192||lobe>.735){
      plants.tuft(i%5?leaf.blade:leaf.pink,x,y-.04,z,.617,.361+.149*p.random(),2);
    }else if(i%5===0)plants.bush(x,y-.08,z,.432,.671,true);
  }
}

function terraces(p:Plot,shore:Trace){
  // Curved stone treads turn the inland lip into an informal seat.
  const front=(i:number,j:number):Point=>{
    const z=347.123+i*1.355;
    const x=shore(z)[0]-3.518-.024*j-(2.67+.521*j)*Math.sin(i*Math.PI/15);
    return [x,z];
  };
  for(let j=0;j<5;j++){
    const path=[...Array.from({length:16},(_,i)=>front(i,j)),...Array.from({length:16},(_,i)=>front(15-i,j+1))];
    const h=plaza+.142*(j+1);
    p.slab('precast',path,plaza-.086-j*.024,h);
    p.line('seam',path.slice(0,16),h+.01,.031,.056);
  }
}

export function tidalMargin(p:Plot,shore:Trace,inner:Trace){
  const plants=new Plants(p);
  p.paint('silt',0x665a45,.073,.872,.046);
  inlet(p,plants,shore,inner);
  berm(p,plants,285.117,328.218,shore,7.893,7);
  berm(p,plants,341.184,384.613,shore,7.489,7);
  berm(p,plants,390.216,417.212,shore,5.578,4);
  terraces(p,shore);
  for(const z of [225.427,286.364,314.645,334.068,353.428,386.829,413.288]){
    const [x,v]=shore(z);
    pathLight(p,x-2.237,plaza,v,4.625,right);
  }
  for(const z of [299.154,324.61,346.201,374.828,401.761]){
    const a=shore(z),b=shore(z+2.2);
    const [x,v]=offset(...a,heading(a,b),0,1.716);
    slattedSeat(p,x,plaza,v,2.914,-right+.093);
  }
  plants.flush();
}
