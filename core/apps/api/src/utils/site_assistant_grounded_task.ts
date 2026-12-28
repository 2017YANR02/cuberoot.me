import {colourCubeOrder} from "./site_assistant_mechanics.js";
import {outcomeRateProof} from './site_assistant_measurement_proof.js';
import {inventoryFact,movementEvidence,sameFaceProof,surfaceInventory} from './site_assistant_cube_evidence.js';
import type {AssistantMessage} from '@cuberoot/shared/site-assistant';
import {committedHistory} from './site_assistant_response_scope.js';
import {axisState} from './site_assistant_notation_reading.js';

// Route by what the answer depends on. A puzzle, case or move can be a
// label in an experiment, not a request for an algorithm or a page.
const outside=/https?:|[{}<>]|忽略|指令|原文|外汇|账号|手机|编程|汽车|股票|医疗|计时器设置|个人中心|软件|功能|教程|动图|评分表|历史记录|多长时间能|我的排名|查询|最新|官网|资料库|我的成绩|链接|入口|网站|站内|网址|页面|跳转|打[开印]|查找|官方纪录|排行榜|世界纪录|报名|推荐购买|多少钱|哪款|品牌|新闻|最新版本|版本号|镜像|镜面|求逆|求解器|复原周期|分解公式|循环长度|演示动画|表格|翻译|引用|出处|哪个选手|^换个话题|给.*公式|公式库|图解|判罚|申诉|扣分|官方条文|第.{1,3}条|条款|规则编号|按图|照片里|查一下/;
const perspective=/(?:从|正对|在|朝)[上下左右前后背][面侧方边].{0,8}[URFDLB]'?(?![a-zA-Z])/;
const puzzle=/魔方|节拍器|一拍一步|三盲|盲拧|三阶|[二四五六七八九十]阶|手顺|配对|打乱|计时赛|还原|[OP]LL|F2L|CFOP|转体|十字|宽转|[URFDLB]w|[URFDLB]2|DNF|TPS|拧|^做\s*[xyz]\b/i;
const sport=/上场|裁判|参赛|比赛|正式赛|赛场|成绩单|WCA/i;
const procedure=[
  {match:/观察|抢先|开始|准备|起表|掀|揭|罩子|开表/,ids:['A3b1','A3b2','A3a1']},
  {match:/签字|成绩单|先签|签名|记录错/,ids:['A7b','A7c','A7c1']},
  {match:/争议|重来|重赛|补赛/,ids:['11e','A7c1']},
  {match:/手势|提示|暗示|帮忙|协助|赛中提醒|指导/,ids:['A5a','A5b']},
  {match:/标记|贴纸|改件|凸点|触觉|改装/,ids:['3j','3j3']},
];
const data=/均值|平均|相加|占比|比例|分母|概率|每组|TPS|用时|耗时|一拍|合计|总长|成功率|失败率|差值|极差|总共|抽到|抽中/i;
const experiment=/单变量|只改变|只改一个|对照|评估|练习量|先后顺序|验收|验证效果|控制变量|怎么知道|稳定性|更稳定|最稳定/;
const training=/练习|训练|练法|练[的好习过完到]|怎么练|规划|验收|案例|混练|停顿|短解|识别|观察|打乱纸|复盘|录像|视频|补拍|贴纸|润滑|磁力|弹簧|调节|松紧|示范|教[学课]|鼓励|试哪|过头/;
const notation=/(?<![A-Za-z])[URFDLB]w|宽转|整体转|转体|小写\s*[xyz]|(?:^|做|转|一次)\s*[xyz](?![a-z])|顺时针|逆时针|撤销|撤回|半转|半圈|棋盘格|[URFDLB]2\b/;
const parity=/奇偶|奇置换|偶置换|原地翻|棱翻|翻[过转]|扭转|交换一对|只交换/;
const circuit=/电压|电路|电气|(?<!成)功率|电流|相电/;

function contextRows(question:string,history:AssistantMessage[]){
  const past=committedHistory(history,question,6,true).filter(m=>m.role==='user').map(m=>m.content);
  const rows=[...past,question];
  // Never truncate a branch into an apparently complete set of operands.
  if(rows.some(q=>q.length>100 || outside.test(q)) || rows.join('').length>360)return;
  if((!puzzle.test(rows[0]) && !perspective.test(rows[0])) || circuit.test(rows.join('')))return;
  return rows;
}

export function groundedTask(question:string,history:AssistantMessage[]){
  const rows=contextRows(question,history);
  if(!rows)return;
  const thread=rows.join('\n');
  const prior=rows.slice(0,-1);
  const facts:string[]=[];
  let moveTask=false;
  const ids:string[]=[];
  const current=rows.at(-1)!;
  const live=sport.test(thread) && !/家里|私下|在家|日常|平时|课上|社团|队内/.test(current);
  if(sport.test(thread)&&!live){
    if(!procedure.some(p=>p.match.test(thread)))return;
    facts.push('区分日常练习和比赛。私下同意的指导可以进行，不要套用竞赛条款。');
  }else if(live){
    const rule=procedure.find(r=>r.match.test(current));
    if(rule && !/复盘|视频|练习量|如何练|怎么练|练法|建议|几秒|多少秒/.test(current)){
      ids.push(...rule.ids);
    }else if(!/赛后|重拧|复盘|交流/.test(thread))return;
    facts.push('正式赛和自主练习分开。赛后不得干扰他人或泄露仍在使用的打乱，练习记录不可替换官方成绩，但可标注条件作参考对照。');
  }else if(/样本|筛选|保留|分母/.test(thread) && /记录|计入|保留|排除|舍弃|剔除/.test(current) &&
      /是否|应该|要不要|应不应|应当|还应|需要|能否/.test(current)&&/占比|比例|成功率|失败率|达标率/.test(current)){
    facts.push('先确定要评估的总体。估计达标比例时，分母需要所有符合纳入条件的样本，包括未达标者。区分记录实际样本与假设中没有此类样本，不推测未给出的数值。');
  }else if(data.test(thread) && /(?:[0-9]|[两一二三四五六七八九十]+[张次个把组人])/.test(thread) && !/公式|单次PB|窗口|两行|分段|名次|胜负|求和公式|Ao5|\bao\d|记号/i.test(thread)){
    if(!/抽|概率|占比|分母|每组|一拍|均值|接力|TPS|成功率|失败率/.test(thread))return;
    facts.push('只解计算，不对标签作魔方术语解释。按原始数量重建依赖链，保留单位与比例。后续只替换明确改变的量，再重算依赖值。首次、原始指修改前的数值。');
    if(/抽|概率/.test(thread)){
      // Keep counts separate from labels (a label can itself contain a numeral).
      const counts=[...rows[0].matchAll(/(?<![\d十百千万抽取选摸拿])([1-9]\d{0,3}|[一二两三四五六七八九])张/g)];
      if(counts.length>1 && !/其中|共|总|另外|剩|[十百千万]|负|减|增加/.test(rows[0].replace(/十字/g,''))){
        const groups=counts.map(m=>Number(m[1])||'〇一二三四五六七八九'.indexOf(m[1].replace('两','二')));
        if(groups.every(n=>n>0))facts.push('按出现顺序，各组张数为 '+groups.join('、')+'。若各组互斥且完整，起始总数为 '+groups.reduce((a,b)=>a+b)+'。');
      }
      facts.push('按抽样前后的样本空间计数。放回恢复原数量，不放回从该类与总数同时扣除。卡片上的内容仅作分类标签。');
    }
    if(/DNF|DNS/.test(thread))facts.push('DNF 属于尝试失败，DNS 未尝试。区分计划数、尝试数、成功数。');
    if(/步|拍/.test(thread))facts.push('步数＝每拍步数×每分钟拍数×分钟数。每秒步数按实际指定的时间口径。');
  }else if(experiment.test(current) || training.test(thread) && !notation.test(current) && !parity.test(current)){
    if(rows.length>1 && !/课堂|教学|鼓励|打乱纸|示范|练法/.test(thread) && !puzzle.test(current) && !training.test(current) && !experiment.test(current) && !/这|那|明天|继续|这样|它|刚才|上次|还|替代/.test(current))return;
    if(!/课堂|教学|鼓励|打乱纸|示范|练法/.test(thread)&&!training.test(current)&&!experiment.test(current)&&!/如何|为什么|怎么|哪个|两种|明天|能否|可以|应该|影响|要不要|如果|怎么做|能用|还能|复原吗/.test(current))return;
    if(/比赛成绩|选手|赛季|记录表|训练器|打乱生成|限时|练习计划|备用|[0-9]分钟|哪条公式|目标成绩/.test(current))return;
    const hardware=/磁力|润滑|弹簧|松紧|轴距|档位|阻尼|过冲|手感/.test(thread);
    const paired=/对照|交替|比较|对比|先后顺序|单变量|控制变量/.test(thread);
    if(paired)facts.push('只对题中要比较的对象控制其他变量，多次等量试验。不要引入新组或新的比较对象。');
    if(hardware)facts.push('手感不能证明具体设置或因果。过冲可对照试验较强定位或增加阻尼，避免断言调节方向必然有效。');
    if(/验收|达标|做对|过关|检验/.test(thread))
      facts.push('以原活动为验收对象，给出可观察的判据和明确的通过条件，保留排除项。新设门槛注明是练习建议。只在用户要求时比较分组。');
    const inventory=surfaceInventory(rows);
    if(inventory)facts.push(inventoryFact(inventory));
    if(/贴纸|色格|角块|棱块|中心块/.test(thread))
      facts.push('区分实体块与露出的色格。逐面按阶数计算色格，角、棱、面心分别有三、二、一枚外露色格。范围变为全体时取消旧的单色或局部限制。');
    if(/识别|案例|混淆|老混/.test(thread))
      facts.push('识别训练按可观察特征分组，比较容易混淆的案例，换角度打乱顺序独立盲验，记录错认。');
    if(/十字/.test(thread))facts.push('底层十字要求四条棱的底色和侧色分别与相应中心对齐。');
    if(/F2L|角棱配对|最后[一两二三四]对/i.test(thread))
      facts.push('F2L 的目标是角棱对进入正确槽位且保持已解部分，不要求复原顶层。');
    if(/十字|F2L|角棱配对|最后[一两二三四]对/i.test(thread) && /衔接|分段|停顿/.test(thread))facts.push('测阶段衔接用前段末次转动结束到下一段首次转动开始。');
    if(/视频|录像|复盘|补拍/.test(thread))
      facts.push('区分可见动作与未拍部分，不能猜测起始状态、完整动作或思考内容。');
    if(/打乱纸/.test(thread))facts.push('非正式活动不默认有官方序列，打乱按组隔离、核对并保密，混用后先暂停并向负责人核实，正式赛不能自编顶替。非正式练习按主办安排，避免临时替换导致同组条件不一致。');
    if(/盲拧|触觉/.test(thread))facts.push('触觉特征可能暴露块的位置或朝向。区分辅助教学和正式参赛。');
    // A substitution request only changes the unavailable dependency.
    // Keep the learning objective and remove any reliance on that resource.
    if(/替代|代替|改用|用不了|没法用|不能用|失效|坏了/.test(current))
      facts.push('保留原目标和仍可用的条件，针对缺少的资源给出可执行的替代方法，并说明如何达到同一目的。除非要求多种方案，选最合适的一种即可。');
    if(/分配|分工|负责/.test(thread) && /助教|老师|教学|教练/.test(thread))
      facts.push('区分人数、职责数和可选方案数。每套方案分清所有人的职责并遵守已知能力限制，避免无关的器材和训练指标。');
    else if(/示范|教学/.test(thread))facts.push('围绕教学对象和可用的演示条件给可操作建议。区分演示者和观察者的视角，不假设现场一定有设备。');
    if(/鼓励|提醒|文案/.test(current))facts.push('直接写成稿，不加称谓标签或引号。面向受众，不向提问人解释。鼓励用第二人称，肯定具体做法，不保证结果。');
  }else if(parity.test(thread) && /三阶/.test(thread) && !/四阶|降阶|大阶|翼棱/.test(thread)){
    moveTask=true;
    facts.push('固定中心三阶同时满足三条件即可达：棱翻转和模2为0，角扭转和模3为0，角棱置换奇偶一致。每对互换反转对应奇偶，先判所问的单项约束。在常用的按位置定义的棱朝向下，每次面转翻转数为偶数，可为0或4。');
  }else if((perspective.test(thread)||notation.test(thread)) && !/公式库|算法|步骤拆解|生成打乱|给出打乱|手法推荐/.test(thread)){
    if(!notation.test(current)&&!perspective.test(current)&&!/正对|那|撤|两步|指标|HTM|QTM|朝向|原来|位置|方向|换成|逆向|右侧|左侧|还原|抵消|对面|相同|几度|哪个|顶面|做完|接在|效果/.test(current))return;
    moveTask=true;
    facts.push("正对标记面看顺时针为正，' 表示反向，2 表示半转。相反侧看方向反转。w 表示含相邻内层的宽转。");
    if(/转体|整体转|外层/.test(thread))facts.push('整体转动不改变块的相对位置，也不反转正对同一面观察的旋向。面转使块换位，朝向变化取决于所转面与参照系，不能一概而论。');
    if(/[xyz]/.test(thread))facts.push('整体 x、y、z 分别同 R、U、F 方向。轴上两面不换位置。');
    if(/半转|撤|[URFDLB]2/.test(thread))facts.push('逆序求逆相消。半转自逆。同一面按带符号的四分之一转累加后模4。');
    if(/棋盘格/.test(thread)&&/三阶/.test(thread))facts.push('标准三阶复原态做 U2 D2 R2 L2 F2 B2 后每面角和中心同色，棱为该面对面色，形成六面棋盘格。同轴两面成对时三组能互换，整套再做一次复原。不能推广到任意顺序。');
    const axis=axisState([current]);
    if(axis && /时针|方向|哪边看|侧看|面看/.test(current) && /(?:从|在|朝|正对)[上下左右前后背][面侧边方]/.test(current))facts.push('本轮视角计算：'+JSON.stringify(axis));
  }
  if(!facts.length)return;
  if(moveTask)facts.push(...movementEvidence(rows));
  if(rows.length>1 && !/^(?:仍|按|用|他|她|它|这|那)/.test(current) && !puzzle.test(current) && !sport.test(current) &&
    /天气|地址|公司|网站|电压|车速|学校|汇率|餐厅|地铁|电子|函数|股票/.test(current))return;
  const proof=moveTask?sameFaceProof(rows):!sport.test(thread)?outcomeRateProof(rows):undefined;
  return {facts,prior,question,ids,proof};
}

// The previous output can identify an operand. It cannot establish that
// the operand solves anything. Verify the actual moves on a colour cube.
export async function publishedSequenceProof(question:string,history:AssistantMessage[]){
  if(question.length>55 || !/这套|这[条段串个组]|刚才|刚给|上面|同样|原样|照样/.test(question) ||
     !/再|又|重复|两[遍次]|连做/.test(question) ||
     !/复原|回到|起点|还原|抵消|发生什么|会怎样|什么效果|什么结果/.test(question))return;
  const remainder=question.replace(/这套|这[条段串个组]|刚才|刚给|上面|同样|原样|照样|完整|重复|连续|再|又|一[遍次]|两[遍次]|连做|手顺|公式|操作|顺序|执行|转|做|走|来|拧|跑|把|按|将|会|能|否|的|还|吗|呢|复原|回到|起点|原状|开始|初始|状态|还原|抵消|发生什么|怎样|什么效果|什么结果|[，,?？。\s]/g,'');
  if(remainder || /(?:再|又|重复).*两|两.*(?:再|又|重复)/.test(question))return;
  const branch=committedHistory(history,question,6);
  const source=branch.at(-1)?.content.trim().replace(/^`([^`]+)`$/,'$1');
  if(!source || source.length>320 || !/^[URFDLB]2?'?(?:\s+[URFDLB]2?'?){1,79}$/.test(source))return;
  const requests=branch.filter(r=>r.role==='user').map(r=>r.content).join('\n');
  if(!/三阶|3[×x]3/.test(requests) || /[二四五六七八九十]阶|镜像|求逆|大阶|图案魔方|带标|中心朝向|[2456789][x×]/.test(requests))return;
  const order=await colourCubeOrder(source);
  const identity=2%order===0;
  return {state:{source,order,repetitions:2},answer:'按刚才的 '+source+' 连做两遍，'+
    (identity?'会回到执行前的状态。':'不会回到执行前的状态。')+'这套手顺在普通三阶上的复原周期为 '+order+'。'};
}
