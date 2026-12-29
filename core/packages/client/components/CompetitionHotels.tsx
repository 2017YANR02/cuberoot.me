'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { renderSVG } from 'uqr';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { ArrowUpRight, QrCode } from '@app-foundation/icons/lucide';
import { hotelAppUrl, hotelLinks, hotelPoint, type HotelPoint } from '@cuberoot/shared/mobile-embed';
import { useDialogMotion, useNativeDialogBackdrop } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';
import { hotelCities, qunarCities } from '@/lib/hotel-cities';
import { isInstalledWebsiteSurface } from '@/lib/installed-content';
import { compMapAddress, resolveCompLocation } from '@/lib/comp-localize';
import { fetchCubingZh } from '@/lib/comp-wcif';
import { loadLandingComps } from '@/lib/comp-search';
import { formatCompDateTime, shiftIso } from '@/lib/wca-date';
import { DateInput } from './DateInput';
import { ClearButton } from './ClearButton';
import './competition-hotels.css';

function mobileBrowser() {
  if (isInstalledWebsiteSurface()) return '';
  if (/iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  return /Android/i.test(navigator.userAgent) ? 'android' : '';
}

export default function CompetitionHotels({ id, start, end, city, address, dates, onClosed }: {
  id: string; start: string; end: string; city: string; address: string; dates?: string; onClosed: () => void;
}) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const { motionRef, close } = useDialogMotion(() => {
    dialog.current?.close();
    onClosed();
  }, { surface: true });
  const backdrop = useNativeDialogBackdrop(close);
  const today = formatCompDateTime(Date.now(), 'Asia/Shanghai').slice(0, 10);
  const [arrivalDate, departureDate] = dates?.split(',') ?? [];
  const transferred = arrivalDate && departureDate && isValidIsoDate(arrivalDate) && isValidIsoDate(departureDate)
    && arrivalDate >= today && departureDate > arrivalDate;
  const [showQr, setShowQr] = useState(false);
  const [checkIn, setCheckIn] = useState(() => transferred ? arrivalDate : start > today ? shiftIso(start, -1) : today);
  const [checkOut, setCheckOut] = useState(() => transferred ? departureDate : end > checkIn ? end : shiftIso(checkIn, 1));
  const [localAddress, setLocalAddress] = useState('');
  const venue = compMapAddress((localAddress || address).trim(), true, 'CN') || address;
  const [point, setPoint] = useState<HotelPoint>();
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  useEffect(() => {
    let active = true;
    // English competition pages don't load the Chinese venue used by domestic searches.
    void fetchCubingZh(id).then(meta => {
      if (active && meta.location) {
        const local = resolveCompLocation({ city, country_iso2: 'CN', venue_address: address }, meta, true);
        setLocalAddress(local.address.replace(/\[([^\]]+)\]\(https?:\/\/[^)\s]+\)/g, '$1'));
      }
    });
    void loadLandingComps().then(rows => {
      const comp = rows.find(row => row.id === id && row.start_date === start && row.country === 'cn');
      if (active && comp) setPoint(hotelPoint(comp.latitude_degrees, comp.longitude_degrees));
    }).catch(() => { /* Keep the venue query when the directory is offline. */ });
    return () => { active = false; };
  }, [id, start, city, address]);
  const urls = hotelLinks({ city, ids: hotelCities[city], qunarCity: qunarCities[city], venue, checkIn, checkOut, point });
  const platform = mobileBrowser();
  const desktop = !platform && !isInstalledWebsiteSurface();
  const handoff = window.location.origin + window.location.pathname + '#qunar=' + checkIn + ',' + checkOut;
  const providers = [
    ['qunar', t('去哪儿旅行', 'Qunar')],
    ['meituan', t('美团', 'Meituan')], ['ctrip', t('携程旅行', 'Ctrip')],
    ['amap', t('高德地图', 'Amap')], ['baidu', t('百度地图', 'Baidu Maps')],
  ] as const;
  const arrival = t('入住', 'Check-in');
  const departure = t('离店', 'Check-out');
  return <dialog ref={dialog} className="comp-hotels" aria-labelledby={heading}
    {...backdrop} onCancel={event => { event.preventDefault(); close(); }}>
    <div className="comp-hotel-panel" ref={motionRef} data-site-surface="dialog">
      <header>
        <h2 id={heading}>{t('附近酒店', 'Nearby hotels')}</h2>
        <ClearButton variant="standalone" onClick={close} ariaLabel={t('关闭', 'Close')} />
      </header>
      <p>{venue}</p>
      <div className="comp-hotel-dates">
        <div>{arrival}<DateInput aria-label={arrival} clearable={false} min={today} value={checkIn}
          onChange={date => {
            setCheckIn(date);
            if (checkOut <= date) setCheckOut(shiftIso(date, 1));
          }} /></div>
        <div>{departure}<DateInput aria-label={departure} clearable={false}
          min={shiftIso(checkIn, 1)} value={checkOut} onChange={setCheckOut} /></div>
      </div>
      {providers.map(([key, label]) => {
        const web = urls[key];
        const app = platform && hotelAppUrl(new URL(web), platform);
        const qunar = key === 'qunar';
        const cityList = qunar && qunarCities[city] ? t('城市推荐', 'City picks') : t('网页版', 'Web');
        const fallback = qunar ? web.split('#')[0] : web;
        if (qunar && desktop) return <div key={key}>
          <div className="comp-hotel-provider">
            <button type="button" className="comp-hotel-link" aria-expanded={showQr} onClick={() => setShowQr(!showQr)}>
              <img src="/icons/maps/qunar.ico" width={22} height={22} alt="" />
              {label}<QrCode size={17} aria-hidden="true" />
            </button>
            <a href={fallback} className="comp-hotel-web" target="_blank" rel="noopener noreferrer">
              {cityList}<ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
          {showQr && <div className="comp-hotel-qr">
            <img width={180} height={180} alt={t('手机扫码查酒店', 'Scan to search on your phone')}
              src={'data:image/svg+xml,' + encodeURIComponent(renderSVG(handoff, { ecc: 'M', border: 4 }))} />
            <p>{t('用手机相机扫码，再点「去哪儿旅行」', 'Scan with your phone camera, then tap Qunar.')}</p>
          </div>}
        </div>;
        return <div key={key} className="comp-hotel-provider">
          <a href={app || web} className="comp-hotel-link" target={app ? undefined : '_blank'} rel="noopener noreferrer">
            <img src={'/icons/maps/' + key + '.ico'} width={22} height={22} alt="" />
            {qunar ? <span>{label}<small>{t('打开后请核对入住和离店日期', 'Check both dates in Qunar')}</small></span> : label}
            {!app && <ArrowUpRight size={17} aria-hidden="true" />}
          </a>
          {app && <a href={fallback} className="comp-hotel-web" target="_blank" rel="noopener noreferrer"
            aria-label={label + ' ' + cityList}>{cityList}<ArrowUpRight size={14} aria-hidden="true" /></a>}
        </div>;
      })}
    </div>
  </dialog>;
}
