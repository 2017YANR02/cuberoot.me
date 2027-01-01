import type { Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { huabinProjection } from './space-shanghai-huabin-homes-windows';
import { yingtaiPorch } from './space-shanghai-huabin-homes-yt-plan';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

type Palette = Record<'entry'|'steel'|'stone'|'buff'|'plum'|'light'|'reveal'|'ivory'|'silver', Members>;

// A shallow stone return under the projecting head. The clear front
// panes reflect the path but do not use an apartment's lighting cells.
export function yingtaiPorchFront(f:Face,m:Palette,paving:number) {
  const {width,depth,soffit}=yingtaiPorch;
  const e=width/2, clear=e-.294, glass=depth-.137;
  const head=2.497, transom=2.104;
  const trim=(mat:Members,x:number,y:number,w:number,h:number,d:number,t:number)=>
    box(f,mat,x,y,d,w,h,t);
  // Recesses are closed on the sides, floor and ceiling, including
  // at the end of the exposed sidelight beside the narrower tower.
  sheet(m.reveal,f,paving,soffit,-clear-.029,clear+.029,.031);
  sheet(m.plum,f,paving,2.179,-.787,.787,.047);
  sheet(m.entry,f,paving+.034,head,-clear,clear,glass);
  trim(m.steel,0,paving+.022,clear*2,.048,.199,.411);
  trim(m.stone,0,(head+soffit)/2,width,soffit-head,depth/2,depth);
  trim(m.steel,0,head,2*clear,.071,glass,.105);
  trim(m.steel,0,transom,2*clear,.057,glass,.117);
  trim(m.steel,0,(transom+paving)/2,.037,transom-paving,glass,.066);
  for (const s of [-1,1]) {
    const x=s*(clear+e)/2;
    trim(m.stone,x,(paving+head)/2,e-clear,head-paving+.014,depth/2,depth);
    trim(m.steel,x,1.99,.191,.483,depth+.018,.047);
    trim(m.light,x,1.99,.122,.326,depth+.057,.038);
    trim(m.buff,s*1.62,1.201,.412,2.541,.077,.066);
    trim(m.steel,s*.843,(paving+head)/2,.063,head-paving+.011,glass,.124);
    trim(m.steel,s*(clear-.023),(paving+head)/2,.068,head-paving,glass,.104);
    trim(m.stone,s*(clear+.843)/2,paving+.143,clear-.828,.287,.207,.436);
    trim(m.silver,s*.127,1.037,.041,.658,glass+.109,.054);
    for (const y of [.751,1.318]) trim(m.steel,s*.127,y,.048,.039,glass+.054,.125);
    for (const y of [.932,1.031])
      sheet(m.silver,f,y,y+.021,s<0?-clear:.846,s<0?-.846:clear,glass+.013);
  }
  huabinProjection(f,m.ivory,m.stone,m.stone,-e-.14,e+.14,soffit,soffit+.246,1.266);
  huabinProjection(f,m.buff,m.buff,m.stone,-e-.192,e+.192,soffit+.246,soffit+.315,1.321);
  trim(m.steel,0,soffit-.015,width+.107,.052,1.195,.062);
  for (const x of [-1.292,1.292]) trim(m.light,x,soffit-.009,.282,.025,.863,.119);
}
