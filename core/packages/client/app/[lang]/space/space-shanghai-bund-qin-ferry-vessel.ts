import { localFace, type Plan } from './space-shanghai-block';
import { boatZ as Z, pair, pontoon as lower, rect, upper, type FerryKit } from './space-shanghai-bund-qin-ferry-kit';
import { lifeRing } from './space-shanghai-bund-qin-ferry-landing';
import { print } from './space-shanghai-bund-qin-ferry-signs';
import type { Vec3 } from './space-state';

// The 2021 Yangpu photograph shows Ferry No. 3, yellow rubbing strakes,
// a pair of blue and yellow ribbons and a sheltered upper wheelhouse.
function hullOutline(scale=1):Plan {
  const points:Plan=[];
  for(const [a,b,t] of [[10.781,2.858,0],[-9.577,2.858,1],[-9.577,-2.858,2],[10.781,-2.858,3]]){
    for(let i=0;i<=8;i++){
      const r=(i/8+t)*Math.PI/2;
      points.push([(a+(a<0?3.516:2.323)*Math.cos(r))*scale,Z+(b+2.412*Math.sin(r))*scale]);
    }
  }
  return points;
}

function hull(k:FerryKit) {
  const {m,slab,batch,box,bar}=k;
  const outline=hullOutline(),base=hullOutline(.89);
  for(let i=0;i<outline.length;i++){
    const j=(i+1)%outline.length;
    const p=(a:Plan,n:number,y:number):Vec3=>[a[n][0],y,a[n][1]];
    batch(m.iron).quad(p(base,i,-.859),p(outline,i,.807),p(outline,j,.807),p(base,j,-.859));
  }
  slab(m.black,hullOutline(1.003),lower-.063,.253);
  slab(m.wall,outline,lower,.107);
  for(const s of pair) {
    const side=localFace(0,Z+s*5.192,s<0?Math.PI:0);
    for(const [a,b,type] of [[-10.755,-7.284,1],[-7.284,-3.899,0],[-3.899,3.899,2],[3.899,7.284,0],[7.284,10.652,1]]) {
      if(s<0&&type===0){
        for(let i=0;i<2;i++){
          const x=i===0?a:b;
          box(m.black,x,lower+.492,Z+s*5.19,.122,1.025,.176);
          box(m.amber,x,lower+1.59,Z+s*5.19,.129,1.261,.147);
        }
        box(m.iron,(a+b)/2,lower+2.361,Z+s*5.215,b-a,.156,.137);
        continue;
      }
      const x=(a+b)/2,w=b-a;
      box(m.amber,x,lower+.366,Z+s*5.192,w-.009,.714,.151);
      const count=type===2?4:2;
      for(let j=0;j<count;j++){
        const l=a+j*w/count+.063,r=a+(j+1)*w/count-.063;
        k.pane(side,l*s,r*s,lower+.724,lower+2.337,0,m.marineGlass);
        bar(m.dark,[l-.041,lower+.706,Z+s*5.186],[l-.041,lower+2.347,Z+s*5.186],.079);
      }
      for(const y of [.707,2.347])box(m.dark,x,lower+y,Z+s*5.188,w,.082,.11);
      for(const d of pair)box(m.trim,x+d*(w/2-.021),lower+1.221,Z+s*5.19,.069,2.405,.146);
    }
    box(m.trim,0,lower+2.505,Z+s*5.19,21.435,.255,.168);
    box(m.iron,0,lower+2.671,Z+s*5.219,21.71,.069,.132);
    // Fenders are fixed at both ends, clear of the boarding tongues.
    for(const x of [-9.888,9.939]) {
      box(m.black,x,lower-.082,Z+s*5.228,.901,.311,.219);
      bar(m.steel,[x-.234,lower-.176,Z+s*5.362],[x+.234,lower-.176,Z+s*5.362],.036);
    }
  }
  for(const bow of pair){
    const reach=bow<0?13.08:13.061;
    const f=localFace(bow*reach,Z,-bow*Math.PI/2);
    k.plate(m.amber,f,0,lower+.348,-.027,5.794,.702,.135);
    k.plate(m.iron,f,0,lower+.705,-.032,5.813,.053,.161);
    print(k,f,m.navy,'上海轮渡 3',0,lower+.473,.055,2.364,.305);
    print(k,f,m.navy,'SHANGHAI FERRY 3',0,lower+.183,.056,2.068,.119);
    // Curved sides stop short of the flat landing windows.
    for(const s of pair) {
      const radius=bow<0?3.516:2.323;
      const from=bow<0?.337:-.043;
      const p=(i:number,h:number):Vec3=>{
        const a=from+(Math.PI*.5-from)*i/9;
        return [bow*(reach-radius+radius*Math.sin(a)),lower+h,Z+s*(2.858+2.409*Math.cos(a))];
      };
      for(let i=0;i<9;i++){
        const l=bow===s?i:i+1,r=bow===s?i+1:i;
        batch(m.amber).quad(p(l,.018),p(r,.018),p(r,.701),p(l,.701));
        bar(m.steel,p(l,.713),p(r,.713),.054);
      }
      // Hawseholes set into each return of the yellow rubbing strake.
      const centre=p(4,.389);
      const edge=p(5,.389),axis=p(3,.389);
      const view=localFace(centre[0],centre[2],Math.atan2(edge[2]-axis[2],edge[0]-axis[0])+(bow===s?0:Math.PI));
      const oval=(a:number,t:number,d:number)=>view(t*.291*Math.sin(a),centre[1]+t*.132*Math.cos(a),d);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
        batch(m.zinc).quad(oval(b,.791,.043),oval(b,1,.041),oval(a,1,.041),oval(a,.791,.043));
        batch(m.dark).triangle(oval(b,.804,.037),oval(a,.804,.037),oval(a,0,.036));
      }
      const x=bow<0?-11.419:11.318;
      k.disk(m.dark,x,lower+.179,Z+s*3.536,.116,.329);
      k.disk(m.iron,x,lower+.379,Z+s*3.536,.149,.076);
      k.box(m.black,x,lower+.04,Z+s*3.536,.628,.067,.49);
    }
  }
}

function wheelhouse(k:FerryKit) {
  const {m,box,bar,batch,disk,slab}=k;
  const w=2.672;
  const fore=(u:number,y:number):Vec3=>[-10.97+y*.273,upper+y,Z+u];
  const rear=-7.088;
  for(const s of pair) {
    const face=localFace(0,Z+s*w,s<0?Math.PI:0);
    k.pane(face,-10.251*s,rear*s,upper+1.044,upper+3.111,0,m.marineGlass);
    box(m.white,-8.782,upper+.522,Z+s*w,3.443,1.046,.11);
    box(m.trim,-8.673,upper+3.178,Z+s*w,3.197,.231,.131);
    for(const x of [-8.625,-7.149])box(m.dark,x,upper+2.098,Z+s*w,.096,2.125,.117);
    bar(m.trim,fore(s*w,.017),fore(s*w,3.26),.196);
    for(const y of [1.041,3.064])bar(m.dark,fore(s*w,y),[rear,upper+y,Z+s*w],.081);
    for(let i=0;i<4;i++)box(m.iron,-9.467,upper+.292+i*.083,Z+s*(w+.073),.627,.031,.035);
    box(m.iron,-9.376,upper+.727,Z+s*.962,.49,1.427,.086);
    box(m.dark,-9.576,upper+1.483,Z+s*1.143,.075,.397,.587);
    box(m.sky,-9.538,upper+1.483,Z+s*1.143,.007,.316,.519);
  }
  batch(m.trim).quad(fore(-w,.028),fore(w,.028),fore(w,1.041),fore(-w,1.041));
  for(let i=0;i<3;i++) {
    const a=-w+2*w*i/3,b=a+2*w/3;
    batch(m.marineGlass).quad(fore(a,1.04),fore(b,1.04),fore(b,3.144),fore(a,3.144));
    if(i)bar(m.dark,fore(a,1.04),fore(a,3.173),.085);
    bar(m.iron,fore(a+.19,1.046),fore(a+.736,2.572),.032);
    bar(m.dark,fore(a+.448,1.937),fore(a+1.173,2.55),.042);
  }
  for(const y of [1.017,3.14])bar(m.dark,fore(-w,y),fore(w,y),.103);
  box(m.wall,-9.563,upper+.549,Z,1.242,1.094,4.955);
  box(m.dark,-9.503,upper+1.123,Z,1.354,.087,5.006);
  box(m.trim,-7.066,upper+1.537,Z,.206,3.127,5.321);
  const canopy:Plan=[[-6.681,Z-2.975],[-6.681,Z+2.975]];
  for(const s of pair.slice().reverse())for(let i=0;i<=6;i++){
    const a=(s>0?i:6-i)*Math.PI/12;
    canopy.push([-10.832-.689*Math.sin(a),Z+s*(2.261+.714*Math.cos(a))]);
  }
  slab(m.trim,canopy,upper+3.336,.2);
  for(const d of pair)box(m.steel,-8.759,upper+3.326,Z+2.983*d,4.176,.041,.059);
  for(let i=-3;i<=3;i++)box(m.white,-10.839,upper+3.109,Z+i*.858,1.177,.134,.074);
  const base=upper+3.345;
  bar(m.trim,[-8.926,base,Z],[-8.221,base+1.937,Z],.124);
  bar(m.amber,[-8.565,base+.994,Z-.963],[-8.565,base+.994,Z+.961],.116);
  for(const s of pair){
    bar(m.steel,[-8.651,base+.685,Z],[-8.541,base+.991,Z+s*.704],.033);
    disk(s<0?m.led:m.green,-8.562,base+1.096,Z+s*.796,.074,.121,.061,8);
    disk(m.zinc,-10.848,base+.136,Z+s*2.284,.048,.278,.045,8);
    box(m.iron,-10.848,base+.287,Z+s*2.284,.164,.159,.299);
    box(m.warm,-10.937,base+.287,Z+s*2.284,.021,.112,.239);
  }
  disk(m.led,-8.22,base+1.961,Z,.089,.167,.077,8);
  disk(m.steel,-9.768,base+.287,Z,.069,.573,.065,8);
  disk(m.trim,-9.768,base+.656,Z,.462,.16,.458,12);
  for(const offset of [-.626,.748])bar(m.dark,[-7.269,base,Z+offset],[-7.269,base+1.579,Z+offset],.032);
}

function lowerEnds(k:FerryKit) {
  const {m,box,bar,batch}=k;
  const fore=(u:number,y:number):Vec3=>[-11.971+.359*y,lower+y,Z+u];
  for(let i=0;i<6;i++) {
    const a=-4.182+i*1.394,b=a+1.394;
    batch(m.marineGlass).quad(fore(a,.671),fore(b,.671),fore(b,2.415),fore(a,2.415));
    if(i)bar(m.dark,fore(a,.672),fore(a,2.416),.092);
  }
  for(const y of [.64,2.422])bar(m.dark,fore(-4.181,y),fore(4.181,y),.144);
  batch(m.white).quad(fore(-4.18,0),fore(4.18,0),fore(4.18,.684),fore(-4.18,.684));
  for(const s of pair) {
    const z=Z+s*4.18;
    bar(m.trim,fore(4.18*s,0),fore(4.18*s,2.627),.172);
    const a=fore(4.18*s,0),b=fore(4.18*s,2.65);
    const c:Vec3=[-10.688,lower,Z+s*5.198],d:Vec3=[-10.688,lower+2.65,c[2]];
    if(s===1)batch(m.trim).quad(a,c,d,b);else batch(m.trim).quad(c,a,b,d);
    const x=10.679;
    box(m.white,x,lower+1.394,Z+s*4.753,.083,2.737,.981);
    box(m.iron,x,lower+1.154,z,.063,2.269,.09);
    k.guard([[x,lower,z],[11.567,lower,z],[12.583,lower,Z+s*3.572],[12.801,lower,Z+s*2.596]],m.steel,.979);
  }
  box(m.white,10.653,lower+1.378,Z,.138,2.755,8.452);
  k.guard([[12.801,lower,Z-2.596],[12.801,lower,Z+2.596]],m.steel,.979);
}

function cabin(k:FerryKit) {
  const {m,bar,box,batch,pane,guard}=k;
  const a=-7.104,b=7.336;
  for(const s of pair) {
    const f=localFace(0,Z+4.837*s,s<0?Math.PI:0);
    const pitch=(b-a)/7;
    for(let i=0;i<7;i++) {
      const x=a+i*pitch;
      pane(f,x*s,(x+pitch)*s,upper+.784,upper+2.422,0,m.marineGlass);
      const vent=x+.324;
      if(i===0||i===6) {
        for(const v of [vent,vent+1.204])box(m.dark,v,upper+2.089,Z+s*4.841,.051,.269,.057);
        for(const y of [1.967,2.224])box(m.dark,vent+.602,upper+y,Z+s*4.841,1.236,.059,.066);
      }
      box(m.dark,x,upper+1.589,Z+s*4.841,.086,1.747,.109);
    }
    box(m.dark,b,upper+1.589,Z+s*4.841,.088,1.747,.113);
    for(const y of [.766,2.419])box(m.dark,.116,upper+y,Z+s*4.841,14.537,.082,.126);
    box(m.trim,.112,upper+2.586,Z+s*4.81,14.698,.244,.149);
    box(m.trim,.116,upper+.369,Z+s*4.828,14.514,.734,.139);
    box(m.trim,.116,upper+.103,Z+s*5.237,14.54,.688,.093);
    // A tapered paint strip on each side of the double-ended loading deck.
    for(const [mat,shift] of [[m.amber,0],[m.navy,.134]] as const) {
      const p=(i:number,sign:number):Vec3=>{
        const t=.004+.992*i/18;
        const swell=t<.5?.289*(1-t/.5):.318*(t-.5)*2;
        const width=shift===0?.139+.088*Math.cos(t*6.28):.131;
        const y=upper+.073+shift*.69+.181*Math.sin(t*6.28+shift*14)+sign*width*Math.min(1,Math.sin(t*Math.PI)*2.05+swell);
        return [-7.095+14.419*t,y,Z+s*(5.293+shift*.047)];
      };
      for(let i=0;i<18;i++){
        const l=s>0?i:i+1,r=s>0?i+1:i;
        batch(mat).quad(p(l,-1),p(r,-1),p(r,1),p(l,1));
      }
    }
    for(const u of [-7.101,7.321]){
      box(m.white,u,upper+1.349,Z+s*4.769,.177,2.689,.169);
      box(m.white,u,upper+.319,Z+s*3.008,.117,.641,3.494);
      box(m.white,u,upper+2.499,Z+s*3.008,.137,.417,3.49);
      const end=localFace(u,Z,u>0?-Math.PI/2:Math.PI/2);
      pane(end,s*1.256,s*4.711,upper+.632,upper+2.294);
      for(const v of [1.254,2.945,4.647])box(m.dark,u,upper+1.447,Z+s*v,.147,1.75,.079);
    }
    guard([[-7.227,upper,Z+s*5.041],[-9.958,upper,Z+s*5.041],[-11.826,upper,Z+s*4.379],
      [-12.618,upper,Z+s*3.116]],m.steel,1.066,1.427,m.steel);
    guard([[7.492,upper,Z+s*5.036],[10.479,upper,Z+s*5.036],[11.848,upper,Z+s*4.559],
      [12.425,upper,Z+s*3.559]],m.steel,1.05);
    for(const x of [-8.398,8.873]){
      bar(m.trim,[x,lower,Z+s*4.818],[x,upper,Z+s*4.818],.139);
    }
    k.plate(m.steel,f,9.701*s,upper+.767,-.355,4.144,1.357,.124);
    for(let j=0;j<12;j++) k.plate(m.iron,f,9.711*s,upper+.176+j*.108,-.278,4.11,.041,.041);
    lifeRing(k,9.659,upper+.795,Z+s*4.603);
    const badge=localFace(3.924,Z+s*4.754,s<0?Math.PI:0);
    k.plate(m.iron,badge,0,upper+3.133,0,1.679,.471,.089);
    k.plate(m.trim,badge,0,upper+3.132,.052,1.583,.399,.022);
    print(k,badge,m.navy,'上海轮渡 3',0,upper+3.134,.072,1.37,.216);
  }
  guard([[-12.618,upper,Z-3.116],[-12.618,upper,Z+3.116]],m.steel,1.066);
  guard([[12.425,upper,Z-3.559],[12.425,upper,Z+3.559]],m.steel,1.05);
  box(m.trim,.15,upper+2.764,Z,15.127,.231,10.143);
  box(m.zinc,.145,upper+2.89,Z,15.079,.063,10.099);
  for(const x of [-3.324,3.995]){
    box(m.trim,x,upper+3.084,Z,2.39,.336,2.464);
    for(const s of pair) {
      k.disk(m.iron,x+s*.567,upper+3.271,Z,.429,.054);
      for(const d of pair)box(m.steel,x+s*.567+d*.169,upper+3.294,Z,.027,.023,.861);
    }
  }
}

export function ferryBoat(k:FerryKit) {
  hull(k);
  lowerEnds(k);
  const deck=hullOutline(.985);
  const openings=pair.map(s=>rect(-2.36,2.343,Z+3.688*s-.782,Z+3.688*s+.782));
  k.slab(k.m.trim,deck,upper-.029,.211,openings);
  k.slab(k.m.wood,hullOutline(.983),upper,.032,openings);
  wheelhouse(k);
  cabin(k);
}
