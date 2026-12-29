import { useState } from 'react';
import MoreToggle from '../MoreToggle';
import type { ReviewTranslate } from './TimerReview';

export interface OpeningRejection {
  reason: 'missing_step' | 'opening_support' | 'support_gap' | 'no_turn' | 'color_conflict'
    | 'anchor_mismatch' | 'solved_opening' | 'end_orientation';
  from_ms?: number | null;
  at_ms?: number | null;
  matches?: number;
  conflicts?: number;
  limit_ms?: number;
  skipped?: { held: number; geometry_flagged: number; missing_geometry: number; unconfirmed_view: number; color_conflict: number };
}

export interface ReviewFailureReport {
  outcome: string;
  replayAvailable?: boolean;
  status?: string;
  sourceFps: number;
  prepared?: number;
  evaluatedStates?: number;
  searchBudgetMiB?: number;
  verifyingMoves?: boolean;
  problemSpans?: { from_ms: number; at_ms: number }[];
  missingTick?: number;
  attempts?: { samples: number; verification: boolean; resampled_ms?: number | null; status: string; states: number; reason?: string | null; rejected?: number | null }[];
  partial?: {
    from_ms: number; to_ms: number; candidates: number;
    steps: { ms: number; moves: string[] }[];
  };
  opening?: {
    boundary_ms?: number | null;
    last_weak_ms?: number | null;
    truncated?: boolean;
    frames?: {
      ms: number; check: 'held' | 'geometry_flagged' | 'missing_geometry' | 'unconfirmed_view' | 'color_conflict' | 'match';
      exact: number; confused: number; conflicts: number; turn: boolean;
    }[];
    anchor_ms: number | null;
    last_reverse_ms: number | null;
    rejections: OpeningRejection[];
    verifications_failed?: number;
  };
}

export function reviewFailureMessage(report: ReviewFailureReport, t: ReviewTranslate, timeoutMs?: number) {
  const candidates = report.opening?.rejections ?? [];
  const [first] = candidates;
  switch (report.outcome) {
    case 'cache_merge': return t('录像中的部分画面缺少姿态数据，请从相册重新选择原视频。', 'Some recorded frames are missing pose data. Reopen the original video from your library.');
    case 'verify_moves': return t('按识别出的动作回放后，魔方未能还原。请核对实际打乱。', 'Replaying the detected moves did not solve the cube. Check the scramble.');
    case 'notation_text': return t('动作已验证，但生成复盘公式时出错。', 'The moves were verified, but the notation could not be generated.');
    case 'notation_setup': return t('无法载入复盘所需的公式库。', 'The algorithm library could not be loaded.');
    case 'presentation': return t('动作已验证，但生成回放时出错。', 'The moves were verified, but playback could not be prepared.');
    case 'replay': return t('无法根据识别出的动作重建魔方状态。', 'The detected moves could not be converted into cube states.');
    case 'decode_result': return t('无法读取动作搜索结果。', 'The move search result could not be read.');
    case 'native': return t('本地画面分析或动作搜索中断，未能生成复盘。', 'Local frame analysis or move search was interrupted.');
    case 'video_decode': return t('无法读取所选区间的视频帧，请检查原视频能否正常播放。', 'Could not decode the selected frames. Check that the original video plays.');
    case 'invalid_range': return t('视频起止时间无效，请重新选择区间。', 'Invalid start or end time. Select the range again.');
    case 'invalid_crop': return t('裁切区域无效，请重新裁切。', 'Invalid crop. Select the crop area again.');
    case 'detector': return t('魔方检测模型未能处理画面。', 'The cube detector could not process the frames.');
    case 'memory_limit': return report.verifyingMoves
      ? t('已识别出候选动作，但完整回放校验时达到内存上限。', 'Candidate moves were found, but full replay verification reached its memory limit.')
      : t('动作搜索达到内存上限。请缩短区间后重试。', 'Move search reached its memory limit. Try a shorter clip.');
    case 'timeout': {
      if (!timeoutMs) return t('动作搜索超时，请缩短视频范围后重试。', 'Move search timed out. Shorten the video range and try again.');
      const seconds = timeoutMs / 1000;
      return report.status === 'waiting_for_frames'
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
    case 'missing_step': return t('候选解法缺少动作记录，无法校验。', 'The candidate is missing a move record.');
    case 'exhausted': return t('搜索结束，没找到与画面一致的完整解法。请核对打乱和视频选段。', 'Search ended without a full match. Check the scramble and the selected range.');
    case 'opening_support': return t('已确认收尾时魔方还原，但倒推得到的打乱状态未能通过起手画面验证。中途的转动也可能识别有误。',
      'The solved finish was detected, but the inferred scramble could not be verified against the opening frames. A later turn may have been misread.');
    case 'color_conflict': return t('候选解法与画面中的色块多次冲突，吻合的画面不足以通过验证。请核对拍摄角度和打乱。',
      'Too few frames agreed with the candidate sticker colours. Check the camera angle and scramble.');
    case 'no_turn':
    case 'already_solved': return t('区间内没有确认有效的转层动作。请检查选段。', 'No layer turns were confirmed. Check the selected range.');
    case 'anchor_mismatch':
    case 'end_orientation': return t('候选解法与最后确认的还原画面不一致。请保留清晰的收尾画面。', 'The candidate did not match the confirmed finish. Include a clear view of the solved cube.');
    case 'solved_opening': return t('倒推得到的起始状态已经还原。请检查区间是否包含完整的还原过程。', 'The inferred start was already solved. Include the full solve.');
    case 'verification_failed': return t('已推测出打乱，但用全部画面复核时，未能确认同一组动作。',
      'The inferred scramble did not yield the same verified moves on the full clip.');
    case 'reverse_stopped': {
      const at = report.opening?.last_reverse_ms;
      if (at == null) return t('已确认还原画面，但无法倒推出起始状态。', 'The finish was confirmed, but the opening could not be inferred.');
      const time = (at / 1000).toFixed(3);
      return t(`已确认魔方还原。倒推到 ${time} 秒时，所有候选解法都无法继续，未能确认起始状态。`,
        `The finish was confirmed. No candidate could continue backwards at ${time} s, so the opening could not be verified.`);
    }
    case 'mixed_rejections': return t('已倒推到起始画面，但各条候选解法未通过不同的校验。请查看诊断详情。',
      'Candidates reached the opening but failed different checks. See diagnostics.');
    case 'no_supported_opening': return t('已确认还原画面，但无法验证起始状态。请核对选区和打乱。如果填了打乱，也可留空重试。',
      'The solved finish was confirmed, but the opening could not be verified. Check the range and scramble. If you entered a scramble, try leaving it blank.');
  }
  return t('未能验证完整还原，当前记录不足以确定具体原因。', 'The solve could not be verified. The available data does not identify a specific cause.');
}

export function ReviewDiagnosticExport({ report, t, onExport, onReplay }: {
  onReplay?(): Promise<void>;
  report: ReviewFailureReport;
  t: ReviewTranslate;
  onExport(text: string): Promise<void>;
}) {
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  async function share(full: boolean) {
    setBusy(true);
    setFailed(false);
    try {
      if (full && onReplay) return await onReplay();
      // The native bridge adds local, unverified moves to the allowlisted report.
      const { partial: _partial, replayAvailable: _replay, ...diagnostic } = report;
      await onExport(JSON.stringify(diagnostic, null, 2));
    } catch (cause) {
      if (!(cause instanceof Error && cause.name === 'AbortError')) setFailed(true);
    } finally { setBusy(false); }
  }
  return <>
    {report.replayAvailable && onReplay && <div className="review-replay-export">
      <p>{t('排查问题请导出可重放日志。包含逐帧识别数据、打乱和动作，不含原视频或音频。请在关闭或重试前导出。',
        'For troubleshooting, export the replay log before closing or retrying. Includes frame detections, scramble and moves. No video or audio.')}</p>
      <button type="button" className="btn-secondary timer-video-source-action" disabled={busy} onClick={() => share(true)}>
        {t('导出可重放日志', 'Export replay log')}
      </button>
    </div>}
    <button type="button" className="btn-secondary timer-video-source-action" disabled={busy} onClick={() => share(false)}>
      {t('导出诊断摘要', 'Export summary')}
    </button>
    {failed && <span role="alert">{t('日志导出失败，请重试。', 'Could not export diagnostics. Try again.')}</span>}
  </>;
}

export function ReviewFailurePanel({ report, t, lastMoveTime, error, timeoutMs, onSeek, hint, position, onPlay, onExport, onReplay }: {
  onReplay?(): Promise<void>;
  position?: number;
  onPlay?(from: number, to: number): void;
  onExport?(text: string): Promise<void>;
  report: ReviewFailureReport;
  t: ReviewTranslate;
  lastMoveTime?: string;
  error?: string;
  timeoutMs?: number;
  onSeek?(seconds: number): void;
  hint?: string;
}) {
  const { partial, opening } = report;
  const frames = opening?.frames;
  const now = Math.round((position ?? -1) * 1000);
  const selected = frames?.reduce((best, frame) =>
    Math.abs(frame.ms - now) < Math.abs(best.ms - now) ? frame : best, frames[0]);
  const labels = {
    match: t('画面吻合', 'Visual match'),
    held: t('沿用前帧结果', 'Previous frame reused'),
    geometry_flagged: t('姿态不可靠', 'Unreliable pose'),
    missing_geometry: t('缺少姿态', 'Missing pose'),
    unconfirmed_view: t('色块位置待确认', 'Sticker positions uncertain'),
    color_conflict: t('色块颜色冲突', 'Sticker colour conflict'),
  };
  const time = (ms: number) => {
    const label = (ms / 1000).toFixed(3) + ' s';
    return onSeek ? <button type="button" className="review-diagnostic-time" onClick={() => onSeek(ms / 1000)}>{label}</button> : label;
  };
  const candidates = report.opening?.rejections ?? [];
  const firstTime = candidates[0]?.from_ms == null ? candidates[0]?.at_ms : undefined;
  const gap = report.outcome === 'support_gap' ? candidates[0] : undefined;
  const start = gap?.from_ms;
  const intervals = report.problemSpans?.length ? report.problemSpans
    : start != null && gap?.at_ms != null ? [{ from_ms: start, at_ms: gap.at_ms }] : [];
  const skipped = gap?.skipped;
  const sameEvidence = skipped && candidates.every(row => row.from_ms === start && row.at_ms === gap?.at_ms
    && JSON.stringify(row.skipped) === JSON.stringify(skipped));
  const checks: Record<OpeningRejection['reason'], string> = {
    missing_step: t('缺少动作记录', 'Missing move record'),
    opening_support: t('打乱状态未通过验证', 'Unverified scramble'),
    support_gap: t('确认间隔过长', 'Gap between confirmations'),
    no_turn: t('未确认转层', 'No confirmed turn'),
    color_conflict: t('色块冲突', 'Sticker colour conflicts'),
    anchor_mismatch: t('收尾画面不符', 'Finish mismatch'),
    solved_opening: t('起始状态已还原', 'Solved opening'),
    end_orientation: t('收尾朝向不符', 'Finish orientation mismatch'),
  };
  return <div className="video-recon-muted">
    <div role={onSeek ? "alert" : "status"}>
      <strong>{partial ? t('部分复盘', 'Partial reconstruction') : t('未能完成复盘', 'Reconstruction incomplete')}</strong>
      <p>{reviewFailureMessage(report, t, timeoutMs)}</p>
      {sameEvidence && skipped.unconfirmed_view > 0 && <p>{t(
        `其中 ${skipped.unconfirmed_view} 帧检测到了魔方，但无法可靠确认色块位置。`,
        `The cube was detected in ${skipped.unconfirmed_view} intervening frames, but sticker positions could not be verified reliably.`)}</p>}
      {gap && <p>{t('可逐帧检查这段画面。', 'Inspect these frames individually.')}</p>}
      {hint && <p>{hint}</p>}
      {lastMoveTime && <p>{t(`已保留候选动作，最后一步位于 ${lastMoveTime}。`, `Candidate moves retained up to ${lastMoveTime}.`)}</p>}
    </div>
    {partial && <section className="review-partial">
      <p>{time(partial.from_ms)} – {time(partial.to_ms)} {t('候选动作，未经完整验证，不计入成绩。', 'Provisional moves. Excluded from solve history.')}</p>
      {partial.candidates > 1 && <p>{t(`这段有 ${partial.candidates} 条候选解法的魔方状态一致。点击动作可定位画面。`,
        `${partial.candidates} candidates agree on the cube states in this section. Select a move to jump to its frame.`)}</p>}
      {onPlay && <button type="button" className="btn-secondary timer-video-source-action"
        onClick={() => onPlay(partial.from_ms / 1000, partial.to_ms / 1000)}>{t('播放这段', 'Play this section')}</button>}
      <div className="review-partial-moves">
        {partial.steps.map(({ ms, moves }, i, steps) => {
          const active = now >= ms && now < (steps[i + 1]?.ms ?? partial.to_ms + 1);
          const label = moves.join(' ');
          return onSeek ? <button type="button" className="btn-secondary" key={ms} aria-current={active ? 'step' : undefined}
            onClick={() => onSeek(ms / 1000)}>{label} <small>{(ms / 1000).toFixed(3)} s</small></button> : <span key={ms}>{label} </span>;
        })}
      </div>
    </section>}
    <details>
      <MoreToggle as="summary">{t('诊断详情', 'Diagnostics')}</MoreToggle>
      {report.sourceFps > 0 && <p>{t('原视频帧率', 'Source frame rate')} {report.sourceFps.toFixed(2)} fps</p>}
      {report.prepared != null && <p>{t('参与分析的画面', 'Frames prepared')} {report.prepared}</p>}
      {report.searchBudgetMiB != null && <p>{t('本次动作搜索的内存预算', 'Memory budget for this search')} {report.searchBudgetMiB} MiB</p>}
      {report.evaluatedStates != null && <p>{t('搜索过的状态数', 'States evaluated')} {report.evaluatedStates}</p>}
      {report.opening?.anchor_ms != null && <p>{t('确认还原的时间', 'Confirmed finish')} {time(report.opening.anchor_ms)}</p>}
      {report.opening?.last_reverse_ms != null && <p>{t('倒推到达的时间', 'Last frame reached in reverse')} {time(report.opening.last_reverse_ms)}</p>}
      {report.missingTick != null && <p>{t('缺少姿态数据的时间', 'Missing pose')} {time(report.missingTick)}</p>}
      {!!report.opening?.verifications_failed && <p>{t('完整回放未通过的次数', 'Failed full replays')} {report.opening.verifications_failed}</p>}
      {firstTime != null && <p>{candidates[0].reason === 'opening_support'
        ? t('第一条候选解法的首次转动', 'First turn of the first candidate') : t('未通过校验的时间', 'Failed check')} {time(firstTime)}</p>}
      {candidates[0]?.reason === 'opening_support' && <p>{t(
        `第一条候选解法在首次转动前匹配了 ${candidates[0].matches ?? 0} 帧，验证至少需要 2 帧。无法据此判断录制是否开始过晚。`,
        `The first candidate matched ${candidates[0].matches ?? 0} frames before its first turn. Two are required. This cannot establish when recording began.`)}</p>}
      {opening?.boundary_ms != null && <p>{t('从收尾倒推时无法继续确认的位置', 'Reverse confirmation stopped at')} {time(opening.boundary_ms)}</p>}
      {opening?.last_weak_ms != null && <p>{t('最后一次姿态或颜色异常', 'Last pose or colour issue')} {time(opening.last_weak_ms)}</p>}
      {selected && position != null && <p>{t('最接近播放位置的诊断帧', 'Nearest diagnostic frame')} {time(selected.ms)} {labels[selected.check]}
        <br />{t(`当前姿态下色块吻合 ${selected.exact}，易混淆 ${selected.confused}，冲突 ${selected.conflicts}`,
          `Matching stickers in this pose ${selected.exact}, ambiguous ${selected.confused}, conflicting ${selected.conflicts}`)}</p>}
      {opening?.truncated && <p>{t('逐帧日志仅保留前 1800 帧。', 'Frame details limited to the first 1,800 frames.')}</p>}
      {report.attempts?.map((pass, i) => <p key={i}>
        {pass.verification ? t('完整回放校验', 'Full replay') : t('动作搜索', 'Move search')} {i + 1}
        {t(`，${pass.samples} 帧，搜索了 ${pass.states} 个状态`, `, ${pass.samples} frames, ${pass.states} states`)}
        {pass.status === 'state_limit' && t('，达到搜索上限', ', search limit reached')}
        {pass.resampled_ms != null && <> {t('调整采样位置', 'Resampled at')} {time(pass.resampled_ms)}</>}
        {pass.reason && checks[pass.reason as OpeningRejection['reason']] && ' — ' + checks[pass.reason as OpeningRejection['reason']]}
      </p>)}
      {intervals.map(span => <p key={span.from_ms + '-' + span.at_ms}>
        {t('无法确认的区间', 'Unverified interval')} {time(span.from_ms)} – {time(span.at_ms)}
      </p>)}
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
      {error && <p>{error}</p>}
      {onExport && <>
        <ReviewDiagnosticExport report={report} t={t} onExport={onExport} onReplay={onReplay} />
        <p>{t('诊断摘要只包含识别统计和校验记录，不含打乱或动作序列。', 'The summary omits the scramble and move sequence.')}</p>
      </>}
    </details>
  </div>;
}
