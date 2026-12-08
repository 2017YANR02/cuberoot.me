import type { AssistantAnswer, AssistantMessage } from '@cuberoot/shared/site-assistant';
import { learningLinksAnswer } from './site_assistant_navigation.js';
type Lang = 'zh'|'en';
const stmTopic=/\bstm\b|切层步数/i;
const goalTopic=/目标时间|目标秒数|目标次数|目标与分段|每天.*把数|每日练习量|练习目标|训练目标|每天想练|每天.{0,8}把|每日.*把|daily.*(?:goal|solve)|(?:time|solve) target|target (?:solve )?time|goals for cubes|cubing goals/i;
const pllTopic=/(?:两面|双面|相邻.*面|两个面|two[ -](?:sides?|sided|faces?)|front and right faces?).*pll|pll.*(?:两面|双面|相邻.*面|前面和右面|two[ -](?:sides?|sided|faces?)|front and right faces?)/i;
const orozcoTopic=/orozco/i;

function labeledCount(text:string,label:string) {
  const after=new RegExp('(?:'+label+')\\s*(?:记为|更正为|抄错[,，]?\\s*是|是|为|却是|显示|(?:column\\s+)?is|[:：=])?\\s*(\\d+)(?!\\d|\\.\\d)','i').exec(text);
  if(after)return Number(after[1]);
  const before=new RegExp('(?:^|[^\\d.])(\\d+)\\s*(?:个|次|步)?\\s*(?:'+label+')','i').exec(text);
  return before?Number(before[1]):undefined;
}

export function practiceReference(question:string,history:AssistantMessage[],lang:Lang):AssistantAnswer|undefined {
  const q=question.normalize('NFKC').trim(), previous=history.filter(m=>m.role==='user').at(-1)?.content??'';
  const zh=lang==='zh';
  if(/翻译|改写|写代码|translate|implement|mysql/i.test(q))return;
  const order=stmTopic.test(q) || stmTopic.test(previous) && /合并|两栏|turns|merged/i.test(q);
  if(order && !/\d[.,]\d|[-−]\s*\d|TPS|每秒|QTM|每分钟|calculate.*speed/i.test(q)) {
    // Parse each labelled quantity as a unit; a preceding value must not bind across punctuation.
    const turnLabel='(?:physical )?turns?|物理面转|物理转动',sliceLabel='STM|切层步数(?:\\s*STM)?';
    const keepTurns=/(?:Turns|物理面转)\s*(?:没变|沿用|照旧|不变)/i.test(q);
    const keepSlice=/STM\s*(?:没变|沿用|照旧|不变)/i.test(q);
    const turns=labeledCount(q,turnLabel)??(keepTurns && stmTopic.test(previous)?labeledCount(previous,turnLabel):undefined);
    const stm=labeledCount(q,sliceLabel)??(keepSlice && stmTopic.test(previous)?labeledCount(previous,sliceLabel):undefined);
    const equal=/两栏都是\s*(\d+)/.exec(q);
    const physical=turns??(equal?+equal[1]:undefined),slice=stm??(equal?+equal[1]:undefined);
    if(physical!==undefined && slice!==undefined && Number.isSafeInteger(physical) && Number.isSafeInteger(slice)){
      const delta=physical-slice;
      if(delta<0||delta>slice)return {answer:zh?`这两个数无法由切层合并得到。每合并一对面转，计数就少 1。给定 ${physical} 次面转，STM 只能在 ${Math.ceil(physical/2)} 到 ${physical} 之间；请核对两栏是否取自同一段。`:`Those totals cannot come from pair merging. With ${physical} face turns, STM must be between ${Math.ceil(physical/2)} and ${physical}. Check that both counters refer to the same segment.`,sources:[]};
      const detail=zh?'只看总数无法指出具体是哪两个动作，要看转动序列。':'The totals alone cannot identify the exact turns. Check the move sequence for that.';
      return {answer:zh?`Turns 记物理面转，STM 把符合条件的一对面转记为一个切层动作。两栏相差 ${physical} − ${slice} = ${delta}，所以合并了 ${delta} 对。整颗转体本身计 0。${detail}`:`Turns counts physical face turns; STM combines eligible pairs into a single slice move. ${physical} − ${slice} = ${delta}, so ${delta} pairs merged. Cube rotations count as zero. ${detail}`,sources:[]};
    }
  }

  if((orozcoTopic.test(q) && /角|corner/i.test(q) || orozcoTopic.test(previous) && /刚才|那张表|反方向|只算|辅助角扭转|普通目标/.test(q)) &&
    /只算|多少|几[个种条]|几条|总数|18|20|再背|新增|翻倍|how many|counting inverse/i.test(q) && !/棱块|边块|\bedges?\b|完整手顺|list.*algorithm/i.test(q)){
    const id='orozco-corners',href='https://www.speedsolving.com/wiki/index.php/Orozco_method#Corners';
    const count=zh?'在 UFR 缓冲、URB 辅助角的示例表里，6 个普通角各有 3 个目标贴纸，共 18 个普通三循环。另列 2 个辅助角扭转，合计 20 个案例。':'In the UFR-buffer, URB-helper example table, six ordinary corners have three target stickers each: 18 regular three-cycle targets. There are also 2 helper twists, giving 20 listed cases in total.';
    const reverse=zh?'反方向用原交换子的逆序列，目标数仍是 18，不用另外背 18 条。':'Use the inverse commutator for the reverse direction. It does not add another 18 targets to learn.';
    const onlyOrdinary=/只算.*普通|剔除.*普通目标/.test(q);
    const onlyTwists=/只数辅助角扭转/.test(q);
    const answer=onlyTwists?'只计辅助角扭转是 2 个案例。':onlyOrdinary?'只计普通三循环是 18 条，6 个普通角各 3 个目标贴纸。':count+' '+reverse;
    return {answer:answer+' [['+id+']]',sources:[{id,href,title:'Orozco method · Corners',read:false}]};
  }

  // A link-only edit may refer to either destination of the previous answer.
  // Walk back through link edits only, stopping at a new topic.
  const linkEdit=(text:string)=>/指南|教程|训练链接|练习入口|训练入口/.test(text) && /刚才|上一问|改发|只要|只看|只发/.test(text);
  let previousPll=pllTopic.test(previous);
  if(!previousPll && linkEdit(q)){
    for(const turn of history.filter(t=>t.role==='user').reverse()){
      if(pllTopic.test(turn.content)){previousPll=true;break;}
      if(!linkEdit(turn.content))break;
    }
  }
  if((pllTopic.test(q) && /认|识|判断|排除|recogn|learn/i.test(q) || previousPll && (/指南|这项训练/.test(q)||linkEdit(q))) &&
     !/OLL|手顺|公式|algorithm|对比.*其他/.test(q)){
    const base=learningLinksAnswer('learn two-sided PLL recognition',lang);
    if(!base)return;
    const onlyGuide=/(?:只[发要看]|改发)[^，。？！,;?!]{0,14}(?:指南|文字说明)|指南.{0,8}(只要链接|网址即可)|only (?:the )?guide/i.test(q);
    const onlyTrainer=/(?:单独|只[要发看]).{0,10}(?:练|训练).{0,5}(?:入口|链接)|only.*trainer/i.test(q);
    if(onlyGuide||onlyTrainer){
      const action=base.actions?.find(a=>onlyGuide?a.href.endsWith('/guide'):!a.href.endsWith('/guide'));
      if(action)return {answer:'[['+action.id+']]',actions:[action],sources:[{...action,read:false}]};
    }
    return base;
  }

  if((goalTopic.test(q)||goalTopic.test(previous)&&/几把|把数|每天|保存|当前项目/.test(q)) &&
    /计时器|timer|从哪|在哪|怎样保存|在哪填|怎么保存|goals for cubes|cubing goals|能设每天|我想分别设定|设置|分开存|全项目共用|保存|where do i type/i.test(q) &&
    !/提醒|手表|手机|账号|同步|通知|smartwatch|notify|周目标|weekly/i.test(q)){
    const action={id:'timer-goals',href:'/timer',title:zh?'计时器':'Timer'};
    return {answer:(zh?'打开计时器，在设置 → 训练 → 目标与分段中填写。目标时间按项目保存，先选好项目再输入秒数。每日目标次数填一天想完成的总把数，按回车或点到输入框外保存。':'Open the Timer, then Settings → Training → Goals and splits. Select the event before entering its Target time. For a daily volume goal, enter the number of solves under Daily solve goal. Press Enter or leave the field to save.')+' [[timer-goals]]',sources:[{...action,read:false}],actions:[action]};
  }
}
