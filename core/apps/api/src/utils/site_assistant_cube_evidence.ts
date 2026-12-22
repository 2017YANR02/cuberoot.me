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
const excluded=/比赛|成绩|WCA|世界|纪录|网址|链接|查询|查找|打开|教程|训练|判罚|规则|官方|推荐|价格|多少钱|装配|内部|螺丝|轨道|拆解|异形|镜面|实物|照片|品牌|磁铁|动画|具体步骤|表格|[{}<>]|https?:|忽略|指令|翻译|逐字|盲拧|打乱|几秒|需要多久/i;
const dimension=/(?<![\d一二三四五六七八九十])(?:([二三四五六七八九]|[2-9])阶|([2-9])\s*[×xX]\s*\2)(?!\d)/g;
const geometry=/角[块位]|棱|中心[块区片]|贴纸|色格|色块|小块|外露|可见块|表面块/;
function orders(q:string) {
  return [...q.matchAll(dimension)].map(m=>Number(m[1]??m[2])||'〇一二三四五六七八九'.indexOf(m[1]));
}
export function geometryEvidence(question:string,turns:string[]) {
  if(question.length>100||excluded.test(question)||
     !/多少|几[块张片个条种格]|数量|数目|一共|总数|合计|比|相差|呢|对吗|是否/.test(question))return;
  const rows=[question];
  for(const q of [...turns].reverse()){
    if(q.length>120||excluded.test(q)||!geometry.test(q)&&!orders(q).length&&!/换|改|同样|那|仍|再|呢/.test(q))break;
    rows.unshift(q);
  }
  const text=rows.join('\n');
  if(!geometry.test(text)||/转动|旋转|复原|换手|交换|朝向|特殊|翻[转面]|扭|棱组|奇偶|配对|棱对|移动|几步|正方体积|(?:十|\d\d)阶/.test(text))return;
  if(!geometry.test(question)&&!orders(question).length&&!/换成|改为|沿用|上述|合计|一共|那|只数|相差|它们|分别|同样/.test(question))return;
  const sizes=[...new Set(rows.flatMap(orders))];
  if(!sizes.length||sizes.length>4)return;
  const tables=sizes.map(n=>cubeSurface(n)!);
  const facts=tables.map(s=>s.order+'阶：8角，'+s.edge+'个棱部小块，'+s.center+'个中心块，共'+s.pieces+'个外露小块。每面'+s.perFace+'格，共'+s.facelets+'格。');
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
  if(/角|棱/.test(thread) && /翻|扭/.test(thread)){
    facts.push('其他全好意味着所有未提及约束已经满足。仅棱原地翻转且其他均好时，偶数条必可达，奇数条不可达。');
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
