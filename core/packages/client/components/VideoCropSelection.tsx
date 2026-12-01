'use client';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { VideoCropSelection as Selection } from '@cuberoot/timer-ui/video/crop-selection';
export function VideoCropSelection(props: Omit<ComponentProps<typeof Selection>, 'hint'>) {
  const { t } = useTranslation();
  return <Selection {...props} hint={t('frameCount.video.cropHint')} />;
}
