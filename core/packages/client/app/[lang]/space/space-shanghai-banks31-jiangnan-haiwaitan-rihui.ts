import { front, length, localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { commercial, type Commercial } from './space-shanghai-banks31-jiangnan-haiwaitan-kit';
import { riHuiNorth, riHuiSouth } from './space-shanghai-banks31-jiangnan-haiwaitan-plan';
import { signs } from './space-shanghai-banks31-jiangnan-kit';

const podium=7.893, rise=3.372, top=podium+16*rise;

// The balcony faces turn in plan. A shared miter at each survey station
// keeps the glass handrail, outer fascia and floor soffit continuous.
function terrace(p:Plan,i:number):Face {
  const a=p[i],b=p[i+1],w=length(a,b);
  const angle=(j:number)=>Math.atan2(p[j+1][1]-p[j][1],p[j+1][0]-p[j][0]);
  const left=i===1?0:Math.tan((angle(i)-angle(i-1))/2);
  const right=i===4?0:Math.tan((angle(i)-angle(i+1))/2);
  const f=front(b,a);
  return (u,y,d=0)=>f(u+d*(left*(.5-u/w)+right*(.5+u/w)),y,d);
}

// 2 entry levels and 16 apartment floors. Photographs of the broad
// south balconies show clear panels on black mullions, warm side walls
// and a continuous pale edge. North service bays are darker and flush.
// https://www.fang.com/xiaoqu/sh-1210714218/
// https://www.lvdihai-waitan.cn/images/0loupantu/w1.jpg
function homes(k:Commercial,p:Plan) {
  const {box,dark,ivory,steel,stone,brass,grilles,light}=k;
  const windows=k.windows('Living rooms',0x6d899b,'apartment');
  const guard=k.paint('Laminated balcony glass',0xa6baba,.421,.192,.003);
  architecturalGlass(guard.material);
  k.slab(dark,p,top,podium-.087);
  let pane=0;
  for(let i=0;i<10;i++) {
    const a=p[i],b=p[(i+1)%10],w=length(a,b);
    const river=i>=1&&i<=4,ends=i===0||i===5;
    const f=river?terrace(p,i):front(b,a);
    const n=Math.round(w/(river?1.579:1.271)),dx=w/n,l=-w/2,r=w/2;
    const view=ends?.294:.5;
    sheet(windows,f,podium,top,-view*w,view*w,.083,pane,2,pane+n,18);
    pane+=n;
    for(let j=0;j<=n;j++) {
      const x=l+dx*j;
      if(ends&&Math.abs(x)>view*w)continue;
      box(steel,x,(top+podium)/2,.117,.082,top-podium,.154,f);
    }
    if(ends)for(const s of signs) {
      box(stone,s*w*.397,(top+podium)/2,.149,w*.207,top-podium,.354,f);
      box(brass,s*w*.316,(top+podium)/2,.357,.19,top-podium,.167,f);
    }
    if(river) {
      const joint=i===2?r-.277:i===3?l+.282:0;
      if(i===2||i===3) {
        box(stone,joint,(top+podium)/2,.951,.581,top-podium,1.883,f);
        box(brass,joint,(top+podium)/2,1.947,.61,top-podium,.144,f);
      }
    } else if(i===7||i===8) {
      const x=i===7?l+w*.226:r-w*.235;
      box(grilles,x,(podium+top)/2,.247,.472*w,top-podium,.392,f);
      for(let j=-3;j<=3;j++)box(brass,x+j*.069*w,(podium+top)/2,.513,.117,top-podium,.195,f);
    }
    for(let j=0;j<16;j++) {
      const y=podium+j*rise;
      if(river) {
        box(ivory,0,y,1.043,w,.431,2.097,f);
        box(steel,0,y+.243,1.975,w,.093,.296,f);
        sheet(guard,f,y+.282,y+1.379,l,r,1.964);
        box(dark,0,y+1.399,1.961,w,.069,.084,f);
        for(let n0=0;n0<n;n0++)box(dark,l+n0*dx,y+.842,1.973,.048,1.132,.082,f);
        if(i===1||i===4) {
          const x=i===1?l+.047:r-.047;
          box(dark,x,y+.852,1.966,.071,1.179,.088,f);
          box(dark,x,y+1.402,1.055,.069,.077,1.841,f);
          guard.quad(f(x,y+.261,.143),f(x,y+1.392,.143),f(x,y+1.392,1.961),f(x,y+.261,1.961));
        }
        if(i===2||i===3)box(steel,i===2?r-.295:l+.295,y+1.848,2.084,.563,.071,.071,f);
      } else {
        box(i===7||i===8?brass:ivory,0,y+.211,.191,w+.062,.917,.545,f);
        box(steel,0,y+.667,.344,w+.058,.113,.287,f);
        if(!ends&&j%3!==0) {
          const x=l+dx*(.5+(j*3+i)%n);
          box(dark,x,y+rise-.607,.146,.854*dx,.372,.061,f);
          box(steel,x,y+rise-.842,.192,.938*dx,.106,.204,f);
        }
      }
    }
    box(ivory,0,top-.047,river?1.098:.24,w+.063,.528,river?2.261:.586,f);
    box(stone,0,top+.583,.071,w+.041,.823,.318,f);
    box(steel,0,top+1.021,.068,w+.08,.127,.425,f);
    if(ends)box(light,0,top-.338,.471,w-.322,.053,.069,f);
  }
}

function foyer(k:Commercial,p:Plan) {
  const {box,slab,steel,brass,light,stone,glass,grilles}=k;
  slab(stone,p,podium);
  for(let i=0;i<10;i++) {
    const a=p[i],b=p[(i+1)%10],w=length(a,b),f=front(b,a),l=-w/2,r=w/2;
    const main=i===3,street=i===5,entry=main||street||i===8;
    if(entry) {
      const span=main?5.176:3.821;
      k.entry(f,0,span,.117,3.667);
      for(const s of signs)box(grilles,s*(span/2+.741),2.032,.137,.639,3.809,.315,f);
      box(steel,0,4.032,1.454,span+2.715,.347,3.142,f);
      box(brass,0,3.951,2.997,span+2.918,.205,.189,f);
      box(light,0,3.833,2.824,span+2.582,.092,.072,f);
    } else {
      sheet(glass,f,.418,3.792,l+.764,r-.764,.079);
      for(let j=-2;j<=2;j++)box(brass,w*.133*j,2.119,.113,.087,3.396,.135,f);
    }
    for(const s of signs) {
      box(stone,s*(r-.511),3.899,.183,.61,8.113,.432,f);
      box(steel,s*(r-.492),.371,.316,.827,.733,.351,f);
    }
    sheet(glass,f,4.783,7.078,l+.752,r-.752,.089);
    for(let j=-2;j<=2;j++)box(steel,j*w*.139,5.927,.135,.129,2.33,.19,f);
    box(brass,0,4.263,.164,w+.114,.213,.371,f);
    box(steel,0,7.387,.241,w+.037,.287,.579,f);
  }
}

function residence(north:boolean):ShanghaiSite {
  const id=north?riHuiNorth:riHuiSouth;
  const anchor:Point=north?[79.51,-125.119]:[68.864,-74.695];
  const title=north?'North':'South';
  return {
    key:'jiangnanRihui'+title,ways:[id],
    build(lots,material) {
      const k=commercial('Haipo Rihui '+title,anchor,lots,material);
      const p=k.plan(id);
      if(p.length!==10||p[1][1]<=p[0][1]||p[4][0]<=p[1][0])throw Error('Recheck Rihui '+title+' balcony survey');
      foyer(k,p);
      homes(k,p);
      const f=localFace(...anchor,-.305);
      k.box(k.grilles,0,top+1.379,-.192,11.951,2.796,6.431,f);
      k.box(k.ivory,0,top+2.816,-.195,12.15,.204,6.676,f);
      for(const s of signs) {
        k.chiller(f,s*9.387,top+.072,-.312,4.014,5.143,1.417);
        k.chiller(f,s*14.197,top+.039,.21,3.683,3.878,1.17,6);
        k.steel.strut(f(s*6.213,top,3.232),f(s*6.213,top+3.684,3.232),.091,6);
      }
      return k.build();
    },
  };
}

export const rihuiSites=[residence(true),residence(false)];
