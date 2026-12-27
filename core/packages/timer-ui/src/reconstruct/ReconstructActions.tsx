'use client';

import type { ReactNode } from 'react';
import { useClipboardFeedback } from '../browser-clipboard';
import ReportContent from './ReportContent';
import { buttonNode, reportActions, initialReportUI } from './report-content';
import { canSubmitSmartCubeRecon } from './submit-recon';
import type { Solve } from '@cuberoot/shared/timer';
import type { ReconstructHost } from './ReconstructHost';
import type { ReconSnapshot } from '@cuberoot/shared/recon-ground-truth';

interface ReconstructActionsProps {
  host: ReconstructHost;
  solve: Solve;
  onUseScramble?: (scramble: string) => void;
  placement: 'detail' | 'report' | 'recap';
  assistant?: ReactNode;
  snapshot?: ReconSnapshot | null;
}

/** Share, submit-recon, and retry actions shared by the inline recap, full detail, and report. */
export default function ReconstructActions({
  host, solve, onUseScramble, placement, assistant, snapshot = null,
}: ReconstructActionsProps) {
  const { copy, feedback } = useClipboardFeedback(solve.id, host.writeClipboardText);
  const ui = { ...initialReportUI(), copied: feedback?.copied ? feedback.target : null };
  const actions = reportActions(solve, host.localize, ui, Boolean(onUseScramble), placement, 'copy', Boolean(host.replayUrl));
  if (host.onSubmitRecon && canSubmitSmartCubeRecon(solve)) {
    const submitClass = placement === 'recap' ? 'shell-recap-btn' : placement === 'detail' ? 'timer-solve-detail-action' : 'rc-action rc-action--ghost';
    const submitNode = buttonNode('submit-recon', host.localize({ zh: '去复盘', en: 'Submit recon' }), { type: 'submit-recon' }, submitClass);
    const existing = actions.children ?? [];
    const useIdx = existing.findIndex((child) => child.id === 'use');
    actions.children = useIdx >= 0 ? [...existing.slice(0, useIdx), submitNode, ...existing.slice(useIdx)] : [...existing, submitNode];
  }
  const intakeActions = host.renderIntakeAction?.(solve, snapshot);
  if (placement === 'report' && intakeActions) {
    actions.children = [...(actions.children ?? []), { id: 'intake-actions', kind: 'slot' }];
  }
  if (assistant) actions.children = [...(actions.children ?? []), {id:'agent-review',kind:'slot'}];
  return <><ReportContent node={actions} slots={{ 'intake-actions': intakeActions, 'agent-review': assistant }} dispatch={action=>{
    if(action.type==='use-scramble')onUseScramble?.(solve.scramble);
    if(action.type==='submit-recon')host.onSubmitRecon?.(solve, snapshot);
    if(action.type==='share')void (async()=>{
      try {
        const url = await host.replayUrl?.(solve);
        if (!url) return;
        if (!await copy(url, 'share')) console.warn('[reconstruct] copy share link failed');
      }catch(err){console.warn('[reconstruct] copy share link failed:',err);}
    })();
  }}/>{placement !== 'report' && intakeActions}</>;
}
