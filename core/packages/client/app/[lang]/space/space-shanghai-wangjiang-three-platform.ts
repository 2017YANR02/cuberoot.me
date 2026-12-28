import type { Vec3 } from './space-state';
import type { Plan } from './space-shanghai-block';
import { deck, drop, lerp, mix, paving, pi, type Station } from './space-shanghai-wangjiang-three-kit';

export const riverEdge=-6.56, front=-3.82, back=4.26, rearEdge=5.56;
export const lounge=-6.08, services=2.5, eastWall=7.8;
export const slant=(x:number)=>front-(x-services)*1.2/(eastWall-services);

// The approach touches the south edge of Qichangzhan's existing 5 m path.
// Its two panels meet on the centreline sample at world X 1763.9. These
// are station-local points, so there is no dependency on the bridge TS.
const toe:Vec3[]=[
  [-.991852,.041,-11.636358],[1.807122,.041,-11.557135],[3.306399,.041,-11.506037],
];
function approach({m,patch,beam}:Station) {
  const head:Vec3[]=[[-.74,deck,riverEdge],[1.628,deck,riverEdge],[2.9,deck,riverEdge]];
  for(let i=0;i<2;i++){
    const a=toe[i], b=head[i], c=head[i+1], d=toe[i+1];
    patch(m.pavement,a,b,c,d);
    patch(m.iron,drop(a,.156),drop(d,.156),drop(c,.156),drop(b,.156));
    for(let j=1;j<9;j++){
      const p=mix(a,b,j/9),q=mix(d,c,j/9);
      beam(m.zinc,drop(p,-.002),drop(q,-.002),.011,.012);
    }
  }
  for(const i of [0,2]){
    const [a,b]=i===0?[toe[i],head[i]]:[head[i],toe[i]];
    patch(m.pavement,a,drop(a,.156),drop(b,.156),b);
    beam(m.wood,drop(a,-.046),drop(b,-.046),.089,.081);
  }
}

export function platform(k:Station) {
  const {m,box,slab,beam,patch,floor}=k;
  approach(k);

  // A continuous dark subfloor catches the 10 mm open joints in the
  // anti-slip decking. The I-joists below are visible at the floating lip.
  const deckPlan:Plan=[[-8.24,riverEdge],[eastWall,riverEdge],[eastWall,slant(eastWall)],
    [services,front],[services,-1.45],[0,-1.45],[0,rearEdge],[-8.24,rearEdge]];
  floor(m.iron,deckPlan,deck-.008,.119);
  const strip=(a:number,b:number,n:number,left:number,end:(z:number)=>number)=>{
    for(let i=0;i<n;i++){
      const u=lerp(a,b,i/n)+.005, v=lerp(a,b,(i+1)/n)-.005;
      const x=end(u),y=end(v);
      const mat=(i*11+n)%9===3?m.shade:m.wood;
      const joints=Math.max(1,Math.round((x-left)/4.85));
      for(let j=0;j<joints;j++){
        const offset=(i%3-1)*.71;
        const lo=j===0?left:lerp(left,Math.min(x,y),j/joints)+offset+.003;
        const hi=lerp(left,Math.min(x,y),(j+1)/joints)+offset-.003;
        const A=j+1===joints?x:hi, B=j+1===joints?y:hi;
        patch(mat,[lo,deck,u],[lo,deck,v],[B,deck,v],[A,deck,u]);
      }
    }
  };
  strip(riverEdge,slant(eastWall),10,-8.24,()=>eastWall);
  strip(slant(eastWall),front,8,-8.24,z=>services+(front-z)*(eastWall-services)/1.2);
  strip(front,-1.45,16,lounge,()=>services);
  strip(-1.45,back,38,lounge,()=>0);
  strip(back,rearEdge,9,-8.24,()=>0);
  for(let j=0;j<14;j++){
    const x=lerp(-8.24,lounge,(j+.5)/14);
    for(const side of [-1,1]){
      const center=(front+back)*.5;
      box(j%5===0?m.shade:m.wood,x,deck-.019,center+side*(back-front)/4,
        (lounge+8.24)/14-.01,.038,(back-front)/2-.006);
    }
  }
  for(const z of [riverEdge+.029,rearEdge-.029]){
    const far=z<0?eastWall:0;
    box(m.wood,(far-8.24)/2,deck-.041,z,far+8.24,.068,.06);
  }
  box(m.wood,-8.21,deck-.047,(riverEdge+rearEdge)/2,.062,.076,rearEdge-riverEdge-.122);
  // Set the ribbed steel base back from the timber edge. The old grass
  // remains under the span and the pier feet extend down into it.
  for(const x of [-7.8,-6.08,-4.08,-2.08,-.25,2.3,4.8,7.4]){
    const end=x<0?5.16:x<2.5?-1.65:slant(x)-.16;
    const n=x<0?4:2;
    const len=end-riverEdge-.33;
    const z=riverEdge+.33+len*.5;
    box(m.iron,x,deck-.211,z,.072,.159,len);
    box(m.zinc,x,deck-.277,z,.17,.021,len+.003);
    for(let i=0;i<n;i++) {
      const v=lerp(riverEdge+.391,end-.05,i/(n-1));
      box(m.pavement,x,-.109,v,.32,.329,.339);
      box(m.iron,x,.056,v,.226,.022,.222);
    }
  }

  // Two 135 mm risers inside, plus a separate rear ramp to the glass door.
  const tread=deck-.135;
  box(m.pavement,services/2,tread-.154,-1.22,services,.308,.46);
  box(m.wood,services/2,deck-.129,-1.486,services,.164,.071);
  box(m.zinc,services/2,tread-.014,-1.006,services,.028,.031);
  box(m.zinc,services/2,deck-.014,-1.469,services,.028,.031);
  const yard:Plan=[[0,-.99],[services,-.99],[services,front],[eastWall,slant(eastWall)],
    [eastWall,-.79],[10.86,-.79],[10.86,7.73],[-8.24,7.73],[-8.24,rearEdge],[0,rearEdge]];
  floor(m.pavement,yard,paving,.248);
  // The wheelchair return along the land side has a level door landing.
  slab(m.pavement,[-6.56,paving+.002,rearEdge],[-6.56,paving+.002,7.04],
    [-2.17,deck,7.04],[-2.17,deck,rearEdge],.139);
  box(m.pavement,-1.16,deck-.141,6.3,2.02,.282,1.48);
  for(const z of [5.623,6.984]){
    const a:Vec3=[-6.55,paving+.036,z], b:Vec3=[-2.17,deck+.034,z];
    beam(m.zinc,a,b,.058,.044);
    if(z>6)beam(m.zinc,b,[-.141,deck+.034,z],.059,.045);
  }
  beam(m.zinc,[-.171,deck+.034,rearEdge],[-.171,deck+.034,6.95],.062,.047);
  // Outer step from the garden and the fixed stainless waste receptacle.
  box(m.pavement,-7.42,tread-.109,5.76,1.619,.218,.4);
  k.disc(m.metal,-7.943,deck+.392,-6.171,.153,.784,20);
  k.disc(m.iron,-7.943,deck+.784,-6.171,.146,.018,20);
  k.disc(m.zinc,-7.943,deck+.727,-6.171,.16,.042,20);
}

export function terrace(k:Station) {
  const {m,box,beam,at,rod,disc}=k;
  // Thin continuous cantilever seat wraps the west corner of the lounge.
  function seat(length:number,panes:number){
    box(m.fir,0,deck+.419,0,length,.044,.357);
    box(m.shade,0,deck+.401,-.178,length,.022,.015);
    for(let j=0;j<=panes;j++){
      const x=(j/panes-.5)*(length-.151);
      box(m.metal,x,deck+.379,0,.031,.042,.303);
      rod(m.zinc,[x,deck+.379,-.114],[x,deck+.183,.191],.021);
    }
  }
  at(-3.13,0,-4.042,0,()=>seat(5.95,5));
  at(-6.302,0,.079,-pi/2,()=>seat(8.573,7));
  const a:Vec3=[2.821,deck+.454,slant(2.821)-.278],b:Vec3=[7.54,deck+.454,slant(7.54)-.278];
  beam(m.fir,a,b,.402,.052);
  for(let j=0;j<=6;j++){
    const [x,y,z]=mix(a,b,(j+.32)/6.64);
    rod(m.metal,[x,y-.06,z-.106],[x+.049,y-.242,z+.22],.026);
    box(m.zinc,x,y-.076,z,.061,.05,.368);
  }
  function bistro(x:number,z:number,a:number){
    at(x,deck,z,a,()=>{
      // Round folding table, crossed steel frames and a pair of light
      // slatted green chairs as photographed at No. 3.
      disc(m.green,0,.731,0,.294,.024,24);
      disc(m.teal,0,.707,0,.158,.03,16);
      for(const side of [-1,1]) {
        for(const s of [-1,1])
          rod(m.green,[s*.24,.013,side*.143],[-s*.13,.707,side*.12],.021);
        at(side*.591,0,-.02,side*pi/2,()=>{
          for(const s of [-1,1]){
            rod(m.green,[s*.185,.013,.204],[s*.185,.811,-.25],.019);
            rod(m.green,[s*.184,.013,-.177],[s*.184,.426,.184],.019);
            rod(m.zinc,[s*.174,.249,.058],[s*.201,.249,.058],.027);
          }
          for(const y of [.626,.736]){
            box(m.green,0,y,-.25+(.811-y)*.559,.422,.077,.018,0,-.451);
          }
          for(let j=0;j<5;j++)box(m.green,0,.435,-.119+j*.067,.421,.021,.055);
          rod(m.green,[-.19,.154,.114],[.19,.154,.114],.014);
        });
      }
    });
  }
  bistro(-3.893,-4.92,.022);
  bistro(4.52,-5.21,-.175);
}
