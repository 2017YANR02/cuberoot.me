import type { Plan, Point } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';
import { Plants } from './space-xuhui-botany';
import { ring } from './space-xuhui-kit';
import { between, cubic, heading, mix, plaza, right } from './space-xuhui-survey';
import { cassette, Elevation, fillet, guard, office, panel, planter, plantRoom } from './space-xuhui-media-bays';

export const gardenLevel=7.16;

// West Bund's two-storey street network. Only the cantilever crosses
// Yunshi Road, leaving clearance under the full width of the carriageway.
function terrace(p:Plot) {
  const g=gardenLevel;
  const edge:Plan=[
    [-273.65,454],[-273.63,464],
    ...cubic([-277,466],[-290,469],[-281,490],[-288,501],9),
    ...cubic([-289,502],[-298,513],[-305,508],[-321,508],5),
    [-372,508],[-384,505],[-392,493],
    ...cubic([-393,488],[-387,461],[-396,451],[-397.51,438.8],7),
    [-388.26,434.29],
    ...cubic([-382,444],[-376,450],[-359,452],[-348,447],9),
    [-334,443],[-317,441],[-292,445],[-287.6,441.8],
    ...cubic([-287,441],[-283.4,437],[-280.2,440],[-279,446],5),
  ];
  p.slab('liner',edge,g-1.32,g-.93);
  p.slab('precast',edge,g-.977,g-.16);
  p.slab('granite-pavers',edge,g-.175,g);
  const w=edge.findIndex(([x])=>x===-397.51);
  const e=edge.findIndex(([x])=>x===-334);
  const outside=edge.slice(1,w+1),inside=edge.slice(w+1,e+1);
  for(const b of [outside,inside,[...edge.slice(e+2),edge[0]]]){
    guard(p,b,g);
    p.line('honey',b,g-.24,.123,.087);
  }
  for(const [x,z] of [
    [-281.67,458],[-286.43,454],[-290.37,479.6],[-295,496],[-388,487],
    [-388,466],[-390.82,444.02],[-380.67,455],[-378.21,491],[-365,455],
    [-346.28,454],[-306.33,456.74],[-329.2,453.26],[-349,497],
  ]){
    p.pole('precast',x,z,plaza-.17,g-1.2,.94,10);
    p.pole('brushed',x,z,g-1.841,g-1.304,1.16,10);
    p.pole('honey',x,z,g-1.958,g-1.774,.956,10);
  }
  for(const [x,z,r] of [[-297.8,458.21,4.456],[-283.88,444.93,1.836],[-347.7,455.02,3.065]]){
    p.band('champagne',x,z,r,g+.014,.274,.024,42);
  }
  p.strip('champagne',[[-273.6,459],[-283,459],[-298,462],[-339,457.9],[-358,455.52]],g+.017,.381);
  p.strip('champagne',[[-282,443],[-288,453],[-294,456]],g+.017,.37);
  const port=new Elevation(p,-317.36,447.93,.087);
  port.block('brushed',0,g+2.7,.03,10.27,5.47,.48);
  port.side(0,.18).entrance(8.63,g,3.68,6);
  port.block('champagne',0,g+4.321,1.36,10.76,.25,3.76);
  port.block('honey',0,g+4.166,3.118,10.58,.102,.116);
}

function approach(p:Plot) {
  const a:Point=[-403.99,414.32],b:Point=[-392.868,436.594];
  const g=gardenLevel,n=42,total=Math.hypot(a[0]-b[0],a[1]-b[1]);
  const tilt=heading(a,b)-right;
  const f=new Elevation(p,...a,tilt);
  const height=(g-plaza)/n;
  let d=0;
  for(let i=0;i<n;i++) {
    const length=i===13||i===27?1.56:(total-3.12)/(n-2);
    const y=plaza+(i+1)*height;
    f.block('precast',0,y-height*.526,d+length/2,10.31,height*1.066,length+.013);
    if(i%3===0)f.block('honey',0,y-.051,d,10.256,.027,.047);
    d+=length;
  }
  for(const s of [-1,1]){
    const u=s*5.05;
    p.beam('panel',f.pt(u,plaza-.376,0),f.pt(u,g-.54,total),.42,4,1.263);
    p.beam('silver',f.pt(u,plaza+1.12,0),f.pt(u,g+1.12,total),.067,6);
    p.quad('rail',f.pt(u,plaza+.069,0),f.pt(u,g+.069,total),f.pt(u,g+1.1,total),f.pt(u,plaza+1.1,0));
    for(let i=0;i<=10;i++) {
      const [x,z]=f.at(u,total*i/10);
      const y=mix(plaza,g,i/10);
      p.pole('brushed',x,z,y-.079,y+1.12,.087,4);
    }
  }
  p.beam('liner',f.pt(0,plaza-.62,.14),f.pt(0,g-.742,total+.43),9.98,4,.893);
  f.block('precast',0,plaza+1.265,12.5,6.71,2.84,1.34);
}

// Photovoltaic canopy. Each bay has two banks and a narrow ridge seam.
function canopy(p:Plot) {
  const f=new Elevation(p,-331.58,472.734,.028);
  for(let j=-8;j<=8;j++){
    const u=j*2.074;
    for(const s of [-1,1]){
      f.block('silver',u,22.968,3.46*s,.123,2.516,.148);
      p.beam('silver',f.pt(u,24.628,0),f.pt(u,24.05,s*4.14),.131);
      for(let k=0;k<3;k++){
        const d=k*1.333+.06;
        const face=(x:number,z:number)=>f.pt(u+x,24.687-z*.141,s*z);
        const glass=(j+k)%4?'steel-blue':'pane';
        p.quad(glass,face(-s*1.008,d),face(-s*1.008,d+1.276),face(s*1.008,d+1.276),face(s*1.008,d));
      }
    }
  }
  for(const y of [22.264,23.91])f.block('silver',0,y,-3.46,35.43,.096,.122);
  f.block('panel',0,24.65,0,35.44,.124,.27);
}

function pavilion(p:Plot) {
  const f=new Elevation(p,-333.6,483.76,.029);
  const g=gardenLevel,cap=21.81;
  const base=fillet(f,64.3,29.54,7.04,16,5,5);
  const lowest=fillet(f,62.6,26.86,6.48,16,5,5);
  const glass=fillet(f,66.02,30.84,7.41,16,5,5);
  for(let i=0;i<base.length;i++){
    const j=(i+1)%base.length;
    const a=lowest[i],b=lowest[j];
    panel(p,i%3?'shadow-pane':'steel-blue',a,b,plaza-.28,g-1.273);
    p.pole('brushed',a[0],a[1],plaza-.18,g-1.214,.213,4);
    panel(p,'steel-blue',base[i],base[j],g+1.915,g+2.809);
    panel(p,i%3===1?'steel-blue':'shadow-pane',base[i],base[j],g-.046,g+1.915);
    p.pole('brushed',...base[i],g-.038,g+2.831,.124,4);
    for(let level=0;level<2;level++){
      const y=g+3.22+level*5.393;
      const low=level===0?base:glass;
      cassette(p,low[i],low[j],glass[i],glass[j],y,y+5.393,
        office(p,p.random()>.57),.169,.394*(p.random()-.47),.117,'champagne',true);
    }
  }
  p.slab('champagne',base,g+2.81,g+3.221);
  p.slab('brushed',glass,cap-.686,cap-.367);
  const coping=fillet(f,67.26,32.15,7.52,16,5,5);
  p.slab('champagne',coping,cap-.456,cap-.031);
  p.slab('brushed',fillet(f,66.51,31.44,7.42,16,5,5),cap-.11,cap+.033);
  p.line('honey',coping,cap-.321,.173,.11,true);
  p.line('honey',base,g+2.94,.15,.088,true);
  const east=f.side(32.445,0,-right);
  const west=f.side(-32.48,0,right);
  for(const door of [east,west]){
    door.entrance(8.822,g,3.173,6,'champagne');
    door.block('brushed',0,g+3.434,.924,11.35,.269,2.98);
    door.block('honey',0,g+3.271,2.41,11.06,.084,.154);
  }
  const yard=f.side(3.7,5.27);
  const lawn=fillet(yard,38.3,14.8,2.13,5,3,4);
  p.slab('verge',lawn,cap+.015,cap+.19);
  p.line('precast',lawn,cap+.16,.22,.123,true);
  plantRoom(f.side(-21.1,4.766),10.76,6.14,cap+.027,3.213);
  plantRoom(f.side(-21.1,-1.614),10.76,5.86,cap+.027,3.213);
  plantRoom(f.side(22.66,-6.09),11.72,8.647,cap+.027,2.73);
  f.block('precast',6.212,cap+1.71,4.78,10.17,3.14,6.79);
  f.block('panel',6.212,cap+3.31,4.78,10.33,.155,6.92);
  f.block('liner',6.212,cap+1.82,8.225,2.17,2.895,.085);
  f.block('brushed',-10.2,cap+.23,3.7,3.22,.283,13.42);
  const rail=fillet(f,65.21,30.22,7.255,13,5,4);
  guard(p,rail,cap+.033,true);
  for(let i=-2;i<=2;i++){
    f.block('silver',6.18+i*1.816,cap+1.815,1.373,.076,2.897,.146);
    f.block('brushed',6.18+i*1.816,cap+1.644,1.313,1.631,2.89,.146);
    f.block('honey',6.18+i*1.816,cap+2.779,1.171,1.601,.062,.151);
  }
  for(let j=0;j<4;j++)f.block('precast',-15.23+j*1.25,cap+.259,3.91,1.139,.179,1.48);
  canopy(p);
}

function borders(p:Plot,plants:Plants) {
  // Swept arc around the podium with a timber edge for informal seating.
  const g=gardenLevel;
  const edge:Plan=[
    ...cubic([-297.46,499.75],[-290.43,493.57],[-290.37,484],[-290.63,477],6),
    ...cubic([-287.67,472],[-284.46,478],[-286.94,495.29],[-293.1,501.82],8),
  ];
  p.slab('precast',edge,g-.071,g+.42);
  p.slab('verge',edge,g+.421,g+.496);
  p.line('teak',edge.slice(0,7),g+.514,.42,.095);
  for(let i=1;i<7;i++){
    const [x,z]=between(edge[i],edge[14-i],.49);
    if(i%2)plants.tree('camphor',x,g+.441,z,5.43,2.171);
    plants.bush(x,g+.46,z,1.17,.93,i%2===1);
  }
  for(const [x,z,w,d,trees,h,a,y] of [
    [-402.236,466.73,35.92,4.057,5,7.62,right,plaza],
    [-378.561,430.844,18.05,4.208,2,6.227,right-.225,plaza],
    [-378.143,410.92,12.174,3.067,3,5.71,-.009,plaza],
    [-350.148,409.834,10.319,4.638,1,7.949,.042,plaza],
    [-300.7,406.43,21.86,1.732,3,5.476,.005,plaza],
    [-279.04,423.68,22.61,3.43,3,6.434,right,plaza],
    [-382.18,499.72,12.132,3.17,2,4.84,.46,g],
    [-371.219,480.02,25.9,2.128,3,5.222,right,g],
    [-381.62,458.91,8.475,3.114,1,4.864,.54,g],
    [-355.75,458.963,11.573,2.112,2,4.31,-.16,g],
    [-281.773,449.14,4.728,2.34,1,4.618,right,g],
    [-303.42,504.51,12.56,2.794,1,3.614,-.286,g],
  ]){
    planter(p,plants,x,y,z,w,d,trees,h,a);
  }
  for(const [x,z,h] of [[-359.46,412.87,5.873],[-361.848,431.991,6.274],[-352.662,434.82,6.78]]){
    p.slab('precast',ring(x,z,1.734,10),plaza,plaza+.248);
    p.slab('verge',ring(x,z,1.56,10),plaza+.25,plaza+.297);
    plants.tree('lime',x,plaza+.253,z,h,2.135,true);
  }
}

function landing(p:Plot,plants:Plants) {
  const g=gardenLevel;
  // West-facing sitting court and end skylight over the garage lobby.
  const f=new Elevation(p,-382.87,485.75,.204);
  const planting=fillet(f,11.82,19.8,3.25,2,5,5);
  p.slab('precast',planting,g-.039,g+.416);
  p.line('honey',planting,g+.349,.098,.071,true);
  p.slab('verge',fillet(f,11.49,19.43,3.17,2,5,5),g+.411,g+.481);
  for(let i=0;i<33;i++){
    const [x,z]=f.at((p.random()-.5)*9.42,(p.random()-.5)*16.81);
    plants.bush(x,g+.47,z,.91,.75,i%4===3);
  }
  for(const s of [-1,1]) {
    const [x,z]=f.at(s*1.43,s*6.068);
    plants.tree('camphor',x,g+.47,z,5.98,2.074);
    f.block('precast',0,g+1.864,s*2.18,7.914,2.895,.34);
    for(let j=-3;j<=3;j++)f.block('brushed',j*1.019,g+1.978,s*2.391,.782,2.111,.138);
  }
  f.block('brushed',0,g+2.12,0,7.628,2.36,4.13);
  f.block('champagne',0,g+3.338,0,8.512,.374,5.16);
  f.block('honey',0,g+3.211,0,8.553,.06,5.204);
  for(let j=-3;j<=3;j++)f.block('pane',j*1.088,g+3.562,0,1.039,.114,4.451);
  // Narrow bands in the granite guide people from the stairs to both wings.
  for(const r of [6.634,7.197])p.band('champagne',-374.312,463.766,r,g+.015,.158,.019,38);
  for(const [x,z] of [[-377,465],[-381,455],[-372,448],[-353,454],[-336,459],[-319,453],[-301,467]]){
    p.pole('liner',x,z,g,g+.782,.148,6);
    p.pole('light',x,z,g+.742,g+.986,.154,6);
    p.pole('brushed',x,z,g+.985,g+1.02,.16,6);
  }
}

function dropOff(p:Plot) {
  const f=new Elevation(p,-367.72,429.56,.087);
  f.block('brushed',0,plaza+.008,1.18,8.147,.017,42.137);
  f.block('brushed',-.32,plaza+.008,-22.235,7.616,.017,4.676);
  for(let i=-2;i<=2;i++)f.block('silver',i*1.424,plaza+.024,-21.29,.69,.025,2.381);
  for(let i=-4;i<=4;i++)f.block('champagne',.091,plaza+.022,i*3.915,.115,.016,1.94);
  const rows=new Elevation(p,-359.83,439.17,.087);
  for(let i=-4;i<=4;i++){
    rows.block('silver',1.274,plaza+.043,i*2.312,5.71,.036,.082);
    if(i!==4)rows.block('liner',2.98,plaza+.1,i*2.312+1.15,.224,.154,1.71);
  }
  for(const [x,z,a] of [[-384,468,right],[-383,477,right],[-350,464,.03],[-332,464,.03]]){
    p.bench(x,gardenLevel,z,a,3.68);
  }
  for(const x of [-391,-357,-326,-297]){
    p.lamp(x,plaza,406.32,right,5.72);
  }
}

export function tencentGarden(p:Plot) {
  const plants=new Plants(p);
  p.slab('granite-pavers',[[-408.8,405.2],[-274.4,404.39],[-273,510.03],[-408.25,511.69]],-.86,plaza);
  terrace(p);
  approach(p);
  pavilion(p);
  borders(p,plants);
  landing(p,plants);
  dropOff(p);
  plants.flush();
}
