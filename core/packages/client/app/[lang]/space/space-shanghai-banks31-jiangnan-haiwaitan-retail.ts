import { counterclockwise, front, length, localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { commercial, type Commercial } from './space-shanghai-banks31-jiangnan-haiwaitan-kit';
import { binfenCorner, binfenDapu, binfenEast, binfenEastKey, binfenTerrace, binfenTerraceKey,
  binfenWest, binfenWestKey, financeA, jiangbinWay, officeA, officeB, podiumHeight, riHuiSouth }
  from './space-shanghai-banks31-jiangnan-haiwaitan-plan';
import { signs } from './space-shanghai-banks31-jiangnan-kit';

type Wing={
  ring:Plan; streets:number[]; entries:number[]; arches:number[]; metal?:number[];
  plant:Point; a:number;
};
type Shop=ReturnType<typeof finishes>;
function finishes(k:Commercial) {
  const champagne=k.paint('Pale limestone',0xd8c6a9,.093,.683,.103,'cladding');
  const russet=k.paint('Oxide pilasters',0x803c2f,.251,.523,.154);
  const pane=k.windows('Gallery bays',0x556975,'bluecap');
  return {...k,champagne,russet,pane};
}

// Limestone return with alternating courses and a deep black shopfront
// at pavement level. The fronts on the inner arcades carry less of a
// projecting canopy than those bordering the open shopping street.
// https://www.lvdihai-waitan.cn/images/0loupantu/g1.jpg
// https://news.winshang.com/member/FCK/2018/6/28/201862894830775458x.jpg
function shopfront(k:Shop,f:Face,w:number,entry:boolean,outdoor:boolean,enclosed:boolean,seed:number) {
  const {box,dark,steel,ivory,brass,light,glass,russet,champagne}=k;
  const bays=Math.max(1,Math.round((w-.491)/5.886)),span=(w-.403)/bays;
  const canopy=outdoor?1.643:enclosed?.477:.797;
  const jamb=(i:number)=>i===0||i===bays?ivory:(i+seed)%4===0?russet:steel;
  for(let i=0;i<bays;i++) {
    const x=(i+.5-bays/2)*span;
    const gate=entry&&(i===Math.floor(bays/2)||(bays>5&&i===1));
    const l=x-span*.473,r=x+span*.473;
    if(gate) {
      k.entry(f,x,Math.min(3.965,span-.933),.032,3.687,.312);
      box(russet,x,4.292,.423,span-.157,.873,.277,f);
      box(light,x,3.851,.536,span-.536,.074,.107,f);
    } else {
      sheet(glass,f,.227,3.894,l,r,.112,i*3,0,i*3+3,1);
      for(const sign of signs)box(brass,x+sign*span*.151,2.079,.153,.093,3.737,.118,f);
      box(steel,x,3.087,.181,r-l,.119,.131,f);
      box(dark,x,4.315,.188,span-.054,.771,.312,f);
      box(champagne,x,.153,.167,span,.254,.343,f);
    }
    if(outdoor) {
      box(steel,x,4.826,canopy*.5,span,.118,canopy+.127,f);
      box(steel,x,4.877,canopy*.5,.123,.113,canopy+.266,f);
      steel.strut(f(x,4.921,canopy-.071),f(x,5.749,.038),.063);
    }
  }
  for(let i=0;i<=bays;i++) {
    const x=(i-bays/2)*span;
    box(jamb(i),x,2.366,.176,.297,4.911,.453,f);
  }
  box(dark,0,5.049,.196,w+.084,.361,.443,f);
  box(steel,0,4.874,canopy,w+.027,.164,.118,f);
  if(outdoor||entry)box(light,0,4.761,canopy-.057,w-.19,.053,.079,f);
}

function street(k:Shop,f:Face,w:number,metal:boolean,arcade:boolean,i:number) {
  const {box,dark,ivory,pane,steel,light,champagne}=k;
  const n=Math.max(1,Math.round(w/1.776));
  const span=(w-.671)/n;
  const wall=metal?steel:champagne;
  const top=podiumHeight;
  for(const [floor,low] of [5.274,9.843].entries()) {
    const cap=floor?top:9.843;
    const full=arcade||metal;
    const a=-w/2+(full?.377:.824),b=-a;
    const blocked=!full&&(floor===1&&i%3!==1||floor===0&&i%4===3);
    if(blocked) {
      box(wall,0,(low+cap)/2,.121,w-.066,cap-low,.32,f);
      const courses=Math.ceil((cap-low)/.584);
      for(let j=0;j<courses;j++) {
        const x=(((j*13+i*9)%17)/16-.5)*.702*w;
        const y=low+.302+.558*j;
        if(y>cap-.174)break;
        sheet(j%3===0?ivory:k.stone,f,y-.211,y+.211,x-w*.084,x+w*.084,.305);
      }
    } else {
      sheet(pane,f,low+.296,cap-.76,a,b,.103,i*13,floor+1,i*13+n,floor+2);
      for(let j=0;j<=n;j++) {
        const x=(j-n/2)*span;
        const column=j%4===0||j===n;
        box(column?wall:steel,x,(low+cap)/2,.177,column?.218:.081,cap-low,.211,f);
      }
      box(dark,0,low+.251,.161,w,.23,.362,f);
      box(wall,0,cap-.468,.196,w+.065,.99,.427,f);
    }
    if(metal||arcade)box(steel,0,low-.023,.243,w+.034,.182,.621,f);
  }
  for(const s of signs)box(wall,s*(w/2-.184),10.092,.241,.381,9.918,.572,f);
  box(steel,0,top-.034,.244,w+.146,.199,.578,f);
  box(dark,0,top+.241,.002,w+.032,.541,.23,f);
  if(metal||arcade)box(light,0,top-.248,.461,w-.443,.069,.085,f);
}

function wing(k:Shop,{ring,streets,entries,arches,metal=[],plant,a}:Wing) {
  const direct=counterclockwise(ring)===ring;
  k.slab(k.stone,ring,podiumHeight);
  const {box,grilles,steel,brass,dark}=k;
  for(let i=0;i<ring.length;i++) {
    const p=ring[i],q=ring[(i+1)%ring.length];
    const f=direct?front(p,q):front(q,p),w=length(p,q);
    const publicSide=streets.includes(i),arcade=arches.includes(i);
    if(publicSide||arcade||entries.includes(i)) {
      shopfront(k,f,w,entries.includes(i),publicSide,arcade,i);
      street(k,f,w,metal.includes(i),arcade,i);
    } else {
      const n=Math.max(1,Math.floor(w/6.41)),t=(w-.773)/n;
      for(let j=0;j<n;j++) {
        const x=(j-(n-1)/2)*t,l=x-t*.421,r=x+t*.421;
        const vent=(i+j)%3===1;
        sheet(vent?grilles:k.glass,f,1.024,3.723,l,r,.079);
        for(const y of [6.128,10.953]) {
          sheet(vent?grilles:k.pane,f,y,y+2.692,l,r,.068,j*3,1,j*3+3,2);
          if(!vent)box(steel,x,y+1.334,.119,.093,2.744,.108,f);
        }
      }
      for(const y of [5.136,9.765,podiumHeight])box(steel,0,y,.121,w+.071,.173,.299,f);
      for(const s of signs)box(brass,s*(w/2-.183),7.469,.174,.192,15.131,.311,f);
      box(dark,0,.222,.114,w-.233,.513,.267,f);
    }
  }
  const f=localFace(...plant,a),y=podiumHeight;
  box(grilles,0,y+1.481,0,9.823,3.048,5.319,f);
  box(steel,0,y+3.033,0,10.187,.195,5.592,f);
  box(k.roof,0,y+3.15,0,9.567,.12,4.981,f);
  for(const s of signs) {
    k.chiller(f,s*7.378,y+.051,0,3.195,5.439,1.451);
    for(let i=0;i<3;i++)
      box(brass,s*(i*.348+.5),y+1.658,2.798,.179,3.27,.243,f);
  }
}

const west:Wing[]=[
  {ring:binfenWest,streets:[5,6,7,8,9],entries:[3,5,7,8,9],arches:[1,2,3,4],plant:[-55.738,-25.143],a:-.21},
  {ring:binfenCorner,streets:[1,2],entries:[1,2,5],arches:[0],metal:[2],plant:[-32.488,-111.941],a:-.891},
];
const east:Wing[]=[
  {ring:binfenEast,streets:[6,7,8,11,13,14],entries:[2,5,6,7,8,14],arches:[0,1,2,3,4,5],
    metal:[1,2,3,8],plant:[15.83,-64.63],a:-1.83},
  {ring:binfenDapu,streets:[0,1,2,3,4],entries:[0,1,2,3],arches:[7,8],metal:[0,3],plant:[61.223,-161.348],a:-.366},
];
const terrace:Wing={
  ring:binfenTerrace,streets:[2,3,4,5,6,7,8],entries:[0,3,4,5,7,8],arches:[],metal:[3,4,5,6],
  plant:[102.573,-25.191],a:-.143,
};

function retail(name:string,key:string,origin:Point,requires:number[],wings:Wing[]):ShanghaiSite {
  return {
    key,ways:[],requires,
    build(lots,material) {
      const k=finishes(commercial('Huangpu Binfen '+name,origin,lots,material));
      for(const spec of wings)wing(k,spec);
      return k.build();
    },
  };
}
export const binfenWings=[
  retail('West',binfenWestKey,[-40.27,-75.416],[officeA,officeB],west),
  retail('East',binfenEastKey,[26.638,-110.327],[officeA,financeA],east),
  retail('Terrace',binfenTerraceKey,[111.637,-13.354],[jiangbinWay,riHuiSouth],[terrace]),
];
