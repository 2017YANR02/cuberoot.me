'use client';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { useT } from '@/hooks/useT';
import { VideoImageTools as Tools } from '@cuberoot/timer-ui/video/image-tools';
export { INITIAL_VIDEO_TRANSFORM, videoImageTransformCss, type VideoImageTransform } from '@cuberoot/timer-ui/video/image-tools';

export function VideoImageTools(props: Omit<ComponentProps<typeof Tools>, 'labels'>) {
  const { t } = useTranslation();
  const translate = useT();
  return <Tools {...props} labels={{ flipV: t('frameCount.toolbar.flipV'), flipH: t('frameCount.toolbar.flipH'),
    rotate: t('frameCount.toolbar.rotate', { angle: props.transform.rotation }),
    crop: props.showCropLabels
      ? props.cropping ? translate('取消框选', 'Cancel selection') : translate('裁切画面', 'Crop frame')
      : t(props.cropping ? 'frameCount.toolbar.cropExit' : 'frameCount.toolbar.crop'),
    reset: translate('重置裁切', 'Reset crop') }} />;
}
