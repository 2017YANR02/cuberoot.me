import type { Plan, Point } from './space-shanghai-block';
import { pathLight, slattedSeat, utilityCover, warningPlacard, wayfindingSign } from './space-xuhui-elements';
import { offset, ring, tau } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { between, cubic, mix, plaza as y, polar, polar3 } from './space-xuhui-survey';
import { leaf, Plants, type Species } from './space-xuhui-botany';
import { bollard } from './space-xuhui-land';
import signs from './space-shanghai-inscriptions.json';

// Green glass drum opposite the museum, way 863990761. Aerial images show
// a detached crescent screen and an open pocket garden. No assumed tenant.
const x=28.395,z=-204.747;
const r=9.427,start=-.629,end=3.493;
const pt=(radius:number,t:number)=>polar(x,z,radius,t);
const coord=(radius:number,t:number,h:number)=>polar3(x,z,radius,t,h);
const patio=y+.017,head=3.968;
function outerGlass(p:Plot) {
  p.surface('celadon','glazing',0x689c96,.348,.218,.049);
  p.paint('verdigris',0x79aea9,.253,.438,.078);
  p.paint('blue-tile',0x4c9087,.19,.28,.063);
  p.paint('seafoam',0xb2d6c9,.253,.44,.22);
  p.paint('reveal',0x486660,.32,.366,.04);
  // Curved double skin with a shaded sill and closely spaced vertical
  // mullions. A shallow slot runs below the top screen.
  p.lathe('celadon',x,z,[[r-.264,patio+.146],[r-.264,head-.24]],88,start,end);
  p.band('reveal',x,z,r-.126,patio+.18,.451,.358,88,start,end);
  p.band('silver',x,z,r-.166,patio+.344,.143,.068,88,start,end);
  p.band('reveal',x,z,r-.026,head-.321,.352,.332,88,start,end);
  p.band('honey',x,z,r-.186,head-.501,.061,.044,88,start,end);
  const N=55;
  for(let i=0;i<=N;i++){
    const t=mix(start,end,i/N),gloss=i%5===0;
    p.radial(gloss?'seafoam':'verdigris',x,z,r-.087,t,1.856,.068,4.023,.312);
    p.radial('reveal',x,z,r+.078,t,1.856,.037,3.917,.029);
    if(gloss) {
      const [u,v]=pt(r-.036,t);
      p.pole('chalk',u,v,patio,head,.093,8);
    }
  }
  for(const h of [.65,2.872])p.band('steel',x,z,r-.205,h,.046,.049,88,start,end);

  const outer=Array.from({length:73},(_,i)=>pt(r+.077,mix(start,end,i/72)));
  const inner=cubic(pt(r+.077,end),[x+.72,z-6.85],[x+.678,z+3.05],pt(r+.077,start),31);
  const lip=[...outer,...inner.slice(1,-1)];
  p.slab('verdigris',lip,head-.194,head+.089);
  p.line('seafoam',lip,head+.106,.087,.089,true);
  p.line('reveal',lip,head-.141,.059,.063,true);
  // Raised standing seams follow the roof chord and terminate at the
  // circular trim or the curved opening instead of crossing the garden.
  const direction=.334;
  for(let i=-11;i<=11;i++){
    const s=i*.775;
    const crossings:number[]=[];
    for(let j=0;j<lip.length;j++){
      const q=(v:Point)=>offset(0,0,-direction,v[0]-x,v[1]-z);
      const a=q(lip[j]),b=q(lip[(j+1)%lip.length]);
      if((a[1]<=s)===(b[1]<=s))continue;
      crossings.push(mix(a[0],b[0],(s-a[1])/(b[1]-a[1])));
    }
    crossings.sort((a,b)=>a-b);
    for(let j=1;j<crossings.length;j+=2) {
      p.stick('blue-tile',offset(x,z,direction,crossings[j-1],s),offset(x,z,direction,crossings[j],s),head+.107,.048,.024);
    }
  }
  for(let i=1;i<inner.length;i++){
    const a=inner[i-1],b=inner[i],h=1.796;
    p.stick('celadon',a,b,h,3.941,.095);
    if(i%2===0)p.pole('steel',...a,patio,head-.177,.06,6);
    p.stick('liner',a,b,patio+.107,.219,.11);
    p.stick('zinc',a,b,3.703,.091,.115);
    if(i===16||i===17){
      const [u,v]=between(a,b,i===16?.788:.212);
      p.pole('silver',u-.106,v,.681,1.439,.039,6);
    }
  }
}

function crescent(p:Plot,plants:Plants) {
  const a=3.654,b=5.693;
  const radius=10.792;
  p.lathe('verdigris',x,z,[[7.878,head-.301],[radius,head-.301],[radius,head+.047],[7.878,head+.047],[7.878,head-.301]],62,a,b);
  p.band('silver',x,z,radius+.041,head+.013,.105,.112,62,a,b);
  p.band('honey',x,z,8.171,head-.332,.083,.051,55,a,b);
  p.band('honey',x,z,radius+.018,head-.278,.046,.043,56,a,b);
  p.lathe('celadon',x,z,[[radius-.251,patio+.094],[radius-.251,head-.31]],59,a,b);
  p.lathe('blue-tile',x,z,[[radius-.373,head-.273],[radius-.373,patio+.091]],54,a,b);
  p.band('reveal',x,z,radius-.058,patio+.077,.48,.228,57,a,b);
  // Diamond-shaped glass fins pick up highlights from different azimuths.
  const bays=26,rows=5;
  for(let i=0;i<bays;i++){
    const t0=mix(a,b,i/bays),t1=mix(a,b,(i+1)/bays),t=(t0+t1)*.5;
    p.radial('blue-tile',x,z,radius-.041,t0,1.827,.041,4.001,.241);
    if(i%2===0) {
      p.pole('steel',...pt(8.046,t0),patio,head-.198,.121,9);
      p.beam('blue-tile',coord(8.019,t0,head+.061),coord(radius-.128,t0,head+.061),.026);
    }
    for(let j=0;j<rows;j++){
      const lo=mix(patio+.218,head-.34,j/rows),hi=mix(patio+.218,head-.34,(j+1)/rows);
      const c=(lo+hi)*.5;
      const ring=[coord(radius-.059,t0,c),coord(radius-.036,t,lo),coord(radius-.046,t1,c),coord(radius-.061,t,hi)];
      const center=coord(radius+.12,t,c);
      for(let q=0;q<4;q++){
        p.tri(q===2?'seafoam':q===3?'blue-tile':'verdigris',center,ring[q],ring[(q+1)%4]);
      }
    }
  }
  for(const t of [a,b]){
    p.radial('chalk',x,z,9.293,t,1.826,.244,4.328,3.084);
    p.radial('reveal',x,z,9.293,t,head+.047,.278,.064,3.145);
  }
  // The curved band on the north side extends over the walkway.
  p.lathe('verdigris',x,z,[[9.273,head-.047],[10.021,head-.047],[10.021,head+.074],[9.273,head+.074]],37,2.404,3.64);
  for(let j=0;j<13;j++){
    const t=mix(2.422,3.621,j/12);
    p.beam('seafoam',coord(9.211,t,head+.115),coord(10.028,t,head+.115),.051);
  }
  p.slab('verge',ring(x-4.925,z-1.362,2.119,36,2.868),y-.053,patio+.158);
  p.line('precast',ring(x-4.925,z-1.362,2.15,36,2.889),patio+.19,.147,.323,true);
  plants.tree('lime',x-4.826,patio+.101,z-1.211,5.852,1.755,false,true);
  for(let j=0;j<35;j++){
    const d=Math.sqrt(p.random()),t=p.random()*tau;
    plants.tuft(j%4?leaf.blade:leaf.silver,x-4.925+1.84*d*Math.sin(t),patio+.142,z-1.362+2.48*d*Math.cos(t),.371+p.random()*.418,.33+p.random()*.341,3);
  }
  for(const t of [4.277,4.784,5.263]){
    const [u,v]=pt(9.639,t);
    slattedSeat(p,u,patio,v,3.751,Math.PI-t);
  }
}

function podium(p:Plot) {
  p.slab('granite-pavers',ring(x,z,11.491,84),y-.114,patio);
  p.band('liner',x,z,11.485,patio-.016,.117,.067,80);
  p.band('zinc',x,z,11.318,patio-.019,.043,.068,81);
  for(const t of [1.754,2.327,3.52,5.715,.293,.983]){
    const [u,v]=pt(11.837,t);
    bollard(p,u,floor,v,-t,.759);
  }
}

const floor=y-.053;
const foot:Plan=[[9.19,-222.319],[10.303,-225.434],[63.236,-224.937],[54.277,-153.13],
  [50.722,-148.278],[18.377,-146.331],[18.036,-132.093],[12.495,-109.989],[21.721,-109.238],
  [19.293,-80.765],[27.713,-75.956],[25.334,-69.719],[-38.069,-67.313],
  [-36.502,-84.241],[-34.583,-95.51],[-31.84,-107.505],[-28.127,-123.783],
  [-24.082,-138.113],[-17.298,-158.62],[-9.632,-178.503],[2.789,-206.726]];

function entranceSquare(p:Plot,plants:Plants) {
  p.slab('sand-pavers',foot,y-.134,floor);
  // Paving bands terminate at the planting bays or the kerb line.
  const marks:Plan[]=[
    [[5.813,-207.653],[13.534,-207.653],[13.534,-192.318],[1.584,-192.318]],
    [[5.489,-212.344],[12.765,-212.345],[12.765,-220.114],[42.38,-220.114]],
    [[8.918,-217.531],[8.918,-191.472],[44.661,-191.472]],
    [[-1.368,-194.725],[2.311,-194.725],[2.311,-184.652],[41.147,-184.652]],
    [[-8.364,-167.532],[33.413,-167.535]],
    [[-11.142,-159.678],[-14.163,-148.315],[-14.672,-135.376],[-18.658,-128.678],[-18.652,-113.176]],
    [[-26.837,-114.032],[-19.35,-114.023],[-19.348,-96.918],[-36.765,-96.914]],
    [[-23.208,-107.003],[-23.207,-77.969],[-37.202,-77.962]],
  ];
  for(const m of marks)p.strip('granite-pavers',m,floor+.009,.478);
  const pit=(u:number,v:number,h:number,species:Species='plane',brace=false)=>{
    const r=1.395;
    p.box('lip',u,floor+.024,v,r+.166,.092,r+.166);
    p.box('verge',u,floor+.069,v,r,.054,r);
    for(const d of [-1,1]){
      p.box('liner',u+d*.565,floor+.114,v,.233,.039,1.293);
      p.box('liner',u,floor+.114,v+d*.565,.891,.039,.233);
      for(let k=-2;k<=2;k++)p.box('steel',u+d*.565,floor+.137,v+k*.23,.209,.012,.029);
    }
    plants.tree(species,u,floor+.071,v,h,h*.328,brace);
    for(let i=0;i<4;i++){
      plants.tuft(i%3?leaf.blade:leaf.panicle,u+p.random()*.481-.219,floor+.088,v+p.random()*.487-.249,.311,.334,2);
    }
  };
  for(let j=0;j<4;j++){
    for(let i=0;i<6;i++){
      const u=6.579+i*6.897,v=-188.881+j*6.433;
      if(i===0&&j===0||i===5&&j===3||Math.hypot(u-x,v-z)<14.333)continue;
      pit(u,v,4.969+p.random()*2.157,(i+j)%4?'plane':'camphor',i===0||i===3);
    }
  }
  for(let i=0;i<5;i++)pit(17.278+6.075*i,-218.349,4.916+p.random()*1.441,'lime');
  for(let i=0;i<8;i++)pit(-7.39-i*.861,-162.21+6.515*i,4.906+p.random()*1.702,'camphor',i%3!==1);
  for(const [u,v,a] of [[5.913,-181.917,Math.PI*.5],[37.248,-189.393,Math.PI],
    [16.89,-164.479,0],[24.131,-165.357,0],[-8.127,-134.774,Math.PI*.5],
    [-18.944,-107.976,Math.PI*.5],[-18.984,-84.723,Math.PI*.5]]){
    slattedSeat(p,u,floor,v,3.517,a,true);
  }
  for(const [u,v] of [[14.347,-219.554],[44.06,-194.115],[3.048,-185.667],[-2.46,-169.922],
    [21.723,-166.25],[-18.129,-132.171],[-22.407,-117.591],[-22.513,-96.17],[-23.501,-77.03]]){
    pathLight(p,u,floor,v,4.34);
  }
  for(const [u,v] of [[13.817,-198.148],[31.643,-188.865],[29.117,-171.514],[-1.266,-181.341],
    [-15.478,-134.864],[-26.738,-103.845],[-32.279,-82.083]])utilityCover(p,u,floor+.008,v,.286);
}

function greenRooms(p:Plot,plants:Plants) {
  // Crosscuts through the small rectilinear groves match the aerial. Every
  // trunk and understorey card is rooted in an inset grass rectangle.
  const beds=[
    [16.67,-163.733,23.512,-149.05],[24.885,-163.731,30.986,-149.049],
    [32.338,-163.731,42.048,-149.035],[-4.412,-162.25,1.836,-151.213],
    [3.076,-162.249,14.934,-151.214],[-4.405,-149.963,14.938,-144.519],
    [-4.407,-143.221,10.813,-133.817],[-17.08,-109.492,-6.944,-99.759],
    [-5.643,-109.503,8.629,-99.761],[9.971,-108.354,17.081,-99.72],
    [-17.092,-98.372,-6.643,-76.017],[-5.379,-98.38,6.609,-76.05],
    [7.931,-98.429,16.713,-76.013],
  ];
  for(const [i,[x0,z0,x1,z1]] of beds.entries()){
    const w=x1-x0,d=z1-z0,cx=(x0+x1)*.5,cz=(z0+z1)*.5;
    p.box('lip',cx,floor+.046,cz,w+.164,.137,d+.15);
    p.box(i%3?'turf':'verge',cx,floor+.093,cz,w,.076,d);
    const n=Math.max(1,Math.round(w/6.681)),m=Math.max(1,Math.round(d/6.612));
    const fills=i===0||i===6||i===7||i===12;
    for(let j=0;j<n;j++)for(let k=0;k<m;k++){
      const u=mix(x0,x1,(j+.357+.255*p.random())/n),v=mix(z0,z1,(k+.374+.302*p.random())/m);
      const height=4.517+p.random()*2.118;
      plants.tree(i%4?'lime':'plane',u,floor+.117,v,height,height*.344,(j+k)%2===0);
      if(!fills)for(let q=0;q<4;q++)plants.tuft(leaf.blade,u+p.random()-.5,floor+.122,v+p.random()-.5,.594,.415,2);
    }
    const count=w*d*(fills?1.963:.24);
    for(let j=0;j<count;j++){
      const u=mix(x0+.277,x1-.277,p.random()),v=mix(z0+.276,z1-.286,p.random());
      const tile=i===7?j%4?leaf.verbena:leaf.nemophila:i===6?leaf.silver:i===12?leaf.gold:leaf.blade;
      plants.tuft(fills?tile:leaf.panicle,u,floor+.121,v,.583+p.random()*.492,(fills?.444:.27)+p.random()*.368,2);
    }
    if(i===3||i===9||i===11){
      for(let j=0;j<w-1;j++)plants.bush(x0+.586+j,floor+.115,z1-.721,.681,.602,j%3===0);
    }
  }

  // Airfield-edge trees and a deeper strip of planting on the approach.
  const shoulder:Plan=[[48.941,-221.234],[61.339,-219.863],[52.004,-152.114],[43.662,-151.47],[43.666,-191.655],[48.91,-193.821]];
  p.slab('verge',shoulder,floor+.005,floor+.136);
  p.line('lip',shoulder,floor+.086,.147,.154,true);
  for(let i=0;i<10;i++){
    const u=55.793-i*.952,v=-215.722+i*6.687;
    plants.tree(i%3?'camphor':'lime',u,floor+.113,v,5.183+p.random()*1.332,1.915+p.random()*.543,i%5===1);
    for(let j=0;j<4;j++)plants.bush(u+p.random()*3-1.6,floor+.136,v+p.random()*3-1.5,.746,.63,j%3===0);
  }
}

function pavilionSigns(p:Plot) {
  wayfindingSign(p,14.347,-219.554,floor+.075,Math.PI*.5,
    signs.xuhuiPlaza,signs.xuhuiPlazaEn,4.28,1.04);
  warningPlacard(p,-22.48,-74.77,floor+.074,Math.PI*.5,
    signs.xuhuiEmergencyExit,signs.xuhuiEmergencyExitEn,2.73,.8);
}

export function greenPavilion(p:Plot) {
  const plants=new Plants(p);
  entranceSquare(p,plants);
  podium(p);
  outerGlass(p);
  crescent(p,plants);
  greenRooms(p,plants);
  pavilionSigns(p);
  plants.flush();
}

