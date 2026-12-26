import { between, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { facade, steps } from './space-xuhui-elements';
import type { Plot } from './space-xuhui-plot';
import { mix, plaza } from './space-xuhui-survey';
import { at, normal, shifted } from './space-xuhui-twins-layout';
import { terraceLife } from './space-xuhui-twins-terrace';
import { glassPalette } from './space-xuhui-twins-wall';
import { frontage, openParapet, parapet } from './space-xuhui-twins-podium';
import { arcade, bridge, landing, plazaCourt, retail } from './space-xuhui-twins-gallery';

// AI Plaza's rectangular northern elevation folds over into a curved screen
// on the south. Each frame sweeps outwards, above three open retail decks.
const east=-242.307,west=-382.714;
const bays=20;
const cap=54.928;
const level=15.418;
const rear:Plan=[[west,23.201],[east,21.96]];
const north=(x:number)=>mix(rear[0][1],rear[1][1],(x-west)/(east-west));
const curve=(s:number,t:number,d=0):Vec3=>{
  const x=mix(east,west,s);
  const a=4*s*(1-s);
  const v=52.23+16.21*a-1.47*s+(17.947+1.147*a)*t*t*t;
  return [x,level+(cap-level)*(1-t)*(1-.821*t),v+d];
};
const arc=(t:number):Plan=>Array.from({length:bays+1},(_,j)=>{
  const [x,,z]=curve(j/bays,t);
  return [x,z];
});
const y=(j:number)=>curve(0,j/26)[1];

function sunshade(p:Plot){
  for(let i=0;i<=bays;i++) {
    const s=i/bays,r=(i+1)/bays;
    for(let j=0;j<26;j++){
      const u=j/26,v=(j+1)/26;
      const a=curve(s,u),b=curve(s,v);
      // Aluminum flange, illuminated nose, and trapezoidal return plate.
      p.beam('blade',a,b,.367,4,.712);
      p.quad('silk',curve(s-.00054,v,.398),curve(s-.00054,u,.398),
        curve(s+.00054,u,.398),curve(s+.00054,v,.398));
      if(i===bays)continue;
      const c=curve(r,u),d=curve(r,v);
      p.quad(j<17?((i+j)%5?'bay':'cool'):'curtain',b,a,c,d);
      p.beam(j%3?'steel':'blade',a,c,j%3?.107:.172,4,.21);
      // The secondary blades are buried in the upper glass. Use the
      // exposed face only until the canopy opens to the underside.
      if(j>=17)p.beam('steel',curve(s,u+.0197,.021),curve(r,u+.0197,.021),.065);
      else p.quad('steel',curve(s,u+.021,.054),curve(s,u+.019,.054),
        curve(r,u+.019,.054),curve(r,u+.021,.054));
      for(let k=1;k<=2;k++){
        const at=s+k/3/bays;
        if(j>=17)p.beam('waist',curve(at,u,-.021),curve(at,v,-.021),.093);
        else p.quad('waist',curve(at-.00031,v,.061),curve(at-.00031,u,.061),
          curve(at+.00031,u,.061),curve(at+.00031,v,.061));
      }
    }
    if(i<bays){
      const a=curve(s,1),b=curve(r,1);
      p.beam('blade',a,b,.475,6);
      p.beam('light',curve(s,1,.227),curve(r,1,.227),.084);
      if(i%2===0){
        // The gallery descends diagonally through this bay. Offset its
        // column by half a bay so both handrails have a clear landing.
        const axis=i===8?s-.5/bays:s;
        arcade(p,curve(axis,.934),curve(axis+.5/bays,.889),curve(axis+1/bays,.946));
      }
    }
  }
}

function elevations(p:Plot){
  for(const side of [0,1]){
    const x=side?west:east;
    for(let j=0;j<26;j++){
      const a=curve(side,j/26),b=curve(side,(j+1)/26);
      const v:Vec3=[x,y(j),north(x)],u:Vec3=[x,y(j+1),north(x)];
      if(j<17) {
        const k=j%4===2?'bay':'cool';
        if(side)p.quad(k,b,a,v,u);
        else p.quad(k,u,v,a,b);
        p.beam('waist',a,v,.145,4,.174);
      }
      if(j===16){
        // Set the glass wall back under the last rows of the metal veil.
        p.beam('blade',b,u,.298);
        const lo=at([x,b[2]],retail),start=at([x,u[2]],retail);
        if(side)p.quad('cool',lo,b,u,start);
        else p.quad('cool',start,u,b,lo);
      }
    }
    let z=north(x);
    for(let i=0;i<13;i++){
      const outward=side?-.079:.079;
      p.pole('steel',x+outward,z,retail,cap,.123,4);
      z+=2.361;
    }
  }
  const [a,b]=rear,n=normal(a,b);
  for(let i=0;i<48;i++){
    const v=between(a,b,i/48),u=between(a,b,(i+1)/48);
    p.pole('blade',...v,retail,cap,i%3?.135:.248,4);
    for(let j=0;j<8;j++){
      const lo=mix(retail,cap,j/8),hi=mix(retail,cap,(j+1)/8);
      const k=i%7===0?'cool':(i+j*3)%11===0?'reading':'bay';
      p.quad(k,at(v,lo),at(v,hi),at(u,hi),at(u,lo));
    }
  }
  for(let j=0;j<8;j++){
    const lo=mix(retail,cap,j/8);
    p.stick('waist',shifted(a,n,.06),shifted(b,n,.06),lo+.27,.529,.094);
    p.stick('steel',shifted(a,n,.13),shifted(b,n,.13),lo+.054,.097,.143);
  }
  // A narrow recessed underside at the glazed corner soffit.
  const cut=arc(17/26);
  for(let j=1;j<cut.length;j++){
    const u=cut[j-1],v=cut[j];
    p.quad(j%3?'cool':'reading',at(u,retail),at(u,y(17)),at(v,y(17)),at(v,retail));
  }
  p.slab('panel',[...rear,...cut],retail-.422,retail);
  p.line('blade',cut,retail-.138,.227,.278);
}

function penthouse(p:Plot) {
  const ring=[...rear,...arc(0)];
  p.slab('panel',ring,cap-.728,cap-.071);
  p.line('blade',ring,cap,.27,.26,true);
  const roof:Plan=ring.map(([x,z])=>[mix(x,-312,.032),mix(z,43,.068)]);
  p.line('steel',roof,cap+.121,.102,.476,true);
  p.line('silk',roof,cap+.374,.133,.089,true);
  for(let i=0;i<5;i++){
    const x=-366+i*26.3;
    p.box('steel',x,cap+.416,41,20.88,.834,10.24);
    p.box('blade',x,cap+.872,41,21.014,.114,10.377);
    for(const side of [-1,1]){
      const z=41+2.434*side;
      for(let j=0;j<4;j++){
        const dx=x+4.904*(j-1.5);
        p.box('waist',dx,cap+1.034,z,4.398,.266,4.223);
        for(let n=0;n<7;n++)p.box('steel',dx,cap+1.223,z+.531*(n-3),4.118,.148,.201);
      }
    }
  }
  for(const x of [-377.11,-246.14]){
    p.box('panel',x,cap+.945,28.418,5.134,1.989,6.874);
    p.box('blade',x,cap+1.991,28.418,5.395,.154,7.089);
  }
}

function marking(p:Plot){
  const f=facade(p,east,46.433,-Math.PI/2);
  const part=(u:number,h:number,r:number,d:number)=>{
    p.patch('porcelain',32,1,(s,v)=>{
      const theta=s*2*Math.PI,radius=mix(r,r-d,v);
      return f.at(u+Math.cos(theta)*radius,h+Math.sin(theta)*radius,.446);
    });
  };
  part(-.383,49.096,2.67,1.241);
  part(2.533,51.569,.781,.746);
  f.box('porcelain',1.937,48.757,.37,1.173,4.682,.215,-.034);
  f.label('porcelain','AI PLAZA',0,45.14,.427,7.723,1.016,.135);
  const shop=facade(p,east+4.541,41.788,-Math.PI/2);
  shop.box('waist',0,11.677,0,9.887,1.822,.327);
  shop.label('porcelain','西岸凤巢',0,11.691,.198,5.52,1.162,.089);
}

function podium(p:Plot) {
  const levels=[plaza+.058,landing-4.397,landing,retail];
  for(let i=0;i<3;i++){
    const y0=levels[i],top=levels[i+1];
    const face=arc(.687-i*.064),deck=arc(.854-i*.038);
    const x=east+4.487;
    const side:Plan=[[west-1.115,22.491],[x,21.657],[x,face[0][1]]];
    const part:Plan=[[west-3.661,21.704],[x+3.311,21.116],[x+3.311,deck[0][1]],
      ...deck,[west-3.661,deck[deck.length-1][1]]];
    frontage(p,[...side,...face,[west-1.115,face[face.length-1][1]],side[0]],y0,top-.329);
    p.slab('panel',part,top-.417,top);
    p.line('blade',part,top-.079,.151,.169,true);
    p.line('honey',part,top-.397,.116,.071,true);
    if(i===1) {
      const gate=deck.slice(8,10);
      openParapet(p,deck,top,gate);
      bridge(p,gate);
    } else parapet(p,deck,top);
    const edge=part[1][0];
    const rails=(a:number,b:number)=>parapet(p,[[edge,a],[edge,b]],top);
    if(i===0) {
      rails(part[1][1],38.914);
      rails(44.62,part[2][1]);
    } else rails(part[1][1],part[2][1]);
  }
  steps(p,[-225.791,41.788],[-234.521,41.788],plaza+.046,levels[1],5.632,27);
}

export function aiPlaza(p:Plot) {
  glassPalette(p);
  elevations(p);
  sunshade(p);
  penthouse(p);
  podium(p);
  marking(p);
  plazaCourt(p);
  terraceLife(p);
}
