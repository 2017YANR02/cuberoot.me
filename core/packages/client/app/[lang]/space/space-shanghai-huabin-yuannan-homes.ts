import { block, front, sides, type Face, type Plan } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import type { YuannanRow } from './space-shanghai-huabin-yuannan-plan';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

type Site=ReturnType<typeof block>;
export function estateFinishes({g,finish}:Site) {
  const wall=(label:string,color:number,metal=.064)=>
    new Members(g,finish(label,color,metal,metal>.25?.443:.759,.04));
  const pane=(name:string,color:number) =>
    new Members(g,curtain(finish(name,color,.31,.259,.001),'apartment'));
  return {
    rose:wall('Rose render',0xcf8184), blush:wall('Pink bays',0xe2bdb6),
    terracotta:wall('Terracotta',0xa45f49),cement:wall('Pale cement',0xd9d1bf),
    sill:wall('Ledge',0xb29181), pink:wall('Louver edges',0xd6978d),
    cream:wall('Slatted boxes',0xebd6bd), white:wall('Painted aluminium',0xede9df,.257),
    iron:wall('Cages',0x777c79,.39), charcoal:wall('Shadow',0x424846,.29),
    green:wall('Canopies',0x4e7860,.19), stone:wall('Stone base',0xae9189),
    glass:pane('Balconies',0x6d858a), grey:pane('Grey balconies',0x526673),
    matte:pane('Landings',0x485664),
  };
}
type Paint=ReturnType<typeof estateFinishes>;

// The projecting bays are already present in both 28-corner outlines.
// Keep the glass, AC grilles and rails on the recorded steps of the wall.
function enclosure(m:Paint,f:Face,x:number,y:number,rose:boolean) {
  const finish=rose?m.pink:m.cream;
  box(f,finish,x,y,.318,1.059,.692,.566);
  sheet(m.charcoal,f,y-.289,y+.289,x-.477,x+.477,.614);
  for(let i=0;i<6;i++) {
    const h=y-.279+i*.097;
    sheet(finish,f,h,h+.047,x-.488,x+.488,.626);
  }
}

function windowGuards(m:Paint,f:Face,x:number,w:number,y:number,top:number) {
  const r=w*.5,d=.384,posts=Math.ceil(w/.271);
  for(let i=0;i<=posts;i++){
    const u=x-r+w*i/posts;
    sheet(m.iron,f,y,top,u-.017,u+.017,d);
  }
  for(const h of [y,top-.039,(y+top)*.5]){
    sheet(m.iron,f,h,h+.044,x-r-.039,x+r+.039,d+.022);
    for(const s of [-1,1])m.iron.strut(f(x+s*r,h,.069),f(x+s*r,h,d+.022),.043);
  }
}

function bayPane(m:Paint,f:Face,x:number,w:number,y:number,n:number,seed:number) {
  const half=w*.5,lo=y+.731,hi=y+2.398;
  const pane=(n+seed)%5<=1?m.grey:m.glass;
  sheet(m.white,f,lo-.071,hi+.069,x-half-.078,x+half+.078,.078);
  const count=Math.max(2,Math.round(w/.878));
  sheet(pane,f,lo,hi,x-half,x+half,.107,seed,n,seed+count,n+1);
  const frame=(n+seed)%6?m.white:m.iron;
  for(let i=1;i<count;i++){
    const u=x-half+i*w/count;
    sheet(frame,f,lo,hi,u-.026,u+.026,.137);
  }
  if((n+seed)%3!==1)sheet(frame,f,hi-.36,hi-.307,x-half,x+half,.146);
  if(n<2&&(n+seed)%3!==2)windowGuards(m,f,x,w+.271,lo-.137,hi+.157);
  if(n>0&&(n*7+seed)%4===2) {
    for(const s of [-1,1]) {
      const u=x+s*half*.804;
      m.iron.strut(f(u,lo-.201,.103),f(u,lo-.093,1.104),.046);
    }
    m.iron.strut(f(x-half,lo-.099,1.101),f(x+half,lo-.099,1.101),.048);
  }
}

function balconies(m:Paint,row:YuannanRow,f:Face,w:number,d:number,index:number) {
  const projected=d>5.91;
  const paint=projected?m.blush:m.rose;
  sheet(paint,f,.1,row.eave,-w/2,w/2,.026);
  sheet(m.stone,f,.035,.423,-w/2,w/2,.041);
  const pairs=w>8.2,span=pairs?w/2:w;
  const step=(row.eave-.51)/row.floors;
  const seed=(row.record*13+index*7)%173;
  for(let n=0;n<row.floors;n++){
    const y=.51+n*step;
    if(pairs){
      for(const s of [-1,1])bayPane(m,f,s*span*.5,span-.596,y,n,seed+(s===1?5:0));
      m.cream.strut(f(0,y-.15,.112),f(0,y+step-.15,.112),.104);
      const side=index%4===0?-1:1;
      enclosure(m,f,side*(w*.5-.662),y+.278,false);
      if(n===0)box(f,m.cream,0,y+2.501,.371,w-.141,.126,.677);
    }else {
      const right=index%2===0?1:-1;
      const width=Math.min(span-.619,3.174);
      bayPane(m,f,0,width,y,n,seed);
      if(span>=3.4)enclosure(m,f,right*(span/2-.624),y+.259,!projected);
      if(n>0&&(n+seed)%4===0)
        box(f,m.green,0,y+2.516,.256,width+.183,.079,.515);
    }
    if(!projected)
      sheet(m.pink,f,y+.56,y+.615,-w*.492,w*.492,.057);
  }
}

function stairwell(m:Paint,row:YuannanRow,f:Face,w:number,i:number) {
  const {eave,floors}=row;
  const step=(eave-.51)/floors;
  const seed=(row.record+47*i)%161;
  sheet(m.stone,f,.032,.697,-w/2,w/2,.031);
  const count=Math.max(2,Math.round(w/5.89));
  const opening=(w/2-1.265)/count;
  for(const s of [-1,1]) {
    const pipe=s*(w/2-.269);
    m.cream.strut(f(pipe,.218,.148),f(pipe,eave,.148),.12,5);
    for(let j=0;j<count;j++) {
      const x=s*(1.199+(j+.5)*opening);
      const r=Math.min(j===0?.476:.803,opening*.347);
      for(let n=0;n<floors;n++) {
        const y=.51+n*step+.814;
        sheet(m.iron,f,y-.083,y+1.639,x-r-.055,x+r+.055,.043);
        sheet(m.grey,f,y,y+1.571,x-r,x+r,.082,seed+j,n,seed+j+2,n+1);
        sheet(m.cream,f,y-.141,y-.064,x-r-.093,x+r+.093,.125);
        if(n===1&&j>0)windowGuards(m,f,x,r*2+.15,y-.095,y+1.619);
        if(n>0&&(j*17+seed+n+s)%5===0)enclosure(m,f,x,y-.456,false);
      }
    }
  }
  for(let n=0;n<floors;n++) {
    const y=.51+n*step;
    if(n===0) {
      sheet(m.stone,f,.078,2.54,-1.107,1.107,.081);
      sheet(m.matte,f,.132,2.399,-.868,.868,.137,seed,0,seed+2,1);
      for(let j=-5;j<=5;j++)sheet(m.charcoal,f,.138,2.362,j*.156-.019,j*.156+.019,.166);
      box(f,m.stone,0,2.589,.5,2.787,.147,1.039);
    } else {
      sheet(m.matte,f,y+.949,y+2.127,-1.045,1.045,.112,seed,n,seed+3,n+1);
      for(const s of [-1,1])sheet(m.cream,f,y+.942,y+2.127,s*.354-.026,s*.354+.026,.151);
    }
  }
}

function cheek(m:Paint,row:YuannanRow,f:Face,w:number,forward:boolean,index:number) {
  const step=(row.eave-.51)/row.floors;
  if(w<1.391)return;
  if(w<4.91) {
    sheet(forward?m.rose:m.blush,f,.12,row.eave,-w/2,w/2,.028);
    if(forward&&w>1.65)for(let n=0;n<row.floors;n++) {
      const lo=.51+n*step+.752;
      const r=Math.min(.602,(w-.415)/2);
      sheet(m.white,f,lo-.062,lo+1.739,-r-.061,r+.061,.061);
      sheet(m.glass,f,lo,lo+1.646,-r,r,.093,index,n,index+1,n+1);
    }
    return;
  }
  sheet(m.stone,f,.039,.543,-w/2,w/2,.025);
  m.cream.strut(f(-w*.352,.23,.135),f(-w*.352,row.eave,.135),.12,5);
  for(let n=0;n<row.floors;n++) {
    const y=.51+n*step;
    const x=w*.179;
    sheet(m.iron,f,y+.887,y+2.344,x-.542,x+.542,.052);
    sheet(m.matte,f,y+.942,y+2.27,x-.466,x+.466,.083,index,n,index+2,n+1);
    if(n%2===1)enclosure(m,f,x,y+.403,false);
  }
}

export function shangzhongApartments(m:Paint,row:YuannanRow,points:Plan,centre:Face) {
  const {angle}=row,c=Math.cos(angle),s=Math.sin(angle);
  const [originX,,originZ]=centre(0,0);
  sides(points,(a,b,i,w)=>{
    const f=front(a,b);
    const u=(a[0]+b[0])*.5-originX,v=(a[1]+b[1])*.5-originZ;
    const d=v*c-u*s;
    const along=((a[0]-b[0])*c+(a[1]-b[1])*s)/w;
    if(along>.735&&w>2.89)balconies(m,row,f,w,d,i);
    else if(along<-.735&&w>9.5)stairwell(m,row,f,w,i);
    else cheek(m,row,f,w,d>0,i);
  });
  for(const side of [-1,1]) {
    const d=side*(row.depth/2+.239);
    m.iron.strut(centre(-row.length/2,row.eave+.079,d),centre(row.length/2,row.eave+.079,d),.114);
  }
}

// The Pingfu Road side has a continuous pale ground-floor grille
// turned around a rose bay, and a single line of windows on the gable.
export function pingfuApartments(m:Paint,row:YuannanRow,points:Plan) {
  const {angle,floors,eave}=row,c=Math.cos(angle),s=Math.sin(angle);
  const step=(eave-.51)/floors;
  sides(points,(a,b,i,w)=>{
    const f=front(a,b);
    const along=((a[0]-b[0])*c+(a[1]-b[1])*s)/w;
    if(along>.8) {
      stairwell(m,row,f,w,i);
    }else if(along<-.8) {
      const direction=i<2?1:-1;
      const x=direction*(w*.5-1.692);
      sheet(m.rose,f,.036,eave,x-1.692,x+1.692,.029);
      sheet(m.stone,f,.031,.493,-w*.5,w*.5,.056);
      m.cream.strut(f(x-direction*1.611,.281,.143),f(x-direction*1.611,eave,.143),.12,5);
      for(let n=0;n<floors;n++){
        const y=.51+n*step;
        bayPane(m,f,x,1.965,y,n,i+7);
        bayPane(m,f,-direction*1.728,w-4.041,y,n,i+3);
        if(n>0)enclosure(m,f,x+direction*.879,y+.271,true);
        if(n===1)box(f,m.cream,0,y+2.49,.332,w,.164,.672);
      }
    }else if(w>6.9) {
      sheet(m.stone,f,.03,.51,-w*.5,w*.5,.029);
      for(let n=0;n<floors;n++) {
        const y=.51+n*step;
        bayPane(m,f,.642,1.023,y,n,i);
        if(n===2||n===4)box(f,m.green,.642,y+2.491,.318,1.43,.094,.659);
      }
    }else {
      sheet(m.rose,f,.022,eave,-w*.5,w*.5,.047);
      for(let n=0;n<floors;n++)bayPane(m,f,0,1.676,.51+n*step,n,i);
    }
  });
}

// The western lots have regular workroom openings, dark framing and no
// projecting residential balconies. The long hall looks into the gate.
export function serviceElevation(m:Paint,row:YuannanRow,points:Plan) {
  const {angle,record,eave,floors}=row,step=(eave-.51)/floors;
  const c=Math.cos(angle),s=Math.sin(angle);
  const hall=record===645844;
  sides(points,(a,b,i,w)=>{
    const f=front(a,b);
    const along=((a[0]-b[0])*c+(a[1]-b[1])*s)/w;
    const end=Math.abs(along)<.71;
    const count=Math.max(1,Math.floor(w/(end?6.21:4.641))),pitch=w/count;
    const r=Math.min(hall?1.589:1.236,pitch*.317);
    sheet(m.stone,f,.038,.507,-w/2,w/2,.036);
    for(const edge of [-1,1])
      m.iron.strut(f(edge*(w/2-.397),.331,.106),f(edge*(w/2-.397),eave,.106),.115);
    for(let k=0;k<count;k++) {
      const x=(k+.5)*pitch-w/2;
      for(let n=0;n<floors;n++) {
        const y=.51+n*step;
        const door=n===0&&!end&&(k===1||k===count-2);
        const lo=door?.138:y+.678,hi=y+step-.426;
        sheet(m.charcoal,f,lo-.056,hi+.059,x-r-.069,x+r+.069,.056);
        sheet(m.matte,f,lo,hi,x-r,x+r,.093,k*3+record%53,n+i,k*3+record%53+3,n+i+1);
        const pieces=hall?3:2;
        for(let j=1;j<pieces;j++){
          const u=x-r+j*2*r/pieces;
          sheet(m.charcoal,f,lo,hi,u-.032,u+.032,.133);
        }
        if(hall||door)sheet(m.iron,f,hi-.313,hi-.257,x-r,x+r,.143);
        if(door)box(f,m.iron,x,hi+.186,.354,r*2+.472,.154,.688);
      }
      if(hall&&!end&&k%3===1)
        m.cream.strut(f(x+pitch*.48,.243,.174),f(x+pitch*.48,eave,.174),.141);
    }
    if(hall) {
      box(f,m.iron,0,eave-.104,.137,w+.042,.231,.374);
      for(let n=1;n<floors;n++)
        sheet(m.white,f,.34+n*step,.572+n*step,-w*.5,w*.5,.067);
    }
  });
}
