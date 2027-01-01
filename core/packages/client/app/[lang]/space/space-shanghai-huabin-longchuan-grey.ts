import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, planPoint, type Point, type Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import {
  greyKey, greyLawn, greyOrigin, greyRows, greyTrees, greyWalk, shopGrade, shoppingStrip,
} from './space-shanghai-huabin-longchuan-grey-plan';
import { shopApron } from './space-shanghai-huabin-longchuan-plan';
import { condenser, surfaces } from './space-shanghai-huabin-longchuan-rows';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const local=([x,z]:Point):Point=>[x-greyOrigin[0],z-greyOrigin[1]];
function finishes(site:ReturnType<typeof block>){
  const m=surfaces(site);
  const clay=new Members(m.g,exteriorFinish(m.finish('Sandstone brick',0xb8a993,.044,.823,.031),'brick'));
  const slate=new Members(m.g,exteriorFinish(m.finish('Slate gables',0x555d64,.089,.704,.033),'tile'));
  const clayTop=new Members(m.g,exteriorFinish(m.finish('Buff render',0x968b81,.061,.826,.022),'dash'));
  const orange=new Members(m.g,m.finish('Orange fascia',0xb54f24,.146,.511,.186));
  const green=new Members(m.g,m.finish('Jade fascia',0x1d7458,.152,.476,.162));
  const redInk=new Members(m.g,m.finish('Shop lettering',0x942e2a,.166,.521,.317));
  const whiteInk=new Members(m.g,m.finish('White shop lettering',0xf6edd4,.107,.453,1.116));
  const clear=new Members(m.g,regentGlass(m.finish('Shop windows',0x829faa,.203,.242,.024)));
  const warm=new Members(m.g,m.finish('Amber display',0xd7c091,.095,.579,.331));
  const cool=new Members(m.g,m.finish('White display',0xa5c3c7,.136,.448,.281));
  m.batches.push(clay,slate,clayTop,orange,green,redInk,whiteInk,clear,warm,cool);
  return {...m,clay,slate,clayTop,orange,green,redInk,whiteInk,clear,warm,cool};
}
type Grey=ReturnType<typeof finishes>;

function gables(m:Grey,f:Face,w:number,r:number,h:number){
  const cap:[number,number][]=[[-r-.298,h],[-r+.81,h],[-.168*r,h+1.68],[r*.48,h],[r+.298,h]];
  for(let i=1;i<cap.length;i++){
    const [l,a]=cap[i-1],[x,b]=cap[i];
    m.slate.quad(f(l,a,.351),f(x,b,.351),f(x,b,-w-.351),f(l,a,-w-.351),0,0,x-l,w);
    for(const d of [.319,-w-.319]){
      m.chalk.strut(f(l,a,d),f(x,b,d),.236);
      m.grey.strut(f(l,a-.159,d),f(x,b-.159,d),.089);
    }
  }
  const [l]=cap[1],[c,y]=cap[2],[x]=cap[3];
  m.clayTop.triangle(f(l,h),f(x,h),f(c,y));
  m.clayTop.triangle(f(l,h,-w),f(c,y,-w),f(x,h,-w));
  for(const u of [-r-.239,r+.239])m.chalk.strut(f(u,h,.37),f(u,h,-w-.37),.18);
  for(let j=5;j<w;j+=10.85){
    box(f,m.dark,r*.69,h+.352,-j,2.198,.86,3.475);
    box(f,m.grey,r*.69,h+.825,-j,2.36,.141,3.702);
  }
}

// Small pediments above the south-facing stacks alternate with short
// inset terraces. The rounded end is visible on the northern row.
function crest(m:Grey,f:Face,x:number,w:number,h:number,round:boolean){
  const n=round?10:2;
  const pt=(k:number,d:number)=>{
    const a=(k/n-.5)*Math.PI;
    return f(x+Math.sin(a)*w*.5,h+1.329*Math.cos(a),d);
  };
  for(let k=0;k<n;k++){
    m.clayTop.triangle(f(x,h,1.062),pt(k+1,1.062),pt(k,1.062));
    m.slate.quad(pt(k,1.338),pt(k+1,1.338),pt(k+1,-1.922),pt(k,-1.922));
    m.chalk.strut(pt(k,1.277),pt(k+1,1.277),.193);
  }
}
function row(m:Grey,i:number){
  const {width:w,depth,pitch,eave:h,points}=greyRows[i],r=depth/2;
  const ring=points.map(local),f=front(ring[1],ring[2]);
  botanySlab(m.g,ring,h-2*pitch,m.clay.material);
  m.g.extrude({points:ring},h-2*pitch-.016,pitch*2+.016,m.clayTop.material);
  gables(m,f,w,r,h);
  for(const j of [1,3]){
    const g=front(ring[j],ring[(j+1)%4]);
    box(g,m.chalk,0,h-2*pitch,.039,depth+.072,.148,.132);
    box(g,m.dark,0,.417,.036,depth+.044,.831,.162);
    for(let n=0;n<5;n++){
      const y=1.052+pitch*n,u=.056*r;
      sheet(m.coal,g,y,y+1.743,u-.436,u+.436,.048);
      sheet(m.windows[1],g,y+.073,y+1.69,u-.393,u+.393,.067);
      sheet(m.chalk,g,y,y+1.72,u-.029,u+.029,.092);
      box(g,m.grey,u,y-.061,.107,.958,.109,.223);
    }
    m.chalk.strut(g(-r+.313,.043,.07),g(-r+.313,h,.07),.128,6);
  }
  const n=Math.round(w/4.647),stride=(w-.378)/n;
  for(const j of [2,0]){
    const sunny=j===2,g=front(ring[j],ring[(j+1)%4]);
    box(g,m.chalk,0,h-.049,.091,w+.318,.213,.351);
    box(g,m.chalk,0,h-2*pitch,.046,w+.124,.16,.154);
    for(let k=0;k<n;k++){
      const x=(k+.5-n*.5)*stride,project=sunny&&k%3===1;
      const wide=project||!sunny&&k%2===0;
      const step=project?.961:sunny?.307:.038;
      if(sunny){
        const high=h-(project?.458:0);
        box(g,m.clay,x,high/2,step*.5,stride-.082,high,step);
        const round=i===0&&k===n-1;
        if(k%3===2||round){
          box(g,m.enamel,x,h-.106,.491,stride-.038,.254,1.233);
          crest(m,g,x,stride-.079,h,round);
        }
        else box(g,m.enamel,x,high,step*.698,stride-.021,.189,step+.688);
      }
      for(let a=0;a<6;a++){
        const lo=.836+a*pitch,hi=lo+(wide?1.949:1.735);
        const u=wide?stride*.391:stride*.273;
        sheet(m.coal,g,lo-.058,hi+.072,x-u-.067,x+u+.067,step+.037);
        sheet(m.windows[(k*3+i+a)%3],g,lo,hi,x-u,x+u,step+.061,0,a,wide?3:2,a+1);
        sheet(m.grey,g,hi-.389,hi-.323,x-u,x+u,step+.081);
        for(let z=1;z<(wide?4:2);z++){
          const v=x+u*(2*z/(wide?4:2)-1);
          sheet(m.chalk,g,lo,hi,v-.033,v+.033,step+.109);
        }
        if(!sunny||project)continue;
        box(g,m.enamel,x,lo-.094,step+.179,2*u+.323,.148,.514);
        if((2*k+i+a)%5===0)condenser(m,g,x-u+.339,lo-.48,step);
        if((2*k+a)%4===2){
          for(let v=0;v<4;v++)sheet(m.coal,g,lo+v*.159,lo+.047+v*.159,x-u,x+u,step+.239);
          for(const v of [-u,0,u])sheet(m.grey,g,lo,lo+.579,x+v-.022,x+v+.022,step+.238);
        }
      }
    }
  }
}

function shops(m:Grey,font:Font){
  const ring=shoppingStrip.map(local),f=front(ring[0],ring[1]),w=length(ring[0],ring[1]);
  const h=3.764;
  // Keep the shop windows on the original frontage and recess the
  // backing wall. The central doorway of each unit has a clear threshold.
  botanySlab(m.g,[planPoint(f,w/2,-1.21),planPoint(f,-w/2,-1.21),...ring.slice(2)],h,m.clay.material);
  box(f,m.grey,0,2.886,-.496,w,.133,1.622);
  box(f,m.grey,0,.105,-.544,w,.143,1.589);
  for(const u of [-w/2+.024,w/2-.024])box(f,m.dark,u,1.531,-.532,.137,2.992,1.442);
  box(f,m.grey,0,h,-1.687,w+.394,.111,3.693);
  const list:[number,number,Members,Members,string][]=[
    [0,14.31,m.coal,m.redInk,''],
    [14.31,23.65,m.dark,m.chalk,''],
    [23.65,41.96,m.green,m.whiteInk,'国大药房'],
    [41.96,53.09,m.enamel,m.redInk,'水果大卖场'],
    [53.09,65.29,m.redInk,m.warm,'舟山海鲜'],
    [65.29,77.15,m.orange,m.whiteInk,'大药房'],
    [77.15,w,m.orange,m.whiteInk,'便利店'],
  ];
  for(const [i,[start,end,sign,ink,text]]of list.entries()){
    const c=w/2-(start+end)/2,r=(end-start)/2,n=Math.round(r/1.41);
    box(f,sign,c,3.345,.296,2*r-.024,.824,.692);
    if(text)paintedLetters(m.g,font,f,text,c,3.35,.653,.533,ink);
    box(f,m.coal,c,2.869,.212,2*r-.011,.103,.902);
    if(i!==1&&i!==0)box(f,m.whiteInk,c,2.811,.489,2*r-.719,.024,.094);
    box(f,m.clay,c-r+.068,1.524,-.516,.149,2.844,1.423);
    for(let j=0;j<n;j++){
      const x=c-r+(j+.5)*2*r/n,p=r/n-.083;
      const door=j===Math.floor(n/2);
      const closed=i===0||i===1&&j===0;
      const lining=i===2||i===5?m.cool:m.warm;
      if(closed){
        sheet(m.grey,f,.162,2.829,x-p-.063,x+p+.063,.028);
        for(let k=0;k<17;k++)sheet(m.coal,f,.238+k*.149,.257+k*.149,x-p,x+p,.053);
        continue;
      }
      sheet(lining,f,.169,2.848,x-p-.091,x+p+.081,-1.173);
      box(f,m.coal,x-p-.022,1.487,-.535,.129,2.709,1.234);
      sheet(m.clear,f,.159,2.811,x-p,x+p,.067,0,0,2,1);
      box(f,m.whiteInk,x,2.752,-.409,p*1.23,.041,.116);
      if(!door){
        const shelves=i===3?2:4;
        for(let k=0;k<shelves;k++){
          const y=.54+k*.388;
          box(f,m.grey,x,y,-.631,p*1.718,.074,.564);
          for(let q=0;q<6;q++){
            const u=x+(q-2.5)*p*.261;
            const shade=[m.ochre,m.chalk,m.orange,m.green,m.redInk,m.clayTop][(q*7+k+i+j)%6];
            sheet(shade,f,y+.038,y+.186+.066*Math.sin(k+q*2),u-p*.118,u+p*.118,-.481);
          }
        }
      }else{
        sheet(m.coal,f,.17,2.518,x-p*.771,x+p*.771,-1.087);
        sheet(m.windows[i%3],f,.175,2.474,x-p*.683,x+p*.683,-1.045);
        box(f,m.grey,x,1.341,-.983,.056,2.409,.111);
      }
      sheet(sign,f,.347,.488,x-p,x+p,.092);
      box(f,m.grey,x-p,1.434,.071,.081,2.754,.105);
      box(f,m.grey,x,2.283,.132,p*2,.081,.097);
      if(door){
        box(f,m.grey,x,1.199,.137,.081,2.119,.107);
        for(const side of [-1,1])box(f,m.chalk,x+side*.128,1.017,.229,.056,.564,.13);
      }else{
        sheet(m.grey,f,1.076,1.151,x-p,x+p,.106);
        box(f,m.dark,x,.177,.154,2*p,.192,.213);
      }
    }
    if(i===3){
      const a=.597;
      for(let j=0;j<2*r/a-1;j++){
        const x=c-r+.192+a*j;
        const canvas=j%2?m.enamel:m.ridge;
        canvas.quad(f(x,2.453,1.126),f(x+a,2.453,1.126),f(x+a,2.813,.126),f(x,2.813,.126));
        sheet(canvas,f,2.291,2.453,x,x+a,1.126);
      }
    }
  }
  const flank=front(ring[1],ring[2]),d=length(ring[1],ring[2]);
  box(flank,m.orange,0,3.347,.123,d+.032,.818,.326);
  sheet(m.windows[0],flank,.263,2.818,-d*.408,d*.408,.052);
  box(flank,m.grey,0,1.55,.083,.089,2.617,.094);
}

export const longchuanGrey:ShanghaiSite={
  key:greyKey,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Longchuan grey gables',greyOrigin,lots,material),m=finishes(site);
    const plot=new Plot(material,font,0,0,greyKey+' planting'),plants=new Plants(plot);
    plot.surface('bark-ridge','bark',0x5a483c,.027,.903,.018);
    const lawn=plot.surface('Back lawn','turf',0x65754a,.031,.941,.007);
    botanySlab(m.g,greyLawn.map(local),-.029,lawn);
    botanySlab(m.g,greyWalk.map(local),.65+shopGrade,m.dark.material);
    shopApron.build(m.dark,greyOrigin);
    greyRows.forEach((_,i)=>row(m,i));
    shops(m,font);
    for(const [i,p]of greyTrees.entries()){
      const [x,z]=local(p);
      plants.tree(i%3?'camphor':'plane',x,-.029,z,6.492+1.237*Math.sin(i),2.456+.411*Math.cos(z));
      plants.tuft(leaf.privet,x,-.183,z,3.712,1.472);
    }
    plants.flush();
    site.g.group.add(...plot.finish().children);
    for(const batch of m.batches)batch.flush();
    return site.group();
  },
};
