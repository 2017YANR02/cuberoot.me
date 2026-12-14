'use client';

import {
  ArrowUpRight, CalendarDays, CheckCircle2, ChevronDown, CircleAlert, Clock3, Flag, Info,
  MapPin, Moon, Navigation, PlaneTakeoff, TrainFront,
} from '@app-foundation/icons/lucide';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { RAILWAY_APP_FRAGMENT, RAILWAY_SEARCH_URL } from '@cuberoot/shared/mobile-embed';
import { isAssistantSourceHref, type AssistantSource, type CompetitionRailQuery, type CompetitionTrip, type CompetitionTripTrain } from '@cuberoot/shared/site-assistant';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { localizeCompName } from '@/lib/comp-localize';
import { isInstalledWebsiteSurface } from '@/lib/installed-content';
import { formatDateRangeIso } from '@/lib/wca-date';
import './competition-trip.css';

const hm = (stamp: string) => stamp.slice(11, 16);
const md = (stamp: string) => stamp.slice(5, 10);
const day = (stamp: string) => stamp.slice(0, 10);
const at = (stamp: string, date: string) => day(stamp) === date ? hm(stamp) : md(stamp) + ' ' + hm(stamp);

function railwaySearch(query?: CompetitionRailQuery) {
  if (!query || !isValidIsoDate(query.date)) return RAILWAY_SEARCH_URL;
  // The official form uses decodeURI, so the comma separators must stay literal.
  const station = (name: string, code?: string) => code && /^[A-Z]{3}$/.test(code) && /^\p{Script=Han}+$/u.test(name)
    ? encodeURIComponent(name) + ',' + code : '';
  const from = station(query.from, query.fromCode);
  const to = station(query.to, query.toCode);
  const params = ['linktypeid=dc', from && 'fs=' + from, to && 'ts=' + to, 'date=' + query.date,
    'flag=N,N,' + (from && to ? 'Y' : 'N')];
  return RAILWAY_SEARCH_URL + '?' + params.filter(Boolean).join('&');
}

function RailwayLinks({ query, back }: { query?: CompetitionRailQuery; back: boolean }) {
  const t = useT();
  const search = railwaySearch(query);
  const native = isInstalledWebsiteSurface() && (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  const label = back ? t('返程', 'Return') : t('去程', 'Outbound');
  return <div className="ct-rail-links">
    <a href={search} target="_blank" rel="noopener noreferrer">
      <span className="sr-only">{label} </span>{native ? t('网页查票', 'Check online') : t('12306 查票', 'Check 12306')}<ArrowUpRight size={14} aria-hidden="true"/>
    </a>
    {native && <a href={search + RAILWAY_APP_FRAGMENT} target="_blank" rel="noopener noreferrer">
      {t('打开 12306 App', 'Open 12306 app')}<ArrowUpRight size={14} aria-hidden="true"/>
    </a>}
  </div>;
}

function Leg({ rail, back, date, href }: {
  rail: NonNullable<CompetitionTrip['rail']>; back: boolean; date: string; href?: string;
}) {
  const t = useT();
  const train = back ? rail.inbound : rail.outbound;
  const query = back ? rail.inboundQuery : rail.outboundQuery;
  const departure = train?.departure ?? query?.date;
  const cutoff = back ? rail.departAfter : rail.arriveBy;
  const threshold = cutoff && (back
    ? t(`${at(cutoff, date)} 后发车`, `Depart after ${at(cutoff, date)}`)
    : t(`${at(cutoff, date)} 前到站`, `Arrive by ${at(cutoff, date)}`));
  const margin = train?.marginMinutes;
  const risk = margin == null ? 'unknown' : margin < 0 ? 'miss' : margin < 15 ? 'tight' : 'ok';
  const status = margin == null ? '' : margin < 0 ? t(`差 ${-margin} 分钟`, `${-margin} min short`)
    : margin < 15 ? t(`仅余 ${margin} 分钟`, `Only ${margin} min`) : t(`余 ${margin} 分钟`, `${margin} min spare`);
  const missed = risk === 'miss';
  const icon = risk === 'ok' ? <CheckCircle2/> : risk === 'unknown' ? <Info/> : <CircleAlert/>;
  const arrival = rail.venueArrival;
  const outside = rail.outboundStatus === 'outside_window';
  const unavailable = back ? rail.inboundUnavailable : rail.outboundStatus === 'unavailable';
  const trainLabel = train && <>{train.code}{href && <ArrowUpRight size={13} aria-hidden="true"/>}</>;
  return <section className="ct-leg" data-risk={risk}>
    <div className="ct-leg-top">
      <span className="ct-direction"><TrainFront size={15} aria-hidden="true"/>{back ? t('返程', 'Return') : t('去程', 'Outbound')}</span>
      {departure && <span className="ct-train-date">{md(departure)}</span>}
      {train && (href ? <a className="ct-code" href={href} target="_blank" rel="noopener noreferrer">{trainLabel}</a>
        : <span className="ct-code">{trainLabel}</span>)}
    </div>
    {train ? <>
      <TrainTimes train={train}/>
      <div className="ct-fare">
        {train.sleeper && <span><Moon size={13} aria-hidden="true"/>{t('有卧铺席别', 'Sleeper service')}</span>}
        {train.fare && <span>{t('票价', 'From')} <b>{train.fare}</b>{t('起', '')}</span>}
      </div>
      <div className="ct-verdict">
        <div><span aria-hidden="true">{icon}</span><strong>{missed ? t('不建议赶', 'Too tight') : !back && arrival
          ? t(`${at(arrival,date)} 到场`, `At venue ${at(arrival,date)}`) : threshold || t('核对接驳时间', 'Check transfer')}</strong>
          {!!status && <span>{status}</span>}</div>
        {missed && threshold && <p>{t(`建议 ${threshold}，或次日返程。`, `${threshold} or return the next day.`)}</p>}
        {!back && risk === 'tight' && <p>{t('接驳时间紧，提前一晚到更稳妥。', 'Little room for delays. Consider arriving the night before.')}</p>}
      </div>
    </> : <div className="ct-no-train">
      <b>{threshold || (query ? query.from + ' → ' + query.to : rail.hub)}</b>
      <p>{outside && !back ? t('尚未进入近期时刻表范围。', 'Check schedules closer to the date.')
        : unavailable ? t('暂时读不到时刻表，请核对 12306。', 'Timetable unavailable. Check 12306.')
        : back ? t('未核实到合适的直达车，可考虑次日返程。', 'No suitable direct return verified. Consider the next day.')
        : t('未核实到合适的直达车，建议查前一天抵达的方案。', 'No suitable direct train verified. Check options arriving the previous day.')}</p>
    </div>}
    <RailwayLinks query={query} back={back}/>
  </section>;
}

function TrainTimes({ train }: { train: CompetitionTripTrain }) {
  const t = useT();
  const hours = Math.floor(train.durationMinutes / 60), minutes = train.durationMinutes % 60;
  const duration = [hours && t(`${hours}时`, `${hours}h`), minutes && t(`${minutes}分`, `${minutes}m`)].filter(Boolean).join(' ');
  const days = Math.round((Date.parse(day(train.arrival)) - Date.parse(day(train.departure))) / 86400000);
  return <div className="ct-train">
    <div><time dateTime={train.departure.replace(' ', 'T')+'+08:00'}>{hm(train.departure)}</time><span>{train.from}</span></div>
    <div className="ct-journey"><span>{duration}</span><i aria-hidden="true"/></div>
    <div><time dateTime={train.arrival.replace(' ', 'T')+'+08:00'}>{hm(train.arrival)}
      {days > 0 && <sup aria-label={t(`${days} 天后`, days === 1 ? 'Next day' : `${days} days later`)}>+{days}</sup>}</time><span>{train.to}</span></div>
  </div>;
}

function Directions({ text }: { text: string }) {
  const steps = text.replace(/^[▶▸\s]+/, '').split(/\s*(?:→|⇒)\s*/).map(s => s.trim()).filter(Boolean);
  return <ol className="ct-steps">{steps.map((step, i) => <li key={i}>{step}</li>)}</ol>;
}

export type TripPreview = Pick<CompetitionTrip, 'name' | 'destination' | 'startDate' | 'endDate'>;

export function TripHeader({ trip, name, pending }: {
  trip: TripPreview & Pick<CompetitionTrip, 'origin' | 'schedule'>; name: string; pending?: boolean;
}) {
  const t = useT();
  const date = formatDateRangeIso(trip.startDate, trip.endDate);
  const { schedule } = trip;
  return <div className="ct-head">
    <div className="ct-meta"><span>{name}</span><span><CalendarDays size={14} aria-hidden="true"/>{date}</span></div>
    <div className="ct-cities">
      <strong>{trip.origin}</strong>
      {trip.origin !== trip.destination && <><span className="ct-path" aria-hidden="true"><i/><Navigation size={21} strokeWidth={1.8}/><i/></span>
        <span className="sr-only">{t('到', 'to')}</span><strong>{trip.destination}</strong></>}
    </div>
    {schedule ? <div className="ct-goals">
      <span><Flag size={15}/>{t('目标到场','Arrive by')} <b>{at(schedule.arriveBy,trip.startDate)}</b></span>
      <span><Clock3 size={15}/>{t('预计离场','Leave at')} <b>{at(schedule.leaveAt,trip.endDate)}</b></span>
    </div> : !pending && <p>{t('赛程尚未核实，请确认签到和离场时间。', 'Check the start and finish times before booking.')}</p>}
  </div>;
}

export function CompetitionTripCard({ trip, sources }: { trip: CompetitionTrip; sources: AssistantSource[] }) {
  const t = useT();
  const lang = useLang();
  const { rail, airport, schedule } = trip;
  const name = localizeCompName(trip.id, trip.name, lang === 'zh', { explicitNameZh: trip.nameZh, date: trip.startDate });
  const links = sources.filter(s => s.read && isAssistantSourceHref(s.href));
  const source = (id: string) => links.find(s => s.id === id)?.href;
  const local = trip.origin === trip.destination;
  const connecting = rail?.transfer;
  const venue = trip.address;
  const checked = rail?.checkedAt ? new Date(rail.checkedAt + 8 * 3600_000) : undefined;
  const beijing = checked && Number.isFinite(checked.getTime()) ? checked.toISOString().slice(0, 16) : '';
  const readAt = beijing.slice(5).replace('T', ' ');
  return <article className="ct-trip" aria-label={t('路线', 'Routes')}>
    <TripHeader trip={trip} name={name}/>
    {beijing && <p className="ct-note ct-read-time">
      <span>{t('去哪儿时刻表', 'Qunar timetable')}</span>{' '}
      <time dateTime={beijing + '+08:00'}>
        {t(`北京时间 ${readAt} 读取`, `Retrieved ${readAt} (China time)`)}
      </time>
    </p>}
    {rail && trip.origin !== rail.hub && <div className="ct-legs">
      <Leg rail={rail} back={false} date={trip.startDate} href={source('trip:out')}/>
      <Leg rail={rail} back date={trip.endDate} href={source('trip:in')}/>
    </div>}
    <div className="ct-options">
      {airport && <details className="ct-option">
        <summary>
          <span className="ct-symbol ct-air"><PlaneTakeoff size={20}/></span>
          <span><b>{airport.name}</b><small>{airport.mins ? t(`接驳约 ${airport.mins} 分钟`, `~${airport.mins} min transfer`) : t('接驳时间待确认','Check transfer time')}</small></span>
          {airport.departAfter && <strong>{t('返程 ', 'Return ')}{at(airport.departAfter, trip.endDate)}{t(' 后起飞', ' or later')}</strong>}
          <ChevronDown size={16}/>
        </summary>
        <div className="ct-content">
          <p>{t('去程优先查前一天抵达的航班。返程预留 2 小时办理登机。', 'Look for arrivals the previous day. Allow two hours at the airport.')}</p>
          {airport.via && <Directions text={airport.via}/>}
        </div>
      </details>}
      {!local && !airport && trip.mode !== 'rail' && <p className="ct-note">{t('机场接驳尚未核实，暂不推荐航班时段。','Airport transfer unverified. No flight window available.')}</p>}
      <details className="ct-option" open={local || !!rail && trip.origin === rail.hub}>
        <summary>
          <span className="ct-symbol"><MapPin size={20}/></span>
          <span><b>{connecting ? t(`${connecting.name} → 赛场`, `${connecting.name} → venue`) : t('赛场位置','Venue')}</b>
            {venue && <small className="ct-address">{venue}</small>}</span>
          {connecting?.mins && <strong>{t(`约 ${connecting.mins} 分钟`, `~${connecting.mins} min`)}</strong>}
          <ChevronDown size={16}/>
        </summary>
        <div className="ct-content">
          {(trip.localDirections || connecting?.via) && <Directions text={trip.localDirections || connecting?.via || ''}/>}
          {local && !trip.localDirections && <p>{t('请按目标到场时间安排市内交通。','Plan local transport to arrive before check-in.')}</p>}
          {rail && !connecting?.mins && <p>{t('接驳用时尚未核实，请自行预留时间。','Transfer duration unavailable. Allow extra time.')}</p>}
        </div>
      </details>
      <details className="ct-option ct-basis">
        <summary><span>{t('时间依据与来源', 'Timing & sources')}</span><ChevronDown size={15}/></summary>
        <div className="ct-content">
          {schedule && <p>{t('北京时间。首项日程前 30 分钟到场，', 'China time. Arrive 30 min before the first activity. ')}
            {schedule.finish === 'event' ? t('所选项目决赛结束 10 分钟后离场。','Leave 10 min after your event final.')
              : schedule.finish === 'fallback' ? t('未核实决赛时间，按全天日程结束后 10 分钟离场。', 'Final unconfirmed. Leave 10 min after the full schedule.')
              : t('全天日程结束后 10 分钟离场。','Leave 10 min after the full schedule.')}</p>}
          {rail?.arriveBy && rail.departAfter && <p>{t(`最晚 ${at(rail.arriveBy,trip.startDate)} 到站，返程选 ${at(rail.departAfter,trip.endDate)} 后发车。去程预留出站 10 分钟，返程预留进站 30 分钟。接驳按去程用时估算。`, `Arrive at the station by ${at(rail.arriveBy,trip.startDate)} and return after ${at(rail.departAfter,trip.endDate)}. Allow 10 min to exit and 30 min to board. Return transfer time is estimated.`)}</p>}
          <div className="ct-links">{links.map(link => <a key={link.id} target="_blank" rel="noopener noreferrer" href={link.href}>
            {link.id === 'comp:' + trip.id ? name : link.title}<ArrowUpRight size={13}/></a>)}</div>
        </div>
      </details>
    </div>
    {!local && (rail || airport) && <p className="ct-note">
      {(rail?.outbound?.fare || rail?.inbound?.fare) && t('起价不代表卧铺票价。', 'Starting fares may exclude sleepers. ')}
      {rail && t('临时变更和余票请查 12306。', 'Check 12306 for schedule changes and availability. ')}
      {airport && t('未查询实时航班。','Live flights have not been checked.')}
    </p>}
  </article>;
}
