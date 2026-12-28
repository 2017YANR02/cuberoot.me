import { selectRoute } from './replay-route-choice';
import type { ReviewLine, ReviewRow, SolveReview } from './replay-breakdown';

type T=(zh:string,en:string)=>string;
export const seconds=(ms:number)=>(ms/1000).toFixed(3);

export function stageTitle(row:ReviewRow,t:T){
  if(row.caseName==='AUF')return 'AUF';
  if(row.slot)return t(`第 ${row.label.slice(1)} 对`,`Pair ${row.label.slice(1)}`);
  return row.label==='Cross'?t('十字','Cross'):row.label;
}

export function referenceName(kind:ReviewLine['kind'],t:T){
  return {
    original:t('原解','Recorded'),optimal:t('十字最优解','Optimal cross'),
    slot:t('同槽最短参考解','Restricted slot minimum'),
    block:t('逐对参考解','Sequential reference'),library:t('公式库参考解','Library reference'),
    shorter:t('精简原解','Reduced solution'),preferred:t('个人首选公式','Personal choice'),
    recommended:t('推荐试练公式','Suggested trial'),
  }[kind];
}

export function caseReading(row:ReviewRow,t:T){
  const pair=row.displaced;
  if(pair && !row.caseName){
    if(row.pairClass==='transition' && row.continuation){
      if(pair.corner.startsWith('D') && pair.corner!=='DFR' && pair.edge==='FR' && pair.front==='R')
        return t('角块错槽，棱块翻转','Trapped corner, flipped edge');
      return t(`错槽转入 ${row.continuation.name}`,`Transition to ${row.continuation.name}`);
    }
    if(row.pairClass==='diagram'||row.pairClass==='position'){
      const edge=!pair.edge.startsWith('U') && pair.edge!=='FR';
      return edge?t(`棱块错槽 ${pair.edge}`,`Edge trapped in ${pair.edge}`):
        t(`角块错槽 ${pair.corner}`,`Corner trapped at ${pair.corner}`);
    }
  }
  const name=row.caseName??row.candidates?.join(' / ');
  if(!name)return row.displaced?t('非标 F2L','Advanced F2L'):'';
  const label=row.mirrored?t(`${name} 镜像`,`${name} mirror`):name;
  return !row.caseName && row.candidates?t(`候选 ${label}`,`Candidates: ${label}`):label;
}

export function correctionReading(row:ReviewRow,t:T){
  const c=row.correction;
  if(!c)return '';
  const at=row.first+c.offset;
  const line=row.lines[0].alg.split(' ').slice(c.offset,c.offset+c.count).join(' ');
  return c.replacement?t(`第 ${at}–${at+c.count-1} 次转动 ${line} 可合并为 ${c.replacement}，结束局面相同。`,
    `Turns ${at}–${at+c.count-1} (${line}) reduce to ${c.replacement} with the same end state.`):
    t(`第 ${at}–${at+c.count-1} 次转动 ${line} 相互抵消，去掉后结束局面相同。`,
      `Turns ${at}–${at+c.count-1} (${line}) cancel out. Removing them preserves the end state.`);
}

export function executionReading(row:ReviewRow,t:T){
  if(row.proof){
    const {after,name,source,mirror}=row.proof;
    const title=name.startsWith(source.toUpperCase()+' ')?name:source.toUpperCase()+' '+name;
    const prefix=row.reducedMatch?t('精简后，','After simplification, '):'';
    if(after)return t(`第 ${row.first+after-1} 次转动后进入第二步，两段均匹配 ${title}。`,
      `Both parts match ${title}, with the second starting after turn ${row.first+after-1}.`);
    return prefix+(mirror?t(`转法与 ${title} 的镜像吻合。`,`Moves match the mirror of ${title}.`):
      t(`转法与 ${title} 一致。`,`moves match ${title}.`));
  }
  if(row.mirrorExecution)return t(`实录转法与 ${row.mirrorExecution} 的镜像吻合。`,
    `The recorded moves match the mirror of ${row.mirrorExecution}.`);
  if(row.finalAuf)return t(`末尾顶层调整 ${row.finalAuf} 已计入末层，无需单独执行 PLL。`,
    `Final adjustment ${row.finalAuf} is included in the last layer. No separate PLL was needed.`);
  const next=row.continuation;
  if(next){
    const at=row.first+next.after-1;
    const initial=row.caseName || row.candidates?'':t('起始局面未匹配到库内编号。','Initial case unmatched. ');
    const entry=t(`第 ${at} 次转动后进入标准 F2L ${next.name}。`,`Turn ${at} leads to standard F2L ${next.name}.`);
    const result=!next.matched?t('后续转法未匹配到库内公式。',' The following moves differ from the library.'):
      next.adjusted?t('后续转动精简后与库内公式吻合。',' The remaining moves match after simplification.'):
      t('后续转法与库内公式吻合。',' The remaining moves match a library algorithm.');
    const reference=next.reference?t(`可从这里试练 ${next.reference}，入槽后重新观察。`,
      `Try ${next.reference} from here. Reassess the next case after insertion.`):'';
    return initial+entry+result+reference;
  }
  if(row.executionCase){
    const alternatives=row.candidates?.filter(c=>c!==row.executionCase).join(' / ');
    return alternatives?t(`${alternatives} 的目标角棱相同，只有 ${row.executionCase} 的转法与实录吻合。`,
      `${alternatives} has the same target pair. Only ${row.executionCase} matches the recorded turns.`):'';
  }
  if(!row.candidates?.length)return '';
  if(row.orderedCase && row.candidates.length===2 && !row.mirrored){
    const other=row.candidates.find(c=>c!==row.orderedCase);
    return t(`按外层转动展开，实录顺序与 ${row.orderedCase} 吻合。交换相对面的转动顺序也符合 ${other}。`,
      `The recorded order matches expanded ${row.orderedCase}. Swapping opposite-face turns also matches ${other}.`);
  }
  const names=row.candidates.join(' / ')+(row.mirrored?t(' 的镜像',' mirrors'):'');
  if(row.pairClass==='diagram')return t(`${names} 对应同一张局面图，按同一局面练习。`,
    `${names} share one case diagram. Practise them as one position.`);
  return t(`${names} 的目标角棱位置和朝向相同，实录无法区分编号。`,
    `${names} share the same pair position and orientation. The recording cannot distinguish them.`);
}

export function timingReading(row:ReviewRow,t:T){
  const {bounds,split}=row;
  if(bounds){
    const pause=seconds(bounds.min)+'–'+seconds(bounds.max);
    const motion=seconds(bounds.span-bounds.max)+'–'+seconds(bounds.span-bounds.min);
    return t(`多次转动共用时间戳，停顿约 ${pause} 秒，转动约 ${motion} 秒。`,
      `Shared timestamps. Estimated pause ${pause} s, turning ${motion} s.`);
  }
  return split?t(`估计停顿 ${seconds(split.pause)} 秒，转动 ${seconds(split.motion)} 秒`,
    `Estimated pause ${seconds(split.pause)} s, turning ${seconds(split.motion)} s`):t('时间未拆分','Split unavailable');
}

export function clockNote(row:ReviewRow,t:T){
  const span=row.split?.recordedMs??(row.bounds?.recorded?row.bounds.span:undefined);
  return span?t(`末次转动晚于计时结束。以下仅按魔方记录的 ${seconds(span)} 秒分析，不计入成绩或训练排序。`,
    `Last turn after timer stop. Using the ${seconds(span)} s move trace only, excluded from results and practice ranking.`):'';
}

export function formulaStatus(row:ReviewRow,t:T){
  if(row.correction||row.reducedMatch)return t('精简后匹配公式','Match after simplification');
  if(row.proof?.after)return t('两步公式','Two-look solution');
  if(row.mirrorExecution||row.proof?.mirror)return t('镜像公式','Mirrored algorithm');
  if(row.match==='adjusted')return t('合并同面转动后匹配','Matches after combining same-face turns');
  if(row.match==='auf')return t('跳过 PLL，仅调整顶层','PLL skipped, alignment only');
  if(row.match==='cross')return row.lines.some(l=>l.kind==='optimal'&&l.htm===row.localTurns)
    ?t('已达最优','Optimal'):row.lines.length>1?t('可缩短十字','Shorter cross available'):t('未确认最优步数','Optimum unavailable');
  if(row.match==='block')return t('前两层合计','First two layers');
  if(row.match==='redundant')return t('存在多余转动','Redundant turns');
  if(row.continuation?.matched)return t('后半段匹配公式','Partial match');
  if(row.continuation)return t('识别到后续局面','Follow-up case identified');
  if(row.match==='exact')return t('匹配库内公式','Library match');
  if(row.match==='variant')return t('等效变体','Equivalent variant');
  if(row.match==='other')return t('其他有效解法','Other valid solution');
  return t('未确认执行公式','Algorithm unconfirmed');
}

export function shortest(row:ReviewRow){
  return row.lines.reduce((a,b)=>a.htm<=b.htm?a:b);
}
export function compareLine(row:ReviewRow){
  return row.keepOriginal?row.lines[0]:selectRoute(row.lines);
}

export function trainingCopy(row:ReviewRow,t:T){
  const {training,slot,label}=row;
  if(row.keepOriginal)return {
    title:t('保留原解','Keep the recorded solution'),
    action:t('同一起点交替练习时，参考解正确率较低或用时中位数没有缩短。','On matched practice attempts the reference was less accurate or no faster.'),
    plan:t('先保留原解，在新打乱中检查稳定性。','Keep the original and check consistency on fresh scrambles.'),
  };
  if(row.caseName==='AUF')return {
    title:t('最后的顶层调整','Final alignment'),
    action:t('本局无需 PLL 公式。对照侧面中心块，确认顶层调整方向。','No PLL algorithm needed. Check the side centres to choose the final turn.'),
    plan:t('复看上一段最后几步，试着提前判断调整方向。','Review the last few turns and predict the final alignment.'),
  };
  if(row.combined)return {
    title:t('末层整体回看','Review the last layer'),
    action:t('本段结束时已还原。核对起始图形和最后的顶层调整。','The cube was solved at the end of this stage. Check the starting pattern and final alignment.'),
    plan:t('整段用时不作为单独的 OLL 公式用时。','The whole interval is not an isolated OLL execution time.'),
  };
  if(row.match==='block')return {
    title:t('前两层连贯性','F2L continuity'),
    action:t('逐对比较配对顺序和已完成的槽位，优先练习衔接较慢的两对。','Compare pair order and solved slots. Focus on the slowest transition.'),
    plan:t('先慢做两遍，再从十字完成的局面连续做 3 遍。检查总步数和衔接停顿。','Do 2 slow attempts and 3 uninterrupted runs from the completed cross. Check turns and transition gaps.'),
  };
  if(training==='retrace')return {
    title:t('减少多余转动','Remove redundant turns'),
    action:t('从多余转动前的局面开始，先确定下一步，再连做精简路线。','Plan the next turn before the detour, then practise the reduced line.'),
    plan:t('慢做 3 次，再常速做 2 次。换新打乱，比较同类局面的重复转动次数和正确率。','Do 3 slow and 2 normal attempts. Check repeated turns and accuracy on fresh scrambles.'),
  };
  if(training==='cross')return {
    title:t('十字规划','Cross planning'),
    action:t('观察时确定四条棱的顺序，试着不看魔方完成十字。','Plan the four edges during inspection. Execute without looking.'),
    plan:t('换 5 个打乱，核对十字落位和最优步数差。已经带入的前两层配对也要保留。','Try 5 scrambles. Check edge placement, extra moves and any pairs solved with the cross.'),
  };
  if(training==='transition')return {
    title:t('提前预判','Lookahead'),
    action:label==='F1'?t('规划十字时定位第一对角块，做十字时跟踪对应棱块。','Locate the first corner during inspection and track its edge through the cross.'):
      t('上一对入槽时跟踪下一对角块和棱块，提前决定顶层调整。','Track the next corner and edge during insertion. Plan the top-layer adjustment.'),
    plan:t('从上段最后 3 次转动开始，慢做 5 次，再常速做 5 次。练前练后各取至少 3 局新打乱的同类样本，先保持正确率，尝试将衔接间隔中位数缩短 15%。','Start 3 turns before the boundary. Do 5 slow and 5 normal attempts. Aim for a 15% lower median entry gap without losing accuracy across at least 3 matched fresh solves before and after.'),
  };
  if(training==='recognition')return {
    title:t('局面识别与顶层调整','Recognition and alignment'),
    action:label==='OLL'?t('先看顶面图形，再核对侧面色块，确定公式和起始朝向。','Read the top pattern and side stickers before choosing the algorithm and angle.'):
      t('先根据侧面色块判断排列，再确定起始朝向和最后的顶层调整。','Identify the permutation from the sides, then plan initial and final alignment.'),
    plan:t('随机切换 4 个顶层方向，各识别 2 次。先记录正确率，再比较识别用时中位数。','Identify each of 4 angles twice in random order. Check accuracy before comparing median recognition time.'),
  };
  if(training==='routes' && row.correction)return {
    title:t('精简转动','Simplify turns'),
    action:correctionReading(row,t),
    plan:t('从同一起点交替练原解和精简解，各 5 次。核对结束局面，正确率不降低再比较用时中位数。','Alternate the original and reduced lines 5 times each. Check the end state and compare median times only if accuracy holds.'),
  };
  if(training==='routes')return {
    title:t('解法对比','Compare solutions'),
    action:t('从同一起点交替练两条路线，留意换手和下一阶段的衔接。','Alternate the two routes from the same start. Watch regrips and the next transition.'),
    plan:t('两条路线各做 5 次。正确率不降低且用时中位数更短，再考虑替换原解。','Try each 5 times. Switch only if accuracy holds and median time improves.'),
  };
  if(training==='execution')return {
    title:t('提高转动连贯性','Improve fluency'),
    action:row.split?.inside?t('回看最长间隔前后的动作，检查指法和换手，再连做整段。','Inspect the turns around the longest gap for fingertricks and regrips. Then link the full sequence.'):
      slot?t('确认目标槽，慢速衔接配对和入槽，检查已完成的槽位。','Link pairing and insertion slowly and preserve the solved slots.'):
        t('固定起始朝向，慢速核对公式，再逐步恢复正常速度。','Check the moves from a fixed angle, then gradually return to normal speed.'),
    plan:t('慢做 3 次，再常速做 2 次。保持正确率，比较执行中最长间隔与用时中位数。','Do 3 slow and 2 normal attempts. Track accuracy, longest internal gap and median time.'),
  };
  return {
    title:t('继续观察','Monitor'),
    action:!row.split||row.split.recordedMs?t('可以核对解法，时间证据不足，暂不判断停顿原因。','Review the solution. Timing is insufficient to diagnose pauses.'):
      t('保持当前节奏，换新打乱检查稳定性。','Keep your rhythm and check consistency on new scrambles.'),
    plan:t('记录 5 局新打乱，优先处理反复出现的问题。','Record 5 fresh solves and prioritise recurring issues.'),
  };
}

export function priorities(review:SolveReview){
  return review.rows.filter(r=>r.rank>0 && r.match!=='block').sort((a,b)=>b.rank-a.rank).slice(0,3);
}
export function reviewLead(review:SolveReview,t:T){
  const picks=priorities(review).slice(0,1);
  if(!picks.length)return t('本局没有足够证据指定优先训练阶段。','No clear training priority for this solve.');
  return picks.map(r=>{
    const title=stageTitle(r,t);
    const saved=r.localTurns-compareLine(r).htm;
    if(r.correction && r.training==='routes')return saved>0
      ?t(`${title}精简后可省 ${saved} HTM，结束局面不变`,`${title} saves ${saved} HTM with the same end state`)
      :t(`${title}可减少多余转动`,`Remove extra turns in ${title}`);
    if(r.training==='retrace')return saved>0
      ?t(`${title}去掉多余转动可省 ${saved} HTM`,`${title}: remove redundant turns to save ${saved} HTM`)
      :t(`${title}有多余转动`,`${title} has redundant turns`);
    if(saved>0 && (r.training==='routes'||r.training==='cross') && !compareLine(r).sameEnd)
      return t(`${title}参考解少 ${saved} HTM，后续局面会改变`,`${title} has a line ${saved} HTM shorter that changes the remaining position`);
    if(saved>0 && (r.training==='routes'||r.training==='cross'))
      return t(`${title}换解法可省 ${saved} HTM`,`${title} has a solution ${saved} HTM shorter`);
    if(r.training==='transition'||r.training==='recognition'){
      if(r.split?.entry)return t(`${title}衔接停顿约 ${seconds(r.split.entry)} 秒，占本段 ${Math.round(100*r.split.entry/r.ms!)}%`,`Estimated pause into ${title}: ${seconds(r.split.entry)} s (${Math.round(100*r.split.entry/r.ms!)}%)`);
      return t(`${title}可重点练衔接`,`Focus on the transition into ${title}`);
    }
    if(r.split?.inside)return t(`${title}执行中停顿约 ${seconds(r.split.inside)} 秒`,`Estimated pause during ${title}: ${seconds(r.split.inside)} s`);
    return t(`${title}可重点练执行`,`Focus on ${title} execution`);
  }).join(t('，','. '))+t('。','.');
}

export function reviewNotes(review:SolveReview,t:T){
  const main=review.rows.find(r=>r.label===review.focus)!;
  const copy=trainingCopy(main,t);
  return [
    main.rank>0 ? [reviewLead(review,t),copy.action,copy.plan].join(t('',' ')) : reviewLead(review,t),
    t(`整局 ${review.turns} HTM，${review.records} 次转动记录。`,`Solve: ${review.turns} HTM, ${review.records} recorded turns.`),
    ...review.rows.map(r=>{
      const line=compareLine(r);
      return [stageTitle(r,t),r.caseName==='AUF'?'':caseReading(r,t),formulaStatus(r,t),executionReading(r,t),correctionReading(r,t),
        r.combined?t('末层合并计时','Combined last-layer time'):'',
        !r.split||r.match==='block'||r.split.grouped||r.ms==null?(r.ms==null?'':seconds(r.ms)+' s ')+r.turns+' HTM':'',
        clockNote(r,t),r.split?.grouped?t('合并同一时间戳','Grouped timestamps'):'',timingReading(r,t),
        line.kind!=='original'?referenceName(line.kind,t)+' '+line.htm+' HTM '+line.alg+(line.sameEnd?'':t('，会改变后续局面',' (changes the remaining position)')):'',
      ].filter(Boolean).join(' ');
    }),
  ];
}
