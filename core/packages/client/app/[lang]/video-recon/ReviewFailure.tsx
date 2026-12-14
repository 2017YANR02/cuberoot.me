import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { failureReason, reviewDiagnostic } from '@/lib/video-recon/engine/review-diagnostic';
import { RECONSTRUCTION_TIMEOUT_MS, type MoveSearchResult, type OpeningRejection } from '@/lib/video-recon/engine/move-search-types';

export function reconstructionFailure(result: MoveSearchResult | undefined, error: string, t: ReturnType<typeof useT>) {
  const candidates = result?.opening_diagnostic?.rejections ?? [];
  const [first] = candidates;
  switch (failureReason(result, error)) {
    case 'memory_limit': return t('动作搜索达到内存上限。请缩短区间后重试。', 'Move search reached its memory limit. Try a shorter clip.');
    case 'timeout': {
      const seconds = RECONSTRUCTION_TIMEOUT_MS / 1000;
      return result?.status === 'waiting_for_frames'
        ? t(`画面分析超时（${seconds} 秒），动作搜索未能开始。`, `Frame preparation timed out after ${seconds} seconds before move search could start.`)
        : t(`动作搜索超时（${seconds} 秒），没能验证完整还原。`, `Move search timed out after ${seconds} seconds before it could verify the complete solve.`);
    }
    case 'search_error': return t('处理动作时出错，请重试。', 'An error interrupted move tracking. Try again.');
    case 'state_limit': return t('动作搜索达到上限，仍没能验证完整还原。', 'Move search reached its limit before it could verify the complete solve.');
    case 'no_solved_end': return t('没能从收尾画面确认已还原的魔方。请把清晰的还原画面包含在区间内。',
      'The solved cube could not be confirmed. Include a clear view of the solved cube in the selected range.');
    case 'support_gap': {
      if (first?.from_ms == null || first.at_ms == null || !first.limit_ms) break;
      const start = (first.from_ms / 1000).toFixed(3), end = (first.at_ms / 1000).toFixed(3);
      const gap = first.at_ms - first.from_ms;
      const count = candidates.filter(row => row.from_ms === first.from_ms && row.at_ms === first.at_ms).length;
      const reason = candidates.length > 1 && count === candidates.length
        ? t(`${start} 秒至 ${end} 秒之间，${count} 条候选解法都无法通过画面验证。`,
          `None of the ${count} candidates could be verified between ${start} s and ${end} s.`)
        : candidates.length > 1
        ? t(`${start} 秒至 ${end} 秒之间，${candidates.length} 条候选解法中有 ${count} 条无法通过画面验证。`,
          `Between ${start} s and ${end} s, ${count} of ${candidates.length} candidates lacked visual confirmation.`)
        : t(`${start} 秒至 ${end} 秒之间，画面无法确认魔方状态。`, `The cube state could not be confirmed between ${start} s and ${end} s.`);
      return reason + t(`两次确认相隔 ${gap} 毫秒，超过 ${first.limit_ms} 毫秒的上限。`,
        ` The gap of ${gap} ms exceeds the ${first.limit_ms} ms limit.`);
    }
    case 'missing_step': return t('候选解法缺少动作记录，无法校验。请下载诊断日志后重试。', 'The candidate is missing a move record. Download the diagnostic log and retry.');
    case 'exhausted': return t('搜索结束，没找到与画面一致的完整解法。请核对打乱和视频选段。', 'Search ended without a full match. Check the scramble and the selected range.');
    case 'opening_support': return t('第一次转动前，能确认打乱状态的画面不足两帧。请把起手前的静止画面也选进去。',
      'Fewer than two frames confirmed the scramble before the first turn. Include the still frames before it.');
    case 'color_conflict': return t('候选解法与画面中的色块多次冲突，吻合的画面不足以通过验证。请核对拍摄角度和打乱。',
      'Too few frames agreed with the candidate sticker colours. Check the camera angle and scramble.');
    case 'no_turn':
    case 'already_solved': return t('区间内没有确认有效的转层动作。请检查选段。', 'No layer turns were confirmed. Check the selected range.');
    case 'anchor_mismatch':
    case 'end_orientation': return t('候选解法与最后确认的还原画面不一致。请保留清晰的收尾画面。', 'The candidate did not match the confirmed finish. Include a clear view of the solved cube.');
    case 'solved_opening': return t('倒推得到的起始状态已经还原。请检查区间是否包含完整的还原过程。', 'The inferred start was already solved. Include the full solve.');
    case 'verification_failed': return t('已推测出打乱，但用完整画面复核时未能确认同一组动作。请填写实际打乱后重试。',
      'The inferred scramble did not yield a verified move sequence on the full clip. Retry with the actual scramble.');
    case 'reverse_stopped': return t('已确认还原画面，但没有候选解法能倒推到起始画面。请填写实际打乱后重试。',
      'The finish was confirmed, but no candidate reached the opening. Retry with the actual scramble.');
    case 'mixed_rejections': return t('已倒推到起始画面，但各条候选解法未通过不同的校验。请查看诊断详情，或填写实际打乱后重试。',
      'Candidates reached the opening but failed different checks. See diagnostics or retry with the actual scramble.');
    case 'no_supported_opening': return t('已确认还原画面，但无法验证打乱状态。当前记录没有更具体的原因。',
      'The finish was confirmed but the scramble could not be verified. No further details were recorded.');
  }
  return t('未能验证完整还原，当前记录不足以确定具体原因。', 'The solve could not be verified. The available data does not identify a specific cause.');
}

export function ReviewFailure({ view, lastMoveTime }: {
  view: Parameters<typeof reviewDiagnostic>[0];
  lastMoveTime?: string;
}) {
  const t = useT();
  const report = reviewDiagnostic(view);
  const candidates = report.opening?.rejections ?? [];
  const gap = report.outcome === 'support_gap' ? candidates[0] : undefined;
  const start = gap?.from_ms;
  const skipped = gap?.skipped;
  const sameEvidence = skipped && candidates.every(row => row.from_ms === start && row.at_ms === gap?.at_ms
    && JSON.stringify(row.skipped) === JSON.stringify(skipped));
  const checks: Record<OpeningRejection['reason'], string> = {
    missing_step: t('缺少动作记录', 'Missing move record'),
    opening_support: t('起手画面不足', 'Insufficient opening frames'),
    support_gap: t('确认间隔过长', 'Gap between confirmations'),
    no_turn: t('未确认转层', 'No confirmed turn'),
    color_conflict: t('色块冲突', 'Sticker colour conflicts'),
    anchor_mismatch: t('收尾画面不符', 'Finish mismatch'),
    solved_opening: t('起始状态已还原', 'Solved opening'),
    end_orientation: t('收尾朝向不符', 'Finish orientation mismatch'),
  };
  return <div className="video-recon-muted">
    <div role="status">
      <strong>{t('未能完成复盘', 'Reconstruction incomplete')}</strong>
      <p>{reconstructionFailure(view.searchResult, view.searchError, t)}</p>
      {sameEvidence && skipped.unconfirmed_view > 0 && <p>{t(
        `其中 ${skipped.unconfirmed_view} 帧检测到了魔方，但无法可靠确认色块位置。`,
        `The cube was detected in ${skipped.unconfirmed_view} intervening frames, but sticker positions could not be verified reliably.`)}</p>}
      {gap && <p>{t('可逐帧检查这段画面，或填写实际打乱后重试。', 'Inspect these frames or retry with the actual scramble.')}</p>}
      {lastMoveTime && <p>{t(`已保留候选动作，最后一步位于 ${lastMoveTime}。`, `Candidate moves retained up to ${lastMoveTime}.`)}</p>}
    </div>
    <details>
      <MoreToggle as="summary">{t('诊断详情', 'Diagnostics')}</MoreToggle>
      {report.sourceFps > 0 && <p>{t('原视频帧率', 'Source frame rate')} {report.sourceFps.toFixed(2)} fps</p>}
      {report.prepared != null && <p>{t('参与分析的画面', 'Frames prepared')} {report.prepared}</p>}
      {report.evaluatedStates != null && <p>{t('搜索过的状态数', 'States evaluated')} {report.evaluatedStates}</p>}
      {report.opening?.anchor_ms != null && <p>{t('确认还原的时间', 'Confirmed finish')} {(report.opening.anchor_ms / 1000).toFixed(3)} s</p>}
      {candidates.length > 0 && <p>{t('未通过起始状态校验的候选数', 'Rejected opening candidates')} {candidates.length}</p>}
      {report.outcome === 'mixed_rejections' && Array.from(new Set(candidates.map(row => row.reason)), reason =>
        <p key={reason}>{checks[reason]} {candidates.filter(row => row.reason === reason).length}</p>)}
      {skipped && <>
        {!sameEvidence && <p>{t('以下帧数取自第一条候选解法', 'Frame counts for the first candidate')}</p>}
        {skipped.unconfirmed_view > 0 && <p>{t('色块位置无法确认', 'Unverified sticker positions')} {skipped.unconfirmed_view}</p>}
        {skipped.color_conflict > 0 && <p>{t('色块颜色冲突', 'Sticker colour conflicts')} {skipped.color_conflict}</p>}
        {skipped.missing_geometry > 0 && <p>{t('缺少魔方姿态', 'Missing cube pose')} {skipped.missing_geometry}</p>}
        {skipped.geometry_flagged > 0 && <p>{t('魔方姿态不可靠', 'Unreliable cube pose')} {skipped.geometry_flagged}</p>}
        {skipped.held > 0 && <p>{t('沿用前帧结果', 'Previous frame reused')} {skipped.held}</p>}
      </>}
      {view.searchError && <p>{view.searchError}</p>}
    </details>
  </div>;
}
