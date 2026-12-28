import { type Plan, type Point } from './space-shanghai-block';
import { ceiling, endPool, rounded, spaY, west, type Wellness } from './space-shanghai-w-wellness-kit';
import { letters, plant } from './space-shanghai-w-wellness-trim';
import { treatment } from './space-shanghai-w-wellness-treatment';

const hub=19.193,axis=85.678;
export function curve(a:number,r:number):Point {
  return [hub+Math.cos(a)*r,axis-Math.sin(a)*r];
}
const edge=(n:number,r:number)=>Array.from({length:n+1},(_,i)=>curve(Math.PI*i/n,r));

function envelope(k:Wellness){
  const {m,bar,slab,spa,limit,coin,spot}=k;
  const end=limit(endPool)[0];
  for(const [x0,x1] of [[west,13.052],[16.608,end-.066]]){
    // At the eastern jamb the glazing loses forty centimetres within the
    // depth of this wall. Clip the end exactly to the curtain, not a box.
    const endFace:Plan=x0===west?[[x1,endPool],[x1,endPool+.142]]:
      k.run(endPool,endPool+.142);
    slab(m.wall,[[x0,endPool],...endFace,[x0,endPool+.142]],.001,ceiling-.002);
    bar(m.gold,(x0+x1)*.5,1.731,endPool-.016,x1-x0,.122,.026);
    bar(m.blue,(x0+x1)*.5,4.939,endPool-.019,x1-x0,.038,.029);
  }
  bar(m.wall,14.83,(ceiling+2.361)*.5,endPool+.071,3.556,ceiling-2.361,.141);
  bar(m.wick,14.83,2.339,endPool+.076,3.433,.043,.11);
  const divider=85.151;
  for(const [z1,z2] of [[divider,86.723],[89.466,95.72]]) {
    bar(m.plaster,west+.091,1.246,(z1+z2)*.5,.18,2.492,z2-z1);
    bar(m.gold,west+.189,.084,(z1+z2)*.5,.034,.168,z2-z1);
  }
  bar(m.plaster,west+.092,2.413,88.094,.181,.161,2.743);
  bar(m.plaster,west+.091,3.982,90.435,.181,2.613,10.56);
  for(const z of [86.718,89.474])bar(m.gold,west+.113,1.171,z,.219,2.34,.071);
  // The level change is entirely within the host's 5.30 m clear height.
  // An open half circle cuts through one slab with no cap below the treads.
  slab(m.plaster,spa,spaY-.181,.181,[edge(30,2.437)]);
  for(let i=0;i<15;i++){
    const a=i*Math.PI/15,b=(i+1)*Math.PI/15,h=spaY*(i+1)/16;
    const plan:Plan=[curve(a,.931),curve(a,2.415),curve((a+b)*.5,2.415),
      curve(b,2.415),curve(b,.931),curve((a+b)*.5,.931)];
    slab(m.plaster,plan,h-.17,.17);
    const [x,z]=curve((a+b)*.5,1.682);
    k.place(x,h,z,-(a+b)*.5,()=>{
      bar(m.gold,0,-.017,.119,1.342,.017,.037);
    });
    k.edge(m.gold,curve(a,2.395),curve(b,2.395),h-.163,.151,.099);
    k.edge(m.wick,curve(a,2.416),curve(b,2.416),h-.161,.017,.063);
    for(const r of [.971,2.332]){
      const [u,v]=curve((a+b)*.5,r);
      coin(m.gold,u,h+.464,v,.016,.933,7);
    }
  }
  for(const r of [.971,2.332])k.tube(m.gold,
    Array.from({length:19},(_,i)=>{
      const [x,z]=curve(i*Math.PI/18,r);
      return [x,.997+spaY*i/19.2,z];
    }),.034,38);
  coin(m.plaster,hub,ceiling*.5,axis,.934,ceiling-.003,32);
  for(const h of [.091,2.381,spaY+.048,ceiling-.062])coin(m.gold,hub,h,axis,.953,.061,32);
  for(let i=0;i<21;i++) {
    const a=Math.PI*i/21,b=Math.PI*(i+1)/21;
    const p=curve(a,2.477),q=curve(b,2.477);
    k.edge(m.plaster,p,q,spaY,.874,.069);
    k.edge(m.gold,p,q,spaY+.874,.043,.082);
    k.edge(m.blue,p,q,spaY+.913,.013,.044);
  }
  bar(m.plaster,19.972,spaY+.44,axis+.04,3.394,.88,.091);
  bar(m.gold,19.972,spaY+.91,axis+.04,3.406,.059,.097);
  for(const [x,z] of [[14.21,85.96],[16.554,89.701],[15.11,91.653],[18.119,91.843],
    [12.828,88.728],[20.751,87.621]])spot(x,z,spaY-.181);
  for(const [x,z] of [[16.826,84.733],[19.18,83.746],[20.766,85.202],[14.028,84.258],[15.662,86.615]])spot(x,z);
}

// A stepped ivory desk, a separate island and suspended black merchandise
// cases match the W floor photograph, without a logo image or a web font.
function reception(k:Wellness) {
  const {m,bar,coin,slab,place,ball}=k;
  place(17.526,0,89.214,Math.PI/2,()=>{
    slab(m.plaster,rounded(3.862,1.342,.422),.023,.976);
    for(let i=0;i<8;i++){
      const high=i===7;
      const w=3.846+.084*Math.sin(i*.941),d=1.446+.075*Math.cos(i*.88);
      slab(m.plaster,rounded(w,d,.49),.068+.121*i,.114);
      if(high)slab(m.satin,rounded(w+.037,d+.009,.503),1.031,.041);
    }
    bar(m.gold,0,.046,.632,2.771,.032,.069);
    place(0,0,-1.588,0,()=>{
      for(let i=0;i<4;i++){
        const w=4.232+.014*Math.cos(i*1.3);
        slab(m.plaster,rounded(w,.722,.315),.013+i*.619,.61);
      }
      letters(k,'AWAY',0,1.809,.384,.266);
      bar(m.wick,0,2.41,.396,3.572,.019,.081);
    });
    bar(m.piano,-.54,1.166,0,.449,.234,.043,.31);
    bar(m.silver,-.54,1.097,.043,.398,.041,.19);
    for(const u of [-1.32,1.247]){
      coin(m.gold,u,1.152,.094,.102,.157,9,.053);
      for(let i=-1;i<=1;i++)ball(u<0?m.orange:m.leaf,u+.067*i,1.252+.038*(1-Math.abs(i)),.095,.056,.057,.064,6);
    }
  });
  place(15.338,0,91.617,-.169,()=>{
    for(let i=0;i<6;i++){
      const d=.934+.053*Math.sin(i*1.42);
      slab(m.plaster,rounded(1.835,d,.359),.043+i*.142,.136);
    }
    slab(m.satin,rounded(1.901,.993,.392),.891,.062);
    for(const u of [-.524,.005,.565]) {
      coin(m.silver,u,.984,.003,.154,.062);
      coin(u<0?m.blue:m.gold,u,1.116,.003,.083,.232,9);
      coin(m.glass,u,1.189,.003,.137,.361);
      ball(m.glass,u,1.363,.003,.137,.069,.137,8);
      coin(m.gold,u,1.452,.003,.035,.042,8);
    }
  });
  place(15.897,0,93.421,Math.PI,()=>{
    bar(m.plaster,0,.206,0,5.089,.397,.548);
    for(let i=0;i<=5;i++) {
      const u=(i-2.5)*.946;
      bar(m.piano,u,1.542,0,.033,1.903,.381);
    }
    for(let i=0;i<5;i++){
      const h=.607+i*.391;
      bar(m.piano,0,h,0,4.741,.026,.414);
      bar(m.wick,0,h-.015,.148,4.69,.016,.027);
      for(let j=0;j<5;j++){
        if((i*3+j)%6===1)continue;
        for(let t=0;t<3;t++){
          const u=(j-2)*.946+(t-1)*.172;
          const size=.101+.038*((i*3+j+t)%4);
          const shade=[m.pool,m.gold,m.plaster,m.blue,m.wall][(i+2*j)%5];
          if((j+i)%2===0)bar(shade,u,h+.012+size*.5,.009,.144,size,.154);
          else{
            coin(shade,u,h+.013+size*.5,.021,.063,size,7);
            coin(m.silver,u,h+.033+size,.021,.034,.041,7);
          }
        }
      }
    }
  });
  plant(k,12.624,0,92.866,.91);
  plant(k,18.391,0,92.165,.96);
}

export function away(k:Wellness) {
  envelope(k);
  reception(k);
  treatment(k);
}
