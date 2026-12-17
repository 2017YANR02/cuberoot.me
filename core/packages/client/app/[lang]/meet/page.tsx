'use client';

import PageHeading from '@/components/PageHeading';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useQueryState } from 'nuqs';
import { LogIn } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { nextQuery, useAuthUser } from '@/lib/auth-store';
import { getVideoConfig, type VideoConfig } from '@/lib/video-room-api';
import { meetingCode } from './meetingCode';
import { GuestClock } from './MeetClock';
import { tr } from '@/i18n/tr';
import '@/components/video/video-call.css';
import './meet.css';

// Media, device capture and conference controls are only needed after sign-in.
const MeetClient = dynamic(() => import('./MeetClient'), {
  ssr: false,
  loading: () => <ClientLoadStatus />,
});

export default function MeetPage() {
  const user = useAuthUser();
  const pathname = usePathname();
  const [view] = useQueryState('view');
  const [roomParam, setRoomParam] = useQueryState('room', { history: 'push' });
  const urlCode = meetingCode(roomParam);
  const [mounted, setMounted] = useState(false);
  const [cfg, setCfg] = useState<VideoConfig | null>(null);
  useEffect(() => {
    setMounted(true);
    let dead = false;
    void getVideoConfig().then(value => { if (!dead) setCfg(value); });
    return () => { dead = true; };
  }, []);

  if (!mounted) return <ClientLoadStatus />;

  if (cfg && !cfg.enabled) {
    return (
      <main className="meet-page">
        <PageHeading titleClassName="meet-title">{tr({ zh: '会议', en: 'Meeting' })}</PageHeading>
        <p className="vc-err">{tr({ zh: '本站未启用视频', en: 'Video is not enabled on this site' })}</p>
      </main>
    );
  }

  // ── 未登录 ───────────────────────────────────────────────
  if (!user) {
    const target = urlCode ? pathname + '?room=' + urlCode
      : view && ['join', 'schedule', 'past'].includes(view) ? pathname + '?view=' + view : pathname;
    return (
      <main className="meet-page meet-lobby">
        <PageHeading titleClassName="meet-title">{tr({ zh: '会议', en: 'Meetings' })}</PageHeading>
        <section className="meet-start">
          <div className="meet-launch">
            {urlCode && <span className="meet-code"><span>{tr({ zh: '会议码', en: 'Code' })}</span>{urlCode}</span>}
            <p className="meet-sub">{urlCode
              ? tr({ zh: '登录后可在入会前检查麦克风和摄像头。', en: 'Sign in to check your mic and camera before joining.' })
              : tr({ zh: '登录后可发起、预约或加入视频会议。', en: 'Sign in to start, schedule or join a video meeting.' })}</p>
            <AppLink href={`/account${nextQuery(target)}`} className="meet-go" prefetch={false}>
              <LogIn size={18} />
              {tr({ zh: '登录后继续', en: 'Sign in to continue' })}
            </AppLink>
          </div>
          <GuestClock />
        </section>
      </main>
    );
  }

  return <MeetClient key={user.uid ?? user.wcaId} user={user} cfg={cfg}
    roomCode={urlCode} setRoomParam={setRoomParam} />;
}
