import type { Point } from './space-shanghai-block';
import { Plants, leaf } from './space-xuhui-botany';
import { facade, slattedSeat } from './space-xuhui-elements';
import { offset } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { mix, plaza, right } from './space-xuhui-survey';
import {
  axis, canvas, gallery, galleryBridge, gate, promenadeStair, retail, screenRail,
  shopBlock, stone, terrace, type Block,
} from './space-xuhui-theatre-arcade';

// Atelier Deshaus's built plan. The galleries join the second storeys.
// This leaves two sightlines open from the main street to the river,
// between the individual upper blocks and under the narrow bridges.
const two:Block[]=[
  {x:8.36,z:18.067,w:19.447,d:23.288,roof:18.339,
    second:{front:'screen',rear:'jade'},third:{front:'screen',rear:'porphyry',top:'screen'},
    shop:[1,'GATE M'],number:2},
  {x:12.433,z:47.641,w:23.382,d:16.793,roof:17.435,
    second:{front:'panel',glass:true},third:{front:'porcelain',top:'limewash',side:'panel'}},
  {x:29.817,z:8.617,w:12.214,d:17.11,roof:11.536,
    second:{front:'jade',glass:true},shop:[1,'COFFEE']},
  {x:36.39,z:26.29,w:15.279,d:12.933,roof:17.294,
    second:{front:'jade',glass:true},third:{front:'screen',rear:'porcelain',top:'limewash'},
    shop:[0,'BAKERY']},
  {x:41.535,z:46.152,w:18.171,d:19.82,roof:terrace-.119,deck:true,
    second:{front:'jade',glass:true}},
];
const four:Block[]=[
  {x:12.373,z:83.415,w:21.969,d:27.546,roof:18.432,
    second:{front:'jade',rear:'panel',glass:true},
    third:{front:'limewash',rear:'porphyry',top:'porphyry',side:'porcelain'},number:4},
  {x:13.027,z:110.927,w:19.822,d:18.317,roof:17.839,
    second:{front:'panel',rear:'screen'},third:{front:'limewash',rear:'porphyry',top:'porphyry'}},
  {x:41.516,z:77.53,w:18.807,d:18.837,roof:17.424,
    second:{front:'screen',rear:'panel',side:'limewash'},
    third:{front:'porcelain',rear:'jade',top:'porcelain'},shop:[0,'CAFE']},
  {x:38.29,z:98.085,w:11.51,d:13.158,roof:16.649,
    second:{front:'jade',glass:true},third:{front:'porphyry',rear:'limewash'}},
];

function balcony(p:Plot,plants:Plants,x:number,z:number,y:number,width:number,depth:number,
    angle:number,entry?:[start:number,end:number]){
  const theta=axis+angle;
  const c=gate(x,z);
  const {box}=facade(p,...c,theta);
  const at=(u:number,v:number)=>offset(...c,theta,u,v);
  const w=width/2,d=depth/2;
  box('liner',0,y-.72,0,width-.096,.145,depth-.152);
  box('jade',0,y-.413,0,width,.671,depth);
  box('granite-pavers',0,y-.067,0,width+.066,.134,depth+.064);
  const edges=[at(-w+.06,-d),at(-w+.06,d-.06),at(w-.06,d-.06),at(w-.06,-d)];
  screenRail(p,edges[0],edges[1],y);
  screenRail(p,edges[2],edges[3],y);
  if(entry){
    screenRail(p,edges[1],at(entry[0],d-.06),y);
    screenRail(p,at(entry[1],d-.06),edges[2],y);
  }else screenRail(p,edges[1],edges[2],y);
  for(const s of [-1,1]){
    const u=s*(w-.635);
    box('ink',u,y+.237,.145,.821,.475,depth-1.063);
    box('verge',u,y+.501,.145,.774,.069,depth-1.119);
    for(let i=0;i<12;i++){
      const [x,z]=at(u+.163*(p.random()-.5),mix(-d+.871,d-.581,i/11));
      plants.tuft(i%4?leaf.privet:leaf.gold,x,y+.511,z,.847,.644+.274*p.random(),3);
    }
  }
  for(let j=-1;j<=1;j++){
    if(entry&&j===0)continue;
    const [ux,vz]=at(j*width*.237,.088);
    canvas(p,ux,y,vz,Math.min(1.468,.113*width),theta,j===1);
  }
}

// Freestanding, tensioned shade cloth on the second-floor viewing terrace.
// Corner supports are shared by the adjacent bays.
function canopy(p:Plot,x:number,z:number,w:number,d:number){
  const {at,box}=facade(p,...gate(x,z),axis);
  const nx=4,nz=4;
  const height=terrace+3.117;
  const u=(i:number)=>w*(i/nx-.5),v=(i:number)=>d*(i/nz-.5);
  for(let i=0;i<=nx;i++){
    for(let j=0;j<=nz;j++){
      const y=height+((i+j)%2?.23:-.081);
      if((i%2===0&&j%2===0)||((i===0||i===nx)&&(j===1||j===3))){
        box('zinc',u(i),y-1.628,v(j),.094,3.394,.094);
        box('steel',u(i),terrace+.081,v(j),.326,.146,.326);
      }
      if(i===nx||j===nz)continue;
      const cloth=(a:number,b:number)=>{
        const wave=(i+j)%2===0?1:-1;
        const yy=height+.125-.205*(2*a-1)*(2*b-1)*wave-.29*Math.sin(a*Math.PI)*Math.sin(b*Math.PI);
        return at(u(i+b*.983),yy,v(j+a*.983));
      };
      p.patch('limestone',4,4,cloth);
      p.patch('chalk',2,2,(u,v)=>{
        const [x,y,z]=cloth(v,u);
        return [x,y-.047,z];
      });
    }
    box('silver',u(i),height-.143,0,.066,.052,d);
    box('steel',0,height-.164,v(i),w,.052,.066);
  }
}

function roofDeck(p:Plot,plants:Plants,b:Block){
  const {x,z,w,d}=b,y=terrace;
  const {box}=facade(p,...gate(x,z),axis);
  const w2=w/2,d2=d/2;
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,c])=>gate(x+a*(w2-.13),z+c*(d2-.13)));
  box('jade',0,y-.426,0,w,.792,d);
  box('granite-pavers',0,y-.046,0,w+.021,.094,d+.021);
  for(let i=0;i<4;i++){
    const a=corners[i],b=corners[(i+1)%4];
    if(i===3){
      screenRail(p,a,gate(x-w2+.13,z+2.1),y);
      screenRail(p,gate(x-w2+.13,z-2.1),b,y);
    }else screenRail(p,a,b,y);
  }
  canopy(p,x,z,w-2.623,d-3.63);
  for(const s of [-1,1]){
    const v=s*(d2-.78);
    box('ink',0,y+.228,v,w-1.291,.496,.86);
    box('verge',0,y+.482,v,w-1.518,.047,.803);
    for(let j=0;j<27;j++){
      const [u,k]=gate(x+(j/26-.5)*(w-2.409),z+v);
      plants.bush(u,y+.499,k,.525,.391+.138*p.random());
    }
    for(let j=-1;j<=1;j++){
      const [u,k]=gate(x+j*3.156,z+v-s*1.402);
      slattedSeat(p,u,y,k,2.867,axis+(s<0?0:Math.PI),true);
    }
  }
}

function embankment(p:Plot,plants:Plants,path:[number,number][],switchAt:number){
  for(const [x,z] of path){
    const c=gate(x,z);
    canvas(p,c[0],plaza,c[1],1.618,axis+.233,z>switchAt);
    for(const i of [-1,1]){
      const [u,v]=offset(...c,axis,-1.429,i*1.432);
      p.pole('chestnut',u,v,plaza,plaza+.575,.536,8);
      p.pole('liner',u,v,plaza+.524,plaza+.604,.599,8);
      plants.bush(u,plaza+.579,v,.413,.848);
    }
  }
}

export function gateTwo(p:Plot){
  stone(p);
  const plants=new Plants(p);
  for(const b of two)shopBlock(p,b);
  const link=(a:Point,b:Point,w:number)=>galleryBridge(p,a,b,gallery,w);
  // Leave an opening in the glass at the T-junction. The approach meets
  // the edge of the existing slab instead of doubling its walking surface.
  const landingX=14.688,landingZ=29.958,stairZ=31.977,stairW=3.04,landingW=4.332;
  const join=stairZ-landingZ;
  galleryBridge(p,[landingX,landingZ],[landingX,39.162],gallery,landingW,true,
    [join-stairW*.5+.084,join+stairW*.5-.084]);
  link([18.246,11.915],[23.574,11.915],4.65);
  link([32.572,17.39],[32.572,19.613],4.138);
  link([38.517,32.973],[38.517,36.047],4.234);
  link([24.283,45.196],[32.321,45.196],4.568);
  galleryBridge(p,[17.828,30.442],[17.828,38.693],terrace,2.55,false);
  galleryBridge(p,[24.579,46.156],[32.39,46.156],terrace,3.655,false);
  balcony(p,plants,53.061,45.982,gallery,17.825,4.411,-right);
  balcony(p,plants,28.353,-1.793,gallery,13.149,3.634,Math.PI);
  roofDeck(p,plants,two[4]);
  // Entry from the covered bridge spanning the pedestrian lane to No. 1.
  const {box}=facade(p,...gate(.496,44.1),axis+right);
  box('liner',0,gallery+1.647,0,3.284,3.287,.174);
  box('pane',0,gallery+1.528,.103,3.095,3.056,.086);
  box('honey',0,gallery+3.127,.161,3.196,.069,.055);
  for(const s of [-1,1]){
    box('steel',1.502*s,gallery+1.541,.166,.069,3.117,.129);
    box('zinc',.169*s,gallery+1.284,.217,.043,1.103,.098);
  }
  promenadeStair(p,[-10.543,stairZ],[.214,stairZ],plaza,gallery,2.901);
  galleryBridge(p,[.198,stairZ],[landingX-landingW*.5-.0085,stairZ],gallery,stairW);
  embankment(p,plants,[[22.611,-3.885],[26.391,-3.885],[30.177,-3.885],[33.924,-3.885],
    [38.221,4.287],[38.221,8.281],[38.221,12.026],[46.19,22.328],[46.19,26.131],
    [46.19,29.865],[52.836,40.125],[52.836,44.035],[52.836,48.334],[52.836,52.459]],48.3);
  plants.flush();
}

// Stair and viewing terrace share a continuous quarter-turn landing.
// Keep the inside corner open and place seating either side of the exit.
function cornerLanding(p:Plot,plants:Plants){
  const width=2.809,x=9.471,z=62.949,d=4.013,cx=11.347,cz=67.361;
  const front=z-width/2,back=cz-d/2-.032,length=back-front;
  const {box}=facade(p,...gate(x+width/2,(back+front)/2),axis);
  promenadeStair(p,[-1.054,z],[x,z],plaza,gallery,width);
  box('granite-pavers',0,gallery-.061,0,width,.122,length);
  box('jade',0,gallery-.386,0,width,.668,length);
  box('liner',0,gallery-.724,0,width-.084,.138,length-.084);
  box('honey',0,gallery-.804,-length*.426,width-.211,.039,.051);
  const a=x+.103,b=x+width-.103;
  screenRail(p,gate(a,front+.103),gate(b,front+.103),gallery);
  screenRail(p,gate(b,front+.103),gate(b,back+.092),gallery);
  screenRail(p,gate(a,z+width/2-.103),gate(a,back+.092),gallery);
  balcony(p,plants,cx,cz,gallery,17.788,d,Math.PI,[cx-b,cx-a]);
}

export function gateFour(p:Plot){
  stone(p);
  const plants=new Plants(p);
  for(const b of four)shopBlock(p,b);
  riverTerrace(p,plants);
  const link=(a:Point,b:Point,w:number)=>galleryBridge(p,a,b,gallery,w);
  link([41.837,56.288],[41.837,67.978],4.32);
  link([12.641,97.357],[12.641,101.616],3.461);
  link([23.589,78.413],[31.971,78.413],4.726);
  link([37.979,87.169],[37.979,91.346],3.849);
  link([23.545,94.267],[32.422,94.267],4.514);
  galleryBridge(p,[12.641,97.647],[12.641,101.229],terrace,2.461,false);
  galleryBridge(p,[23.915,83.568],[31.527,83.568],terrace,2.333,false);
  cornerLanding(p,plants);
  balcony(p,plants,46.169,98.099,gallery,12.324,4.176,-right);
  embankment(p,plants,[[52.946,70.768],[53.077,74.607],[53.18,78.313],[53.164,82.091],
    [46.379,92.939],[46.452,96.808],[46.541,100.685]],90.9);
  plants.flush();
}

// Low detached river wing (way/863990754). Its occupied terrace faces
// the steel shipyard frame, one storey down from the fabric canopy at No. 2.
function riverTerrace(p:Plot,plants:Plants){
  const x=41.091,z=116.579,w=18.917,d=15.966;
  const y=gallery;
  retail(p,{x,z,w,d,shop:[0,'GATE M']});
  const {box}=facade(p,...gate(x,z),axis);
  const edge=(i:number,j:number)=>gate(x+w*i/2,z+d*j/2);
  screenRail(p,edge(-1,-1),edge(1,-1),y);
  screenRail(p,edge(1,-1),edge(1,1),y);
  screenRail(p,edge(1,1),edge(-1,1),y);
  screenRail(p,edge(-1,1),edge(-1,.88),y);
  screenRail(p,edge(-1,.49),edge(-1,-.074),y);
  screenRail(p,edge(-1,-.572),edge(-1,-1),y);
  // A small rooftop bar and the protected access from the second floor.
  box('jade',-5.676,y+1.412,-.094,3.132,2.827,6.67);
  box('porcelain',-5.676,y+2.926,-.094,3.492,.182,7.129);
  box('liner',-4.07,y+1.643,-.094,.119,1.202,5.916);
  box('chestnut',-3.854,y+1.077,-.094,.844,.135,6.274);
  box('light',-3.917,y+2.24,-.094,.16,.074,6.019);
  for(const j of [-1,1]){
    const v=j*6.829;
    box('liner',2.035,y+.272,v,13.264,.573,1.081);
    for(let i=0;i<16;i++){
      const [a,b]=gate(x+2.064+(i-7.5)*.782,z+v);
      plants.bush(a,y+.523,b,.544,.653+p.random()*.481,i%3===0);
    }
    const [a,b]=gate(x-1.017,z+v-j*1.128);
    slattedSeat(p,a,y,b,4.086,axis+(j<0?0:Math.PI),true);
  }
  for(let j=0;j<3;j++){
    const [u,v]=gate(x+5.24,z+(j-1)*3.572);
    canvas(p,u,y,v,1.519,axis+right,j===0);
  }
  galleryBridge(p,[23.092,113.952],[31.428,113.952],y,3.726);
  promenadeStair(p,[21.497,122.112],[31.629,122.112],plaza,y,2.863);
}
