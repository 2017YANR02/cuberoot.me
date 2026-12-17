'use client';

import { useMemo } from 'react';
import { applyScramble } from '@cuberoot/shared/timer/reconstruct/state';
import { tr } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { CUBE_COLOR_NAMES, CUBE_FILL } from '@/lib/cube-colors';

export default function Grip({ setup }: { setup: string }) {
  const t = useT();
  const { D, F } = useMemo(() => applyScramble(3, setup), [setup]);
  const down = tr(CUBE_COLOR_NAMES[D[4]]);
  const front = tr(CUBE_COLOR_NAMES[F[4]]);
  return <div className="sc-grip">
    <span><i style={{ backgroundColor: CUBE_FILL[D[4]] }} />{t(down + '底', down + ' down')}</span>
    <span><i style={{ backgroundColor: CUBE_FILL[F[4]] }} />{t(front + '前', front + ' front')}</span>
  </div>;
}

export function MoveLegend() {
  const t = useT();
  return <p className="sc-legend">{t(
    "R 右、U 顶、F 前、L 左、D 底、B 后。正对那一面看，单个字母顺时针转 90 度，带 ' 逆时针转，带 2 转半圈。小写 r 带右边两层。",
    "R right, U top, F front, L left, D bottom, B back. Face that side. One letter turns 90° clockwise, ' means counterclockwise, 2 means halfway and r moves both right layers.",
  )}</p>;
}
