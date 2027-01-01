import type { AlgFile } from '@cuberoot/shared/alg';
import { applyScramble } from '@cuberoot/shared/timer/reconstruct/state';
import { isCross } from '@cuberoot/shared/timer/reconstruct/cfop-detect';
import { f2lSlotFingerprint, isSlotSolved } from '@cuberoot/shared/timer/reconstruct/f2l-slots';
import { applyOneToken } from '@cuberoot/shared/timer/reconstruct/stage-segments';
import { reviewSlotYaw } from '@cuberoot/timer-ui/reconstruct/replay-view';
import { inViewerGrip } from './replay-practice-view';
import { outer } from './replay-outer-turns';

type Hit={diagram?:string;id:number;name:string;lines:string[];literal:string[];mirrored:boolean};
const views=new Map<string,'FR'|'FL'|'BL'|'BR'>([['Front Right','FR'],['Front Left','FL'],['Back Left','BL'],['Back Right','BR']] as const);
const indexes=new WeakMap<AlgFile,Map<string,Hit[]>>();

// The target has been rotated into FR. In this frame the other slots are
// DFL, DBL, DBR and FL, BR, BL in f2lSlotFingerprint's sticker ordering.
export function displacedPair(fp:string){
  const parts=/^([0-7]):([DFR]{3})\/([0-7]):(FR|RF)$/.exec(fp);
  if(!parts || new Set(parts[2]).size!==3)return;
  const corner=['ULB','UBR','UFL','URF','DFL','DFR','DBL','DBR'][+parts[1]];
  const edge=['UB','UL','UR','UF','FR','FL','BR','BL'][+parts[3]];
  if((corner.startsWith('U')||corner==='DFR') && (edge.startsWith('U')||edge==='FR'))return;
  return {corner,edge,down:corner[parts[2].indexOf('D')],front:edge[parts[4].indexOf('F')]};
}

// Reflection through the FR diagonal exchanges front/right and back/left.
// Only apply it to expanded outer turns, with the centres already fixed.
export function reflected(line:string){
  const swap:Record<string,string>={F:'R',R:'F',L:'B',B:'L',U:'U',D:'D'};
  return line.split(' ').map(m=>swap[m[0]]+(m.endsWith('2')?'2':m.endsWith("'")?'':"'")).join(' ');
}

function build(file:AlgFile){
  const index=new Map<string,Hit[]>();
  for(const c of file.cases){
    if(!c.id || !c.setup)continue;
    const setup=outer(c.setup);
    if(!setup)continue;
    // Return each documented holding angle to the setup frame first.
    // An unknown angle is not necessarily a yaw, so never guess its transform.
    const solutions=c.algs.flatMap((group,i)=>{
      const view=c.oriNames?.[i]?views.get(c.oriNames[i]):i===0?'FR':undefined;
      if(!view)return [];
      return group.flatMap(a=>{
        const turns=outer(a.alg);
        const line=turns && inViewerGrip(turns.join(' '),view);
        return line?[{line,literal:!/[MESxyzurfdlbw]/.test(a.alg)}]:[];
      });
    });
    // Advanced setups often break TWO slots. The pair in the library's
    // front-right slot is not necessarily the displaced pair being analysed.
    for(const slot of ['FR','FL','BL','BR'] as const){
      const normalized=inViewerGrip(setup.join(' '),slot);
      if(!normalized)continue;
      const start=applyScramble(3,normalized);
      const key=f2lSlotFingerprint(start,'FR');
      if(!key || !displacedPair(key) || !isCross(start) ||
        key!==f2lSlotFingerprint(applyScramble(3,c.setup+' '+reviewSlotYaw[slot]),'FR'))continue;
      const literal:string[]=[];
      const lines=solutions.flatMap(({line:alg,literal:direct})=>{
        if(!alg)return [];
        const line=inViewerGrip(alg,slot);
        if(!line)return [];
        const end=line.split(' ').reduce((f,m)=>applyOneToken(f,m),start);
        if(!isCross(end)||!isSlotSolved(end,'FR'))return [];
        if(direct)literal.push(line);
        return [line];
      });
      if(!lines.length)continue;
      for(const mirrored of [false,true]){
        const diagram=c.sticker?.kind==='f2l' && c.sticker.fl?slot+':'+c.sticker.fl:undefined;
        const hit={diagram,id:c.id,name:c.name,literal:mirrored?[]:literal,lines:mirrored?lines.map(reflected):lines,mirrored};
        let state=mirrored?applyScramble(3,reflected(normalized)):start;
        for(let i=0;i<4;i++){
          const fp=f2lSlotFingerprint(state,'FR');
          if(fp){
            const group=index.get(fp)??[];
            if(!group.includes(hit))group.push(hit);
            index.set(fp,group);
          }
          state=applyOneToken(state,'U');
        }
      }
    }
  }
  return index;
}

export function advancedPair(file:AlgFile,fp:string){
  if(!displacedPair(fp)||file.puzzle!=='3x3'||file.set!=='adv-f2l')return;
  let index=indexes.get(file);
  if(!index){index=build(file);indexes.set(file,index);}
  const hits=index.get(fp);
  if(!hits?.length)return;
  const direct=hits.filter(h=>!h.mirrored);
  const choices=direct.length?direct:hits;
  const names=[...new Set(choices.map(c=>c.name))];
  const ids=new Set(choices.map(c=>c.id));
  return {names,mirrored:!direct.length,id:ids.size===1?choices[0].id:undefined,
    mirrors:direct.length?hits.filter(c=>c.mirrored).map(({name,lines})=>({name,lines})):undefined,
    sources:choices.map(({id,name,lines,diagram})=>({id,name,lines,diagram})),
    literal:choices.flatMap(c=>c.literal),lines:[...new Set(choices.flatMap(c=>c.lines))]};
}
