'use client';
import type { ComponentProps, RefObject } from 'react';
import dynamic from 'next/dynamic';
import { tr } from '@/i18n/tr';
import { saveBlob } from '@/lib/puzzle-image/image-export';
import { exportReconImages } from '@/lib/export-recon-image';
import { ReconNotationToolbar as SharedToolbar, ReconSourceText as SharedSourceText } from '@cuberoot/timer-ui/recon/notation-toolbar';
import './recon-notation-toolbar.css';

export type { NotationView } from '@cuberoot/timer-ui/recon/notation-toolbar';
const StageSolver = dynamic(() => import('@/components/StageSolver'), { ssr: false });

export function ReconNotationToolbar({ imageRef, imageName, ...props }: Omit<ComponentProps<typeof SharedToolbar>, 'tr' | 'downloadImage'> & {
  imageRef: RefObject<HTMLDivElement | null>; imageName: string;
}) {
  return <SharedToolbar {...props} tr={tr} downloadImage={async (style, font) => {
    if (!imageRef.current) throw new Error('Reconstruction image unavailable');
    const images = await exportReconImages(imageRef.current, style === 'both' ? ['black', 'white'] : [style], font);
    for (const { color, blob } of images) saveBlob(blob, `${imageName}-${color}${font === 'original' ? '' : '-roboto-condensed'}.png`);
  }} />;
}
export function ReconSourceText({ text }: { text: string }) {
  return <SharedSourceText text={text} label={tr({ zh: '复盘原文', en: 'Reconstruction source' })} />;
}
export function ReconStageSolver({ scramble, lang }: { scramble: string; lang: 'zh' | 'en' }) {
  return <StageSolver scramble={scramble} lang={lang} compact allowProgressiveReveal inlineSolutions />;
}
