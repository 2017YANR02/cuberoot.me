import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, front, localFace, sides, type Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import {
  cornerArc, cornerPole, cornerShop, courtGrassLevel, courtGreen, playingField, schoolLane, shopArc,
  westCourt, type CourtBlock,
} from './space-shanghai-huabin-botany-court-plan';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Plot } from './space-xuhui-plot';

type Scene=ReturnType<typeof block>&{plot:Plot;font:Font};
function palette({g,finish,plot}:Scene) {
  return {
    grey:new Members(g,plot.surface('Cool render','concrete',0xc4cbcf,.052,.856,.044)),
    ivory:new Members(g,finish('Ivory trim',0xebe8df,.086,.727,.048)),
    blue:new Members(g,plot.surface('Blue balcony panels','concrete',0x748bb4,.072,.764,.054)),
    pink:new Members(g,plot.surface('Light peach render','concrete',0xd9bdb2,.037,.816,.046)),
    brick:new Members(g,exteriorFinish(finish('Clay brick',0xab8d78,.046,.859,.036),'brick')),
    stone:new Members(g,plot.surface('Stone plinth','concrete',0x998f84,.036,.806,.028)),
    tile:new Members(g,exteriorFinish(finish('Muted clay tile',0x945546,.065,.82,.028),'tile')),
    iron:new Members(g,finish('Blue grey metal',0x485460,.238,.537,.021)),
    rail:new Members(g,finish('Light metal',0xc6c6bd,.384,.377,.044)),
    navy:new Members(g,finish('Blue enamel',0x202c66,.141,.382,.083)),
    sage:new Members(g,finish('Green enamel',0x719349,.118,.434,.061)),
    white:new Members(g,finish('Fascia lettering',0xeaeff4,.042,.469,.436)),
    window:new Members(g,curtain(finish('Living room glazing',0x648493,.225,.374,.004),'apartment')),
    clear:new Members(g,curtain(finish('Pale glazing',0x9caeaf,.204,.382,.003),'laminate')),
    dark:new Members(g,curtain(finish('Storefront',0x4f626c,.231,.347,.006),'entrance')),
  };
}
type Material=ReturnType<typeof palette>;

// Project the enclosed blue balcony stacks in front of the masonry. The
// returns and the undersides carry around the corners of each stack.
function balcony(m:Material,f:Face,x:number,width:number,h:number,n:number,seed:number) {
  const l=x-width/2,r=x+width/2,d=.883,pitch=h/n;
  sheet(m.window,f,.074,h,l,r,d,seed,0,seed+4,n);
  for(const side of [-1,1]) {
    const u=side<0?l:r;
    const at:Face=(a,y,out=0)=>f(u+side*out,y,d/2-side*a);
    sheet(m.clear,at,.056,h,-d/2,d/2,0,seed,0,seed+1,n);
    sheet(m.ivory,f,.148,h,u-.051,u+.051,d+.046);
    for(let i=0;i<n;i++) {
      const y=pitch*i;
      sheet(m.blue,at,y-.105,y+.919,-d/2,d/2,.025);
    }
  }
  for(let i=0;i<n;i++) {
    const y=pitch*i;
    sheet(m.blue,f,y-.112,y+.917,l-.032,r+.032,d+.059);
    sheet(m.ivory,f,y+.892,y+1.008,l-.048,r+.048,d+.083);
    sheet(m.rail,f,y+pitch-.497,y+pitch-.442,l,r,d+.042);
    m.iron.quad(f(l,y-.113,0),f(r,y-.113,0),f(r,y-.113,d+.062),f(l,y-.113,d+.062));
    if((i+seed)%4===1)box(f,m.iron,x,y+pitch-.11,d+.118,width+.226,.091,.443);
  }
  box(f,m.ivory,x,h-.035,d/2,width+.238,.165,d+.367);
}

function streetShops(m:Material,f:Face,half:number,pitch:number,n:number,h:number,brick:boolean,seed:number) {
  const l=-pitch*n/2,r=-l,head=h-.713;
  sheet(m.dark,f,.107,h-.146,-half+.351,half-.351,.054,seed,0,seed+2*n,1);
  sheet(m.stone,f,-.143,.226,-half,half,.079);
  box(f,m.iron,0,h-.414,.151,2*half+.168,.633,.437);
  box(f,m.rail,0,h-.147,.185,2*half+.284,.097,.562);
  for(let j=0;j<=n;j++){
    const a=l+j*pitch,b=a+pitch;
    box(f,j%3===2?m.stone:m.iron,a,h/2,.081,.153,h,.228);
    if(j===n)continue;
    const shut=brick?j>=2&&j<=5:j===0||j===n-2;
    if(shut) {
      sheet(j%3===2?m.blue:m.rail,f,.123,head,a+.073,b-.073,.102);
      for(let k=0;k<8;k++) {
        const v=.34+(head-.51)*k/8;
        sheet(m.stone,f,v,v+.023,a+.087,b-.087,.122);
      }
    } else {
      const u=(a+b)/2;
      sheet(m.rail,f,.11,head,u-.046,u+.046,.116);
      sheet(m.rail,f,head-.324,head-.258,a,b,.119);
      if(j%3===1) {
        sheet(m.iron,f,.117,.72,a+.169,b-.169,.137);
        sheet(m.rail,f,.721,.824,a+.169,b-.169,.172);
        sheet(m.rail,f,.889,1.53,u+.154,u+.199,.221);
      }
    }
    const blue=brick&&j>=n-4;
    const panel=blue?m.navy:brick?j===1?m.tile:m.rail:j===5||j===6?m.sage:m.grey;
    sheet(panel,f,head+.012,h-.137,a,b,.385);
    if(blue) {
      sheet(m.tile,f,h-.258,h-.203,a,b,.402);
      sheet(m.tile,f,head+.056,head+.118,a,b,.402);
    }
  }
  if(brick)for(const u of [r-pitch,r-3*pitch]){
    sheet(m.ivory,f,.063,head,u-.155,u+.155,.217);
    sheet(m.navy,f,.142,.441,u-.156,u+.156,.232);
  }
}

function facade(m:Material,f:Face,len:number,b: CourtBlock,side:number,id:number,wall:Members,top:number) {
  const {kind,floors}=b,school=kind==='school'||kind==='hall',home=kind==='housing';
  const street=side===0&&(kind==='corner'||kind==='stone');
  const n=Math.max(2,Math.round((len-1.27)/(school?5.581:home?4.153:3.254)));
  const pitch=(len-1.21)/n,half=len/2,h=top/floors;
  const seed=id*173+side*39;
  const glass=home||kind==='corner'?m.window:m.clear;
  const blank=(school||kind==='corner')&&side%2===1;
  if(blank) {
    sheet(wall,f,-.132,top,-half,half,0);
    box(f,m.stone,0,.349,.033,len+.054,.719,.117);
    return;
  }
  sheet(glass,f,.219,top,-half,half,-.242,seed,0,seed+n*(school?4:2),floors);
  for(let i=0;i<=n;i++) {
    const x=pitch*(i-.5*n),end=i===0||i===n;
    const span=end?1.229:pitch*(home?.388:school?.363:street&&kind==='stone'?.541:i%3===1?.556:.356);
    box(f,wall,x,(top-.16)/2,-.157,span,top+.16,.314);
    if(street&&(i%4===1||i===n)) {
      box(f,m.rail,x,(top+h)/2,.083,.102,top-h,.163);
      if(kind==='stone')box(f,m.iron,x-.368,top-h*1.072,.137,.188,h*2.27,.24);
    }
    if(i===n)continue;
    const u=x+pitch/2,pos=seed+i*3;
    if(home&&side===2&&(i+id)%5!==3 && i%2===0) {
      balcony(m,f,u,pitch*.916,top,floors,pos);
      continue;
    }
    const bay=street&&kind==='stone'&&i%4!==1;
    if(bay) {
      // The oblique street view shows chamfered bays below the parapet.
      const y=top-h*.933,a=u-.879,c=u+.879;
      sheet(m.dark,f,y+.646,top-.317,a,c,.499,pos,0,pos+2,1);
      sheet(m.ivory,f,y+.661,top-.315,u-.033,u+.033,.525);
      sheet(m.ivory,f,top-.921,top-.845,a,c,.529);
      for(const s of [-1,1]) {
        const l=s>0?c:a-.451,r=s>0?c+.451:a,lo=s>0?.499:-.019,hi=s>0?-.019:.499;
        m.clear.quad(f(r,y+.646,hi),f(r,top-.317,hi),f(l,top-.317,lo),f(l,y+.646,lo));
        box(f,m.rail,u+s*.879,y+(h-.111)/2,.514,.058,h*.773,.091);
      }
      box(f,m.stone,u,y+.318,.242,2.646,.695,.677);
      box(f,m.stone,u,top-.158,.231,2.646,.34,.618);
    }
    const limit=bay?floors-1:floors;
    for(let j=street?1:0;j<limit;j++) {
      const y=h*j;
      const sill=y+(school?.981:street&&kind==='stone'?1.303:.835);
      const reach=pitch*(street&&kind==='stone'?.218:.31);
      const a=u-reach,c=u+reach;
      sheet(m.rail,f,sill-.064,sill+.036,a-.067,c+.067,.056);
      sheet(m.ivory,f,sill,y+h-.33,u-.035,u+.035,-.166);
      if(street) {
        const narrow=i%4===1||i%4===2;
        if(kind==='stone'||narrow) sheet(wall,f,y+.81,sill+.073,a,c,.031);
        if(kind==='corner'&&narrow)for(const sign of [-1,1]){
          const v=u+sign*reach*.78;
          sheet(wall,f,sill,y+h-.377,v-reach*.248,v+reach*.248,.021);
        }
        sheet(m.rail,f,y+h-.859,y+h-.803,a,c,-.128);
        if(kind==='corner'&&j<3)for(let k=-2;k<=2;k++){
          const v=u+k*reach*(narrow?.193:.307);
          sheet(m.iron,f,sill,y+h-.36,v-.021,v+.021,.127);
        }
        if(kind==='corner'&&i%4===3&&(j+2*i)%5!==1){
          const v=u-reach-.27;
          box(f,m.rail,v,sill-.089,.21,.777,.479,.452);
          sheet(m.iron,f,sill-.243,sill+.072,v-.28,v+.072,.448);
        }
      }
      if(!school&&(j*17+i+side)%7===3)
        box(f,m.iron,u,y+h-.255,.117,pitch*.646,.078,.498);
      if(school)sheet(m.ivory,f,y+h-.861,y+h-.782,a,c,-.112);
    }
  }
  for(let i=0;i<floors;i++) {
    const y=h*i;
    if(i===0&&street) {
      streetShops(m,f,half,pitch,n,h,kind==='corner',seed);
    } else {
      const bottom=i===0?-.153:y-.418;
      sheet(wall,f,bottom,y+(school?.982:.861),-half,half,.017);
      m.iron.quad(f(-half,bottom,-.258),f(half,bottom,-.258),
        f(half,bottom,.021),f(-half,bottom,.021));
    }
  }
  sheet(wall,f,top-.401,top,-half,half,.019);
  box(f,street?m.stone:m.ivory,0,top-.065,.099,len+.278,.238,.306);
}

function building(m:Material,b:CourtBlock,i:number) {
  const {x,z,w,d,height,yaw,kind}=b,f=localFace(x,z,-yaw);
  const home=kind==='housing',flat=kind==='school'||kind==='hall'||kind==='stone';
  const wall=home?m.grey:kind==='corner'?m.brick:kind==='stone'?m.stone:m.pink;
  const top=height-(flat?.577:1.887);
  box(f,m.iron,0,(top-.14)/2,0,w-.894,top+.14,d-.894);
  sides(b.points,(a,q,j,len)=>facade(m,front(a,q),len,b,j,i,wall,top));
  box(f,flat?m.stone:m.iron,0,top+.042,0,w+.513,.14,d+.498);
  if(flat) {
    for(const s of [-1,1]) {
      box(f,wall,0,top+.318,s*(d/2+.143),w+.503,.516,.144);
      box(f,wall,s*(w/2+.143),top+.318,0,.144,.516,d+.373);
    }
  } else {
    const e=top+.093, a=w/2+.247,p=d/2+.26,h=height-.093;
    const q=f(-a,e,-p),r=f(-a,e,p),t=f(a,e,p),u=f(a,e,-p);
    const l=f(-a+3.92,h),v=f(a-3.92,h);
    m.tile.quad(q,l,v,u);
    m.tile.quad(l,r,t,v);
    m.tile.triangle(q,r,l);
    m.tile.triangle(v,t,u);
    m.tile.strut(l,v,.174);
    for(let k=-1;k<=1;k++) {
      box(f,wall,k*w*.286,top+.688,-.436,2.46,1.362,4.814);
      box(f,m.iron,k*w*.286,top+1.399,-.436,2.715,.164,5.056);
    }
    for(const dir of [-1,1])box(f,home?m.blue:m.brick,0,top+.106,dir*(d/2+.18),w+.616,.376,.253);
  }
}

// The low shop rounds the outside of the junction under a continuous
// cream cornice. Narrow triangular window heads follow the arc.
function corner({g,font}:Scene,m:Material) {
  const {points,height}=cornerShop;
  botanySlab(g,points,height-.014,m.ivory.material);
  const outer=cornerArc(shopArc.radius+.33);
  // The per-segment faces run in reverse order as seen from the street.
  const signs=[...'老北京鱼羊鲜'].reverse();
  for(let i=0;i<outer.length-1;i++) {
    const a=outer[i],b=outer[i+1],f=front(a,b);
    const half=Math.hypot(a[0]-b[0],a[1]-b[1])/2,r=half-.338;
    if(i===3) {
      const arc=(j:number,d:number)=>f(Math.cos(j*Math.PI/10)*1.161,1.785+Math.sin(j*Math.PI/10)*1.161,d);
      const uv=(j:number):[number,number]=>[.5+.5*Math.cos(j*Math.PI/10),.6+.4*Math.sin(j*Math.PI/10)];
      sheet(m.dark,f,.042,1.785,-1.161,1.161,-.231,0,0,1,.6);
      for(let j=0;j<10;j++){
        m.dark.triangle(f(0,1.785,-.231),arc(j,-.231),arc(j+1,-.231),.5,.6,...uv(j),...uv(j+1));
        m.rail.strut(arc(j,-.178),arc(j+1,-.178),.109);
      }
      for(const u of [-1.155,0,1.155])
        sheet(m.iron,f,.054,u?1.827:2.934,u-.048,u+.048,-.131);
      box(f,m.tile,0,3.137,-.131,1.64,.233,.156);
      box(f,m.iron,0,3.461,.381,2.94,.121,.566);
      for(let j=-9;j<=9;j++){
        const x=j*.151;
        m.rail.strut(f(x,3.606,.28),f(x,3.429,.742),.106);
      }
    } else {
      const shutter=i===2||i>=4;
      sheet(shutter?m.rail:m.dark,f,.112,3.461,-r,r,-.231,i*2,0,i*2+2,1);
      if(shutter)for(let k=1;k<13;k++)sheet(m.stone,f,k*.247,k*.247+.047,-r,r,-.182);
      else sheet(m.iron,f,.116,3.431,-.039,.039,-.182);
    }
    sheet(m.stone,f,.035,3.533,r,half,-.213);
    sheet(m.stone,f,.035,3.533,-half,-r,-.213);
    sheet(m.dark,f,4.178,5.871,-r,r,-.217,i*2,1,i*2+2,2);
    sheet(m.iron,f,4.178,5.871,-.036,.036,-.179);
    for(const y of [4.178,5.814])sheet(m.iron,f,y,y+.079,-r,r,-.172);
    for(const u of [-r,r])m.iron.strut(f(u,5.866,-.149),f(0,6.479,-.149),.083);
    if(i===1||i===4)sheet(m.rail,f,4.573,4.647,-r,r,-.176);
    if(i>0) {
      // Each raised character straddles the return between two windows.
      const plate=front(outer[i-1],b),letter=signs[i-1];
      paintedLetters(g,font,plate,letter,.041,6.623,.054,.997,m.iron);
      paintedLetters(g,font,plate,letter,-.017,6.68,.089,.966,m.iron);
      paintedLetters(g,font,plate,letter,0,6.664,.127,.922,m.white);
    }
    box(f,m.ivory,0,3.614,-.052,half*2+.184,.296,.753);
    box(f,m.rail,0,3.399,-.052,half*2+.097,.164,.579);
    box(f,m.ivory,0,height-.193,-.062,half*2+.147,.417,.626);
    box(f,m.tile,0,height+.031,-.316,half*2+.118,.111,.938);
    box(f,m.rail,0,height-.467,-.089,half*2+.119,.077,.54);
    if(i>1&&i<5) {
      box(f,m.rail,.112,height+.389,-1.376,.96,.674,.492);
      sheet(m.stone,f,height+.161,height+.572,-.251,.231,-1.126);
    }
  }
}

function streetPlate({g,font}:Scene,m:Material) {
  const {x,z,yaw,height}=cornerPole;
  const f=localFace(x,z,Math.PI-yaw);
  m.rail.strut(f(0,-.087),f(0,height-.141),.104,8);
  box(f,m.iron,0,.261,0,.229,.491,.229);
  box(f,m.rail,0,height-.31,.117,1.937,.62,.123);
  sheet(m.white,f,height-.602,height-.011,-.951,.951,.196);
  sheet(m.navy,f,height-.418,height-.024,-.936,.936,.213);
  const ink=m.white.material;
  printSign(g,f,font,'罗城路',[0,height-.217,.226],1.072,.309,ink);
  printSign(g,f,font,'东',[-.796,height-.219,.226],.134,.127,ink);
  printSign(g,f,font,'西',[.796,height-.219,.226],.134,.127,ink);
  printSign(g,f,font,'LUOCHENG Rd',[0,height-.511,.221],1.263,.113,m.navy.material);
}

// The aerial distinguishes a striped playing surface and a red strip on
// the east. Chalk markings indicate the scale without any loose props.
function field({g,plot}:Scene,m:Material) {
  const turf=plot.surface('Court grass','turf',0x748952,.015,.934,.028);
  const track=plot.surface('Red lane','terracotta',0xb26957,.019,.862,.034);
  const light=new Members(g,plot.surface('Mown bands','turf',0x628450,.023,.889,.044));
  const dark=new Members(g,plot.surface('Turf bands','turf',0x567745,.021,.891,.041));
  const {grade}=westCourt;
  const {x,z,w,d,yaw}=playingField,face=localFace(x,z,-yaw);
  botanySlab(g,courtGreen,.65+courtGrassLevel,turf);
  botanySlab(g,schoolLane.points,grade,track);
  sides(playingField.points,(a,b,_,len)=>sheet(dark,front(a,b),-.147,grade,-len/2,len/2,0));
  const plate=(batch:Members,u:number,v:number,width:number,depth:number,y=grade+.012)=>{
    const l=u-width/2,r=u+width/2,a=v-depth/2,b=v+depth/2;
    batch.quad(face(l,y,b),face(r,y,b),face(r,y,a),face(l,y,a));
  };
  for(let i=0;i<12;i++)plate(i%2===0?light:dark,(i-5.5)*w/12,0,w/12,d,grade);
  for(const dir of [-1,1]) {
    plate(m.ivory,0,dir*14.81,43.825,.145);
    plate(m.ivory,dir*21.961,0,.149,29.729);
    plate(m.ivory,dir*15.281,0,.15,15.42);
    for (const s of [-1,1])plate(m.ivory,dir*18.632,s*7.658,6.592,.148);
  }
  plate(m.ivory,0,0,.15,29.5);
  const at=(i:number,r:number)=>face(Math.cos(i*Math.PI/16)*r,grade+.018,Math.sin(i*Math.PI/16)*r);
  for(let i=0;i<32;i++)m.ivory.quad(at(i,4.581),at(i,4.429),at(i+1,4.429),at(i+1,4.581));
  light.flush();
  dark.flush();
}

export function westCourtBuildings(scene:Scene) {
  const m=palette(scene);
  for(const [i,b] of westCourt.blocks.entries())building(m,b,i);
  corner(scene,m);
  streetPlate(scene,m);
  field(scene,m);
  for(const batch of Object.values(m))batch.flush();
}
