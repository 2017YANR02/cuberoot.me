import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import { facade, type Facade } from './space-xuhui-elements';
import { ap, heading } from './space-xuhui-airfield-apron';
import { court, courtAngle, stallWidth } from './space-xuhui-airfield-lane';
import { towerAngle } from './space-xuhui-airfield-layout';
import { towerPoint } from './space-xuhui-airfield-tower';
import { clamp, mix, plaza as y, right } from './space-xuhui-survey';
import { tau } from './space-xuhui-kit';

// Close-up cars in static bays need real wheel arches and panel reveals.
// They are merged by paint alongside the rest of the parcel, independent
// of the instanced low-detail traffic on Longteng Avenue.
const tyres='tyres',glass='windscreen';
function wheel(p:Plot,f:Facade,sign:number,z:number,h:number,s:number){
  const at=(d:number,r:number,j:number)=>f.at(s*sign*d,h+s*(.324+r*Math.cos(sign*j*tau/12)),(z+r*Math.sin(sign*j*tau/12))*s);
  p.taper(tyres,at(.676,0,0),at(.913,0,0),.645*s,.645*s,12);
  for(let j=0;j<12;j++){
    p.quad(tyres,at(.914,.217,j),at(.914,.323,j),at(.914,.323,j+1),at(.914,.217,j+1));
    p.tri('liner',at(.918,0,0),at(.914,.219,j),at(.914,.219,j+1));
    if(j%2===0){
      // A shallow six-spoke rim over the dark brake disc.
      p.quad('silver',at(.932,.049,j-.121),at(.921,.212,j+.074),
        at(.921,.212,j+.564),at(.932,.049,j+.874));
      p.tri('steel',at(.941,0,0),at(.935,.073,j),at(.935,.073,j+2));
    }
  }
}

function car(p:Plot,x:number,z:number,h:number,a:number,coat:string,estate:boolean) {
  const f=facade(p,x,z,a),s=.929+p.random()*.047,top=estate?1.595:1.406+p.random()*.072;
  const at=(u:number,v:number,q:number)=>f.at(u*s,h+v*s,q*s);
  const bar=(k:string,u:Vec3,v:Vec3,w=.045)=>p.beam(k,at(...u),at(...v),w);
  const box=(k:string,u:number,v:number,q:number,w:number,d:number,l:number)=>f.box(k,u*s,h+v*s,q*s,w*s,d*s,l*s);
  const stations=[-2.317,-2.216,-1.99,-1.817,-1.778,-1.681,-1.553,-1.404,-1.256,-1.125,-1.037,-1.002,
    -.685,-.22,.224,.636,1.002,1.037,1.125,1.256,1.404,1.553,1.681,1.778,1.817,1.99,2.201,2.317];
  const width=(q:number)=>.911-.029*Math.cos(1.96*q)-.173*clamp((Math.abs(q)-2.04)/.281);
  const arch=(q:number)=>{
    const d=Math.abs(Math.abs(q)-1.404);
    return d<.382?.321+Math.sqrt(.382**2-d*d):.226;
  };
  const bonnet=(q:number)=>.954-.041*q-.162*clamp((q-1.733)/.584)-.1*clamp((-q-1.983)/.334);
  for(const d of [-1,1]){
    p.patch(coat,stations.length-1,3,(u,v)=>{
      const pos=stations[Math.round(u*(stations.length-1))],w=width(pos),b=arch(pos),e=bonnet(pos);
      const i=Math.round((d>0?1-v:v)*3);
      return at(d*(w-[.054,0,.012,.098][i]),[b,mix(b,e,.422),e-.077,e][i],pos);
    });
    for(const q of [-1.404,1.404])wheel(p,f,d,q,h,s);
    bar('liner',[d*.883,.218,-1.011],[d*.883,.218,1.011],.079);
    bar('zinc',[d*.847,.962,-1.312],[d*.853,.836,1.146],.032);
    box('zinc',d*.891,.803,-.876,.051,.046,.181);
    box('zinc',d*.889,.771,.061,.052,.047,.185);
    box(coat,d*.947,1.019,.771,.183,.109,.229);
    box(glass,d*.951,1.015,.648,.144,.09,.024);
    box('liner',d*.926,.652,-.095,.013,.579,.018);
    // Headlamps and rear lenses wrap the corners into the fenders.
    for(const side of [-1,1]){
      const k=side===1?'chalk':'signal',b=side===1?.596:.736;
      box(k,d*.547,b,side*2.32,.327,.121,.054);
      bar(k,[d*.67,b,side*2.304],[d*.851,b+.066,side*2.099],.099);
    }
  }
  p.patch(coat,stations.length-1,2,(u,v)=>{
    const q=stations[Math.round(u*(stations.length-1))];
    return at((2*v-1)*(width(q)-.098),bonnet(q)+(v===.5?.031:0),q);
  });
  for(const side of [-1,1]){
    const q=2.317*side;
    box(coat,0,(bonnet(q)+.233)*.5,q-.038*side,1.36,bonnet(q)-.223,.091);
    box('liner',0,.302,2.298*side,1.386,.109,.083);
    box('ink',0,.537,2.332*side,.644,.177,.053);
    box('blue',0,.499,2.367*side,.378,.109,.031);
  }
  // The estate has a longer roof, a more upright tail and roof rails.
  const back=estate?-1.819:-1.584,rear=estate?-1.568:-.972,front=.413;
  const low=(d:number,fore:boolean):Vec3=>[d*.809,fore?.881:.999,fore?1.119:back];
  const up=(d:number,fore:boolean):Vec3=>[d*.663,top,fore?front:rear];
  const w=(u:Vec3)=>at(...u);
  p.quad(glass,w(low(-1,true)),w(low(1,true)),w(up(1,true)),w(up(-1,true)));
  p.quad(glass,w(low(1,false)),w(low(-1,false)),w(up(-1,false)),w(up(1,false)));
  for(const d of [-1,1]){
    p.quad(glass,w(low(d,d>0)),w(low(d,d<0)),w(up(d,d<0)),w(up(d,d>0)));
    bar(coat,low(d,true),up(d,true),.093);
    bar(coat,low(d,false),up(d,false),.139);
    bar('liner',[d*.824,.921,-.198],[d*.671,top,-.302],.088);
    bar(coat,up(d,true),up(d,false),.083);
    if(estate)bar('liner',[d*.54,top+.062,front],[d*.54,top+.062,rear],.056);
  }
  box(coat,0,top,(front+rear)*.5,1.364,.071,front-rear+.083);
  if(estate)box(glass,0,top+.045,-.384,1.012,.028,1.084);
}

function shuttle(p:Plot,u:number,v:number){
  const f=facade(p,...ap(u,v),heading),{box,beam}=f;
  const ground=y+.013;
  box('liner',0,ground+.349,0,1.286,.258,3.798);
  box('gold',0,ground+.604,0,1.345,.366,3.914);
  box('chalk',0,ground+1.99,0,1.379,.117,3.942);
  box('silver',0,ground+1.934,0,1.421,.093,4.071);
  for(const i of [-1,0,1]){
    const z=i*.992-.117;
    box('limestone',0,ground+.846,z,1.13,.159,.519);
    box('ink',0,ground+.765,z,1.134,.104,.557);
    box('limestone',0,ground+1.114,z-.245,1.128,.444,.15);
    for(const dir of [-1,1]) {
      const x=dir*.568;
      beam('ink',[x,ground+.924,z-.233],[x,ground+1.14,z+.223],.028,6);
      box('ink',dir*.669,ground+1.333,z-.317,.061,1.21,.062);
    }
  }
  for(const d of [-1,1]){
    box('ink',d*.61,ground+1.359,1.318,.078,1.195,.081);
    box('rail',0,ground+1.351,d*1.563,1.247,.958,.041);
    box('liner',0,ground+.49,d*1.993,1.401,.105,.127);
    for(const j of [-1,1]){
      wheel(p,f,d,j*1.695,ground,.779);
      box('chalk',d*.497,ground+.623,j*1.967,.216,.119,.057);
    }
  }
}

// A red service vehicle occupies the northern hardstand in the SFAP
// photo. The cab, shutters and roof rack are generic exterior details.
function tender(p:Plot){
  const base=y+.052;
  const f=facade(p,...ap(40.297,30.124),heading+right);
  const box=(k:string,x:number,h:number,z:number,w:number,d:number,l:number)=>f.box(k,x,base+h,z,w,d,l);
  const bar=(k:string,a:Vec3,b:Vec3,w:number)=>f.beam(k,[a[0],base+a[1],a[2]],[b[0],base+b[1],b[2]],w);
  const red='signal';
  box(tyres,0,.571,0,1.914,.423,8.503);
  box(red,0,1.822,-1.432,2.414,1.838,5.783);
  box(red,0,1.869,2.931,2.424,1.855,2.773);
  box('chalk',0,2.841,2.93,2.437,.127,2.816);
  box(glass,0,2.14,4.316,2.25,1.051,.069);
  box('liner',0,1.161,4.337,1.403,.793,.068);
  for(let i=0;i<5;i++)box('steel',0,.921+i*.123,4.385,1.311,.039,.076);
  box('ink',0,.647,4.308,2.442,.234,.24);
  box('zinc',0,.541,-4.344,2.476,.167,.202);
  box('liner',0,.492,-4.012,1.961,.381,.821);
  for(const axle of [-3.076,-1.853,3.271])bar('ink',[-1.152,.439,axle],[1.152,.439,axle],.269);
  box('blue',0,.716,4.458,.521,.162,.038);
  box('slate',0,2.947,3.581,1.937,.091,.366);
  box('silver',0,3.066,3.581,.712,.153,.318);
  box('zinc',0,2.796,-1.479,2.485,.118,5.916);
  box('liner',0,1.912,-4.329,1.63,1.517,.072);
  for(let j=0;j<10;j++)box('zinc',0,1.291+j*.143,-4.384,1.512,.128,.054);
  for(const d of [-1,1]) {
    for(const axle of [-3.076,-1.853,3.271]){
      wheel(p,f,d,axle/1.357,base,1.357);
      box('ink',d*1.098,.928,axle,.328,.091,1.126);
    }
    box('silver',d*1.065,.633,.793,.321,.117,3.597);
    box(red,d*1.074,.804,.773,.309,.327,3.528);
    box('chalk',d*1.206,1.144,2.943,.061,.158,2.617);
    box(glass,d*1.213,2.154,3.472,.048,.988,1.287);
    box(glass,d*1.213,2.174,2.157,.048,.913,.931);
    box('ink',d*1.225,1.695,2.722,.042,1.489,.041);
    box('steel',d*1.237,1.574,2.999,.052,.068,.213);
    box('steel',d*1.237,1.574,1.819,.052,.068,.213);
    bar('ink',[d*1.184,2.511,4.19],[d*1.448,2.427,4.43],.051);
    box('liner',d*1.463,2.225,4.417,.24,.48,.141);
    box('silver',d*1.463,2.229,4.341,.208,.418,.019);
    box('chalk',d*.954,1.124,4.356,.353,.217,.109);
    box('gold',d*1.143,1.194,4.337,.072,.094,.114);
    box('silver',d*.948,.667,4.437,.264,.066,.024);
    box('steel',d*1.219,.577,2.191,.218,.063,.698);
    box('ink',d*1.206,.786,2.191,.163,.062,.618);
    box(red,d*.672,3.06,3.584,.587,.169,.321);
    box('ink',d*.916,1.022,-4.348,.384,.276,.097);
    box(red,d*.893,1.037,-4.416,.301,.158,.048);
    bar('liner',[d*1.078,1.666,4.388],[d*.174,1.815,4.383],.023);
    for(let j=0;j<3;j++){
      const z=-3.339+1.895*j;
      box('liner',d*1.212,1.976,z,.057,1.406,1.716);
      for(let i=0;i<9;i++)box('zinc',d*1.254,1.392+.141*i,z,.044,.133,1.663);
      box('steel',d*1.287,1.421,z,.039,.066,.536);
    }
    box('chalk',d*1.217,1.113,-1.44,.044,.129,5.774);
    box(red,d*1.139,2.966,-1.441,.117,.314,5.838);
    box('liner',d*.224,2.946,-1.447,.068,.111,5.158);
  }
  for(let i=0;i<14;i++)box('silver',0,2.964,-3.818+.354*i,.485,.051,.061);
}

export function parkedCars(p:Plot){
  p.paint(tyres,0x181c1d,.11,.883,.006);
  p.paint(glass,0x354d5d,.377,.192,.017);
  p.paint('blue',0x36567b,.493,.265,.016);
  p.paint('pearl',0xd7d5d1,.288,.33,.009);
  p.paint('black',0x293136,.444,.277,.01);
  const coats=['steel','pearl','black','blue','slate'];
  for(const [i,index] of [[0,1],[1,2],[3,1],[4,0],[5,2],[6,3],[8,0],[9,2],[10,1]]){
    car(p,...towerPoint(-4.192+i*2.176,21.917),y+.036,towerAngle+(i%4?Math.PI:0),coats[index],i%3===0);
  }
  for(const [u,v,k] of [[1.713,16.92,0],[7.591,16.91,2],[14.404,16.738,1],[-3.67,-11.013,4]]){
    car(p,...towerPoint(u,v),y+.036,right+towerAngle,coats[k],k===0);
  }
  for(const [d,i,index] of [[-1,2,1],[-1,3,3],[-1,5,0],[-1,8,2],[-1,11,0],
    [1,0,2],[1,3,0],[1,4,1],[1,6,4],[1,7,3],[1,11,1]]){
    const pos=court(.091+(i+.5)*stallWidth,d*(5.081+p.random()*.169));
    car(p,...pos,y+.009,courtAngle+(d>0?Math.PI:0)+(i%4===1?Math.PI:0),coats[index],i%5===0);
  }
  for(const [d,i,c] of [[-1,1,1],[-1,4,2],[1,3,0]]){
    car(p,...ap(-98.396+(i+.5)*2.715,108.806+d*5.275),y+.006,heading+(d>0?Math.PI:0),coats[c],true);
  }
  shuttle(p,-34.17,126.821);
  shuttle(p,-34.089,132.341);
  tender(p);
}

