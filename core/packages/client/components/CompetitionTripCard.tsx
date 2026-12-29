'use client';

import {
  ArrowRight, ArrowUpRight, MapPin, PlaneTakeoff, RefreshCw, TrainFront,
} from '@app-foundation/icons/lucide';
import { useEffect, useState, type ReactNode } from 'react';
import { CompetitionTripLoader } from './CompetitionTripLoader';
import { CompactSelect } from './CompactSelect';
import { Tooltip } from './Tooltip';
import { InfoTooltip } from './InfoTooltip/InfoTooltip';
import LiquidGlassChips from './LiquidGlassChips';
import MoreToggle, { MoreTogglePanel } from './MoreToggle';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { RAILWAY_APP_FRAGMENT, RAILWAY_SEARCH_URL } from '@cuberoot/shared/mobile-embed';
import {
  isAssistantSourceHref, type AssistantSource, type CompetitionRailQuery, type CompetitionTransfer,
  type CompetitionTrip, type FlightLeg, type FlightTimetable, type TripFlight, type CompetitionTripPlanKind, type CompetitionTripTrain, type TripTimes,
} from '@cuberoot/shared/site-assistant';
import { useT } from '@/hooks/useT';
import { T, useLang } from '@/i18n/tr';
import { localizeCompName } from '@/lib/comp-localize';
import { isInstalledWebsiteSurface } from '@/lib/installed-content';
import { loadFlights, planFlights } from '@/lib/competition-trip';
import { formatDateRangeIso } from '@/lib/wca-date';
import './competition-trip.css';

const hm = (stamp: string) => stamp.slice(11, 16);
const md = (stamp: string) => stamp.slice(5, 10);
const day = (stamp: string) => stamp.slice(0, 10);
const at = (stamp: string, date: string) => day(stamp) === date ? hm(stamp) : md(stamp) + ' ' + hm(stamp);
const trainKey = (train: CompetitionTripTrain) => `${train.code}|${train.departure}|${train.from}|${train.to}`;
const fareNumber = (fare?: string) => {
  const m = fare?.match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : Infinity;
};
const nextIsoDate = (iso: string) => {
  const ms = Date.parse(iso + 'T00:00:00Z');
  return Number.isFinite(ms) ? new Date(ms + 86_400_000).toISOString().slice(0, 10) : iso;
};
const minutesOfDay = (stamp: string) => Number(stamp.slice(11, 13)) * 60 + Number(stamp.slice(14, 16));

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

function queryForTrain(base: CompetitionRailQuery | undefined, train: CompetitionTripTrain | undefined): CompetitionRailQuery | undefined {
  if (!train) return base;
  const date = day(train.departure);
  if (base && base.from === train.from && base.to === train.to && base.date === date) return base;
  return {
    from: train.from,
    to: train.to,
    fromCode: base && base.from === train.from ? base.fromCode : undefined,
    toCode: base && base.to === train.to ? base.toCode : undefined,
    date,
  };
}

function RailwayLinks({ query, back, nextDayDate }: { query?: CompetitionRailQuery; back: boolean; nextDayDate?: string }) {
  const t = useT();
  const search = railwaySearch(query);
  const nextSearch = nextDayDate && query ? railwaySearch({ ...query, date: nextDayDate }) : undefined;
  const native = isInstalledWebsiteSurface() && (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  const label = back ? t('返程', 'Return') : t('去程', 'Outbound');
  return <div className="ct-rail-links">
    <a href={search} target="_blank" rel="noopener noreferrer">
      <span className="sr-only">{label} </span>{native ? t('12306 网页版', '12306 web') : '12306'}<ArrowUpRight size={14} aria-hidden="true"/>
    </a>
    {nextSearch && <a href={nextSearch} target="_blank" rel="noopener noreferrer">
      {t('查次日返程', 'Check next day')}<ArrowUpRight size={14} aria-hidden="true"/>
    </a>}
    {native && <a href={search + RAILWAY_APP_FRAGMENT} target="_blank" rel="noopener noreferrer">
      {t('打开 12306 App', 'Open 12306 app')}<ArrowUpRight size={14} aria-hidden="true"/>
    </a>}
  </div>;
}

const seatNames: Record<string, string> = {
  二等座: 'Second class', 一等座: 'First class', 商务座: 'Business', 特等座: 'Premium',
  硬座: 'Hard seat', 软座: 'Soft seat', 无座: 'Standing', 动卧: 'Sleeper',
  二等卧: 'Second class sleeper', 一等卧: 'First class sleeper', 硬卧: 'Hard sleeper', 软卧: 'Soft sleeper',
};
function seatStockState(name: string, stock: string, available: boolean) {
  if (!available) return 'muted';
  if (name === '无座') return 'standing';
  if (/^[1-3]张$/.test(stock)) return 'low';
  return 'available';
}

function SeatStock({ train }: { train: CompetitionTripTrain }) {
  const t = useT();
  if (!train.seats?.length) return <p className="ct-stock-note">{t('余票待核实', 'Availability unknown')}</p>;
  return <div className="ct-stock">
    {train.seats.map(({ name, stock, available }) => <span key={name}>
      {t(name, seatNames[name] ?? name)} <b data-available={available && name !== '无座'} data-stock={seatStockState(name, stock, available)}>
        {t(stock, stock.endsWith('张') ? stock.slice(0, -1) + ' left' : available ? 'Available'
          : stock === '候补' ? 'Waitlist' : stock === '抢票' ? 'Request only' : 'Sold out')}
      </b>
    </span>)}
  </div>;
}

function formatMargin(minutes: number, t: ReturnType<typeof useT>) {
  const total = Math.abs(minutes);
  if (total <= 60) return t(`${total} 分钟`, `${total} min`);
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? t(`${hours} 小时 ${rest} 分钟`, `${hours}h ${rest}m`) : t(`${hours} 小时`, `${hours}h`);
}

type TrainSort = 'recommended' | 'earliest' | 'latest' | 'cheapest' | 'fastest';

function formatDuration(minutes: number, t: ReturnType<typeof useT>) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && t(`${hours}时`, `${hours}h`), rest && t(`${rest}分`, `${rest}m`)].filter(Boolean).join(' ');
}

function stockBadge(train: CompetitionTripTrain, t: ReturnType<typeof useT>) {
  if (!train.seats?.length) return null;
  const seated = train.seats.find(s => s.available && s.name !== '无座');
  if (seated) {
    const low = /^[1-3]张$/.test(seated.stock);
    return {
      text: low ? t(`余 ${seated.stock}`, `${seated.stock.slice(0, -1)} left`) : t('有票', 'Available'),
      state: low ? 'low' : 'available',
    };
  }
  const standing = train.seats.find(s => s.available);
  if (standing) return { text: t('仅无座', 'Standing'), state: 'standing' };
  return { text: t('候补', 'Waitlist'), state: 'muted' };
}

function TrainPicker({ options, current, back, hidePlanTag, onSelect }: {
  options: CompetitionTripTrain[];
  current?: CompetitionTripTrain;
  back: boolean;
  hidePlanTag?: boolean;
  onSelect: (train: CompetitionTripTrain) => void;
}) {
  const t = useT();
  const [sort, setSort] = useState<TrainSort>('recommended');
  const [station, setStation] = useState('');
  const stations = [...new Set(options.map(item => item.from))];
  const filtered = station ? options.filter(item => item.from === station) : options;
  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'earliest') return a.departure.localeCompare(b.departure);
    if (sort === 'latest') return b.departure.localeCompare(a.departure);
    if (sort === 'cheapest') return fareNumber(a.fare) - fareNumber(b.fare) || a.durationMinutes - b.durationMinutes;
    if (sort === 'fastest') return (a.durationMinutes + (a.transfer?.mins ?? 0)) - (b.durationMinutes + (b.transfer?.mins ?? 0));
    return 0;
  });
  const sortItems = [
    { value: 'recommended' as const, label: t('推荐排序', 'Recommended') },
    { value: 'earliest' as const, label: t('发车最早', 'Earliest') },
    { value: 'latest' as const, label: t('发车最晚', 'Latest') },
    { value: 'cheapest' as const, label: t('价格最低', 'Lowest fare') },
    { value: 'fastest' as const, label: t('总耗时最短', 'Fastest total') },
  ];
  const sortLabel = sortItems.find(item => item.value === sort)?.label ?? sortItems[0].label;
  const stationItems = [
    { value: '', label: t('全部出发站', 'All stations') },
    ...stations.map(name => ({ value: name, label: name })),
  ];
  const stationLabel = station || t('全部出发站', 'All stations');
  const selectedKey = current ? trainKey(current) : '';
  return <div className="ct-picker">
    <div className="ct-picker-controls">
      <CompactSelect
        className="ct-picker-select"
        triggerClassName="ct-picker-trigger"
        popupClassName="ct-picker-popup"
        ariaLabel={t('排序方式', 'Sort trains')}
        label={sortLabel}
        value={sort}
        items={sortItems}
        onChange={setSort}
        showArrow
        keyboardListNavigation
      />
      {stations.length > 1 && <CompactSelect
        className="ct-picker-select"
        triggerClassName="ct-picker-trigger"
        popupClassName="ct-picker-popup"
        ariaLabel={t('出发站', 'Departure station')}
        label={stationLabel}
        value={station}
        items={stationItems}
        onChange={setStation}
        showArrow
        keyboardListNavigation
      />}
    </div>
    <div className="ct-pick-list" role="listbox" aria-label={back ? t('可选返程车次', 'Return train options') : t('可选去程车次', 'Outbound train options')}>
      {sorted.map(option => {
        const key = trainKey(option);
        const active = key === selectedKey;
        const days = Math.round((Date.parse(day(option.arrival)) - Date.parse(day(option.departure))) / 86400000);
        const stock = stockBadge(option, t);
        const isNightBefore = !back && option.plan === 'night_before';
        const marginText = isNightBefore
          ? (hidePlanTag ? '' : t('提前一晚', 'Night before'))
          : option.marginMinutes == null ? ''
          : option.marginMinutes < 0 ? t(`差 ${formatMargin(option.marginMinutes, t)}`, `${formatMargin(option.marginMinutes, t)} short`)
          : option.marginMinutes < 15 ? t(`仅余 ${formatMargin(option.marginMinutes, t)}`, `Only ${formatMargin(option.marginMinutes, t)}`)
          : t(`余 ${formatMargin(option.marginMinutes, t)}`, `${formatMargin(option.marginMinutes, t)} spare`);
        return <button data-ct-button key={key} type="button" role="option" aria-selected={active}
          className="ct-pick-row" data-selected={active || undefined} onClick={() => onSelect(option)}>
          <div className="ct-pick-main">
            <strong>{option.code}</strong>
            <span className="ct-pick-clock">
              {hm(option.departure)} → {hm(option.arrival)}{days > 0 && <sup>+{days}</sup>}
            </span>
            {option.fare && <span className="ct-pick-fare">{option.fare}</span>}
          </div>
          <div className="ct-pick-sub">
            <span>{option.from} → {option.to}</span>
            <span>{formatDuration(option.durationMinutes, t)}</span>
            {stock && <b data-stock={stock.state}>{stock.text}</b>}
            {marginText && <span className="ct-pick-margin" data-tight={!isNightBefore && option.marginMinutes != null && option.marginMinutes < 15 || undefined}>{marginText}</span>}
          </div>
        </button>;
      })}
    </div>
  </div>;
}

function Leg({ rail, back, date, href, selected, options, hidePlanTag, onSelect }: {
  rail: NonNullable<CompetitionTrip['rail']>;
  back: boolean;
  date: string;
  href?: string;
  selected?: CompetitionTripTrain;
  options?: CompetitionTripTrain[];
  hidePlanTag?: boolean;
  onSelect?: (train: CompetitionTripTrain) => void;
}) {
  const t = useT();
  const [pickerOpen, setPickerOpen] = useState(false);
  const train = selected ?? (back ? rail.inbound : rail.outbound);
  const baseQuery = back ? rail.inboundQuery : rail.outboundQuery;
  const query = queryForTrain(baseQuery, train);
  const trainHref = train?.sourceUrl && isAssistantSourceHref(train.sourceUrl) ? train.sourceUrl : href;
  const departure = train?.departure ?? query?.date;
  const cutoff = back ? rail.departAfter : rail.arriveBy;
  const threshold = cutoff && (back
    ? t(`${at(cutoff, date)} 后发车`, `Depart after ${at(cutoff, date)}`)
    : t(`${at(cutoff, date)} 前到站`, `Arrive by ${at(cutoff, date)}`));
  const isNightBefore = !back && train?.plan === 'night_before';
  const lateNightBefore = isNightBefore && !!train && minutesOfDay(train.arrival) >= 23 * 60;
  const margin = train?.marginMinutes;
  const risk = isNightBefore
    ? (lateNightBefore ? 'tight' : 'ok')
    : margin == null ? 'unknown' : margin < 0 ? 'miss' : margin < 15 ? 'tight' : 'ok';
  const duration = margin == null ? '' : formatMargin(margin, t);
  const status = isNightBefore
    ? (lateNightBefore ? t('抵站较晚', 'Late arrival') : t('提前一晚', 'Night before'))
    : margin == null ? '' : margin < 0 ? t(`差 ${duration}`, `${duration} short`)
    : margin < 15 ? t(`仅余 ${duration}`, `Only ${duration}`) : t(`余 ${duration}`, `${duration} spare`);
  const missed = !isNightBefore && risk === 'miss';
  const arrival = train?.venueArrival ?? (!back ? rail.venueArrival : undefined);
  const transferMins = train?.transfer?.mins ?? rail.transfer?.mins;
  const outside = rail.outboundStatus === 'outside_window';
  const unavailable = back ? rail.inboundUnavailable : rail.outboundStatus === 'unavailable';
  const hasSleeperSeat = !!train?.seats?.some(seat => /卧/.test(seat.name));
  const showSleeperTag = !!train?.sleeper && !hasSleeperSeat;
  const canPick = !!options && options.length > 1 && !!onSelect;
  return <section className="ct-leg" data-risk={risk} aria-label={back ? t('返程', 'Return') : t('去程', 'Outbound')}>
    {(departure || train || status) && <div className="ct-leg-top">
      <div className="ct-leg-id">
        {departure && <span className="ct-train-date">{md(departure)}</span>}
        {train && (trainHref ? <a className="ct-code" href={trainHref} target="_blank" rel="noopener noreferrer">{train.code}</a>
          : <span className="ct-code">{train.code}</span>)}
      </div>
      {!!status && <span className="ct-badge">{status}</span>}
    </div>}
    {train ? <>
      <JourneyTimes trip={train}/>
      <div className="ct-verdict">
        <strong>
          {isNightBefore
            ? t(`前一天 ${md(train.arrival)} ${hm(train.arrival)} 抵站`, `Arrives ${md(train.arrival)} ${hm(train.arrival)}`)
            : missed ? t('不建议赶', 'Too tight')
            : !back && arrival ? t(`预计 ${at(arrival, date)} 到场`, `At venue ~${at(arrival, date)}`)
            : threshold || t('核对接驳时间', 'Check transfer')}
        </strong>
        {isNightBefore && <p>{lateNightBefore
          ? t('抵站较晚，注意市内接驳与酒店入住时间。', 'Late arrival. Check night transit and hotel check-in.')
          : t('提前一晚入住，次日从容到场。', 'Stay overnight and arrive relaxed on competition morning.')}</p>}
        {!isNightBefore && !back && arrival && transferMins && <p className="ct-formula">
          {t(`${hm(train.arrival)} 到站 + 出站 10 分 + 接驳 ${transferMins} 分`, `${hm(train.arrival)} arrival + 10m exit + ${transferMins}m transfer`)}
        </p>}
        {missed && threshold && <p>{t(`建议 ${threshold}，或次日返程。`, `${threshold} or return the next day.`)}</p>}
        {!isNightBefore && !back && risk === 'tight' && <p>{t('接驳时间紧，提前一晚到更稳妥。', 'Little room for delays. Consider arriving the night before.')}</p>}
      </div>
      <div className="ct-ticket">
        <div className="ct-ticket-head">
          <div className="ct-fare">
            {train.fare && <span className="ct-price"><T zh={<><b>{train.fare}</b><span>起</span></>} en={<><span>From</span><b>{train.fare}</b></>}/></span>}
            {showSleeperTag && <span className="ct-sleeper">{t('含卧铺', 'Sleeper')}</span>}
          </div>
          <RailwayLinks query={query} back={back} nextDayDate={back && missed ? nextIsoDate(date) : undefined}/>
        </div>
        <div className="ct-ticket-sub">
          <SeatStock train={train}/>
          {canPick && <MoreToggle className="ct-pick-toggle" expanded={pickerOpen} onClick={() => setPickerOpen(open => !open)}>
            {pickerOpen ? t('收起车次', 'Hide trains') : t('换一趟车', 'Other trains')}
          </MoreToggle>}
        </div>
        {canPick && <MoreTogglePanel expanded={pickerOpen}>
          <TrainPicker options={options} current={train} back={back} hidePlanTag={hidePlanTag} onSelect={next => {
            onSelect(next);
            setPickerOpen(false);
          }}/>
        </MoreTogglePanel>}
      </div>
    </> : <>
      <div className="ct-no-train">
        <b>{threshold || (query ? query.from + ' → ' + query.to : rail.hub)}</b>
        <p>{outside && !back
          ? (rail.saleDate
            ? t(`尚未进入售票期，预计 ${rail.saleDate} 开售（提前 15 天）。`, `Outside the booking window. Expected on sale ${rail.saleDate} (15 days ahead).`)
            : t('尚未进入近期时刻表范围。', 'Check schedules closer to the date.'))
          : unavailable ? t('暂时读不到时刻表，请核对 12306。', 'Timetable unavailable. Check 12306.')
          : back ? t('未核实到合适的直达车，可考虑次日返程。', 'No suitable direct return verified. Consider the next day.')
          : t('未核实到合适的直达车，建议查前一天抵达的方案。', 'No suitable direct train verified. Check options arriving the previous day.')}</p>
      </div>
      <div className="ct-ticket ct-ticket-empty">
        <RailwayLinks query={query} back={back} nextDayDate={back && !outside ? nextIsoDate(date) : undefined}/>
      </div>
    </>}
  </section>;
}

function shortAirportName(label: string) {
  return label.trim().replace(/\s+[A-Z]{3}$/, '').replace(/(?:国际)?机场$/, '') || label;
}

function JourneyTimes({ trip }: { trip: CompetitionTripTrain | TripFlight }) {
  const t = useT();
  const from = 'airline' in trip ? shortAirportName(trip.from) : trip.from;
  const to = 'airline' in trip ? shortAirportName(trip.to) : trip.to;
  const hours = Math.floor(trip.durationMinutes / 60), minutes = trip.durationMinutes % 60;
  const duration = [hours && t(`${hours}时`, `${hours}h`), minutes && t(`${minutes}分`, `${minutes}m`)].filter(Boolean).join(' ');
  const days = Math.round((Date.parse(day(trip.arrival)) - Date.parse(day(trip.departure))) / 86400000);
  return <div className="ct-train">
    <div><time dateTime={trip.departure.replace(' ', 'T')+'+08:00'}>{hm(trip.departure)}</time><span>{from}</span></div>
    <div className="ct-journey"><span>{duration}</span><i aria-hidden="true"/></div>
    <div><time dateTime={trip.arrival.replace(' ', 'T')+'+08:00'}>{hm(trip.arrival)}
      {days > 0 && <sup aria-label={t(`${days} 天后`, days === 1 ? 'Next day' : `${days} days later`)}>+{days}</sup>}</time><span>{to}</span></div>
  </div>;
}

function FlightOptions({ trip, auto }: { trip: CompetitionTrip; auto: boolean }) {
  const t = useT();
  const lang = useLang();
  const [leg, setLeg] = useState<FlightLeg>();
  const arriveBy = trip.schedule?.arriveBy;
  useEffect(() => {
    if (!auto || leg) return;
    const timestamp = Date.now();
    const today = new Date(timestamp + 8 * 3600000).toISOString().slice(0, 10);
    if (trip.startDate > today) setLeg('previous');
    else if (trip.startDate === today && (!arriveBy || Date.parse(arriveBy.replace(' ', 'T') + ':00+08:00') > timestamp)) setLeg('same');
    else setLeg('return');
  }, [auto, leg, trip.startDate, arriveBy]);
  const [tables, setTables] = useState<Partial<Record<FlightLeg, FlightTimetable | { error: string }>>>({});
  const [picked, setPicked] = useState('');
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(0);
  function search(next: FlightLeg) {
    setLeg(next);
    setPicked('');
    setOpen(false);
    setNow(Date.now());
    setTables(prev => {
      const cached = prev[next];
      return cached && !('error' in cached) && Date.now() - cached.checkedAt < 6 * 3600000
        ? prev : { ...prev, [next]: undefined };
    });
  }
  const result = leg && tables[leg];
  const { id, origin } = trip;
  useEffect(() => {
    if (!leg || result) return;
    let active = true;
    void loadFlights({ id, origin }, lang, leg).then(data => {
      if (!active) return;
      setTables(prev => ({ ...prev, [leg]: data }));
      setNow(Date.now());
    });
    return () => { active = false; };
  }, [id, origin, lang, leg, result]);
  const back = leg === 'return';
  const table = result && !('error' in result) ? result : undefined;
  const options = table ? planFlights(table, trip, back, now) : [];
  const flight = options.find(f => f.code === picked) ?? options[0];
  const marginText = (m: number) => m < 0 ? t(`差 ${formatMargin(m,t)}`, `${formatMargin(m,t)} short`)
    : t(`余 ${formatMargin(m,t)}`, `${formatMargin(m,t)} spare`);
  const margin = flight?.margin;
  const mins = table?.transferMinutes;
  const risk = margin == null ? 'unknown' : margin < 0 ? 'miss' : margin < 30 ? 'tight' : 'ok';
  const label = t('航班时刻', 'Flight times');
  const overnight = leg === 'previous' && flight && table && day(flight.arrival) !== table.date;
  const notes = [
    t('Google Flights 时刻参考，请在购票前核对经停和起降时间。', 'Google Flights timetable. Confirm stops and times before booking.'),
    !trip.airport && !mins && t('机场接驳用时未知，仅列出航班时刻。', 'Transfer time unknown. Timetable only.'),
    flight && margin == null && t('请核对接驳和赛程', 'Check transfers and schedule'),
  ].filter(Boolean).join('\n');
  return <>
    <div className="ct-status ct-plan-heading">
      <h3 className="ct-section-title">
        <InfoTooltip icon={PlaneTakeoff} iconSize={28} ariaLabel={label} content={notes}/>
      </h3>
      <LiquidGlassChips<FlightLeg> className="ct-plan-chips" ariaLabel={label} value={leg} onChange={search}
        items={[
          { value: 'previous', label: t('前一天去', 'Day before') },
          { value: 'same', label: t('当天去', 'Same day') },
          { value: 'return', label: t('返程', 'Return') },
        ]}/>
    </div>
    {(auto || leg) && !result && <CompetitionTripLoader air label={t('正在查询航班时刻', 'Checking flights')}/>}
    {leg && result && 'error' in result && <div className="ct-status ct-flight-slot ct-flight-empty">
      <p className="ct-note" role="status">{result.error === 'unsupported_airport'
        ? t('暂未匹配到这条路线的机场。', 'No matching airports for this route.')
        : result.error === 'past_date' ? t('出发日期已过。', 'Departure date has passed.')
        : t('暂时查不到航班时刻。', 'Flight times unavailable.')}</p>
      {!['unsupported_airport','past_date'].includes(result.error) &&
        <button data-ct-button type="button" onClick={() => search(leg)}>{t('重试','Retry')}</button>}
    </div>}
    {table && <>
      {flight ? <section className="ct-leg ct-flight-slot" data-risk={risk}>
        <div className="ct-leg-top">
          <div className="ct-leg-id">
            <span className="ct-train-date">{md(table.date)}</span>
            <span className="ct-code">{flight.code}</span>
            <span className="ct-direction">{flight.airline}</span>
          </div>
          {margin != null && <span className="ct-badge">{marginText(margin)}</span>}
        </div>
        <JourneyTimes trip={flight}/>
        {(margin != null || overnight || !!mins) && <div className="ct-verdict">
          {margin != null && <strong>{margin < 0 ? t('时间不足', 'Not enough time') : margin < 30 ? t('时间较紧', 'Tight connection')
            : back ? t('预计可赶上航班', 'Enough time to board')
            : day(flight.arrival) < trip.startDate ? t('提前一晚抵达', 'Arrives the night before')
            : t('预计可按时到场', 'On track to arrive on time')}</strong>}
          {overnight && <p>{t('次日落地，请确认夜间接驳。', 'Arrives the next day. Check overnight transport.')}</p>}
          {!!mins && <p className="ct-formula">{back
            ? t(`按接驳 ${mins} 分钟、提前 2 小时到机场估算。`, `Allow ${mins} min for the transfer and 2 hours at the airport.`)
            : t(`按出机场 30 分钟、接驳 ${mins} 分钟估算。`, `Allow 30 min to exit and ${mins} min for the transfer.`)}</p>}
        </div>}
        <div className="ct-ticket-sub">
          {options.length > 1 && <MoreToggle expanded={open} onClick={() => setOpen(!open)}>
            {t(`切换航班（${options.length}）`, `Flights (${options.length})`)}
          </MoreToggle>}
          <div className="ct-rail-links"><a target="_blank" rel="noopener noreferrer" href={table.bookingUrl}>
            {t('携程', 'Ctrip')}<ArrowUpRight size={14} aria-hidden="true"/>
          </a></div>
        </div>
        <MoreTogglePanel expanded={open}>
          <div className="ct-pick-list">
            {options.map(f => <button key={f.code} type="button" data-ct-button className="ct-pick-row"
              data-selected={flight.code === f.code || undefined} aria-pressed={flight.code === f.code}
              onClick={() => { setPicked(f.code); setOpen(false); }}>
              <div className="ct-pick-main">
                <strong>{f.code}</strong><span className="ct-pick-clock">{hm(f.departure)} → {at(f.arrival,table.date)}</span>
                {f.margin != null && <span className="ct-pick-margin" data-tight={f.margin < 30 || undefined}>{marginText(f.margin)}</span>}
              </div>
              <div className="ct-pick-sub">{f.airline} {shortAirportName(f.from)} → {shortAirportName(f.to)}</div>
            </button>)}
          </div>
        </MoreTogglePanel>
      </section> : <p role="status" className="ct-note ct-flight-slot ct-flight-empty">{t(`${md(table.date)} 未查到尚未起飞的航班。`, `No remaining flights found on ${md(table.date)}.`)}</p>}
    </>}
  </>;
}

function Directions({ text }: { text: string }) {
  const steps = text.replace(/^[▶▸\s]+/, '').split(/\s*(?:→|⇒)\s*/).map(s => s.trim()).filter(Boolean);
  return <ol className="ct-steps">{steps.map((step, i) => <li key={i}>{step}</li>)}</ol>;
}

export type TripPreview = Pick<CompetitionTrip, 'name' | 'destination' | 'startDate' | 'endDate' | 'schedule'>;

type PlanAction = (times?: TripTimes) => void;

function TripTime({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <span className="ct-time">
    <b aria-hidden="true">{value || '--:--'}</b>
    <input className="ct-time-input" type="time" required value={value} onChange={e => onChange(e.target.value)}
      onClick={event => {
        const input = event.currentTarget;
        if (!input.showPicker) return;
        try {
          input.showPicker();
          event.preventDefault();
        } catch {
          // Embedded browsers may only allow native activation.
        }
      }}/>
  </span>;
}

function TimeGoals({ schedule, singleDay, onPlan }: {
  schedule?: CompetitionTrip['schedule']; singleDay: boolean; onPlan?: PlanAction;
}) {
  const t = useT();
  const [arriveBy, setArrive] = useState(schedule ? hm(schedule.arriveBy) : '');
  const [leaveAt, setLeave] = useState(schedule ? hm(schedule.leaveAt) : '');
  const changed = arriveBy !== (schedule ? hm(schedule.arriveBy) : '') || leaveAt !== (schedule ? hm(schedule.leaveAt) : '');
  const invalid = singleDay && !!arriveBy && !!leaveAt && arriveBy >= leaveAt;
  return <form className="ct-time-form" onSubmit={event => {
    event.preventDefault();
    if (changed && !invalid && arriveBy && leaveAt) onPlan?.({ arriveBy, leaveAt });
  }}>
    <div className="ct-goals">
      <label>{t('目标到场','Arrive by')}
        {onPlan ? <TripTime value={arriveBy} onChange={setArrive}/> : <span className="ct-time"><b>{arriveBy || '--:--'}</b></span>}
      </label>
      <label>{t('预计离场','Leave at')}
        {onPlan ? <TripTime value={leaveAt} onChange={setLeave}/> : <span className="ct-time"><b>{leaveAt || '--:--'}</b></span>}
      </label>
    </div>
    {onPlan && !schedule && <p>{t('赛程尚未核实，请填写北京时间。','Schedule unverified. Enter times in China time.')}</p>}
    {invalid && <p role="alert">{t('离场时间需晚于到场时间。','Leave time must follow arrival.')}</p>}
    {onPlan && (changed || schedule?.finish === 'manual') && <div className="ct-time-actions">
      {schedule?.finish === 'manual' && <button data-ct-button type="button" onClick={() => onPlan()}>{t('恢复赛程时间','Use schedule')}</button>}
      {changed && <button data-ct-button type="submit" disabled={invalid || !arriveBy || !leaveAt}>{t('重新规划','Replan')}</button>}
    </div>}
  </form>;
}

export function TripHeader({ trip, name, pending, onPlan, originEditor, hideMeta, info }: {
  info?: ReactNode;
  originEditor?: ReactNode;
  onPlan?: PlanAction;
  trip: TripPreview & Pick<CompetitionTrip, 'origin'>; name: string; pending?: boolean; hideMeta?: boolean;
}) {
  const t = useT();
  const date = formatDateRangeIso(trip.startDate, trip.endDate);
  const { schedule } = trip;
  const editable = !!(onPlan || pending);
  return <div className="ct-head">
    {!hideMeta && <div className="ct-meta"><span>{name}</span><span>{date}</span>{info}</div>}
    <div className="ct-bar">
      <div className="ct-cities">
        {originEditor ?? <strong>{trip.origin}</strong>}
        {trip.origin !== trip.destination && <><span className="ct-path" aria-hidden="true"><ArrowRight size={15} strokeWidth={1.8}/></span>
          <span className="sr-only">{t('到', 'to')}</span><strong>{trip.destination}</strong></>}
      </div>
      {editable ? <TimeGoals key={schedule?.arriveBy + '/' + schedule?.leaveAt} schedule={schedule} singleDay={trip.startDate === trip.endDate} onPlan={onPlan}/>
        : schedule ? <div className="ct-goals">
        <span>{t('目标到场','Arrive by')} <b>{at(schedule.arriveBy,trip.startDate)}</b></span>
        <span>{t('预计离场','Leave at')} <b>{at(schedule.leaveAt,trip.endDate)}</b></span>
      </div> : <p className="ct-schedule-note">{t('赛程尚未核实，请确认签到和离场时间。', 'Check the start and finish times before booking.')}</p>}
    </div>
  </div>;
}

function isTripSource(source: AssistantSource) {
  return source.read && isAssistantSourceHref(source.href);
}

export function TripSources({ trip, sources, name }: { trip: CompetitionTrip; sources: AssistantSource[]; name: string }) {
  const t = useT();
  const { rail, schedule } = trip;
  const links = sources.filter(isTripSource);
  const checked = rail?.checkedAt ? new Date(rail.checkedAt + 8 * 3600_000) : undefined;
  const beijing = checked && Number.isFinite(checked.getTime()) ? checked.toISOString().slice(0, 16) : '';
  const readAt = beijing.slice(5).replace('T', ' ');

  if (!beijing && !schedule && !(rail?.arriveBy && rail.departAfter) && !links.length) return null;
  const label = t('时间依据与来源', 'Timing & sources');
  return <InfoTooltip className="ct-sources" iconSize={20} ariaLabel={label} content={<>
    <strong>{label}</strong>
    {beijing && <p className="ct-read-time">
      {t('去哪儿时刻表', 'Qunar timetable')}{' '}
      <time dateTime={beijing + '+08:00'}>
        {t(`北京时间 ${readAt} 读取`, `Retrieved ${readAt} (China time)`)}
      </time>
    </p>}
    {schedule?.finish === 'manual' ? <p>{t('按手动设置的北京时间规划，首日到场，末日离场。','Using your times in China, arriving on the first day and leaving on the last.')}</p>
      : schedule && <p>{t('北京时间。首项日程前 30 分钟到场，', 'China time. Arrive 30 min before the first activity. ')}
      {schedule.finish === 'event' ? t('所选项目决赛结束 10 分钟后离场。','Leave 10 min after your event final.')
        : schedule.finish === 'fallback' ? t('未核实决赛时间，按全天日程结束后 10 分钟离场。', 'Final unconfirmed. Leave 10 min after the full schedule.')
        : t('全天日程结束后 10 分钟离场。','Leave 10 min after the full schedule.')}</p>}
    {rail?.arriveBy && rail.departAfter && <p>{t(`最晚 ${at(rail.arriveBy,trip.startDate)} 到站，返程选 ${at(rail.departAfter,trip.endDate)} 后发车。去程预留出站 10 分钟，返程预留进站 30 分钟。接驳按去程用时估算。`, `Arrive at the station by ${at(rail.arriveBy,trip.startDate)} and return after ${at(rail.departAfter,trip.endDate)}. Allow 10 min to exit and 30 min to board. Return transfer time is estimated.`)}</p>}
    {links.length > 0 && <div className="ct-links">{links.map(link => (
      <a key={link.id} target="_blank" rel="noopener noreferrer" href={link.href}>
        {link.id === 'comp:' + trip.id ? name : link.title}<ArrowUpRight size={13} aria-hidden="true"/>
      </a>
    ))}</div>}
  </>}/>;
}

export function CompetitionTripCard({ trip, sources, onPlan, onRefresh, refreshing, originEditor, hideMeta }: {
  originEditor?: ReactNode;
  trip: CompetitionTrip; sources: AssistantSource[]; onPlan?: PlanAction; onRefresh?: () => void; refreshing?: boolean; hideMeta?: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const { rail, airport } = trip;
  const name = localizeCompName(trip.id, trip.name, lang === 'zh', { explicitNameZh: trip.nameZh, date: trip.startDate });
  const links = sources.filter(isTripSource);
  const source = (id: string) => links.find(s => s.id === id)?.href;
  const local = trip.origin === trip.destination;
  const venue = trip.address;
  const refreshLabel = refreshing ? t('刷新中…', 'Refreshing…') : t('刷新余票', 'Refresh availability');
  const hasRailLegs = !!rail && trip.origin !== rail.hub;
  const hasOtherOptions = !!airport || (!local && !airport && trip.mode !== 'rail');
  const allOutbound = rail?.outboundOptions?.length ? rail.outboundOptions : rail?.outbound ? [rail.outbound] : [];
  const allInbound = rail?.inboundOptions?.length ? rail.inboundOptions : rail?.inbound ? [rail.inbound] : [];
  const sameDayOptions = allOutbound.filter(item => item.plan === 'same_day');
  const nightBeforeOptions = allOutbound.filter(item => item.plan === 'night_before');
  const hasPlanChoice = sameDayOptions.length > 0 && nightBeforeOptions.length > 0
    && trainKey(sameDayOptions[0]) !== trainKey(nightBeforeOptions[0]);

  const [pickedOutKey, setPickedOutKey] = useState<string | null>(null);
  const [pickedInKey, setPickedInKey] = useState<string | null>(null);
  const selectedOutbound = (pickedOutKey ? allOutbound.find(item => trainKey(item) === pickedOutKey) : undefined) ?? rail?.outbound;
  const selectedInbound = (pickedInKey ? allInbound.find(item => trainKey(item) === pickedInKey) : undefined) ?? rail?.inbound;
  const activePlan: CompetitionTripPlanKind = selectedOutbound?.plan ?? rail?.defaultPlan ?? 'same_day';
  const outboundLegOptions = hasPlanChoice
    ? (activePlan === 'night_before' ? nightBeforeOptions : sameDayOptions)
    : allOutbound;

  const activeTransfers: CompetitionTransfer[] = [];
  const pushTransfer = (item?: CompetitionTransfer) => {
    if (item && !activeTransfers.some(existing => existing.name === item.name)) activeTransfers.push(item);
  };
  pushTransfer(selectedOutbound?.transfer);
  pushTransfer(selectedInbound?.transfer);
  if (!activeTransfers.length) pushTransfer(rail?.transfer);

  return <article className="ct-trip" aria-label={t('路线', 'Routes')}>
    <TripHeader trip={trip} name={name} onPlan={onPlan} originEditor={originEditor} hideMeta={hideMeta}
      info={<TripSources trip={trip} sources={sources} name={name}/>}/>
    <section className="ct-section">
      {hasRailLegs && <div className="ct-status ct-plan-heading">
        <h3 className="ct-section-title" aria-label={t('铁路往返方案', 'Rail options')}>
          <TrainFront size={28} aria-hidden="true"/>
        </h3>
        {hasPlanChoice && <LiquidGlassChips
          className="ct-plan-chips"
          ariaLabel={t('出行方案', 'Travel plan')}
          value={activePlan}
          onChange={plan => {
            const next = plan === 'night_before' ? nightBeforeOptions[0] : sameDayOptions[0];
            if (next) setPickedOutKey(trainKey(next));
          }}
          items={[
            { value: 'same_day' as const, label: t('当天到', 'Same day') },
            { value: 'night_before' as const, label: t('提前一晚', 'Night before') },
          ]}
        />}
        {onRefresh && <Tooltip content={refreshLabel}>{tip => (
          <button {...tip} data-ct-button className="ct-refresh touch-target" type="button"
            aria-label={refreshLabel} disabled={refreshing} onClick={onRefresh}>
            <RefreshCw size={19} aria-hidden="true"/>
          </button>
        )}</Tooltip>}
      </div>}
      {hasRailLegs && <div className="ct-legs">
        <Leg rail={rail} back={false} date={trip.startDate} href={source('trip:out')}
          selected={selectedOutbound} options={outboundLegOptions} hidePlanTag={hasPlanChoice && activePlan === 'night_before'}
          onSelect={next => setPickedOutKey(trainKey(next))}/>
        <Leg rail={rail} back date={trip.endDate} href={source('trip:in')}
          selected={selectedInbound} options={allInbound} onSelect={next => setPickedInKey(trainKey(next))}/>
      </div>}
      {activeTransfers.length ? activeTransfers.map((connecting, index) => (
        <details key={connecting.name} className="ct-option ct-option-card" open={index === 0 && (local || !!rail && trip.origin === rail.hub)}>
          <MoreToggle as="summary">
            <span className="ct-symbol" aria-hidden="true"><MapPin size={17} strokeWidth={1.75}/></span>
            <span><b>{t(`${connecting.name} → 赛场`, `${connecting.name} → venue`)}</b>
              {venue && <small className="ct-address">{venue}</small>}</span>
            {connecting.mins && <strong>{t(`约 ${connecting.mins} 分钟`, `~${connecting.mins} min`)}</strong>}
          </MoreToggle>
          <div className="ct-content">
            {(trip.localDirections || connecting.via) && <Directions text={trip.localDirections || connecting.via || ''}/>}
            {local && !trip.localDirections && <p>{t('请按目标到场时间安排市内交通。','Plan local transport to arrive before check-in.')}</p>}
            {rail && !connecting.mins && <p>{t('接驳用时尚未核实，请自行预留时间。','Transfer duration unavailable. Allow extra time.')}</p>}
          </div>
        </details>
      )) : (
        <details className="ct-option ct-option-card" open={local || !!rail && trip.origin === rail.hub}>
          <MoreToggle as="summary">
            <span className="ct-symbol" aria-hidden="true"><MapPin size={17} strokeWidth={1.75}/></span>
            <span><b>{t('赛场位置', 'Venue')}</b>
              {venue && <small className="ct-address">{venue}</small>}</span>
          </MoreToggle>
          <div className="ct-content">
            {trip.localDirections && <Directions text={trip.localDirections}/>}
            {local && !trip.localDirections && <p>{t('请按目标到场时间安排市内交通。','Plan local transport to arrive before check-in.')}</p>}
            {rail && <p>{t('接驳用时尚未核实，请自行预留时间。','Transfer duration unavailable. Allow extra time.')}</p>}
          </div>
        </details>
      )}
    </section>
    {hasOtherOptions && <section className="ct-section">
      <FlightOptions auto={!!onPlan} key={[trip.id,trip.origin,trip.startDate,trip.endDate].join('|')} trip={trip}/>
      {airport && <details className="ct-option ct-option-card">
        <MoreToggle as="summary">
          <span className="ct-symbol" aria-hidden="true"><PlaneTakeoff size={17} strokeWidth={1.75}/></span>
          <span><b>{airport.name}</b><small>{airport.mins ? t(`接驳约 ${airport.mins} 分钟`, `~${airport.mins} min transfer`) : t('接驳时间待确认','Check transfer time')}</small></span>
          {airport.departAfter && <strong>{t('返程 ', 'Return ')}{at(airport.departAfter, trip.endDate)}{t(' 后起飞', ' or later')}</strong>}
        </MoreToggle>
        <div className="ct-content">
          <p>{t('去程优先查前一天抵达的航班。返程预留 2 小时办理登机。', 'Look for arrivals the previous day. Allow two hours at the airport.')}</p>
          {airport.via && <Directions text={airport.via}/>}
        </div>
      </details>}
    </section>}
  </article>;
}
