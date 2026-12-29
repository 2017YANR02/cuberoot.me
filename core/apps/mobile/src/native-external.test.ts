import { beforeEach, expect, it, vi } from 'vitest';

import { Capacitor } from '@capacitor/core';

const ports = vi.hoisted(() => ({ browser: vi.fn(), launcher: vi.fn() }));
vi.mock('@capacitor/browser', () => ({ Browser: { open: ports.browser } }));
vi.mock('@capacitor/app-launcher', () => ({ AppLauncher: { openUrl: ports.launcher } }));
import { openNativeExternal } from './native-external';

beforeEach(() => {
  vi.resetAllMocks();
  ports.launcher.mockResolvedValue({ completed: true });
});

it.each(['https://www.worldcubeassociation.org/persons/2020TEST01', 'http://example.org/help'])('opens website %s in Browser', async href => {
  await openNativeExternal(href);
  expect(ports.browser).toHaveBeenCalledExactlyOnceWith({ url: href });
  expect(ports.launcher).not.toHaveBeenCalled();
});

it('opens mail through the system handler, preserving address and query', async () => {
  const href = 'mailto:wrc@worldcubeassociation.org?subject=Rules%20question';
  await openNativeExternal(href);
  expect(ports.launcher).toHaveBeenCalledExactlyOnceWith({ url: href });
  expect(ports.browser).not.toHaveBeenCalled();
});

it('normalizes a mixed-case mail scheme before calling the native handler', async () => {
  await openNativeExternal('MAILTO:yrmfxc@gmail.com');
  expect(ports.launcher).toHaveBeenCalledExactlyOnceWith({ url: 'mailto:yrmfxc@gmail.com' });
});

it('reports an unavailable mail handler without opening Browser or claiming success', async () => {
  ports.launcher.mockResolvedValueOnce({ completed: false });
  await expect(openNativeExternal('mailto:test@example.org')).rejects.toThrow('Could not open mail application');
  expect(ports.browser).not.toHaveBeenCalled();
});

it('propagates native launch failure for the existing host error feedback', async () => {
  ports.launcher.mockRejectedValueOnce(new Error('Native unavailable'));
  await expect(openNativeExternal('mailto:test@example.org')).rejects.toThrow('Native unavailable');
});

it.each(['javascript:alert(1)', 'file:///etc/passwd', 'tel:123', 'me.cuberoot.app://auth/callback', 'intent://anything', '/account', 'https://example.org/' + 'x'.repeat(2048)])('rejects unsupported external target %s before native calls', async href => {
  await expect(openNativeExternal(href)).rejects.toThrow('Unsupported external URL');
  expect(ports.browser).not.toHaveBeenCalled();
  expect(ports.launcher).not.toHaveBeenCalled();
});

it('opens the matching iPhone update in the native App Store', async () => {
  const platform = vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');
  try {
    await openNativeExternal('https://apps.apple.com/us/app/cuberoot/id6816632957');
    expect(ports.launcher).toHaveBeenCalledExactlyOnceWith({ url: 'itms-apps://apps.apple.com/us/app/cuberoot/id6816632957' });
    expect(ports.browser).not.toHaveBeenCalled();
  } finally {
    platform.mockRestore();
  }
});

it.each([['ios', 'cn.12306://'], ['android', 'com.MobileTicket']])('opens 12306 only on request on %s and keeps the search as fallback', async (os, target) => {
  const platform = vi.spyOn(Capacitor, 'getPlatform').mockReturnValue(os);
  const search = encodeURI('https://kyfw.12306.cn/otn/leftTicket/init?linktypeid=dc&fs=上海虹桥,AOH&ts=郑州,ZZF&date=2026-12-25&flag=N,N,Y');
  const app = search + '#open-railway-app';
  try {
    await openNativeExternal(app);
    expect(ports.launcher).toHaveBeenCalledExactlyOnceWith({ url: target });
    expect(ports.browser).not.toHaveBeenCalled();
    ports.launcher.mockResolvedValueOnce({ completed: false });
    await openNativeExternal(app);
    expect(ports.browser).toHaveBeenCalledExactlyOnceWith({ url: search });
    await openNativeExternal(search);
    await openNativeExternal(app.replace('kyfw.12306.cn', 'example.org'));
    expect(ports.launcher).toHaveBeenCalledTimes(2);
    expect(ports.browser).toHaveBeenCalledTimes(3);
  } finally {
    platform.mockRestore();
  }
});

const venue = encodeURIComponent('广东省东莞市 A&B + 2号');
it.each([
  [`https://uri.amap.com/search?keyword=${venue}&src=cuberoot&callnative=1`, `iosamap://poi?sourceApplication=cuberoot&name=${venue}&dev=0`],
  [`https://api.map.baidu.com/geocoder?address=${venue}&output=html&src=webapp.cuberoot.web`, `baidumap://map/geocoder?address=${venue}&src=ios.cuberoot.web`],
  [`https://www.google.com/maps/search/?api=1&query=${venue}`, `comgooglemaps://?q=${venue}`],
])('opens the venue in the iOS map app for %s and falls back only on failure', async (href, target) => {
  const platform = vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');
  try {
    await openNativeExternal(href);
    expect(ports.launcher).toHaveBeenCalledExactlyOnceWith({ url: target });
    expect(ports.browser).not.toHaveBeenCalled();

    ports.launcher.mockResolvedValueOnce({ completed: false });
    await openNativeExternal(href);
    expect(ports.browser).toHaveBeenCalledExactlyOnceWith({ url: href });
  } finally {
    platform.mockRestore();
  }
});

it('forwards the active app theme color to the in-app browser toolbar when available', async () => {
  const originalDocument = globalThis.document;
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      head: {
        querySelector: (selector: string) =>
          selector === 'meta[name="theme-color"][data-app-theme]'
            ? { content: '#171717' }
            : null,
      },
    },
  });
  try {
    await openNativeExternal('https://www.worldcubeassociation.org/');
    expect(ports.browser).toHaveBeenCalledExactlyOnceWith({
      url: 'https://www.worldcubeassociation.org/',
      toolbarColor: '#171717',
    });
  } finally {
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: originalDocument,
    });
  }
});

it.each(['ios', 'android'])('opens venue hotel searches on %s and preserves web fallback', async os => {
  const { hotelLinks } = await import('@cuberoot/shared/mobile-embed');
  const links = hotelLinks({ city: '广州', ids: [20, 32], qunarCity: 'guangzhou', venue: '广州 A&B + 会议中心',
    checkIn: '2026-12-30', checkOut: '2027-01-01', point: { lat: 22.965189, lon: 113.34 } });
  const platform = vi.spyOn(Capacitor, 'getPlatform').mockReturnValue(os);
  try {
    for (const href of Object.values(links)) {
      ports.launcher.mockResolvedValueOnce({ completed: false });
      await openNativeExternal(href);
      expect(ports.browser).toHaveBeenLastCalledWith({ url: href });
    }
    const [mt, ct, qunar, amap, baidu] = ports.launcher.mock.calls.map(([arg]) => new URL(arg.url));
    expect(mt.protocol).toBe('imeituan:');
    expect(mt.searchParams.get('cityId')).toBe('20');
    expect(mt.searchParams.get('q')).toBe('广州 A&B + 会议中心');
    expect(mt.searchParams.get('checkInDate')).toBe('2026-12-30');
    expect(mt.searchParams.get('checkOutDate')).toBe('2027-01-01');
    expect(ct.pathname).toBe('/hotel_inland_list');
    expect(Object.fromEntries(ct.searchParams)).toMatchObject({
      c3: '32', c24: '广州 A&B + 会议中心', c1: '20261230', c2: '20270101',
    });
    expect(qunar.protocol).toBe(os === 'ios' ? 'qunariphone:' : 'qunaraphone:');
    expect(qunar.host + qunar.pathname).toBe('hotel/list');
    expect(Object.fromEntries(qunar.searchParams)).toEqual({
      city: '广州', cityUrl: 'guangzhou', query: '广州 A&B + 会议中心', fromDate: '2026-12-30', toDate: '2027-01-01',
    });
    expect(amap.protocol).toBe(os === 'ios' ? 'iosamap:' : 'androidamap:');
    expect(amap.searchParams.get('keywords')).toBe('酒店');
    expect(amap.searchParams.get('dev')).toBe('1');
    if (os === 'ios') {
      expect(amap.hostname).toBe('arroundpoi');
      expect(amap.searchParams.get('lat')).toBe('22.965189');
      expect(amap.searchParams.get('lon')).toBe('113.34');
    } else {
      expect(Number(amap.searchParams.get('lat1'))).toBeGreaterThan(22.965189);
      expect(Number(amap.searchParams.get('lon2'))).toBeGreaterThan(113.34);
    }
    expect(baidu.searchParams.get('location')).toBe('22.965189,113.34');
    expect(baidu.searchParams.get('coord_type')).toBe('wgs84');
    ports.launcher.mockClear();
    await openNativeExternal(links.qunar.replace('guangzhou', 'guangzhou/other'));
    await openNativeExternal(links.qunar.replace('2027-01-01', '2026-12-30'));
    await openNativeExternal(links.ctrip.replace('hotels.ctrip.com', 'example.org'));
    expect(ports.launcher).not.toHaveBeenCalled();
  } finally {
    platform.mockRestore();
  }
});
