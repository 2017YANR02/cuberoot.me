import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import {
  clinicApron, clinicLength, clinicPlate, clinicPoint, clinicTowers, entrancePlate,
  forecourtBeds, hospitalTrees, plazaLevel, portal, towerPitch, vestibule,
} from './space-shanghai-huabin-longchuan-campus-plan';
import { longchuanHospital } from './space-shanghai-huabin-longchuan-shells-plan';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const centre=clinicPoint([56,118]);
function point(p:Point):Point{
  const [x,z]=clinicPoint(p);
  return [x-centre[0],z-centre[1]];
}
export function surfaces({g,finish}:ReturnType<typeof block>){
  const stone=new Members(g,exteriorFinish(finish('Pale wall panels',0xdad9cf,.079,.749,.038),'cladding'));
  const white=new Members(g,finish('Ivory spandrels',0xe6e6dd,.183,.509,.052));
  const silver=new Members(g,finish('Window fins',0xb3bdbd,.33,.448,.066));
  const grey=new Members(g,finish('Panel returns',0x777e83,.274,.539,.031));
  const dark=new Members(g,finish('Glazing grid',0x2d404b,.235,.477,.019));
  const glass=new Members(g,curtain(finish('Low iron glazing',0x506e82,.315,.236,.035),'grand'));
  const side=new Members(g,curtain(finish('Window strips',0x445962,.294,.261,.039),'screen'));
  const blue=new Members(g,curtain(finish('Lobby glazing',0x556f79,.264,.237,.038),'foyer'));
  const red=new Members(g,finish('Channel lettering',0xb72834,.178,.519,.459));
  const batches=[stone,white,silver,grey,dark,glass,side,blue,red];
  return {g,finish,stone,white,silver,grey,dark,glass,side,blue,red,batches};
}
type Trim=ReturnType<typeof surfaces>;

function signage(f:Face,font:Font,m:Trim){
  for(const [i,text]of ['复旦大学附属中山医院','徐汇医院'].entries()){
    [...text].forEach((c,j)=>paintedLetters(m.g,font,f,c,i?-2.003:1.963,59.163-3.811*j,.124,3.158,m.red));
  }
}

// The three wings have the same east-facing window stack. The glazing
// turns back around the adjoining corner in narrow horizontal bands.
function wing(m:Trim,font:Font,{points,top,levels}:typeof clinicTowers[number],index:number){
  const ring=points.map(point);
  m.g.extrude({points:ring},portal.head-.094,top-portal.head+.094,m.stone.material);
  m.g.extrude({points:ring},top-.028,.793,m.white.material);
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],f=front(b,a),w=length(a,b);
    const r=w/2;
    if(i===4){
      if(index===2)signage(f,font,m);
      continue;
    }
    if(i===7)continue;
    const end=i===5,returning=i===3,south=i===2||returning;
    const margin=returning?.047:end?.514:south?.109:1.01;
    const x=r-margin;
    for(let n=0;n<levels-4;n++){
      const y=portal.head+n*towerPitch,lo=y+(south?.636:end?.244:1.182),hi=y+towerPitch-.272;
      const k=Math.round(w/(end?1.455:1.801));
      sheet(m.dark,f,lo-.093,hi+.062,-x-.035,x+.035,.053);
      sheet(south||end?m.glass:m.side,f,lo,hi,-x,x,.089,i,n,k+i,n+1);
      if(south||end){
        sheet(m.grey,f,lo+.097,lo+.374,-x,x,.102);
        sheet(m.silver,f,hi-.694,hi-.626,-x,x,.131);
        box(f,m.white,0,y+.186,.229,w+.101,end?.269:.673,end?.383:.631);
        sheet(m.grey,f,hi+.026,hi+.119,-x,x,.122);
      }else if(w>6)sheet(m.silver,f,lo-.113,lo-.019,-x,x,.116);
      if(k<=2)continue;
      const step=x*2/k;
      for(let j=1;j<k;j++){
        const u=-x+step*j;
        if(end||south||j%2)sheet(j%2?m.silver:m.dark,f,lo,hi,u-.045,u+.045,.144);
        if((j*3+n*5+index)%17===8){
          const d=.197;
          m.grey.quad(f(u,hi-.703,.138),f(u,hi-.646,.138),
            f(u-step,hi-.646,d),f(u-step,hi-.703,d));
        }
      }
    }
    if(end){
      for(const u of [-r+.219,r-.219])box(f,m.white,u,(portal.head+top)/2,.173,.492,top-portal.head,.402);
      for(let j=0;j<6;j++){
        const u=(j-2.5)*w/7;
        m.silver.strut(f(u,portal.head,.241),f(u,top,.241),.128);
      }
    }
    if(south||end)box(f,m.white,0,top-.035,.265,w+.136,.57,.714);
    box(f,m.grey,0,top+.745,.025,w+.069,.09,.196);
  }
  const ridge=front(ring[3],ring[2]);
  for(let j=0;j<3;j++){
    const u=(j-1)*24.771;
    box(ridge,m.grey,u,top+1.516,-7.624,13.312,1.692,6.668);
    box(ridge,m.white,u,top+2.446,-7.624,13.744,.213,6.938);
    for(let k=0;k<5;k++)
      sheet(m.dark,ridge,top+.914+k*.243,top+.999+k*.243,u-6.132,u+6.132,-4.269);
    box(ridge,m.silver,u+2.743,top+2.889,-6.244,3.114,.71,3.249);
  }
  // Open screen along the roof edge, visible from the garden and bridge.
  for(const y of [top+.943,top+1.814,top+2.571])
    m.grey.strut(ridge(-40,y,-.469),ridge(40,y,-.469),.082);
  for(let k=-40;k<=40;k+=4)
    m.silver.strut(ridge(k,top+.782,-.469),ridge(k,top+2.57,-.469),.101);
}

function base(m:Trim){
  const plan=clinicPlate.map(point);
  botanySlab(m.g,plan,portal.head,m.stone.material);
  m.g.extrude({points:entrancePlate.map(point)},portal.soffit,portal.head-portal.soffit,m.stone.material);
  // The long public elevation and deep entrance are detailed separately.
  for(let i=5;i<plan.length;i++){
    const a=plan[i],b=plan[(i+1)%plan.length],w=length(a,b),f=front(a,b);
    const r=w*.5-.81;
    const k=Math.round(w/2.162);
    for(let n=0;n<4;n++){
      const lo=n?5.23+(n-1)*4.648+.74:.186,hi=lo+(n?1.941:3.868);
      sheet(n?m.side:m.blue,f,lo,hi,-r,r,.039,0,n,k,n+1);
      sheet(m.grey,f,hi,hi+.117,-r,r,.083);
      for(let j=1;j<k;j++){
        const u=-r+2*r*j/k;
        sheet(m.dark,f,lo,hi,u-.043,u+.043,.121);
      }
    }
    box(f,m.white,0,portal.head-.194,.146,w,.362,.284);
  }
  // Recessed glazed roof strips follow the spine behind the street wall.
  const f=front(point([0,0]),point([0,clinicLength]));
  for(const [start,end]of [[.931,62.53],[87.8,199.09]]){
    const x=(clinicLength-start-end)/2,h=portal.head;
    box(f,m.grey,x,h+.249,-4.84,end-start,.533,6.64);
    box(f,m.glass,x,h+.541,-4.84,end-start-.349,.113,6.328);
    for(let u=start+.42;u<end-.39;u+=2.941)
      box(f,m.silver,clinicLength/2-u,h+.643,-4.84,.113,.121,6.628);
    box(f,m.silver,x,h+.665,-4.84,end-start,.104,.103);
  }
  // Shallow dark rectangles in the two intervals between the towers.
  // Leave the white service alleys legible against the tinted roof glass.
  const panels=new Members(m.g,m.finish('Blue-grey roof grids',0x374651,.236,.426,.018));
  const field=(start:number,end:number,edge:number,w:number)=>{
    const x=(clinicLength-start-end)/2,h=portal.head;
    const n=Math.ceil(w/2.28),r=Math.ceil((end-start)/5.382);
    box(f,m.grey,x,h+.266,-edge,end-start+.297,.601,w+.345);
    box(f,panels,x,h+.596,-edge,end-start,.093,w);
    for(let j=1;j<n;j++){
      const d=-edge-w/2+j*w/n;
      box(f,m.silver,x,h+.686,d,end-start,.097,.068);
    }
    for(let i=0;i<=r;i++){
      const u=clinicLength/2-start-i*(end-start)/r;
      m.silver.strut(f(u,h+.702,-edge-w/2),f(u,h+.702,-edge+w/2),.08);
    }
  };
  field(34.17,95.24,21.11,11.531);
  field(120.53,174.89,21.38,12.614);
  field(48.32,103.66,49.57,14.125);
  field(56.23,112.7,79.86,14.613);
  field(62.61,118.4,101.261,7.652);
  panels.flush();
  for(const edge of [8.984,33.517,65.097,90.382]){
    const start=edge<33?29.038:edge<40?42.201:edge<80?53.317:59.52;
    const end=edge<33?96.19:edge<40?105.267:edge<80?111.226:121.236;
    box(f,m.grey,(clinicLength-start-end)/2,portal.head+.144,-edge,end-start,.317,.32);
  }
}

const grade=.65+plazaLevel;
function facade(m:Trim,f:Face,start:number,end:number){
  const l=clinicLength/2-end,r=clinicLength/2-start,w=r-l;
  const n=Math.round(w/2.24),bay=w/n;
  sheet(m.blue,f,grade,4.346,l,r,.061,0,0,n,1);
  for(let j=0;j<n;j++){
    const u=l+bay*(j+.5);
    sheet(m.dark,f,grade,4.339,u-.048,u+.048,.099);
  }
  for(const y of [1.051,3.51])box(f,m.dark,(l+r)/2,y,.098,w,.078,.139);
  box(f,m.stone,(l+r)/2,4.662,.177,w,.688,.615);
  for(let i=0;i<3;i++){
    const lo=5.042+4.681*i,hi=lo+4.075;
    sheet(m.glass,f,lo,hi,l,r,.103,0,i,n,i+1);
    sheet(m.grey,f,hi,hi+.591,l,r,.142);
    box(f,m.silver,(l+r)/2,hi+.043,.237,w,.095,.285);
    for(const y of [lo+.641,hi-.969])sheet(m.dark,f,y-.038,y+.038,l,r,.158);
    for(let j=0;j<n;j++){
      const u=l+j*bay;
      sheet(m.dark,f,lo,hi,u+bay/2-.036,u+bay/2+.036,.188);
      if((j+i*7)%8!==1)continue;
      const x=u+.047,b=u+.461*bay;
      m.silver.quad(f(b,lo+.716,.427),f(b,hi-1.031,.21),f(x,hi-1.031,.21),f(x,lo+.716,.427));
      m.side.quad(f(b-.064,lo+.803,.436),f(b-.064,hi-1.139,.231),
        f(x+.064,hi-1.139,.231),f(x+.064,lo+.803,.436));
    }
  }
  for(let j=0;j<=n;j++){
    const u=l+j*bay,h=13.651;
    box(f,m.grey,u,5.037+h/2,.213,.136,h,.411);
    if(j%3===1)box(f,m.silver,u+.13,5.038+h/2,.456,.082,h,.569);
  }
  box(f,m.stone,(l+r)*.5,19.134,.246,w,1.153,.941);
}

function doors(m:Trim,f:Face,font:Font,light:Members,ink:Members){
  const d=portal.depth,lo=portal.soffit,r=(portal.south-portal.north)/2;
  const x=(clinicLength-portal.north-portal.south)/2;
  const u=clinicLength/2-vestibule.centre;
  // The soffit and both pale returns continue to the recessed glass.
  for(const side of [-1,1])box(f,m.stone,x+side*(r+.267),lo/2,.36,1.117,lo,1.201);
  box(f,m.stone,x,lo+.367,.346,2*r+.733,.958,1.21);
  box(f,m.stone,x,19.134,.251,2*r,1.157,.939);
  sheet(m.glass,f,lo+.61,18.54,x-r,x+r,.084,0,3,10,4);
  for(let j=-4;j<=4;j++)box(f,m.grey,x+j*(r/5),16.764,.193,.127,3.741,.344);
  for(let i=0;i<3;i++){
    const h=grade+i*(lo-grade)/3;
    sheet(m.glass,f,h,h+4.64,x-r,x+r,-d+.072,0,i,12,i+1);
    box(f,m.grey,x,h+4.624,-d+.078,2*r,.284,.323);
    box(f,m.dark,x,h+3.62,-d+.098,2*r,.086,.141);
  }
  for(let j=-5;j<=5;j++)box(f,m.dark,x+j*r/6,lo*.5,-d+.119,.103,lo,.148);
  const {width,projection}=vestibule,doorR=width/2;
  for(const side of [-1,1])box(f,m.stone,u+side*doorR,2.255,-d+1.054,.681,4.42,2.35);
  box(f,m.stone,u,4.35,-d+1.061,width+.679,.734,2.331);
  const pane=new Members(m.g,regentGlass(m.finish('Outer entrance glass',0x789698,.138,.243,.018)));
  sheet(pane,f,grade,4.026,u-doorR,u+doorR,-d+projection);
  pane.flush();
  box(f,m.grey,u,grade+.026,-d+1.37,width-.69,.063,1.994);
  box(f,m.silver,u,grade+.046,-d+1.984,width-.69,.059,.227);
  for(const side of [-1,1]){
    box(f,m.white,u+side*4.753,2.029,-d+.538,.261,3.942,.832);
    box(f,m.white,u+side*3.711,2.029,-d+.233,1.912,3.942,.183);
    box(f,light,u+side*3.741,3.71,-d+.369,1.627,.048,.057);
    box(f,m.silver,u+side*2.707,2.081,-d+.456,.089,4.011,.316);
  }
  box(f,m.dark,u,grade+.071,-d+1.075,5.362,.037,1.409);
  for(let i=-3;i<=3;i++){
    const a=u+1.336*i;
    sheet(m.white,f,1.245,1.31,a-.58,a+.58,-d+projection+.018);
  }
  for(let j=0;j<9;j++)box(f,m.silver,u+(j-4)*1.337,2.032,-d+1.952,.109,3.824,.176);
  for(const y of [1.067,3.131])box(f,m.silver,u,y,-d+1.966,width-.467,.112,.173);
  box(f,light,u,3.968,-d+2.062,width-.712,.062,.176);
  box(f,m.silver,u,4.82,-d+2.056,3.552,.127,.108);
  paintedLetters(m.g,font,f,'门诊',u,5.527,-d+2.075,1.257,ink);
  for(let i=0;i<6;i++){
    const h=-1.061-i*2.035;
    box(f,m.silver,x,lo-.051,h,2*r,.09,.058);
    for(const sign of [-1,1])box(f,light,x+sign*6.77,lo-.082,h-.479,1.251,.128,.213);
  }
}

function beds(m:Trim,plot:Plot){
  const plants=new Plants(plot);
  plot.surface('bark-ridge','bark',0x594b42,.031,.895,.011);
  const lawn=plot.surface('Soft planting','turf',0x57694a,.037,.921,.007);
  for(const plan of forecourtBeds){
    const ring=plan.map(point);
    botanySlab(m.g,ring,grade+.095,lawn);
    for(const [i,a]of ring.entries()){
      const b=ring[(i+1)%ring.length],f=front(a,b);
      box(f,m.grey,0,grade+.075,0,length(a,b),.178,.154);
    }
    const n=Math.ceil((plan[1][1]-plan[0][1])/1.967);
    for(let k=0;k<n;k++){
      const t=(k+.483)/n;
      const [x,z]=point([plan[3][0]-.827,plan[0][1]*(1-t)+t*plan[1][1]]);
      plants.tuft(k%4===2?leaf.spiraea:leaf.privet,x,grade+.051,z,3.567,.769+.098*Math.sin(x),4,.156);
    }
  }
  for(const [j,p]of hospitalTrees.entries()){
    const [x,z]=point(p);
    plants.tree(j%2?'camphor':'plane',x,grade,z,7.84+.94*Math.cos(z),2.946);
  }
  plants.flush();
  m.g.group.add(...plot.finish().children);
}

export const longchuanCampus:ShanghaiSite[]=[
  {
    key:longchuanHospital,ways:[],requires:[163798693],
    build(lots,material,font){
      const site=block('Xuhui Central Hospital',centre,lots,material),m=surfaces(site);
      base(m);
      clinicTowers.forEach((t,i)=>wing(m,font,t,i));
      const city=civicFinishes(site.finish);
      botanySlab(m.g,clinicApron.map(point),grade,city('pale-pavers'));
      for(const batch of m.batches)batch.flush();
      return site.group();
    },
  },{
    key:'huabinLongchuanHospitalPlaza',ways:[],requires:[163798693],
    build(lots,material,font){
      const site=block('Xuhui Central Hospital entrance',centre,lots,material),m=surfaces(site);
      const lamp=new Members(m.g,m.finish('Under canopy lights',0xffe3b9,.157,.49,2.112));
      const ink=new Members(m.g,m.finish('Entrance letters',0x283e86,.188,.456,.391));
      const f=front(point([0,0]),point([0,clinicLength]));
      facade(m,f,0,portal.north);
      facade(m,f,portal.south,clinicLength);
      doors(m,f,font,lamp,ink);
      beds(m,new Plot(material,font,0,0,'Longchuan hospital plaza'));
      for(const batch of [...m.batches,lamp,ink])batch.flush();
      return site.group();
    },
  },
];
