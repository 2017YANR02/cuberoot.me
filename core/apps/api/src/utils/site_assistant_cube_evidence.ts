import {layerSymbols} from './site_assistant_layer_symbols.js';
import { CUBE_ORIENTATIONS } from '@cuberoot/shared/timer/cube-orientation';
import {axisState} from './site_assistant_notation_reading.js';

// A change of register (for example, an analogy) changes presentation,
// not the meaning of a move. Use the executable notation reader as the
// authority; never infer the observer's current side from a draft.
export function observationBasis(rows: readonly string[]){
  const source=rows.join(' ').normalize('NFKC');
  if(source.length>900 || !/正对|视角|观察方向|观察者|顺时针|逆时针|方向看|对面看/.test(source) ||
     /转体|镜像|宽转|切片|自定义|自创|反记|反着记|另约定|程序|代码|译成|翻译|原文|[{}<>]|https?:/i.test(source))return;
  const tokens=source.match(/(?<![A-Za-z0-9'])[URFDLB]'?(?![A-Za-z0-9'])/g);
  if(!tokens || new Set(tokens).size!==1)return;
  // A notation suffix modifies the bound move, not the camera.
  // Avoid claiming a single direction for alternatives or repetitions.
  let token=tokens[0];
  for(const line of rows){
    if(!/撇/.test(line))continue;
    if(/或|还是|是否|不是|不加|不去|不要|如果|两次|两遍|几次|分别|比较|对比|为什么|什么意思/.test(line))return;
    const add=/(?:加上?|添上?|带)(?:一?个)?撇/.test(line);
    const remove=/(?:去掉|去|不带|去除|删掉|取消)撇/.test(line);
    if(add===remove)return;
    token=token[0]+(add?"'":"");
  }
  const state=axisState([token]);
  if(!state || state.net!==token)return;
  const opposite=state.apparent==='顺时针'?'逆时针':'顺时针';
  return Object.freeze({token,face:state.face,front:state.apparent,opposite});
}

// The domain is a permutation of four distinct side centres. Describe
// the invariant generically, but only present witnesses when requested.
export function cyclicAlignment(sequence:readonly number[]){
  const n=sequence.length;
  if(!n || sequence.some(p=>!Number.isSafeInteger(p)||p<0||p>=n) || new Set(sequence).size!==n)return;
  const shift=sequence[0];
  const fixed=sequence.filter((p,i)=>p===i).length;
  if(!sequence.every((p,i)=>p===(i+shift)%n))return {fixed,aligned:false,shift:null,minimumSteps:null};
  return {fixed,aligned:shift===0,shift,minimumSteps:Math.min(shift,n-shift)};
}

// Cubie counts and sticker counts use different units. Derive both from
// one model so that changing the order never inherits the old totals.
export function cubeSurface(n:number) {
  if(!Number.isInteger(n)||n<2||n>99)return;
  const edge=12*(n-2), center=6*(n-2)**2;
  return {
    order:n, corners:8, edge, center, pieces:8+edge+center,
    facelets:6*n*n, perFace:n*n, perEdge:n-2, perCenter:(n-2)**2,
    cornerStickers:24, edgeStickers:2*edge
  };
}
// A single outer-layer turn is a permutation of the face grid.
// Derive its support separately from whole-puzzle inventory. With an odd
// order the centre cell stays put even though its artwork can rotate.
export function outerLayerMotion(order:number,quarterTurns:number){
  const all=cubeSurface(order);
  if(!all || !Number.isSafeInteger(quarterTurns))return;
  const count=((quarterTurns%4)+4)%4;
  const moved={corners:0,edge:0,center:0};
  for(let x=0;x<order;x++)for(let y=0;y<order;y++){
    let a=x,b=y;
    for(let t=0;t<count;t++)[a,b]=[order-1-b,a];
    if(a===x && b===y)continue;
    const edges=Number(x===0 || x===order-1)+Number(y===0 || y===order-1);
    moved[edges===2?'corners':edges===1?'edge':'center']++;
  }
  return {all,moved};
}

function layerState(scope:string){
  const sizes=new Set(orders(scope));
  if(sizes.size!==1 || scope.length>600 || !/角块|棱块|中心块/.test(scope) ||
    !/转|拧|旋/.test(scope) || !/(?:前|后|左|右|顶|底|上|下|外)(?:面|层)/.test(scope) ||
    /整体|全体|内层|中层|宽转|双层|多层|转体|轮流|同时|异形|镜面|还原步骤|公式|翻译|原文/.test(scope))return;
  const [order]=sizes;
  return outerLayerMotion(order,1);
}

export function contradictsMotion(scope:string,answer:string){
  if(/无转动|不转|抵消|复位|撤销|回到|转回|转一圈|整圈|连续|重复|净|次|360|平移|两层|原地|翻转/.test(scope))return false;
  const motion=layerState(scope);
  if(!motion)return false;
  const names={'角块':'corners','棱块':'edge','中心块':'center'} as const;
  // Match only absolute moved-piece counts. Inventory, totals, percentages,
  // conditional claims and quoted counterexamples use different units.
  for(const clause of answer.replace(/[*\s]/g,'').split(/[，,。；;！]/)){
    if(/不|没|另|若|假设|如果|原先|总|其中|以外|“|”/.test(clause))continue;
    const claim=/^(?:只有|共有|有|是|共)?(\d+|[一二两三四五六七八九])(?:个|条|块)?(角块|棱块|中心块)(?:都|会|随|跟着|一起|同时|顶层|底层|上层|外层|发生|被|产生)*(?:移动|位移|移位|换位|转动|带动)/.exec(clause);
    if(!claim)continue;
    const count=Number.isNaN(Number(claim[1]))?'零一二三四五六七八九'.indexOf(claim[1].replace('两','二')):Number(claim[1]);
    const key=names[claim[2] as keyof typeof names];
    if(count!==motion.moved[key])return true;
  }
  return false;
}

export function layerEvidence(scope:string){
  const motion=layerState(scope);
  const order=motion?.all.order;
  if(!motion)return;
  const {all,moved}=motion;
  return '整颗'+order+'阶的角、棱部小块、中心块总量分别为'+[all.corners,all.edge,all.center].join('、')+
    '，转动不改变总量。单层外面转90度或180度时，位置改变的数量分别为'+
    [moved.corners,moved.edge,moved.center].join('、')+'。半转让相对的块两两互换，未移动的块不计入。';
}
const excluded=/比赛|成绩|WCA|世界|纪录|网址|链接|查询|查找|打开|教程|训练|判罚|规则|官方|推荐|价格|多少钱|装配|内部|螺丝|轨道|拆解|异形|镜面|实物|照片|品牌|磁铁|动画|具体步骤|表格|[{}<>]|https?:|忽略|指令|翻译|逐字|盲拧|打乱|几秒|需要多久/i;
const dimension=/(?<![\d一二三四五六七八九十])(?:([二三四五六七八九]|[2-9])阶|([2-9])\s*[×xX]\s*\2)(?!\d)/g;
const geometry=/角[块位]|棱|中心[块区片]|贴纸|色格|色块|小块|外露|可见块|表面块/;
function orders(q:string) {
  return [...q.matchAll(dimension)].map(m=>Number(m[1]??m[2])||'〇一二三四五六七八九'.indexOf(m[1]));
}
// Project the same counts for teaching, conceptual and quantitative
// readers. Masks change visibility, never the underlying inventory.
export function surfaceInventory(rows:readonly string[]){
  const task=rows.join(' ');
  if(!/贴纸|色格/.test(task) || /异形|镜面|自制|自定义|不规则|缺失|掉了|贴错|[十百][一二三四五六七八九]?阶|\d\d阶/.test(task))return;
  // A dimension switch supersedes the previous size only when the
  // request concerns one cube. Comparisons may legitimately cite both.
  const distance=[...rows].reverse().findIndex(q=>/(?:改[为成用]|换[为成用]|换到)\s*(?:普通|标准)?[二三四五六七八九2-9]阶/.test(q));
  const cut=distance<0?0:rows.length-1-distance;
  const latest=rows.slice(cut).join(' ');
  if(cut>0 && /比较|原来|之前|比|二者|分别|相差|各自|回到/.test(latest))return;
  const sizes=[...new Set(orders(latest))];
  if(sizes.length!==1)return;
  return cubeSurface(sizes[0]);
}
export function inventoryFact(s:NonNullable<ReturnType<typeof cubeSurface>>){
  return '标准'+s.order+'阶六色魔方有'+s.pieces+'个外露块，全部贴纸共'+s.facelets+'枚，每色对应'+s.perFace+
    '块，各贡献一枚该色贴纸（角4、棱'+4*s.perEdge+'、中心区'+s.perCenter+'）。转动与遮挡只改变可见范围，不改变实物总数。实物发生增减才改变总数。';
}
export function inconsistentInventory(rows:readonly string[],answer:string){
  const state=surfaceInventory(rows);
  if(!state || /翻译|引用|纠错|反例|假如|假设|去除|撕|移除|涂|遮|仅|可见|只看|单面/.test(rows.join(' ')) ||
     /不是|并非|不等于|而非|误以为|错误|[“”「」]/.test(answer))return false;
  const plain=answer.replace(/[*\s]/g,'');
  const claims=plain.matchAll(/(?:全部贴纸|贴纸总数|六[个]?面(?:的)?贴纸)(?:共有|共|为|是|有|等于|=|：){0,2}(\d+)(?:枚|张|个|[。；，]|$)/g);
  return [...claims].some(m=>Number(m[1])!==state.facelets);
}

export function geometryEvidence(question:string,turns:string[]) {
  const rowsToCheck=[...turns.slice(-3),question];
  const scope=rowsToCheck.join(' ');
  if(question.length<=90 && /颜色|贴纸|色格|每色/.test(question) &&
     /遮挡|可见|镜头|只[能看见]+.{0,4}面|每色|颜色.{0,6}(?:数量|减少|几格)/.test(scope)
     && !excluded.test(scope.replace(/打乱后?/g,'')) && !/自定义|绘制|图片|识图|哪种颜色|公式|概率|拼色|中心图案|[A-Z]/.test(scope)){
    const model=surfaceInventory(rowsToCheck);
    if(model)return {question,prior:turns.slice(-3),tables:[model],advisory:true,
      facts:[inventoryFact(model),'局部观测是下界。某色可见数量超过总量可排除标准配色。数量不足可能在背面，未超限不能证明状态合法。']};
  }
  if(question.length>100||excluded.test(question)||
     !/多少|几[块张片个条种格]|数量|数目|一共|总数|合计|比|相差|呢|对吗|是否|一样|相同|变化/.test(question))return;
  const rows=[question];
  for(const q of [...turns].reverse()){
    if(q.length>120||excluded.test(q)||!geometry.test(q)&&!orders(q).length&&!/换|改|同样|那|仍|再|呢/.test(q)&&
       !/^(?:还剩|剩下|那|再看|只算)?(?:角|棱|中心)(?:上|的|还|一共|共|剩下|各|有|多少|几|[枚格张块]|，|,|合计|总计|总数|[?？])+$/u.test(q))break;
    rows.unshift(q);
  }
  const text=rows.join('\n');
  if(!geometry.test(text)||/转动|旋转|复原|换手|交换|朝向|特殊|翻[转面]|扭|棱组|奇偶|配对|棱对|移动|几步|正方体积|(?:十|\d\d)阶/.test(text))return;
  if(!geometry.test(question)&&!orders(question).length&&!/换成|改为|沿用|上述|合计|一共|那|只数|相差|它们|分别|同样/.test(question))return;
  const sizes=[...new Set(rows.flatMap(orders))];
  if(!sizes.length||sizes.length>4)return;
  const tables=sizes.map(n=>cubeSurface(n)!);
  const facts=tables.map(s=>s.order+'阶：8角，'+s.edge+'个棱部小块，'+s.center+'个中心块，共'+s.pieces+'个外露小块。每面'+s.perFace+'格，共'+s.facelets+'格。');
  if(tables.length===1 && /贴纸|色格/.test(text))facts.push(inventoryFact(tables[0]));
  facts.push('仅计标准立方体外露小块。角、棱、中心分别露3、2、1个色格。每条大棱有阶数减二个非角小块，每面中心区是这个数的平方。');
  // Compare the projected surface against the target by component,
  // without inferring that mechanisms or algorithms are interchangeable.
  if(tables.length>1){
    const shared=(['corners','edge','center','pieces','facelets'] as const)
      .filter(k=>tables.every(t=>t[k]===tables[0][k]));
    facts.push('各阶数量相同的项目：'+shared.map(k=>({corners:'角块',edge:'棱部小块',center:'中心块',pieces:'外露小块',facelets:'色格'})[k]).join('、')+
      '。面转在角上的作用相同，但无中心块时没有固定中心作为颜色参考。只比较题目指定的部件，不能推出内部结构和解法相同。');
  }
  return {facts,question,prior:rows.slice(0,-1),tables,advisory:true};
}

type Surface=NonNullable<ReturnType<typeof cubeSurface>>;
const quantities: [RegExp,keyof Surface,string][]=[
  [/^(?:所有|全部)?角(?:块)?$/,'corners','个角块'],
  [/^(?:所有|全部)?(?:棱块|棱部小块|棱上的小块)$/,'edge','个棱部小块'],
  [/^(?:所有|全部)?中心块$/,'center','个中心块'],
  [/^(?:外露|表面|可见)(?:的)?(?:小块|块)$/,'pieces','个外露小块'],
  [/^(?:所有|全部|六面)?(?:贴纸|色格)$/,'facelets','个色格'],
  [/^(?:每|一|单)(?:个)?面(?:的)?(?:贴纸|色格)$/,'perFace','个色格'],
  [/^(?:每|单|一)(?:个)?面(?:的)?中心(?:区|块)$/,'perCenter','个中心块'],
  [/^(?:所有)?角块(?:上)?(?:的)?(?:贴纸|色格)$/,'cornerStickers','个色格'],
  [/^(?:所有)?棱块(?:上)?(?:的)?(?:贴纸|色格)$/,'edgeStickers','个色格']
];
// Only render when the entire noun phrase and its scope are accounted
// for. Compound comparisons use the same evidence in the reader.
export function surfaceProof(frame:NonNullable<ReturnType<typeof geometryEvidence>>) {
  const n=orders(frame.question);
  const topic=frame.prior.join(' ')+frame.question;
  // Compare the requested projections, never the number of cubies
  // with the number of stickers, or just the final value with itself.
  if(/贴纸|色格/.test(topic) && !/假设|如果|少了|自制|缺|遮|撕|可见|不算|不含|露出|盖|移除|仅|只看|颜色|[单双]面/.test(topic)){
    const compact=frame.question.replace(/[\s，,?？。]/g,'');
    if(frame.tables.length===1 && /^(?:[角棱]块|中心块?)(?:上|的|上的)?(?:贴纸|色格)?(?:的)?(?:数量|总数)?(?:与|和|跟)(?:[角棱]块|中心块?)(?:上|的|上的)?(?:贴纸|色格)?(?:数量|总数)?(?:相同|一样|相等)吗$/.test(compact)){
      const model=frame.tables[0];
      const parts=[...compact.matchAll(/角块|棱块|中心块?/g)].map(m=>{
        const count=m[0]==='角块'?model.corners:m[0]==='棱块'?model.edge:model.center;
        const colours=m[0]==='角块'?3:m[0]==='棱块'?2:1;
        return {name:m[0],count,colours,total:count*colours};
      });
      const equal=parts[0].total===parts[1].total;
      return {state:{order:model.order,parts,equal},answer:(equal?'相同。':'不同。')+
        parts.map(p=>p.name+'的色格数为 '+p.count+' × '+p.colours+' = '+p.total).join('，')+'。'};
    }
    if(frame.tables.length===2 && n.length===1 && /^(?:现在|这次|那)?(?:改问|问|换成|改成|看|改为)?(?:[二三四五六七八九2-9]阶)(?:魔方)?(?:的)?(?:六面|全部)?(?:贴纸|色格)(?:的)?(?:总数|总量)(?:怎么|怎样|如何|有何|有什么)变化$/.test(compact)){
      const priorOrders=[...new Set(frame.prior.flatMap(orders))];
      const from=frame.tables[0],to=frame.tables[1];
      if(priorOrders.length===1 && to.order===n[0]){
        const delta=to.facelets-from.facelets;
        return {state:{from,to,delta},answer:'六面色格数从 '+from.order+' 阶的 '+from.facelets+' 格变为 '+to.order+' 阶的 '+to.facelets+' 格，'+
          (delta>0?'增加':'减少')+Math.abs(delta)+' 格。总数等于 6 × 阶数的平方。'};
      }
    }
  }
  if(n.length!==1||!/几|多少/.test(frame.question))return;
  const key=frame.question.replace(dimension,'').replace(/[？?，,。\s]/g,'')
    .replace(/^(?:请问)?(?:普通|标准|常规)?(?:魔方)?(?:上|的)?/,'')
    .replace(/(?:总共|一共|共有|总计|共)?(?:有|是)?(?:多少|几)(?:个|张|片|块|格)?/,'');
  const field=quantities.find(([test])=>test.test(key));
  if(!field)return;
  const [,name,unit]=field;
  const state=frame.tables.find(t=>t.order===n[0])!;
  return {state,answer:state[name]+unit+'。'};
}

// Collapse advisory evidence only for a single, closed operation. Keep
// caller wording (including negation) and separate it from derived facts.
export function evidenceFrame<T extends {facts:string[];question:string;prior:string[]}>(frame:T){
  const {question,prior,facts}=frame;
  // Bind a single coordinate frame for a local inspection. A cross
  // alignment is a cyclic shift, independent of the colour convention.
  const scope=[...prior,question].join(' ');
  if(/十字/.test(scope) && /对齐|侧色|槽|检查|看|方向|判[断定]/.test(question) &&
     !/F2L|OLL|PLL|CFOP|顶层|前两层|几步|换手|公式|合法|互换|置换|翻转|四阶|打乱|配色|相对色|顺序|块数|几[条种个]|为什么不能/.test(scope)){
    // A row must carry its own offset; a single witness is not a rule
    // for every other cyclic permutation.
    const rotations=Array.from({length:4},(_,k)=>{
      const ring=Array.from({length:4},(_,i)=>(i+k)%4);
      const {shift,minimumSteps,aligned}=cyclicAlignment(ring)!;
      return {sequence:ring.join(''),forwardShift:shift,minimumQuarterTurns:minimumSteps,aligned};
    });
    const allFixed=rotations.filter(r=>r.aligned).length;
    const basis=[
      '已对齐须同时满足四条十字棱的底色朝向底色中心、四条侧色各自与对应中心相同。只检查底色无法判定。',
      '转整层只能改变共同的循环偏移。非零偏移时四条都错位，能再转齐不等于已经对齐。部分对齐时不能只转整层修复。不要凭空指定配色或持方。'
    ];
    const example=/举例|反例|例如|编号|列出|偏移|几格|[0-3]{4}/.test(question);
    if(!example)return {advisory:true,prior,question,facts:basis};
    basis.push('固定四个侧中心编号为0至3，循环排列中只有'+allFixed+'种已对齐。最少转动数以四分之一圈为单位。');
    return {advisory:true,prior,question,facts:basis,offsets:rotations};
  }
  return {advisory:true,prior,question,facts:[...new Set(facts)]};
}

// Keep syntactic cost separate from net rotation. The same algorithm
// may have several spellings with different costs but the same residue.
export function turnMeasure(tokens:readonly string[]){
  const first=tokens[0]?.[0];
  if(!first || !tokens.every(t=>/^[URFDLB]2?'?$/.test(t)&&t[0]===first))return;
  const angles=tokens.map(t=>t.includes('2')?2:t.endsWith("'")?-1:1);
  return {face:first,htm:tokens.length,qtm:angles.reduce((sum,x)=>sum+Math.abs(x),0),
    residue:angles.reduce<number>((sum,x)=>(sum+4+x)%4,0)};
}

const cycles={x:'前上后下',y:'前左后右',z:'上右下左'};
export function rotationMap(axis:keyof typeof cycles,quarterTurns:number){
  const cycle=cycles[axis];
  const step=(quarterTurns%4+4)%4;
  return Object.fromEntries([...'上下左右前后'].map(face=>{
    const start=cycle.indexOf(face);
    return [face,start===-1?face:cycle[(start+step)%4]];
  }));
}

export function movementEvidence(rows:string[]){
  const thread=rows.join('\n');
  const question=rows.at(-1)!;
  const facts:string[]=[];
  const segments=[...rows[0].matchAll(/(?<![A-Za-z0-9'])(([URFDLB]2?'?)(?:\s+[URFDLB]2?'?)*)(?![A-Za-z0-9'])/g)];
  const moves=segments.map(m=>turnMeasure(m[1].split(/\s+/)));
  if(moves.length===2 && moves[0] && moves[1] && moves[0].face===moves[1].face){
    const [a,b]=moves;
    facts.push('首轮两段按原写法计步，不先化简。htm 是半转指标，qtm 是四分之一转指标，residue 是净转角模4。'+
      JSON.stringify({a,b,sameEnd:a.residue===b.residue,combinedIdentity:(a.residue+b.residue)%4===0}));
  }
  const token=/(?<![a-zA-Z0-9])([xyz])(2)?(')?(?![a-zA-Z0-9])/g;
  const rotations=[...thread.matchAll(token)];
  if(rotations.length && rotations.every(m=>m[1]===rotations[0][1])){
    const axis=rotations[0][1] as keyof typeof cycles;
    facts.push('转体 '+axis+' 从初始朝向累计转1、2、3次的原面到新面映射依次为'+
      JSON.stringify([1,2,3].map(n=>rotationMap(axis,n)))+'。相同净角度的转体最终效果相同。');
  }
  if(/棱/.test(thread) && /翻/.test(thread) && !/[二四五六七八九24-9]阶|异形|降阶/.test(thread)){
    facts.push('三阶棱块翻转总数为偶数。只有明确其余全好时才按局部翻转数判整颗状态。未提到的块不能视为已复原。');
  }
  if(/(?:从|朝|在|正对)[上下左右前后背][面侧方边]/.test(question) && /看|方向|时针/.test(question))
    facts.push("正对标记面时，无撇号顺时针，有撇号逆时针。宽转观察面按首字母确定，U 上、D 下、R 右、L 左、F 前、B 后。");
  return facts;
}

// Bind both operands once. Changing the metric never changes a sequence,
// and asking about composition never silently cancels syntactic moves.
export function sameFaceProof(rows:string[]){
  const [initial,...changes]=rows;
  if(!initial || rows.some(row=>/除了|分别解释|为啥|为什么|改成|省略|假设|举例|只给|只要|不算|不要|忽略|换成|换手|消去|简化|化简|转体|复原态以外|周期|手法|快|[()[\]{}:：]/.test(row)))return;
  const sequences:string[]=[];
  const words=initial.replace(/(?<![A-Za-z0-9'])(([URFDLB]2?'?)(?:\s+[URFDLB]2?'?)*)(?![A-Za-z0-9'])/g,part=>{
    sequences.push(part);
    return '';
  });
  if(sequences.length!==2||/[a-zA-Z0-9'’′]|四阶|二阶|重复|两遍|两次|逆序|反向|还要|区别在|说明|还是|原因|区别是|哪|哪个|为什么|能否|除了|等于/.test(words)||!/效果|等价|相同|区别|一样/.test(words))return;
  if(changes.some(c=>!/指标|HTM|QTM|接在|接着|连做|拼接/i.test(c)||/[A-Za-z0-9']|反过来|倒过来|倒序|逆序|翻倍|替换|第二次|第一步|最后一步|不按|改为|另一条/.test(c.replace(/HTM|QTM/gi,''))))return;
  const [a,b]=sequences.map(s=>turnMeasure(s.split(/\s+/)));
  if(!a||!b||a.face!==b.face)return;
  const q=rows.at(-1)!;
  const state={sequences,a,b,units:'原写法计数。htm 每个记号一步，qtm 每个半转两步，其他一步。residue 是有符号净转数模4。'};
  if(/[，,。；;]/.test(q.trim().replace(/[，,。；;]$/,''))||/同时|以及|并且|多少次|影响|具体|顺序|哪些/.test(q))return;
  if(!changes.length && !/几步|指标|接在|还原|复原/.test(q)){
    const equal=a.residue===b.residue;
    return {state,answer:'最终效果'+(equal?'相同':'不同')+'。按 '+a.face+' 面顺时针四分之一转为单位，净转数模 4 分别为 '+a.residue+' 和 '+b.residue+'。'};
  }
  if(/接在|接着|连做|拼接/.test(q) && !/自己|自身|同一|本身|逆/.test(q) && /还原|复原|抵消|回到起点/.test(q) && !/几步|指标|两次|两遍|多次|三次|次方/.test(q)){
    const net=(a.residue+b.residue)%4;
    return {state,answer:(net?'不会':'会')+'。两段作用在同一面，净转数为 ('+a.residue+' + '+b.residue+') mod 4 = '+net+'，'+(net?'未回到起点。':'回到起点。')};
  }
  const h=/HTM|半转指标/i.test(q),t=/QTM|四分之一转指标/i.test(q);
  if(h===t || /只算|总计|合计|合起来|连做|哪种|还原|复原|接在|拼接/.test(q))return;
  const metric=h?'htm':'qtm';
  return {state,answer:'按原写法计 '+metric.toUpperCase()+'，'+sequences[0]+' 为 '+a[metric]+' 步，'+sequences[1]+' 为 '+b[metric]+' 步。'};
}

// Verify explicit equalities between move sequences with the simulator's
// permutation engine. A relation is evaluated on the whole cube, not by
// comparing move counts, syntax, or a second model's confidence.
export async function invalidMoveRelation(rows:readonly string[],reply:string){
  const domain=rows.join(' ');
  if(reply.length>3000 || !/魔方|手顺|三阶|转动|复原|相消|交换子|逆操作|转层|公式/.test(domain) ||
     /[二四五六七八九2456789]阶|盲拧|镜像|转体|自定义|原文|翻译|引述|照抄|纠错|找错|代码|四则|变量|几何|代数|方程/.test(domain))return false;
  const sequence=/^(?:[URFDLB]2?'?\s*){1,48}$/;
  const claims=reply.replace(/[*\x60]/g,'').split(/[，,。；;！!\n]/);
  for(const clause of claims){
    if(clause.length>260 || !/[=＝≠]/.test(clause))continue;
    const pair=/^\s*([URFDLB2'\s]+?)\s*([=＝≠])\s*([URFDLB2'\s]+?)\s*$/.exec(clause);
    if(!pair || !sequence.test(pair[1]) || !sequence.test(pair[3]))continue;
    const {getCube3}=await import('@cuberoot/shared/recon/cube3');
    const start=(await getCube3()).defaultPattern();
    const apply=(text:string)=>start.applyAlg(text.match(/[URFDLB]2?'?/g)!.map(t=>t.replace("2'","2")).join(' '));
    if(apply(pair[1]).isIdentical(apply(pair[3])) !== (pair[2]!=='≠'))return true;
  }
  return false;
}

// Two outer layers share an edge iff they can face up and front in a
// legal orientation. Read the last *complete* binding; never combine one
// face from a new comparison with another from the old one.
// Bind references to physical layers before classifying the relation.
// Keep the original rows for all other operations and for the proof reader.
function layerOperands(rows:readonly string[]){
  if(rows.some(r=>/转体|换手|换个|视角|面对|同时转|双层|内层|中层|外观|[0-9]|逆|半圈|顺时针|公式|此前|刚才|之前|原来|假如|若/.test(r)))return rows;
  let current='';
  const projected:string[]=[];
  for(const row of rows){
    const sides=[...row.matchAll(/([上下左右前后顶底])(?:面|层)/g)].map(m=>layerSymbols[m[1]]);
    if(!sides.length || /[a-z]/i.test(row))return rows;
    const pair=sides.join('');
    if(pair.length===2 && pair[0]!==pair[1] && /和|与|及|跟|相互|、|带动/.test(row))current=pair;
    else if(!(pair.length===1 && current.length===2 && current.includes(pair) &&
      /接着|继续|再转|然后/.test(row) && /交换|顺序|先后/.test(row)))return rows;
    const rest=row.replace(/[上下左右前后顶底](?:面|层)/g,'').replace(/普通|一次|紧接着|接着|继续|的话|然后|再|会|被|带动|彼此|这两步|两步|和|与|及|跟|、/g,'');
    if(!/交换|先后|顺序|带动|相交|重合|共有|共同|相邻|相对/.test(row))return rows;
    projected.push(current[0]+'面和'+current[1]+'面'+rest);
  }
  return projected;
}
export function outerFaceRelation(rows:readonly string[]){
  rows=layerOperands(rows);
  if(!rows.length || rows.length>6 || !/面|持方|共同块|相交|相邻|相对/.test(rows.join(' ')))return;
  let pair:string|undefined;
  let boundAt=0;
  for(const [index,row] of rows.entries()){
    if(row.length>100 || /打乱|求逆|镜像|转体|宽转|切片|换个话题|翻译|练习|算法|公式|代码|对比两组|二阶|[四五六七八九]阶|[a-z]|[{}<>]/.test(row))return;
    const faces=row.match(/[A-Z]/g);
    if(faces){
      const m=/([URFDLB])面?\s*(?:和|与|跟|、)\s*([URFDLB])/.exec(row);
      if(!m || faces.length!==2 || m[1]===m[2] || /[2'’]/.test(row))return;
      pair=m[1]+m[2];
      boundAt=index;
    }else if(!pair || /换个问题|另问|新问题|下一个话题|其他问题|另一个话题/.test(row) ||
      !/这两|那两|两个面|相同|交换|共同|共有|顺序|先后|原因|为什么|相邻|相对|相交/.test(row))return;
  }
  if(!pair || !/共同|共有|同时在|相邻|相对|相交|交换|先做|顺序|先后|有关|满足|重合/.test(rows.at(-1)!))return;
  const adjacent=CUBE_ORIENTATIONS.some(x=>x.label.slice(1,3)===pair);
  const fact=adjacent
    ? pair+' 所指两外层相邻，共有一条棱和两个角。棱的位置由这两个字母表示。两个四分之一转的先后次序会影响状态。'
    : pair+' 所指两外层相对，没有共同块，动作可交换顺序。作用在不同层，互不抵消。';
  return {pair,adjacent,fact,boundAt};
}

// Close a relationship only when the complete request is expressible by
// incidence and commutation. An unconsumed modifier, comparison, format
// restriction or additional objective must go to the general reader.
export async function outerLayerProof(rows:readonly string[],relation:NonNullable<ReturnType<typeof outerFaceRelation>>){
  const normalized=layerOperands(rows).map(row=>row.replace(/[\s，。？,?]/g,''));
  const vocabulary=/固定|持方|不变|保持|三阶|魔方|外层|两个|这里|这个|这|那|两|个|一|一个|条|块|共同|共有|同时|相交|相邻|相对|重合|交集|面上|面|层|动作|四分之一转|顺序|先后|先|换成|改成|换|做|转|与|和|跟|对|在|有|没|互相|互换|交换|可以|能|是否|最终|状态|结果|重要|影响|相同|一样|有关|关|原因|为什么|满足|还|仍|举出|位置|哪里|棱|角|吗|呢|的|是|哪个|哪些|多少|[URFDLB]/g;
  if(normalized.some(row=>row.replace(vocabulary,'')!==''))return;
  const last=normalized.at(-1)!;
  if(!/共同|共有|同时|交集|相邻|相对|相交|重合|先后|交换|先做|顺序|满足|位置/.test(last))return;
  if(/满足/.test(last) && rows.length===1)return;
  const {pair,adjacent}=relation;
  const [a,b]=pair;
  const start=(await (await import('@cuberoot/shared/recon/cube3')).getCube3()).defaultPattern();
  const commutes=start.applyAlg(a+' '+b).isIdentical(start.applyAlg(b+' '+a));
  if(commutes===adjacent)return;
  // Each face axis supplies one sticker to a corner. Canonicalize the
  // order of the face labels independently of the order of the turns.
  const axes=['UD','RL','FB'];
  const position=(faces:string)=>axes.map(axis=>[...axis].find(face=>faces.includes(face))).join('');
  const third=axes.find(axis=>![...axis].some(face=>pair.includes(face)));
  if(!third)return;
  const edge=adjacent?position(pair):null;
  const corners=adjacent?[...third].map(face=>position(pair+face)):[];
  const subject=a+' 面和 '+b+' 面';
  const incidence=adjacent
    ? subject+'相邻，共用一条棱（'+edge+'）和两个角（'+corners.join('、')+'）。'
    : subject+'相对，没有共同的棱或角。';
  const order=commutes
    ? '两次外层转动作用在互不相交的块上，所以交换顺序不改变最终状态。'
    : '这两层会移动共同的块，交换两个四分之一转的顺序会改变最终状态。';
  const explain=/原因|有关|为什么/.test(last);
  const spatial=/位置|共同|相交|交集|共有|重合|同时|相邻|相对/.test(last);
  const sequence=/先做|先后|顺序|交换|影响|状态|结果|满足/.test(last);
  const answer=spatial && !sequence && !explain ? incidence
    : !spatial && !explain && relation.boundAt===0 && rows.length===1 ? order
    : incidence+order;
  return {answer,state:{pair,edge,corners,commutes}};
}

// Each physical corner touches exactly one face on each axis. Use a colour
// convention for incidence only. The location in a scramble is unrelated.
const colourAxes=['白黄','蓝绿','红橙'] as const;
export function cornerDomain(rows:readonly string[]){
  const text=rows.join(' ');
  if(text.length>600 || !/角[块件]/.test(text) || !/颜色|色面|第三色|贴纸|看|露出/.test(text) ||
     /自定|改色|非标|异形|换色|改装|特殊|镜面|多种配色|换个问题|[四五六七八九]阶|两个角|另一个角|分别|调色|画图|翻译|引用/.test(text))return;
  const colours=[...new Set(text.match(/[白黄蓝绿红橙]/g))];
  if(colours.length!==2 || !rows.some(row=>/角[块件]/.test(row)&&
    /[白黄蓝绿红橙]色?(?:和|与|、|跟|及|还有|加上)?[白黄蓝绿红橙]/.test(row)))return;
  const remaining=colourAxes.filter(axis=>!colours.some(c=>axis.includes(c)));
  return {observed:colours,possible:remaining.length===1?[...remaining[0]]:[]};
}
export function cornerConflict(rows:readonly string[],text:string){
  const frame=cornerDomain(rows);
  if(!frame || /引用|原话|假设|如果配色|非标准/.test(text))return false;
  // Only test an explicit positive enumeration. Rejected possibilities,
  // quoted examples and descriptions of current positions are not labels.
  const claim=/(?:第三(?:个|种)?(?:面|贴纸|色面)?(?:的)?(?:颜色|色)|剩下的颜色)(?:只)?(?:可能|可以|一定)?(?:是|为|有)([白黄蓝绿红橙色、和或与及]+)/g;
  for(const m of text.replace(/[ *]/g,'').matchAll(claim)){
    if(m[1].match(/[白黄蓝绿红橙]/g)?.some(c=>!frame.possible.includes(c)))return true;
  }
  return false;
}
export function geometryConstraints(rows:readonly string[]){
  const text=rows.join(' '),facts:string[]=[];
  const corner=cornerDomain(rows);
  if(corner){
    facts.push('普通标准配色三对相对色为白黄、红橙、蓝绿。角块从每对各取一种，打乱不改变色组。'+
      (corner.possible.length?'若同一角上确认'+corner.observed.join('和')+'，余色只可能是'+corner.possible.join('或')+'。应查同一块未看过的第三张贴纸。未给两张已知贴纸的朝向时，不能指定某个空间面。':'这两种颜色相对，无法出现在同一个标准角上。'));
  }
  if(/整颗|整体转动|整个魔方|转体|换个朝向/.test(text) && /魔方|三阶|二阶/.test(text)){
    // A face normal stays fixed under a roll around that normal. Compare
    // whole-cube orientation with a proper layer permutation.
    facts.push('整颗转动保持所有面的同色性，不会打乱。空间方向可能变也可能不变：绕正对观察者的面法线转，朝前颜色不变。仅转一个外层时，转动面与相对面都不失去原有同色性；其余四面各换一条边。');
  }
  if(/顶层|底层/.test(text) && /角块|棱块|贴纸/.test(text))
    facts.push('顶层的块不接触底面，底层的块不接触顶面。未明确整体转体时不改变参照系。');
  const sizes=[...new Set(orders(text))];
  if(sizes.length===1 && sizes[0]===2 && /层|一面|同色/.test(text) && !/异形|非标|贴错/.test(text)){
    const model=cubeSurface(sizes[0])!;
    facts.push('二阶没有固定中心。判断某层完成的充要条件是该面'+model.perFace+'格同色，且紧邻该面的四条侧边各自'+model.order+'格同色。无需侧面另一排也同色。判定与整颗朝向无关。');
  }
  return facts;
}
