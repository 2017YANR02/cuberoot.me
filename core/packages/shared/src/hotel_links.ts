import { isValidIsoDate } from './iso-date';

// The web page and the installed hosts exchange only ordinary HTTPS links.
// Rebuild each native target from an exact endpoint, never a caller-supplied scheme.
const endpoints = {
  meituan: 'https://i.meituan.com/awp/h5/hotel/search/search.html',
  ctrip: 'https://hotels.ctrip.com/hotels/list',
  qunar: 'https://travelnews.qunar.com/hotel',
  amap: 'https://uri.amap.com/search',
  baidu: 'https://api.map.baidu.com/place/search',
};
export type HotelProvider = keyof typeof endpoints;
export type HotelPoint = { lat: number; lon: number };

export function hotelPoint(lat: unknown, lon: unknown): HotelPoint | undefined {
  if (typeof lat === 'number' && lat >= 17 && lat <= 55 && typeof lon === 'number' && lon >= 72 && lon <= 136) {
    return { lat, lon };
  }
}

export function hotelLinks({ city, ids, qunarCity, venue, checkIn, checkOut, point }: {
  city: string; ids?: readonly [number, number]; qunarCity?: string; venue: string;
  checkIn: string; checkOut: string; point?: HotelPoint;
}): Record<HotelProvider, string> {
  const keyword = venue.includes(city) ? venue : city + ' ' + venue;
  const search = keyword + '附近酒店';
  // Ctrip's desktop list parser uses ~, * and comma as filter delimiters.
  const filter = keyword.replace(/[,~*|]/g, ' ').trim();
  function href(provider: HotelProvider, params: Record<string, string>) {
    return endpoints[provider] + '?' + new URLSearchParams(params).toString().replaceAll('+', '%20');
  }
  return {
    meituan: href('meituan', {
      ...(ids && { cityId: String(ids[0]) }), keyword,
      // Their H5 form parses ISO dates at UTC midnight, which shifts the day west of UTC.
      checkIn: checkIn.replaceAll('-', '/'), checkOut: checkOut.replaceAll('-', '/'),
    }),
    ctrip: href('ctrip', {
      ...(ids && { cityId: String(ids[1]) }), countryId: '1', provinceId: '0', districtId: '0',
      flexType: '1', keyword, checkin: checkIn, checkout: checkOut,
      ...(filter && filter.length <= 48 && { listFilters: '30~' + filter + '*30*' + filter }),
    }),
    // Qunar's website lists hotels by city. Keep the app-only search in the
    // fragment so the fallback site doesn't receive the venue or travel dates.
    qunar: endpoints.qunar + (qunarCity ? '/city/' + qunarCity : '') + '#'
      + new URLSearchParams({ city, fromDate: checkIn, toDate: checkOut, query: keyword }),
    // Web Amap ignores center on desktop. Keep a venue-specific keyword there.
    amap: href('amap', { keyword: search, city, src: 'cuberoot', callnative: '0' })
      + (point ? '#hotel=' + point.lat + ',' + point.lon : ''),
    baidu: href('baidu', {
      query: point ? '酒店' : search, region: city, output: 'html', src: 'webapp.cuberoot.web',
      ...(point && { location: point.lat + ',' + point.lon, coord_type: 'wgs84', radius: '3000' }),
    }),
  };
}

export function hotelAppUrl(url: URL, platform: string): string | undefined {
  if (url.username || url.password || (platform !== 'ios' && platform !== 'android')) return;
  const endpoint = url.origin + url.pathname;
  const ios = platform === 'ios';
  const params = url.searchParams;
  const keyword = params.get('keyword');
  const city = params.get('cityId');
  if ((endpoint === endpoints.meituan || endpoint === endpoints.ctrip) && keyword) {
    const mt = endpoint === endpoints.meituan;
    const start = params.get(mt ? 'checkIn' : 'checkin')?.replaceAll('/', '-');
    const end = params.get(mt ? 'checkOut' : 'checkout')?.replaceAll('/', '-');
    if (!start || !end || !isValidIsoDate(start) || !isValidIsoDate(end) || end <= start) return;
    const id = city && /^\d{1,8}$/.test(city) ? city : '';
    const q = encodeURIComponent(keyword);
    if (mt) {
      return 'imeituan://www.meituan.com/hotel/search?q=' + q + (id ? '&cityId=' + id : '')
        + '&checkInDate=' + start + '&checkOutDate=' + end;
    }
    return 'ctrip://wireless/hotel_inland_list?c24=' + q + (id ? '&c3=' + id : '')
      + '&c1=' + start.replaceAll('-', '') + '&c2=' + end.replaceAll('-', '');
  }
  if (endpoint === endpoints.qunar || endpoint.startsWith(endpoints.qunar + '/city/')) {
    const slug = endpoint.slice((endpoints.qunar + '/city/').length);
    if (endpoint !== endpoints.qunar && !/^[a-z0-9_]+$/.test(slug)) return;
    const search = new URLSearchParams(url.hash.slice(1));
    const name = search.get('city');
    const query = search.get('query');
    const start = search.get('fromDate');
    const end = search.get('toDate');
    if (!name || !query || !start || !end || !isValidIsoDate(start) || !isValidIsoDate(end) || end <= start) return;
    const target = new URLSearchParams({
      city: name, ...(slug && { cityUrl: slug }), fromDate: start, toDate: end, query,
    });
    return (ios ? 'qunariphone' : 'qunaraphone') + '://hotel/list?' + target.toString().replaceAll('+', '%20');
  }
  if (endpoint === endpoints.amap && keyword?.endsWith('附近酒店')) {
    const [lat, lon] = url.hash.slice('#hotel='.length).split(',').map(Number);
    if (url.hash.startsWith('#hotel=') && hotelPoint(lat, lon)) {
      const hotels = encodeURIComponent('酒店');
      if (ios) return 'iosamap://arroundpoi?sourceApplication=cuberoot&keywords=' + hotels
        + '&lat=' + lat + '&lon=' + lon + '&dev=1';
      const dx = 0.027 / Math.cos(lat * Math.PI / 180);
      return 'androidamap://poi?sourceApplication=cuberoot&keywords=' + hotels
        + '&lat1=' + (lat + 0.027) + '&lon1=' + (lon - dx)
        + '&lat2=' + (lat - 0.027) + '&lon2=' + (lon + dx) + '&dev=1';
    }
    return (ios ? 'iosamap://poi?sourceApplication=cuberoot&name=' : 'androidamap://poi?sourceApplication=cuberoot&keywords=')
      + encodeURIComponent(keyword) + '&dev=0';
  }
  if (endpoint === endpoints.baidu) {
    const query = params.get('query');
    const [lat, lon] = (params.get('location') || '').split(',').map(Number);
    const nearby = query === '酒店' && hotelPoint(lat, lon) && params.get('coord_type') === 'wgs84';
    if (!query || (!nearby && !query.endsWith('附近酒店'))) return;
    return 'baidumap://map/place/search?query=' + encodeURIComponent(query)
      + (nearby ? '&location=' + lat + ',' + lon + '&coord_type=wgs84&radius=3000' : '')
      + '&region=' + encodeURIComponent(params.get('region') || '') + '&src=' + (ios ? 'ios' : 'andr') + '.cuberoot.web';
  }
}
