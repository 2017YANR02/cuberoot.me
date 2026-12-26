'use client';

import { useEffect, useState } from 'react';
import { useLang } from '@/i18n/tr';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';

export function meetingZoneLabel(zone: string) {
  return zone.replaceAll('_', ' ');
}

// Use the same local time as the agenda, including when a sleeping tab resumes.
export function useMeetingTime() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      const time = Date.now();
      setNow(time);
      timer = setTimeout(tick, 60_000 - time % 60_000);
    };
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', tick); };
  }, []);
  return now;
}

export function GuestClock() {
  const now = useMeetingTime();
  return <MeetClock now={now} />;
}

export default function MeetClock({ now }: { now: number }) {
  const lang = useLang();
  const date = new Date(now);
  const locale = lang === 'zh' ? 'zh-CN' : 'en';
  return <div className="meet-clock">
    <svg viewBox="0 0 440 180" preserveAspectRatio="none" aria-hidden="true">
      <path opacity=".17" d="M0 159 78 139 122 148 239 105 274 112 316 84 341 92 406 55 440 67V180H0Z" />
      <path opacity=".34" d="M0 162 83 151 119 160 184 139 224 149 289 109 315 114 387 83 410 91 440 70V180H0Z" />
      <path opacity=".52" d="M0 165 54 155 118 165 199 154 228 160 300 129 326 136 368 108 395 111 440 86V180H0Z" />
      <path d="M0 167 78 174 207 161 250 167 317 149 341 153 440 113V180H0Z" />
    </svg>
    {now > 0 && <time dateTime={date.toISOString()}>
      <strong>{date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}</strong>
      <span>{toLocalIsoDate(date)}　{date.toLocaleString(locale, { weekday: 'short' })}</span>
    </time>}
  </div>;
}
