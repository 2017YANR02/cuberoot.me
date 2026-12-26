import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { facade, type Facade } from './space-xuhui-elements';
import { offset, tau } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { between, heading, mix, plaza, right } from './space-xuhui-survey';

// Gate M's rebuilt north blocks now consist of a podium and several
// detached upper volumes. This grid fits the surviving column lines, not
// the rounded perimeter of the earlier shells on the cadastral drawing.
export const axis=.11;
export const gate=(x:number,z:number)=>offset(191.95,303.93,axis,x,z);
export const gallery=5.23,terrace=10.471;
type Facing='jade'|'porphyry'|'screen'|'panel'|'limewash'|'porcelain';
type Bay={front:Facing;side?:Facing;top?:Facing;rear?:Facing;glass?:boolean};
export type Block={
  x:number;z:number;w:number;d:number;
  second:Bay;third?:Bay;roof:number;
  shop?:[side:number,title:string];number?:number;deck?:boolean;
};

export function stone(p:Plot){
  p.surface('jade','gate',0x476964,.113,.355,.057);
  p.surface('porphyry','gate',0xb66a53,.06,.574,.074);
  p.surface('screen','gate',0xd4d1c7,.084,.65,.058);
  p.surface('porcelain','aluminium',0xe3e2db,.28,.44,.083);
  p.surface('limewash','concrete',0xc2bdb2,.12,.628,.065);
  p.surface('store','gate',0x354753,.351,.231,.131);
  p.paint('pane-light',0xc79e5e,.137,.322,1.681);
  p.paint('chestnut',0x674737,.23,.569,.351);
  p.paint('plant-room',0x315c4b,.107,.618,.029);
  p.paint('linen-tag',0xeee2c8,.061,.591,.297);
}

export function screenRail(p:Plot,a:Point,b:Point,y:number,h=1.19){
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.568);
  const glass=(k:number,z:number):Vec3=>{
    const [x,v]=between(a,b,k);
    return [x,y+z,v];
  };
  p.quad('rail',glass(0,.045),glass(1,.045),glass(1,h),glass(0,h));
  p.stick('liner',a,b,y+.041,.086,.117);
  p.stick('zinc',a,b,y+h,.063,.078);
  if(y>4.7)p.stick('honey',a,b,y+h-.045,.021,.069);
  const r=heading(a,b);
  for(let j=0;j<=n;j++){
    const [x,v]=between(a,b,(j+.054)/(n+.108));
    p.box('steel',x,y+h*.5,v,.045,h,.069,r);
  }
}

function corners(x:number,z:number,w:number,d:number,a:number):Point[]{
  return [[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>offset(x,z,a,i*w/2,j*d/2));
}

// Wall order starts on the river elevation then returns around the
// northern end. Positive depth always faces the public street.
function sides(p:Plot,b:Pick<Block,'x'|'z'|'w'|'d'>,splay:number,fn:(f:Facade,side:number,w:number)=>void){
  const {x,z,w,d}=b;
  const pts=corners(...gate(x,z),w+splay,d+splay,axis);
  for(let i=0;i<4;i++){
    const a=pts[i],c=pts[(i+1)%4],theta=heading(a,c);
    fn(facade(p,...between(a,c,.5),theta),i,(i%2?w:d)+splay);
  }
}

function glass(p:Plot,f:Facade,u:number,width:number,bottom:number,top:number,ground=false){
  const {at,box}=f,h=top-bottom,cy=(bottom+top)/2;
  const n=Math.ceil(width/(ground?1.587:1.756)),du=width/n;
  const tile=(k:string,x:number,y:number,w:number,d:number,depth:number)=>
    p.quad(k,at(x-w*.5,y-d*.5,depth),at(x+w*.5,y-d*.5,depth),
      at(x+w*.5,y+d*.5,depth),at(x-w*.5,y+d*.5,depth));
  const edge=u-width/2;
  p.quad(ground?'store':'pane',at(edge,bottom,.041),at(edge+width,bottom,.041),
    at(edge+width,top,.041),at(edge,top,.041));
  for(const j of [bottom+.06,top-.06])box('liner',u,j,.087,width,.115,.093);
  for(let i=0;i<=n;i++){
    const k=edge+du*i;
    box(i===0||i===n?'ink':'liner',k,cy,.073,.056,h,.097);
    if(i===n||!ground)continue;
    if(i===Math.floor(n/2)){
      for(const s of [-1,1]){
        const a=k+du/2+.139*s;
        box('brass',a,bottom+1.33,.19,.039,.817,.047);
        for(const b of [.994,1.671])box('brass',a,bottom+b,.119,.044,.059,.135);
      }
      box('silver',k+du/2,bottom+.087,.104,du-.022,.099,.101);
      box('ink',k+du/2,bottom+2.841,.082,du-.03,.106,.094);
    }else{
      // Window display and pendant lights are contained inside the reveal.
      const j=k+du/2;
      tile('chestnut',j,bottom+.285,du-.129,.441,.139);
      tile('pane-light',j,top-.241,du-.248,.046,.151);
      if(i%3===1)for(const y of [.926,1.278,1.631]){
        tile('brass',j,bottom+y,du-.315,.038,.171);
        for(let k=-1;k<=1;k++){
          const height=.139+p.random()*.106;
          tile(k===1?'honey':'pane-light',j+k*.248,bottom+y+height*.5,.124+p.random()*.085,height,.168);
          tile('linen-tag',j+k*.248,bottom+y+.086,.103,.061,.183);
        }
      }else if(i%4===0){
        // Cylinder pendants and their slim suspension cables.
        const y=top-1.337+p.random()*.613;
        f.pole('liner',j,.156,y,top,.02,4);
        f.pole('pane-light',j,.156,y-.267,y,.286,7);
        tile('honey',j,y-.263,.279,.034,.299);
      }
    }
  }
  if(ground){
    // The transparent outer screen is forward of the display. It picks up
    // the sky at street level without an additional reflection target.
    tile('rail',u,cy,width-.172,h-.216,.378);
    box('chestnut',u,top-.092,.13,width,.182,.166);
    box('honey',u,top-.173,.231,width-.09,.043,.071);
  }
}

export function retail(p:Plot,b:Pick<Block,'x'|'z'|'w'|'d'|'shop'|'number'>){
  const {x,z,w,d,shop}=b;
  const {box}=facade(p,...gate(x,z),axis);
  const reveal=shop?2.744:2.138;
  box('ink',0,(gallery+plaza-.72)/2,0,w-reveal,gallery-plaza-.438,d-reveal);
  box('seam',0,plaza+.084,0,w-reveal+.938,.169,d-reveal+.912);
  box('liner',0,gallery-.836,0,w+.434,.161,d+.434);
  box('jade',0,gallery-.416,0,w+.518,.76,d+.518);
  box('granite-pavers',0,gallery-.048,0,w+.534,.096,d+.534);
  sides(p,b,-reveal,(f,_i,span)=>{
    glass(p,f,0,span-.091,plaza+.091,gallery-.949,true);
    for(const s of [-1,1]){
      f.box('liner',s*(span*.5-.076),plaza+2.29,.176,.127,4.611,.396);
    }
  });
  sides(p,b,-1.37,(f,i,span)=>{
    const n=Math.max(2,Math.round(span/6.116)),du=span/n;
    for(let j=0;j<=n;j++){
      const u=j*du-span*.5;
      f.box(b.number?'jade':'panel',u,plaza+2.32,.143,.29,4.64,.34);
      f.box('liner',u,plaza+.118,.146,.33,.239,.393);
    }
    if(shop?.[0]===i){
      const width=Math.min(span*.56,shop[1].length*.47);
      f.label('light',shop[1],.312,gallery-.427,1.011,width,.413,.071);
      for(const s of [-1,1]){
        f.box('zinc',s*width*.396,gallery-.577,.998,.061,.207,.11);
      }
      const w=.671*span;
      // Projecting fabric canopy, tension rods and a fine white valance.
      const mat=shop[1]==='COFFEE'?'signal':shop[1]==='CAFE'?'jade':'limestone';
      const A=f.at(-w*.5,3.888,.465),B=f.at(-w*.5,3.535,2.127);
      const C=f.at(w*.5,3.535,2.127),D=f.at(w*.5,3.888,.465);
      p.quad(mat,A,B,C,D);
      p.quad(mat,f.at(-w*.5,3.877,.465),f.at(w*.5,3.877,.465),
        f.at(w*.5,3.521,2.127),f.at(-w*.5,3.521,2.127));
      f.box(mat,0,3.443,2.126,w,.203,.034);
      f.box('chalk',0,3.363,2.149,w,.031,.021);
      for(let j=-2;j<=2;j++){
        const u=w*j*.249;
        f.beam('steel',[u,4.227,.971],[u,3.556,2.072],.024,5);
        f.beam('liner',[u,3.856,.119],[u,3.47,2.117],.053);
      }
    }
    if(shop?.[0]===i&&i===0){
      const z=1.01;
      const u=-span*.389;
      // A perpendicular blade sign remains legible down the lane.
      f.box('steel',u,3.571,z,.076,.086,1.419);
      f.box('liner',u,3.086,1.394,.158,.777,.869);
      f.box('brass',u,2.728,1.394,.169,.034,.819);
      for(const sign of [-1,1]){
        const [x,,v]=f.at(u+sign*.092,3.081,1.394);
        p.text('honey','M',x,3.081,v,.478,.398,axis-(i+1+sign)*right,.023);
      }
    }
    if(b.number&&i===2){
      const u=-span/2+1.706;
      f.box('liner',u,plaza+2.503,1.005,.921,.919,.202);
      f.box('ink',u,plaza+2.509,1.113,.865,.853,.042);
      f.label('light',String(b.number),u,plaza+2.52,1.146,.492,.49,.039);
      f.box('silver',u,plaza+2.467,.565,.064,.051,.789);
    }
  });
}

function inset(p:Plot,f:Facade,w:number,low:number,high:number,mat:Facing,u:number,span:number,
    bottom:number,top:number){
  const {at,box}=f;
  const [a,b]=[u-span/2,u+span/2];
  const paint=(lo:number,hi:number,ya:number,yb:number)=>{
    if(hi-lo<.02||yb-ya<.02)return;
    p.quad(mat,at(lo,ya,.312),at(hi,ya,.312),at(hi,yb,.312),at(lo,yb,.312));
  };
  const left=-w/2-.312,end=w/2+.312;
  paint(left,a,low,high);
  paint(b,end,low,high);
  paint(a,b,low,bottom);
  paint(a,b,top,high);
  // The jambs and soffit return to the darker internal window frame.
  const shade=mat==='porphyry'?'chestnut':'liner';
  for(const x of [a,b])box(shade,x,(bottom+top)/2,.172,.057,top-bottom,.296);
  for(const y of [bottom,top])box('ink',u,y,.164,span,.068,.311);
  glass(p,f,u,span-.048,bottom+.026,top-.031);
}

function upper(p:Plot,b:Block,tier:Bay,isTop:boolean){
  const {x,z,w,d,roof}=b;
  const low=isTop?terrace:gallery,high=isTop||!b.third?roof:terrace;
  const hh=high-low;
  const {box}=facade(p,...gate(x,z),axis);
  // Inset second floor, floating third-floor boxes, dark soffit and drip.
  const over=isTop?.54:tier.glass?-1.477:-.217;
  const parapet=b.deck?.128:isTop||!b.third?1.252:.064;
  box('ink',0,(low+high-parapet)/2,0,w+over,hh-parapet,d+over);
  box('liner',0,low+.052,0,w+over+.63,.104,d+over+.63);
  if(!isTop&&b.third)box('liner',0,high-.053,0,w+over+.621,.106,d+over+.621);
  sides(p,b,over,(f,i,span)=>{
    const mat=[tier.front,tier.side,tier.rear,tier.top][i]??tier.front;
    if(tier.glass){
      glass(p,f,0,span-.122,low+.079,high-parapet-.581);
      const h=parapet+.581;
      f.box(mat,0,high-h/2,.227,span+.561,h,.243);
      return;
    }
    const frame=mat==='jade'||mat==='porcelain'?.892:mat==='porphyry'?.637:.751;
    const width=Math.min(span-.943,span*(frame+.062*Math.sin(b.z+2*i)));
    const u=(i%2?-1:1)*Math.min(1.056,(span-width)*.217);
    const bottom=low+(isTop?1.355:.852);
    const top=Math.min(high-parapet-.343,bottom+(isTop?3.42:3.257));
    inset(p,f,span,low,high,mat,u,width,bottom,top);
  });
}

// The roof wells are visible from an elevated camera. Mask the service
// deck with parapets while keeping the condensers and duct banks legible.
function services(p:Plot,b:Block){
  const {x,z,w,d,roof,third,second}=b;
  const f=facade(p,...gate(x,z),axis);
  const over=third?.54:second.glass?-1.477:-.217;
  const y=roof-1.208;
  f.box('plant-room',0,y-.071,0,w+over+.315,.142,d+over+.315);
  const pts=corners(...gate(x,z),w+over+.265,d+over+.265,axis);
  for(let j=0;j<4;j++){
    const a=pts[j],c=pts[(j+1)%4];
    p.stick('precast',a,c,roof-.626,1.218,.261);
    p.stick('zinc',a,c,roof+.017,.066,.391);
  }
  const n=Math.floor((w-4.19)/2.117);
  const v=-d*.259;
  f.box('liner',0,y+.089,v,n*2.128,.19,1.552);
  f.box('zinc',0,y+.694,v+1.206,n*2.128-.527,.468,.482);
  f.box('panel',w*.199,y+.622,d*.197,w*.299,1.239,d*.234);
  f.box('slate',w*.199,y+1.257,d*.197,w*.299+.153,.08,d*.234+.158);
  f.box('zinc',w*.199,y+.589,d*.03,1.34,.552,d*.339);
  for(let j=0;j<n;j++){
    const u=(j+.5-n/2)*2.117;
    f.box('steel',u,y+.613,v,1.817,.869,1.417);
    f.box('liner',u,y+.63,v+.722,1.611,.616,.045);
    f.box('zinc',u,y+.626,v+.934,.322,.296,.461);
    for(const s of [-1,1]){
      const x=u+s*.437;
      f.pole('ink',x,v,y+1.014,y+1.116,.755,9);
      f.pole('steel',x,v,y+1.113,y+1.164,.19,6);
      for(let i=0;i<3;i++)f.box('zinc',x,y+1.136,v,.716,.021,.063,i*tau/6);
    }
  }
  for(let j=0;j<=n;j++)f.box('steel',(j-n/2)*1.784,y+.691,v+1.193,.076,.506,.534);
  // External service louvers, cable trays, return grilles and a short
  // stainless vent arm. Vary their run according to the roof clearance.
  const x0=-w*.29,run=d*(w<18?.284:.467);
  const z0=d*.193;
  f.box('steel',x0,y+.464,z0,1.449,.751,run);
  f.box('steel',x0+w*.179,y+.317,z0,w*.323,.481,1.173);
  f.box('liner',x0,y+.867,z0,1.198,.069,run-.189);
  for(let i=0;i<12;i++){
    f.box('zinc',x0,y+.932,z0+run*(i/12-.458),1.214,.12,.069);
  }
  for(const s of [-1,1]){
    const dz=d*(.287+.054*s);
    f.box('zinc',w*.015,y+.139,dz,w*.551,.177,.318);
    f.pole('steel',w*.079,dz,y+.067,y+1.296,.369);
    f.pole('liner',w*.079,dz,y+1.163,y+1.399,.428);
    f.pole('silver',w*.079,dz,y+1.363,y+1.464,.63);
    f.box('panel',w*.109,y+.441,z0+s*.617,w*.191,.751,.454);
  }
  if(w>16.03){
    f.box('liner',w*.041,y+.698,d*.197,.047,1.006,d*.176);
    for(let i=0;i<8;i++)f.box('steel',w*.036,y+.252+i*.128,d*.197,.133,.063,d*.173);
  }
}

export function shopBlock(p:Plot,b:Block){
  retail(p,b);
  upper(p,b,b.second,false);
  if(b.third)upper(p,b,b.third,true);
  if(!b.deck)services(p,b);
}

export function galleryBridge(p:Plot,A:Point,B:Point,h:number,width:number,green=true,
    sideEntry?:[start:number,end:number]){
  const a=gate(...A),b=gate(...B),angle=heading(a,b),r=width/2;
  const c=between(a,b,.5);
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const {box}=facade(p,...c,angle);
  box('liner',0,h-.678,0,w,.192,width-.165);
  box(green?'jade':'precast',0,h-.379,0,w,.666,width);
  box('granite-pavers',0,h-.061,0,w-.032,.122,width+.049);
  for(const s of [-1,1]){
    const edge=(u:number)=>offset(...a,angle,u,s*(r-.084));
    if(s>0&&sideEntry){
      screenRail(p,edge(.083),edge(sideEntry[0]),h);
      screenRail(p,edge(sideEntry[1]),edge(w-.083),h);
    }else screenRail(p,edge(.083),edge(w-.083),h);
    box('honey',0,h-.778,s*(r-.299),w-.281,.029,.057);
    if(w>8.87){
      const base=offset(...a,angle,w*.44,s*(r-.708));
      p.pole('steel',...base,plaza-.04,h-.691,.365);
    }
  }
}

function cap(p:Plot,k:string,x:number,y:number,z:number,r:number,n=10){
  const point=(i:number):Vec3=>[x+r*Math.sin(tau*i/n),y,z+r*Math.cos(tau*i/n)];
  for(let i=0;i<n;i++)p.tri(k,[x,y,z],point(i),point(i+1));
}

function seat(p:Plot,x:number,y:number,z:number,angle:number){
  const {box,beam,at}=facade(p,x,z,angle);
  box('teak',0,y+.457,0,.479,.072,.446);
  for(const s of [-1,1]){
    beam('liner',[s*.208,y,-.233],[s*.159,y+.862,-.216],.035);
    beam('ink',[s*.191,y,.227],[s*.172,y+.441,.142],.038);
    beam('liner',[s*.175,y+.197,-.21],[s*.184,y+.197,.202],.027);
  }
  const arc=(t:number)=>-.222+.129*t*t;
  for(let i=0;i<4;i++){
    const a=i*.5-1,b=a+.5;
    const front=(t:number,h:number)=>at(t*.241,y+h,arc(t)+.018);
    const back=(t:number,h:number)=>at(t*.241,y+h,arc(t)-.018);
    p.quad('teak',front(a,.673),front(b,.673),front(b,.862),front(a,.862));
    p.quad('teak',back(a,.673),back(a,.862),back(b,.862),back(b,.673));
    p.quad('linen-tag',front(a,.862),front(b,.862),back(b,.862),back(a,.862));
  }
}

export function canvas(p:Plot,x:number,y:number,z:number,r:number,angle:number,red=false){
  const {at,pole,beam}=facade(p,x,z,angle);
  pole('zinc',0,0,y,y+.093,.739,8);
  cap(p,'zinc',x,y+.093,z,.3695,8);
  pole('steel',0,0,y,y+2.822,.073,7);
  pole('ink',0,0,y+2.792,y+2.912,.125,8);
  pole('ink',0,0,y+2.151,y+2.287,.215,7);
  pole('honey',0,0,y+2.096,y+2.162,.196,7);
  const tip=at(0,y+2.829,0);
  const corners=(i:number,h:number)=>{
    const a=tau*i/8;
    return at(r*Math.cos(a),y+h,r*Math.sin(a));
  };
  for(let i=0;i<8;i++){
    const mat=red?'signal':'limestone';
    const a=corners(i,2.271),b=corners(i+1,2.271);
    p.tri(mat,a,tip,b);
    p.tri(mat,corners(i,2.258),corners(i+1,2.258),at(0,y+2.812,0));
    p.quad(mat,a,b,corners(i+1,2.18),corners(i,2.18));
    beam('steel',[0,y+2.677,0],[r*.94*Math.cos(tau*i/8),y+2.23,r*.94*Math.sin(tau*i/8)],.033);
  }
  pole('ink',0,0,y+.696,y+.743,.918,10);
  pole('precast',0,0,y+.738,y+.792,.949,10);
  cap(p,'linen-tag',x,y+.792,z,.4745);
  for(const s of [-1,1]){
    const [u,v]=offset(x,z,angle,.89*s,(p.random()-.5)*.25);
    seat(p,u,y,v,angle+s*right+(p.random()-.5)*.301);
  }
  if(p.random()>.36){
    const [u,v]=offset(x,z,angle,.279,.154);
    p.pole('limestone',u,v,y+.79,y+.906,.119,7);
    cap(p,'chestnut',u,y+.902,v,.057,7);
  }
}

export function promenadeStair(p:Plot,A:Point,B:Point,y:number,h:number,width:number){
  const a=gate(...A),b=gate(...B),n=Math.ceil((h-y)/.166);
  const span=Math.hypot(a[0]-b[0],a[1]-b[1]),angle=heading(a,b);
  const {box,beam}=facade(p,...a,angle);
  const rise=(h-y)/n,run=span/n;
  for(let i=0;i<n;i++){
    const top=y+(i+1)*rise;
    box('granite-pavers',(i+.5)*run,top-.121,0,run+.001,.242,width);
    box('liner',i*run+.036,top+.007,0,.027,.016,width-.081);
    if(i%3===0)box('honey',i*run+.001,top-.083,0,.03,.032,width-.139);
  }
  for(const s of [-1,1]){
    const v=s*(width/2-.103);
    beam('liner',[0,y-.124,v],[span,h-.124,v],.127,4,.364);
    beam('zinc',[0,y+1.081,v],[span,h+1.081,v],.059);
    for(let i=0;i<=n;i+=3){
      const top=mix(y,h,i/n);
      box('steel',i*run,top+.464,v,.051,1.228,.059);
    }
    const at=(t:number,dh:number):Vec3=>{
      const [x,z]=offset(...a,angle,t*span,v);
      return [x,mix(y,h,t)+dh,z];
    };
    p.quad('rail',at(0,.075),at(1,.075),at(1,1.036),at(0,1.036));
  }
}
