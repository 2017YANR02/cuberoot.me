'use client';

// 共享比赛卡片 — 旗 + 比赛名 + 日期/城市 + 报名状态 pill + 项目图标。
// 首页「报名」tab(RegistrationComps)与 /wca/comp 卡片视图复用同一份视觉(registration_comps.css 的 .rc-* 类)。
// 纯展示组件:报名状态 pill 由调用方算好(各页里程碑口径不同)传进来,卡片本身不碰时间逻辑。
import { useMemo, type ReactNode } from 'react';
import { Users } from '@app-foundation/icons/lucide';
import Link from '@/components/AppLink';
import LazyVisible from '@/components/LazyVisible';
import PersonLink from '@/components/PersonLink';
import { WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { FollowStar } from '@/components/CompFollow';
import { compLinkProps } from '@/lib/comp-link';
import { localizeCompName } from '@/lib/comp-localize';
import { localizeCity } from '@/lib/city-localize';
import { toWcaEventId } from '@/lib/wca-events';
import { Flag } from '@/components/Flag';
import { CubingIcon } from '@/components/EventIcon';
import { formatDateRangeIso } from '@/lib/wca-date';
import { displayCuberName } from '@/lib/cuber-name-display';
import { personFlagIso2 } from '@/lib/country-flags';
import { tr } from '@/i18n/tr';
import './registration_comps.css';

const EVENT_RANK = new Map<string, number>(WCA_EVENT_ORDER.map((e, i) => [e, i]));

export interface CompCardComp {
  id: string;
  name: string;
  name_zh?: string | null;
  country: string;
  city?: string;
  city_zh?: string;
  start_date: string;
  end_date: string;
  events?: string[];
}

export type CompCardTone = 'open' | 'close' | 'urgent' | 'closed' | 'upcoming' | 'reopened';
export interface CompCardPill {
  when?: string;
  word: string;
  tone: CompCardTone;
}

/** 顶尖选手芯片(卡片底部「顶尖选手」区)。events 带 wr 标注用来给项目图标上色。 */
export interface CompCardCuberEvent { id: string; wr?: 'current' | 'former' | null }
export interface CompCardCuber { id: string; name: string; events?: CompCardCuberEvent[] }

/** 报名状态彩色胶囊 — 首页「报名」tab / 「公示」tab / 比赛卡片视图共用同一视觉。
 *  纯展示:状态由调用方算好({ when, word, tone })传入。 */
export function RegPill({ pill }: { pill: CompCardPill }) {
  return (
    <span className={`rc-pill rc-pill--${pill.tone}`}>
      {pill.when && <span className="rc-when">{pill.when}</span>}
      <span className="rc-action">{pill.word}</span>
    </span>
  );
}

export interface CompCardFollow {
  followed: boolean;
  onToggle: (id: string) => void;
  loggedIn?: boolean;
  onRequireLogin?: () => void;
}

function CardEvents({ events, rounds, defer }: {
  events: string[]; rounds?: Record<string, number> | null; defer: boolean;
}) {
  // Reserve each icon's actual flex slot so multi-line rows keep their height
  // at every grid width, even when jumping straight to the last competition.
  const icons = <EventIcons events={events} rounds={rounds} />;
  if (!defer) return <div className="rc-events">{icons}</div>;
  return (
    <LazyVisible className="rc-events" minHeight={0} placeholder={events.map(eid => (
      <span key={eid} className={rounds ? 'rc-event-slot rc-event-slot--rounds' : 'rc-event-slot'}
        role="img" aria-label={`event-${eid} ${rounds?.[eid] ?? ''}`.trim()} />
    ))}>
      {icons}
    </LazyVisible>
  );
}

function EventIcons({ events, rounds }: { events: string[]; rounds?: Record<string, number> | null }) {
  return events.map(eid => rounds ? (
    <span key={eid} className="rc-event-item">
      <CubingIcon icon={`event-${eid}`} className="rc-event" />
      <span className={`rc-event-rounds${rounds[eid] ? '' : ' rc-event-rounds--placeholder'}`}>{rounds[eid] || '—'}</span>
    </span>
  ) : (
    <CubingIcon key={eid} icon={`event-${eid}`} className="rc-event" />
  ));
}

export function CompCard({ comp, isZh, lang, pill, registrationTiming, dimmed, follow, competitorLimit, eventRounds, topCubers, compactDetails = false, showCountryFlag = true, deferEvents = false, children }: {
  comp: CompCardComp;
  isZh: boolean;
  lang: 'zh' | 'en';
  /** Homepage cards: shorten Chinese competition names and show only name/date. */
  compactDetails?: boolean;
  /** Keep links, text and follow controls available even when the icons are off screen. */
  deferEvents?: boolean;
  showCountryFlag?: boolean;
  /** 报名状态 pill(调用方按各自里程碑口径算好);null/缺省则不渲染 pill */
  pill?: CompCardPill | null;
  /** Registration view: status/time together, then date/location together. */
  registrationTiming?: { label: string; urgent?: boolean };
  /** 已截止 / 已取消等淡化样式 */
  dimmed?: boolean;
  /** 关注星(角标);缺省不渲染 */
  follow?: CompCardFollow | null;
  /** 报名人数上限(👥 N);缺省不渲染 */
  competitorLimit?: number | null;
  /** 各项目轮次数(项目 id → 轮次);传入(含空对象)即在每个项目图标下显示轮次,未知补「·」。缺省只显示图标。 */
  eventRounds?: Record<string, number> | null;
  /** 顶尖选手列表(项目 top_cubers);传入则在卡片底部渲染「顶尖选手 (N)」芯片区。person 链接是主卡链接的兄弟节点(非嵌套 a)。 */
  topCubers?: CompCardCuber[] | null;
  /** 额外区块(如单场弹窗的纪录列表),渲染在卡片内、主链接与顶尖选手之后(同样不嵌在主 a 里)。 */
  children?: ReactNode;
}) {
  const name = localizeCompName(comp.id, comp.name, isZh, { explicitNameZh: comp.name_zh ?? undefined, date: comp.start_date });
  const displayName = compactDetails && isZh && comp.country.toUpperCase() === 'CN' && !name.endsWith('联赛')
    ? name.replace(/(?:公开赛|赛)$/, '') : name;
  const city = !compactDetails && comp.city ? (isZh ? localizeCity(comp.city, true, comp.country) : comp.city) : '';
  const dateStr = formatDateRangeIso(comp.start_date, comp.end_date || comp.start_date).replace(/20\d\d-/g, '');
  const events = useMemo(
    () => [...new Set((comp.events ?? []).map(toWcaEventId).filter(Boolean))]
      .sort((a, b) => (EVENT_RANK.get(a) ?? 99) - (EVENT_RANK.get(b) ?? 99)),
    [comp.events],
  );

  return (
    <div className={`rc-card${dimmed ? ' is-closed' : ' af-glass-surface'}`}>
      {follow && (
        <FollowStar
          variant="corner"
          compId={comp.id}
          followed={follow.followed}
          onToggle={follow.onToggle}
          loggedIn={follow.loggedIn}
          onRequireLogin={follow.onRequireLogin}
        />
      )}
      <Link {...compLinkProps(comp.id, undefined, lang)} className="rc-main">
        <div className="rc-title">
          {showCountryFlag && <Flag iso2={comp.country} spanClassName="rc-flag" imgClassName="rc-flag-img" />}
          <span className="rc-name">{displayName}</span>
        </div>
        {registrationTiming && (
          <div className="rc-registration">
            {pill && <RegPill pill={pill} />}
            {registrationTiming.label && <span className={`rc-registration-time${registrationTiming.urgent ? ' is-urgent' : ''}`}>{registrationTiming.label}</span>}
          </div>
        )}
        <div className={registrationTiming ? 'rc-details rc-details--registration' : compactDetails ? 'rc-details rc-details--compact' : 'rc-details'}>
          <div className="rc-meta">
            {!registrationTiming && pill && <RegPill pill={pill} />}
            <span className="rc-date">{dateStr}</span>
          </div>
          {(city || !!competitorLimit) && <div className="rc-place">
            {city && <span>{city}</span>}
            {competitorLimit ? (
              <span className="rc-limit" title={tr({ zh: `报名上限 ${competitorLimit} 人`, en: `Competitor limit ${competitorLimit}` })}>
                <Users size={13} aria-hidden="true" />
                {competitorLimit}
              </span>
            ) : null}
          </div>}
        </div>
        {!compactDetails && events.length > 0 && (
          <CardEvents events={events} rounds={eventRounds} defer={deferEvents} />
        )}
      </Link>
      {topCubers && topCubers.length > 0 && (
        <div className="rc-cubers">
          <div className="rc-cubers-title">{tr({ zh: `顶尖选手 (${topCubers.length})`, en: `Top cubers (${topCubers.length})` })}</div>
          <div className="rc-cuber-list">
            {topCubers.map((c) => (
              <PersonLink key={c.id} wcaId={c.id} className="rc-cuber-tag">
                <Flag iso2={personFlagIso2(c.id)} spanClassName="rc-cuber-flag" imgClassName="rc-cuber-flag-img" />
                <span>{displayCuberName(c.name, isZh)}</span>
                {c.events && c.events.length > 0 && (
                  <span className="rc-cuber-events">
                    {c.events.map((evt) => {
                      const wrClass = evt.wr === 'current' ? ' wr-current' : evt.wr === 'former' ? ' wr-former' : '';
                      return <CubingIcon key={evt.id} icon={`event-${toWcaEventId(evt.id)}`} className={wrClass.trim() || undefined} />;
                    })}
                  </span>
                )}
              </PersonLink>
            ))}
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
