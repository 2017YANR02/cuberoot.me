import { length, planPoint, localFace, type Plan, type Point } from './space-shanghai-block';
import { avenueTree } from './space-shanghai-avenue';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { type Hall, atrium, cafeNorth, cafeSouth, core, endEast, endWest, floor, galleryDepth,
  galleryLeft, garden, lobby, opening, panel, screenEnd, soffit, spot, tower, west, lite, foliage } from './space-shanghai-swfc-base-kit';

// Project the hall into the tower grid for joints, purlins and light fittings.
// Clip every run to the actual concave lobby, including the west cafe return.
const c=Math.cos(tower), s=Math.sin(tower), z0=core(0,0)[2];
const atCore=([x,z]:Point):Point=>[x*c+(z-z0)*s, (z-z0)*c-x*s];
const pair=(a:number,b:number,z:number,along:boolean):[Point,Point]=>along?
  [planPoint(core,a,z),planPoint(core,b,z)]:[planPoint(core,z,a),planPoint(core,z,b)];

function grid(plan: Plan, along: boolean, step:number, offset:number,
  run: (a:number,b:number,v:number,index:number)=>void) {
  const profile=plan.map(atCore).map(([x,z])=>along?[x,z]:[z,x]);
  const lo=Math.min(...profile.map(p=>p[1])), hi=Math.max(...profile.map(p=>p[1]));
  for(let j=Math.ceil((lo-offset)/step);j*step+offset<hi;j++) {
    const v=j*step+offset, ends:number[]=[];
    for(let i=0;i<profile.length;i++) {
      const [x,y]=profile[i], [u,w]=profile[(i+1)%profile.length];
      if((y>v)!==(w>v))ends.push(x+(u-x)*(v-y)/(w-y));
    }
    ends.sort((a,b)=>a-b);
    for(let i=0;i<ends.length-1;i+=2)
      if(ends[i+1]-ends[i]>.04)run(ends[i],ends[i+1],v,j);
  }
}

// Keep the darkening along the cafe plinth, seats and perimeter on the
// paving itself. The existing interior finish carries ambient and bounce
// in UV, avoiding a texture or additional runtime light.
function floorInlay(k: Hall) {
  const run=lobby.map(atCore);
  const top=new Members(k.g,k.m.paving);
  const qValues=run.map(p=>p[1]).sort((a,b)=>a-b);
  const cuts=qValues.filter((a,i)=>!i||a-qValues[i-1]>.0005);
  const edge=(a:Point,b:Point,x:number,z:number)=>{
    const u=b[0]-a[0],v=b[1]-a[1];
    const t=Math.min(1,Math.max(0,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v)));
    return Math.hypot(x-a[0]-u*t,z-a[1]-v*t);
  };
  function sample(x:number,z:number):[Vec3,number,number]{
    const p=core(x,floor,z);
    let d=Math.min(edge([-.528,-2.02],[5.733,-2.02],x,z),edge([-6.661,-14.441],[-6.661,-5.242],x,z),
      edge([-4.679,-64.969],[-.486,-48.938],p[0],p[2]));
    for(let i=0;i<run.length;i++)d=Math.min(d,edge(run[i],run[(i+1)%run.length],x,z));
    const ambient=.985-.409*Math.exp(-2.48*d);
    const tone=.008+.029*Math.exp(-.179*(z+4.673)**2)+.021*Math.exp(-.51*(p[0]+2.11)**2);
    return [p,ambient,tone];
  }
  type Tile=ReturnType<typeof sample>;
  const face=(a:Tile,b:Tile,c:Tile)=>top.triangle(a[0],b[0],c[0],a[1],a[2],b[1],b[2],c[1],c[2]);
  // Each band is split at every turn of the concave boundary. Omit the
  // collapsed half of a tile where two edges come to a single point.
  for(let j=1;j<cuts.length;j++) {
    const lo=cuts[j-1],hi=cuts[j],mid=(lo+hi)*.5;
    const edges:((z:number)=>number)[]=[];
    for(let i=0;i<run.length;i++) {
      const a=run[i],b=run[(i+1)%run.length];
      if((a[1]>mid)!==(b[1]>mid))edges.push(z=>a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]));
    }
    edges.sort((a,b)=>a(mid)-b(mid));
    const n=Math.ceil((hi-lo)/.72);
    for(let i=0;i<edges.length-1;i+=2) {
      const left=edges[i],right=edges[i+1];
      const width=(z:number)=>Math.max(0,right(z)-left(z));
      const count=Math.ceil(Math.max(width(lo),width(hi))/.72);
      for(let r=0;r<n;r++) {
        const a=lo+(hi-lo)*r/n,b=lo+(hi-lo)*(r+1)/n;
        const row=(z:number,u:number)=>sample(left(z)+width(z)*u/count,z);
        let u=row(a,0),v=row(b,0);
        for(let s=1;s<=count;s++) {
          const p=row(a,s),q=row(b,s);
          if(width(b)>.002)face(u,v,q);
          if(width(a)>.002)face(u,q,p);
          u=p;v=q;
        }
      }
    }
  }
  top.flush();
}

export function paving(k: Hall) {
  const {m}=k;
  k.slab(m.graphite,lobby,floor-.197,.189);
  floorInlay(k);
  const reveal=new Members(k.g,m.nickel);
  for (const along of [true,false]) {
    grid(lobby,along,1.286,along?.233:.471,(a,b,v)=>{
      const [p,q]=pair(a+.007,b-.007,v,along);
      const dx=q[0]-p[0], dz=q[1]-p[1], factor=.0045/length(p,q);
      const x=-factor*dz,z=factor*dx,y=floor+(along?.0015:.0018);
      reveal.quad([p[0]+x,y,p[1]+z],[q[0]+x,y,q[1]+z],
        [q[0]-x,y,q[1]-z],[p[0]-x,y,p[1]-z],1,0,1.2,1);
    });
  }
  reveal.flush();
  k.place(0,0,z0,tower,()=>{
    // Flush floor sockets at the multipurpose event end of the atrium.
    for(const v of [-7.483,-11.341,-15.199])for(const x of [-4.673,-.815,3.043,6.901]) {
      k.disc(m.steel,x,floor+.002,v,.129,.006,.129,1,14);
      k.disc(m.nickel,x,floor+.0059,v,.102,.003,.102,1,14);
      k.disc(m.paving,x,floor+.0081,v,.093,.002,.093,1,14);
      panel(k,m.graphite,x+.068,floor+.01,v,.016,.003,.031);
    }
  });
}

// The first 6.12 m of soffit and its four linear lights belong to the
// original podium. Butt the laylights against its rear edge.
function lightWell(k: Hall) {
  const {m}=k;
  const high:Plan=atrium.slice(2);
  const intercept=(a:Point,b:Point):Point=>{
    const v=([x,z]:Point)=>((z+67.55)*3-(x-10.75))/Math.sqrt(10);
    const ratio=(6.111-v(a))/(v(b)-v(a));
    return [a[0]+ratio*(b[0]-a[0]),a[1]+ratio*(b[1]-a[1])];
  };
  high.push(intercept(cafeNorth,west),intercept(opening,endEast));
  k.slab(m.fog,high,soffit+.003,.153);
  const gridPitch=2.84;
  for(const along of [true,false]) {
    grid(high,along,gridPitch,along?-.63:.072,(a,b,v)=>{
      const [p,q]=pair(a,b,v,along);
      k.span(p,q,w=>{
        const bottom=along?soffit-.292:soffit-.233;
        panel(k,along?m.bronze:m.nickel,0,(bottom+soffit)/2,0,w,soffit-bottom,.19);
        panel(k,m.steel,0,bottom-.018,0,w,.029,.247);
        if(!along)return;
        for(let j=Math.ceil((a-.072-1.42)/gridPitch);j*gridPitch+.072+1.42<b-.38;j++) {
          const l=j*gridPitch+.072+1.42;
          if(l<a+.38)continue;
          const x=l-(a+b)/2;
          spot(k,x,bottom-.033,0,.086);
          panel(k,m.bronze,x,bottom-.015,0,.341,.065,.299);
        }
      });
    });
    grid(high,along,gridPitch,(along?-.63:.072)+gridPitch/2,(a,b,v)=>{
      const [p,q]=pair(a,b,v,along);
      k.span(p,q,w=>panel(k,m.steel,0,soffit-(along?.093:.078),0,w,.107,.064));
    });
  }
  for(let i=0;i<high.length;i++)k.span(high[i],high[(i+1)%high.length],w=>{
    panel(k,m.nickel,0,soffit-.172,0,w,.362,.181);
    panel(k,m.bronze,0,soffit-.377,0,w,.064,.21);
  });
}

// External fixed shading stops above the garden glazing. Folded noses
// catch a thin highlight; the inclined trusses land on individual shoes.
function shades(k: Hall, a: Point, b: Point, gardenWall: boolean) {
  const {m}=k;
  k.span(a,b,w=>{
    const start=3.03, h=soffit-.12, n=Math.max(3,Math.round(w/1.511));
    const apron=gardenWall?.018:.211;
    if(gardenWall) {
      k.pane(0,(floor+h)/2,-.103,w,h-floor);
      panel(k,m.nickel,0,floor+.111,-.091,w,.216,.183);
      panel(k,m.steel,0,start-.086,-.095,w,.143,.213);
    }
    for (let j=0;j<=n;j++) {
      const x=(j/n-.5)*(w-.146);
      const shoulder=apron+(j===0||j===n?.464:.237);
      panel(k,m.steel,x,floor+.13,shoulder,.236,.238,.289);
      panel(k,m.nickel,x,floor+.277,shoulder,.155,.046,.201);
      k.rod(m.steel,[x,floor+.281,shoulder],[x,h,apron+.065],.117,.148,false);
      if(gardenWall)panel(k,m.nickel,x,h*.5,-.126,.065,h,.111);
      for(let i=0;i<6;i++) {
        const y=1.384+2.523*i;
        const v=shoulder+(apron+.065-shoulder)*(y-.32)/(h-.32);
        k.rod(m.nickel,[x,y,apron-.062],[x,y,v+.093],.056,.041,false);
        k.disc(m.steel,x,y+.035,v,.049,.045,.049,1,8);
      }
    }
    for (let i=0;i<27;i++) {
      const y=start+i*.442;
      panel(k,m.nickel,0,y,apron-.045,w-.055,.101,.223,0,-.26);
      panel(k,m.bronze,0,y+.025,apron+.062,w-.067,.055,.026);
    }
  });
}

function eastWall(k: Hall) {
  const {m}=k;
  k.span(opening,endEast,w=>{
    const a=w/2-10.03,b=w/2-5.1,u=(a+b)/2;
    // Stop at the closed shop doors on the return, clear of the 2F bridge.
    for(const [l,r] of [[-w/2,a],[b,w/2]]) {
      panel(k,m.stone,(l+r)/2,(floor+soffit)/2,-.099,r-l,soffit-floor,.242);
      panel(k,m.bronze,(l+r)/2,floor+.119,.047,r-l,.224,.071);
      panel(k,m.steel,(l+r)/2,floor+.236,.058,r-l,.017,.026);
    }
    panel(k,m.stone,u,(4.73+soffit)/2,-.111,b-a-.003,soffit-4.73,.249);
    panel(k,m.nickel,u,4.643,-1.974,b-a,.178,4.27);
    panel(k,m.chalk,u,4.537,-1.955,b-a-.089,.042,4.133);
    panel(k,m.paving,u,floor-.083,-2.064,b-a+.042,.166,4.136);
    for(const s of [-1,1]) {
      const x=u+s*((b-a)*.5-.057);
      panel(k,m.stone,x,2.32,-2.08,.117,4.55,4.193);
      panel(k,m.bronze,x,2.32,.035,.139,4.567,.125);
      panel(k,m.nickel,x,2.32,-3.986,.164,4.569,.16);
      spot(k,u+s*1.17,4.519,-1.14);
      spot(k,u+s*1.17,4.519,-3.21);
      for(let j=0;j<2;j++) {
        const u0=u+s*(.563+1.143*j);
        lite(k,u0,-3.977,1.13,floor,3.292);
        if(!j)panel(k,m.nickel,u0-s*.474,1.263,-3.875,.052,.718,.086);
      }
    }
    lite(k,u,-3.994,b-a-.168,3.315,4.512);
    panel(k,m.bronze,u,2.328,-4.128,b-a,4.576,.077);
    panel(k,m.nickel,u,4.352,-.011,b-a-.142,.41,.347);
    // Lit directory and a projecting threshold strip, beside the passage.
    const x=a-1.376;
    panel(k,m.bronze,x,1.46,.089,1.694,2.025,.147);
    panel(k,m.fog,x,1.46,.181,1.607,1.934,.049);
    for(let j=0;j<4;j++) {
      const y=.807+j*.426;
      panel(k,m.nickel,x-.022,y+.183,.218,1.437,.015,.013);
      for(let i=0;i<5;i++) {
        const t=x-.299+i*.228;
        panel(k,[m.blue,m.wood,m.nickel,m.brass,m.leaf][(i+j)%5],t,y+.017,.219,.195,.186,.024);
        panel(k,m.nickel,t,y-.119,.229,.153,.019,.011);
      }
    }
  });
  const angle=Math.atan2(endEast[1]-opening[1],endEast[0]-opening[0]);
  const wall=localFace(endEast[0],endEast[1],angle);
  k.sign('SHOPS',wall(-7.565,4.342,.17),angle,1.857,.226);
  for (const [i,level] of ['B1','1F','2F','3F'].entries()) {
    k.sign(level,wall(-11.976,.834+i*.426,.212),angle,.276,.144,m.graphite);
  }
}

export function atriumEnvelope(k: Hall) {
  const {m}=k;
  lightWell(k);
  eastWall(k);
  shades(k,cafeNorth,west,false);
  shades(k,garden,cafeSouth,false);
  shades(k,endWest,screenEnd,true);
  k.span(screenEnd,garden,w=>panel(k,m.brass,0,(soffit+floor)/2,0,w+.045,soffit-floor,.14));
  k.place(0,0,z0,tower,()=>{
    // Taper the planted strip with the slab cut. The return past the
    // screen remains open to the glazed reveal and the existing wing.
    const bed:Plan=[[-8.544,-15.482],[-9.23,-15.482],[-11.143,-4.248],[-8.544,-4.248]];
    k.slab(m.stone,bed,.051,.381);
    k.slab(m.laurel,bed,.434,.068);
    const z=(galleryDepth-15.47)/2;
    panel(k,m.nickel,galleryLeft-.182,.43,z,.092,.176,11.191);
    panel(k,m.steel,galleryLeft-.18,.527,z,.12,.026,11.226);
    for(let i=0;i<28;i++)foliage(k,[-8.804,.491,-15.17+i*.394],.246,.548+.179*Math.cos(2.55*i),9,i*3);
  });
  for(let i=0;i<19;i++) {
    const z=-15.067+i*.568, x=-8.926-.39*i/18+.048*Math.sin(i*1.72);
    const at=core(x,.492,z), rise=1.39+.48*Math.cos(i*1.432)**2;
    avenueTree(k.g,[...at,.143,rise,.273+.075*i/18,.427,tower,3,113+i],m.wood,m.canopy);
    if(i>=6&&i%2===0) {
      const behind=core(x-.504-.142*i/18,.503,z-.248);
      avenueTree(k.g,[...behind,.324,2.121+.711*Math.sin(1.713*i)**2,.413,.486,tower,1,813+i],m.wood,m.canopy);
    }
  }
}
