import { displayCuberName } from '@cuberoot/shared/cuber-name-display';
import type { AssistantAnswer, AssistantMessage } from '@cuberoot/shared/site-assistant';
import { displayed } from './site_assistant_algorithm_request.js';
import { runDataTool, type JsonReader } from './site_assistant_tools.js';

const reconApi='https://api.cuberoot.me/v1/recon';
const normalizeMoves=(moves:string)=>moves.replace(/[()\s]/g,'').replace(/[’′]/g,"'");

// A last-layer tag identifies a candidate only. Match the moves in the annotated
// solution itself, including any AUF, before claiming a particular variant.
async function recordedVariants(personId:string,history:AssistantMessage[],read:JsonReader):Promise<AssistantAnswer|undefined>{
  const recent=displayed(history.slice(-5));
  const cards=recent?.groups.find(g=>g.puzzle==='3x3' && g.set==='pll')?.cards;
  if(!cards?.length || cards.length>4 || cards.some(c=>!/^[A-Z][abcdn]?$/i.test(c.name)))return;
  const list=await read(reconApi+'/list?wcaId='+personId);
  const rows=Array.isArray(list)?list:list?.rows??list?.recons;
  if(!Array.isArray(rows))return;
  const matches=(r:Record<string,unknown>,tag:string)=>r?.personId===personId && r.event==='3x3' && (!r.visibility || r.visibility==='public')
    && typeof r.id==='number' && Number.isSafeInteger(r.id) && r.id>0 && r.pll===tag;
  const records=await Promise.all(cards.map(async card=>{
    const tag='PLL-'+card.name;
    const row=rows.find(r=>matches(r,tag));
    if(!row)return;
    const detail=await read(reconApi+'/'+row.id).catch(()=>null);
    if(!detail||!matches(detail,tag)||detail.id!==row.id||detail.visibility!=='public'||typeof detail.solution!=='string')return;
    for(const line of detail.solution.split('\n')){
      const [moves,note]=line.split('//').map((s:string)=>s.trim());
      if(note!==tag || !moves || moves.length>240 || !/^[()URFDLBMESurfdlbxyz2w'’′\s]+$/.test(moves))continue;
      const same=normalizeMoves(moves)===normalizeMoves(card.alg);
      const source={id:'recon:'+row.id,title:tag+' #'+row.id,href:'/recon/'+row.id,read:true};
      const person=typeof detail.person==='string' && !/[\[\]<>\n]/.test(detail.person)?displayCuberName(detail.person,true):'';
      return {source,person,line:card.name+'（'+(same?'与卡片一致':'与卡片写法不同')+'） '+moves+' [['+source.id+']]'};
    }
  }));
  const found=records.filter(r=>r!==undefined);
  const name=found[0]?.person;
  return {answer:[found.length?(name?name+'的公开复盘中，':'')+'每种可核对的情况各取一例，保留前后调整。单次记录不能代表固定手顺。':'没有查到能逐步核对的公开手顺。',
    ...found.map(r=>r.line),found.length<cards.length?'其余情况暂未核实，可以提供具体复盘链接再核对。':''].filter(Boolean).join('\n'),
    sources:found.map(r=>r.source)};
}

export async function formulaGuidance(question:string,history:AssistantMessage[],read:JsonReader):Promise<AssistantAnswer|undefined>{
  const q=question.normalize('NFKC').replace(/\s/g,'').replace(/[。?!]+$/,'');
  if(/翻译|改写|不要公式|不需要公式|不用给公式/.test(q))return;
  const competitor=/^(?:其中|这里面|这几条里)?(\d{4}[a-z]{4}\d{2})(?:用|做)的(?:是)?哪(?:个|一?[条种套个])(?:手顺|公式)?$/i.exec(q);
  if(competitor)return recordedVariants(competitor[1].toUpperCase(),history,read);
  if(/(?:sq-?1|square-?1|方一)/i.test(q) && /拉尔斯|Lars/i.test(q) && /公式|手顺|算法/.test(q)){
    return {answer:'在 SQ-1 公式库里没找到名为「拉尔斯法」的条目。你要找的是哪个阶段？也可以补充英文名或给一条示例公式。',sources:[],
      clarificationOptions:[{label:'复形',reply:'展示 SQ-1 复形公式'},{label:'奇偶处理',reply:'展示 SQ-1 Parity 公式'},
        {label:'补充方法名或示例',reply:'SQ-1 的方法名或示例是 ',compose:true}]};
  }
  if(/^CLS(?:是干什么用的|是什么|有什么用|怎么用|用来做什么的)$/i.test(q)){
    return {answer:'CLS 用在棱块已经定向（EO 完成）、最后一组 F2L 只剩角块要放入时。用一条手顺把这个角放好，同时完成顶层角块定向（CO），之后还可能需要 PLL 排列顶层。 [[alg:cls]]',sources:[{id:'alg:cls',href:'/alg/3x3/cls',title:'CLS 公式库',read:false}]};
  }
  const fruf=/F[<〈]R[,、]U[>〉]F['’′]?/i;
  const rotation=/^(?:这|这个|这是|这个是|它是)?(?:为了)?(?:避免|减少|省去)转体(?:用的|的)?吗?$/.test(q)
    && fruf.test(history.filter(m=>m.role==='user').at(-1)?.content.normalize('NFKC').replace(/\s/g,'')??'');
  if(rotation || (fruf.test(q) && /什么时候|什么情况|什么用|什么意思|怎么用/.test(q))){
    const intro=rotation?'不一定。中间只用 R 和 U 可以减少换手，是否省去转体还要看持方和具体情况。':
      '如果你指的是公式库的 F〈R,U〉F\'，它表示先转 F，中间只用 R、U 的各种转法，最后用 F\' 收尾。可用于匹配的顶层定向等情况，例如 F R U R\' U\' F\'。具体用哪条要对照块的位置和朝向。';
    const note=!rotation && /[>〉]F(?!['’′])/i.test(q)?'你写的末步是 F，和 F\' 方向相反，若确实是 F 请补充完整手顺。':'';
    return {answer:intro+note+' [[alg:fruf]]',sources:[{id:'alg:fruf',href:'/alg/3x3/fruf',title:'F〈R,U〉F\' 公式库',read:false}]};
  }
  const blindBuffer=/3-?style/i.test(q) && /缓冲/.test(q) && /角块|UFR|UBR/i.test(q);
  const oneHand=/OH|单手/i.test(q) && /F2L/i.test(q) && /卡顿|停顿|不流畅|卡住/.test(q);
  if(blindBuffer && oneHand && /ZBLL/i.test(q) && /COLL/i.test(q) && /公式表|入口|公式库/.test(q)){
    const links=[['F2L 公式库','/alg/3x3/f2l'],['COLL','/alg/3x3/coll'],['ZBLL','/alg/3x3/zbll'],['盲拧公式库','/blddb']];
    const sources=links.map(([title,href],i)=>({title,href,id:'nav:drill'+i,read:false}));
    return {answer:'单手先慢拧 F2L（[[nav:drill0]]），做当前一对时找下一对，能连续衔接再加速。顶层棱已定向时，先练 [[nav:drill1]] 处理角，再按组学 [[nav:drill2]] 一步还原顶层。\n三盲 3-Style 角块常用 UFR（右上前）作缓冲，UBR（右上后）也可以。选定后保持编码、缓冲和公式表一致，在 [[nav:drill3]] 里按缓冲和目标贴纸查手顺。',sources,actions:sources,navigation:'choose'};
  }
  if(/四阶|4阶|4x4|4×4/i.test(q)&&/OLL/i.test(q)&&/PLL/i.test(q)&&/parity|特殊情况/i.test(q)
    && /公式|手顺/.test(q)&&/练习入口|训练入口|练习链接/.test(q)&& !/全部|不要|只给链接/.test(q)){
    const sets=['oll-parity','pll-parity'];
    const results=await Promise.all(sets.map(set=>runDataTool({tool:'algorithms',puzzle:'4x4',set,limit:1,display:'both'},'zh',read)));
    if(results.some(r=>!r.artifacts.some(a=>a.kind==='algorithms'&&a.cards.length)))return;
    const actions=sets.map((set,i)=>({id:'nav:'+set,href:'/alg/4x4/'+set+'/select',title:(i?'PLL':'OLL')+' Parity 练习'}));
    return {answer:'记法是单组翻棱看 [[nav:oll-parity]]，两组棱互换看 [[nav:pll-parity]]。',actions,navigation:'choose',
      sources:[...actions.map(a=>({...a,read:false})),...results.flatMap(r=>r.sources)],artifacts:results.flatMap(r=>r.artifacts)};
  }
}
