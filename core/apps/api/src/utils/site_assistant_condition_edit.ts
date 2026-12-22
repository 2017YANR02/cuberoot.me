import type {QueryScope} from './site_assistant_context.js';
import type {AnnualMeasure} from './site_assistant_annual_scope.js';

type Target = Extract<QueryScope,{kind:'practice-target'}>;
type Annual = Extract<QueryScope,{kind:'annual-attempts'|'annual-pending'}>;
type Boundary = 'strict'|'inclusive';
type Fields = {cutoff?:number; boundary?:Boundary; width?:number; period?:string;
  metric?:Target['metric']; measures?:AnnualMeasure[]};

export type ConditionEdit =
  | {kind:'practice-target'; next:Target}
  | {kind:'annual'; count:{period?:string;seconds?:string;boundary:Annual['boundary'];measures?:AnnualMeasure[]}};

// A patch is accepted atomically. Each operand has a unit, and changing
// the threshold never changes the comparison or the length of a run.
function fieldsOf(question:string, training:boolean): Fields|undefined {
  if(!question || question.length>160 || /[\r\n]/.test(question))return;
  const fields:Fields={};
  let remaining=question.normalize('NFKC').replace(/\s+/g,'').replace(/[。?!]+$/,'');
  const change=/^(?:改|换|调|设|定|变|切|挪)(?:成|为|到|至|回)?/;
  const lead=/^(?:请|帮我|麻烦|把|将|这次|这回|现在|接着|然后|再|只|仅|单独|那|并且|同时|并|另外|看|用|按|给我|统计|报出|报|给出|给|要|列出|输出|返回|,|、|和|:|;)/;
  const unit:Record<string,AnnualMeasure>={人数:'people',选手数:'people',场次:'events',场数:'events',赛事数:'events',比赛数:'events',次数:'attempts',把数:'attempts',成绩数:'attempts'};
  while(remaining){
    const skip=lead.exec(remaining) ?? change.exec(remaining) ??
      /^(?:其它|其他|其余|等号|边界|剩下的)(?:条件|规则|口径)?(?:保持)?(?:不变|照旧|沿用上次|按原来)/.exec(remaining);
    if(skip){remaining=remaining.slice(skip[0].length);continue;}
    if(remaining==='呢'||remaining==='就行'||remaining==='即可')break;
    const year=/^(?:年份?)?(?:改为|改成|换成|换到)?(今年|去年|(?:19|20)\d{2}年)/.exec(remaining);
    if(!training && year && !fields.period){
      fields.period=year[1];remaining=remaining.slice(year[0].length);continue;
    }
    const measure=/^(?:多少|几)?(?:个)?(人数|选手数|场次|场数|赛事数|比赛数|次数|把数|成绩数)/.exec(remaining);
    if(!training && measure){
      const list=fields.measures??=[];
      if(list.includes(unit[measure[1]]))return;
      list.push(unit[measure[1]]);remaining=remaining.slice(measure[0].length);continue;
    }
    const width=/^(窗宽|窗口宽度|窗口大小|连续|相邻|每窗|一窗|窗口长度)(?:改|换|调|设|定|变)?(?:成|为|到|至|回|:)?(\d{1,3})(?:把|次)?(?:一窗|算一窗)?/.exec(remaining);
    if(training && width && !fields.width && +width[2]>0 && +width[2]<=500){
      fields.width=+width[2];remaining=remaining.slice(width[0].length);continue;
    }
    const bound=/^(含等号|包含等号|等号也算|边界也算|等号算上|算上等号|含边界|不超过|小于等于|<=|≤|等于也算|不含等号|排除等号|去掉等号|等号不算|严格低于|低于|小于|<|sub-?)/i.exec(remaining);
    if(bound && !fields.boundary){
      fields.boundary=/^(?:不含|排除|去掉|等号不|严格|低于|小于$|<$|sub)/i.test(bound[0])?'strict':'inclusive';
      remaining=remaining.slice(bound[0].length);continue;
    }
    const cutoff=/^(门槛|阈值|每把|时限|上限|达标线|界线|分界线)?(?:改|换|调|设|定|变)?(?:成|为|到|至|回|:)?(\d{1,5})(?:\.(\d{1,2}))?(秒)?/.exec(remaining);
    if(cutoff && !fields.cutoff && (cutoff[1]||cutoff[4]||fields.boundary)){
      fields.cutoff=Number(cutoff[2])*100+Number((cutoff[3]??'').padEnd(2,'0'));
      if(!fields.cutoff||(!training && fields.cutoff>8640000))return;
      remaining=remaining.slice(cutoff[0].length);continue;
    }
    const indices=/^(?:对应的?|原始的?)?(?:序号|编号|把序|把号)/.exec(remaining);
    if(training && indices && !fields.metric){
      fields.metric='starts';remaining=remaining.slice(indices[0].length);continue;
    }
    const metric=/^((?:窗口|重叠窗口|滑窗)(?:的)?(?:总数|总量|数目|数量|个数)|(?:每段|各段|逐段)(?:的)?起止(?:把序|把号|位置)?(?:和|及|、|与)(?:每段|各段|各自|对应|本段)?(?:的)?(?:重叠)?窗口数)/.exec(remaining);
    if(training && metric && !fields.metric){
      fields.metric=metric[1].includes('起止')?'segment-windows':'windows';
      remaining=remaining.slice(metric[0].length);continue;
    }
    // No partial match on a compound request or a foreign scope.
    return;
  }
  return Object.keys(fields).length ? fields : undefined;
}

export function conditionEdit(question:string,scope?:QueryScope):ConditionEdit|undefined {
  if(!scope || !['practice-target','annual-attempts','annual-pending'].includes(scope.kind))return;
  const patch=fieldsOf(question,scope.kind==='practice-target');
  if(!patch)return;
  if(scope.kind==='practice-target'){
    const next={...scope,limit:patch.cutoff??scope.limit,width:patch.width??scope.width,
      metric:patch.metric??scope.metric,inclusive:patch.boundary?patch.boundary==='inclusive':scope.inclusive};
    // A position is unique for individual attempts. Multi-attempt windows
    // require an explicit projection (start, end, or all covered attempts).
    if(patch.metric==='starts' && next.width!==1)return;
    delete next.pendingNumber;
    if(patch.metric==='segment-windows')next.combinedMetric=patch.metric;
    return {kind:scope.kind,next};
  }
  if(scope.kind==='annual-attempts'||scope.kind==='annual-pending'){
    const cutoff=patch.cutoff??scope.cutoff;
    return {kind:'annual',count:{period:patch.period??(scope.year?scope.year+'年':undefined),
      seconds:cutoff===undefined?undefined:String(cutoff/100),boundary:patch.boundary??scope.boundary,
      measures:patch.measures??scope.measures}};
  }
}
