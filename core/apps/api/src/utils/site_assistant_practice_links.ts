import type { AssistantAnswer, AssistantMessage } from '@cuberoot/shared/site-assistant';
import { algorithmLearningGoal, algorithmPuzzle, algorithmTopic, displayed, setsIn } from './site_assistant_algorithm_request.js';
import { practiceDestination, publicLink } from './site_assistant_navigation.js';

const study=/怎么|如何|怎样|为什么|原理|学会|学习|想学|零基础|新手|从零|从头|练习|训练|练法|想练|先练|怎样练|该练|练什么|小白|入门|教学|讲解|解释|不懂|分不清|认不出|记不住|记混|搞混|卡住|老是|找不到|\b(?:how|learn|practi[cs]e|drills?|train|why|explain|beginner|struggle)\b/i;
const recognition=/认图|识别|辨认|分不清|认不出|认错|区分|辨别|看图|recognition|recogni[sz]|tell .* apart/i;
const skip=/(?:不要|不用|无需|别|不必|不想|不需要|禁止).{0,10}(?:链接|跳转|页面|入口|推荐|训练器|教程)|(?:只|仅)(?:要|用|给|需|输出|发)?(?:文字|文本|公式|解释|讲解|手顺|答案)|纯文字|翻译|改写|写一|文案|写作|出题|招新|世界排名|比赛成绩|(?:no|without|don't|do not).{0,14}(?:links?|pages?|recommend)|(?:text|moves|algorithms?) only/i;

function destinations(question:string,history:AssistantMessage[],answer:AssistantAnswer) {
  const q=question.normalize('NFKC');
  const card=answer.artifacts?.find(a=>a.kind==='algorithms');
  const goal=algorithmLearningGoal(q);
  if(!study.test(q) && !goal)return [];
  const puzzle=algorithmPuzzle(q);
  const beginner=/入门|零基础|新手(?!顺)|小白|初学|层先法|从零|从头|第一步|小花|beginner|layer.by.layer|\blbl\b/i.test(q);
  const cross=/十字|\bcross\b/i.test(q);
  // A reader's experience level can set the tone of an explanation.
  // It does not request a course. Keep actual learning and link requests.
  const explanation=/解释|原理|为什么|区别|判断|依据|是否|怎么算|原因|证明|explain|difference/i.test(q);
  if(!card && !algorithmTopic.test(q) && explanation &&
     !/入门|教程|教学|从零|链接|打开|怎么练|想学|求教|练习方法|练习入口|tutorial|link|learn/i.test(q))return [];
  const intro=beginner && /魔方|还原|复原|层先法|小花|cube|solve|\blbl\b/i.test(q);
  if(!card && !algorithmTopic.test(q) && (intro || beginner && puzzle)){
    if(puzzle==='2x2')return ['/tutorial/2x2-lbl'];
    if(puzzle==='4x4')return ['/tutorial/4x4-beginner'];
    if(puzzle==='fto')return ['/tutorial/fto-beginner'];
    if(puzzle && puzzle!=='3x3')return [];
    return [cross?'/tutorial/3x3-cross':'/tutorial/lbl'];
  }
  if(cross && !card && !/F2L|OLL|PLL/i.test(q) && (!puzzle || puzzle==='3x3') && /魔方|三阶|还原|复原|规划|预判|底色|棱|速拧|专练|练.{0,3}十字|十字练习|cube|3x3|cross (?:planning|drill)/i.test(q))
    return [/最优|最少步|optimal/i.test(q)?'/alg/3x3/cross':'/cross_trainer'];

  const ref=/这(?:条|个|种|组)|刚才|上面|那.{0,4}呢|继续|\b(?:this|these|that)\b/i.test(q);
  const recent=ref && !puzzle && !algorithmTopic.test(q) ? displayed(history.slice(-2)) : undefined;
  const previous=recent?.immediate && recent.groups.length===1 ? recent.groups[0] : undefined;
  const explicit=algorithmTopic.test(q) || puzzle ? setsIn(q,puzzle,true).filter(t=>t.puzzle!=='fto'||puzzle==='fto') : [];
  const topic=card ?? explicit[0] ?? previous;
  if(!topic){
    if(/CFOP/i.test(q) && beginner)return ['/tutorial/3x3-cross','/tutorial/f2l'];
    if(/角棱配对|角块.{0,8}棱块.{0,8}入槽|目标槽/.test(q))return ['/tutorial/f2l','/alg/3x3/f2l/select'];
    return [];
  }
  const {set}=topic;
  const root='/alg/'+topic.puzzle+'/'+set;
  const trainer=root+'/select';
  const identify='/recognize/'+set;
  if(set==='f2l' && (beginner || /哪个槽|槽位|目标槽|空槽|插槽|入槽|slot/i.test(q)))
    return ['/tutorial/f2l',trainer];
  if(topic.puzzle==='3x3' && recognition.test(q) && publicLink(identify) && !/不(?:是|练).{0,3}识别|识别没问题/.test(q))
    return set==='pll' && /双面|两面|two.sided/i.test(q)?[identify,identify+'/guide']:[identify];
  return goal==='principle' && !card ? [trainer,root] : [trainer];
}

// Recommendations belong to the displayed answer, never to its cited evidence
// or to an instruction to navigate. Keep explicit commands and prior actions intact.
export function attachPracticeLinks(result:AssistantAnswer,question:string,history:AssistantMessage[],lang:'zh'|'en'){
  if(result.navigation || result.actions?.length || result.clarificationOptions?.length || result.trip ||
     !result.answer.trim() || result.artifacts?.some(a=>a.kind!=='algorithms') ||
     result.sources.some(s=>s.statistics) || skip.test(question) ||
     (/(?:概率|分母|抽中|放回|probability)/i.test(question) && !/入口|链接|打开|网址|link/i.test(question)) ||
     /暂时无法|暂未生成|无法确认|请先提供|无法核实|not available|unavailable/i.test(result.answer))return;
  const actions=destinations(question,history,result).filter(href=>
    !result.sources.some(s=>s.href===href)).map(href=>practiceDestination(href,lang)).filter(a=>a!==undefined).slice(0,2);
  if(actions.length)result.actions=actions;
}
