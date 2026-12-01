'use client';
import { DiagramPreview as SharedPreview } from '@cuberoot/timer-ui/recon/diagram-preview';
import { useLang } from '@/i18n/tr';
import type { ComponentProps } from 'react';
export function DiagramPreview(props: Omit<ComponentProps<typeof SharedPreview>, 'language'>) {
  return <SharedPreview {...props} language={useLang()} />;
}
