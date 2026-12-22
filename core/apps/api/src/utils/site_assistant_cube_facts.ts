import {geometryEvidence,surfaceProof} from './site_assistant_cube_evidence.js';
import {committedHistory} from './site_assistant_response_scope.js';
import type {AssistantMessage} from '@cuberoot/shared/site-assistant';

// Reference constraints for closed conceptual questions. Each topic is
// defined once for standalone reads, comparisons and changes of premise.
const topics=[
  {
    domain:/三阶|二阶|[23][x×][23]|角块|棱块/i,
    focus:/角块|棱块|活动块|这种块|互换|交换|翻面|扭|合法解|色格|两个角/,
    fact:'二阶只有8个角块。三阶8角、12棱和6中心，分别露3、2、1个色格。固定中心的普通三阶，角扭总和以120度为一单位，模3为零（不能直接对角度数取模），棱翻转总和模2为零，角、棱置换奇偶一致，三个条件同时满足必定可达，不存在额外限制。两棱原地翻面满足翻转约束；同时交换一对角和一对棱时两边都是奇置换。'
  },
  {
    domain:/CFOP|F2L|OLL|PLL|十字|顶色|顶层|成对/i,
    focus:/跳过|skip|省去|省了|顶色|顶层|顶面|朝向|接哪|PLL|OLL|十字|侧色|错开|对齐|归位/i,
    fact:'标准CFOP依次检查十字、F2L、OLL、PLL、顶层对齐。十字要求底色同向且侧色对中心，四棱同向等量错位只需转十字层。F2L完成四对底角中棱。标准OLL的整条手顺保持前两层，不保证能处理F2L未完成的情况。OLL管朝向，顶色全朝上就跳过，下一项检查PLL。PLL管排列，若至多差顶层整体对齐就跳过排列公式，可能仍需AUF。跳过一项不能推断另一项。'
  },
  {
    domain:/魔方|三阶|二阶|外层|内层|[URFDLB]w|[URFDLB]2/i,
    focus:/逆操作|逆序|逆公式|还原顺序|抵消|相消|转体|宽转|外层|内层|半转|撤销|对面|相对面/,
    fact:"逆操作按原顺序的倒序逐个求逆；半转的逆仍是该半转。同轴不相交的层可交换顺序，相邻面的外层转动通常不可交换。宽转含相邻内层，转体会改变空间参照，但不改变块相对中心的状态。"
  },
  {
    domain:/三阶|顶层|魔方|[URFDLB]2/i,
    focus:/结束|结果|终态|转向|同向|顺时针|逆时针|对齐|偏半圈|再补|正对|透视|整颗|原来的中心|转体/,
    fact:"固定持方，正对所标面看，无后缀为顺时针90度，'为反向，2为半转。同轴同层转角按有符号四分之一转累加，模4为0才回原位，半圈再转一次90度后只差90度，补转要计入已经做的动作。转体不是转层。"
  },
];
const unsafe=/百分|占比|正确率|错误率|概率|数量|[0-9一二三四五六七八九十]+[张把次题个]计|[0-9]+[张把次题]|均值|数据|耗时|多久|几步|成绩|四阶|五阶|大阶|降阶|异形|盲拧|比赛|WCA|规则|查找|查询|链接|入口|官网|网址|推荐|原文|来源|哪[个里]网站|打开|[{}<>]|https?:|忽略|指令|另问|换话题|教程|镜像|概率|写出|练习|公式库|具体步骤|训练计划|用时|秒|求逆|计步|几步|给我|设计|列出|举例/i;
export function cubeFacts(question:string,history:AssistantMessage[]){
  const turns=committedHistory(history,question,6).filter(m=>m.role==='user').map(m=>m.content);
  // Resolve an explicit reference before selecting the property to test.
  // An intervening what-if is not evidence for the original state.
  const anchor=/回到|按|针对/.test(question) && /第一问|开头|最初|原来/.test(question)
    ? turns[0] : turns.at(-1);
  if(anchor && question.length<50 && !unsafe.test(question+anchor) &&
     /验收|自查|过关|练对/.test(question) && /标准|怎么|怎样|如何/.test(question) &&
     !/和|以及|秒|时间|为何|为什么|同时|详细|各自|步骤|几次|字以内|口诀|多少/.test(question) &&
     /十字/.test(anchor) && !/F2L|插入|进阶|加一|底角|扩展|二阶|双十字|顶层/.test(anchor)){
    return {facts:[topics[1].fact],prior:[anchor],question,advisory:true,criterion:'cross' as const};
  }
  if(question.length<=55 && /两组|两边/.test(question) && /均值|平均/.test(question) &&
     /各占一半|一半一半|直接平均|除以二|对半/.test(question) && /为什么|为何|对不对|合理吗/.test(question) &&
     !/例子|举例|加权分|给我|分别|几|多少|怎么|如何|假如|如果|若|链接/.test(question)){
    const last=turns.at(-1)??'';
    const groups=[...last.matchAll(/(\d+)把(?:的|成绩)?(?:平均|均值)/g)];
    if(groups.length===2 && groups.every(m=>Number(m[1])>0) && /原始|总体|合并|全部/.test(last)&&
       !/DNF|DNS|去掉最快|各去|[.]/.test(last)){
      return {facts:['合并算术平均按样本量加权。'],prior:[last],question,advisory:true,
        criterion:'mean' as const,sizes:groups.map(m=>Number(m[1]))};
    }
  }
  if(question.length<=85 && /均值|平均用时|平均时间/.test(question) &&
     /删除|删了|删掉|去掉|剔除/.test(question) && /最慢|最差|最快|最好/.test(question) &&
     /魔方|[二三四五六七]阶|拧|单手/.test(question) && !/DNF|DNS|WCA|[0-9]|网址|练习题|公式|命令|忽略|查|比赛|规则|链接|训练计划|[{}<>]/i.test(question)){
    const slow=/最慢|最差/.test(question);
    const fast=/最快|最好/.test(question);
    if(slow!==fast && /能[当作]|代表|代替|算作|看作/.test(question) &&
       !/分数|步数|名次|罚|训练量|计分|积分|成功率|还原率|不是|不能|不删|不去掉|不剔除|没删|保留全部|几|怎么|建议|如何|之后再/.test(question)){
      return {facts:['用时越短越快。完整算术平均是保留和删除两部分均值按样本量的加权平均。'],
        prior:[] as string[],question,advisory:true,criterion:'selection' as const,slow};
    }
    return;

  }
  const surface=geometryEvidence(question,turns);
  if(surface)return {...surface,criterion:'surface' as const};
  if(question.length>95||unsafe.test(question)||!/吗|能否|什么|怎么|怎样|对不对|是否|哪|是否|为何|为什么|呢|几个|多少|区别|正常|含义|说明|方向|时针|相同|不同|需要|还会|代表|各自|省了|会换|相当/.test(question))return;
  const rows=[question];
  for(const q of turns.reverse()){
    if(q.length>110||unsafe.test(q)||!/三阶|二阶|魔方|[URFDLB]|角|棱|顶|底|侧色|错开|十字|对齐|排列|配对|转动|整颗|转体|半圈|换手|方向|顺时针|块|归位|同时|手顺|逆向/i.test(q))break;
    rows.unshift(q);
  }
  const source=rows.join('\n');
  if(!/三阶|二阶|魔方|CFOP|F2L|[OP]LL|角块|棱块|十字|顶层|[URFDLB]2/.test(source))return;
  const facts=topics.filter(t=>t.domain.test(source) && (t.focus.test(question) ||
      /这|那|同时|再|它|刚才|改成|换成|改变|只靠/.test(question)&&t.focus.test(rows.at(-2)??''))).map(t=>t.fact);
  if(!facts.length || /(?:识别|训练|背|练).{0,16}[次人张]|总共多少|多少钱/.test(source))return;
  // A local reference cannot establish the meaning of an arbitrary acronym.
  if(/缩写|英文|翻译|术语|什么叫/.test(question))return;
  return {facts,prior:rows.slice(0,-1),question,advisory:true};
}

// Resolve only complete, isolated state descriptions. An additional
// transposition composes with the previous one. A replacement does not.
export function mechanicalProof(input:NonNullable<ReturnType<typeof cubeFacts>>){
  const {question:q,prior}=input;
  if(input.criterion==='surface')return surfaceProof(input);
  if(input.criterion==='selection'){
    const direction=input.slow?'不高于':'不低于';
    return {state:{removed:input.slow?'largest':'smallest',metric:'duration',direction},
      answer:'不能。按有效用时计算，剔除'+(input.slow?'最慢':'最快')+'的成绩后，余下的算术均值'+direction+'完整均值。即使数值相同，保留的也只是部分样本。'};
  }
  const normal=/正对(?:着)?([URFDLB])面/.exec(q);
  const move=/(?:做|转|拧)(?:一次)?([URFDLB])(')?(?![0-9a-zA-Z'])/.exec(q);
  if(normal && move && normal[1]===move[1] && /时针/.test(q) &&
     !/背|另一|反面|镜|再|接|换|从[上下左右]|为什么|如何|哪[块条]/.test(q) &&
     !/[A-Za-z]/.test(q.replace(normal[0],'').replace(move[0],''))){
    const direction=move[2]?'逆时针':'顺时针';
    return {state:{face:normal[1],quarterTurns:move[2]?-1:1,view:'outside'},
      answer:direction+'。正对 '+normal[1]+' 面看，'+move[1]+(move[2]??'')+' 表示该面'+direction+'转 90 度。'};
  }
  // Applying a layer move permutes the entire ring by a cyclic shift.
  // Count fixed positions to reject a partial swap, independently of
  // what the unseen layers might contain.
  if(/十字/.test(prior.join('')) && /只(?:靠|用)?转(?:动)?(?:底层|顶层|十字层)/.test(q) &&
     /(?:只有|仅有)?两条(?:相?邻|相对)?棱(?:侧色|位置)?(?:互换|对调)/.test(q) && !/同时|再|先|另外|不是|如果不/.test(q))
    return {state:{positions:4,fixed:2,possibleFixed:[0,4]},answer:'不能。转动整层会让四条棱一起循环移位，无法只互换其中两条并保持另两条不动。'};
  const skip=q.match(/(?:OLL|PLL)\s*skip/ig);
  if(skip?.length===1 && /^(?:标准)?(?:CFOP)?(?:中|里)?(?:可以|能|会)?(?:出现|有)?(?:OLL|PLL)skip(?:吗)?[,，?？]?(?:这)?(?:代表什么|说明什么|含义|是什么意思)[?？]?$/i.test(q.replace(/\s+/g,''))){
    const orient=skip[0].toUpperCase().startsWith('O');
    const lead=/可以|能|会/.test(q)?'可以。':'';
    return {state:{stage:orient?'OLL':'PLL',goal:orient?'orientation':'permutation up to AUF'},
      answer:lead+(orient?'OLL skip 表示顶层朝向已经正确，省去朝向公式，仍需检查排列。':
        'PLL skip 表示顶层排列已满足要求，不用执行排列公式，仍可能需要转动顶层对齐（AUF）。')};
  }
  // Signed quarter turns form a cyclic group. A half turn is its
  // own inverse regardless of the direction chosen for execution.
  const half=[...q.matchAll(/(?<![A-Za-z0-9])([URFDLB])2(')?(?![A-Za-z0-9'])/g)];
  if(half.length===2 && half[0][1]===half[1][1] && half[0][2]!==half[1][2] &&
     /结束|终态|结果/.test(q) && /区别|不同|一样|相同/.test(q) &&
     !/[A-Za-z]|重复|镜像|同时|先后|连续|其他|再做|后接|分别做两|转体|换手|指法/.test(q.replace(half[0][0],'').replace(half[1][0],''))){
    return {state:{face:half[0][1],quarterTurns:[2,-2],modulus:4},answer:'结束状态完全相同。两种写法都是同一层转 180 度，执行方向可以不同。'};
  }
  const aligned=[...prior].reverse().find(row=>/整体/.test(row)&&/半圈|180度/.test(row) && /其他全对|其余都好|其余全对/.test(row));
  if(aligned && /三阶/.test(aligned) && /顶层|底层/.test(aligned) && !/角块|棱块|中心|转体|[a-z]/i.test(aligned)){
    const face=aligned.includes('顶层')?'U':'D';
    const steps=[...prior.slice(prior.lastIndexOf(aligned)+1),q];
    let offset=2;
    for(const s of steps){
      const turn=/(?:做|转|补)(?:一次|一下)(?:同向)?([UD])(')?/.exec(s);
      if(!turn || turn[1]!==face || /不做|不要|反向|换面|换手|其他|其余|几次|改成只转两/.test(s) ||
         /[A-Za-z0-9]/.test(s.replace(turn[0],'')) || !/完成|对齐|呢/.test(s))return;
      if(/最初|起初|开始时/.test(s))offset=2;
      offset=(offset+(turn[2]?3:1))%4;
    }
    const remaining=['',face+"'",face+'2',face][offset];
    return {state:{face,offset,modulus:4,remaining},answer:offset===0?'能。'+(face==='U'?'顶层':'底层')+'已转到对齐位置，魔方复原。':'不能。还需再做 '+remaining+' 才能对齐。'};
  }
  if(input.criterion==='cross'){
    const target=prior[0].match(/([白黄红橙蓝绿])(?:色)?(?:底|十字|面朝)/)?.[1];
    const color=target?target+'色':'目标色';
    return {state:{edges:4,color,check:['face','side']},
      answer:'逐条检查四条十字棱，'+color+'面都要和同色中心在同一面。每条棱的侧色也必须对齐对应中心，四条都满足才算通过。'};
  }
  if(input.criterion==='mean'){
    const [a,b]=input.sizes;
    const total=a+b;
    if(a!==b && Number.isSafeInteger(total))return {state:{counts:[a,b],total},
      answer:'两组把数不同，合并时应按把数加权，权重分别为 '+a+'/'+total+' 和 '+b+'/'+total+'。各占一半会让把数较少的那组权重过大。'};
  }
  const previous=prior.at(-1)??'';
  const source=previous+' '+q;
  if(!/三阶/.test(source)||/二阶|四阶|大阶|贴纸|图案|中心朝向|编号|不合法|拆|举例|写出|公式|具体|最少|几步|如何|解释|证明|打乱|是否一定|不能|不可能|不可以/.test(source))return;
  if(/(?:其[他余]|别的)(?:块)?(?:都|全)?(?:不动|好|复原|不变|正确|对)/.test(source)){
    const swap=(s:string)=>/(?:交换|对调|互换)(?:一对|两个|两条)([角棱])(?:块)?(?:位置)?/.exec(s)?.[1];
    const single=swap(previous);
    const extra=swap(q);
    if(single && extra && single!==extra && /只|仅/.test(previous) &&
       !/同时|翻|扭|和|再/.test(previous) && /同时|再加|另外再/.test(q) &&
       /朝向(?:都|也|全)?(?:合法|正确|不变|对)/.test(q) && !/改为|换成|只有|仅|翻|扭|也不|只换|两对/.test(q)){
      return {state:{cornerParity:1,edgeParity:1,cornerTwistMod3:0,edgeFlipMod2:0},
        answer:'可以。角块和棱块各交换一对，两边都是奇置换，且朝向满足约束，普通三阶上可达。'};
    }
    if(!/同时|再|还|改|只|原地|若|如果|能|可以/.test(q))return;
    if(/(?:其[他余]|别的)(?:块)?(?:都|全)?(?:不动|好|复原|不变|正确|对)/.test(q) &&
       !/交换|扭|角|翻回|其[他余]棱|棱块以外/.test(q) && /拧层|能|可以|实现|呢|可达/.test(q+previous)){
      const flip=/(一|两|二|三|四|五|六|七|八|九|十|\d+)条棱(?:块)?(?:同时|都)?原地(?:单独)?翻面/.exec(q);
      if(flip && !/十[一二]|[两三四五六七八九]十|另|再|第|分别|加上|附加/.test(q)){
        const n=Number(flip[1])||'〇一二三四五六七八九十'.indexOf(flip[1].replace('两','二'));
        if(n>=1&&n<=12)return {state:{edges:n,edgeFlipMod2:n%2,otherChanges:0},
          answer:n%2?'不能。原地翻转奇数条棱违反棱翻转总和为偶数的约束。':'可以。原地翻转偶数条棱，翻转总和为偶数，置换和角块朝向均未变，满足全部可达条件。'};
      }
    }
  }
  if(/顶层|底层/.test(q) && /半圈|180度/.test(q) && /一[个次]动作|一步/.test(q) &&
     /(?:其[他余]|别的)(?:块)?(?:都|全)?(?:好|复原|正确|对)/.test(q) &&
     /整体/.test(q) && !/角块|棱块|换面|转体|不转|翻面|扭|旋转整个|[A-Za-z]|顶层.*底层|底层.*顶层/.test(q)){
    const face=q.includes('顶层')?'U':'D';
    return {state:{face,offset:2,turn:2,modulus:4},answer:'保持持方，做 '+face+'2，把'+(face==='U'?'顶层':'底层')+'转半圈即可对齐。'};
  }
}
