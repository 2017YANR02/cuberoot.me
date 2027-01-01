import { between, front, length, localFace, sides, type Plan, type Point } from './space-shanghai-block';
import { reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { firstBasin, fishBeds, gardenHouse, infillLot, settling, waterPark, wetlandAngle, wetlandChannel,
  wetlandKey, wetlandOrigin } from './space-shanghai-banks31-jiangnan-ubpa-plan';

// The Shanghai demonstration garden, not the much larger site in Chengdu.
// An octagonal basin, fish-scale planted beds and a dark tiled pavilion
// occupy the strip between Alsace and the terracotta workshop.
// https://www.xinhuanet.com/world/2010sbh/zg/chengdu.htm
// https://i0.sinaimg.cn/dy/o/2010-05-25/1274726260_hTmUtf.jpg
// https://www.21hu.cn/wp-content/uploads/2020/04/1586245821-1585237915-1585237821-1585236701-E68890E983BDE6B4BBE6B0B4E585ACE59BAD.jpg
function settlingBasin(k:Landscape,water:Members,stone:Members) {
  const {x,z,h}=settling;
  k.pad(k.granite,firstBasin,h);
  const ring=(n:number,r:number):Plan=>Array.from({length:n},(_,j):Point=>[
    x+r*Math.cos(j*2*Math.PI/n),z+r*Math.sin(j*2*Math.PI/n),
  ]);
  k.fill(stone,ring(48,5.686),h+.026);
  k.fill(water,ring(48,5.349),h+.049);
  sides(firstBasin,(a,b,_i,w)=>{
    const f=front(a,b);
    k.box(stone,0,h-.074,0,w+.104,.158,.224,f);
    k.box(k.granite,0,.183,.154,w+.271,.386,.37,f);
  });
  // The hibiscus-shaped outlet rises in the centre of the settling well.
  k.post(k.granite,x,z,.628,.841,1.466,1.762,18);
  k.post(stone,x,z,.841,.961,1.391,1.44,18);
  for (let i=0;i<8;i++) {
    const f=localFace(x,z,i*Math.PI/4);
    const a=f(.113,.973),b=f(.919,1.114,-.329),c=f(1.32,1.288),e=f(.919,1.114,.329);
    stone.triangle(a,c,b);
    stone.triangle(a,e,c);
    k.granite.quad(b,c,f(1.31,.858),f(.922,.876,-.318));
    k.granite.quad(c,e,f(.922,.876,.318),f(1.31,.858));
  }
  k.post(k.steel,x,z,.953,1.298,.268,.236,8);
  k.post(water,x,z,1.271,1.31,.186,.186,8);
  for(const p of ring(8,5.623))k.post(k.light,...p,.646,.685,.071,.075,6);
}

function wetlands(k:Landscape,water:Members,stone:Members) {
  const {granite,lawn,box}=k;
  k.pad(granite,fishBeds,.238);
  k.fill(water,fishBeds,.249);
  sides(fishBeds,(a,b,_i,w)=>box(stone,0,.306,0,w+.064,.479,.243,front(a,b)));
  // The centre row is offset: two half-round borders meet the apex
  // of the neighbouring scale, leaving a thin strip of visible water.
  for(const [x,z,rx,rz] of [
    [-2.616,-2.586,4.132,4.249],[.384,-6.344,3.786,2.663],[.663,.943,3.799,2.728],
    [3.046,-2.739,4.968,4.66],[4.157,-7.092,4.674,2.483],[4.285,2.384,4.591,3.139],
    [7.979,-2.074,5.011,4.647],[8.287,-6.944,4.692,2.786],[8.948,2.784,4.993,3.495],
    [12.979,-1.738,5.118,4.727],[13.079,-6.773,4.768,2.461],[13.983,3.013,4.815,3.518],
    [18.226,-1.432,5.124,4.482],[17.972,-6.536,5.013,2.317],[18.817,3.031,4.787,3.431],
    [23.248,-1.068,4.842,4.134],[22.886,-5.734,4.689,2.427],[23.575,2.763,4.863,2.558],
    [28.154,-1.616,4.039,3.839],[27.676,-5.201,3.559,1.79],[28.224,2.351,4.002,1.976],
    [32.204,-1.093,3.855,3.672],
  ]) {
    const q=(t:number,r=1):Point=>[x+r*rx*Math.cos(t),z+r*rz*Math.sin(t)];
    const arc=Array.from({length:11},(_,i)=>q((i-5)*Math.PI/10));
    const top=.561+.021*Math.sin(x+z);
    k.strip(stone,arc,.297,top);
    const bed=arc.map(p=>between([x,z],p,.858));
    k.fill(lawn,bed,.313+.014*Math.sin(x));
    for(const s of signs) {
      const path=k.parallel(arc,s*.141);
      for(let i=1;i<path.length;i++) {
        const [u,v]=path[i-1],[r,t]=path[i];
        const a:Vec3=[u,.194,v],b:Vec3=[u,top,v],c:Vec3=[r,top,t],d:Vec3=[r,.194,t];
        if(s>0)stone.quad(a,b,c,d);
        else stone.quad(d,c,b,a);
      }
    }
    for(const j of [-1,0,1]) {
      const [u,v]=q(.874*j,.487);
      k.crown(k.hedge,u,.571,v,.465*rz,.571+.163*Math.cos(x+j));
      for(let i=0;i<6;i++) {
        const t=(x+j*.537+i)*4.279;
        const a=u+.43*Math.cos(t),b=v+.334*Math.sin(t);
        const start:Vec3=[a,.247,b],tip:Vec3=[a+.273*Math.sin(t),1.092+.342*Math.cos(i+x),b+.238*Math.cos(t)];
        const da=a-.069*Math.sin(t),db=b+.069*Math.cos(t);
        lawn.triangle(start,[da,.264,db],tip);
        lawn.triangle(tip,[da,.264,db],[a+.023,.251,b+.029]);
      }
    }
  }
}

function channel(k:Landscape,water:Members) {
  k.pad(k.granite,wetlandChannel,.068);
  k.fill(water,wetlandChannel,.081);
  sides(wetlandChannel,(a,b,i,w)=>{
    const f=front(a,b);
    k.box(k.granite,0,.187,0,w+.087,.445,.31,f);
    k.box(k.bark,0,.437,0,w+.045,.083,.326,f);
    // Low horizontal rails except for the sections screened by planting.
    if(i>6||i===0)return;
    const n=Math.ceil(w/1.933);
    for(let j=0;j<n;j++)k.box(k.bark,w*(j/n-.5),.707,0,.118,.792,.116,f);
    for(const h of [.692,1.045])k.box(k.bark,0,h,0,w+.111,.119,.139,f);
  });
  k.strip(k.bark,[[-29.583,10.884],[-18.426,11.784],[.493,11.988],[9.322,13.531],[18.79,13.631]],1.756,.101);
  // Floating leaves sit just above the water, concentrated near the
  // far bank. Keep an unbroken reflection near the wooden landing.
  for(let i=0;i<13;i++) {
    const x=-26.784+i*3.519,z=17.121+.057*(x+27)+.539*Math.sin(i*4.827);
    for(let j=0;j<9;j++) {
      const u=x+.816*Math.cos(i+j*2.381),v=z+.477*Math.sin(3.138*i+j*.514);
      const r=.132+.046*Math.cos(j*i+2.447);
      const p=(n:number):Vec3=>{
        const a=n*Math.PI/5+j;
        return [u+r*Math.cos(a),.107+.034*Math.sin(n),v+r*.842*Math.sin(a)];
      };
      for(let q=0;q<9;q++)k.lawn.triangle([u,.103,v],p(q+1),p(q));
    }
    if(i%2===0)k.crown(k.hedge,x,.316,z+.243,.462,.393);
  }
}

function teaHouse(k:Landscape,tiles:Members) {
  const {box,bark,granite,steel}=k;
  const {x,z,w,d,h}=gardenHouse;
  const face=localFace(x,z,0);
  k.foundation(granite,x,.223,z,w+.176,d+.211);
  box(steel,0,1.659,0,w-.388,2.945,d-.266,face);
  for(const s of signs) {
    for(const y of [.485,2.382,2.979])
      box(bark,0,y,s*d/2,w+.058,.161,.183,face);
    for(let i=-2;i<=2;i++) {
      const u=i*w/4;
      box(bark,u,1.841,s*d/2,.198,3.386,.221,face);
      box(granite,u,.293,s*d/2,.312,.329,.36,face);
      if(i===2)continue;
      for(let j=1;j<7;j++) {
        const v=u+j*w/28;
        box(bark,v,2.694,s*d/2,.048,.559,.054,face);
        if(i!==0&&i!==-1)box(bark,v,1.432,s*d/2,.064,1.738,.064,face);
      }
      if(i===-1||i===0) {
        const u1=u+w/8;
        for(const t of signs)box(bark,u1+t*.114,1.508,s*d/2,.076,1.988,.149,face);
      }
    }
    for(let j=-1;j<=1;j++)box(bark,s*w/2,1.67,j*d/4,.153,2.981,.178,face);
    for(const y of [.448,1.018,2.354])box(bark,s*w/2,y,0,.177,.16,d+.087,face);
    for(let j=-2;j<2;j++) {
      const v=(j+.5)*d/4;
      box(granite,s*(w/2-.041),.728,v,.109,.433,.994,face);
      for(let n=-2;n<=2;n++)box(bark,s*w/2,1.953,v+n*.183,.106,1.872,.041,face);
      for(const t of signs) {
        bark.strut(face(s*w/2,2.581,v-.441*t),face(s*w/2,2.859,v+.441*t),.061);
      }
    }
    box(bark,s*(w/2-.042),3.222,0,.149,.704,d+.013,face);
    const end=(v:number,y:number):Vec3=>face(s*(w/2-.061),y,v);
    bark.triangle(end(2.402*s,3.452),end(-2.402*s,3.452),end(0,4.731));
    for(let j=-5;j<=5;j++) {
      const u=j*.372;
      const top=4.477-Math.abs(u)*.497;
      box(tiles,s*(w/2+.057),(top+3.189)/2,u,.081,top-3.189,.19,face);
    }
    for(const t of signs) {
      bark.strut(face(s*w/2,4.572,0),face(s*w/2,3.237,t*2.534),.163);
      bark.strut(face(s*w/2,2.533,t*2.127),face(s*w/2,3.174,t*3.271),.124);
    }
    box(bark,s*w/2,2.916,0,.163,.28,d+.438,face);
  }
  // Lift at the corners and a concave section distinguish the eaves
  // from the surrounding industrial roof slopes.
  const edge=w/2+1.157;
  for(const s of signs) {
    function p(i:number,j:number,y=0):Vec3 {
      const a=i/12,b=j/6;
      return face(a*(edge-.49*(1-b)),h-1.421*(1-(1-b)**1.573)+.537*b*Math.pow(a,6)+y,s*3.694*b);
    }
    for(let i=-12;i<12;i++) {
      for(let j=0;j<6;j++) {
        const a=p(i,j),b=p(i,j+1),c=p(i+1,j+1),d=p(i+1,j);
        if(s>0)tiles.quad(a,b,c,d);
        else tiles.quad(d,c,b,a);
        const lo=p(i,j,-.124),hi=p(i,j+1,-.124),r=p(i+1,j+1,-.124),t=p(i+1,j,-.124);
        if(s>0)bark.quad(t,r,hi,lo);
        else bark.quad(lo,hi,r,t);
        tiles.strut(p(i,j,.037),p(i,j+1,.037),.091);
      }
      tiles.strut(p(i,6),p(i+1,6),.188);
      bark.strut(p(i,6,-.149),p(i+1,6,-.149),.122);
    }
    for(const side of signs) {
      for(let j=0;j<6;j++)tiles.strut(p(side*12,j),p(side*12,j+1),.237);
      const u=side*2.741;
      box(bark,u,3.211,s*2.64,.163,.225,1.66,face);
      steel.strut(face(u,3.173,s*3.127),face(u,2.73,s*3.127),.043);
      k.post(k.light,x+u,z+s*3.127,2.416,2.921,.096,.114,7);
    }
  }
  tiles.strut(face(-4.793,h+.108),face(4.793,h+.108),.286);
}

// This is an incremental overlay. Read the green boundary for alignment,
// but leave both the original ground and the city's ordered tree seeds.
export const livingWaterPark: Omit<ShanghaiSite,'replanted'|'greens'> = {
  key:wetlandKey,ways:[],requires:[infillLot],
  build(lots,material,_font,roads,map) {
    const k=landscape('UBPA Living Water Park',wetlandOrigin,wetlandAngle,lots,material,roads);
    const {lawn,granite,paving,fill,strip,alley,shrubs,bench}=k;
    const water=k.paint('Wetland water',0x3d635f,.204,.184,.024);
    reflectivePool(water.material);
    const stone=k.paint('Light limestone',0xded6ba,.059,.823,.102,'promenade');
    const tiles=k.paint('Ink clay tiles',0x31393e,.193,.631,.071,'terrace');
    const lot=map?.find(p=>p.kind==='green'&&p.id==='way/'+waterPark);
    k.pad(granite,[[-48.77,22.221],[-32.263,-10.944],[-25.417,-19.328],[11.918,-27.171],
      [29.782,-27.048],[65.38,-1.389],[61.139,34.726],[49.72,50.441],[21.34,39.751],
      [18.716,24.765]],-.117);
    if(lot) {
      const points=lot.points.map(k.project);
      if(length(points[0],points[points.length-1])<.1)points.pop();
      k.pad(granite,points,-.091);
    }
    // Stop turf inside the mapped park. The original green outline
    // shares two sides with N2-5 and runs beneath the pedestrian edge.
    fill(lawn,[[31.991,-19.477],[-25.967,-10.96],[-44.23,19.167],[24.51,23.36],
      [53.02,24.011],[61.18,24.104],[62.684,2.372]],-.039);
    // Wide paving outside the gold cafe. A clear diagonal path leads
    // between the south side of the pavilion and the reflecting channel.
    fill(granite,[[37.989,41.233],[52.161,24.31],[52.381,13.448],[59.326,11.842],
      [59.165,48.099],[36.029,45.679]],-.016);
    strip(paving,[[38.728,42.983],[60.796,43.854]],3.113,-.005);
    const north:Plan=[[-35.429,4.944],[-26.713,-4.479],[-10.951,-11.984],
      [11.523,-14.995],[29.407,-13.786],[47.769,-3.427],[55.32,1.764]];
    const east:Plan=[[54.261,.515],[46.463,7.122],[39.622,14.653],[29.116,20.111],[25.421,22.377]];
    const south:Plan=[[-29.246,10.538],[-24.648,7.964],[-22.289,2.852],[-22.176,-5.691]];
    for(const path of [north,east,south]) {
      strip(granite,path,3.166,.009);
      strip(paving,path,2.762,.029);
    }
    strip(k.bark,[[1.421,10.761],[9.944,9.632],[26.812,9.172],[43.564,6.023]],3.188,.047);
    strip(k.bark,[[13.137,10.197],[14.216,13.411]],2.616,.049);
    strip(k.bark,[[24.376,8.643],[24.217,20.372],[25.407,22.024]],2.518,.063);
    strip(k.bark,[[-6.176,11.771],[-6.184,4.622],[-4.36,1.646]],1.643,.023);
    strip(k.bark,[[2.392,9.477],[12.663,8.544],[28.919,8.245],[42.176,6.361]],.656,.061);
    for(let n=0;n<5;n++)strip(k.steel,[[2.178,9.451+n*.513],[11.967,8.576+n*.513],
      [26.414,8.024+n*.513],[42.617,5.791+n*.513]],.022,.087);
    channel(k,water);
    settlingBasin(k,water,stone);
    wetlands(k,water,stone);
    teaHouse(k,tiles);
    fill(lawn,[[22.707,11.464],[34.139,10.401],[38.211,12.137],
      [30.656,17.289],[26.316,17.591]],.032);
    alley([26.833,14.269],[34.864,12.989],2,6.806);
    shrubs([27.712,15.941],[34.517,13.379],1.27);
    alley([-28.717,-9.401],[5.729,-16.467],5,7.456);
    alley([8.514,-18.648],[31.539,-18.872],4,6.814);
    alley([-35.329,9.458],[-31.281,1.171],2,6.51);
    alley([-24.393,-.229],[-12.117,-7.89],3,6.468);
    shrubs([-14.318,-6.113],[-5.844,-6.67],2.053);
    shrubs([-26.961,3.614],[-31.916,8.224],1.978);
    shrubs([2.124,-11.847],[23.329,-11.682],1.596);
    shrubs([34.497,-9.786],[47.231,-2.898],1.692);
    shrubs([43.723,12.763],[49.883,9.201],1.782);
    shrubs([54.612,15.683],[55.516,25.156],1.575);
    bench([-16.741,-6.838],[-14.477,-7.983]);
    bench([9.412,10.878],[11.414,10.803]);
    bench([16.701,10.54],[19.643,10.479]);
    for(const p of [[-31.727,-4.141],[-22.111,10.838],[-6.644,-10.347],[5.53,12.236],
      [21.798,11.612],[34.041,17.837],[49.837,6.067],[55.188,30.621]] as Plan)k.lamp(p,1.273);
    return k.build();
  },
};
