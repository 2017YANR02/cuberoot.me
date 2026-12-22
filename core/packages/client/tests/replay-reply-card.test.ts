// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import ReplayReplyCard from '@/components/ReplayReplyCard';
import type { ReplayReply } from '@/lib/assistant-conversations';

// The timeline owns range selection. The WebGL player is exercised in Chrome.
vi.mock('next/dynamic',()=>({default:()=>()=>null}));
vi.mock('@/hooks/useT', () => ({useT: () => (zh: string) => zh}));

it('preserves partial retest rows without inventing a median or a recurring target', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const node = document.body.appendChild(document.createElement('div'));
  const root = createRoot(node);
  const report: ReplayReply = {afterPractice: true, summary: {
    method: 'CFOP', penalty: 'ok', timeMs: 9569, stm: null, tps: null,
    focus: {label: 'F1', goal: 'recognitionMs'},
    stages: [{label: 'F1', stepMs: 1764, recognitionMs: 1004, executionMs: 760, turns: 8, cumulativeMs: 2578}],
    evidence: {observationNote: '同类样本不足', excluded: ['PLL'], training: {drills: [], retest: {
      name: 'W+', metric: '专项总用时', before: ['1.100', 'DNF'], after: [], beforeMs: null, afterMs: null,
      beforeValid: 1, afterValid: 0, extra: 0, manual: true,
    }}},
  }};
  try {
    await act(() => root.render(createElement(ReplayReplyCard, {report, children: '原始依据'})));
    expect(node.textContent).toContain('练前 2/5，练后 0/5');
    expect(node.querySelector('.rr-median')?.textContent).toContain('—');
    expect(node.textContent).toContain('1.100 DNF');
    expect(node.textContent).not.toContain('用时缩短');
    const analysis = [...node.querySelectorAll('button')].find(button => button.textContent === '本局分析')!;
    await act(() => analysis.click());
    expect(node.textContent).toContain('同类样本不足');
    expect(node.textContent).toContain('1.004 秒');
    expect(node.textContent).toContain('排除：PLL');
    expect(node.textContent).not.toContain('超过慢速门槛');
    expect(node.querySelector('.rr-median')).toBeNull();
  } finally {
    await act(() => root.unmount());
    node.remove();
    vi.unstubAllGlobals();
  }
});

it('groups F2L, rounds differences consistently and switches split rows without inventing a baseline', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const node = document.body.appendChild(document.createElement('div'));
  const root = createRoot(node);
  const report: ReplayReply = {summary: {
    method:'CFOP', penalty:'ok', timeMs:8000, stm:null, tps:null,
    stages:['F1','F2','F3','F4','OLL'].map((label,i) => ({
      label, stepMs:1200, recognitionMs:i === 4 ? null : 500, executionMs:700, turns:8, cumulativeMs:1200*(i+1),
    })),
    evidence:{stageMedians:{F2L:{count:10,stepMs:4500.5,recognitionMs:1900,executionMs:2600}}},
  }};
  try {
    await act(() => root.render(createElement(ReplayReplyCard, {report, children:null})));
    const bars = node.querySelectorAll<HTMLButtonElement>('.rr-stage-bar');
    expect(bars).toHaveLength(2);
    expect(bars[0].textContent).toContain('4.800 秒');
    expect(node.querySelector('.rr-reading')?.textContent).toContain('慢 0.299 秒');
    expect(node.querySelectorAll('.rr-track i')).toHaveLength(1);
    expect(node.querySelector('.rr-overview tbody')?.textContent).toContain('2.000 秒');
    await act(() => bars[1].click());
    expect(bars[1].getAttribute('aria-pressed')).toBe('true');
    expect(node.querySelector('.rr-reading')?.textContent).toBe('OLL 占整局 15%');
    expect(node.querySelector('.rr-overview tbody')?.textContent).toBe('本局—0.700 秒');
    const excluded = {...report,summary:{...report.summary,evidence:{...report.summary.evidence,excluded:['F1']}}};
    await act(() => root.render(createElement(ReplayReplyCard, {report:excluded, children:null})));
    await act(() => bars[0].click());
    expect(node.querySelector('.rr-track i')).toBeNull();
    expect(node.querySelector('.rr-overview table')).toBeNull();
  } finally {
    await act(() => root.unmount());
    node.remove();
    vi.unstubAllGlobals();
  }
});

it('plays the recorded stage from its bar and limits gap actions to known move ranges',async()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  const node=document.body.appendChild(document.createElement('div'));
  const root=createRoot(node);
  const pause={kind:'pause' as const,setup:'',alg:'U',first:2,last:2,ms:600,beforeExecution:false};
  const report:ReplayReply={
    origin:{owner:'test',solveKey:'test',returnPath:'/timer',recording:{scramble:"U' R'",moves:[{m:'R',ts:400},{m:'U',ts:1000}]}},
    summary:{method:'CFOP',penalty:'ok',timeMs:1000,stm:2,tps:2,reviewRotation:'',
      stages:[{label:'Cross',stepMs:1000,recognitionMs:400,executionMs:600,turns:2,cumulativeMs:1000,
        range:{first:1,last:2,startMs:0},clips:[pause,{...pause,first:4,last:5}]}],
      evidence:{wholeSolve:true,stageMedians:{Cross:{count:2,stepMs:800,recognitionMs:400,executionMs:400}}}},
  };
  try{
    await act(()=>root.render(createElement(ReplayReplyCard,{report,children:null})));
    expect(node.querySelector('.rr-reading')?.textContent).toContain('样本较少');
    await act(()=>node.querySelector<HTMLButtonElement>('.rr-stage-bar')!.click());
    expect(node.querySelector('.rr-timeline-player strong')?.textContent).toContain('第 1–2 个动作');
    const gaps=node.querySelectorAll<HTMLButtonElement>('.rr-timeline .rr-stage-play');
    expect(gaps).toHaveLength(1);
    await act(()=>gaps[0].click());
    expect(node.querySelector('.rr-timeline-player strong')?.textContent).toContain('第 2–2 个动作');
  } finally {await act(()=>root.unmount());node.remove();vi.unstubAllGlobals();}
});
