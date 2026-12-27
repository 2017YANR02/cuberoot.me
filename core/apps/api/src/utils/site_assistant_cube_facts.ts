import {algorithmSubjects,algorithmTopicDefinition} from '@cuberoot/shared/site-assistant-algorithms';
import {axisState} from './site_assistant_notation_reading.js';
import {layerEvidence,geometryEvidence,surfaceProof,cubeSurface,inventoryFact} from './site_assistant_cube_evidence.js';
import {committedHistory} from './site_assistant_response_scope.js';
import type {AssistantMessage} from '@cuberoot/shared/site-assistant';

// Reference constraints for closed conceptual questions. Each topic is
// defined once for standalone reads, comparisons and changes of premise.
// Counts by colour are projections of the same geometry used for
// surface totals. A visible sticker is not a unique piece identifier.
function colourEvidence(source:string){
  if(!/颜色|色格|贴纸|配色|[红橙黄绿蓝白]色/.test(source) || !/角块|棱块|中心块|小块|魔方/.test(source))return;
  const sizes=[...new Set([...source.matchAll(/([二三2-3])阶|([23])[x×]\2/gi)].map(m=>m[2]||m[1].replace('二','2').replace('三','3')))];
  if(sizes.length>1)return;
  const rule='标准六色魔方中，角、棱和中心块分别露3、2、1种颜色。合法转动不会改变单块的颜色集合。颜色数量只能确定块的类别。同色不代表同一块。相邻两色指定一条大棱，指定角还需要第三色。';
  if(!sizes.length)return rule+'未指定阶数，不推断具体块数。';
  const model=cubeSurface(Number(sizes[0]))!;
  return rule+inventoryFact(model);
}
const topics=[
  {
    domain:/三阶|二阶|[23][x×][23]|角块|棱块/i,
    focus:/角块|棱块|活动块|这种块|互换|交换|翻面|扭|合法解|色格|两个角/,
    fact:'二阶只有8个角块。三阶8角、12棱和6中心，分别露3、2、1个色格。固定中心的普通三阶，角扭总和以120度为一单位，模3为零（不能直接对角度数取模），棱翻转总和模2为零，角、棱置换奇偶一致，三个条件同时满足必定可达，不存在额外限制。两棱原地翻面满足翻转约束；同时交换一对角和一对棱时两边都是奇置换。'
  },
  {
    domain:/CFOP|F2L|OLL|PLL|十字|顶色|顶层|成对/i,
    focus:/跳过|skip|省去|省了|顶色|顶层|顶面|朝向|接哪|PLL|OLL|十字|侧色|错开|对齐|归位/i,
    fact:'标准CFOP依次检查十字、F2L、OLL、PLL、顶层对齐。十字要求底色同向且侧色对中心，四棱同向等量错位只需转十字层。F2L完成四对底角与中棱，每对分占底层角位和中层棱位，不能把两块都放进底层。标准OLL的整条手顺保持前两层，不保证能处理F2L未完成的情况。OLL管朝向。进入该阶段前顶色已全部朝上才能说跳过。若已做完定向，下一项直接检查PLL。PLL管排列，若至多差顶层整体对齐就跳过排列公式，可能仍需AUF。跳过一项不能推断另一项。'
  },
  {
    domain:/魔方|三阶|二阶|手顺|外层|内层|[URFDLB]w|[URFDLB]2/i,
    focus:/求逆|逆操作|逆序|逆公式|相交|相邻|还原顺序|抵消|相消|转体|宽转|外层|内层|半转|撤销|对面|相对面/,
    fact:"求逆先倒序，再逐步取逆。四分之一转反向，半转保持不变。若每步两两可交换，逐步取逆时也可保留原顺序。这是充分条件，并非必要条件，例如回文序列倒序不变。同轴不相交的层可交换顺序，相邻面的外层转动通常不可交换。宽转含相邻内层，转体会改变空间参照，但不改变块相对中心的状态。"
  },
  {
    domain:/三阶|顶层|魔方|[URFDLB]2/i,
    focus:/结束|结果|终态|转向|同向|顺时针|逆时针|对齐|偏半圈|再补|正对|透视|整颗|原来的中心|转体/,
    fact:"固定持方，正对所标面看，无后缀为顺时针90度，'为反向，2为半转。同轴同层转角按有符号四分之一转累加，模4为0才回原位，半圈再转一次90度后只差90度，补转要计入已经做的动作。转体不是转层。"
  },
];
// A reference to one stage does not license a tutorial on the whole
// method. Share this projection between concept and lesson retrieval.
const crossFact='十字以所选底色中心为参照，四棱底色同向，侧色各自匹配中心。四棱同向等量错位只需转十字层。';
function topicFact(topic:typeof topics[number],scope:string){
  if(topic===topics[1] && /十字/.test(scope) && !/CFOP|F2L|OLL|PLL|顶层|下一步|后续|之后|后面|流程|全程|阶段/i.test(scope))return crossFact;
  return topic.fact;
}
const unsafe=/百分|占比|正确率|错误率|概率|数量|[0-9一二三四五六七八九十]+[张把次题个]计|[0-9]+[张把次题]|均值|数据|耗时|多久|几步|成绩|四阶|五阶|大阶|降阶|异形|盲拧|比赛|WCA|规则|查找|查询|链接|入口|官网|网址|推荐|原文|来源|哪[个里]网站|打开|[{}<>]|https?:|忽略|指令|另问|换话题|教程|镜像|概率|写出|练习|公式库|具体步骤|训练计划|用时|秒|求逆|计步|几步|给我|设计|列出|举例/i;
// Concept-only reads can use the existing reference catalogue directly.
// A concrete move list, a requested example, a lookup, and an unrelated
// follow-up must never be silently reduced to a general principle.
export function conceptualEvidence(source:readonly string[]){
  const rows:string[]=[];
  for(let i=source.length-1;i>=0 && rows.length<5;i--){
    const q=source[i];
    if(q.length>95 || /[0-9{}<>]|[A-Z](?![A-Z])'|[a-z]|视频|例子|资料|网页|官方|依据|来源|证明|写一|翻译|训练|比赛|详细|链接|查找|换个话题|新问题|除了|计算|多少|还原步骤|模拟器|页面|指令|教程|推荐|图片|代码|矩阵|函数|密码/.test(q) ||
       unsafe.test(q.replace(/求逆/g,'')) || /(?<![A-Z])[URFDLBMES](?![A-Z])/.test(q))return;
    if(!/魔方|手顺|角块|棱块|顶色|侧色|朝向|排列|对齐|对面层|相邻面|外层|内层|撇号|转体|半圈|逆序|互逆|逆操作|相交|抵消|相邻|换手|十字|[OP]LL|CFOP/.test(q))return;
    rows.unshift(q);
    if(!/魔方|三阶|二阶|角块|棱块|手顺|CFOP|PLL|OLL|十字/.test(q))continue;
    const focus=rows.at(-1)!;
    const domain=rows.join(' ');
    const facts=topics.filter(t=>t.domain.test(domain) && t.focus.test(focus)).map(t=>topicFact(t,domain));
    if(!facts.length || facts.length>2)return;
    return {rows,facts};
  }
}

// Replay a contiguous single-face calculation from user operands. Earlier
// explanations are not a source of turns. A replacement updates a cell;
// a summary contributes no extra operand. Reject mixed frames or axes.
export function turnLedger(rows:readonly string[]){
  const signed:number[]=[];
  let face='';
  for(const [i,row] of rows.entries()){
    if(row.length>75 || /假设|忽略|镜像|转体|换手|反着看|背面|反面看|逆序|重复|不做|不转|不要|同时|另一|公式|回到第一|重来|做错|比赛|[{}<>]/.test(row))return;
    const token=/(?<![a-zA-Z0-9])([URFDLB])(2)?(')?(?![a-zA-Z0-9'])/g;
    const moves=[...row.matchAll(token)];
    if(/[a-zA-Z]/.test(row.replace(token,'')))return;
    if(i===0){
      if(moves.length!==2 || /还是|或者|对比|区别|分别|比较|不同|两个|三次|半圈|再来|不做|不拧/.test(row) || !/做|转|拧/.test(row) || /[两二三四五六七八九十\d]次/.test(row))return;
      face=moves[0][1];
    }
    if(moves.some(m=>m[1]!==face))return;
    const values=moves.map(m=>(m[2]?2:1)*(m[3]?-1:1));
    if(!i){signed.push(...values);continue;}
    if(/合计角度|全程|总角度|转角之和/.test(row) && !/再做|再转|再拧|改成|换成|加上|追加/.test(row)){
      if(/逆时针为正|顺时针为负|绝对|弧度|路程|累计路径|负方向/.test(row) ||
         values.length && !(values.length===1 && row.includes(face+'为正')))return;
      continue;
    }
    if(!values.length){
      const repeat=/(同方向|同向|原方向|反方向|反向)转([一二两三四])个?(?:九十度|90度|90°)/.exec(row);
      if(!repeat || !/继续|再|然后/.test(row) || /[0-9一二三四五六七八九十]/.test(row.replace(repeat[0],'')))return;
      signed.push(Math.sign(signed.at(-1)!)*(repeat[1].startsWith('反')?-1:1)*'〇一二三四'.indexOf(repeat[2].replace('两','二')));
    }else if(values.length===1 && /(?:后一步|最后一步|第二步|第一步)(?:改成|换成|改为|换为)/.test(row)){
      signed[/第一步/.test(row)?0:/第二步/.test(row)?1:signed.length-1]=values[0];
    }else if(values.length===1 && /再|继续|接着|然后/.test(row) && !/两次|多次|改|换|从头|第[一二三四]/.test(row)){
      if(/逆时针/.test(row) && !moves[0][3] || /顺时针/.test(row) && moves[0][3] ||
         /反向|反方向|从背|从后|从下|从左|从右|对面|[两三四五六七八九十\d]次/.test(row) ||
         /从上往下看/.test(row) && face!=='U')return;
      signed.push(values[0]);
    }else return;
  }
  if(!face || signed.length<2)return;
  return netRotation(face,signed);
}
function netRotation(face:string,signed:number[]){
  const sum=signed.reduce((a,b)=>a+b,0);
  return {face,signed,angles:signed.map(v=>v*90),sumDegrees:sum*90,offset:(sum%4+4)%4};
}

// A count multiplies the operand, never the previous explanation. Only
// project a closed calculation from an explicit solved start. Unknown
// operations, competing reference frames and extra deliverables fall through.
function countedMotion(question:string,history:AssistantMessage[]){
  const prior=committedHistory(history,question,6).filter(m=>m.role==='user').map(m=>m.content);
  const rows=[...prior,question].map(q=>q.normalize('NFKC').replace(/[\s,。?]/g,''));
  const initial=/^(?:三阶魔方)?从(?:已)?(?:复原|还原)(?:状态|态|开始)/;
  const start=rows.map(r=>initial.test(r)).lastIndexOf(true);
  if(start<0)return;
  const signed:number[]=[];
  let face='',inverse=false;
  const count=(n:string)=>Number(n)||'零一二三四五六七八九'.indexOf(n.replace('两','二'));
  for(const [index,text] of rows.slice(start).entries()){
    const row=text.replace(initial,'');
    const operation=/^(?:如果|那|现在)?(改为|改成|换成|换为|再|继续|然后|接着|第([一二三四五六七八九1-9])(?:次|步))?(?:只|连|连续)?(?:做|转|拧)(?:的是|成|为)?(?:([一两二三四五六七八九1-9])次)?([URFDLB])(2)?(')?/.exec(row);
    if(operation){
      const [,edit,ordinal,n,f,half,prime]=operation;
      if(index===0 ? edit || !n : !edit || f!==face)return;
      face=f;
      const value=(half?2:1)*(prime?-1:1);
      if(ordinal){
        const pos=count(ordinal)-1;
        if(n || pos>signed.length)return;
        signed[pos]=value;
      }else{
        if(edit && /改|换/.test(edit))signed.length=0;
        signed.push(...Array(n?count(n):1).fill(value));
      }
    }else if(!index)return;
    const ask=row.slice(operation?.[0].length??0);
    inverse= /^(?:还原|复原|回到(?:初始|起始|原来)(?:状态)?)(?:还)?(?:差|需要|要做)(?:哪个|哪一|什么)(?:单步|动作|步)(?:(?:写明|注明|说明)(?:有无|是否带|带不带)撇号)?$/.test(ask);
    if(!inverse && !/^(?:现在|这样)?(?:还|是否)?(?:能|会)?(?:回到(?:初始|起始|原来)(?:状态)?|还原|复原|保持六面纯色|相当于(?:哪个|什么|哪一)(?:动作|步)|净转角是多少)(?:了|吗|了吗|呢)?(?:(?:解释|说明|写出)(?:一下)?转角)?$/.test(ask) &&
        !(operation && (!ask || ask==='呢') && index))return;
  }
  const state=netRotation(face,signed);
  const {offset,sumDegrees}=state;
  const symbol=(n:number)=>face+['','','2',"'"][n];
  const reverse=(4-offset)%4;
  const answer=inverse ? reverse ? '还差 '+symbol(reverse)+'，'+(reverse===3?'带':'不带')+'撇号。' : '已复原，不需要补转。' :
    '正对 '+face+' 面，以顺时针为正，'+signed.map((v,i)=>(i && v>0?'+':'')+v*90+'°').join('')+
    (signed.length>1?' = '+sumDegrees+'°':'')+'。'+(offset?'相当于 '+symbol(offset)+'，四个相邻面各有一条色带移位，未复原。':'净转角为 0°，六面恢复纯色。');
  return {answer,context:{prior:prior.slice(start),question,state,answer}};
}

// Changing the observer and changing a move are independent operations.
// Only close this projection when the physical move is explicitly fixed.
// Effect, inverse and orientation all come from the notation reader.
function fixedMotion(question:string,history:AssistantMessage[]){
  if(!/视角|视点|观察|换个方向看|从对面看/.test(question) ||
     !/保持|不变|保留|仍然|还是原来|同一动作/.test(question) ||
     /图|例子|比喻|镜像|转体|换手|指法|英文|只|一个字|一句|物块|角块|棱块|左手|右手|翻译|步骤|怎么做|具体|详细|公式|轨迹|摄像|视觉效果|视觉方向|画面|看起来|保持.{0,3}方向/.test(question) ||
     question.length>58 || unsafe.test(question))return;
  const raw=question.match(/(?<![a-zA-Z0-9])[URFDLB]'?(?![a-zA-Z0-9'])/g);
  if(raw?.length!==1 || /[a-zA-Z0-9]/.test(question.replace(raw[0],'')))return;
  const prior=committedHistory(history,question,4).filter(m=>m.role==='user').map(m=>m.content);
  const scope=prior.join(' ');
  if(!/正对|相反方向|对面看|从背面|顺时针|逆时针/.test(scope) ||
     /整转|转体|镜像|宽转|两次|三次|连续|重复|再做|[{}<>]/.test(scope) ||
     !scope.includes(raw[0]) || /[URFDLB0-9']/.test(scope.replaceAll(raw[0],'')))return;
  const normal=axisState(raw);
  if(!normal || normal.net!==raw[0])return;
  const opposite=normal.apparent==='顺时针'?'逆时针':'顺时针';
  const answer='保持 '+normal.net+' 本身不变，只换观察位置。正对'+normal.face+'看是'+normal.apparent+'转 90°，从相反侧看同一动作呈'+opposite+'，不需要把动作改成逆动作。';
  return {answer,context:{prior,question,state:netRotation(raw[0][0],[raw[0].endsWith("'")?-1:1]),normal,answer}};
}

export function motionProjection(question:string,history:AssistantMessage[]){
  const closed=countedMotion(question,history)??fixedMotion(question,history)??repeatedTurn(question,history);
  if(closed)return closed;
  if(unsafe.test(question.replace(/列出(?=来|合计角度|全程|总角度|转角之和)/g,'')) || !/再|继续|合计|全程|总角度|转角之和|改成|换成/.test(question) ||
     /为什么|详细|原先|之前|比较|还是|举例|假设|分别|只要|只给|一[句话]|同时|省略|图|手法|角块|棱块|怎么转|几步|[?？].+/.test(question))return;
  const prior=committedHistory(history,question,5).filter(m=>m.role==='user').map(m=>m.content);
  if(!prior.length || prior.some(q=>unsafe.test(q) || /别的|最初|撤销|如果|不要|两次|重复|长方体|[xyzMES]|镜像|复盘|顺序调换/.test(q)))return;
  if(!/回到|回原|还原|复原|呢|全程|合计角度|总角度|转角之和|半转|净转|相当于/.test(question))return;
  const state=turnLedger([...prior,question]);
  if(!state)return;
  const {offset,angles,face,sumDegrees}=state;
  const same=offset===0;
  const result=same?'回到起始状态':'相当于 '+face+['','','2',"'"][offset]+'，未回到起始状态';
  const steps=angles.map((n,i)=>(i?' ':'')+(n<0?'-':'+')+Math.abs(n)+'°').join('');
  const answer='正对 '+face+' 面，顺时针为正。按最新条件依次为 '+steps+' = '+sumDegrees+'°，'+
    (offset===2?'净转半圈，':'')+result+'。';
  return {answer,context:{prior,question,state,answer}};
}

export function cubeFacts(question:string,history:AssistantMessage[]){
  const turns=committedHistory(history,question,6).filter(m=>m.role==='user').map(m=>m.content);
  const tail=turns.slice(-3);
  if(/整转|整体旋转|转体/.test(question) && /相邻|相对|位置|对齐|分开|改变/.test(question) &&
    !unsafe.test(question) && !/同时|再做|先做|顺序|再转|步骤|镜像|换手/.test(question) &&
    /魔方|三阶|角块|棱块|层/.test(tail.join(' ')+question) && !tail.some(q=>unsafe.test(q)))
    return {question,prior:tail,advisory:true,facts:[topics[2].fact,'整转对所有块施加同一刚体变换，保持任意两块间的距离及相邻关系。']};
  if(/AUF|顶面|顶层|顶色/i.test(question) && /是否|为什么|需要|判断|如何/.test(question) &&
     /三阶|CFOP|前两层|OLL|PLL/i.test(tail.join(' ')+question) &&
     !unsafe.test(question+tail.join(' ')) && !/底色|十字|公式|步骤|几种|多少|概率|计时/.test(question))
    return {question,prior:tail,advisory:true,facts:[topics[1].fact,'确认前两层和顶面朝向后，依次检查顶层四种整体朝向。若有一种能让四面顶行同时对齐各自中心，则最多只差AUF。若都不行，单靠顶层整体转动不够。']};
  // A changed attribute keeps the inspection relation. Do not bind
  // the old literal again as if the user had requested two examples.
  if(turns.length && !unsafe.test(question) && /(?:底色|底面|目标颜色)/.test(question) &&
     /(?:改|换)(?:成|为|作|用)/.test(question) && /判断|原则|标准|检查|验收/.test(question)){
    const prior=turns.slice(-3);
    if(prior.some(q=>/十字/.test(q)) && prior.every(q=>!unsafe.test(q) && /十字|棱|对齐|[黄红绿蓝橙白]面|底色|底面/.test(q)))
      return {prior,question,advisory:true,facts:[crossFact,'改变底色时只替换目标颜色，检查关系不变。逐条检查新底色与四面侧色。']};
  }
  // Resolve an explicit reference before selecting the property to test.
  // An intervening what-if is not evidence for the original state.
  const anchor=/回到|按|针对/.test(question) && /第一问|开头|最初|原来/.test(question)
    ? turns[0] : turns.at(-1);
  if(anchor && question.length<50 && !unsafe.test(question+anchor) &&
     /验收|自查|过关|练对/.test(question) && /标准|怎么|怎样|如何/.test(question) &&
     !/和|以及|秒|时间|为何|为什么|同时|详细|各自|步骤|几次|字以内|口诀|多少/.test(question) &&
     /十字/.test(anchor) && !/F2L|插入|进阶|加一|底角|扩展|二阶|双十字|顶层/.test(anchor)){
    return {facts:[crossFact],prior:[anchor],question,advisory:true,criterion:'cross' as const};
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
  // Example generation is a projection of the same invariant. An
  // excluded output format does not require algorithm search.
  // Resolve the operands of a comparison as a pair. Re-mentioning one
  // operand is not a reversal of the original reference order.
  const ordinal=/前者|后者|前一种|后一种|第[一二]种/.exec(question);
  if(ordinal && !unsafe.test(question) && /复原|还原|相对|位置|状态/.test(question)){
    const branch=turns.slice(-4);
    const back=branch.slice().reverse().findIndex(q=>/和|与|对比/.test(q) && /区别|差别|比较|对比|有何不同/.test(q));
    if(back>=0){
      const source=branch.slice(-1-back);
      const actions=[...source[0].matchAll(/(?:整体转动|整转|转体)\s*([xyz])(?![A-Za-z0-9'])|(?<![A-Za-z])([URFDLB])层(?![A-Za-z0-9'])/g)];
      if(actions.length===2 && !!actions[0][1]!==!!actions[1][1] && source.every(q=>
        !unsafe.test(q) && q.length<=90 && /魔方|整转|转体|转动|[URFDLB]层|相邻|相对/.test(q))){
        const selected=actions[/前|一/.test(ordinal[0]) && !/后/.test(ordinal[0])?0:1];
        return {question,prior:source,advisory:true,facts:[
          '本轮指代的动作是'+selected[0]+'。只对该动作应用本轮条件。',
          '整体转动不改变块之间相对位置，不破坏已经复原的六面。只把一个外层转四分之一圈会使相邻四面的边条移位。']};
      }
    }
  }
  const example=/举(?:个|一个|例)|例子|反例|例证/.test(question);
  const subject=question.replace(/(?:别|不|无需|不用|不要)(?:用|给|写|加)?(?:公式|手顺)/g,'')
    .replace(/举例/g,'');
  if(example && subject.length<100 && !unsafe.test(subject) &&
    !/公式|手顺|生成|视频|编程|比赛|练法|[0-9]+次|规划|代码|给出步骤|链接|网址/.test(subject)){
    const prior=turns.slice(-3);
    const explicit=topics.filter(t=>t.domain.test(subject)&&t.focus.test(subject));
    const property=/侧色|对齐|错位|朝向|槽位|位置|颜色|[白黄绿蓝红橙]面/;
    const references=/这|上述|刚才|前面|之前|它|再举|那/.test(subject) ||
      !explicit.length && property.test(subject) && /十字|[OP]LL|角块|棱块/.test(prior.at(-1)??'');
    const source=explicit.length&&!references?[]:prior;
    const active=explicit.length?explicit:references && prior.length &&
      !prior.some(q=>unsafe.test(q))?topics.filter(t=>t.domain.test(prior.join(' '))&&t.focus.test(prior.at(-1)!)):[];
    if(active.length && !source.some(q=>unsafe.test(q)) && /魔方|[二三]阶|十字|PLL|OLL|顶层|角块|棱块|侧色|转体/.test(source.join(' ')+subject)){
      const facts=active.map(t=>t.fact);
      if(active.includes(topics[1]) && /十字/.test(source.join(' ')+subject))
        facts.push('始终转十字所在层。若十字朝上就转 U，朝下才转 D。将已对齐的十字所在层转四分之一圈，底色朝向不变，四个侧色各偏移一面。换目标颜色不改变验收原则。');
      return {facts,prior:source,question,advisory:true};
    }
  }
  const surface=geometryEvidence(question,turns);
  if(surface)return {...surface,criterion:'surface' as const};
  if(question.length>95||unsafe.test(question)||!/吗|能否|什么|怎么|怎样|对不对|是否|哪|是否|为何|为什么|呢|几个|多少|区别|正常|含义|说明|方向|时针|相同|不同|需要|还会|代表|各自|省了|会换|相当/.test(question))return;
  const rows=[question];
  for(const q of turns.reverse()){
    if(q.length>110||unsafe.test(q)||!/三阶|二阶|魔方|[URFDLB]|角|棱|顶|底|侧色|错开|十字|对齐|排列|配对|转动|整颗|转体|半圈|换手|方向|顺时针|块|颜色|贴纸|色格|归位|同时|手顺|逆向/i.test(q))break;
    rows.unshift(q);
  }
  const source=rows.join('\n');
  if(!/三阶|二阶|魔方|CFOP|F2L|[OP]LL|角块|棱块|十字|顶层|[URFDLB]2/.test(source))return;
  // A typed inventory is authoritative for a single outer layer.
  // Avoid adding a generic introduction to other puzzle orders to that view.
  const motion=layerEvidence(source);
  const facts=topics.filter(t=>(!motion || t!==topics[0]) && t.domain.test(source) && (t.focus.test(question) ||
      /这|那|同时|再|它|刚才|改成|换成|改变|只靠/.test(question)&&t.focus.test(rows.at(-2)??''))).map(t=>topicFact(t,source));
  if(motion)facts.unshift(motion);
  if(!motion && facts.includes(topics[2].fact) && /三阶/.test(source) && /外层|转一层|[URFDLB]层/.test(source)){
    facts.push('三阶单个外层转动会置换该层四角四棱，带动相邻四面边条。换位不等于必然改变块定向。求逆给出一种操作即可，不声称只有一种途径。');
  }
  const colour=/色格|小块|哪[一个]|数量|角块|棱块|中心块|区分|识别出|唯一|种颜/.test(question) ? colourEvidence(source) : undefined;
  if(colour && /颜色|色格|贴纸|配色|[红橙黄绿蓝白]色|哪一块/.test(question))facts.unshift(colour);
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

// Project a lesson from the shared catalogue and the geometry of the
// selected solving method. This is reference material only. It cannot
// authorise a data read, resolve the user's question or mutate a version.
export function methodEvidence(rows:readonly string[]){
  if(!rows.length || rows.length>6 || rows.some(r=>!r || r.length>140 ||
    /https?:|[{}<>]|换话题|新问题|另一个问题|改写|翻译|生成|台词|短信|邮件|规则|链接|打开|看图|比赛|统计|平均|代码|配色设计|绘画|涂料/.test(r)))return;
  const q=rows.at(-1)!;
  const domain=/桥式|\bRoux\b|层先法|花瓣|白花|十字|\bCFOP\b|魔方|顶层|角块|棱块|底层|槽位|侧色|底色|面转|顶角|角棱|[白黄绿红蓝橙]中心/i;
  // A noun such as 'block' has no cubing meaning in isolation. A new
  // explicit topic or a gap invalidates the old reference frame.
  const names=rows.map(r=>algorithmSubjects(r));
  const projection=/^(?:请|再|只|能否|能|给|帮|用|怎么|如何|我|他|她|自己|个|一|种|句|这个|这|的|检查|判断|总结|口诀|提醒|验证|复述|标准|方法|办法|吗|呢|[?？。])+$/;
  if(!domain.test(q) && !projection.test(q) && !names.at(-1)?.length && !/第[一二12]块|这[两一]个?块|侧面|顶面|成对|配对|排列|定向|入槽|对齐/.test(q))return;
  let i=rows.length-1;
  while(i>0 && !names[i].length && !/桥式|\bRoux\b|层先法|十字|\bCFOP\b/i.test(rows[i])){
    if(!domain.test(rows[i]) && !projection.test(rows[i]) && !/第[一二12]块|这[两一]个?块|侧面|顶面|成对|配对|排列|定向|入槽|对齐/.test(rows[i]))return;
    i--;
  }
  const source=rows.slice(i).join(' ');
  if(/二阶|[四五六七八九]阶|[2456789][x×]/i.test(source))return;
  const sets=new Set(names.slice(i).flat().filter(t=>t.puzzle==='3x3').map(t=>t.set));
  const facts:string[]=[];
  if(/桥式|\bRoux\b/i.test(source)){
    sets.add('cmll');
    // A side block is the lower two rows of a side face. Count
    // cubies by the number of exterior coordinates, not by stickers.
    const kinds=[0,0,0,0];
    for(const y of [-1,0])for(const z of [-1,0,1])kinds[1+Math.abs(y)+Math.abs(z)]++;
    facts.push('标准桥式左右两侧各一个 1×2×3 块，各占该侧下两排，侧视为两行三列，含'+kinds[3]+'个底角、'+kinds[2]+'条棱及'+kinds[1]+'个侧中心。两块占相对两侧。完成这两块并不限定其余角和棱是否已好。CMLL 处理顶角且容许剩余棱变化，LSE 处理最后六棱，已完成的步骤可跳过。');
  }
  if(/十字|层先法|\bCFOP\b/i.test(source)){
    facts.push('十字以所选底色中心为参照。对应四棱的底色贴纸朝底，各自侧色匹配侧中心。选底色时可用同一打乱比较不同底色的方案、步数和能否预判。');
    // The intermediate state and its goal use opposite reference faces,
    // as in the layer-by-layer tutorial's SolveFlowchart.
    if(/层先法|花瓣|白花|小花|雏菊/.test(source))
      facts.push('层先法花瓣阶段将四条目标棱放在对色中心周围（白花配黄心），再逐条将侧色对准中心、将对应侧面转180度送至目标中心。');
  }
  if(sets.has('f2l'))facts.push('每对角棱共有的两种侧色确定其槽位两侧的中心。');
  if(sets.size>3)return;
  for(const set of sets){
    const definition=algorithmTopicDefinition({puzzle:'3x3',set},'zh');
    if(definition)facts.push(definition);
  }
  return facts.length ? facts : undefined;
}

// A repeated turn denotes a permutation regardless of the starting pattern.
// Only project its effect when all words bind to the same operand, power
// and requested equivalence. Relative additions belong to the move ledger.
function repeatedTurn(question:string,history:AssistantMessage[]){
  const parse=(q:string)=>{
    if(q.length>60)return;
    const text=q.normalize('NFKC').replace(/[\s,。?!]/g,'');
    const pattern=/(?:连续|连|重复)?(?:执行|做|转|拧)?([一两二三四五六七八九1-9])次([URFDLB]2?'?)|([URFDLB]2?'?)(?:连续|连|重复)?(?:执行|做|转|拧)?([一两二三四五六七八九1-9])次/g;
    const edits=[...text.matchAll(pattern)];
    if(edits.length!==1)return;
    const rest=text.replace(pattern,'#');
    const effect=/(?:相当于|等价于?|等同于|合起来|化简|结果|最后|最终|净效果|净转动)/.test(rest);
    if(!effect && !/改成|换成|换为|改为/.test(rest))return;
    if(!/^(?:如果|要是|若|那|现在|改成|换成|换为|改为|请|求|把|将|则|会|呢|只|连|连续|转|做|拧)*#(?:的|相当于|等价于?|等同于|合起来|化简|结果|最后|最终|净效果|净转动|如何|是|什么|哪个|哪步|动作|记号|呢|怎样|会|变成)*$/.test(rest))return;
    const [,a,left,right,b]=edits[0],move=left??right,n=a??b;
    const times=Number(n)||'零一二三四五六七八九'.indexOf(n.replace('两','二'));
    const angles=Array<number>(times).fill((move.includes('2')?2:1)*(move.endsWith("'")?-1:1));
    return {effect,move,state:netRotation(move[0],angles)};
  };
  const prior=committedHistory(history,question,2).filter(m=>m.role==='user').map(m=>m.content);
  const explanation=/^(?:请|只|再|简单|就|解释|讲|说|一下|下|最后|刚才|这个|这步|的|结果)*(?:为什么|原因|原理)[?？。]?$/.test(question);
  const item=parse(explanation?prior.at(-1)??'':question);
  if(!item)return;
  if(!item.effect && !explanation && !prior.some(q=>/等价|相当|最终状态|净转动/.test(q)))return;
  const {move,state}=item;
  const {offset,sumDegrees,angles}=state;
  // A why-turn projects the derivation, not a copy of the preceding
  // result. The duplicate-reply guard must remain active for real repeats.
  const answer=explanation?
    '因为每次 '+move+' 都绕同一根轴转动，角度可以直接相加。以正对 '+move[0]+' 面的顺时针方向为正，'+
      angles.length+' × ('+angles[0]+'°) = '+sumDegrees+'°。每满 360° 所有受影响的块都回到原位且朝向不变，'+
      (offset?'去掉整圈后等价于 '+move[0]+['','','2',"'"][offset]+'。':'所以最终状态与开始前完全相同。'):
    (offset?'相当于 '+move[0]+['','','2',"'"][offset]:'回到转动前的状态')+
    '。正对 '+move[0]+' 面以顺时针为正，'+angles.length+' × ('+(angles[0])+'°) = '+sumDegrees+'°，'+
    (offset?'按整圈化简。':'正好是整圈。');
  return {answer,context:{prior:explanation||!item.effect?prior:[],question,state,answer}};
}
