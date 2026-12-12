'use client';

import { useState } from 'react';
import { useT } from '@/hooks/useT';
import { withdrawFreeCompetitionEntry } from '@/lib/online-competition-api';

export function CompetitionWithdrawal({ entryId, onWithdrawn }: { entryId: string; onWithdrawn(): void }) {
  const t = useT();
  const [step, setStep] = useState<'idle' | 'confirm' | 'busy' | 'done' | 'failed'>('idle');
  async function submit() {
    setStep('busy');
    try {
      await withdrawFreeCompetitionEntry(entryId);
      setStep('done');
      onWithdrawn();
    } catch {
      setStep('failed');
    }
  }
  if (step === 'done') return <p role="status">{t('已退赛，名额已释放。', 'Entry withdrawn. Your spot has been released.')}</p>;
  if (step === 'idle') return <button type="button" className="competition-secondary" onClick={() => setStep('confirm')}>
    {t('退出此组', 'Withdraw entry')}
  </button>;
  return <div>
    {step === 'failed' ? <p role="alert">{t('未能确认退赛结果，请刷新比赛查看报名状态。', 'Withdrawal could not be confirmed. Refresh to check your entry.')}</p>
      : <p>{t('退出后将立即释放本组名额，其他组报名不受影响。', 'This releases your spot immediately. Other entries are unaffected.')}</p>}
    <div className="competition-toolbar">
      <button type="button" className="competition-secondary" disabled={step === 'busy'} onClick={() => setStep('idle')}>{t('取消', 'Cancel')}</button>
      <button type="button" className="competition-primary" disabled={step === 'busy'} onClick={() => void submit()}>
        {t('确认退赛', 'Confirm withdrawal')}
      </button>
    </div>
  </div>;
}
