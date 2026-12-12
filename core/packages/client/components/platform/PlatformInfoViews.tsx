'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, CalendarDays, ExternalLink, Library, RefreshCw, Timer, Wifi, WifiOff } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { CubeRootLogoImage } from '@/components/CubeRootLogo';
import dynamic from 'next/dynamic';
import { useT } from '@/hooks/useT';
import { useAuthUser } from '@/lib/auth-store';
import { fillPlatformParams, PLATFORM_ROUTES } from '@/lib/platform-routes';
import type { PlatformRouteDefinition } from '@/lib/platform-types';
import { titleFor } from './PlatformRouteHelpers';
import { PlatformState } from './PlatformState';

const LoginForm = dynamic(() => import('@/components/AuthPanel').then(module => module.LoginForm),
  { loading: () => <PlatformState kind="loading" /> });
const AccountPanel = dynamic(() => import('@/components/AuthPanel').then(module => module.AccountPanel),
  { loading: () => <PlatformState kind="loading" /> });

export { PlatformOrganizationAdmission } from './PlatformInstructorAdmission';

export function PlatformAboutView() {
  const t = useT();
  const links = [
    { icon: BookOpen, href: '/platform/account/courses', title: t('我的学习', 'My learning'), detail: t('继续上次的课程', 'Continue your last course') },
    { icon: Timer, href: '/timer', title: t('计时器', 'Timer'), detail: t('记录每次练习的成绩', 'Track your practice times') },
    { icon: Library, href: '/alg', title: t('公式库', 'Algorithm library'), detail: t('查找和练习公式', 'Find and practise algorithms') },
    { icon: CalendarDays, href: '/platform/events', title: t('比赛与活动', 'Competitions and events'), detail: t('查看近期日程', 'See upcoming events') },
  ];
  return <div className="platform-about-view">
    <section className="platform-about-intro">
      <CubeRootLogoImage variant="mark" height={62} />
      <h2>{t('在魔方根学习', 'Learn with CubeRoot')}</h2>
      <p>{t('从入门复原到进阶竞速，课程、学习记录和订单都与魔方根账号同步。', 'From your first solve to advanced speedcubing, courses, learning records and orders stay connected to your CubeRoot account.')}</p>
      <AppLink className="platform-button platform-button-primary" href="/platform/courses" prefetch={false}>
        {t('浏览课程', 'Browse courses')}<ArrowRight aria-hidden />
      </AppLink>
    </section>
    <nav aria-label={t('学习与练习', 'Learning and practice')} className="platform-about-links">
      {links.map(({ href, icon: Icon, title, detail }) => <AppLink key={href} href={href} prefetch={false}>
        <Icon size={22} aria-hidden />
        <span><strong>{title}</strong><small>{detail}</small></span>
        <ArrowRight size={17} aria-hidden />
      </AppLink>)}
    </nav>
  </div>;
}

export function PlatformOfflineView() {
  const t = useT();
  const [online, setOnline] = useState<boolean | null>(null);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  const StatusIcon = online === false ? WifiOff : Wifi;
  return <div className="platform-connection-view">
    <section role="status" aria-live="polite">
      <StatusIcon size={34} data-online={online} aria-hidden />
      <h2>{online === null ? t('正在检测连接', 'Checking connection') : online ? t('当前已联网', 'You are online') : t('当前处于离线状态', 'You are offline')}</h2>
      <p>{t('查看课程、订单和同步学习进度需要联网。', 'A connection is required to view courses and orders and to sync learning progress.')}</p>
    </section>
    {online
      ? <AppLink className="platform-button platform-button-primary" href="/platform/account/courses" prefetch={false}>{t('我的学习', 'My learning')}<ArrowRight aria-hidden /></AppLink>
      : <button type="button" className="platform-button platform-button-primary" onClick={() => window.location.reload()}><RefreshCw aria-hidden />{t('重新连接', 'Reconnect')}</button>}
    <section className="platform-connection-tools">
      <p>{t('离线时可以尝试打开浏览器已缓存的工具。', 'While offline, you may still be able to open tools cached by this browser.')}</p>
      <div>
        <AppLink href="/timer" prefetch={false}><Timer size={17} aria-hidden />{t('打开计时器', 'Open timer')}</AppLink>
        <AppLink href="/alg" prefetch={false}><Library size={17} aria-hidden />{t('打开公式库', 'Open algorithms')}</AppLink>
      </div>
    </section>
  </div>;
}

export function PlatformAccountView({ loginOnly }: { loginOnly: boolean }) {
  const user = useAuthUser();
  const t = useT();
  if (!user || loginOnly) {
    return (
      <div className="platform-auth-view">
        <p>{t('使用现有魔方根账号即可学习，无需重复注册。', 'Use your existing CubeRoot account to start learning.')}</p>
        <LoginForm onDone={() => window.location.reload()} />
      </div>
    );
  }
  return <AccountPanel />;
}

export function PlatformCanonicalView({
  definition,
  params,
}: {
  definition: PlatformRouteDefinition;
  params: Record<string, string>;
}) {
  const t = useT();
  const href = fillPlatformParams(definition.canonicalHref ?? '/', params);
  const related = PLATFORM_ROUTES
    .filter((item) => item.area === definition.area && item.id !== definition.id)
    .filter((item) => !item.pattern.includes(':'))
    .slice(0, 4);
  return (
    <div className="platform-canonical">
      <div className="platform-canonical-status">
        <strong>{t('共享主站能力', 'Shared main-site capability')}</strong>
        <p>{t('账号、数据和权限均为同一套；此页提供 Platform 上下文，具体交互使用主站的唯一实现。', 'Account, data, and permissions are shared. This page provides Platform context while the interaction uses the main site’s single implementation.')}</p>
      </div>
      <AppLink href={href} className="platform-button platform-button-primary" prefetch={false}>
        {t(definition.canonicalLabel?.zh ?? '打开功能', definition.canonicalLabel?.en ?? 'Open feature')}
        <ExternalLink aria-hidden />
      </AppLink>
      {related.length ? (
        <section className="platform-related">
          <h2>{t('同一区域', 'In this area')}</h2>
          <div>
            {related.map((item) => (
              <AppLink key={item.id} href={`/platform${item.pattern ? `/${item.pattern}` : ''}`} prefetch={false}>
                {titleFor(t, item)}
              </AppLink>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
