import { between, block, front, length, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { cornerFence, cornerHedges, cornerKey, cornerWings, cornerYard } from './space-shanghai-baise-corner-plan';
import { box } from './space-shanghai-bund-bfc-kit';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { palette, plant } from './space-shanghai-huabin-longchuan-street';
import { surfaces } from './space-shanghai-huabin-longchuan-rows';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { Plot } from './space-xuhui-plot';

type Stock=ReturnType<typeof surfaces>;
function screens(m:Stock,f:Face,r:number,h:number,wrap:boolean){
  const out=wrap?1.46:.58;
  box(f,m.coal,0,h+.077,.34,r*2+.127,.154,.778);
  const n=Math.ceil(r*2/1.71);
  for(let i=0;i<n;i++){
    const x=(i+.5)*r*2/n-r;
    box(f,m.coal,x,h-.193,.19,.062,.463,.382);
    m.coal.strut(f(x,h-.424,.099),f(x,h-.018,out-.048),.074);
  }
  // The louvres turn the corner as a continuous dark horizontal band.
  for(let i=0;i<(wrap?10:5);i++){
    box(f,m.coal,0,h-.218-.135*i,.092,2*r+.204,.068,.161);
  }
  const width=(r*2-.917)/Math.max(1,Math.round(r/1.59));
  for(let i=0;i<Math.round(r/1.59);i++){
    const x=-r+.459+width*(i+.5),half=width*.42;
    if(i%3!==1){
      sheet(m.windows[1],f,1.375,h-1.678,x-half,x+half,.023);
      for(const u of [-half,0,half])box(f,m.grey,x+u,(h-.303)/2,.061,.057,h-3.053,.104);
      box(f,m.dark,x,1.343,.072,width*.898,.104,.216);
    }
  }
}
function fence(m:Stock,a:Point,b:Point){
  const w=length(a,b),r=w/2,n=Math.ceil(w/3.96),f=front(a,b);
  box(f,m.dark,0,.129,-.083,w,.93,.335);
  box(f,m.grey,0,.596,-.083,w,.078,.39);
  for(const y of [.714,1.92,2.07])box(f,m.coal,0,y,0,w,.051,.053);
  for(let i=0;i<n;i++){
    const x=-r+w*i/n;
    const bays=Math.round((w/n-.42)/.168);
    for(let j=1;j<=bays;j++){
      const u=x+.21+(w/n-.42)*j/(bays+1);
      m.coal.strut(f(u,.582,0),f(u,2.186+(j%2)*.091,0),.037);
    }
    box(f,m.brick,x,1.215,-.09,.531,2.277,.487);
    box(f,m.chalk,x,2.354,-.088,.644,.138,.61);
    box(f,m.grey,x,2.449,-.093,.706,.079,.665);
    box(f,m.chalk,x,2.088,.162,.258,.321,.058);
    box(f,m.coal,x,2.092,.193,.202,.263,.036);
  }
}
export const baiseCorner:ShanghaiSite={
  key:cornerKey,ways:[],requires:[163798693],
  build(lots,material,font){
    const origin:Point=[-6223,12183],s=block('Longchuan low courtyard',origin,lots,material);
    const m=surfaces(s),local=([x,z]:Point):Point=>[x-origin[0],z-origin[1]];
    const bronze=new Members(m.g,m.finish('Anodised fascia',0x7c6851,.419,.488,.044));
    const soffit=new Members(m.g,m.finish('Canopy underside',0xdaba8b,.19,.443,.179));
    botanySlab(m.g,cornerYard.map(local),.127,m.dark.material);
    cornerWings.forEach(({points,top},i)=>{
      const ring:Plan=points.map(local),overhang=i===0?1.46:.58;
      botanySlab(m.g,ring,top,m.enamel.material);
      // A separate cantilever follows the trapezoidal wing as well.
      const centre=between(ring[0],ring[2],.5);
      const rim=ring.map((p):Point=>between(centre,p,1+overhang/length(centre,p)));
      m.g.extrude({points:rim},top+.153,.164,soffit.material);
      m.g.extrude({points:rim},top+.317,.075,m.coal.material);
      sides(ring,(a,b,index,w)=>{
        const f=front(a,b);
        screens(m,f,w/2,top,i===0);
        const pa=rim[index],pb=rim[(index+1)%rim.length];
        box(front(pa,pb),bronze,0,top+.271,.014,length(pa,pb)+.043,.267,.063);
        if(index===3){
          sheet(m.coal,f,.131,2.558,-1.184,1.184,.114);
          box(f,m.grey,0,1.343,.152,.057,2.427,.061);
          box(f,bronze,0,2.62,.406,2.69,.113,.813);
        }
      });
    });
    const screen=cornerFence.map(local);
    for(let i=1;i<screen.length;i++)fence(m,screen[i-1],screen[i]);
    const gate=front(local(cornerYard.at(-1)!),screen[0]),r=length(cornerYard.at(-1)!,cornerFence[0])/2;
    for(const dir of [-1,1]){
      const x=dir*(r-.77);
      box(gate,m.brick,x,1.624,0,1.065,3.363,1.079);
      for(let i=0;i<4;i++)box(gate,m.grey,x,2.321+i*.219,0,1.236,.115,1.264);
      for(const side of [-1,1]){
        const a=gate(x,3.743,0),b=gate(x+side*1.275,3.31,0);
        bronze.strut(a,b,.107,4,.108);
        bronze.quad(gate(x,3.743,-.707),gate(x,3.743,.707),gate(x+side*1.275,3.31,.707),gate(x+side*1.275,3.31,-.707));
      }
    }
    for(const member of [...m.batches,bronze,soffit])member.flush();
    const plot=new Plot(material,font,0,0,'Baise court shade');
    plant(palette(s,origin),plot,cornerHedges.map((p,i)=>({p,y:-.523,h:6.6+Math.sin(i)*1.45,r:1.926+.317*(i%3),turn:i*.863,evergreen:i!==1})));
    const plants=plot.finish().children;
    if(plants.length)m.g.group.add(...plants);
    return s.group();
  },
};
