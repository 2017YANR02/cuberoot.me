import { useEffect } from 'react';
import { X } from '@app-foundation/icons/lucide';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import { tr } from '@/i18n/tr';
import { tutorialMediaUrl, type AlgsetCase } from '../_lib/useTutorialCatalog';
import { AlgChip } from './AlgChip';

interface CaseModalProps {
  caseData: AlgsetCase;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}

export function CaseModal({ caseData, onClose, onPrev, onNext }: CaseModalProps) {
  const { motionRef, close } = useDialogMotion(onClose);
  const backdropProps = useModalDismiss(close);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && onPrev) onPrev();
      else if (e.key === 'ArrowRight' && onNext) onNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onPrev, onNext]);

  return (
    <div ref={motionRef} className="case-modal-backdrop" {...backdropProps}>
      <div className="case-modal" role="dialog" aria-modal="true">
        <div className="case-modal-header">
          <h2 className="case-modal-title">{caseData.label}</h2>
          <button type="button" className="case-modal-close tutorial-btn" onClick={close} aria-label={tr({ zh: '关闭', en: 'Close' })}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="case-modal-body">
          <div className="case-modal-img">
            {caseData.image && <img src={tutorialMediaUrl(caseData.image)} alt={caseData.label} />}
          </div>
          <div className="case-modal-algs">
            {caseData.algs
              .filter(a => a.alg !== '(no alg found)')
              .map((a, i) => (
                <div key={i} className="case-modal-tutorial-row">
                  <AlgChip alg={a.alg} algHtml={a.algHtml} />
                </div>
              ))}
            {caseData.notes && (
              <div style={{ marginTop: 8, fontSize: 13, color: 'var(--tutorial-text-muted)' }}>
                {caseData.notes}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
