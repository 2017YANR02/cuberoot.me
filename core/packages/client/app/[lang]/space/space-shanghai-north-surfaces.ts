import type { Material } from 'three';
import type { block } from './space-shanghai-block';
import { outlineLight } from './space-shanghai-outline-light';
import { curtain } from './space-shanghai-curtain';
import { architecturalGlass } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { smoothShoulders } from './space-shanghai-loft';
import { Members } from './space-shanghai-tower-members';
import swatches from './space-shanghai-north-materials.json';

type Finish = [base:number,frame:number,infill:number,post:number,spandrel:number,depth:number,type:string];
type Site = ReturnType<typeof block>;
const colors=swatches as unknown as Record<string,Finish>;

function similar(a:number,b:number){
  const dr=(a>>16)-(b>>16),dg=(a>>8&255)-(b>>8&255),db=(a&255)-(b&255);
  return dr*dr+dg*dg+db*db;
}
const glazing=(id:string)=>id==='abBridge'||id==='glassRail'||id==='twSkylight';
const hotel=(id:string)=>['khPale','khCyan','khIndigo','moRoom','moCool','moEdge'].includes(id);
const shops=(id:string)=>['abEntry','khLobby','cmGround','cfAtrium','fxShop','dbSeat','moClear','twAtrium','boGF','pGlass','oneLobby','pfClear','azIn','jAtrium','gaClear','gaRiver','ptFront'].includes(id);

export function northSurfaces({g,finish}:Site) {
  const batches=new Map<string,Members>();
  const colours=new Map<string,number[]>();
  function batch(id:string,create:()=>Material){
    let q=batches.get(id);
    if(!q){q=new Members(g,create());batches.set(id,q);}
    return q;
  }
  // Use one batch for the small variations in the same anodised finish.
  // The measured elevation colours and any signage remain independent.
  function hardware(rgb:number,role='frame') {
    const set=colours.get(role)??[];
    const match=set.find(old=>similar(old,rgb)<(role==='frame'?1160:357));
    const c=match??rgb;
    if(!match){set.push(c);colours.set(role,set);}
    const tag=role+' '+c.toString(16);
    return batch(tag,()=>{
      if(role==='backdrop')return outlineLight(finish(tag,c,.37,.42,.089));
      if(role==='lit'||role==='wash')return outlineLight(finish(tag,c,.27,.43,role==='lit'?1.347:.342));
      if(role==='sign')return finish(tag,c,.217,.325,(c&255)>200?1.041:1.83);
      if(role==='clear')return architecturalGlass(finish(tag,c,.397,.213,.001));
      if(role==='glass')return curtain(finish(tag,c,.41,.21,.001),'laminate');
      if(role==='pv')return finish(tag,c,.483,.167,.023);
      if(role==='hedge')return bedding(finish(tag,c,.022,.781,.059));
      return finish(tag,c,.445,.364,.058);
    });
  }
  function skin(id:string) {
    const [c,frame,opaque,post,spandrel,depth,type]=colors[id];
    const clear=glazing(id);
    const glass=clear||/glass|IGU|glazing/.test(type);
    const surface=batch(id,()=>{
      if(clear)return architecturalGlass(finish(id,c,.397,.213,.001));
      if(glass){
        const profile=id.startsWith('fxFold')?'pleat':hotel(id)?'guestbay':shops(id)?'entrance':
          id.startsWith('fx')||id==='boSlope'||id==='cfGem'||id==='jCap'||id==='jLight'||id==='oneSky'?'crease':spandrel>.512?'bluecap':'laminate';
        return curtain(finish(id,c,.423,.209,.001),profile);
      }
      if(/louvres|screen|grilles|plant$/.test(type))return exteriorFinish(finish(id,c,.34,.35,.063),'louvre');
      if(/metal|aluminium/.test(type))return exteriorFinish(finish(id,c,.441,.353,.065),'aluminium');
      if(/paving|surfacing/.test(type))return exteriorFinish(finish(id,c,.077,.734,.076),id==='pkDeck'?'tarmac':'square');
      if(type==='plants')return bedding(finish(id,c,.025,.741,.036));
      if(type==='wood')return exteriorFinish(finish(id,c,.089,.627,.073),'timber');
      if(type==='roof')return exteriorFinish(finish(id,c,.234,.513,.044),'tile');
      if(type==='dark reveal'||type==='membrane')return finish(id,c,.07,.82,.025);
      return exteriorFinish(finish(id,c,.091,.511,.047),'cladding');
    });
    return {surface,glass,clear,frame,opaque,post,spandrel,depth};
  }
  function flush(){
    for(const [id,batch] of batches)batch.flush(id==='boSlope'?smoothShoulders:undefined);
  }
  return {skin,hardware,flush};
}
export type NorthPalette=ReturnType<typeof northSurfaces>;
