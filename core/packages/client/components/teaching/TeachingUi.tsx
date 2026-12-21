'use client';

import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import { CircleAlert, CircleCheck } from '@app-foundation/icons/lucide';
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  TeachingConversationActorSnapshot,
  TeachingCreditLedgerEntryType,
  TrainingEvidenceActivity,
  TrainingTrustLevel,
} from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { TeachingApiError, type TeachingPage } from '@/lib/teaching-saas-api';

export function trainingActivityLabel(activity: TrainingEvidenceActivity, t: ReturnType<typeof useT>): string {
  const labels: Record<TrainingEvidenceActivity, [string, string]> = {
    solve: ['还原', 'Solve'],
    prediction: ['预判', 'Prediction'],
    algorithm_attempt: ['公式练习', 'Algorithm attempt'],
  };
  return t(labels[activity][0], labels[activity][1]);
}

export function trustLevelLabel(trustLevel: TrainingTrustLevel, t: ReturnType<typeof useT>): string {
  const labels: Record<TrainingTrustLevel, [string, string]> = {
    self_reported: ['学员记录', 'Self-reported'],
    server_recomputed: ['系统核算', 'Checked automatically'],
    server_challenge_recomputed: ['按转动记录核算', 'Checked against recorded turns'],
    server_originated: ['系统记录', 'Recorded automatically'],
  };
  return t(labels[trustLevel][0], labels[trustLevel][1]);
}

export function useOperationKey() {
  const keyRef = useRef('');
  const intentRef = useRef('');
  const get = useCallback((intent = '') => {
    if (intentRef.current !== intent) {
      keyRef.current = '';
      intentRef.current = intent;
    }
    keyRef.current ||= crypto.randomUUID();
    return keyRef.current;
  }, []);
  const reset = useCallback(() => {
    keyRef.current = '';
    intentRef.current = '';
  }, []);
  return { get, reset };
}

export function teachingErrorMessage(error: unknown, t: ReturnType<typeof useT>): string {
  if (error instanceof TeachingApiError) {
    if (error.code === 'UNAUTHENTICATED') return t('请先登录。', 'Please sign in first.');
    if (error.code === 'PERMISSION_DENIED' || error.status === 403) return t('你没有执行此操作的权限。', 'You do not have permission to do that.');
    if (error.code === 'RESOURCE_NOT_FOUND' || error.status === 404) return t('没有找到对应内容，或你无权查看。', 'This item was not found or is not available to you.');
    if (error.code === 'IDEMPOTENCY_CONFLICT' || error.status === 409) return t('数据已经变化，请刷新后重试。', 'The data has changed. Refresh and try again.');
    if (error.code === 'NETWORK_ERROR') return t('网络没连上，请检查网络后重试。', 'Check your connection and try again.');
    if (error.code === 'INVALID_RESPONSE') return t('无法确认操作结果，请刷新核对后再试。', 'Could not confirm the result. Refresh and check before retrying.');
    if (error.status === 400) return t('请核对填写内容后重试。', 'Check the form and try again.');
    if (error.status === 429) return t('操作频繁，请稍等片刻再试。', 'Too many requests. Please wait and try again.');
    if (error.status >= 500) {
      const id = error.requestId && /^[a-zA-Z0-9_-]{1,80}$/.test(error.requestId) ? error.requestId : '';
      return t('服务暂时出错，请稍后重试。', 'Service error. Please try again.') +
        (id ? t(' 问题编号 ', ' Reference ') + id : '');
    }
    if (error.code === 'TIMEOUT') return t('等待时间过长，请重试。', 'The request timed out. Try again.');
  }
  return t('操作未成功，请稍后重试。', 'Request failed. Please try again.');
}

export function useTeachingPage<P extends TeachingPage<unknown>>(loader: () => Promise<P>) {
  const t = useT();
  const [result, setResult] = useState<P | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    void loader().then((value) => {
      if (!cancelled) setResult(value);
    }).catch((reason: unknown) => {
      if (!cancelled) setError(teachingErrorMessage(reason, t));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [loader, reloadToken, t]);

  const reload = useCallback(() => { setReloadToken((value) => value + 1); }, []);
  return { result, loading, error, reload };
}

export function MutationMessage({ message, error = false, retry }: {
  message: string;
  error?: boolean;
  retry?: () => void;
}) {
  const t = useT();
  const Icon = error ? CircleAlert : CircleCheck;
  if (!message) return null;
  return <p className={error ? 'teaching-message teaching-message-error' : 'teaching-message teaching-message-success'} role={error ? 'alert' : 'status'}>
    <Icon size={18} aria-hidden />
    <span>{message}</span>
    {error && retry && <button className="btn-secondary" type="button" onClick={retry}>{t('重试', 'Retry')}</button>}
  </p>;
}

export function TeachingPagination({
  page,
  pageSize,
  total,
  baseHref,
  query,
}: {
  page: number;
  pageSize: number;
  total: number;
  baseHref: string;
  query?: Readonly<Record<string, string | null | undefined>>;
}) {
  const t = useT();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const pageHref = (targetPage: number) => {
    const params = new URLSearchParams();
    Object.entries(query ?? {}).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    params.set('page', String(targetPage));
    return `${baseHref}?${params.toString()}`;
  };
  return (
    <nav className="teaching-pagination" aria-label={t('分页', 'Pagination')}>
      {page > 1 && <AppLink href={pageHref(page - 1)} prefetch={false}>{t('上一页', 'Previous')}</AppLink>}
      <span>{t(`第 ${page} / ${pages} 页`, `Page ${page} of ${pages}`)}</span>
      {page < pages && <AppLink href={pageHref(page + 1)} prefetch={false}>{t('下一页', 'Next')}</AppLink>}
    </nav>
  );
}

export function entityStatusLabel(status: string, t: ReturnType<typeof useT>): string {
  const labels: Record<string, [string, string]> = {
    active: ['使用中', 'Active'],
    inactive: ['已停用', 'Inactive'],
    archived: ['已归档', 'Archived'],
    suspended: ['已暂停', 'Suspended'],
    scheduled: ['已排课', 'Scheduled'],
    in_progress: ['进行中', 'In progress'],
    completed: ['已完成', 'Completed'],
    cancelled: ['已取消', 'Cancelled'],
    frozen: ['已冻结', 'Frozen'],
    expired: ['已过期', 'Expired'],
    exhausted: ['已用完', 'Exhausted'],
    draft: ['草稿', 'Draft'],
    published: ['已发布', 'Published'],
    closed: ['已结束', 'Closed'],
    pending: ['待使用', 'Pending'],
    consumed: ['已使用', 'Consumed'],
    revoked: ['已撤销', 'Revoked'],
    commented: ['已点评', 'Reviewed'],
    needs_changes: ['需改进', 'Needs changes'],
    accepted: ['已通过', 'Accepted'],
    present: ['出席', 'Present'],
    late: ['迟到', 'Late'],
    absent: ['缺席', 'Absent'],
    excused: ['请假', 'Excused'],
  };
  const label = labels[status];
  return label ? t(label[0], label[1]) : status;
}

export function creditLedgerEntryLabel(
  entryType: TeachingCreditLedgerEntryType,
  t: ReturnType<typeof useT>,
): string {
  const labels: Record<TeachingCreditLedgerEntryType, [string, string]> = {
    purchase: ['购买入账', 'Purchase credit'],
    grant: ['发放入账', 'Grant credit'],
    consume: ['完课扣减', 'Lesson consumption'],
    refund: ['退款扣减', 'Refund deduction'],
    adjustment: ['人工调整', 'Manual adjustment'],
    expiration: ['到期扣减', 'Expiration deduction'],
    reversal: ['冲正', 'Reversal'],
  };
  const label = labels[entryType];
  return t(label[0], label[1]);
}

export function teachingRoleLabel(role: string, t: ReturnType<typeof useT>): string {
  const labels: Record<string, [string, string]> = {
    owner: ['所有者', 'Owner'],
    admin: ['管理员', 'Admin'],
    teacher: ['老师', 'Teacher'],
    assistant: ['助教', 'Assistant'],
    finance: ['财务', 'Finance'],
    viewer: ['只读成员', 'Viewer'],
    student: ['学员', 'Learner'],
    guardian: ['监护人', 'Guardian'],
  };
  const label = labels[role];
  return label ? t(label[0], label[1]) : role;
}

export function teachingConversationActorLabel(
  actor: TeachingConversationActorSnapshot,
  t: ReturnType<typeof useT>,
): string {
  const role = teachingRoleLabel(actor.role, t);
  if (actor.relationship) {
    return t(
      `${actor.displayName}（${role}：${actor.relationship}）`,
      `${actor.displayName} (${role}: ${actor.relationship})`,
    );
  }
  return t(`${actor.displayName}（${role}）`, `${actor.displayName} (${role})`);
}

export function teachingDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? value
    : toLocalIsoDateTime(date.valueOf()).slice(0, 16);
}
