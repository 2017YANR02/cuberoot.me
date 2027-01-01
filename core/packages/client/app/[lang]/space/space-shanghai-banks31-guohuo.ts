import { guohuoStreet } from './space-shanghai-banks31-guohuo-street';
import { counterclockwise, front, lettering, sides, type Face, type Plan } from './space-shanghai-block';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { guohuoRows } from './space-shanghai-banks31-haichao-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import signs from './space-shanghai-inscriptions.json';

function finishes(k:StreetBlock) {
  const paint=(name:string,tint:number,metal=.11,rough=.6,emission=.072)=>
    new Members(k.g,k.finish(name,tint,metal,rough,emission));
  return {
    sill:paint('Aged cast sill',0x777977,.07,.74),
    frame:paint('Anodised frames',0xa8aeae,.45,.39),
    cream:paint('Weathered units',0xc1baaa,.224,.61),
    shade:paint('Smoke grey awnings',0x535556,.22,.6),
    maple:paint('Street walnut',0x755046),
    jade:paint('Jade fascia',0x528577,.13,.52,.219),
    red:paint('Fruit shop awning',0xa22a22,.06,.58,.214),
    linen:paint('Canvas lining',0xe0e1d6,.05,.81,.134),
    amber:paint('Market baskets',0xd89036,.086,.75,.152),
    sky:paint('Faded denim',0x587383,.041,.73),
  };
}
type Finishes=ReturnType<typeof finishes>;

function laundry(k:StreetBlock,c:Finishes,f:Face,x:number,y:number,w:number,z:number,seed:number) {
  const {m}=k;
  const width=Math.min(2.36,w-.29), left=x-width/2, right=x+width/2;
  const d=z+.67+(seed%4)*.088;
  for(const a of [left,right]){
    m.iron.strut(f(a,y,z),f(a,y+.052,d),.032);
    m.iron.strut(f(a,y-.31,z),f(a,y+.036,z+.49),.036);
  }
  for(let i=0;i<3;i++){
    const u=d-.141*i;
    c.frame.strut(f(left,y+.063,u),f(right,y+.063,u),.029);
  }
  if(seed%5===0||seed%7===2){
    const cloth=[c.sky,c.red,c.linen,c.shade][seed%4];
    const h=.509+(seed%6)*.071, a=x-.49+.078*(seed%9);
    for(let i=0;i<4;i++){
      const u=a+i*.142, dd=i%2?.028:0;
      const bl=f(u,y-h+dd,d+.067+dd),br=f(u+.142,y-h+.028-dd,d+.095-dd);
      cloth.quad(bl,br,f(u+.142,y+.096,d+.034),f(u,y+.096,d+.034));
    }
    cloth.quad(f(a,y+.096,d+.034),f(a+.568,y+.096,d+.034),f(a+.568,y+.088,d-.025),f(a,y+.088,d-.025));
    cloth.quad(f(a,y+.096,d-.025),f(a+.568,y+.096,d-.025),f(a+.568,y-h*.86,d-.087),f(a,y-h*.86,d-.087));
  }
}

// Concentrated on the street, with individual brackets in the little
// space below the sill. Keep a narrow air gap behind the fan grilles.
function condenser(k:StreetBlock,c:Finishes,f:Face,x:number,y:number,z:number,seed:number) {
  const {m}=k;
  box(c.cream,x,y+.327,z+.25,.799,.542,.396,f);
  box(m.iron,x,y+.021,z+.24,.876,.053,.501,f);
  const u=x-(seed%3===0?-.116:.116);
  const h=y+.327;
  if(seed%4===0){
    panel(m.plant,u,h,z+.451,.484,.433,f);
  }else{
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,b=(i+1)*Math.PI/5;
      m.plant.triangle(f(u,h,z+.455),f(u+.219*Math.cos(a),h+.219*Math.sin(a),z+.455),
        f(u+.219*Math.cos(b),h+.219*Math.sin(b),z+.455));
    }
    panel(c.sill,u,h,z+.462,.103,.093,f);
  }
}

function balconies(k:StreetBlock,c:Finishes,f:Face,w:number,base:number,top:number,bays:number,seed:number) {
  const {m}=k;
  const pitch=(w-.324)/bays, rise=(top-base)/6;
  for(let j=0;j<bays;j++){
    const x=(j+.5-bays/2)*pitch, half=pitch/2;
    const out=j%4===2?.228:.346, right=x+half-.124,left=x-half+.124;
    box(m.stone,x,(base+top)/2,out*.47,pitch-.022,top-base,out,f);
    box(c.frame,left-.084,base+rise*3,.422,.074,top-base,.079,f);
    for(let i=0;i<6;i++){
      const n=seed+j*13+i*7,y=base+rise*i,h=y+rise-.269;
      const sill=y+.884, z=out+.026;
      sheet(m.glass,f,sill,h,left,right,z,n%6,i,(n%6)+2,i+1);
      const panes=n%8<2?3:4;
      for(let q=0;q<=panes;q++){
        const u=left+(right-left)*q/panes;
        box(c.frame,u,(sill+h)/2,z+.031,.046,h-sill,.061,f);
      }
      box(c.cream,x,sill,z+.05,pitch-.121,.084,.121,f);
      if(n%5!==2)panel(c.frame,x,h-.322,z+.069,pitch-.213,.052,f);
      box(c.sill,x,y+rise-.082,z+.037,pitch-.009,.166,.245,f);
      if(i===5||n%4<2){
        const shade=n%3===0?c.shade:c.cream;
        box(shade,x,h+.073,z+.497,pitch-.038,.053,.989,f);
        for(const u of [left+.091,right-.091])m.iron.strut(f(u,h+.319,z),f(u,h+.036,z+.932),.031);
      }
      if(n%4!==1)condenser(k,c,f,left+.437,y+.115,z,n);
      if(n%6!==1)laundry(k,c,f,x+.4,sill-.055,pitch-1.05,z,n);
      if(n%6===1||n%17===5){
        for(let q=0;q<8;q++)panel(c.frame,x+1.435*(q/7-.5),sill+.295,z+.248,.046,.612,f);
        box(c.cream,x,sill+.591,z+.25,1.537,.057,.048,f);
      }
    }
  }
  box(m.trim,0,top-.02,.36,w+.125,.192,1.057,f);
}

function backWall(k:StreetBlock,c:Finishes,f:Face,w:number,base:number,top:number,end:boolean) {
  const {m}=k;
  const count=end?2:Math.max(1,Math.round(w/3.56)), pitch=(w-.88)/count, rise=(top-base)/6;
  for(let j=0;j<count;j++){
    const x=(j+.5-count/2)*pitch;
    const core=j%4===2 && !end;
    if(core)box(m.stone,x,top/2+.228,.223,pitch-.266,top+.477,.57,f);
    const z=core?.524:.039, a=core?.61:Math.min(pitch*.357,.884);
    for(let i=0;i<6;i++){
      const y=base+i*rise-(core?rise/2:0),lo=y+1.019,hi=y+rise-.359;
      sheet(m.glass,f,lo,hi,x-a,x+a,z,i,j,i+1,j+1);
      panel(c.frame,x,(hi+lo)/2,z+.018,.056,hi-lo,f);
      box(c.cream,x,lo-.035,z+.05,2*a+.13,.099,.258,f);
      if(!core&&!end && (i+2*j)%5===2)condenser(k,c,f,x-.433,y+.18,z,i);
    }
    if(core){
      box(m.iron,x,1.152,z+.024,1.769,2.466,.128,f);
      box(c.cream,x,2.451,z+.507,2.485,.143,1.27,f);
      panel(m.lamp,x,2.296,z+.096,.564,.083,f);
    }else{
      sheet(m.door,f,.862,2.554,x-a,x+a,z);
      for(let a=-2;a<=2;a++)panel(c.frame,x+a*.195,1.714,z+.099,.026,1.706,f);
    }
  }
}

function streetBase(k:StreetBlock,c:Finishes,f:Face,w:number,base:number,west:boolean,end:boolean) {
  const {m}=k;
  const count=Math.round(w/3.112), pitch=(w-.424)/count;
  for(let j=0;j<count;j++){
    const x=(j+.5-count/2)*pitch, glass=pitch/2-.093;
    sheet(m.door,f,.012,2.689,x-glass,x+glass,.066,j,0,j+1,1);
    box(m.iron,x,1.372,.106,.061,2.644,.085,f);
    box(m.iron,x-pitch/2,1.355,.077,.218,2.871,.33,f);
    if(j%3===1){
      for(const dir of [-1,1])box(c.cream,x+.123*dir,1.16,.192,.032,.477,.055,f);
    }else if(!west&&j<6){
      for(let row=0;row<2;row++){
        const depth=.31+row*.343,y=.61-row*.233;
        box(c.maple,x,y/2,depth,pitch-.374,y,.41,f);
        for(let r=-1;r<=1;r++){
          const side=(pitch-.526)/3;
          box((j+row+r)%3===0?c.jade:c.amber,x+side*r,y+.061,depth,side-.06,.157,.346,f);
        }
      }
    }else box(c.sill,x,.16,.201,pitch-.241,.281,.244,f);
    box(c.linen,x,2.571,.193,pitch-.39,.032,.237,f);
  }
  box(c.shade,0,base-.569,.324,w+.265,1.307,.792,f);
  box(m.roof,0,base+.073,.316,w+.414,.152,1.017,f);
  if(west){
    const ribs=Math.round(w/.245);
    for(let n=0;n<ribs;n++)box(c.maple,(n+.5-ribs/2)*w/ribs,base-.577,.749,.118,1.164,.142,f);
    const text=end?signs.guohuoRoad:signs.guohuoSalon;
    lettering(k.g,f,k.font,text,[end?0:w*.307,base-.576,.831],end?2.73:1.77,end?.566:.451,end?c.linen.material:m.lamp.material,.067);
    if(!end){
      box(m.iron,w*.41,1.823,.617,.14,1.51,.137,f);
      for(let i=0;i<10;i++)box(i%2===0?c.red:c.linen,w*.41,1.371+.111*i,.717,.124,.105,.119,f);
    }
  }else{
    const cuts=[-.5,-.002,.284,.5], colours=[c.red,c.jade,c.sill], texts=[signs.guohuoFruit,signs.haixiFresh,signs.guohuoHair];
    for(let i=0;i<3;i++){
      const a=w*cuts[i],b=w*cuts[i+1],x=(a+b)/2;
      box(colours[i],x,base-.562,.743,b-a-.043,1.108,.142,f);
      lettering(k.g,f,k.font,texts[i],[x,base-.55,.839],[6.357,2.281,3.24][i],i===2?.431:.534,
        i===0?m.lamp.material:c.linen.material,.072);
      if(i===2)continue;
      const stripes=Math.ceil((b-a)/.156);
      for(let j=0;j<stripes;j++){
        const l=a+(b-a)*j/stripes,r=a+(b-a)*(j+1)/stripes;
        const cloth=j%2===0?c.red:c.linen;
        cloth.quad(f(l,2.564,1.668),f(r,2.564,1.668),f(r,2.815,.312),f(l,2.815,.312));
        cloth.quad(f(l,2.798,.318),f(r,2.798,.318),f(r,2.541,1.658),f(l,2.541,1.658));
        cloth.quad(f(l,2.398,1.67),f(r,2.398,1.67),f(r,2.563,1.67),f(l,2.563,1.67));
      }
      for(let n=0;n<=3;n++){
        const u=a+.058+(b-a-.116)*n/3;
        m.iron.strut(f(u,2.273,.137),f(u,2.526,1.629),.038);
      }
    }
  }
}

function roofs(k:StreetBlock,p:Plan,y:number,west:boolean) {
  const {m}=k;
  const cen=west?8.86:0;
  const f=front(p[0],p[1]);
  const w=west?17.2:13.7;
  for(const u of [-w*.52,w*.52]){
    const x=u-cen;
    box(m.stone,x,y+.599,-7,3.23,1.233,4.322,f);
    box(m.roof,x,y+1.252,-7,3.515,.129,4.626,f);
    box(m.plant,x,y+.591,-4.82,1.678,.813,.088,f);
    for(let i=-1;i<=1;i++){
      box(m.stone,x+3.1*i,y+.362,-3.062,.619,.708,.549,f);
      box(m.roof,x+3.1*i,y+.743,-3.062,.74,.091,.688,f);
    }
  }
}

export const guohuoSites:ShanghaiSite[]=guohuoRows.map((house,i)=>({
  key:house.key, ways:[house.way],
  build(lots,material,font){
    const west=i===0;
    const k=streetBlock(house.key,house.at,lots,material,font,west?0xb4b3ad:0xbebdb6,'apartment','cladding');
    const c=finishes(k),p=counterclockwise(k.outline(house.way));
    if(p.length!==(west?10:4)||p[0][0]-p[1][0]<17)throw Error('Review Guohuo street frontage');
    const base=3.88, y=house.top-1.332;
    k.footing(p,y);
    k.slab(p,y-.071,.161,k.m.roof);
    sides(p,(a,b,edge,width)=>{
      const f=front(a,b);
      box(k.m.trim,0,y+.25,0,width,.424,.156,f);
      if(edge===0||(west&&edge===2)){
        balconies(k,c,f,width,base,y,west?5:7,3+edge+i);
        streetBase(k,c,f,width,base,west,edge===2);
      } else if(width>8){
        const end=Math.abs(b[0]-a[0])<Math.abs(a[1]-b[1]);
        if(west&&edge===5){
          streetBase(k,c,f,width,base,true,true);
          balconies(k,c,f,width,base,y,3,8);
        }else backWall(k,c,f,width,base,y,end);
      }
    });
    roofs(k,p,y,west);
    for(const paint of Object.values(c)) paint.flush();
    return k.complete();
  },
}));
guohuoSites.push(guohuoStreet);
