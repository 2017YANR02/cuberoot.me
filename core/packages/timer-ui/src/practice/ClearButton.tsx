'use client';

import {
  ClearButton as SharedClearButton,
  type ClearButtonProps as SharedClearButtonProps,
} from '@cuberoot/timer-ui/clear-button';
import '@cuberoot/timer-ui/date-input.css';
import type { JSX } from 'react';

import { tr } from './messages';

interface ClearButtonProps extends Omit<SharedClearButtonProps, 'ariaLabel'> {
  isZh?: boolean;
  ariaLabel?: string;
}

export function ClearButton({
  ariaLabel,
  isZh: _isZh,
  ...props
}: ClearButtonProps): JSX.Element {
  return (
    <SharedClearButton
      {...props}
      ariaLabel={ariaLabel ?? tr({ zh: '清除', en: 'Clear' })}
    />
  );
}
