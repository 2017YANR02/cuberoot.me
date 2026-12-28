import { useCallback, useMemo, useState } from 'react';
import { parseTrainingCodes, type TrainingKind } from '../_lib/training-codes';
import type { BldConfig } from '../_lib/types';

export function useTrainingPairs(kind: TrainingKind, config: BldConfig) {
  const [modalOpen, setModalOpen] = useState(false);
  const [codesText, setCodesText] = useState('');
  const [confirmed, setConfirmed] = useState('');
  const [modalMsg, setModalMsg] = useState<{ text: string; kind?: 'error' | 'ok' }>();
  // The generator never consumes a stale conversion after a scheme or buffer change.
  const result = useMemo(() => parseTrainingCodes(confirmed, kind, config), [confirmed, kind, config]);
  const confirmCodes = useCallback(() => {
    const parsed = parseTrainingCodes(codesText, kind, config);
    if ('error' in parsed) {
      setModalMsg({ text: parsed.error, kind: 'error' });
      return;
    }
    setConfirmed(codesText);
    setModalOpen(false);
    setModalMsg(undefined);
  }, [codesText, kind, config]);
  return {
    modalOpen, setModalOpen, codesText, setCodesText, modalMsg, setModalMsg, confirmCodes,
    newCodes: 'codes' in result ? result.codes : [],
    inputSummary: confirmed ? ('error' in result ? result.error : result.summary) : '',
  };
}
