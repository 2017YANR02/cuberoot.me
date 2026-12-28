import {layerSymbols} from './site_assistant_layer_symbols.js';
import { tokenizeMoves, type ParsedMove } from '@cuberoot/shared/alg-notation';

type Message = {role:string; content:string};
type Example = {key:string; title:string; moves:ParsedMove[]};
type Operation =
  | {kind:'slice'; first:number; last:number}
  | {kind:'index'; index:number; reverse:boolean}
  | {kind:'count'|'positions'; matches:(move:ParsedMove)=>boolean};

const normalize = (s:string)=>s.replace(/[’′]/g,"'");
const format = /(?:不要说明[，,]\s*)?(?:请)?(?:只|仅)(?:给|写|回答|贴|回|发|要)(?:我|这段|那个|一个)?(动作|手顺|记号|数字|数值|编号|结果)[。.!！]?\s*$/;
const definition = /(?:(甲|乙|A|B)(?:式|公式|手顺)(?:[（(]([^（）()\n]{1,80})[）)])?|(?:我的|这条|这段)?(?:公式|手顺|转序))\s*(?:写的?是|是|为|[：:])?\s*(?:`([^`\n]+)`|「([^」\n]+)」|“([^”\n]+)”)/g;
const keyOf = (s:string) => s==='A'?'甲':s==='B'?'乙':s;
const literalMove = (s:string) => {
  const {moves,junk}=tokenizeMoves(normalize(s));
  return !junk.length && moves.length===1 && moves[0].raw===normalize(s) ? moves[0].raw : undefined;
};

function chineseOrdinal(s:string) {
  const digits='零一二三四五六七八九';
  if (s.length===1 && s!=='十') return String(digits.indexOf(s));
  const [tens,ones]=s.split('十');
  return String((tens?digits.indexOf(tens):1)*10+(ones?digits.indexOf(ones):0));
}

// Endpoints are one-based, with negative positions measured from the end.
type MoveRange = { first: number; last: number; text: string };

function requestedRange(question: string): MoveRange | undefined {
  const mixed = /(?:从前数|正数|从)?第\s*(\d+)\s*(?:个动作|步|手)(?:起|开始)?[，,\s]*(?:一直)?(?:抄|取)?(?:到|至)\s*(?:倒数|从后数)第\s*(\d+)\s*(?:个动作|步|手)/.exec(question);
  if (mixed) return { first: Number(mixed[1]), last: -Number(mixed[2]), text: mixed[0] };

  const edge = /(从头|开头|起头|最?前(?:面)?|结尾|末尾|尾部|最后(?:面)?|后面?)(?:的)?\s*(?:抄|取)?\s*(\d+)\s*(?:个动作|步|手)/.exec(question);
  if (!edge) return;
  const count = Number(edge[2]);
  return /尾|后/.test(edge[1])
    ? { first: -count, last: -1, text: edge[0] }
    : { first: 1, last: count, text: edge[0] };
}

function normalizeDeclarations(input: string): string {
  // Keep the entire unquoted field so an unknown token cannot silently truncate a formula.
  return input
    .replace(/(?:把)?第[一二](?:条|段)(?:公式|手顺)?记为([甲乙AB])\s*式/g, '$1式')
    .replace(/(手顺|公式)\s*([甲乙AB])(?=[，,：:。\s]|$)/g, '$2式')
    .replace(/([AB])\s+式/g, '$1式')
    .replace(/第([一二])(?:条公式|段手顺)(?:如下)?(?=\s*[：:])/g, (_, n) => n === '一' ? '甲式' : '乙式')
    .replace(/((?:[甲乙AB]式|手顺|公式)(?:如下)?\s*[：:])\s*([a-zA-Z0-9][^，,。！？?!；;\n`「“]{0,500})(?=[，,。！？?!；;\n]|$)/g,
      (_, prefix, field: string) => prefix.replace('如下', '') + '`' + field.trim() + '`');
}

function selection(question:string):Operation|undefined {
  const slices=[...question.matchAll(/第\s*(\d+)\s*(?:步|手)?\s*(?:至|到|[~～–])\s*第?\s*(\d+)\s*(?:步|手)/g)];
  const reverse=/(?:倒数|从后(?:往前)?数)\s*第\s*(\d+)\s*(?:个)?(?:记号|动作|步|手)/.exec(question);
  const direct=/第\s*(\d+)\s*(?:个)?(?:记号|动作|步|手)/.exec(question);
  const exact=/(?:「([^」]+)」|“([^”]+)”|`([^`]+)`)/g;
  const tokens=[...question.matchAll(exact)];
  if (slices.length || direct || reverse) {
    if (tokens.length || /半转|逆时针|顺时针|出现|次数|多少个|几个/.test(question)) return;
    if (slices.length===1 && !/倒数|从后/.test(question) && (question.match(/(?:至|到)\s*第?\s*\d+/g)?.length===1)) return {kind:'slice',first:+slices[0][1],last:+slices[0][2]};
    if (!slices.length && (reverse || direct) && (question.match(/第\s*\d+/g)?.length===1))
      return {kind:'index',index:Number((reverse ?? direct)![1]),reverse:!!reverse};
    return;
  }
  const positions=/第几(?:步|手)|哪些位置|位置编号/.test(question);
  const wantsCount=/几个|多少|几次|次数|个数|半转数|多几个|(?:只|现在|请)数|统计/.test(question);
  if (!positions && !wantsCount) return;
  if (tokens.length===1) {
    const token=literalMove(tokens[0][1] ?? tokens[0][2] ?? tokens[0][3]);
    if (!token || !/等于|相同|一样|完全匹配/.test(question) || /半转|四分之一|顺时针|逆时针/.test(question)) return;
    return {kind:positions?'positions':'count',matches:move=>move.raw===token};
  }
  if (tokens.length) return;
  const counterClockwise=/逆时针(?:的)?(?:四分之一转|90(?:度|°))/.test(question);
  const normalized=question.replace(/半转不算|不(?:计|算)半转/g,'');
  const half=/180(?:度|°)|半转/.test(normalized);
  const clockwise=/顺时针(?:的)?(?:四分之一转|90(?:度|°))/.test(question);
  if (Number(counterClockwise)+Number(clockwise)+Number(half)!==1) return;
  return {kind:positions?'positions':'count',matches:half?move=>Math.abs(move.amount)===2:move=>move.amount===(clockwise?1:-1)};
}

function applyTurn(input:string,examples:Map<string,Example>,previous?:Example) {
  if (input.length>2400) return;
  const suffix=format.exec(input);
  let q=normalizeDeclarations(normalize(suffix ? input.slice(0,suffix.index) : input));
  // Unsupported presentation contracts and compound operations need the normal planner.
  if (/只(?:给|写|用|要)|仅(?:用|需|输出)|JSON|表格|卡片|链接|示意图|英文|请举例|说明原因/i.test(q)) return;
  const definitions=[...q.matchAll(definition)];
  let current=previous;
  for (const m of definitions) {
    const {moves,junk}=tokenizeMoves(m[3] ?? m[4] ?? m[5]);
    if (junk.length || !moves.length || moves.length>200 || moves.some(move=>![1,2].includes(Math.abs(move.amount)))) return;
    const key=keyOf(m[1] ?? 'current');
    current={key,title:m[2]??'',moves};
    examples.set(key,current);
    q=q.replace(m[0],'');
  }
  if (!current) return;
  if (definitions.length && !q.replace(/[，。！？?!、:：；;\s]/g,''))
    return {answer:undefined,current};
  // An explicit title belongs to its alias. Refuse contradictory bindings.
  for (const m of q.matchAll(/([甲乙AB])式[（(]([^）)]+)[）)]/g)) {
    if (examples.get(keyOf(m[1]))?.title!==m[2]) return;
    q=q.replace(m[0],m[1]+'式');
  }
  // Preserve standalone titles as references; drop only explicitly dismissed ones.
  for (const ex of [...examples.values()].sort((a,b)=>b.title.length-a.title.length)) {
    if (!ex.title || !q.includes(ex.title)) continue;
    q=q.split('放下'+ex.title).join('').split('不用'+ex.title).join('');
    if (q.includes(ex.title)) {
      if (ex.key==='current') return;
      q=q.split(ex.title).join(ex.key+'式');
    }
  }
  q=q.replace(/[AB](?=式)/g,s=>keyOf(s));
  q=q.replace(/(第|(?:至|到)(?=[一二三四五六七八九十]+[步手]))(十[一二三四五六七八九]?|[一二三四五六七八九]十[一二三四五六七八九]?|[一二三四五六七八九])(?=[个步手至到])/g,
    (_,prefix:string,numeral:string)=>prefix+chineseOrdinal(numeral));
  q=q.replace(/(前(?:面)?|后(?:面)?|头|尾)(?:的)?(两|十[一二三四五六七八九]?|[一二三四五六七八九])(?=步|手|个动作)/g,
    (_, prefix: string, count: string) => prefix + (count === '两' ? '2' : chineseOrdinal(count)));
  const range = requestedRange(q);
  if (range) {
    q = q.replace(range.text, '');
    if (requestedRange(q) || /第\s*\d|倒数|先后|再把|再取|之外|以外|以前|以后|之前|之后|不计入|不包含|不包括/.test(q)) return;
  }
  // A single value cannot cover an additional requested explanation, goal or edit.
  if (/翻译|改写|如果|假如|假设|改为|改成|换成|交换|排序|原理|演示|画|附上|化简|合并|镜像|逆公式|求逆|排除|除了|去掉|只看外层|忽略|跳过|展开|替换|删|插入|为什么|解释|角度|多少度|哪个面|是否|是不是|对吗|分别|同时|另外|顺便|并给|再求|再算|再数|第[一二三四五六七八九十](?![条段])/.test(q)) return;
  if (/前(?:面)?[两一二三四五六七八九十0-9]+(?:步|手)|后[两一二三四五六七八九十0-9]+(?:步|手)|(?:到|至)(?:最后|末尾|结尾)|左手|右手|外层|内层|宽转|转体|旋转|总步数|总手数|动作总数|长度|乘以|除以|绝对值|顺序反过来|不包含|不含|不包括|除了|去重|至少|至多|偶数|奇数|开始数到/.test(q)) return;
  if (/[丙丁戊己庚辛壬癸]式|从零|从0|加起来|合计|一共几度|(?:半转|180度)(?:除外|以外)|除半转外/.test(q)) return;
  const calculation = selection(q);
  // Unrecognized restrictions must fall through, even when the output format asks for moves.
  if (range && /倒序|反序|倒着|逆序|相反|总共|一共|多少|几次|几个|偶|奇|[「“`]/.test(q) && !calculation) return;
  if (range && !calculation && !/^(动作|手顺|记号)$/.test(suffix?.[1] ?? '') && !/抄|怎么写|摘出|截取|原样/.test(input)) return;
  if (range && /能否|能不能|适合|建议|怎么练|如何|要不要|吗|并且|然后|还要|做完后|逆序|倒序|反过来|倒着/.test(q)) return;
  if (range && calculation && calculation.kind !== 'count') return;
  const op: Operation | undefined = calculation ?? (range && {kind:'slice',first:range.first,last:range.last});
  if (!op) return;
  if (suffix) {
    const wantsMoves=/动作|手顺|记号/.test(suffix[1]);
    if (suffix[1]!=='结果' && wantsMoves!==(op.kind==='slice' || op.kind==='index')) return;
    if (suffix[1]==='编号' && op.kind!=='positions') return;
  }
  // Unquoted move symbols can qualify a count or introduce a second operand.
  if (/[a-zA-Z]/.test(q.replace(/「[^」]+」|“[^”]+”|`[^`]+`/g,''))) return;
  const compares=[...q.matchAll(/([甲乙])(?:式)?(?:的)?(?:半转数|次数)?\s*(?:减(?:去)?|比)\s*([甲乙])(?:式)?/g)];
  if (compares.length) {
    if (range || op.kind!=='count' || compares.some(m=>m[1]!==compares[0][1] || m[2]!==compares[0][2])) return;
    const left=examples.get(compares[0][1]),right=examples.get(compares[0][2]);
    if (left && right) return {answer:String(left.moves.filter(op.matches).length-right.moves.filter(op.matches).length),current};
    return;
  }
  const ordered = [...examples.keys()];
  q=q.replace(/第([一二])(?:条|段)(?:公式|手顺)?/g, (_, ordinal: string) => {
    const key = ordered[ordinal === '一' ? 0 : 1];
    return key === '甲' || key === '乙' ? key + '式' : '未知式';
  });
  if (q.includes('未知式')) return;
  const focused=q.replace(/(?:不是|放下|不用)(?:刚贴的)?[甲乙]式/g,'');
  const aliases=new Set([...focused.matchAll(/([甲乙])式/g)].map(m=>m[1]));
  if (aliases.size>1 || /(?:减去|差值|相差|差几个|比.*多几个)/.test(q)) return;
  if (!aliases.size && examples.size>1 && /原式|最初|第一条|之前那条/.test(q)) return;
  if (aliases.size===1) current=examples.get([...aliases][0]);
  if (!current) return;
  let moves=current.moves;

  if (range) {
    const position = (n: number) => n < 0 ? moves.length + n + 1 : n;
    const first=position(range.first), last=position(range.last);
    if (range.first===0 || range.last===0 || first<1 || first>last || last>moves.length) return;
    moves=moves.slice(first-1,last);
  }
  let answer:string;
  switch (op.kind) {
    case 'index': {
      const pos=op.reverse?moves.length-op.index:op.index-1;
      if (op.index<1 || pos<0 || pos>=moves.length) return;
      answer=moves[pos].raw;
      break;
    }
    case 'slice':
      if (range) {
        answer=moves.map(m=>m.raw).join(' ');
        break;
      }
      if (op.first<1 || op.first>op.last || op.last>moves.length) return;
      answer=moves.slice(op.first-1,op.last).map(m=>m.raw).join(' ');
      break;
    case 'positions':
      if (/(?:从\s*0|零基)/.test(q)) return;
      answer=moves.flatMap((m,i)=>op.matches(m)?[i+1]:[]).join(',') || '无';
      break;
    case 'count':
      answer=String(moves.filter(op.matches).length);
  }
  return {answer,current};
}

/** Read the supplied notation literally. Keep isolated examples distinct from case lookups. */
// Resolve identification separately from lesson navigation. The
// geometric descriptors apply only to ordinary three-layer pieces.
export function pieceContrast(question:string){
  const text=question.replace(/\s/g,'');
  const catalog={
    中心块:'在每个面的正中央，只有一种外露颜色',
    棱块:'在两个面的交界处，能看到两种颜色',
    角块:'在三个面相交的顶角，能看到三种颜色'
  };
  const names=text.match(/中心块|棱块|角块/g) as (keyof typeof catalog)[] | null;
  if(!names || names.length<2 || new Set(names).size!==names.length ||
    !/(?:三阶|3[x×]3)/i.test(text) || !/怎么分|区分|区别|不同|分辨|辨认/.test(text) ||
    !/位置/.test(text) || !/颜色|色数/.test(text) ||
    /几|数量|多少|一共|为什么|哪个|英文|翻译|公式|步骤|复原|教程|链接|盲拧|二阶|四阶|高阶|列出|表格|打开|转动/.test(text))return;
  return names.map(name=>name+catalog[name]).join('，')+'。';
}

// Adjacent powers of a single face can be combined without assuming a cube orientation.
function cancelledSetup(question:string,history:readonly Message[]) {
  const pair=/^打乱\s+([URFDLB2'’′ ]+)[，,]\s*(?:用|再做)\s*([URFDLB2'’′ ]+)\s*(?:接着转)?[，,]?(?:能|可以)回到(?:起始|初始)状态吗[？?。]?$/;
  const follow=/^(?:如果|那)?(?:上题|刚才)?只做\s*([URFDLB2'’′ ]+)[，,]\s*还剩哪个动作没抵消[？?。]?$/;
  const next=follow.exec(question.trim());
  const input=pair.exec(next ? (history.filter(m=>m.role==='user').at(-1)?.content.trim()??'') : question.trim());
  if(!input)return;
  const tokens=normalize(input[1]+' '+(next?.[1]??input[2])).trim().split(/\s+/);
  const stack:{face:string;turns:number}[]=[];
  for(const token of tokens) {
    if(!/^[URFDLB](?:2|')?$/.test(token))return;
    const face=token[0], turns=token.endsWith("'")?3:token.endsWith('2')?2:1;
    const top=stack.at(-1);
    if(top?.face===face) {top.turns=(top.turns+turns)%4;if(!top.turns)stack.pop();}
    else stack.push({face,turns});
  }
  if(!stack.length)return next?'所有动作都已抵消。':'能，两段手顺相接后逐步抵消，回到起始状态。';
  if(next && stack.length===1)return '剩下 '+stack[0].face+['','','2',"'"][stack[0].turns]+'。';
}

// Compare powers of a single face turn modulo four. Do not reduce a
// sequence on different axes, a slice, or an indexed algorithm.
export function facePowers(question:string):string|undefined{
  const q=normalize(question).replace(/\s+/g,'').replace(/^(?:在)?(?:三阶(?:魔方)?|魔方)(?:里|上|中)?/,'');
  if(q.length>90 || !/[URFDLB]/.test(q))return;
  // Presentation context and a request for the viewing axis do not
  // introduce another move. Canonicalize only an isolated move token.
  const axis=/^(?:的)?(?:公式|手顺|记号)?(?:里面|里|中)?([URFDLB]2?'?)(?:表示什么|是什么|(?:是)?转(?:多少|几)度)(?:[?？，,](?:要)?(?:对着|正对|从)哪一?面看)?[?？。]?$/.exec(q);
  if(axis)return facePowers(axis[1]+'的方向');
  // Canonicalize isolated notation queries before the educational or
  // glossary readers. Both operands must be explicit bare face turns.
  const angleOnly=/^(?:单独|只|仅)(?:转|拧|做)([URFDLB]2?'?)(?:的话)?(?:需要|要|转)?(?:多少度|几度)[?？。]?$/.exec(q);
  if(angleOnly)return facePowers(angleOnly[1]+'的角度');
  // Distinguish the face that defines a move from the observer's
  // current viewpoint. For a half turn both senses are equivalent.
  const viewpoint=/^(?:那|那么)?([URFDLB]2?'?)是(?:从|正对|面对)(自己这(?:一)?面|[上下左右前后顶底背]面)看(逆时针|顺时针)吗[?？]?$/.exec(q);
  if(viewpoint){
    const [,move,observer,direction]=viewpoint;
    const face=observer.startsWith('自己')?'F':layerSymbols[observer[0]];
    const opposite='DURLBF'['UDLRFB'.indexOf(move[0])];
    if(face===move[0] || face===opposite){
      const rule=facePowers(move+'的方向');
      if(!rule)return;
      if(move.includes('2'))return rule;
      const apparent=move.includes("'")!==(face===opposite)?'逆时针':'顺时针';
      return (direction===apparent?'是。':'不是。')+(observer.startsWith('自己')?'按标准持方，朝向自己的是前面 F。':'')+rule+(face===opposite?'从相对面看，视觉方向是'+apparent+'。':'');
    }
  }
  // Adjacent named generators form a list of independent definitions
  // when the user asks about their viewpoints, not a move sequence.
  const axes=/^(?:的)?([URFDLB]2?'?(?:[和与跟、][URFDLB]2?'?){1,5})(?:各自|分别)?(?:从哪(?:里|边|面)看|怎么看|看哪个面|从什么方向看)[，,]?(?:各自|分别)?(?:方向|转向|顺逆时针)(?:怎么|怎样|如何|有何)(?:看|判断|区分|区别)[?？。]?$/.exec(q);
  if(axes)return axes[1].split(/[和与跟、]/).map(token=>facePowers(token+'的方向')).join('');
  const contrast=/^(?:在这个视角|正对该面|从该面看|从正面看)?(?:只做|转|做)?(?:一次)?([URFDLB]2?'?)(?:与|和|跟)(?:做|转|拧)?(?:一次)?([URFDLB]2?'?)[，,]?(?:的)?(?:转向|方向)(?:有什么|有何|怎么|怎样)?(?:不同|区别|区分)[？?。]?$/.exec(q);
  if(contrast && contrast[1][0]===contrast[2][0] && !q.startsWith('从正面看'))
    return contrast.slice(1).map(n=>facePowers(n+'的方向')).join('');
  // Bind the reference frame to the face. From an arbitrary camera
  // position, left/right is ambiguous, so do not infer a grip or fingertip.
  const pair=/^(?:请|帮我|能|解释|一下|讲清楚|的|正对|三阶|顶面|底面|看|,|，)*(?:公式|手顺)?([URFDLB]'?)(?:和|与|跟)([URFDLB]'?)(?:分别|各自|各是|转九十度|要|从|正对|哪边|哪面|看|顺逆|方向|顺时针|逆时针|怎么|拧|判断|角度|几度|吗|呢|[，,？?。])+$/.exec(q);
  if(pair && /哪边|哪面|方向|顺逆|角度|几度/.test(q)){
    if(q.includes('顶面') && !pair.slice(1).every(m=>m.startsWith('U')) ||
       q.includes('底面') && !pair.slice(1).every(m=>m.startsWith('D')))return;
    const both=pair.slice(1).map(t=>facePowers(t+'的方向'));
    if(both.every(Boolean))return both.join('');
  }
  const view=/^([URFDLB]2?'?)[，,]?(?:从|正对)(?:魔方的?)?([上下左右前后顶底背])面(?:外侧)?(?:正对着?)?看[，,]?是?(?:逆时针还是顺时针|顺时针还是逆时针|什么方向)[？?。]?$/.exec(q);
  if(view && layerSymbols[view[2]]===view[1][0])
    return facePowers(view[1]+'的方向');
  const meaning=/^(?:公式|手顺|转法|只做|只拧|转动)?(?:里|中)?的?([URFDLB]2?'?)(?:一次|，|,|的|要|需要|应该|应|怎样|怎么|如何|按|从|正对|该|哪个|哪一面|视角|判断|看|还是|[上下前后左右顶底]面|才|不容易|弄反|转动|转|拧|是|表示|朝|哪边|哪面|向|方向|角度|多少度|几度|算|顺时针|那|面|这|个|吗|[?？。])+$/.exec(q);
  if(meaning && /方向|多少度|几度|视角/.test(q) && !/顺时针吗|逆时针吗/.test(q)){
    const label=meaning[1];
    const face=({U:'顶',D:'底',L:'左',R:'右',F:'前',B:'后'} as Record<string,string>)[label[0]];
    const angle=label.includes('2')?'转180°，两种方向结果相同':label.endsWith("'")?'逆时针转90°':'顺时针转90°';
    return '从'+face+'面外侧正对该面看，'+label+' 表示'+angle+'。';
  }
  function term(s:string){
    // A face word is a redundant constraint. Never strip it unless
    // every occurrence of the generator agrees with the named face.
    s=s.replace(/^(?:那|若|如果)?(?:这里)?(?:换成|改成|从初始状态)?/,'');
    const face=/^([上下左右前后])面/.exec(s);
    if(face){
      if(!s.includes('URFDLB'['上右前下左后'.indexOf(face[1])]))return;
      s=s.slice(2);
    }
    const a=/^(?:只)?(?:连续|重复|连)?(?:做|转)?([一二两三四五六七八九]|\d{1,3})(?:次|遍|个)([URFDLB]2?'?)$/.exec(s);
    const b=/^([URFDLB]2?'?)(?:(?:连续|重复|连)?(?:做|转)?([一二两三四五六七八九]|\d{1,3})(?:次|遍|个))?$/.exec(s);
    const label=a?.[2]??b?.[1];
    if(!label)return;
    const count=a?.[1]??b?.[2]??'1';
    const n=Number(count)||'零一二三四五六七八九'.indexOf(count.replace('两','二'));
    if(n<1)return;
    const amount=label.includes('2')?2:label.endsWith("'")?3:1;
    const power=n*amount%4;
    const rotation=['回到原位','顺时针90°','旋转180°','逆时针90°'][power];
    return {face:label[0],power,description:(n===1?label:n+' 次 '+label)+(n>1?' 的净效果为':' ')+rotation};
  }
  // Reduce a comparison with the identity through the same group action
  // used for equality, independent of word order and notation direction.
  const initial=/^(?:如果|假如|若)?(?:改成|换成|改为)?([^，,。？?]{2,16}?)(?:呢|后)?[，,]?(?:状态|结果|魔方)?(?:和|跟|与)(?:初态|开始前|起初|原来|初始状态|原状态)(?:相比)?(?:有差异|有区别|相同|一样|一致|不同|有变化)(?:吗|么)?[？?。]?$/.exec(q);
  const net=initial && term(initial[1]);
  if(net)return (net.power?'不同。':'相同。')+net.description+'。';
  // An explicit total supersedes the increment. Require a single named
  // generator; never conflate a mixed algorithm with a repeated turn.
  const combined=/^(?:再|又)?(?:接|做|转|重复|加)([一二两三四五六七八九]|\d{1,3})(?:次|遍|个)([URFDLB]2?'?)[，,](?:合计|总共|一共)([一二两三四五六七八九]|\d{1,3})(?:次|遍|个)(?:会怎样|会怎么样|的净效果是什么|结果如何|转了多少度)[？?。]?$/.exec(q);
  if(combined){
    const times=(v:string)=>Number(v)||'零一二三四五六七八九'.indexOf(v.replace('两','二'));
    const n=times(combined[3]),extra=times(combined[1]);
    const net=term(combined[3]+'次'+combined[2]);
    if(net && n && extra && n>=extra)return '正对要转的面，'+net.description+'。'+
      (net.power?'净效果相当于'+net.face+['','','2',"'"][net.power]+'。':'魔方回到这组动作开始前的状态。');
  }
  const restore=/^([^，,]{2,15}?)[，,]?(?:会|能|可以)(?:复原|恢复|回)(?:到)?(?:操作|动作|转动|开始)(?:开始)?前(?:的状态)?吗[?？。]?$/.exec(q);
  if(restore){
    const result=term(restore[1]);
    if(result)return (result.power?'不能。':'能。')+result.description+'。';
  }
  const repeat=/^([URFDLB]2?'?)(?:再|又)(?:做|转|接)(?:一次|一个)?\1[，,]?(?:会|能|可以)?(?:复原|回)(?:到)?(?:这串动作|这组动作|操作|转动)?开始前(?:的状态)?吗[?？。]?$/.exec(q);
  if(repeat){
    const pair=term('两次'+repeat[1])!;
    return (pair.power?'不会。':'会。')+pair.description+'。';
  }
  const equality=/^([^，,。？?]{1,18}?)(?:也)?(?:等于|等价于|相当于)([URFDLB]2?'?)吗[？?。]?$/.exec(q);
  if(equality){
    const a=term(equality[1]),b=term(equality[2]);
    if(!a || !b)return;
    return (a.face===b.face && a.power===b.power?'相同。':'不同。')+a.description+'，'+b.description+'。';
  }
  const compare=/^(?:那么|那|请问|如果|若)?(?:只做|改做|换成|改成)?([^，,。？?]{1,18})[，,]?(?:和|跟|与)([^，,。？?]{1,18}?)的?(?:最终|最后|转完的)?(?:结果|状态)?(?:(?:是一个动作|净?效果相同|净?效果一样|一样|相同|等价)吗|(?:效果)?是否(?:相同|一样|等价))[？?。，,]?(?:各是多少度|各转多少度|分别是多少度|为什么|为何|说明原因)?[？?。]?$/.exec(q);
  if(compare){
    const operand=(text:string)=>term(text.replace(/^(?:刚才|原来|之前)的?/,'')
      .replace(/普通的?(?=[URFDLB]$)/,'').replace(/连着/g,'连续'));
    const a=operand(compare[1]),b=operand(compare[2]);
    if(!a || !b)return;
    const same=a.power===b.power && (a.face===b.face || !a.power);
    return (same?'净效果相同。':'净效果不同。')+'正对各自要转的面，'+a.description+'，'+b.description+'。';
  }
  // A return to the starting state has distance zero for any identity
  // power. Non-identity distances depend on the requested move metric.
  const distance=/^(?:换成|改成|只做|如果做)?([^，,。？?]{1,16})[，,](?:还)?(?:差|需要|要)几步(?:才)?(?:能)?回到(?:初始|开始时|原来|起始)的?状态[？?。]?$/.exec(q);
  const unit=distance && term(distance[1]);
  if(unit && !unit.power)return unit.description+'，还需要 0 步。';
  const power=/^(?:保持(?:观察方向|视角|朝向)(?:不动|不变)[，,])?(?:改成|改为|换成|换为|同一个面|同一面|同理|那么|那|再)?[，,]?([^，,。？?]{1,18}?)[，,]?(?:(?:和|与|跟)(?:哪个|哪一|什么)(?:个)?(?:单步|动作|转动|记号)(?:相同|等价|一样)|(?:相当于|等于|等价于)(?:哪个|哪一|什么)(?:个)?(?:单步|动作|转动|半圈记号|记号)?(?:动作)?|(?:能|可以)?用(?:哪个|什么)记号(?:简写|表示)|(?:对应的?)?(?:单步|记号|动作)(?:怎么写|如何表示))[？?。]?$/.exec(q);
  // Bind an optional face reference to the same generator and reject
  // mismatched reference frames, even when the net power is zero.
  const expression=/^(?:再问下|再问一下|请问)?(?:(?:只考虑|只看|正对|面向)([上下左右前后])面[，,])?(?:那|那么)?([^，,。？?]{1,18}?)(?:呢)?[，,]?(?:(?:等价于|相当于|等于)(?:什么|哪个)记号|(?:最后|最终|结果)?(?:能|会|是否|会不会)?(?:改变状态|回到?原位|回到原状|复原|抵消)(?:吗)?)[？?。]?$/.exec(q);
  const repeated=power ? term(power[1]) : expression && term(expression[2]);
  if(expression?.[1] && repeated && '上右前下左后'['URFDLB'.indexOf(repeated.face)]!==expression[1])return;
  if(repeated){
    const label=['不转',repeated.face,repeated.face+'2',repeated.face+"'"][repeated.power];
    return '正对要转的面，'+repeated.description+'，相当于'+label+'。'+(expression && !repeated.power?'最终状态不变。':'');
  }
  const effect=/^([^，,。？?]{1,18}?)[，,]?(?:会是什么效果|是什么效果|转了多少度|净转角是多少|相当于什么)[？?。]?$/.exec(q);
  const item=effect && term(effect[1]);
  if(item)return '正对要转的面，'+item.description+'。';
}

export function notationReadingAnswer(question:string,history:readonly Message[]) {
  const powers=facePowers(question);
  if(powers)return powers;
  const repetitions=/^(?:在)?(?:三阶(?:魔方)?上)?(?:连续|重复)(?:做|转)\s*([一二三四五六七八九]|\d{1,3})\s*(?:次|个)\s*([URFDLB])([2'’′]?)[，,](?:最后)?(?:和|跟)(?:起始|原来|初始)状态(?:一样|相同)吗[？?。]?$/.exec(question.trim());
  if(repetitions) {
    const count=Number(repetitions[1]) || '零一二三四五六七八九'.indexOf(repetitions[1]);
    const quarterTurns=count*(repetitions[3]==='2'?2:repetitions[3]?3:1);
    return (quarterTurns%4===0?'一样，':'不一样，')+count+' 次 '+repetitions[2]+repetitions[3]+' 的净转角为 '+((quarterTurns%4)*90)+'°。';
  }
  const cancelled=cancelledSetup(question,history);
  if(cancelled)return cancelled;
  if (!/第|(?:头|前|尾|后)(?:面)?(?:的)?(?:抄|取)?\s*[两一二三四五六七八九十0-9]|半转|180[度°]|四分之一|90[度°]|完全相同|完全等于|出现/.test(question)) return;
  const examples=new Map<string,Example>();
  let current:Example|undefined,result:ReturnType<typeof applyTurn>;
  for (const q of [...history.filter(m=>m.role==='user').map(m=>m.content),question]) {
    result=applyTurn(q,examples,current);
    current=result?.current;
    if (!result) examples.clear();
  }
  return result?.answer;
}

// Reconstruct a single face token from edits, then reuse the ordinary
// interpreter. Stop on multi-token input, a change of cube, or prose that
// could change the frame of reference.
export function faceRevision(turns:string[]){
  if(turns.length<2 || turns.length>6)return;
  let label='';
  for(const [i,t] of turns.entries()){
    const q=normalize(t).replace(/\s/g,'');
    if(q.length>65 || /镜像|转体|相机|逆公式|换手|不同|假设|视图|仍然|四阶|顺序|复合|手指|手法|新问题|对比|为什么|请解释|从前面看后面/.test(q))return;
    const token=/^(?:三阶(?:魔方)?|魔方)?(?:换成|改成|换到|改为|那|如果是)?([URFDLB]2?'?)[，,]?(?:表示|朝|的|哪个|哪面|哪边|哪一面|怎么|转|拧|几度|多少度|向|方向|从|哪里|观察|才对|正对|视角|呢|看|[。？?，,])+$/i.exec(q);
    if(token && /^[URFDLB]/.test(token[1])){
      label=token[1];
      continue;
    }
    if(!i || !label)return;
    const edit=/^(去掉|去除|删掉|加上|加)(?:这个|那个)?撇(?:号)?(?:[，,](?:只写|只给)?(?:它|这个动作)?(?:现在)?(?:的)?(?:动作说明|方向|转法|含义))?[。？?]?$/.exec(q);
    if(edit && !label.includes('2')){
      const add=edit[1].startsWith('加');
      if(add===label.endsWith("'"))return;
      label=label[0]+(add?"'":'');
      continue;
    }
    const repeat=/^(?:把)?(?:这个动作|它|刚才的动作)(?:连续|重复|连)?(?:做|转|拧)?([一二两三四五六七八九]|\d{1,3})次[，,]?(?:用|写成|给出|只写)(?:最短|最简)?记号(?:写|表示)?[。？?]?$/.exec(q);
    if(i!==turns.length-1 || !repeat)return;
    const count=Number(repeat[1])||'零一二三四五六七八九'.indexOf(repeat[1].replace('两','二'));
    if(count<=0)return;
    const power=label.includes('2')?2:label.endsWith("'")?3:1;
    return ['不转',label[0],label[0]+'2',label[0]+"'"][(power*count)%4];
  }
  return facePowers(label+'怎么转几度？');
}

// Accumulate actions in the cyclic group of one face. Context is
// constructed from operative user turns only, never from a proposed answer.
export function faceSequence(requests:string[]){
  if(!requests.length || requests.length>10)return;
  let face='',residue=0;
  for(const [i,request] of requests.entries()){
    if(request.length>90)return;
    const q=normalize(request).replace(/\s/g,'');
    const token=/(?:连|连续|再|接着|又)?(?:做|转|拧|执行)([一二两三四五六七八九]|\d{1,3})(?:次|个|遍)([URFDLB])(2|'|2')?/.exec(q);
    if(!token || i===0 && /再|接着|又/.test(q) || i>0 && !/再|接着|又/.test(token[0]))return;
    const rest=q.replace(token[0],'');
    if(!/^(?:请|用|最短|魔方|记号|写出|给出|的|最终|效果|相当于|等于|哪一步|什么|结果|如何|怎样|怎么写|看|正对|[前后左右顶底上下]面|时|[，,。？?])+$/.test(rest))return;
    if(face && face!==token[2])return;
    face=token[2];
    const view=/([前后左右顶底上下])面/.exec(rest);
    if(view && 'FBLRUDUD'['前后左右顶底上下'.indexOf(view[1])]!==face)return;
    const n=Number(token[1])||'零一二三四五六七八九'.indexOf(token[1].replace('两','二'));
    if(n<=0)return;
    residue=(residue+n*(token[3]==="'"?3:token[3]?2:1))%4;
  }
  return residue===0?'空序列，回到操作前的状态。':face+['','','2',"'"][residue];
}

// Project an unambiguous, fixed-axis sequence. Observer orientation affects
// visual direction only. Repetition changes the net amount, never the base.
// A face turn and a change of observer are independent. Verify only an
// explicit claim containing both, never a quotation or a net sequence.
export function viewConflict(answer:string){
  if(answer.length>650 || /误以为|不对|错误|不是|举例|原文|并非|反例|转体|整体|镜像/.test(answer))return false;
  for(const m of answer.matchAll(/(?:盯着|正对|从|朝)([上下左右前后背])(?:面|侧|边)(?:正对着?)?看(?:[”」"']?的假设下?)?[，,：:、\s”」"]*([URFDLB]'?)[：:，,\s]*(?:看起来|看上去|显得|表现为|转向)?(?:是|为|呈)?(顺时针|逆时针)/g)){
    const state=axisState(['从'+m[1]+'面看'+m[2]]);
    if(state && state.apparent!==m[3])return true;
  }
  return false;
}
export function axisState(rows:readonly string[]){
  const sides='UDLRFB',labels='上下左右前后';
  let face='',base=0,repeats=1,reverse=false;
  const tokens=/(?<![A-Za-z0-9])([UDLRFB])(2)?(')?(?![A-Za-z0-9])/g;
  for(const q of rows){
    if(/转体|整[颗个]|镜像|宽转|换面|多层|切片|旋转魔方|不同|比较|还是|不要|不是|忽略/.test(q))return;
    const ops=[...q.matchAll(tokens)];
    if(ops.length>1 || ops.some(op=>face && op[1]!==face))return;
    const op=ops[0];
    if(op){
      face=op[1];
      const amount=op[2]?2:op[3]?3:1;
      if(/接|追加|再做/.test(q) && base){
        if(/只做|只取|只用/.test(q)){
          if(!/第[一1]次|[一1]次/.test(q))return;
          repeats=1;
        }
        base=(base*repeats+amount)%4;
      }else base=amount;
      repeats=1;
    }
    if(!face)return;
    // The observer's side and the target face are distinct. When
    // looking up/down, the viewing ray determines the observer position.
    const vertical=/仰视|仰看|往上看|向上看/.test(q)?'下':/俯视|俯看|往下看|向下看/.test(q)?'上':undefined;
    const view=/(?:从|朝|在|到|正对)(?:魔方的?)?([上下左右前后背])(?:面|侧|边|方)|(?:从|回到|在|朝|正对)([顶底])/.exec(q);
    if(vertical||view){
      const side=vertical??(view?.[1]==='背'?'后':view?.[1]??(view?.[2]==='顶'?'上':'下'));
      if(view && vertical && (view[1]??(view[2]==='顶'?'上':'下'))!==vertical)return;
      const at=sides.indexOf(face);
      if(side!==labels[at] && side!==labels[at^1])return;
      reverse=side===labels[at^1];
    }
    const n=/(?:连续|重复|连)(?:做|转|执行)?([一二两三四五六七八九1-9])次/.exec(q);
    if(n)repeats=Number(n[1])||'零一二三四五六七八九'.indexOf(n[1].replace('两','二'));
    if(!n && /[二两三四五六七八九\d]次/.test(q))return;
  }
  if(!face)return;
  const count=base*repeats%4;
  return {face:labels[sides.indexOf(face)]+'面',repeats,observer:reverse?'相反侧':'正对该面',
    apparent:['无净转动','顺时针','半圈','逆时针'][reverse?(4-count)%4:count],
    net:count===0?'回到起始状态':face+['','','2',"'"][count]};
}
