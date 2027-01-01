import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { aprons, baiseArcades, eave, podium, storey, type BaiseArcade } from './space-shanghai-baise-arcade-plan';
import { block, front, type Face, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { condenser, surfaces } from './space-shanghai-huabin-longchuan-rows';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

type Stock=ReturnType<typeof surfaces>&{lamp:Members;shade:Members};
function baiseFinish(s:ReturnType<typeof block>):Stock{
  const m=surfaces(s);
  const lamp=new Members(m.g,m.finish('Display lamps',0xffe5bc,.102,.459,1.663));
  const shade=new Members(m.g,m.finish('Light through blinds',0xdbc19c,.198,.451,.42));
  m.batches.push(lamp,shade);
  return {...m,lamp,shade};
}
const panes=(m:Stock,i:number)=>m.windows[Math.floor(19+15*Math.sin(i*14.26))%3];

// The enclosed balconies are on the sunward side of both rows. The
// opposite side has narrower flat windows, projecting stairwells and
// recessed service openings. Keep a shadow gap under the window heads.
function loggia(m:Stock,f:Face,x:number,y:number,r:number,id:number) {
  const trim=id%5===0?m.grey:m.chalk,glass=panes(m,id);
  const low=y+.791,high=y+storey-.245,d=.932;
  box(f,m.ochre,x,y+.394,.455,2*r,.799,1.012);
  box(f,m.chalk,x,low,.519,2*r+.034,.066,.968);
  box(f,m.dark,x,y+storey-.075,.468,2*r+.017,.198,1.072);
  sheet(glass,f,low,high+.103,x-r,x+r,d);
  for(const dir of [-1,1]){
    const u=x+r*dir;
    if(dir===1)glass.quad(f(u,low,d),f(u,low,-.016),f(u,high+.098,-.016),f(u,high+.098,d));
    else glass.quad(f(u,low,d),f(u,high+.098,d),f(u,high+.098,-.016),f(u,low,-.016));
    box(f,trim,u-dir*.039,(low+high)*.5,d,.074,high-low,.107);
  }
  if((id*11+Math.floor(y))%8===2) {
    const u=x-r+.044;
    sheet(m.shade,f,low+.02,high-.033,u,x+.012,d+.014);
    sheet(m.grey,f,high-.36,high-.338,u,x,d+.022);
  }
  for(let i=1;i<4;i++){
    const u=x+(i-2)*r*.501;
    sheet(trim,f,low,high,u-.027,u+.027,d+.024);
  }
  sheet(trim,f,high-.043,high+.048,x-r,x+r,d+.019);
  if(id%7>4)sheet(trim,f,high-.426,high-.391,x-r,x+r,d+.018);
  if(id%11===3||id%11===6) {
    const stripe=id%11===3?m.coal:m.enamel;
    for(let i=-3;i<=3;i++){
      const l=x+i*.291;
      stripe.quad(f(l-.12,high-.041,.988),f(l-.12,high-.305,1.48),f(l+.12,high-.305,1.48),f(l+.12,high-.041,.988));
    }
    box(f,stripe,x,high-.342,1.471,2.035,.098,.062);
  }
  if(id%5===2)condenser(m,f,x+r-.558,y+.363,1.001);
  if(id%4===3) {
    for(const u of [x-r+.213,x+r-.213])m.grey.strut(f(u,low+.194,.954),f(u,low+.114,1.58),.031);
    m.grey.strut(f(x-r+.074,low+.114,1.57),f(x+r-.074,low+.114,1.57),.035);
  }
}

function windows(m:Stock,f:Face,x:number,y:number,r:number,id:number,landing:boolean){
  const d=landing?.36:.053,low=y+(landing?.607:.859),h=low+(landing?1.859:1.526);
  const trim=id%11===0?m.grey:m.chalk;
  if(landing)box(f,m.ochre,x,y+storey/2,.142,2*r+.49,storey,.37);
  const lit=(id*3+Math.floor(y)+Math.floor(Math.abs(x)))%8===4;
  sheet(lit?m.shade:panes(m,id),f,low,h,x-r,x+r,d);
  sheet(m.dark,f,h,h+.087,x-r-.07,x+r+.07,d+.056);
  box(f,trim,x,low-.034,d+.019,2*r+.198,.093,.211);
  const count=r>.7?3:2;
  for(let i=0;i<=count;i++){
    const a=x-r+i*2*r/count;
    sheet(trim,f,low,h,a-.027,a+.027,d+.017);
  }
  if(id%3===0||landing)sheet(trim,f,h-.324,h-.287,x-r,x+r,d+.018);
  if(!landing&&id%6===1)condenser(m,f,x+r-.375,low-.394,.027);
  if(!landing&&id%5===0) {
    for(let i=-1;i<=1;i++)sheet(m.grey,f,low,h,x+.228*i-.016,x+.228*i+.016,d+.056);
    box(f,m.grey,x,h+.134,.232,r*2+.246,.083,.571);
  }
}

function facade(m:Stock,f:Face,row:BaiseArcade,south:boolean,seed:number) {
  const {w,bays}=row, pitch=(w-1.07)/bays;
  for(let i=0;i<bays;i++){
    const x=(i+.5-bays/2)*pitch,bay=south&&i%4!==2;
    const landing=!south&&i%4===1;
    for(let floor=0;floor<5;floor++){
      const id=i*17+floor*33+seed,y=podium+floor*storey;
      if(bay)loggia(m,f,x,y,pitch*.475,id);
      else windows(m,f,x,y,landing?.717:south?.92:i%2===0?.87:.58,id,landing);
    }
    if(i%4===0) {
      const u=x-pitch*.489;
      m.grey.strut(f(u,podium,.09),f(u,eave,.09),.109,6);
      for(let n=1;n<5;n++)m.chalk.strut(f(u,podium+storey*n,.09),f(u,podium+storey*n+.097,.09),.154,6);
    }
  }
  for(let i=1;i<5;i++){
    const h=podium+i*storey;
    sheet(m.dark,f,h-.041,h-.014,-w/2,w/2,.015);
  }
}

function roof(m:Stock,f:Face,{w,depth}:BaiseArcade){
  const r=w/2+.354,h=eave+.24,back=-depth-.35,edge=.35;
  const l=f(-r,h,back),a=f(-r,h,edge),b=f(r,h,edge),c=f(r,h,back);
  const u=f(-r+3.86,h+2.18,-depth/2),v=f(r-3.86,h+2.18,-depth/2);
  box(f,m.chalk,0,eave+.064,-depth/2,w+.84,.293,depth+.84);
  m.red.quad(a,b,v,u,0,0,18,4.8);
  m.red.quad(c,l,u,v,0,0,18,4.8);
  m.red.triangle(a,u,l);m.red.triangle(b,c,v);
  for(const [p,q]of [[a,u],[l,u],[u,v],[b,v],[c,v]])m.ridge.strut(p,q,.213,6);
  for(let j=0;j<4;j++){
    const x=w*(j-1.5)/4,d=-depth*.42;
    box(f,m.red,x,h+1.81,d,1.93,1.613,1.846);
    box(f,m.ridge,x,h+2.657,d,2.197,.136,2.094);
    box(f,m.coal,x,h+2.347,d+.932,1.36,.25,.072);
    box(f,m.chalk,x+.62,h+.664,-1.311,.379,1.31,.425);
    box(f,m.grey,x+.62,h+1.367,-1.311,.495,.114,.534);
  }
}

// The photographs predate the current shop tenancies. Use generic
// trade names, without identifying a business at a particular address.
function shops(m:Stock,font:Font,f:Face,row:BaiseArcade,seed:number) {
  const {w}=row,units=Math.round(w/6.6),pitch=w/units,left=-w/2;
  const jade=new Members(m.g,m.finish('Shop enamel',0x29665d,.21,.419,.045));
  const umber=new Members(m.g,m.finish('Brick fascia',0x873e32,.15,.421,.054));
  const sign=m.finish('Painted characters',0xf8ebc3,.147,.454,.292);
  box(f,m.dark,0,3.782,.296,w+.09,.319,1.012);
  const names=['花店','药房','水果','早点'];
  for(let j=0;j<units;j++){
    const x=left+(j+.5)*pitch,r=pitch/2,k=(j+seed)%4;
    const face=[umber,m.ochre,jade,m.coal][k];
    const gl=panes(m,j+seed);
    // Recessed display bays with light, returned side walls, a varied
    // back panel and stock behind the outer frame. No glazing overdraw.
    const open=(j+2*seed)%5!==3;
    const l=x-r+.193,h=x+r-.193;
    if(open){
      box(f,m.lamp,x,2.594,-.764,pitch*.568,.047,.159);
      box(f,m.shade,x,1.398,-1.045,pitch-.362,2.347,.096);
      box(f,gl,x,1.448,-.947,2.432,2.487,.114);
      box(f,m.coal,x,2.431,-.387,pitch-.359,.068,.749);
      for(const dir of [-1,1]){
        const u=x+dir*(1.052+r)*.49,d=r-1.094;
        box(f,face,u,.471,-.486,d,.599,.672);
        box(f,m.chalk,u,.799,-.467,d+.078,.076,.72);
        const levels=k===2?3:2;
        for(let n=0;n<levels;n++){
          const y=.856+.417*n;
          sheet(m.dark,f,y,y+.099,u-d*.49,u+d*.49,-.208);
          box(f,m.chalk,u,y,-.556,d,.049,.613);
          for(let i=0;i<4;i++){
            const a=u+d*(i-1.5)*.229;
            const colour=[m.ochre,m.peach,face,m.grey][(i+2*n+seed+j)%4];
            const t=.141+.048*((n+1+i+j)%4);
            sheet(colour,f,y+.028,y+t,a-d*.086,a+d*.086,-.341-.098*(i%2));
          }
        }
        box(f,m.coal,x+dir*.911,1.412,-.357,.035,2.375,.827);
      }
      sheet(gl,f,2.529,2.916,l,h,.059);
      sheet(m.windows[0],f,.203,.422,x-.883,x+.883,.059);
      sheet(m.shade,f,1.415,1.46,x-.877,x+.877,.064);
    }else{
      sheet(gl,f,.194,2.91,l,h,.059);
      for(let i=0;i<10;i++)sheet(m.grey,f,.21+i*.189,.244+i*.189,l,h,.069);
    }
    if(j%2===0)box(f,m.lamp,x,2.809,.527,pitch*.609,.068,.083);
    for(const u of [-r+.289,-.888,0,.888,r-.289]){
      box(f,m.coal,x+u,1.472,.107,.077,2.644,.14);
    }
    box(f,m.grey,x,.173,.128,pitch-.312,.111,.304);
    box(f,m.coal,x,2.467,.106,pitch-.361,.087,.151);
    for(const side of [-1,1])box(f,m.chalk,x+side*.121,1.277,.23,.033,.54,.073);
    box(f,face,x,3.257,.347,pitch-.051,.889,.854);
    if(j%2===0)printSign(m.g,f,font,names[(Math.floor(j/2)+seed)%names.length],[x,3.243,.797],1.671,.534,sign);
    else{
      const band=k===1?m.brick:m.chalk;
      for(let i=0;i<2;i++)sheet(band,f,2.925+i*.12,2.975+i*.12,x-r*.86,x+r*.86,.785);
    }
    box(f,m.brick,x-r+.196,1.44,.226,.369,2.853,.54);
    if(k===2||k===1){
      const a=x-r+.434,b=x+r-.438;
      face.quad(f(a,2.793,.294),f(a,2.491,1.387),f(b,2.491,1.387),f(b,2.793,.294));
      box(f,face,x,2.445,1.379,b-a,.129,.07);
      for(const u of [a+.16,b-.16])m.grey.strut(f(u,2.134,.104),f(u,2.44,1.345),.052);
    }
  }
  box(f,m.brick,-left-.191,1.447,.219,.379,2.891,.519);
  jade.flush();umber.flush();
}

function arcade(row:BaiseArcade,seed:number):ShanghaiSite {
  const {w,outline,depth,north}=row;
  return {key:row.key,ways:[],requires:[163798693],
    build(lots,material,font){
      const origin=outline[0],s=block('Baise terraces '+(seed+1),origin,lots,material),m=baiseFinish(s);
      const local=([x,z]:Point):Point=>[x-origin[0],z-origin[1]];
      const f=front(local(outline[0]),local(outline[1])),reverse=front(local(outline[2]),local(outline[3]));
      const ring:Plan=outline.map(local);
      botanySlab(s.g,ring,.169,m.dark.material);
      s.g.extrude({points:ring},2.606,eave+.068-2.606,m.ochre.material);
      box(f,m.ochre,0,1.386,-(depth+1.12)/2,w,2.491,depth-1.12);
      for(let i=0,n=Math.round(w/6.6);i<=n;i++){
        const x=(i/n-.5)*(w-.324);
        box(f,m.brick,x,1.379,-.514,.347,2.504,1.213);
      }
      for(const [a,b] of aprons(row)){
        const at=([x,z]:Point,y:number):[number,number,number]=>[x-origin[0],y+.65,z-origin[1]];
        const ac=at(a.curb,a.y),ae=at(a.edge,a.y),bc=at(b.curb,b.y),be=at(b.edge,b.y);
        if(Math.abs(ac[2]-ae[2])>.0001)m.dark.triangle(ac,north?ae:be,north?be:ae);
        if(Math.abs(bc[2]-be[2])>.0001)m.dark.triangle(bc,north?ac:be,north?be:ac);
      }
      facade(m,f,row,north,seed+3);
      facade(m,reverse,row,!north,seed+7);
      roof(m,f,row);shops(m,font,f,row,seed);
      for(const dir of [-1,1]){
        const end:Face=(u,y,d=0)=>f(dir*(w/2+d),y,-depth/2-dir*u);
        for(let i=0;i<5;i++){
          const y=podium+i*storey;
          windows(m,end,-1.43,y,.559,i+seed,false);
          windows(m,end,1.43,y,.616,i+seed+12,false);
          sheet(m.dark,end,y-.032,y+.022,-depth/2,depth/2,.024);
        }
        for(const x of [-4.43,3.52])m.grey.strut(end(x,.035,.107),end(x,eave,.107),.122,6);
        box(end,m.dark,0,3.782,.105,depth,.287,.293);
        box(end,m.brick,0,.385,.081,depth,.795,.191);
      }
      const entries=Math.round(w/12.71);
      for(let j=0;j<entries;j++){
        const x=w*((j+.5)/entries-.5);
        box(reverse,m.chalk,x,1.42,.136,2.56,2.89,.43);
        sheet(m.coal,reverse,.113,2.58,x-1,x+1,.358);
        sheet(m.grey,reverse,.113,2.58,x-.042,x+.042,.372);
        box(reverse,m.dark,x,2.903,.607,2.837,.164,1.406);
      }
      for(const batch of m.batches)batch.flush();
      return s.group();
    }};
}

export const baiseResidential=baiseArcades.map(arcade);
