import { block, front, length, localFace, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import {
  luochengHomes, luochengHomesKey, luochengHomesOrigin, luochengHomesWall, luochengWallKey,
} from './space-shanghai-huabin-longchuan-luocheng-homes-plan';
import { luochengPoint } from './space-shanghai-huabin-longchuan-luocheng-plan';
import { surfaces, yard } from './space-shanghai-huabin-longchuan-rows';
import { longchuanYards } from './space-shanghai-huabin-longchuan-shells-plan';
import { upperFacade } from './space-shanghai-huabin-longchuan-upper';
import type { UpperRow } from './space-shanghai-huabin-longchuan-upper-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

type Trim=ReturnType<typeof surfaces>;
const local=([x,z]:Point):Point=>[x-luochengHomesOrigin[0],z-luochengHomesOrigin[1]];

// Along the roadside the lower windows have shallow steel grilles. Side
// returns and sill rails cast shadows distinct from the glazing behind.
function grille(m:Trim,f:Face,u:number,r:number,y:number,d:number){
  const n=Math.ceil(2*r/.193),x0=u-r,x1=u+r;
  for(let j=0;j<=n;j++){
    const x=x0+(x1-x0)*j/n;
    sheet(m.grey,f,y,y+1.724,x-.017,x+.017,d);
  }
  for(const k of [0,.308,1.42,1.705]){
    sheet(m.coal,f,y+k,y+k+.04,x0-.028,x1+.028,d+.015);
    for(const x of [x0,x1])m.grey.quad(f(x,y+k,d),f(x,y+k+.042,d),
      f(x,y+k+.042,d-.371),f(x,y+k,d-.371));
  }
}
function shades(m:Trim,row:UpperRow){
  const {pitch,east,angle,step,r,groups}=row;
  const p=localFace(...local(east),angle),f:Face=(u,y,d=0)=>p(u,y,r+d);
  for(const x of row.balconies)grille(m,f,x,row.projection*.427,pitch+1.219,1.135);
  for(let j=0;j<groups;j++)for(const sign of [-1,1]){
    const x=step*(-j-.5+.369*sign);
    grille(m,f,x,1.036,pitch+.985,.428);
    for(let k=2;k<6;k++) {
      const h=pitch*k+.974;
      box(f,m.dark,x,h,.233,2.096,.066,.516);
      sheet(m.coal,f,h+.213,h+.243,x-.998,x+.998,.434);
      for(const u of [-.959,.959])sheet(m.coal,f,h,h+.245,x+u-.017,x+u+.017,.434);
    }
  }
}
export const luochengHomeSites:ShanghaiSite[]=[
  {key:luochengHomesKey,ways:[],requires:[163798693],
    build(lots,material){
      const site=block('Luocheng flats',luochengHomesOrigin,lots,material),m=surfaces(site);
      const salmon=new Members(m.g,exteriorFinish(m.finish('Rose stucco',0xbf7364,.058,.834,.022),'dash'));
      for(const [i,row]of luochengHomes.entries()){
        upperFacade({...m,peach:salmon,enamel:m.ochre},row,i,local);
        shades(m,row);
      }
      for(const batch of [...m.batches,salmon])batch.flush();
      return site.group();
    },
  },
  {key:luochengWallKey,ways:[],requires:[163798693],
    build(lots,material,font){
      const site=block('Luocheng low wall',luochengHomesOrigin,lots,material),m=surfaces(site);
      const {start,end,offset}=luochengHomesWall;
      const a=local(luochengPoint(start,offset)),b=local(luochengPoint(end,offset));
      const w=length(a,b),f=front(b,a),n=Math.round(w/4.281),stride=w/n;
      box(f,m.brick,0,.286,0,w,.929,.241);
      box(f,m.dark,0,.763,0,w,.118,.316);
      for(let k=0;k<=n;k++){
        const u=-w/2+stride*k;
        box(f,m.brick,u,.902,0,.453,2.111,.459);
        box(f,m.dark,u,1.988,0,.503,.073,.512);
        if(k===n)break;
        const p=u+stride*.5,len=stride-.389;
        for(const y of [.967,1.652])box(f,m.chalk,p,y,0,len,.047,.082);
        for(let j=0;j<23;j++){
          const x=p+len*(j/23-.5)+len/46;
          const h=j%2?1.721:1.841;
          sheet(m.chalk,f,.81,h,x-.024,x+.024,.023);
          const rear:Face=(u,y,d=0)=>f(-u,y,-d);
          sheet(m.chalk,rear,.81,h,-x-.024,-x+.024,.023);
        }
      }
      const plot=new Plot(material,font,0,0,luochengWallKey+' garden');
      yard(m,plot,longchuanYards.findIndex(q=>q.key===luochengWallKey),local,plants=>{
        for(let u=start+.915;u<end;u+=1.193){
          const [x,z]=local(luochengPoint(u,offset-.922));
          plants.tuft(leaf.privet,x,-.082,z,1.714,.896+.124*Math.cos(u),3,.061);
        }
      });
      for(const batch of m.batches)batch.flush();
      return site.group();
    },
  },
];
