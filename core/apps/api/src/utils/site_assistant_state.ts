import type {AssistantContext,QueryScope} from './site_assistant_context.js';
import type {AssistantRoute} from './site_assistant_routing.js';

// One exhaustive policy for intent inheritance, topic selection and archiving.
// A null subject denotes transient state which must never be resumed by name.
export const scopePolicy={
  'fun-board':{intent:'results',subject:null},
  'person-data':{intent:'results',subject:null},
  'owner-data':{intent:'results',subject:null},
  progress:{intent:'results',subject:null},
  podium:{intent:'results',subject:null},
  'home-events':{intent:'competitions',subject:null},
  population:{intent:'calculation',subject:/^(?:两组人数|集合人数|容斥)(?:统计|计算|题)?$/},
  sample:{intent:'calculation',subject:/^(?:那组数|那组数据|那批数据|样本|数据|数列)(?:题|统计|计算)?$/},
  ao5:{intent:'calculation',subject:/^(?:ao5|五(?:把|次)平均|average of five)(?:计算|题)?$/i},
  formula:{intent:'calculation',subject:/^(?:魔方)?(?:公式|手顺|镜像)(?:计算|题)?$|^(?:formula|algorithm|mirror)$/i},
  'practice-target':{intent:'calculation',subject:/^(?:达标|连续|滑动|重叠)?(?:窗口|达标段|达标区间)(?:统计|计算|题)?$|^(?:sliding )?windows?(?: count)?$/i},
  'practice-pair':{intent:'calculation',subject:/^(?:双人|两人)(?:对比|对战|统计|成绩|净差|连胜|题)?$|^(?:净差|连胜)(?:统计|题)?$|^(?:head[- ]to[- ]head|net difference|winning streak)$/i},
  'training-menu':{intent:'navigation',subject:/^(?:训练|练习|识别)(?:菜单|列表|入口|清单)$|^training menu$/i},
  'catalogue-pair':{intent:'knowledge',subject:/^(?:两套)?公式(?:目录|页面|页|链接|入口)$/},
  'standard-pair':{intent:'external',subject:/^(?:那?两[份篇个项])?(?:标准|文档|提案)(?:对比|比较)?$|^document comparison$/i},
  'term-pair':{intent:'knowledge',subject:/^(?:那?两[个条])?(?:词典|术语|词条)(?:对比|比较)?$|^glossary$/i},
  'annual-pair':{intent:'results',subject:/^(?:年度)?选手(?:对比|比较)$|^competitor comparison$/i},
  'annual-attempts':{intent:'results',subject:/^(?:年度)?(?:达标成绩|达标次数|成绩门槛)统计$/},
  calendar:{intent:'competitions',subject:/^(?:赛事|比赛)(?:列表|清单|日历)$|^competition (?:list|calendar)$/i},
  attendance:{intent:'results',subject:/^(?:个人|我的)?参赛(?:统计|场数|次数)$|^attendance$/i},
  win:{intent:'results',subject:/^(?:选手)?夺冠(?:记录|统计)?$|^wins$/i},
  record:{intent:'results',subject:/^(?:历史|世界)[纪记]录$|^world records?$/i},
  watch:{intent:'knowledge',subject:/^(?:手表|腕表)(?:补传|同步|记录)$|^watch sync$/i},
  'results-sheet':{intent:'complex',subject:/^(?:新旧)?成绩表(?:对比|比较)?$|^results sheets?$/i},
  ruling:{intent:'rules',subject:/^(?:规则|比赛)?判罚(?:题)?$|^ruling$/i},
  bulletins:{intent:'bulletins',subject:/^(?:新闻|公告)(?:列表|清单)?$|^news$/i},
  publisher:{intent:'external',subject:null},
  'annual-pending':{intent:'results',subject:null},
} as const satisfies Record<QueryScope['kind'],{intent:AssistantRoute['intent'];subject:RegExp|null}>;

export const canBookmark=(scope:QueryScope)=>scopePolicy[scope.kind].subject!==null;

export function bookmark(scope:QueryScope):QueryScope|undefined {
  if(!canBookmark(scope))return;
  const saved={...scope};
  if(saved.kind==='practice-target')delete saved.pendingNumber;
  if(saved.kind==='ao5'||saved.kind==='sample')delete saved.pending;
  if(saved.kind==='term-pair'||saved.kind==='standard-pair')delete saved.choosing;
  return saved;
}

export function turnState(prior?:AssistantContext){
  const active=prior?.queryScope;
  function read<K extends QueryScope['kind']>(kind:K){
    return active?.kind===kind ? active as Extract<QueryScope,{kind:K}> : undefined;
  }
  return {active,read,intent:active && scopePolicy[active.kind].intent};
}
