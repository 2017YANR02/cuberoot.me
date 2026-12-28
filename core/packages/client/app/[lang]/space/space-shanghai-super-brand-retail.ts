import { screen } from './space-shanghai-advert';
import { front, length, localFace, type Face, type Point } from './space-shanghai-block';
import {
  both, deck, doorZ, entryR, entryX, familyEnd, levels, neck, passage, plenum, publicPlate, upperX,
} from './space-shanghai-super-brand-plan';
import type { Atrium } from './space-shanghai-super-brand-kit';
import type { Members } from './space-shanghai-tower-members';

const ceiling=(i:number)=>i===7?plenum-.104:levels[i+1]-deck;
const centre=(f:Face,u:number):Face=>(x,y,d=0)=>f(x+u,y,d);

// A tenant front has recessed display glazing, two framed returns and
// an independent head fascia. Only a handful of near bays have merchandise
// modelled through the glass. No arbitrary names on unidentified units.
function frontage(k:Atrium,a:Point,b:Point,level:number,index:number) {
  const {m,pane}=k;
  const y=levels[level],h=ceiling(level),w=length(a,b),face=front(b,a);
  const run=Math.max(1,Math.round(w/9.56)),step=w/run;
  const palettes=[m.paint,m.timber,m.charcoal,m.paint,m.gold,m.tread,m.soffit];
  for(let j=0;j<run;j++){
    const seed=index*7+level*3+j;
    const f=centre(face,step*((j+.5)-run/2)),r=step/2;
    const base=y+.176,head=h-(.57+.115*(seed%4));
    const frame=level===1?[m.saffron,m.red,m.plum,m.sky][(seed+index)%4]:
      level===7?m.taupe:palettes[(seed+Math.floor(index/3))%palettes.length];
    if(step<2.36){
      pane(m.paint,f,-r,r,y,h);
      continue;
    }
    const opening=Math.min(.93,step*.184);
    pane(m.charcoal,f,-r,r,y,base);
    pane(frame,f,-r,r,head,h);
    pane(m.shop,f,-r,-opening,base,head);
    pane(m.shop,f,opening,r,base,head);
    pane(m.tread,f,-opening,opening,base,head);
    pane(m.warm,f,-r+.18,r-.18,head-.074,head,.019);
    for(const u of [-r+.074,-opening,opening]){
      pane(m.metal,f,u-.046,u+.046,y,head,.096);
    }
    if(step>5.6){
      for(const side of both){
        const u=side*(r+opening)/2;
        pane(m.glass,f,u-(r-opening)*.5,u+(r-opening)*.5,base,head-.073,.125);
        if(level===0||level===2)m.metal.strut(f(.215*side,y+.78,.102),f(.215*side,y+1.74,.102),.039);
        else pane(m.metal,f,.215*side-.023,.215*side+.023,y+.78,y+1.74,.101);
      }
      pane(m.shop,f,-opening,opening,base+.086,head-.142,.027);
      pane(m.gold,f,-.024,.024,base,head,.078);
      pane(m.lamp,f,-r*.8,r*.8,h-.165,h-.084,.123);
    }
    if(step>9 && (seed+index)%5===3) {
      screen(k.g,f,-r*.667,y+1.607,1.079,2.244,.392,m.charcoal.material,m.screen.material,index%3);
    }
  }
}

function returnWalls(k:Atrium,i:number) {
  const {m,pane}=k;
  const x=entryX(i),r=entryR(i),y=levels[i],top=ceiling(i);
  const d=i===0?doorZ-1.277:doorZ-1.359;
  const sign=i===0?1.525:upperX-x;
  const f=localFace(x+sign,d,Math.PI);
  const half=i===0?1.48:.94;
  const head=i===0?3.47:13.187;
  const side1=-r+sign,side2=r+sign;
  pane(m.paint,f,side1,-half,y,top);
  pane(m.paint,f,half,side2,y,top);
  pane(m.gold,f,-half,half,head,top);
  for(const s of both) {
    const u=half*s;
    m.metal.strut(f(u,y,.037),f(u,head,.037),.079);
    m.lamp.strut(f(u+s*.211,y+.412,.023),f(u+s*.211,head-.143,.023),.054);
    const end=s<0?side1:side2;
    const a=Math.min(end,u+.525*s),b=Math.max(end,u+.525*s);
    pane(m.charcoal,f,a+.12,b-.12,y+.26,head-.182,.034);
    pane(m.shop,f,a+.225,b-.225,y+.363,head-.25,.083);
    pane(m.glass,f,a+.225,b-.225,y+.363,head-.25,.123);
  }
  pane(m.lamp,f,-.55,.55,head+.088,head+.145,.037);
}

function eastArcade(k:Atrium,i:number) {
  const {m,box,inlay}=k;
  const x=entryX(i),r=entryR(i),y=levels[i],h=ceiling(i);
  const length=doorZ-neck-1.87,z=neck+length/2;
  for(const s of both){
    const at=x+s*(r-1.05);
    inlay(m.charcoal,[at,y+.006,z],.237,length);
    inlay(m.gold,[at-s*.17,y+.008,z],.033,length);
    const c=x+s*(r-2.28);
    box(m.paint,[c,h-.079,z],[.775,.155,length]);
    inlay(m.warm,[c-s*.265,h-.179,z],.067,length-.206);
    for(let j=0;j<11;j++){
      const v=neck+(j+.43)*length/11;
      inlay(m.tread,[c,h-.169,v],.243,.244);
      inlay(m.lamp,[c,h-.182,v],.174,.174);
    }
  }
  for(let j=0;j<=6;j++){
    const v=neck+(j+.52)*length/7;
    inlay(m.gold,[x,y+.009,v],2*(r-1.22),.024);
    box(i===0?m.paint:m.soffit,[x,h-.042,v],[r+.1,.083,3.9]);
    inlay(m.lamp,[x,h-.096,v+1.77],r-.37,.079);
  }
  // Inset entrance mat, its stitched stainless border and comb grooves.
  const mid=i===0?x+1.525:upperX;
  box(m.charcoal,[mid,y+.008,doorZ-2.718],[4.792,.017,2.072]);
  for(let j=-5;j<=5;j++)inlay(m.tread,[mid,y+.022,doorZ-2.718+j*.168],4.66,.063);
  for(const s of both)inlay(m.metal,[mid+s*2.415,y+.021,doorZ-2.718],.043,2.095);
  returnWalls(k,i);
}

// A short retail shelf and a sculpted side profile of a trainer. The styles
// and colours are samples, separated from the two documented inscriptions.
function trainer(k:Atrium,f:Face,x:number,y:number,mat:Members) {
  const q=(u:number,v:number,d=0)=>f(x+u,y+v,.391+d);
  const bottom=[[-.168,0],[-.118,-.008],[.094,-.008],[.154,.008],[.174,.037]];
  const top=[[-.168,.101],[-.095,.083],[-.057,.107],[.075,.066],[.174,.058]];
  for(let j=1;j<top.length;j++){
    const a=bottom[j-1],b=bottom[j],c=top[j],d=top[j-1];
    mat.quad(q(a[0],a[1]),q(b[0],b[1]),q(c[0],c[1]),q(d[0],d[1]));
    mat.quad(q(d[0],d[1]),q(c[0],c[1]),q(c[0],c[1],-.118),q(d[0],d[1],-.118));
    k.m.paint.quad(q(a[0],a[1]+.023,.006),q(a[0],a[1],.006),q(b[0],b[1],.006),q(b[0],b[1]+.023,.006));
  }
}

function sports(k:Atrium) {
  const {m,pane,rect,label}=k;
  const ring=publicPlate(4),f=front(ring[7],ring[6]),y=levels[4];
  rect(m.charcoal,f,[0,y+2.011,.283],[10.95,4.022,.488]);
  pane(m.paint,f,-5.285,5.285,y+.23,y+3.247,.541);
  rect(m.red,f,[0,y+3.611,.554],[10.4,.709,.124]);
  label(m.lamp,f,'LI-NING',[0,y+3.615,.628],3.2,.366);
  for(const s of both) {
    const x=s*3.345;
    rect(m.tread,f,[x,y+1.731,.564],[3.142,2.719,.089]);
    const recess:Face=(u,h,d=0)=>f(x+u,h,d+.634);
    for(let j=0;j<4;j++){
      const t=y+.582+j*.582;
      rect(m.metal,recess,[0,t,.2],[2.93,.045,.426]);
      rect(m.lamp,recess,[0,t-.035,.369],[2.687,.024,.029]);
      for(let a=0;a<4;a++)trainer(k,recess,(a-1.5)*.678,t+.031,[m.red,m.sage,m.metal,m.saffron][(j+a)%4]);
    }
    pane(m.glass,recess,-1.518,1.518,y+.377,y+3.09,.499);
  }
  for(const s of both) {
    rect(m.timber,f,[s*.819,y+.595,.904],[1.26,1.18,.708]);
    rect(m.metal,f,[s*.819,y+1.194,.904],[1.307,.081,.761]);
    for(let q=0;q<3;q++)rect(q===2?m.denim:m.paint,f,[s*.819,y+1.282+q*.091,.918],[.693,.085,.473]);
  }
}

function guide(k:Atrium,f:Face,base:number){
  const {m,rect,pane,label}=k;
  rect(m.charcoal,f,[0,base+.091,0],[1.308,.182,.665]);
  rect(m.gold,f,[0,base+1.111,0],[1.186,1.977,.269]);
  rect(m.tread,f,[0,base+1.144,.15],[1.092,1.815,.087]);
  pane(m.sky,f,-.467,.467,base+.566,base+1.686,.202);
  if(base===levels[0])label(m.lamp,f,'FLOOR GUIDE',[0,base+1.868,.198],.977,.092,.018);
  else label(m.lamp,f,'3F',[0,base+1.86,.198],.364,.176,.018);
  // A schematic directory on the kiosk. No imaginary tenant names.
  for(let i=0;i<5;i++){
    const yy=base+.707+i*.162;
    const c=[m.red,m.blue,m.gold,m.taupe,m.sage][i];
    pane(c,f,-.39,-.231,yy,yy+.106,.207);
    for(let j=0;j<3;j++){
      const u=-.167+.192*j;
      pane(m.belt,f,u,u+.131+.019*((i+j)%2),yy+.059,yy+.082,.211);
    }
  }
}

export function arcade(k:Atrium){
  for(let i=0;i<levels.length;i++){
    const ring=publicPlate(i);
    for(let j=0;j<ring.length;j++){
      const a=ring[j],b=ring[(j+1)%ring.length];
      // The old screen and the pier receive returns at the two entrances.
      if(passage(i)&&a[1]>neck&&b[1]>neck)continue;
      frontage(k,a,b,i,j);
    }
    if(passage(i))eastArcade(k,i);
  }
  k.box(k.m.tread,[0,levels[2]-deck-.053,(neck+familyEnd)/2],[42,.103,familyEnd-neck]);
  sports(k);
  guide(k,localFace(-7.19,9.43,.302),levels[0]);
  guide(k,localFace(7.87,-21.43,-.24),levels[2]);
}
