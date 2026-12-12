import { useEffect, useState } from 'react';
import { competitionRefundRestricted, competitionRefundText, refundDeadline } from '@/components/competitions/competition-registration';
import { commerceRecord } from '@/lib/platform-commerce-format';

// Checkout and the paid order must agree even after an organizer edits the event.
export function useCompetitionRefundTerms(items: unknown, enabled: boolean) {
  const lines = Array.isArray(items) ? items : [];
  const competitionOrder = lines.length > 0 && lines.every(raw => {
    const item = commerceRecord(raw);
    const division = commerceRecord(item.snapshot).competition;
    return item.sellableType === 'event_ticket' && !!division && typeof division === 'object';
  });
  const first = commerceRecord(lines[0]);
  const rule = commerceRecord(commerceRecord(first.snapshot).competition);
  const standard = rule.refundTemplate === 'before_start' || rule.refundTemplate === 'before_24h';
  const custom = typeof rule.refundPolicy === 'string' ? rule.refundPolicy.trim() : '';
  const policy: Parameters<typeof competitionRefundText>[0] | null = competitionOrder && (standard || custom) ? {
    startsAt: typeof rule.startsAt === 'string' ? rule.startsAt : '',
    refundTemplate: rule.refundTemplate === 'before_start' || rule.refundTemplate === 'before_24h'
      ? rule.refundTemplate : 'custom',
    refundPolicy: custom,
  } : null;
  const deadline = policy ? refundDeadline(policy) : NaN;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled || !Number.isFinite(deadline)) return;
    let timer: ReturnType<typeof setTimeout>;
    function update() {
      const current = Date.now();
      setNow(current);
      if (current <= deadline) timer = setTimeout(update, Math.min(2_147_483_647, deadline - current + 1));
    }
    update();
    document.addEventListener('visibilitychange', updateOnResume);
    function updateOnResume() {
      clearTimeout(timer);
      update();
    }
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', updateOnResume);
    };
  }, [enabled, deadline]);
  return {
    competitionOrder, policy, includesBase: Number(rule.baseFeeMinor) > 0,
    expired: !!policy && competitionRefundRestricted(policy, now),
    withdrawn: competitionOrder && lines.length === 1 && first.registrationStatus === 'cancelled',
  };
}
