/** Canonical report content for DOM and native renderers. Keep labels, ordering,
 * visibility and action payloads here; adapters only draw nodes and execute effects. */
import { TIMER_TRAINING_COPY } from '@cuberoot/shared/timer/training-settings';
import type { Solve } from '@cuberoot/shared/timer';
import type { trainingRepetitionMetrics, trainingCaseStatistics } from './report-presentation';
import { effectiveMs } from '@cuberoot/shared/timer/types';
import { formatMs } from '@cuberoot/shared/timer/stats';
import { rawRecapMoveRows } from '@cuberoot/shared/timer/reconstruct/recap';
import { timerEventNxnSize } from '@cuberoot/shared/timer/event-catalog';
import type { AnalysisSnapshot } from './analysis-protocol';
import type { TrainingStageMetrics, ReconTextResult } from '@cuberoot/shared/timer/reconstruct/recon-text';
import type { MethodId } from '@cuberoot/shared/timer/reconstruct/methods';
import { gradeForDelta } from '@cuberoot/shared/timer/reconstruct/reference';
import type { ReferenceResult } from '@cuberoot/shared/timer/reconstruct/reference';
import { columnTotals, type Col } from './report-columns';
import { projectReferenceRows, reportSeconds as sec } from './report-presentation';

export type ReconstructLocalize = <T>(text: { en: T; zh: T }) => T;
export type ReportAction = { type: string; key?: string; value?: number | boolean | string; timeMs?: number; endMs?: number; copyText?: string };
export interface ReportNode {
  notation?: { line: string; crossColor: import('@cuberoot/shared/timer').TimerColorLetter | null;
    links: import('@cuberoot/shared/recon/comment-links').ReconCommentLink[];
    colorHrefs: Record<string, string>; inspectionColors?: string; diagramId?: string };
  id: string; kind: 'group' | 'text' | 'button' | 'toggle' | 'select' | 'dialog' | 'table' | 'slot' | 'color' | 'moves' | 'bar';
  shortText?: string;
  tag?: 'div'|'span'|'dl'|'dt'|'dd'|'fragment'; text?: string; className?: string; layout?: 'row' | 'flow'; title?: string; icon?: string;
  children?: ReportNode[]; action?: ReportAction; disabled?: boolean; selected?: boolean;
  value?: number | boolean | string; options?: { value: number; label: string }[];
  columns?: ReportNode[]; rows?: { id: string; label: string; head?: ReportNode; tone?: number; selected?: boolean; className?: string; cells: ReportNode[] }[];
  tone?: number; href?: string; state?: string; stage?: string; colors?: string; fills?: string[];
  segments?: {id:string;fraction:number;tone:number;label:string}[];
  highlight?: [number, number];
  tokens?: {token:string;before:ReportAction;after:ReportAction}[];
}
export interface ReportUIState {
  dialog: string | null; openColumn: string | null; simplified: boolean;
  feedback: boolean | null; copied: string | null;
}
export const initialReportUI = (feedback?: boolean): ReportUIState => ({dialog:null,openColumn:null,simplified:true,feedback:feedback ?? null,copied:null});
export function reduceReportUI(state: ReportUIState, action: ReportAction): ReportUIState {
  switch(action.type) {
    case 'dialog': return {...state,dialog:action.key ?? null};
    case 'column': return {...state,openColumn:state.openColumn===action.key?null:action.key!};
    case 'simplified': return {...state,simplified:typeof action.value==='boolean'?action.value:!state.simplified};
    case 'feedback': return {...state,feedback:state.feedback===action.value?null:Boolean(action.value)};
    case 'copied': return {...state,copied:action.key ?? null};
    default:return state;
  }
}
export const textNode = (id:string,text:string,className?:string):ReportNode=>({id,kind:'text',text,className});
export const groupNode = (id:string,children:(ReportNode|null|false|undefined)[],className?:string,layout?:'row'|'flow'):ReportNode=>({id,kind:'group',children:children.filter(Boolean) as ReportNode[],className,layout,tag:layout==='flow'?'span':'div'});
export const buttonNode = (id:string,text:string,action:ReportAction,className?:string,extra:Partial<ReportNode>={}):ReportNode=>({id,kind:'button',text,action,className,...extra});
const num = (n:number|null|undefined)=>n==null?'–':String(n);

export function reportActions(solve:Solve,tr:ReconstructLocalize,state:ReportUIState,canUse:boolean,placement:'detail'|'report'|'recap'='report',shareMode:'copy'|'system'='copy',shareAvailable=true) {
  const shareClass=placement==='recap'?'shell-recap-btn shell-recap-btn--icon':placement==='detail'?'timer-solve-detail-action timer-solve-detail-header-action--icon':'rc-action rc-action--ghost rc-action--icon';
  const useClass=placement==='recap'?'shell-recap-btn shell-recap-btn--primary':placement==='detail'?'timer-solve-detail-action':'rc-action';
  const canShare=Boolean(solve.moves?.length),copied=state.copied==='share';
  return {...groupNode('actions',[
    shareAvailable&&buttonNode('share',!canShare?tr({zh:'没有动作记录，无法分享回放',en:'No move log — share unavailable'}):copied?tr({zh:'链接已复制',en:'Link copied'}):shareMode==='system'?tr({zh:'分享回放',en:'Share replay'}):tr({zh:'复制分享链接',en:'Copy share link'}),{type:'share'},shareClass,{disabled:!canShare,icon:copied?'check':'share'}),
    canUse&&Boolean(solve.scramble?.trim())&&buttonNode('use',tr({zh:'用这条打乱',en:'Use this scramble'}),{type:'use-scramble'},useClass),
  ],placement==='report'?'rc-actions':undefined,'row'),tag:placement==='report'?'div':'fragment'} as ReportNode;
}
export function reportSummary(solve:Solve,summary:{stm:number;tps:number;fluency:number|null},tr:ReconstructLocalize,date?:{short:string;full:string}) {
  const cell=(id:string,label:string,value:string,extra?:ReportNode)=>groupNode(id,[{...textNode(id+'-label',label,'rc-summary-label'),tag:'dt'},{...textNode(id+'-value',value,'rc-summary-big'),tag:'dd'},extra],'rc-summary-cell');
  return {...groupNode('summary',[
    cell('time',tr({zh:'时间',en:'Time'}),formatMs(effectiveMs(solve)),solve.penalty!=='ok'?textNode('penalty',solve.penalty,'rc-summary-pen'):undefined),
    cell('stm','STM',String(summary.stm)),cell('tps','TPS',summary.tps.toFixed(2)),
    cell('fluency',tr({zh:'流畅',en:'Fluency'}),summary.fluency==null?'–':`${summary.fluency}%`),
    date&&{...cell('date',tr({zh:'日期',en:'Date'}),date.short),title:date.full},
  ],date ? 'rc-summary' : 'rc-summary rc-solve-metrics','flow'),tag:'dl' as const};
}

export function reportTrainingSummary(solve: Solve,
  metrics: NonNullable<ReturnType<typeof trainingRepetitionMetrics>>,
  statistics: ReturnType<typeof trainingCaseStatistics>, tr: ReconstructLocalize, stages?: TrainingStageMetrics[]): ReportNode {
  const metric = (id: string, label: string, ms: number) => groupNode(id, [
    { ...textNode(id + '-label', label, 'rc-summary-label'), tag: 'dt' },
    { ...textNode(id + '-value', `${sec(ms)} s`, 'rc-summary-big'), tag: 'dd' },
  ], 'rc-summary-cell');
  const delta = statistics && solve.penalty === 'ok' ? metrics.executionMs - statistics.executionMs : null;
  return groupNode('training-summary', [
    (Boolean(solve.caseId) || solve.penalty !== 'ok') && groupNode('training-identity', [
      Boolean(solve.caseId) && textNode('case', solve.caseId!, 'rc-training-case'),
      solve.penalty !== 'ok' && textNode('penalty', solve.penalty, 'rc-summary-pen'),
    ], 'rc-training-identity', 'row'),
    stages ? { id: 'training-stages', kind: 'table', className: 'sa-table',
      columns: [textNode('observation', tr(TIMER_TRAINING_COPY.beforeExecution)),
        textNode('execution', tr({ zh: '执行', en: 'Execution' })),
        textNode('turns', tr({ zh: '步数', en: 'Moves' })), textNode('tps', 'TPS')],
      rows: stages.map(stage => ({ id: stage.key, label: stage.label, cells: [
        textNode('observation', `${sec(stage.observationMs)} s`),
        textNode('execution', `${sec(stage.executionMs)} s`),
        textNode('turns', String(stage.turns)), textNode('tps', stage.tps?.toFixed(2) ?? '–'),
      ] })),
    } : { ...groupNode('training-times', [
      metric('observation', tr(TIMER_TRAINING_COPY.beforeExecution), metrics.observationMs),
      metric('execution', tr({ zh: '执行', en: 'Execution' }), metrics.executionMs),
      metric('total', tr({ zh: '总时间', en: 'Total' }), metrics.totalMs),
    ], 'rc-summary rc-training-times'), tag: 'dl' },
    statistics ? groupNode('case-statistics', [
      textNode('sample', tr({ zh: `同情况 同计时方式 此前最近 ${statistics.count} 次`, en: `Same case and timing mode ${statistics.count} previous attempts` }), 'rc-training-note'),
      { ...groupNode('case-means', [
        metric('observation-mean', tr({ zh: '起手前均值', en: 'Mean time before execution' }), statistics.observationMs),
        metric('execution-mean', tr({ zh: '执行均值', en: 'Mean execution' }), statistics.executionMs),
        metric('execution-best', tr({ zh: '执行最佳', en: 'Best execution' }), statistics.bestExecutionMs),
      ], 'rc-summary rc-training-history'), tag: 'dl' },
      delta !== null && textNode('comparison', delta === 0
        ? tr({ zh: '本次执行与近期均值相同', en: 'Execution matches your recent mean' })
        : delta < 0 ? tr({ zh: `本次执行快 ${sec(-delta)} s`, en: `Execution is ${sec(-delta)} s faster` })
          : tr({ zh: `本次执行慢 ${sec(delta)} s`, en: `Execution is ${sec(delta)} s slower` }), 'rc-training-note'),
    ], 'rc-training-statistics') : null,
  ], 'rc-training-summary');
}
export function reportStepTable(cols:Col[],sequences:Map<string,string[]>,_rotations:number[]|null,reference:ReferenceResult|null,_method:MethodId,state:ReportUIState,tr:ReconstructLocalize,hideBar=false) {
  if(!cols.length)return null;
  const totals=columnTotals(cols);
  const hasSplit=totals.rec!==null||totals.exec!==null;
  const cell=(id:string,value:string,extra?:ReportNode,title?:string)=>({...groupNode(id,[textNode(id+'-value',value),extra],undefined,'flow'),title});
  const pct=(id:string,n:number|null)=>n==null?undefined:textNode(id,`${n}%`,'sa-pct');
  const columns:ReportNode[]=[
    textNode('step',tr({zh:'用时',en:'Time'}),'sa-col-strong'),
    ...(hasSplit?[
      textNode('recognition',tr(TIMER_TRAINING_COPY.beforeExecution)),
      textNode('execution',tr({zh:'执行',en:'Execution'})),
    ]:[]),
    textNode('turns',tr({zh:'步数',en:'Turns'})),
  ];
  const rows:NonNullable<ReportNode['rows']>=cols.map(c=>{
    const optimal=!c.skipped&&gradeForDelta(c.refDelta)==='optimal';
    const refExtra=c.refTurns==null?undefined:optimal
      ?{...textNode('grade',tr(c.key==='cross'?{zh:'最优',en:'Optimal'}:{zh:'等长',en:'Equal length'}),'sa-grade optimal'),title:tr({zh:'和参考解法一样短',en:'As short as the reference line'})}
      :c.refDelta?textNode('delta',`${c.refDelta>0?'+':''}${c.refDelta}`,`sa-delta ${c.refDelta>0?'slower':'faster'}`):undefined;
    const cmp=c.refUserTurns;
    const refTitle=c.refTurns==null?undefined:cmp!=null&&c.turns!=null&&cmp!==c.turns
      ?tr(c.key.startsWith('slot-')
        ?{zh:`参考 ${c.refTurns} 步。从槽位起点单独计数为 ${cmp} HTM，整局计数会跨阶段合并同面动作。`,en:`Reference ${c.refTurns} turns. The isolated slot takes ${cmp} HTM; whole-solve counting merges same-face turns across boundaries.`}
        :{zh:`参考 ${c.refTurns} 步。比的是不含起手 AUF 的执行步数 ${cmp}，参考公式本身不含 AUF。`,en:`Reference ${c.refTurns} turns. Compared against ${cmp} execution turns without leading AUF.`})
      :tr({zh:`参考 ${c.refTurns} 步`,en:`Reference ${c.refTurns} turns`});
    const selected=state.openColumn===c.key;
    const head=buttonNode(c.key,c.label,{type:'column',key:c.key},'sa-col-btn',{
      disabled:!(sequences.get(c.key)?.length),selected,tone:c.tone,
      children:c.chip?[textNode('chip',c.chip,'sa-chip')]:undefined,
      title:tr({zh:'看这一步拧了什么',en:"Show this step's turns"}),
    });
    return {
      id:c.key,label:c.label,head,tone:c.tone,selected,
      cells:[
        cell('step',c.skipped?tr({zh:'跳过',en:'skip'}):sec(c.stepMs)),
        ...(hasSplit?[
          cell('recognition',sec(c.recognitionMs)),
          cell('execution',sec(c.executionMs)),
        ]:[]),
        cell('turns',num(c.turns),refExtra,refTitle),
      ],
    };
  });
  const totalRefExtra=reference?.refTurns!=null&&reference.delta
    ?textNode('delta',`${reference.delta>0?'+':''}${reference.delta}`,`sa-delta ${reference.delta>0?'slower':'faster'}`)
    :undefined;
  const totalRefTitle=reference?.refTurns==null?undefined
    :reference.userTurns!=null&&totals.turns!=null&&reference.userTurns!==totals.turns
      ?tr({zh:`参考合计 ${reference.refTurns} 步（不含起手 AUF 对比步数 ${reference.userTurns}）`,en:`Reference total ${reference.refTurns} turns (compared against ${reference.userTurns} turns without leading AUF)`})
      :tr({zh:`参考合计 ${reference.refTurns} 步`,en:`Reference total ${reference.refTurns} turns`});
  rows.push({
    id:'total',label:tr({zh:'合计',en:'Total'}),className:'sa-row-total',
    cells:[
      cell('step',sec(totals.step)),
      ...(hasSplit?[
        cell('recognition',sec(totals.rec),pct('pct',totals.recPct)),
        cell('execution',sec(totals.exec),pct('pct',totals.execPct)),
      ]:[]),
      cell('turns',num(totals.turns),totalRefExtra,totalRefTitle),
    ],
  });
  const open=cols.find(c=>c.key===state.openColumn);
  return groupNode('analysis',[
    !hideBar&&cols.some(c=>(c.stepMs??0)>0)&&{id:'step-bar',kind:'bar',text:tr({zh:'各步用时占比',en:'Time per step'}),segments:cols.filter(c=>(c.stepMs??0)>0).map(c=>({id:c.key,fraction:(c.stepMs??0)/cols.reduce((sum,c)=>sum+Math.max(0,c.stepMs??0),0),tone:c.tone,label:c.label+' '+sec(c.stepMs)+'s'}))},
    {id:'step-table',kind:'table',className:'sa-table',columns,rows},
    open&&groupNode('sequence',[
      groupNode('actual',[textNode('label',open.label,'sa-seq-label'),textNode('moves',(sequences.get(open.key)??[]).join(' '),'sa-seq-moves')],'sa-seq-row','row'),
      !open.skipped&&Boolean(open.refSolution)&&groupNode('ref',[textNode('label',tr({zh:'参考',en:'Reference'}),'sa-seq-label'),textNode('moves',open.refSolution!,'sa-seq-moves')],'sa-seq-row is-ref','row'),
    ],'sa-seq'),
  ],'sa');
}
export function reportReferences(reference:ReferenceResult,tr:ReconstructLocalize) {
  const rows=projectReferenceRows(reference,tr);if(!rows.length)return null;
  return groupNode('reference-list',[
    ...rows.map(s=>groupNode(s.step,[textNode('stage',s.label,'reconstruct-ref-stage'),groupNode('counts',[
      textNode('count',`${s.userTurns??'—'} / ${s.refTurns??'—'}`),s.kind&&textNode('kind',s.kindLabel,'reconstruct-ref-kind')],'reconstruct-ref-count','flow'),textNode('solution',s.solution,'reconstruct-ref-alg')],'reconstruct-ref-row')),
    reference.refTurns!=null&&reference.userTurns!=null&&groupNode('ref-total',[
      textNode('count',`${tr({zh:'合计',en:'Total'})} ${reference.userTurns} / ${reference.refTurns} ${tr({zh:'步',en:'turns'})}`),
      Boolean(reference.delta)&&textNode('delta',`${reference.delta!>0?'+':''}${reference.delta}`,`reconstruct-stage-delta ${reference.delta!>0?'slower':'faster'}`),
    ],'reconstruct-ref-total','flow')],'reconstruct-ref-list');
}
export function reportRawMoves(solve:Solve,wasted:ReadonlySet<number>,tr:ReconstructLocalize) {
  const moves=solve.moves??[];
  if(!moves.length)return textNode('no-moves',tr({zh:'这把没有蓝牙动作记录。',en:'No bluetooth moves recorded for this solve.'}),'reconstruct-empty');
  const header = groupNode('header', [
    textNode('idx', '#', 'reconstruct-move-idx'),
    textNode('move', tr({zh:'动作',en:'Move'}), 'reconstruct-move-token'),
    textNode('ts', tr({zh:'时间 (s)',en:'Time (s)'}), 'reconstruct-move-ts'),
    textNode('gap', tr({zh:'间隔 (s)',en:'Gap (s)'}), 'reconstruct-move-gap'),
  ], 'reconstruct-move-row reconstruct-move-header', 'row');
  return groupNode('raw-list',[header,...rawRecapMoveRows(moves,wasted).map(row=>{
    return {...groupNode(String(row.index-1),[textNode('idx',String(row.index),'reconstruct-move-idx'),textNode('move',row.move,'reconstruct-move-token'),textNode('ts',sec(row.ts),'reconstruct-move-ts'),textNode('gap',row.gap==null?'—':sec(row.gap),'reconstruct-move-gap')],`reconstruct-move-row${row.slow?' slow':''}${row.wasted?' wasted':''}`,'row'),title:row.wasted?tr({zh:'废步:这一段转完回到了之前的状态',en:'wasted: this run returns to a prior state'}):undefined};
  })],'reconstruct-move-list');
}
export function reportFeedback(state:ReportUIState,tr:ReconstructLocalize) {
  return groupNode('feedback',[
    ...[true,false].map(value=>buttonNode(String(value),value?tr({zh:'切分是对的',en:'The split is right'}):tr({zh:'切分不对',en:'The split is wrong'}),{type:'feedback',value},`rc-feedback-btn${state.feedback===value?value?' is-on':' is-off':''}`,{selected:state.feedback===value,icon:value?'thumb-up':'thumb-down'})),
  ],'rc-feedback','row');
}
export function reportNoGyro(recordGyro:boolean,canEnable:boolean,tr:ReconstructLocalize) {
  if (recordGyro) return null;
  return groupNode('no-gyro',[
    textNode('notice',tr({zh:'这把没录姿态,还有几处相对面判不准是不是中层 —— 转体也一个都推不出来。',en:'No orientation was recorded for this solve, so a few opposite-face pairs could not be confirmed as slices — and rotations cannot be recovered at all.'})),
    canEnable&&buttonNode('enable-gyro',tr({zh:'开启录姿态',en:'Record orientation'}),{type:'enable-gyro'},'rc-nogyro-fix'),
  ],'rc-nogyro');
}
// Keep the training dialog available for redesign without exposing its entry in reports.
const SHOW_CFOP_TRAINING = false;

export interface ReportCompositionInput {
  solve:Solve; recon:ReconTextResult|null; analysis:AnalysisSnapshot|null; hasAnalysis:boolean; scoreable:boolean;
  state:ReportUIState; tr:ReconstructLocalize; hideActions?:boolean; hasTable:boolean; hasMeta:boolean;
  autoMemoMs:number|null; hasBldMemo:boolean;
  trainingSummary?: boolean;
  hasAssistantAction?: boolean;
  hasCfopTraining?: boolean;
}
/** Composition is shared too. Slots refer to shared content builders or platform drawing. */
export function reportComposition(input:ReportCompositionInput):ReportNode {
  const {solve,recon,analysis,hasAnalysis,scoreable,state,tr}=input;
  const slot=(id:string):ReportNode=>({id,kind:'slot'});
  const dialog = (id: string, title: string, shortText: string, children: (ReportNode | null | false)[]): ReportNode => ({
    ...groupNode(id, children), kind: 'dialog', text: title, shortText,
    selected: state.dialog === id, action: { type: 'dialog', key: id },
  });
  const count = solve.moves?.length ?? 0;
  const raw = dialog('raw', tr({ zh: `动作序列 (${count})`, en: `Move stream (${count})` }),
    tr({ zh: `动作 (${count})`, en: `Moves (${count})` }), [slot('raw-list')]);
  const report = groupNode('report',[
    slot('summary'),!input.hideActions&&slot('actions'),input.hasAssistantAction&&slot('assistant-action'),
    Boolean(solve.scramble?.trim())&&!recon?.lines.length&&groupNode('scramble',[textNode('label',tr({zh:'打乱',en:'Scramble'}),'rc-scramble-label'),textNode('text',solve.scramble,'rc-scramble-text')],'rc-scramble'),
    input.autoMemoMs!=null&&slot('auto-memo'),input.hasBldMemo&&slot('bld-memo'),solve.bld?.memoMs!=null&&slot('memo-bar'),
    Boolean(solve.moves?.length)&&timerEventNxnSize(solve.event)!=null&&slot('playback'),
    hasAnalysis&&(!analysis?.text||analysis.provisional)&&analysis?.status!=='complete'&&textNode('analysis-status',analysis?.status==='error'?tr({zh:'部分复盘分析未能加载，请重新打开重试。',en:'Some analysis could not load. Reopen this report to retry.'}):analysis?.provisional?tr({zh:'正在补齐最后的步骤…',en:'Updating the final steps…'}):tr({zh:'正在分析复盘…',en:'Analyzing solve…'})),
    input.hasTable&&solve.bld?.memoMs==null&&slot('analysis'),input.hasMeta&&solve.bld?.memoMs==null&&slot('meta'),
    groupNode('detail-actions', [
      (scoreable || !!analysis?.reference) && dialog('references', tr({ zh: '参考解法', en: 'Reference lines' }), tr({ zh: '参考解法', en: 'Solutions' }), [
        !!analysis?.reference && slot('reference-list'),
        (!analysis?.reference || analysis.status === 'error') && textNode('reference-status', analysis?.status === 'error'
          ? tr({ zh: '参考解法未能加载，请重新打开重试。', en: 'Reference lines could not load. Reopen this report to retry.' })
          : analysis?.status === 'complete' ? tr({ zh: '暂无参考解法。', en: 'No reference lines available.' })
          : tr({ zh: '正在计算参考解法…', en: 'Computing reference lines…' })),
      ]),
      raw,
      SHOW_CFOP_TRAINING && input.hasCfopTraining && dialog('cfop', tr({ zh: 'CFOP 分析与训练', en: 'CFOP analysis and training' }), 'CFOP', [slot('cfop-training')]),
    ], 'rc-detail-actions'),
  ],'rc-report');
  if (input.trainingSummary) report.children = [
    slot('training-summary'), ...(!input.hideActions ? [slot('actions')] : []),
    slot('playback'),
    raw,
  ];
  return report;
}
export function resolveReportSlots(node:ReportNode,slots:Record<string,ReportNode|null>):ReportNode|null {
  if(node.kind==='slot'&&Object.hasOwn(slots,node.id))return slots[node.id];
  if(node.kind==='dialog'&&!node.selected)return {...node,children:[]};
  return {...node,children:node.children?.map(child=>resolveReportSlots(child,slots)).filter((n):n is ReportNode=>n!==null)};
}
export function reportMeta(inspectionMs:number|null,_putDownMs:number|null,tr:ReconstructLocalize) {
  return inspectionMs!=null&&inspectionMs>=5
    ?textNode('meta',`${tr({zh:'观察',en:'Inspection'})} ${sec(inspectionMs)}s`,'reconstruct-stage-meta')
    :null;
}
export function reportBld(solve:Solve,autoMemoMs:number|null,memo: {parity:boolean;cornerPairs:string;edgePairs:string;twistedCorners:string[];flippedEdges:string[]}|null,executionMs:number,canApply:boolean,tr:ReconstructLocalize):Record<string,ReportNode|null> {
  const pair=(id:string,label:string,value:string):ReportNode=>({...groupNode(id,[textNode('key',label+':','reconstruct-bld-memo-key'),textNode('value',value,'reconstruct-bld-memo-val')],undefined,'row'),tag:'fragment'});
  return {
    'auto-memo':autoMemoMs==null?null:groupNode('auto-memo',[textNode('hint',`${tr({zh:'自动检测记忆时长',en:'auto-detected memo'})}: ${sec(autoMemoMs)}s`),canApply&&buttonNode('apply',tr({zh:'应用',en:'Apply'}),{type:'memo',value:autoMemoMs},'rc-action rc-action--ghost')],'reconstruct-auto-memo-hint'),
    'bld-memo':!memo?null:groupNode('bld-memo',[
      groupNode('head',[textNode('title',tr({zh:'盲拧记忆 (Speffz)',en:'BLD memo (Speffz)'}),'reconstruct-bld-memo-title'),textNode('buffers',tr({zh:'缓冲块: 角 UFR / 棱 UF',en:'buffers: corner UFR / edge UF'})+(memo.parity?tr({zh:' 奇偶',en:' parity'}):''),'reconstruct-bld-memo-buffers')],'reconstruct-bld-memo-head'),
      groupNode('pairs',[pair('corners',tr({zh:'角块',en:'Corners'}),memo.cornerPairs||tr({zh:'(无)',en:'(none)'})),pair('edges',tr({zh:'棱块',en:'Edges'}),memo.edgePairs||tr({zh:'(无)',en:'(none)'})),Boolean(memo.twistedCorners.length)&&pair('twisted',tr({zh:'角扭',en:'Twisted'}),memo.twistedCorners.join(' ')),Boolean(memo.flippedEdges.length)&&pair('flipped',tr({zh:'棱翻',en:'Flipped'}),memo.flippedEdges.join(' '))],'reconstruct-bld-memo-grid'),
    ],'reconstruct-bld-memo'),
    'memo-bar':solve.bld?.memoMs==null?null:groupNode('memo-bar',[textNode('memo',`${tr({zh:'记忆',en:'Memo'})} ${formatMs(solve.bld.memoMs)}`,'reconstruct-bld-seg memo'),textNode('exec',`${tr({zh:'执行',en:'Execution'})} ${formatMs(executionMs)}`,'reconstruct-bld-seg exec')],'reconstruct-bld-bar','row'),
  };
}

export function reportNotationExtras(solve:Solve,recon:ReconTextResult|null,state:ReportUIState,tr:ReconstructLocalize,capabilities:{recordGyro:boolean;canEnableGyro:boolean;canFeedback:boolean}) {
 return {notice:solve.videoReconstruction!=='solved'&&!solve.gyro&&(recon?.blindPairs??0)>0?reportNoGyro(capabilities.recordGyro,capabilities.canEnableGyro,tr):null,feedback:recon&&capabilities.canFeedback?reportFeedback(state,tr):null};
}
