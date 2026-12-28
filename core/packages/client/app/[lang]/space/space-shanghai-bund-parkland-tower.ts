import * as THREE from 'three';
import { between, length, localFace, wordmark, type Plan, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { oval, seq, signs, tau, up, type Paint, type Park } from './space-shanghai-bund-parkland-kit';
import type { Vec3 } from './space-state';

// KristallTurm KT-13, triangular grid. Four, five and four posts make
// exactly 26 equal bays per high level. The low circuit uses 16 of them.
const pitch=8;
const offset=Math.sqrt(3)*pitch/2;
export const levels=[.819,4.208,8.208,12.208];
export const top=16.208;
export const court=.208;
const rows=[4,5,4];
export const poles:Plan=rows.flatMap((n,j)=>seq(n).map((i):Point=>[(i-(n-1)/2)*pitch,(j-1)*offset]));
export const bays:[number,number][]=[
  [0,1],[1,2],[2,3],[4,5],[5,6],[6,7],[7,8],[9,10],[10,11],[11,12],
  [0,4],[0,5],[1,5],[1,6],[2,6],[2,7],[3,7],[3,8],
  [9,4],[9,5],[10,5],[10,6],[11,6],[11,7],[12,7],[12,8],
];
export type Tower=ReturnType<typeof towerKit>;
export function towerKit(k:Park) {
  const {m,batch,finish}=k;
  const color={
    ...m,
    deck:heritageFinish(finish('pine terrace',0x996543,.049,.553,.149),'deck'),
    steel:finish('galvanised steel',0x354147,.653,.386,.112),
    sand:finish('pine decking',0xdfb06c,.071,.474,.163),
    black:finish('rubber treads',0x23262a,.045,.773,.041),
    nylon:finish('cobalt rope',0x0868aa,.04,.593,.136),
    saffron:finish('safety markings',0xf6b635,.096,.464,.253),
    vermilion:finish('orange line',0xd9502f,.033,.462,.136),
    green:finish('polyester line',0x187662,.074,.49,.121),
    wire:finish('wire rope',0x5d6566,.67,.378,.083),
  };
  const brace=(p:Vec3,q:Vec3,w:number,paint:Paint=color.steel,depth=w)=>batch(paint).strut(p,q,w,4,depth);
  const rod=(p:Vec3,q:Vec3,d:number,paint:Paint=m.alloy,n=6)=>batch(paint).strut(p,q,d,n);
  return {...k,m:color,brace,rod};
}

export function frame(t:Tower) {
  const {m,brace,post,slab,rod}=t;
  for(const [i,[x,z]] of poles.entries()) {
    post(x,.012,z,.351,.535,m.ink,.316,10);
    post(x,.491,z,.253,.119,m.alloy,.255,9);
    post(x,.581,z,.185,top-.753,m.steel,.182,12);
    for(const [j,y] of levels.entries()) {
      const ring=oval(x,z,1.096,1.096,6,Math.PI/6);
      slab(ring,y,.123,m.oak);
      slab(oval(x,z,1.106,1.106,6,Math.PI/6),y-.118,.107,m.steel);
      post(x,y-.318,z,.242,.106,m.alloy,.242,8);
      post(x,y+.071,z,.203,.137,m.saffron,.203,8);
      if(!j)continue;
      for(let j=0;j<6;j++) {
        const angle=j*tau/6,r=.664;
        const u=x+r*Math.cos(angle),v=z+r*Math.sin(angle);
        brace([u,y+.003,v],[u,y+.023,v],.046,m.steel);
      }
      const cable=y+2.26;
      post(x,cable-.105,z,.236,.21,m.alloy,.233,8);
      for(const sign of signs)
        brace([x,y-.748,z],[x+sign*.737,y-.211,z],.06);
    }
    if(i%2===0) {
      rod([x,top-.56,z],[x,top-.459,z],.251,m.lamp,8);
      t.light.lamp([x,court,z],5.348,.353);
    }
  }
  for(const [i,[a,b]] of bays.entries()) {
    const p=poles[a],q=poles[b];
    brace(up(p,top-.344),up(q,top-.344),.151,m.steel,.277);
    for(const y of levels.slice(1)) {
      const z=y+2.917;
      if(i%2===0||i===17)brace(up(p,z),up(q,z),.073,m.steel,.109);
      if(i<10&&i%3===1) {
        for(const sign of signs)
          brace(up(p,y+1.646+1.53*sign),up(q,y+1.646-1.53*sign),.027,m.wire);
      }
    }
  }
}

// The roof terrace follows the six perimeter lines, with a separate
// switchback landing outside its southern edge. The entrance to the tube
// and the head of the stairs interrupt the timber rails and wire net.
export function upperDeck(t:Tower) {
  const {m,box,brace,slab}=t;
  const h=top;
  const rim:Plan=[[-16.68,0],[-12.399,-7.414],[12.399,-7.414],[16.68,0],
    [12.399,7.414],[-3.631,7.414],[-5.183,7.414],[-12.399,7.414]];
  slab([rim[0],rim[1],rim[2],rim[3],rim[4],rim[7]],h,.214,m.deck);
  for(let i=-27;i<=27;i++) {
    const x=i*.586,w=7.396-Math.max(0,Math.abs(x)-12.38)*1.731;
    box(x,h-.269,0,.103,.182,2*w,m.steel);
    if(!i||i%5===0)box(x,h-.392,0,.082,.057,2*w-.318,m.lamp);
  }
  const guard=(a:Point,b:Point)=>{
    const d=length(a,b),n=Math.ceil(d/2.484);
    brace(up(a,h+.091),up(b,h+.091),.098,m.steel,.161);
    brace(up(a,h+1.141),up(b,h+1.141),.089,m.oak);
    brace(up(a,h+2.481),up(b,h+2.481),.077,m.wire);
    for(let i=0;i<n;i++) {
      const p=between(a,b,i/n);
      brace(up(p,h),up(p,h+2.505),.083);
    }
    // Stainless safety mesh above the wood rail. A physical net keeps
    // the real view of Pudong clear when standing against the outer rail.
    for(let i=0,n=Math.ceil(d/.143);i<n;i++) {
      const p=between(a,b,(i+.5)/n);
      brace(up(p,h+1.176),up(p,h+2.478),.004,m.wire);
    }
    for(const i of seq(8)) {
      const y=h+1.298+.147*i;
      brace(up(a,y),up(b,y),.004,m.wire);
    }
    for(let i=0,n=Math.ceil(d/.176);i<n;i++) {
      const p=between(a,b,(i+.5)/n);
      brace(up(p,h+.134),up(p,h+1.128),.061,m.sand);
    }
  };
  for(const [i,a] of rim.entries()) {
    const b=rim[(i+1)%rim.length];
    brace(up(a,h-.143),up(b,h-.143),.129,m.steel,.274);
    if(i===5)continue;
    if(i===2)guard(a,between(a,b,.929));
    else if(i===3)guard(between(a,b,.156),b);
    else guard(a,b);
  }
  for(const i of [2,5])brace(up(rim[i],h-.12),up(rim[i],h+2.49),.087);
  const p=between(rim[2],rim[3],.929);
  brace(up(p,h),up(p,h+2.49),.089);
  // Narrow purlins and uncovered gable frames as seen in the 2024 photos.
  for(const i of seq(8)) {
    const x=-12.31+i*24.62/7;
    for(const s of signs) {
      brace([x,h+2.304,s*6.556],[x,h+2.948,s*4.68],.065,m.alloy);
      brace([x,h+2.47,s*7.394],[x,h+2.304,s*6.556],.082,m.steel);
    }
    for(const sign of signs)brace([x,h+2.443,sign*7.397],[x,h+3.794,0],.108,m.steel,.172);
    if(i===0||i===7||i===3||i===5)
      brace([x,h+2.448,-7.4],[x,h+2.448,7.4],.106,m.steel,.148);
    if(i%2===0)brace([x,h+3.614,-.817],[x,h+3.614,.817],.069,m.lamp);
  }
  for(const z of [-7.394,-3.748,0,3.748,7.394]) {
    const y=h+3.792-Math.abs(z)*.182;
    brace([-12.396,y,z],[12.396,y,z],.118,m.steel,.154);
  }
}

// Alternate the direction of the two half flights. Both risers and solid
// timber treads have physical geometry at the walking surface.
export function stairs(t:Tower) {
  const {m,box,brace,rod}=t;
  const x0=-9.02,x1=-5.321,west=-10.734,east=-3.412;
  const inner=7.396,outer=10.684,mid=9.04;
  const rise=2/12;
  const rail=(x:number,z:number,u:number,v:number,y:number)=>{
    const n=Math.ceil(Math.hypot(x-u,z-v)/.191);
    const a:Vec3=[x,y+1.081,z],b:Vec3=[u,y+1.081,v];
    brace(a,b,.087,m.oak);
    brace([x,y+.089,z],[u,y+.089,v],.057,m.steel);
    for(const i of seq(n)) {
      const p=between([x,z],[u,v],(i+.5)/n);
      brace(up(p,y+.098),up(p,y+1.055),.04,m.steel);
    }
  };
  for(const u of [west,x0-.076,x1+.077,east])for(const z of [inner+.072,outer-.073]) {
    // The riverside entrance lies between the two eastern uprights.
    box(u,.236,z,.344,.36,.352,m.ink);
    box(u,8.729,z,.136,17.069,.136,m.steel);
    box(u,17.27,z,.175,.057,.176,m.lamp);
  }
  function landing(left:number,right:number,y:number,start:boolean) {
    const x=(left+right)/2,z=(inner+outer)/2,w=right-left,d=outer-inner;
    box(x,y-.087,z,w,.174,d,m.oak);
    box(x,y-.196,z,w-.011,.081,d-.019,m.steel);
    if(start) {
      rail(east,inner,east,outer,y);
      if(y>court+.1)rail(x1,outer,east,outer,y);
      if(y<top-.1)rail(east,inner,x1,inner,y);
    } else {
      rail(west,inner,west,outer,y);
      rail(west,inner,x0,inner,y);
      rail(west,outer,x0,outer,y);
    }
  }
  for(let i=0;i<=8;i++) {
    const y=court+i*2,odd=i%2!==0;
    landing(odd?west:x1,odd?x0:east,y,!odd);
    if(i===8)break;
    const z=odd?8.237:9.843,w=1.484,dir=odd?1:-1;
    const at=(f:number,h=0,side=0):Vec3=>[odd?x0+(x1-x0)*f:x1+(x0-x1)*f,y+2*f+h,z+w*.5*side];
    for(let j=0;j<12;j++) {
      const [x,,v]=at((j+.5)/12);
      box(x,y+(j+1)*rise-.061,v,(x1-x0)/12+.001,.122,w,m.oak);
      const p=at(j/12,rise-.043);
      box(p[0]+.009*dir,p[1],v,.021,.038,w-.075,j%3?m.alloy:m.lamp);
      for(const side of signs) {
        const a=at((j+.5)/12,rise*.5,side);
        brace(a,[a[0],a[1]+1.028,a[2]],.046,m.steel);
      }
    }
    for(const side of signs) {
      brace(at(0,-.089,side),at(1,-.089,side),.085,m.steel,.202);
      brace(at(0,1.103,side),at(1,1.103,side),.077,m.oak,.089);
      brace(at(0,.469,side),at(1,.469,side),.028,m.steel);
    }
    const p=at(.15,-.19,-1),q=at(.85,-.19,-1);
    rod(p,q,.047,m.lamp,4);
  }
  for(let j=0;j<5;j++) {
    const y=court+j*4;
    box(-3.475,y+.756,9.01,.106,.639,.586,m.saffron);
    wordmark(t.g,localFace(-3.408,9.01,-Math.PI*.5),t.font,String(j+1),
      [0,y+.757,0],.392,.422,m.steel,{weight:0,depth:.018,curveSegments:2});
  }
  // A short return at the top protects the outer stairwell opening.
  rail(x1,mid,x1,outer,top);
}

// Removable climbing kit is shown in the shaded bay behind the counter.
// The return straps and the black rims sit just beneath the helmet shells.
function equipment(t:Tower) {
  const {box,m,rod,batch}=t;
  const z=6.653;
  for(const x of [18.126,20.532,22.938]) {
    box(x,1.279,z,.068,2.164,.283,m.steel);
    box(x,.234,z,.268,.066,.386,m.alloy);
  }
  for(const h of [.398,1.898,2.341]) {
    box(20.532,h,z,4.93,.054,.402,m.oak);
    box(20.532,h+.046,z-.17,4.93,.078,.039,m.steel);
  }
  rod([18.111,1.747,z],[22.941,1.747,z],.041,m.alloy);
  for(let i=0;i<12;i++) {
    const x=18.362+.3925*i;
    const shell=new THREE.SphereGeometry(1,10,5,0,tau,0,1.664);
    shell.scale(.129,.138,.163);
    const color=[m.saffron,m.vermilion,m.saffron,m.white,m.nylon,m.white][i%6];
    t.g.add(shell,color,[x,1.971,z]);
    const rim=seq(12).map(j=>[x+.13*Math.cos(tau*j/12),1.957,z+.163*Math.sin(tau*j/12)] as Vec3);
    batch(m.black).chain(rim,.018,4,true);
    box(x,1.937,z,.212,.031,.217,m.steel);
    for(const sign of signs) {
      const q=x+.041*sign;
      rod([q,2.097,z+.012],[q,2.079,z+.091],.014,m.black,4);
    }
  }
  for(let i=0;i<8;i++) {
    const x=18.451+.589*i;
    const webbing=i%2?m.vermilion:m.nylon;
    box(x,1.109,z+.043,.393,.123,.087,m.black);
    for(const s of signs) {
      const shoulder:Vec3[]=[[x+.119*s,1.087,z+.112],[x+.063*s,1.69,z+.072],
        [x+.069*s,1.784,z],[x+.073*s,1.658,z-.077],[x+.125*s,1.084,z-.063]];
      batch(webbing).chain(shoulder,.038);
      box(x+.093*s,1.363,z+.104,.076,.083,.049,m.alloy);
      const leg=seq(10).map(j=>[x+s*(.11+.093*Math.cos(j*tau/10)),.808+.154*Math.sin(j*tau/10),
        z+.115*Math.cos(j*tau/10)] as Vec3);
      batch(m.black).chain(leg,.049,4,true);
      rod([x+.157*s,.938,z+.07],[x+.138*s,1.101,z+.071],.034,webbing,4);
    }
    const ring=seq(9).map(j=>[x+.036*Math.cos(j*tau/9),1.002+.072*Math.sin(j*tau/9),z+.138] as Vec3);
    batch(m.alloy).chain(ring,.016,4,true);
    box(x,1.109,z+.103,.097,.078,.051,m.saffron);
  }
}

// Waiting tent, fence and a river-side access path at gate 2. The grass
// beneath the climbing poles belongs to the two park plots, not this site.
export function forecourt(t:Tower) {
  const {m,box,brace,slab,batch}=t;
  const fore:Plan=[[8.33,16.728],[8.39,14.498],[7.39,13.884],[.957,13.011],
    [-5.22,12.91],[-5.255,10.609],[-3.46,10.61],[-3.306,10.237],
    [8.184,10.174],[10.041,10.569],[11.446,11.973],[11.594,14.66],[11.512,16.728]];
  slab(fore,court+.002,.147,m.walk);
  slab([[11.81,5.937],[18.114,5.044],[25.79,5.683],[26.964,10.882],[24.34,13.77],
    [8.791,13.434],[7.636,11.717],[8.021,9.64]],.202,.161,m.slab);
  const tentX=20.641,tentZ=9.241;
  const poles:Plan=[[-3.653,-2.969],[3.653,-2.969],[3.653,2.969],[-3.653,2.969]];
  const peak:Vec3=[tentX,4.888,tentZ];
  for(let i=0;i<4;i++) {
    const a=poles[i],b=poles[(i+1)%4];
    const h=i%2?3.712:3.04;
    const p:Vec3=[tentX+a[0],h,tentZ+a[1]];
    brace([p[0],.182,p[2]],p,.071,m.alloy);
    brace(p,peak,.064,m.steel);
    const edge=(j:number):Vec3=>{
      const u=j/8;
      const [x,z]=between(a,b,u),sag=Math.sin(Math.PI*u),bend=1-.082*sag;
      return [tentX+x*bend,h+(6.752-2*h)*u-.428*sag,tentZ+z*bend];
    };
    for(const j of seq(8)) {
      const q=edge(j),r=edge(j+1);
      batch(m.white).triangle(r,q,peak);
      brace(q,r,.039,m.alloy);
    }
  }
  m.white.side=THREE.DoubleSide;
  equipment(t);
  box(20.64,.644,8.916,4.237,.824,.759,m.dark);
  box(20.64,1.115,8.916,4.39,.113,.86,m.oak);
  box(20.64,.656,9.311,4.115,.767,.037,m.sand);
  for(const dx of [-1.336,.348,1.272])box(20.64+dx,.616,9.349,.43,.073,.046,m.white);
  for(const x of [19.616,21.677]) {
    box(x,1.286,9.01,.046,.249,.061,m.alloy);
    box(x,1.471,8.981,.561,.311,.089,m.black);
    box(x,1.483,8.923,.478,.248,.01,m.blue);
    t.bench(x,7.652,0,1.263,.202);
  }
  // Open entrance and a separate return to the sheltered waiting area.
  const outline:Plan=[[8.122,13.971],[-16.993,11.876],[-17.224,-9.597],[-4.612,-11.396],
    [15.93,-10.682],[25.99,-8.837],[27.051,3.902],[27.328,12.296],[24.264,14.682],[11.887,14.218]];
  for(let j=1;j<outline.length;j++) {
    const a=outline[j-1],b=outline[j],d=length(a,b);
    for(let i=0,n=Math.ceil(d/2.421);i<=n;i++) {
      if(j>1&&i===0)continue;
      const [x,z]=between(a,b,i/n);
      box(x,.843,z,.079,1.447,.079,m.steel);
      box(x,1.565,z,.114,.06,.113,i%5?m.alloy:m.lamp);
    }
    for(const h of [.478,.81,1.156,1.485])brace(up(a,h),up(b,h),.053,m.steel);
  }
  for(const x of [8.041,11.903]) {
    box(x,1.66,14.151,.182,3.119,.197,m.steel);
    box(x,2.641,14.223,.213,.399,.212,m.saffron);
  }
  box(9.969,3.135,14.177,4.124,.38,.207,m.steel);
  box(9.969,2.971,14.304,3.716,.047,.056,m.lamp);
  wordmark(t.g,localFace(9.969,14.294,0),t.font,'MAGIC JUNGLE',
    [0,3.149,0],3.297,.24,m.white,{weight:0,depth:.031,curveSegments:2,spacing:.109});
  t.light.lamp([9.98,court,14.17],4.81,.89);
  t.light.shade([20.651,court,9.241],4.231,3.73,0,.454);
}
