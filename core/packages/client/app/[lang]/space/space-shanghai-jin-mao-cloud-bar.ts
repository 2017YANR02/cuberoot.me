import type { Face, Plan } from './space-shanghai-block';
import { at, mezzanine, wing, type Cloud } from './space-shanghai-jin-mao-cloud-kit';
import { greenTop, stem } from './space-shanghai-jin-mao-cloud-seats';

// Slim hardwood legs and a curved back leave the skyline visible above
// the green glass. Offset footrests reflect the tall seats in the lounge.
function stool(k: Cloud, f: Face) {
  const {m, turn, beam, wire} = k;
  for(const s of [-1,1]) {
    for (const d of [-1,1]) {
      beam(m.wood,f(s*.257,0,d*.247),f(s*.197,.751,d*.196),.053,4,.066);
    }
    beam(m.trim,f(s*.238,.241,-.229),f(s*.238,.241,.229),.029,6);
    beam(m.wood,f(s*.196,.718,-.207),f(s*.224,1.323,-.312),.044,4,.066);
  }
  beam(m.chrome,f(-.24,.239,.23),f(.24,.239,.23),.049,8);
  turn(m.wood,f,0,0,[[.685,.295,.276],[.748,.3,.281]],10,1);
  turn(m.leather,f,0,0,[[.739,.314,.294],[.816,.283,.256]],10,2);
  const p=(i:number,h:number,d:number)=>f(.478*i,h,-.295+.33*i*i-(h-1.044)*.232+d);
  for(let i=-2;i<2;i++){
    const x=i/4,y=x+.25;
    wire(m.leather).quad(p(x,1.059,.027),p(y,1.059,.027),p(y,1.307,.027),p(x,1.307,.027));
    wire(m.wood).quad(p(x,1.059,-.021),p(x,1.307,-.021),p(y,1.307,-.021),p(y,1.059,-.021));
    beam(m.trim,p(x,1.305,0),p(y,1.305,0),.057,4,.026);
    beam(m.wood,p(x,1.057,0),p(y,1.057,0),.049,4,.039);
  }
}

function bottle(k: Cloud, f: Face, x: number, y: number, z: number, i: number) {
  const {m,turn,box}=k;
  const h=[.274,.32,.309,.239,.302][i%5],r=i%4===3 ? .058 : .048;
  const shade=[m.rim,m.claret,m.gold,m.gunmetal,m.gold][i%5];
  const sides=i%4===3?4:7;
  turn(shade,f,x,z,[[y,r*.911],[y+h*.65,r],[y+h*.777,.022],[y+h,.019]],sides,0);
  turn(i%3?m.trim:m.chrome,f,x,z,[[y+h-.026,.023],[y+h+.005,.023]],6,2);
  box(i%3===1?m.brandy:m.cloth,f,[x,y+h*.347,z+r*.921],[r*1.174,h*.277,.009]);
}

function service(k: Cloud, f: Face) {
  const {m,box,beam,pad,spot,turn}=k;
  // Translucent amber niches and slim shelving on the inside face of the
  // gallery. The bar itself stands away from the rear wall for service.
  box(m.wood,f,[0,1.162,0],[6.473,2.324,.341]);
  box(m.stone,f,[0,.438,.229],[6.378,.876,.513]);
  box(m.cream,f,[0,.913,.273],[6.618,.086,.689]);
  box(m.gunmetal,f,[0,2.384,.314],[6.73,.132,.866]);
  for (const x of [-2.399,-.801,.801,2.399]) {
    box(m.shade,f,[x,1.631,.181],[1.478,1.258,.038]);
    for (const s of [-1,1]) {
      box(m.trim,f,[x+s*.724,1.631,.218],[.054,1.178,.051]);
    }
    box(m.amber,f,[x,2.288,.374],[1.442,.04,.169]);
    for(let j=0;j<2;j++) {
      const h=1.151+j*.529;
      box(m.gunmetal,f,[x,h-.024,.357],[1.456,.048,.389]);
      box(m.trim,f,[x,h-.022,.561],[1.401,.024,.023]);
      for(let t=-2;t<=2;t++)bottle(k,f,x+t*.253,h,.381+.029*(t%2),t+2+2*j+Math.round(x+3));
    }
    spot(f,x,.636,2.318,.079);
  }
  const shape: Plan = [[-3.22,1.504],[3.22,1.504],[3.434,1.635],[3.51,1.994],[3.42,2.235],
    [3.208,2.372],[2.56,2.446],[0,2.521],[-2.56,2.446],[-3.208,2.372],[-3.42,2.235],[-3.51,1.994],[-3.434,1.635]];
  const trim=(u:number,v:number)=>shape.map(([x,z])=>[x*u,2+(z-2)*v] as [number,number]);
  pad(m.gunmetal,f,trim(.943,.663),.177,.177);
  pad(m.wood,f,trim(.967,.772),1.011,.849);
  pad(m.trim,f,trim(.984,.911),1.043,.047);
  pad(m.stone,f,shape,1.109,.069);
  for(let i=1;i<shape.length;i++){
    const [x,z]=shape[i-1],[u,v]=shape[i];
    if(i>2&&i<11) {
      beam(m.chrome,f(x,.231,z),f(u,.231,v),.052,8);
      beam(m.amber,f(x*.974,.986,2+(z-2)*.834),f(u*.974,.986,2+(v-2)*.834),.023,4,.026);
    }
  }
  for(let n=-10;n<=10;n++) {
    const x=n*.287, v=2.397-.03*Math.abs(x);
    beam(n%2?m.trim:m.gunmetal,f(x,.177,v),f(x,.989,v),.038,4,.043);
    if(n%5===0)beam(m.chrome,f(x,.23,2.497-.029*Math.abs(x)),f(x,.23,2.251),.046,6);
  }
  for(const s of [-1,1]) {
    box(m.leather,f,[s*2.756,1.115,1.904],[.749,.015,.389]);
    for(let i=0;i<3;i++)bottle(k,f,s*2.733+.164*(i-1),1.124,1.911,i+1);
    stem(k,f,s*1.17,1.11,2.189,s===-1);
  }
  turn(m.chrome,f,.104,1.906,[[1.109,.108],[1.296,.148],[1.339,.139]],10,1);
  turn(m.crystal,f,.104,1.906,[[1.326,.126],[1.352,.129]],10,2);
  bottle(k,f,.089,1.301,1.897,1);
  for(let i=-2;i<=2;i++)stool(k,at(f,i*1.187,3.088-.031*Math.abs(i),Math.PI));
}

export function highBar(k: Cloud) {
  const f=at(wing(2),0,0,0,mezzanine);
  service(k,at(f,.664,17.414));
  for(const s of [-1,1]) {
    const x=s*2.863;
    // Three raised seats per side with a glazed pedestal by each seat.
    for(let j=-1;j<=1;j++) {
      const t=x+j*1.381;
      greenTop(k,at(f,t,24.804),1.123,.457,true);
      stool(k,at(f,t,23.995,-.017*s));
    }
    const c=at(f,x,24.804);
    stem(k,c,.247,1.124,-.136,s>0);
    stem(k,c,-.208,1.124,-.198,s<0);
  }
}
