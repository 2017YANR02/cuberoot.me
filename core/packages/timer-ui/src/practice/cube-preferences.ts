import { useCallback, useEffect, useState } from 'react';
import { practiceStorage, persistItem } from './services';

export type TrainerCubePracticeMode = 'virtual' | 'manual';
export type TrainerCubeView = 'timer' | 'none' | '3d' | 'qcube' | 'qlast' | 'q2look';
const VIEW_KEY = 'trainer:smart-cube-view';
const PRACTICE_KEY = 'trainer:smart-cube-practice';

export function useCubePreferences() {
  const [practiceMode, setMode] = useState<TrainerCubePracticeMode>('manual');
  const [practiceLoaded, setPracticeLoaded] = useState(false);
  const [view, setViewState] = useState<TrainerCubeView>('timer');
  useEffect(() => {
    try {
      if (practiceStorage.getItem(PRACTICE_KEY) === 'virtual') setMode('virtual');
      const saved = practiceStorage.getItem(VIEW_KEY);
      if (saved === 'none' || saved === '3d' || saved === 'qcube'
        || saved === 'qlast' || saved === 'q2look') setViewState(saved);
    } catch { /* Restricted storage. */ }
    setPracticeLoaded(true);
  }, []);
  const setView = useCallback((next: TrainerCubeView) => {
    setViewState(next);
    persistItem(VIEW_KEY, next);
  }, []);
  const setPracticeMode = useCallback((next: TrainerCubePracticeMode) => {
    setMode(next);
    persistItem(PRACTICE_KEY, next);
  }, []);
  return { practiceMode, setPracticeMode, practiceLoaded, view, setView };
}
