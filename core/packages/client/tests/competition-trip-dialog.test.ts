// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import CompetitionTripDialog from '@/components/CompetitionTripDialog';
import { changeAppLanguage } from '@/i18n/i18n-client';

it.each(['development', 'production'] as const)('mounts, replans and reopens the sheet in %s without chat', async mode => {
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-14T03:00:00Z'));
  vi.stubEnv('NODE_ENV', mode);
  vi.stubEnv('NEXT_PUBLIC_CUBEROOT_LOCAL_DB', undefined);
  changeAppLanguage('zh');
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  const id = 'DongguanDecade2026';
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const requests: AbortSignal[] = [];
  const flightRequests: string[] = [];
  let finishFlight: (response: Response) => void;
  const fetcher = vi.fn(async (path: string, options: RequestInit) => {
    const flight = new URL(path, 'https://cuberoot.me').searchParams.get('flight');
    if (flight) {
      flightRequests.push(flight);
      return new Promise<Response>(resolve => { finishFlight = resolve; });
    }
    if (requests.length >= 3) throw new Error('Repeated trip request');
    requests.push(options.signal!);
    const url = new URL(path, 'https://cuberoot.me');
    const origin = url.searchParams.get('origin');
    if (origin === '上海') return new Promise<Response>((_, reject) => {
      options.signal!.addEventListener('abort', () => reject(new Error('cancelled')), { once: true });
    });
    return Response.json({ trip: { id, origin, destination: '东莞', name: 'Dongguan Decade 2026', nameZh: '东莞十年赛2026',
      startDate: '2026-12-20', endDate: '2026-12-20', mode: 'both', address: '厚街酒店',
      rail: { hub: '虎门', checkedAt: Date.parse('2026-12-13T16:57:00Z') } }, sources: [] });
  });
  vi.stubGlobal('fetch', fetcher);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  let renders = 0;
  function Parent() {
    if (++renders > 6) throw new Error('Repeated planner mount');
    const [open, setOpen] = useState(false);
    return createElement('div', null,
      createElement('button', { onClick: () => setOpen(true) }, '路线'),
      open && createElement(CompetitionTripDialog, { compId: id, initialOrigin: '上海', onClosed: () => setOpen(false),
        preview: { name: '东莞十年赛', destination: '东莞', startDate: '2026-12-20', endDate: '2026-12-20' } }));
  }
  try {
    await act(async () => root.render(createElement(Parent)));
    await act(async () => host.querySelector('button')!.click());
    const input = document.querySelector<HTMLInputElement>('.ct-cities input[aria-label="出发城市"]')!;
    expect(input.value).toBe('上海');
    expect(document.querySelector('.ct-origin button[type=submit]')).toBeNull();
    expect(document.querySelector('.ct-cities')?.textContent).toContain('上海到东莞');
    expect(document.querySelector('.ct-meta')?.textContent).toContain('2026-12-20');
    expect(document.querySelectorAll('.ct-trip [role="status"]')).toHaveLength(1);
    expect(document.querySelector('.ct-express[aria-label="正在规划路线"]')).not.toBeNull();
    expect(flightRequests).toEqual([]);
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '杭州');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => document.querySelector<HTMLButtonElement>('button[type=submit]')!.click());
    expect(requests[0].aborted).toBe(true);
    expect(document.querySelector('article')?.textContent).toContain('杭州');
    expect(document.querySelector('.ct-read-time')).toBeNull();
    const info = document.querySelector<HTMLButtonElement>('.ct-toolbar button[aria-label="时间依据与来源"]')!;
    await act(async () => info.click());
    const source = document.querySelector('.ct-read-time');
    expect(source?.textContent).toBe('去哪儿时刻表 北京时间 12-14 00:57 读取');
    expect(source?.querySelector('time')?.dateTime).toBe('2026-12-14T00:57+08:00');
    expect(document.querySelector('.ct-origin button[type=submit]')).toBeNull();
    const current = document.querySelector<HTMLInputElement>('.ct-cities input')!;
    expect(current.value).toBe('杭州');
    await act(async () => current.form!.requestSubmit());
    expect(flightRequests).toEqual(['previous']);
    expect(document.querySelector('.ct-flight-slot .ct-plane')).not.toBeNull();
    await act(async () => finishFlight(Response.json({
      date: '2026-12-19', checkedAt: Date.now(), bookingUrl: 'https://flights.ctrip.com/',
      flights: [{ code: 'AB1234', airline: 'Example', from: 'HGH', to: 'SZX',
        departure: '2026-12-19 17:00', arrival: '2026-12-19 19:00', durationMinutes: 120 }],
    })));
    expect(document.querySelector('.ct-flight-slot .ct-plane')).toBeNull();
    expect(document.querySelector('.ct-flight-slot .ct-code')?.textContent).toBe('AB1234');
    expect(fetcher).toHaveBeenCalledTimes(3);
    await act(async () => document.querySelector<HTMLButtonElement>('button[aria-label="关闭"]')!.click());
    expect(document.querySelector('[role=dialog]')).toBeNull();
    expect(document.body.style.overflow).toBe('');
    await act(async () => host.querySelector('button')!.click());
    expect(document.querySelector('input')?.value).toBe('上海');
    await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
    expect(document.querySelector('[role=dialog]')).toBeNull();
    expect(requests[2].aborted).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(4);
    for (const [path, init] of fetcher.mock.calls) {
      if (mode === 'development') {
        expect(path).toMatch(/^\/api\/local\/competition-trip\?/);
        expect(new URL(path, 'http://localhost').searchParams.get('id')).toBe(id);
        expect(init.credentials).toBe('omit');
        expect(init.headers).toMatchObject({ 'X-Trip-Preview': '1' });
      } else expect(path).toContain('/v1/wca/comp/' + id + '/trip?');
    }
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  }
});

it('shares a pending route, reopens immediately, refreshes on demand and expires from the timetable read', async () => {
  const { cachedTrip, loadTrip, tripUrl, warmTrip } = await import('@/lib/competition-trip');
  const id = 'FMCZhengzhou2026';
  const url = tripUrl(id, '上海', 'zh');
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-13T01:00:00Z'));
  const request = vi.fn(async (_url: string) => Response.json({
    trip: { id, origin: '上海', schedule: { finish: 'day' }, rail: { checkedAt: Date.now() - 20_000 } }, sources: [],
  }));
  vi.stubGlobal('fetch', request);
  try {
    const signal = new AbortController().signal;
    warmTrip(id, '上海', 'zh');
    const result = await loadTrip(url, id, signal);
    expect(cachedTrip(url)).toEqual(result);
    expect(cachedTrip(tripUrl(id, '杭州', 'zh'))).toBeUndefined();
    expect(cachedTrip(tripUrl(id, '上海', 'en'))).toBeUndefined();
    expect(request).toHaveBeenCalledTimes(1);
    await loadTrip(url, id, signal, true);
    expect(request.mock.calls[1][0]).toContain('&refresh=1');
    vi.advanceTimersByTime(40_000);
    expect(cachedTrip(url)).toBeUndefined();
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it('orders rail transfer before airport, surfaces leg risk upfront and avoids duplicate sleeper labels', async () => {
  const { CompetitionTripCard } = await import('@/components/CompetitionTripCard');
  changeAppLanguage('zh');
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(CompetitionTripCard, {
      hideMeta: true,
      sources: [],
      trip: {
        id: 'DongguanDecade2026',
        origin: '上海',
        destination: '东莞',
        name: 'Dongguan Decade 2026',
        nameZh: '东莞十年赛',
        startDate: '2026-12-20',
        endDate: '2026-12-20',
        mode: 'both',
        address: '东莞厚街海悦花园大酒店四楼国际宴会厅',
        schedule: { arriveBy: '2026-12-20 07:30', leaveAt: '2026-12-20 18:50', finish: 'day' },
        airport: { name: '深圳宝安国际机场', mins: 70, departAfter: '2026-12-20 22:00' },
        rail: {
          hub: '虎门',
          checkedAt: Date.parse('2026-12-14T13:22:00Z'),
          arriveBy: '2026-12-20 06:50',
          departAfter: '2026-12-20 19:50',
          venueArrival: '2026-12-20 07:24',
          transfer: { name: '虎门火车站', mins: 30 },
          outbound: {
            code: 'D931', from: '上海虹桥', to: '虎门',
            departure: '2026-12-19 20:00', arrival: '2026-12-20 06:44',
            durationMinutes: 644, marginMinutes: 6, sleeper: true, fare: '¥576',
            seats: [
              { name: '二等座', stock: '1张', available: true },
              { name: '动卧', stock: '有票', available: true },
            ],
          },
          inbound: {
            code: 'D933', from: '虎门', to: '上海虹桥',
            departure: '2026-12-20 19:38', arrival: '2026-12-21 06:47',
            durationMinutes: 669, marginMinutes: -12, sleeper: true, fare: '¥576',
          },
        },
      },
    })));
    expect(host.querySelector('.ct-meta')).toBeNull();
    const legs = [...host.querySelectorAll('.ct-leg')];
    expect(legs).toHaveLength(2);
    expect(legs[0].querySelector('.ct-leg-top .ct-badge')?.textContent).toBe('仅余 6 分钟');
    expect(legs[1].querySelector('.ct-leg-top .ct-badge')?.textContent).toBe('差 12 分钟');
    expect(legs[0].querySelector('.ct-sleeper')).toBeNull();
    expect(legs[1].querySelector('.ct-sleeper')?.textContent).toContain('含卧铺');
    expect(legs[0].querySelector('[data-stock="low"]')?.textContent).toBe('1张');
    expect(legs[0].querySelector('[data-stock="available"]')?.textContent).toBe('有票');
    const summaries = [...host.querySelectorAll('.ct-option summary')].map(el => el.textContent ?? '');
    expect(summaries[0]).toContain('虎门火车站 → 赛场');
    expect(summaries[1]).toContain('深圳宝安国际机场');
    expect(summaries).toHaveLength(2);
    expect(legs.map(leg => leg.getAttribute('aria-label'))).toEqual(['去程', '返程']);
    expect(legs[0].querySelector('.ct-leg-id')?.textContent).toBe('12-19D931');
    expect(legs[1].querySelector('.ct-leg-id')?.textContent).toBe('12-20D933');
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});

it('switches between same-day and night-before plans, swaps individual trains independently, and shows sale dates', async () => {
  const { CompetitionTripCard } = await import('@/components/CompetitionTripCard');
  changeAppLanguage('zh');
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const hangzhouEast = { name: '杭州东站', mins: 50 };
  const hangzhouSouth = { name: '杭州南站', mins: 30 };
  const nightTrain = {
    code: 'G7531', from: '上海虹桥', to: '杭州东',
    departure: '2026-12-18 19:30', arrival: '2026-12-18 20:15',
    durationMinutes: 45, sleeper: false, fare: '¥73',
    plan: 'night_before' as const, transfer: hangzhouEast,
    seats: [{ name: '二等座', stock: '有票', available: true }],
  };
  const nightAlt = {
    code: 'G7533', from: '上海松江', to: '杭州南',
    departure: '2026-12-18 19:10', arrival: '2026-12-18 20:57',
    durationMinutes: 107, sleeper: false, fare: '¥55',
    plan: 'night_before' as const, transfer: hangzhouSouth,
    seats: [{ name: '二等座', stock: '有票', available: true }],
  };
  const sameDayTrain = {
    code: 'D61', from: '上海松江', to: '杭州南',
    departure: '2026-12-19 04:32', arrival: '2026-12-19 06:19',
    durationMinutes: 107, marginMinutes: 31, sleeper: false, fare: '¥34',
    plan: 'same_day' as const, transfer: hangzhouSouth, venueArrival: '2026-12-19 06:59',
    seats: [{ name: '二等座', stock: '有票', available: true }],
  };
  const ret1 = {
    code: 'G7320', from: '杭州东', to: '上海虹桥',
    departure: '2026-12-19 19:00', arrival: '2026-12-19 19:45',
    durationMinutes: 45, marginMinutes: 20, sleeper: false, fare: '¥73',
    transfer: hangzhouEast,
    seats: [{ name: '二等座', stock: '有票', available: true }],
  };
  const ret2 = {
    code: 'D2290', from: '杭州南', to: '上海虹桥',
    departure: '2026-12-19 19:26', arrival: '2026-12-19 20:42',
    durationMinutes: 76, marginMinutes: 46, sleeper: false, fare: '¥45',
    transfer: hangzhouSouth,
    seats: [{ name: '二等座', stock: '有票', available: true }],
  };
  try {
    await act(async () => root.render(createElement(CompetitionTripCard, {
      sources: [],
      trip: {
        id: 'HangzhouWinter2026', origin: '上海', destination: '杭州',
        name: 'Hangzhou Winter 2026', nameZh: '杭州冬季赛',
        startDate: '2026-12-19', endDate: '2026-12-19', mode: 'rail', address: '杭州赛场',
        schedule: { arriveBy: '2026-12-19 07:30', leaveAt: '2026-12-19 17:40', finish: 'day' },
        rail: {
          hub: '杭州东', transfer: hangzhouEast, transfers: [hangzhouEast, hangzhouSouth],
          defaultPlan: 'night_before',
          outbound: nightTrain, inbound: ret1,
          outboundOptions: [nightTrain, nightAlt, sameDayTrain],
          inboundOptions: [ret1, ret2],
        },
      },
    })));
    // Starts on night_before (G7531) and inbound G7320.
    expect(host.querySelectorAll('.ct-leg')[0].textContent).toContain('G7531');
    expect(host.querySelectorAll('.ct-leg')[0].textContent).toContain('提前一晚');
    expect(host.querySelectorAll('.ct-leg')[1].textContent).toContain('G7320');

    // Open outbound train picker and switch to G7533 (上海松江 -> 杭州南), keeping inbound G7320 untouched.
    const outToggle = host.querySelectorAll<HTMLButtonElement>('.ct-pick-toggle')[0];
    await act(async () => outToggle.click());
    const altBtn = [...host.querySelectorAll<HTMLButtonElement>('.ct-pick-row')].find(b => b.textContent?.includes('G7533'))!;
    await act(async () => altBtn.click());
    expect(host.querySelectorAll('.ct-leg')[0].textContent).toContain('G7533');
    expect(host.querySelectorAll('.ct-leg')[1].textContent).toContain('G7320');
    // Both stations now appear in the transfer cards since outbound uses 杭州南 and return uses 杭州东.
    const transferTexts = [...host.querySelectorAll('.ct-option-card summary')].map(el => el.textContent ?? '');
    expect(transferTexts.some(t => t.includes('杭州南站 → 赛场'))).toBe(true);
    expect(transferTexts.some(t => t.includes('杭州东站 → 赛场'))).toBe(true);

    // Switch plan segmented control to 当天到 -> D61, inbound still stays G7320.
    const sameDayBtn = [...host.querySelectorAll<HTMLButtonElement>('.ct-plan-chips button')].find(b => b.textContent?.includes('当天到'))!;
    await act(async () => sameDayBtn.click());
    expect(host.querySelectorAll('.ct-leg')[0].textContent).toContain('D61');
    expect(host.querySelectorAll('.ct-leg')[0].textContent).toContain('06:19 到站 + 出站 10 分 + 接驳 30 分');
    expect(host.querySelectorAll('.ct-leg')[1].textContent).toContain('G7320');

    // Render an outside_window competition to verify the expected 15-day sale date.
    await act(async () => root.render(createElement(CompetitionTripCard, {
      sources: [],
      trip: {
        id: 'FutureComp2026', origin: '上海', destination: '东莞',
        name: 'Future Comp 2026', startDate: '2026-12-20', endDate: '2026-12-20',
        mode: 'rail', address: '赛场',
        rail: { hub: '虎门', outboundStatus: 'outside_window', saleDate: '2026-12-06' },
      },
    })));
    expect(host.textContent).toContain('预计 2026-12-06 开售（提前 15 天）');
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});

it('prefers evening arrivals, handles midnight and only estimates margins with verified transfers', async () => {
  const { planFlights } = await import('@/lib/competition-trip');
  const trip = { id: 'HangzhouWinter2026', origin: '广州', destination: '杭州', name: 'Hangzhou', address: '',
    startDate: '2026-12-19', endDate: '2026-12-19', mode: 'both' as const,
    schedule: { arriveBy: '2026-12-19 07:30', leaveAt: '2026-12-19 17:40', finish: 'day' as const } };
  const flight = { code: 'GJ8996', airline: '长龙航空', from: 'CAN', to: 'HGH', durationMinutes: 115,
    departure: '2026-12-18 22:50', arrival: '2026-12-19 00:45' };
  const table = { checkedAt: 0, date: '2026-12-18', bookingUrl: '', transferMinutes: 70, flights: [
    flight, { ...flight, code: 'AB1234', departure: '2026-12-18 19:00', arrival: '2026-12-18 20:55' },
  ] };
  expect(planFlights(table, trip, false, 0).map(f => f.margin)).toEqual([535, 305]);
  expect(planFlights({ ...table, transferMinutes: undefined }, trip, false, 0)[0].margin).toBeUndefined();
  const back = { ...table, date: trip.endDate, flights: [{ ...flight, departure: '2026-12-19 21:25', arrival: '2026-12-19 23:45' }] };
  expect(planFlights(back, trip, true, 0)[0].margin).toBe(35);
  expect(planFlights(back, trip, true, Date.parse('2026-12-19T21:25:00+08:00'))).toEqual([]);
});
