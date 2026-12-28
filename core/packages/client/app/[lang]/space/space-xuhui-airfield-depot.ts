import type { Plan } from './space-shanghai-block';
import { ap, apronEnd, heading, mapApron } from './space-xuhui-airfield-apron';
import { facade, numberPlate, warningPlacard, wayfindingSign } from './space-xuhui-elements';
import { arc, ring } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { between, mix, plaza as y, right } from './space-xuhui-survey';
import signs from './space-shanghai-inscriptions.json';

const lane=y+.006;
const paint=lane+.022;
const concrete='service';
const path=(p:Plot,pts:Plan,k='chalk',w=.102)=>p.strip(k,mapApron(pts),paint,w);
const round=(x:number,z:number,r:number,a:number,b:number,n=11)=>arc(x,z,r,a,b,n);
function road(p:Plot){
  p.surface(concrete,'asphalt',0x505559,.053,.862,.002);
  p.slab(concrete,mapApron([[-77.67,-24.11],[-33.6,-24.06],[-32.69,22.267],
    ...round(-27.181,22.267,5.509,Math.PI,.5*Math.PI).slice(1),
    [-25.671,27.776],[-27.18,164.781],[-28.789,170.328],[-79.713,169.973],
    ...round(-79.713,161.879,8.094,right,Math.PI).slice(1),[-87.482,128.665],
    ...round(-94.633,128.665,7.151,0,-right).slice(1),
    // West forecourt follows the garden grid, not the axis of the stands.
    [-103.288,121.514],[-107.45,92.43],[-110.1,92.15],[-131.45,94.66],[-134.26,72.75],
    [-111.15,69.82],[-112.69,56.06],[-79.3,51.48],[-77.812,44.718],
  ]),y-.129,lane);

  // Raised grass island next to the service lanes, clipped around the
  // return loop. Former event lettering on the turf is deliberately omitted.
  const aisle:Plan=[
    ...round(-63.19,40.012,4.11,Math.PI,3*right),
    ...round(-43.413,40.012,4.11,-right,0),[-39.303,148.047],
    ...round(-45.427,148.047,6.124,0,right).slice(1),[-62.908,154.171],
    ...round(-62.908,148.727,5.444,right,Math.PI).slice(1),[-68.352,126.893],
    ...round(-62.289,126.893,6.063,Math.PI,3*right).slice(1),
    ...round(-62.289,107.737,13.093,right,-right,31).slice(1),
    [-67.263,94.644],
  ];
  const center:Plan=[...round(-62.226,107.73,7.49,-right,right,23),
    ...round(-65.499,111.568,3.652,right,Math.PI),[-69.151,103.882],
    ...round(-65.499,103.882,3.652,Math.PI,3*right).slice(1)];
  for(const island of [aisle,center]){
    const plan=mapApron(island);
    p.slab('turf',plan,lane+.004,lane+.109);
    p.line('lip',plan,lane+.096,.169,.16,true);
  }
  // Lane dividers and zebra crossing, including the short northern spur.
  path(p,[[-37.211,34.452],[-37.211,154.954],[-29.264,154.954],[-29.264,34.452],[-37.211,34.452]]);
  path(p,[[-67.471,27.244],[-75.763,27.244],[-75.763,-21.139]]);
  path(p,[[-68.57,157.013],[-48.981,157.013],[-48.981,163.572],[-68.57,163.572],[-68.57,157.013]]);
  path(p,round(-62.289,107.737,10.553,right,-right,27),'gold',.137);
  for(const u of [-33.384,-72.062]){
    for(let j=0;j<20;j++){
      const a=38.831+j*5.852;
      if(u<-60&&(j===10||j===11||j===12))continue;
      path(p,[[u,a],[u,a+2.051]]);
    }
  }
  for(const x of [-77.324,-38.186]){
    for(let i=0;i<12;i++){
      const u=x+i*.76;
      path(p,[[u,31.206],[u,34.195]],'chalk',.328);
    }
  }
  const arrows=[
    [-35.097,40.015,Math.PI],[-31.499,146.684,0],[-73.751,45.17,0],[-73.754,88.961,0],
    [-70.552,75.21,Math.PI],[-31.439,86.921,0],
  ];
  for(const [u,v,t] of arrows){
    const dir=Math.cos(t);
    path(p,[[u,v-dir*1.686],[u,v+dir*1.338]],'chalk',.191);
    path(p,[[u-.61,v+dir*.41],[u,v+dir*1.462],[u+.61,v+dir*.41]],'chalk',.164);
  }
  // Wheel stops, access aisles and the open south bays.
  for(let i=0;i<=6;i++){
    for(const d of [-1,1]){
      const v=108.806+d*7.817,u=-98.396+i*2.715;
      path(p,[[u,v],[u,v-d*4.863]]);
      if(i<6){
        const [x,z]=ap(u+1.349,v-d*.294);
        p.box('liner',x,lane+.077,z,1.386,.154,.194,heading);
      }
    }
  }
  path(p,[[-98.396,100.989],[-82.106,100.989]]);
  path(p,[[-98.396,116.623],[-82.106,116.623]]);
  for(let i=0;i<6;i++){
    const [u,v]=ap(-108.642,57.413+i*5.99);
    p.box('steel',u,lane+.011,v,.491,.031,.401,heading);
  }
  // Shallow open channel between the public paving and service surface.
  p.strip('liner',[[-5.438,-132.688],[-5.438,-110.717]],paint,.19);
  for(let i=0;i<34;i++)p.box('zinc',-5.438,paint+.006,-132.422+i*.646,.179,.017,.057);
  p.strip(concrete,mapApron([[-34.48,-14.121],[-25.986,-14.121]]),lane-.005,6.805);
  p.strip(concrete,mapApron([[-27.738,-14.121],[-2.341,-14.121],[-2.341,.385]]),lane+.003,6.812);
  path(p,[[-26.617,-17.171],[.683,-17.171],[.683,-.083]]);
  path(p,[[-26.617,-11.159],[-5.311,-11.159],[-5.311,-.091]]);
}

function loadingBays(p:Plot){
  // The membrane hall opens at both gables. Run level hardstand to the
  // turning loop and the northern crossing, without covering the grass verge.
  const level=lane+.201;
  const line=(pts:Plan,w:number,k='gold')=>p.strip(k,mapApron(pts),level+.012,w);
  const north:Plan=[[-61.664,44.415],[-61.664,36.486],[-63.127,34.538],[-43.353,34.538],[-44.788,36.487],[-44.788,44.415]];
  const south:Plan=[[-61.664,87.848],[-44.788,87.848],[-44.788,93.711],[-48.948,94.989],[-61.672,95.341],[-68.938,95.369],[-68.938,90.27],[-61.664,90.27]];
  for(const plan of [north,south])p.slab('precast',mapApron(plan),lane-.039,level);
  line([[-61.168,42.721],[-61.168,35.279],[-45.339,35.279],[-45.339,42.721]],.099);
  line([[-61.17,89.599],[-61.17,90.75],[-68.765,90.75]],.102);
  line([[-45.339,89.584],[-45.339,93.394],[-49.113,94.461],[-68.738,94.86]],.102);
  const ramp=(x0:number,z0:number,h0:number,x1:number,z1:number,h1:number)=>{
    p.quad('precast',ap3(x0,h0,z0),ap3(x1,h0,z0),ap3(x1,h1,z1),ap3(x0,h1,z1));
  };
  // From the door threshold to the hardstand, then down to the road.
  ramp(-61.57,44.103,y+.326,-44.869,42.708,level+.008);
  ramp(-44.869,88.117,y+.326,-61.57,89.628,level+.008);
  ramp(-63.121,34.553,level+.011,-43.363,33.06,lane+.012);
  p.quad('precast',ap3(-68.935,level+.007,90.27),ap3(-70.407,lane+.013,90.27),
    ap3(-70.407,lane+.013,95.369),ap3(-68.935,level+.007,95.369));
  for(const end of [42.537,89.775]){
    line([[-61.54,end],[-44.918,end]],.149,'liner');
    for(let i=0;i<26;i++)line([[-61.374+i*.648,end-.07],[-61.374+i*.648,end+.067]],.042,'zinc');
    for(const side of [-1,1])for(let j=0;j<2;j++) {
      const [u,v]=ap(-53.229+side*7.351,end+(end>60?1:-1)*(.459+.72*j));
      p.box('liner',u,level+.031,v,.36,.066,.356,heading);
      p.lathe('signal',u,v,[[.153,level+.062],[.099,level+.318]],8);
      p.lathe('chalk',u,v,[[.099,level+.318],[.066,level+.457]],8);
      p.lathe('signal',u,v,[[.066,level+.457],[.034,level+.608],[.019,level+.608]],8);
    }
    const [plateX,plateZ]=ap(-69.2,end-.91);
    numberPlate(p,plateX,plateZ,level+.036,heading,end<60?'A1':'A2',.72,.54);
  }
}

function ap3(u:number,h:number,v:number):[number,number,number]{
  const [x,z]=ap(u,v);
  return [x,h,z];
}

function hangar(p:Plot){
  // Temporary white membrane building visible behind the apron in the
  // 2025 exterior views. The ridge and bay count are proportion estimates.
  p.surface('canopy','lid',0xe7e5dc,.082,.78,.037);
  const [x,z]=ap(-53.229,66.144);
  const f=facade(p,x,z,heading),{box,beam,at}=f;
  const half=11.869,length=43.681,eave=5.857,ridge=9.171;
  const roof=(s:number,u:number,v:number)=>at(s*u*half,mix(ridge,eave,u)-.062*Math.sin(u*Math.PI),v);
  box('precast',0,y+.128,0,24.25,.363,length+.608);
  for(const d of [-1,1]){
    const wall=facade(p,...ap(-53.229+d*half,66.144),heading-d*right);
    const end=facade(p,...ap(-53.229,66.144+d*length*.5),heading+(d<0?Math.PI:0));
    box('canopy',0,2.913,d*length*.5,half*2,5.916,.114);
    p.tri('canopy',at(-d*half,eave,d*(length*.5+.051)),at(d*half,eave,d*(length*.5+.051)),at(0,ridge,d*(length*.5+.051)));
    for(let j=0;j<=8;j++){
      const u=(j-4)*2.879,top=mix(ridge,eave,Math.abs(u)/half);
      end.box('zinc',u,(top-.02)*.5,.079,.069,top,.08);
    }
    end.box('steel',0,eave,.176,2*half+.304,.159,.183);
    end.box('slate',0,2.686,.112,15.43,5.424,.082);
    for(let j=0;j<17;j++){
      end.box('chalk',-7.178+j*.899,2.68,.178,.887,5.311,.079);
      end.box('zinc',-7.609+j*.899,2.657,.241,.033,5.302,.043);
    }
    end.box('steel',0,5.439,.283,15.913,.127,.203);
    for(const s of [-1,1]) {
      end.box('signal',s*7.801,2.736,.286,.098,.174,.137);
      end.box('liner',s*7.788,1.157,.219,.183,.321,.131);
      end.box('amber',s*7.788,1.232,.298,.088,.061,.052);
      end.box('steel',s*.137,1.218,.282,.065,.788,.081);
      end.box('steel',s*4.925,5.707,.358,2.29,.168,.367);
      end.box('light',s*4.925,5.619,.381,2.149,.038,.237);
    }
    end.box('slate',0,.283,.24,15.071,.071,.061);
    for(const v of [-length*.5,length*.5]){
      beam('zinc',[0,ridge,v],[d*half,eave,v],.124);
    }
    // Individual bays sag slightly between their structural ribs.
    for(let j=0;j<10;j++){
      const z0=(j/10-.5)*length,z1=z0+length*.1;
      p.patch('canopy',5,4,(u,v)=>{
        const t=d===1?1-v:v;
        const [x1,h1,z2]=roof(d,u,mix(z0,z1,t));
        return [x1,h1-.118*Math.sin(t*Math.PI)*Math.sin(u*Math.PI),z2];
      });
      beam('chalk',[0,ridge+.023,z0],[d*half,eave+.031,z0],.089);
      const u=(z0+z1)*.5;
      if(j===1||j===8) {
        wall.box('canopy',u,5.123,0,z1-z0,1.439,.154);
        wall.box('liner',u,2.196,-.048,z1-z0,4.432,.113);
        for(const s of [-1,1]){
          wall.box('pane',u+s*1.057,2.19,.018,2.012,4.31,.089);
          wall.box('silver',u+s*.123,1.306,.14,.046,.792,.076);
        }
        for(const a of [0,1.071,2.021,3.181,4.364])wall.box('chalk',u,a,.078,z1-z0,.068,.071);
        for(const a of [-1,0,1])wall.box('chalk',u+a*2.117,2.19,.08,.081,4.391,.072);
        wall.box('light',u,4.584,.146,2.567,.09,.08);
        wall.box('precast',u,lane+.142,1.214,4.233,.098,2.231);
        wall.box('slate',u,lane+.194,.567,2.417,.018,.782);
        for(const r of [-1,1])wall.box('zinc',u+r*1.792,lane+.221,.867,.108,.079,1.456);
      } else {
        wall.box('canopy',u,2.912,-.032,z1-z0-.013,5.948,.124);
        for(let s=-4;s<=4;s++)wall.box('chalk',u+s*.446,2.913,.044,.013,5.79,.028);
      }
      wall.box('zinc',z0,2.89,.062,.095,5.989,.126);
    }
    wall.box('steel',0,eave,.163,length+.182,.192,.217);
    wall.box('slate',0,.084,.153,length-.12,.184,.137);
    for(const post of [-21.554,-8.729,8.729,21.554]){
      wall.pole('steel',post,.223,lane+.31,eave,.094,7);
      for(let i=0;i<4;i++)wall.box('zinc',post,.573+i*1.497,.178,.124,.042,.234);
      wall.beam('steel',[post,.086,.223],[post,lane+.176,.598],.107,7);
      wall.box('liner',post,lane+.186,.664,.479,.058,.371);
    }
  }
  beam('zinc',[0,ridge,-length*.5],[0,ridge,length*.5],.154,7);
  // Set the service units along the side wall, leaving both rolling
  // doors and the four smaller glazed entries clear.
  for(const v of [58.214,66.144,74.074]){
    const unit=facade(p,...ap(-66.113,v),heading+right);
    unit.box('precast',0,lane+.121,0,3.126,.175,1.665);
    unit.box('zinc',0,y+.883,0,2.791,1.389,1.331);
    unit.box('liner',0,y+.854,.682,2.473,1.179,.056);
    for(let i=0;i<11;i++)unit.box('steel',0,y+.381+i*.096,.727,2.374,.043,.046);
    for(const d of [-1,1]){
      unit.box('slate',d*.643,y+1.573,0,1.169,.041,1.086);
      unit.box('zinc',d*.643,y+1.61,0,.044,.057,1.068);
      unit.box('zinc',d*.643,y+1.614,0,1.154,.057,.053);
      unit.beam('liner',[d*1.367,.706,0],[d*1.623,.706,0],.086,6);
      unit.beam('zinc',[d*1.623,.706,0],[d*1.624,.793,-1.066],.079,6);
    }
  }
}

// Light, open grid around the grass circle north of the service island.
// It is a landscape feature here. No permanent event sign on the tarmac.
function cage(p:Plot) {
  const [x,z]=ap(-54.188,5.624);
  const f=facade(p,x,z,heading);
  const rim=ring(x,z,14.308,58);
  p.slab('turf',rim,lane+.015,lane+.079);
  p.line('lip',rim,lane+.095,.093,.092,true);
  p.lathe('granite-pavers',x,z,[[13.559,y+.154],[10.833,y+.154]],56);
  p.lathe('verge',x,z,[[10.774,y+.17],[1.976,y+.17]],48);
  p.slab('precast',ring(x,z,2.057,32),lane+.159,lane+.212);
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      f.pole('steel',s*10.238,t*10.237,lane+.09,6.676,.119,8);
      f.box('liner',s*10.238,lane+.212,t*10.237,.425,.294,.426);
      f.beam('steel',[s*10.238,6.674,t*10.237],[s*10.238,5.798,0],.048);
      f.beam('steel',[s*10.238,6.674,t*10.237],[0,5.798,t*10.237],.048);
    }
    for(let i=0;i<=19;i++){
      const u=mix(-10.214,10.214,i/19);
      const h=5.798+.87*(u/10.218)**2;
      f.beam('zinc',[10.218*s,lane+.096,u],[10.218*s,h,u],.014);
      f.beam('zinc',[u,lane+.098,10.218*s],[u,h,10.218*s],.014);
      if(s===1)f.beam('steel',[u,h,-10.218],[u,h,10.218],.023);
    }
    for(let i=1;i<=8;i++){
      const h=i*.66;
      f.beam('zinc',[10.238*s,h,-10.218],[10.238*s,h,10.218],.021);
      f.beam('zinc',[-10.224,h,10.238*s],[10.224,h,10.238*s],.021);
    }
  }
}

// Spans use the actual segment lengths to avoid duplicate posts at bends.
export function airFence(p:Plot,plan:Plan,bottom:number,height=1.798) {
  let first=true;
  for(let k=1;k<plan.length;k++){
    const a=plan[k-1],b=plan[k],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const n=Math.max(1,Math.ceil(length/3.37));
    for(let j=first?0:1;j<=n;j++) {
      const [x,z]=between(a,b,j/n);
      p.pole('fence',x,z,bottom,bottom+height+.197,.083,5);
      p.box('seam',x,bottom+.065,z,.214,.134,.217);
    }
    for(let j=0;j<6;j++){
      const h=bottom+.163+(height-.086)*j/5;
      p.beam('fence',[a[0],h,a[1]],[b[0],h,b[1]],j===0||j===5?.041:.018);
    }
    for(let j=1;j<n*7;j++){
      if(j%7===0)continue;
      const [x,z]=between(a,b,j/(n*7));
      p.pole('fence',x,z,bottom+.163,bottom+height+.079,.016,4);
    }
    first=false;
  }
}

function serviceShelter(p:Plot) {
  // Small rectangular, white-roofed structure directly north of the net.
  const f=facade(p,...ap(-54.182,-19.082),heading);
  const base=lane+.144;
  f.box('precast',0,lane+.041,0,16.874,.204,5.897);
  f.box('canopy',0,base+1.449,0,16.031,2.934,5.291);
  f.box('zinc',0,base+2.984,0,16.519,.152,5.664);
  f.box('chalk',0,base+3.064,0,16.473,.068,5.633);
  for(let i=0;i<=21;i++)f.box('zinc',-7.954+.758*i,base+3.112,0,.045,.042,5.614);
  for(const d of [-1,1]){
    f.box('slate',d*6.298,base+1.151,2.672,1.973,2.291,.072);
    f.box('liner',d*6.298,base+1.841,2.713,1.414,.307,.036);
    f.box('silver',d*5.588,base+1.067,2.751,.046,.201,.061);
    f.box('light',d*6.298,base+2.503,2.736,1.651,.062,.134);
    f.box('liner',d*2.483,base+1.454,2.687,4.428,1.415,.067);
    for(let i=0;i<=8;i++)f.box('zinc',d*2.483,base+.791+i*.162,2.765,4.45,.079,.132);
    for(const v of [-2.611,2.611])f.box('steel',d*8.023,base+1.455,v,.096,2.966,.109);
  }
  const [x,z]=ap(-54.182,-19.082);
  wayfindingSign(p,x,z,base+1.98,heading+right,
    signs.xuhuiServiceExit,signs.xuhuiServiceExitEn,3.92,.91);
}

function gate(p:Plot) {
  p.paint('fence',0x2f5548,.261,.618,.009);
  airFence(p,mapApron([[-25.815,-3.193],[-26.098,24.217]]),lane);
  airFence(p,mapApron([[-26.353,34.828],[-28.209,161.244]]),lane);
  airFence(p,mapApron([[-28.739,166.891],[-28.772,172.749],[-19.71,170.44],[-15,168.906],
    [-11.35,apronEnd+.771],[-2.318,apronEnd+.771],[5.559,172.043],[24.102,172.746]]),lane);
  const [x,z]=ap(-26.292,29.516);
  const {box,beam}=facade(p,x,z,heading+right);
  for(const d of [-1,1]){
    box('fence',d*5.19,.927,.013,.383,2.551,.317);
    box('steel',d*5.19,2.241,.019,.414,.118,.319);
    box('fence',d*2.569,.783,.04,5.107,1.877,.071);
    for(let i=0;i<4;i++)box('liner',d*(.046+i*1.632),.787,.086,.047,1.897,.049);
    box('chalk',d*2.642,1.07,.086,.672,.496,.058);
    box('signal',d*2.643,1.117,.121,.521,.217,.017);
    beam('steel',[d*4.667,.092,.917],[d*.361,.163,.939],.071,6);
    for(let i=0;i<9;i++)box(i%2?'chalk':'signal',d*(.526+i*.482),.91,.918,.48,.137,.126);
    box('slate',d*4.916,.271,.919,.384,1.228,.388);
    box('amber',d*4.921,.936,.908,.296,.114,.27);
  }
  const [boardX,boardZ]=ap(-22.36,29.36);
  warningPlacard(p,boardX,boardZ,lane+.08,heading+right,
    signs.xuhuiNoEntry,signs.xuhuiNoEntryEn,3.48,.82);
}
export function airDepot(p:Plot){
  road(p);
  loadingBays(p);
  hangar(p);
  cage(p);
  serviceShelter(p);
  gate(p);
}

