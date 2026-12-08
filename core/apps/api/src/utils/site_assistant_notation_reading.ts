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

export function notationReadingAnswer(question:string,history:readonly Message[]) {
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
