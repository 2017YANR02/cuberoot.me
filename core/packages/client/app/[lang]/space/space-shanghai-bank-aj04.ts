import { block, front, length, localFace, type Plan } from './space-shanghai-block';
import { box, drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// North entrance to Junkang Financial Plaza. CCTN's aerial from the north
// shows the round inset in front of the west passage, low beds with light
// kerbs, the retail apron and rows of trees on either side of the approach.
// https://www.gooood.cn/shanghai-junkang-finacial-plaza-by-cctn-architectural-design.htm
// Keep the Yaolong Road curb behind OSM 55969366. The two mitres and
// courtyard radius are shared with the adjoining sections of the plaza.
const tau=Math.PI*2;
const y=-.16;
const north=(x:number)=>-76-.28*x;
const point=(a:number,r:number,h:number):Vec3=>[Math.cos(a)*r,h,Math.sin(a)*r];
const shop:Plan=[[-12.8,-35],[-18,-51.2],[-17,-57],[7.3,-63],[20,-41],[19,-34],[5.1,-26.7]];

export const bankAJ04:ShanghaiSite={
  key:'bankAJ04',ways:[],requires:['relation/14895239'],
  build(lots,material){
    const {g,finish,group}=block('Junkang north garden',[-3060,8929],lots,material);
    const stone=new Members(g,exteriorFinish(finish('Granite flags',0xb8b3a5,.037,.78,.084),'court'));
    const kerb=new Members(g,exteriorFinish(finish('Dressed kerbs',0xd5d1c6,.031,.76,.121),'cladding'));
    const dark=new Members(g,finish('Cast fittings and trunks',0x403d37,.18,.67,.051));
    const track=new Members(g,exteriorFinish(finish('Entrance paving',0x67686b,.035,.85,.053),'tarmac'));
    const leaf=new Members(g,bedding(finish('Evergreen',0x345735,.013,.88,.052)));
    const growth=new Members(g,bedding(finish('New leaves',0x6d883d,.015,.91,.059)));
    const twig=new Members(g,plantMaterial(finish('Outer twigs',0xb2cf9d,.012,.9,.035)));
    const lamp=new Members(g,finish('Recessed lighting',0xffdc9a,.036,.3,2.02));
    const bronze=new Members(g,finish('Bronze and timber',0x956646,.247,.47,.11));

    // Intersect each radial section with the high street, the avenue
    // setback and the as-built plinth, leaving the latter exposed.
    function section(deg:number){
      const a=deg*tau/360, c=Math.cos(a),s=Math.sin(a);
      const limit=Math.min(c>.631*s ? 89.7/(c-.631*s) : Infinity,95.1/(c-.718*s));
      const far=Math.min((-57-124*34/94)/(s+34/94*c),limit);
      const curb=Math.min(-76/(s+.28*c),limit);
      const near=Math.min(-81.2/(s+.28*c),limit);
      const back=Math.min(-87.65/(s+.28*c),limit);
      let foot=34.012;
      for(let i=0;i<shop.length;i++){
        const [x,z]=shop[i],b=shop[(i+1)%shop.length];
        const dx=b[0]-x,dz=b[1]-z,den=c*dz-s*dx;
        const r=(x*dz-z*dx)/den,t=(x*s-z*c)/den;
        if(t>=0 && t<=1)foot=Math.max(foot,r);
      }
      return [point(a,foot,y),point(a,curb,y),point(a,near,y),point(a,back,y),point(a,far,y)];
    }
    const degrees=new Set<number>([-123,-48]);
    for(let i=-122;i<-48;i++)degrees.add(i);
    for(const [x,z] of shop){
      const a=Math.atan2(z,x)*360/tau;
      if(a>-123 && a< -48)degrees.add(a);
    }
    const sections=[...degrees].sort((a,b)=>a-b).map(section);
    for(let i=1;i<sections.length;i++){
      const p=sections[i-1],q=sections[i];
      for(let d=0;d<4;d++){
        const mat=d===2?track:stone;
        const a=p[d],b=q[d],c=q[d+1],e=p[d+1];
        if(Math.hypot(c[0]-b[0],c[2]-b[2])>.001)mat.triangle(a,b,c);
        if(Math.hypot(e[0]-a[0],e[2]-a[2])>.001)mat.triangle(a,c,e);
      }
    }
    // Two north-facing shop thresholds, matched to the existing canopies.
    const f=front(shop[2],shop[3]),w=length(shop[2],shop[3]);
    for(const u of [-.17*w,.14*w]){
      for(let j=0;j<3;j++){
        const d=2.33+j*.365,top=.172-j*.121;
        box(kerb,f,u,(top-.18)/2,d,4.11+j*.29,top+.18,.369);
        box(bronze,f,u,top+.005,d+.112,3.98+j*.29,.012,.033);
      }
      for(const sign of [-1,1]){
        const x=u+sign*2.35;
        dark.strut(f(x,-.14,3.25),f(x,.91,2.14),.043);
        dark.strut(f(x,-.14,2.14),f(x,.91,2.14),.043);
      }
    }
    const basin=localFace(-25.52,-52.1,0);
    drum(kerb,basin,0,0,-.204,-.073,4.33,4.33,40);
    drum(track,basin,0,0,-.072,-.051,3.99,3.99,40);
    drum(dark,basin,0,0,-.052,-.025,3.57,3.57,40);
    for(let j=0;j<20;j++){
      const a=tau*j/20;
      drum(lamp,basin,3.79*Math.cos(a),3.79*Math.sin(a),-.05,-.023,.062,.065,5);
    }
    for(const [x,z] of [[-.66,-.52],[1.24,.44],[-1.33,1.48],[.27,-1.64]]){
      drum(bronze,basin,x,z,-.04,.073,.177,.149,7);
      drum(lamp,basin,x,z,.074,.108,.106,.108,7);
    }
    // Offset rows leave the two shop doors and the western passage open.
    const beds=[
      [-35.1,-63.75,2.62],[-26.7,-66.1,2.52],[-18.6,-68.45,2.41],
      [-4.5,-72.3,2.47],[4.5,-74.55,2.42],[15.1,-77.54,2.59],
      [24.4,-80.14,2.38],[33.1,-73.81,3.18],[38.03,-65.38,2.97],
      [41.84,-56.21,2.39],[25.3,-51.17,3.27],[20.05,-59.45,2.91],
      [-40.4,-81.61,2.65],[-31.1,-84.23,2.5],[-21.8,-87.5,2.33],
      [-12.5,-90.7,2.31],[-3.2,-93.6,2.6],[6.1,-96.4,2.28],
      [15.4,-99.8,2.54],
    ];
    let seed=9438;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(const [i,[x,z,r]] of beds.entries()){
      const t=localFace(x,z,i>=7&&i<12?.999:-.277);
      const width=r*1.83;
      box(kerb,t,0,-.024,0,width,.311,width*.83);
      box(leaf,t,0,.13,0,width-.33,.116,width*.83-.32);
      // Small clipped hedges border the walk-facing sides of the pits.
      for(const d of [-1,1]){
        box(i%3===0 ? growth : leaf,t,.04,.261,d*width*.281,
          width*.788,.237+.052*Math.sin(i+d),width*.144);
      }
      for(const side of [-1,1]){
        box(dark,t,side*(width/2-.018),-.034,0,.095,.12,1.11);
        box(lamp,t,side*(width/2+.036),-.041,0,.024,.054,.85);
      }
      const h=6.21+random()*3.51;
      drum(dark,t,0,0,.12,h*.59,.172,.067,6,false,false);
      const light=i%4===0;
      for(let j=0;j<5;j++){
        const a=j*2.4+random()*.53;
        const offset=j===4?.07:r*.505;
        const x0=offset*Math.cos(a),z0=offset*Math.sin(a),h0=h*(.544+j*.071);
        const end=t(x0,h0,z0);
        dark.strut(t(0,h*.37),end,.093,3);
        const k=r*(.62+random()*.175);
        const upper:Vec3[]=[],lower:Vec3[]=[];
        for(let v=0;v<6;v++){
          const b=a+v*tau/6,p=k*(.84+random()*.264);
          lower.push(t(x0+p*Math.cos(b),h0-.42*k,z0+p*Math.sin(b)));
          upper.push(t(x0+p*.8*Math.cos(b+.42),h0+.68*k,z0+p*.8*Math.sin(b+.42)));
        }
        for(let v=0;v<6;v++){
          const u=(v+1)%6;
          leaf.triangle(t(x0,h0-k,z0),lower[v],lower[u]);
          const m=(light && j>0) || j===4 ? growth : leaf;
          m.quad(lower[v],upper[v],upper[u],lower[u]);
          m.triangle(t(x0+.18*k,h0+k*1.24,z0),upper[u],upper[v]);
          const b=a+v*tau/6;
          const edge=(d:number,l:number)=>t(x0+k*(l*Math.cos(b)-d*Math.sin(b)),
            h0+k*(l-.29),z0+k*(l*Math.sin(b)+d*Math.cos(b)));
          twig.quad(edge(-.31,.24),edge(-.31,1.06),edge(.31,1.06),edge(.31,.24),.002,.995,.445,.005);
        }
      }
      if(i%3===1){
        for(let j=0;j<4;j++)box(bronze,t,0,.312,width*.42+.13+j*.12,2.16,.087,.104);
        for(const u of [-.828,.828])box(dark,t,u,.062,width*.42+.31,.124,.474,.66);
      }
    }

    // Cones of light remain separate under the planted canopy.
    for(const [x,z] of [[-30.8,-64.1],[-11.6,-69.9],[10.4,-75.3],[31.57,-68.84],
      [36.03,-55.59],[-34.8,-82.01],[-15.2,-88.88],[3.31,-95.18],[24.13,-86.06]]){
      const t=localFace(x,z,-.28);
      drum(dark,t,0,0,-.2,.28,.172,.132,7);
      drum(dark,t,0,0,.28,4.26,.081,.057,7);
      drum(lamp,t,0,0,4.26,4.775,.123,.117,7);
      drum(dark,t,0,0,4.775,4.87,.17,.15,7);
    }
    // Pavement bands indicate the walk from the street to the entrances.
    for(const x of [-19,-14,-1,8,13,18,23]){
      const d=north(x);
      const t=localFace(x,d,-.273);
      box(kerb,t,0,y+.01,3.22,.092,.019,6.36);
    }
    for(const batch of [stone,kerb,dark,track,leaf,growth,twig,lamp,bronze])batch.flush();
    return group();
  },
};
