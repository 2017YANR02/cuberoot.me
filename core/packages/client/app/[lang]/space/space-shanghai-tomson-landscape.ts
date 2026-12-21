import * as THREE from 'three';
import type { TomsonCourt } from './space-shanghai-tomson-garden';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { path } from './space-shanghai-plaza';
import { type Point, type Plan, front, length, panel, between, ribbon, sides } from './space-shanghai-block';
import { avenueTree } from './space-shanghai-avenue';
import type { Vec3 } from './space-state';

// Small date palms at the garden court. The leaflets follow an arched
// centre rib with shorter tips towards its two ends.
function palm(site:TomsonCourt,[x,z]:Point,h:number) {
  const {g,disc,bark,hedge,grass}=site;
  disc([x,z],.083,.148,h,bark,9,.267);
  for(let i=0;i<13;i++)disc([x,z],h-i*.071,.228-i*.003,.041,bark,9,.203);
  for(let j=0;j<12;j++){
    const t=j*2.4+x,c=Math.cos(t),s=Math.sin(t);
    const w=j<7?2.161:1.71, drop=j<7?1.427:.762;
    const limb=(f:number,d:number,dy:number):Vec3=>[
      x+f*w*c-s*d,h+2.234*f-2.008*f*f*drop+dy,z+f*w*s+c*d,
    ];
    const tip=(side:number)=>{
      const strip:Vec3[]=[],spine:Vec3[]=[];
      for(let k=0;k<=16;k++){
        const f=k/16,d=.082+.42*Math.sin(f*3.142);
        spine.push(limb(f,0,0));
        strip.push(limb(f+.111,d*side*(k%2?.663:1),-.767*d));
      }
      const m=j%3?hedge:grass;
      ribbon(g,strip,spine,m); ribbon(g,spine,strip,m);
    };
    tip(1);tip(-1);
  }
}

function waterside(site:TomsonCourt, pond:Plan){
  const {g,plan,pt,ring,disc,box,water,light,gold,shadow,marble,limestone,bronze,pale,finish}=site;
  const spray=finish('Falling water',0xa1c5c8,.172,.232,.672);
  const tau=Math.PI*2;
  const basin=(u:number,v:number,r:number,k:number)=>{
    const p=pt(u,v);
    disc(p,.026,r,.284,shadow,40);
    disc(p,.288,r-.128,.084,water,40);
    ring(p,.28,r+.084,.286,.197,marble,40);
    ring(p,.37,r-.21,.039,.03,light,40);
    for(let i=0;i<k;i++){
      const a=tau*i/k,c=Math.cos(a),s=Math.sin(a);
      const x=p[0]+r*.59*c,z=p[1]+r*.59*s;
      const y=.42+.073*Math.sin(i*1.651);
      disc([x,z],.359,.096,.058,light,10);
      const tip=(t:number):Vec3=>[x-c*t*r*.433,.384+4*y*t*(1-t),z-s*t*r*.433];
      for(let j=0;j<6;j++)g.beam(tip(j/6),tip((j+1)/6),.023,j<2?light:spray);
    }
    disc(p,.364,.198,.329,gold,14,.257);
    disc(p,.662,.051,1.297,spray,10,.093);
    disc(p,.602,.142,.134,light,12);
  };
  for(const [x,z,d] of [[-27.638,.391,2.479],[119.68,18.266,3.44],[37.378,10.774,2.279],[68.538,12.591,1.33]]){
    basin(x,z,d,Math.ceil(d*6));
  }
  // Keep the original water surface in the mapped pool. The narrower
  // ornamental channel continues south under a pair of low footbridges.
  if(pond.length) sides(pond,(a,b,i,w)=>{
    const face=front(a,b);
    panel(g,face,[w+.076,.415,.268],[0,.071,.124],shadow);
    panel(g,face,[w+.151,.08,.367],[0,.288,.167],limestone);
    const count=Math.ceil(w/1.856);
    for(let j=0;j<count;j++) panel(g,face,[.089,.074,.077],[w*(.5-j/count),.19,-.037],light);
    if(i%2===0)disc(a,.262,.138,.168,gold,8);
  });
  const channel=plan([[22.99,13.077],[27.237,14.873],[34.436,15.088],[41.213,15.281],
    [50.13,17.824],[58.91,17.3],[71.834,19.161],[84.6,22.98],[93.82,25.404],[100.937,24.7]]);
  // Split the kerb on both sides of the stepped island. A continuous
  // curb would cut through the round coping and both bridge landings.
  path(g,channel,6.365,.143,water,{curb:shadow,rail:.016});
  const apron=pt(47.224,17.17);
  const kerb=(a:Point,b:Point)=>{
    const w=length(a,b),f=front(a,b);
    for(const side of [-1,1]){
      const n=Math.ceil(w/.742);
      for(let j=0;j<n;j++){
        const s=w*(.5-(j+.5)/n);
        const [x,,z]=f(s,0,3.149*side);
        if(Math.hypot(x-apron[0],z-apron[1])>5.228){
          panel(g,f,[w/n+.013,.333,.417],[s,.159,3.126*side],shadow);
          panel(g,f,[w/n+.013,.057,.446],[s,.327,3.128*side],marble);
        }
      }
    }
  };
  const pts=new THREE.CatmullRomCurve3(channel.map(([x,z])=>new THREE.Vector3(x,0,z))).getSpacedPoints(46);
  for(let i=1;i<pts.length;i++)kerb([pts[i-1].x,pts[i-1].z],[pts[i].x,pts[i].z]);
  for(let i=1;i<channel.length;i++){
    const a=channel[i-1],b=channel[i],f=front(a,b),n=Math.ceil(length(a,b)/1.928);
    for(let j=0;j<n;j++) for(const side of [-1,1]){
      const u=length(a,b)*(.5-(j+.5)/n);
      const [x,,z]=f(u,0,3.127*side);
      if(Math.hypot(x-apron[0],z-apron[1])>6.044)panel(g,f,[.091,.061,.197],[u,.359,side*3.127],light);
    }
  }
  const centre=pt(47.224,17.17);
  disc(centre,.037,5.245,.129,water,52);
  ring(centre,.057,5.45,.401,.321,shadow,52);
  ring(centre,.354,5.491,.47,.067,marble,52);
  for(let i=0;i<3;i++){
    const r=3.165-.366*i;
    disc(centre,.105+.097*i,r,.284,i===1?shadow:marble,52);
    ring(centre,.364+.097*i,r,.106,.064,pale,52);
  }
  disc(centre,.589,1.29,.044,bronze,40);
  disc(centre,.631,1.043,.052,marble,40);
  for(let j=0;j<22;j++){
    const t=j*tau/22;
    disc([centre[0]+5.238*Math.cos(t),centre[1]+5.238*Math.sin(t)],.406,.076,.036,light,8);
  }
  for(const [x,z,depth] of [[47.224,12.284,4.814],[47.224,22.803,6.159],[76.638,20.681,9.713]]){
    for(const sign of [-1,1]){
      box(x+sign*1.449,z,.293,.227,depth,.328,shadow);
      box(x+sign*1.449,z,.587,.272,depth,.09,limestone);
      for(let j=0;j<4;j++)box(x+sign*1.449,z+depth*(j/4-.37),.675,.119,.12,.034,light);
    }
    const count=Math.ceil(depth/.244);
    for(let j=0;j<count;j++){
      box(x,z+depth*((j+.5)/count-.5),.302,2.81,depth/count-.012,.141,bronze);
    }
    for(const sign of [-1,1]){
      if(x<50&&((z<17&&sign>0)||(z>17&&sign<0)))continue;
      box(x,z+sign*(depth/2+.184),.241,3.138,.397,.122,marble);
      box(x,z+sign*(depth/2+.584),.159,3.302,.421,.124,marble);
    }
  }
}

function courtPlanting(site:TomsonCourt){
  const {g,pt,plan,disc,slab,ring,grass,hedge,petals,bark,leaves,marble,light,bronze,shadow}=site;
  const crown=(p:Point,h:number,r:number,kind:number)=>{
    avenueTree(g,[p[0],.045,p[1],h*.343,h*.661,r,r*.874,p[0]*.581,kind],bark,leaves);
  };
  const bed=(x:number,z:number,r:number,tree:number,count=23)=>{
    const p=pt(x,z);
    disc(p,-.106,r,.329,marble,21);
    disc(p,.192,r-.114,.156,hedge,21);
    ring(p,.223,r-.036,.143,.047,shadow,21);
    for(let j=0;j<count;j++){
      const a=j*2.3999+x,d=(r-.279)*Math.sqrt((j+.3)/count);
      const s=Math.min(r*.327,.578)*(.774+.284*Math.sin(5.1*j));
      const at:Vec3=[p[0]+Math.cos(a)*d,.317+.157*Math.cos(a*5),p[1]+Math.sin(a)*d];
      const geo=new THREE.IcosahedronGeometry(s,0).scale(1,.661,1);
      g.add(geo,j%3?hedge:grass,at);
      if(j%5!==1){
        for(let k=0;k<4;k++){
          const angle=k*2.4+a;
          g.add(new THREE.IcosahedronGeometry(.087+.028*(k%2),0),petals,
            [at[0]+s*.64*Math.cos(angle),at[1]+s*.52,at[2]+s*.64*Math.sin(angle)]);
        }
      }
    }
    if(tree<0)palm(site,p,-tree);
    if(tree>0)crown(p,tree,Math.min(r*1.37,tree*.393),2);
    for(let j=0;j<5;j++){
      const a=j*1.256637;
      disc([p[0]+(r-.091)*Math.cos(a),p[1]+(r-.091)*Math.sin(a)],.258,.068,.041,light,8);
    }
  };
  for(const [x,z,r,t] of [
    [-14.006,-7.75,2.007,-4.529],[-14.006,7.73,2.062,-4.204],[-26.98,7.91,2.293,4.276],[-26.872,-7.221,2.253,4.434],
    [11.881,-9.121,2.043,-5.36],[23.974,-7.788,2.11,-5.591],[42.424,-6.046,2.027,-4.685],
    [59.343,.016,2.432,-4.88],[68.562,1.601,2.431,-5.184],[103.133,9.778,1.86,-4.218],
    [8.745,7.717,1.171,0],[35.687,6.525,1.863,0],[65.823,25.724,1.861,0],[83.643,17.719,1.912,0],
    [86.592,4.187,1.428,-4.121],[15.369,-6.582,1.222,0],[46.72,-4.916,1.774,-4.251],
    [6.172,24.665,2.46,5.216],[21.32,25.408,2.61,6.112],[40.317,24.89,2.713,-4.613],
    [58.821,27.632,3.542,6.916],[69.87,30.511,2.936,-4.787],[85.481,32.375,3.183,5.972],
    [98.723,31.22,2.137,-4.708],[109.628,30.401,1.701,3.982],[116.555,30.612,2.287,4.089],
    [-18.141,-21.455,2.491,6.261],[-7.786,-28.832,2.392,5.315],[140.072,19.73,3.994,7.629],
  ])bed(x,z,r,t);
  // Mixed trees occupy the long verge and the narrow strip beside the
  // avenue. Every station keeps a clear trunk beside the road centreline.
  for(const [u,v,x,z,n] of [
    [-29.174,64.669,139.869,64.038,36],[-20.39,55.008,21.44,59.565,11],
    [-32.297,22.714,-33.547,60.681,9],[-30.243,-51,-29.766,-20.32,8],
    [-16.706,-58.928,123.33,-34.127,27],[141.726,-27.104,137.851,59.169,19],
    [59.327,57.47,97.836,49.734,9],[1.373,-40.073,10.411,-38.963,3],
  ]){
    for(let i=0;i<n;i++){
      const a=(i+.36)/n,j=Math.sin(i*76.713+x);
      crown(pt(u+(x-u)*a+.665*j,v+(z-v)*a+1.071*Math.sin(i*1.114)),
        6.83+1.484*j,2.932+.737*j,i%4===0?2:i%3===0?1:0);
    }
  }
  for(const [x,z] of [[10,35],[13,43],[19,36],[78,44],[87,47],[94,40],[85,54],[122,65],[-14,-40],[-6,-37],[62,-20],[68,-22],[63,-13]]){
    crown(pt(x,z),7.43+1.781*Math.cos(z),2.794+.84*Math.cos(x),1);
  }
  // Tightly clipped borders between the marble and the larger trees.
  for(const row of [
    [[-19.286,21.541],[-11.671,20.968],[-9.266,22.202]],
    [[-13.162,-11.066],[-13.722,-15.847],[-10.34,-19.573],[-7.895,-20.616]],
    [[13.524,-9.787],[18.825,-9.623],[24.426,-8.42],[30.488,-9.463]],
    [[38.857,-7.93],[43.72,-6.411],[48.231,-5.676],[52.336,-6.823]],
    [[75.337,-2.027],[81.326,1.617],[87.694,3.488],[92.839,4.112]],
    [[7.24,20.52],[14.86,22],[19.46,22.31],[23.643,21.899]],
    [[30.142,9.987],[34.976,9.83],[36.135,10.082]],
    [[52.938,22.255],[56.061,22.719],[63.55,23.781],[69.422,26.037]],
    [[30.525,59.397],[22.488,54.506],[17.219,53.776],[5.231,49.981]],
  ] as Plan[]){
    const samples=new THREE.CatmullRomCurve3(plan(row).map(([x,z])=>new THREE.Vector3(x,0,z)));
    const line=samples.getSpacedPoints(Math.ceil(samples.getLength()/.456));
    for(let i=0;i<line.length;i++){
      const p=line[i],d=.498+.063*Math.cos(i*7.84);
      g.add(new THREE.IcosahedronGeometry(d,0).scale(1,.854,1.238),i%3?hedge:grass,[p.x,.417,p.z]);
      for(let j=0;j<4;j++) g.add(new THREE.IcosahedronGeometry(.087,0),petals,
        [p.x+.226*Math.cos(i+j*1.373),.785+.116*Math.sin(i*1.416+j),p.z+.282*Math.sin(i+j*1.373)]);
    }
  }
  for(const points of [
    [[-34,69],[-33,66],[138,65],[138,68]],
    [[-34,56],[-32,55],[-30,20],[-32,20]],[[134,58],[137,58],[141,-24],[138,-23]],
    [[-18,-57],[-17,-55],[120,-31],[123,-33]],
  ] as Plan[]){
    slab(plan(points),-.034,.672,hedge);
  }
  for(const [x,z] of [[-31.9,10.421],[-31.2,-9.32],[-17.731,5.492],[-17.731,-5.492],[33,6],[55,9],[85.3,14.6],[121.35,28]]){
    const p=pt(x,z);
    disc(p,-.042,.124,1.223,bronze,8);
    disc(p,1.181,.164,.367,light,8);
    disc(p,1.536,.224,.099,bronze,8,.253);
  }
}

export function tomsonLandscape(site:TomsonCourt,polygons:ShanghaiPolygon[],roads:ShanghaiRoad[]){
  const {g,pt,plan,slab,grass,outline,drive,marble,shadow,pale,bronze,limestone,light}=site;
  const pool=polygons.find(p=>p.id==='way/964405405');
  const pond=pool?outline(964405405):[];
  const grounds=plan([[-31,-54],[-29,-60],[116,-34],[129,-31],[141,-26],[142,67],[121,70],[-26,73],[-34,69],[-36,55]]);
  slab(grounds,-.254,.226,grass,pool?[pond]:[]);
  const entry=roads.find(r=>r.id===964405404);
  if(entry)path(g,entry.points.map(site.rel),8.777,.109,drive);
  const paving:Plan[]=[
    [[-33,-12],[-11,-14.11],[-9.98,17.413],[-25.293,13.07],[-32.384,11.617]],
    [[-19.247,-11.239],[-17.817,-33.963],[1.483,-28.884],[4.517,-6.783],[-5.114,-4.872]],
    [[6.174,-19.612],[26.701,-14.454],[49.707,-9.793],[73.273,-5.113],[115.516,4.068],[124.318,12.271],
      [113.226,23.394],[101.543,18.899],[79.168,14.211],[59.941,12.273],[39.842,9.514],[26.843,6.159],[8.53,3.297]],
    [[-16.226,9.7],[-.963,8.891],[3.635,10.98],[3.343,25.167],[-22.199,23.142]],
    [[13.874,22.731],[19.768,21.182],[44.361,22.017],[58.28,23.873],[55.26,32.993],[19.209,37.518]],
    [[102.112,14.185],[117.71,16.775],[121.336,30.175],[106.797,35.387],[100.818,31.08]],
  ];
  paving.forEach((p,i)=>slab(plan(p),-.053,.141+i*.007,drive));
  for(const [i,points] of ([
    [[-15,8],[-16,19],[-1,23],[19,24.5],[32,28],[41,34]],
    [[-5,33],[6.53,35.651],[17.748,39.073],[28.779,40.836]],
    [[27.483,10.928],[26.284,5.813],[25,-1.637],[27.948,-8.29]],
    [[49,27],[61.3,24.32],[76,27.551],[94,32],[110,39]],
    [[77,11],[76,4.17],[66.884,-6.778],[62.796,-23.568],[64.333,-37.526]],
    [[3,46],[22,50],[26,54],[38,64],[66,65],[85,61],[100,55],[108,54]],
    [[88,49],[82,42],[73,37.221],[59,39.616]],
  ] as Plan[]).entries()) path(g,plan(points),2.34,.143+.006*i,marble,{curb:pale,rail:.052});
  for(const [i,j] of [[-32.911,13.1],[-30.139,-17.801],[131.221,-32.191],[136.643,-31.274]]){
    site.box(i,j,-.043,.761,.761,2.478,limestone);
    site.box(i,j,2.434,.843,.841,.181,bronze);
    site.box(i,j,2.616,.38,.38,.452,light);
  }
  for(const points of [
    [[-34.9,18.813],[-36.131,59.214],[-34.821,66.01],[-32.663,70.614],[-28.223,72.976],[-19.43,73.712],
      [106.264,70.122],[137.834,70.679],[142.898,66.123],[143.35,-23.416],[136.947,-30.984]],
    [[130.628,-32.63],[-20.864,-59.496],[-27,-58.123],[-29.688,-52.474],[-31.667,-17.638]],
  ] as Plan[]){
    const border=plan(points);
    for(let i=1;i<border.length;i++){
      const a=border[i-1],b=border[i],w=length(a,b),face=front(a,b),n=Math.ceil(w/4.145);
      panel(g,face,[w,1.34,.332],[0,.479,0],limestone);
      panel(g,face,[w,.124,.441],[0,1.174,0],shadow);
      for(const h of [1.361,2.014])panel(g,face,[w,.068,.08],[0,h,0],bronze);
      for(let j=0;j<n;j++){
        const p=between(a,b,j/n);
        site.disc(p,-.094,.221,2.251,limestone,8);
        site.disc(p,2.149,.257,.114,bronze,8);
        if(j%3===0)site.disc(p,2.251,.177,.197,light,8);
        for(let k=1;k<15;k++) panel(g,face,[.027,.881,.027],[w*(.5-(j+k/15)/n),1.63,0],bronze);
      }
    }
  }
  waterside(site,pond);
  courtPlanting(site);
  // Gate apron to the public road. Keep the circular service road free
  // around the southern fountain.
  site.ring(pt(119.684,18.274),.064,5.012,1.268,.117,marble);
}
