import { Bluetooth, Box, Mic, Timer, type LucideIcon } from 'lucide-react';
import type { TimerDeviceKind } from '@cuberoot/shared/timer/device-contract';

/** UIKit's vector catalog is generated from these same React components. */
export const timerDeviceMenuIcons = {
  'smart-cube': Bluetooth,
  'smart-timer': Timer,
  stackmat: Mic,
  'fake-cube': Box,
} satisfies Record<TimerDeviceKind | 'fake-cube', LucideIcon>;

export const timerDeviceMenuIconSize = 15;
