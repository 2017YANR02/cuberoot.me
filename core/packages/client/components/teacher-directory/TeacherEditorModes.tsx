'use client';

import { useEffect, useState, type ReactNode } from 'react';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { useOwnerKey } from '@/lib/auth-store';
import { persistItem } from '@/lib/safe-storage';

import type { TeacherProfileDisplayMode } from '@cuberoot/shared/platform';

export type TeacherEditorMode = TeacherProfileDisplayMode;

export function TeacherEditorModes({ savedMode, children }: {
  savedMode?: TeacherEditorMode;
  children: (mode: TeacherEditorMode, showCanvas: () => void, control: ReactNode) => ReactNode;
}) {
  const t = useT();
  const owner = useOwnerKey();
  const key = `teacher-profile.editor-mode.${owner || 'guest'}`;
  const [preference, setPreference] = useState<{ key: string; mode: TeacherEditorMode }>();
  useEffect(() => {
    let mode: TeacherEditorMode = savedMode ?? 'canvas';
    if (!savedMode) {
      try { if (localStorage.getItem(key) === 'classic') mode = 'classic'; } catch { /* storage unavailable */ }
    }
    setPreference(current => current?.key === key ? current : { key, mode });
  }, [key, savedMode]);
  const mode = preference?.key === key ? preference.mode : savedMode ?? 'canvas';
  const choose = (next: TeacherEditorMode) => {
    setPreference({ key, mode: next });
    persistItem(key, next);
  };
  const control = <LiquidGlassChips ariaLabel={t('编辑方式', 'Editing mode')} value={mode} onChange={choose}
    items={[{ value: 'canvas', label: t('画布编辑', 'Canvas editor') }, { value: 'classic', label: t('经典表单', 'Classic form') }]} />;
  return children(mode, () => choose('canvas'), control);
}
