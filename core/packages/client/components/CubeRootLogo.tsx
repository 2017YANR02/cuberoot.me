'use client';

// 品牌 logo + 主页链接,封装「主题 → 资源」「HomeLink 包裹」「alt/aria」三件事,
// 供 timer Solo 顶栏 / Battle middle-bar 等处复用,避免各处重复内联同一份 ternary.
// logo 跟随主题:dark 用白字版,light 用深字版(否则白 logo 落在浅底看不见).
import HomeLink from '@/components/HomeLink';
import { useEffectiveTheme } from '@/lib/theme';
import { tr } from '@/i18n/tr';
import type { ReactNode } from 'react';

type LogoProps = {
  className?: string;
  height?: number;
  variant?: 'lockup' | 'mark';
};

export function CubeRootLogoImage({
  className,
  variant = 'lockup',
  // 方形图含上下透明留白，32px 对应约 18px 可见图案。
  height = variant === 'lockup' ? 32 : 24,
}: LogoProps) {
  const isDark = useEffectiveTheme() === 'dark';
  const src = variant === 'mark'
    ? (isDark ? '/icons/CubeRoot-mark-dark.svg?v=r21' : '/icons/CubeRoot-mark.svg?v=r21')
    : (isDark ? '/icons/CubeRoot-dark.png?v=r21' : '/icons/CubeRoot.png?v=r21');
  return <img className={className} src={src} alt="" height={height} width={variant === 'lockup' ? height : undefined} />;
}

export default function CubeRootLogo({ className, height, variant, children }: LogoProps & { children?: ReactNode }) {
  return (
    <HomeLink className={className} aria-label={tr({ zh: '主页', en: 'Home'
    })}>
      <CubeRootLogoImage height={height} variant={variant} />
      {children}
    </HomeLink>
  );
}
