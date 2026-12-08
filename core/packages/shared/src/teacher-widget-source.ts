// Only generated provider URLs are used as iframe sources. Direct media uses native elements.
export type TeacherContactChannel = 'wechat' | 'qq' | 'mailto' | 'tel';

export type TeacherWidgetSource =
  | { type: 'contact'; channel: TeacherContactChannel; value: string; src: string; href: string }
  | { type: 'cuberoot'; resource: 'courses' | 'course' | 'scripts'; courseId?: string; src: string; href: string }
  | { type: 'audio' | 'video' | 'image' | 'embed' | 'github' | 'link'; src: string; href: string; media?: 'audio' | 'video'; provider?: 'bilibili' | 'douyin' }
  | { type: 'map'; src: string; href: string; coordinates: [number, number] };

function mapSource(lat: number, lon: number): TeacherWidgetSource | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) return null;
  const bbox = [Math.max(-180, lon - .015), lat - .009, Math.min(180, lon + .015), lat + .009].join(',');
  return { type: 'map', coordinates: [lat, lon], src: `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`,
    href: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}` };
}

function contactSource(channel: TeacherContactChannel, input: string): TeacherWidgetSource | null {
  const text = input.trim();
  const value = channel === 'tel' ? text.replace(/[ ().-]/g, '') : text;
  const valid = {
    wechat: /^[a-z][a-z0-9_-]{5,19}$/i,
    qq: /^[1-9]\d{4,11}$/,
    mailto: /^[a-z0-9!#$&'*+_=`{|}~-]+(?:\.[a-z0-9!#$&'*+_=`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i,
    tel: /^(?:\+[1-9]\d{6,14}|\d{7,15})$/,
  };
  if (!valid[channel].test(value) || (channel === 'tel' && !/^[+\d ().-]+$/.test(text))) return null;
  const src = `${channel}:${value}`;
  const href = channel === 'mailto' ? `mailto:${encodeURIComponent(value).replace('%40', '@')}` : src;
  return { type: 'contact', channel, value, src, href };
}

function cubeRootSource(resource: 'courses' | 'course' | 'scripts', courseId?: string): TeacherWidgetSource {
  const src = `cuberoot:${resource}${courseId ? `/${courseId}` : ''}`;
  const href = resource === 'scripts' ? 'https://cuberoot.me/teachers/scripts'
    : `https://cuberoot.me/platform/courses${courseId ? `/${courseId}` : ''}`;
  return { type: 'cuberoot', resource, courseId, src, href };
}

const githubUser = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i;

const coordinate = '-?\\d{1,3}(?:\\.\\d+)?';
const coordinates = new RegExp(`^(${coordinate})(?:\\s*[,，]\\s*|\\s+)(${coordinate})$`);

function readMapPair(value: string | null) {
  const pair = value?.trim().match(coordinates);
  return pair ? mapSource(Number(pair[1]), Number(pair[2])) : null;
}

export function teacherWidgetSource(input: string): TeacherWidgetSource | null;
export function teacherWidgetSource(kind: string, input: string): TeacherWidgetSource | null;
export function teacherWidgetSource(kindOrInput: string, input?: string): TeacherWidgetSource | null {
  const raw = (input ?? kindOrInput).trim();
  if (!raw || raw.length > 2000) return null;
  const contact = /^(wechat|qq|mailto|tel):(.*)$/i.exec(raw);
  if (contact) return contactSource(contact[1].toLowerCase() as TeacherContactChannel, contact[2]);
  if (!/[:/]/.test(raw) && raw.includes('@') && !raw.startsWith('@')) return contactSource('mailto', raw);
  if (/^(?:\+\d|\d{10,15}$|[\d(].*[ ().-])/.test(raw) && /^[+\d ().-]+$/.test(raw)) {
    if (!coordinates.test(raw)) return contactSource('tel', raw);
  }
  if (/^cuberoot:(courses|scripts)$/i.test(raw)) return cubeRootSource(raw.slice(9).toLowerCase() as 'courses' | 'scripts');
  const course = /^(?:cuberoot:course\/|(?:https:\/\/(?:www\.)?cuberoot\.me)?\/(?:zh\/)?platform\/courses\/)([a-z0-9_-]{1,128})(?:\/(?:learn|sections)\/[a-z0-9_-]+)?\/?(?:[?#][^\s]*)?$/i.exec(raw);
  if (course) return cubeRootSource('course', course[1]);
  if (coordinates.test(raw)) return readMapPair(raw);

  const username = raw.replace(/^(?:https:\/\/(?:www\.)?github\.com\/|@)/i, '').replace(/\/$/, '');
  if (githubUser.test(username))
    return { type: 'github', src: `https://ghchart.rshah.org/${username}`, href: `https://github.com/${username}` };
  let url: URL;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const { hostname, pathname, href } = url;
  if (hostname === 'github.com' || hostname === 'www.github.com') {
    const name = pathname.slice(1).replace(/\/$/, '');
    if (githubUser.test(name)) return { type: 'github', src: `https://ghchart.rshah.org/${name}`, href: `https://github.com/${name}` };
  }
  if (hostname === 'www.openstreetmap.org' || hostname === 'openstreetmap.org') {
    const lat = url.searchParams.get('mlat'), lon = url.searchParams.get('mlon');
    const coords = url.hash.match(/^#map=\d+\/(-?[\d.]+)\/(-?[\d.]+)/);
    if (lat && lon) return mapSource(Number(lat), Number(lon));
    if (coords) return mapSource(Number(coords[1]), Number(coords[2]));
  }
  if (['google.com', 'www.google.com', 'maps.google.com'].includes(hostname) &&
    (hostname === 'maps.google.com' || /^\/maps(?:\/|$)/.test(pathname))) {
    const pathPair = pathname.match(/\/@(-?[\d.]+,-?[\d.]+)(?:,|\/|$)/)?.[1] ?? null;
    const map = readMapPair(pathPair) ?? readMapPair(url.searchParams.get('q')) ?? readMapPair(url.searchParams.get('ll'));
    if (map) return map;
  }
  if (hostname === 'maps.apple.com') {
    const map = readMapPair(url.searchParams.get('ll')) ?? readMapPair(url.searchParams.get('q'));
    if (map) return map;
  }

  // These providers use a cover and an outbound link in the client.
  const bili = (['bilibili.com', 'www.bilibili.com', 'm.bilibili.com'].includes(hostname) && /^\/video\/BV[A-Za-z0-9]+\/?$/.test(pathname))
    || (hostname === 'b23.tv' && /^\/[A-Za-z0-9_-]+\/?$/.test(pathname));
  if (bili) return { type: 'embed', media: 'video', provider: 'bilibili', src: href, href };
  const douyin = (['douyin.com', 'www.douyin.com'].includes(hostname) && /^\/(?:video|note)\/\d+\/?$/.test(pathname))
    || (['m.iesdouyin.com', 'v.douyin.com'].includes(hostname) && pathname !== '/');
  if (douyin) return { type: 'embed', media: 'video', provider: 'douyin', src: href, href };

  if (/\.(mp3|m4a|aac|oga|ogg|wav|flac)$/i.test(pathname)) return { type: 'audio', src: href, href };
  if (/\.(jpg|jpeg|png|webp|gif|avif)$/i.test(pathname)) return { type: 'image', src: href, href };
  if (/\.(mp4|webm|ogv|mov)$/i.test(pathname)) return { type: 'video', src: href, href };
  const track = pathname.match(/^\/(?:intl-[a-z]+\/)?(?:embed\/)?(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)\/?$/);
  if (hostname === 'open.spotify.com' && track) return { type: 'embed', media: 'audio', src: `https://open.spotify.com/embed/${track[1]}/${track[2]}`, href };
  if (['music.apple.com', 'embed.music.apple.com'].includes(hostname) && /^\/[a-z]{2}\/(album|playlist|song)\//.test(pathname))
    return { type: 'embed', media: 'audio', src: `https://embed.music.apple.com${pathname}${url.search}`, href };
  if (hostname === 'soundcloud.com' && /^\/[^/]+\/[^/]+/.test(pathname))
    return { type: 'embed', media: 'audio', src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(href)}`, href };
  const youtube = hostname === 'youtu.be' ? pathname.slice(1) : ['youtube.com', 'www.youtube.com', 'www.youtube-nocookie.com'].includes(hostname)
    ? (pathname === '/watch' ? url.searchParams.get('v') : pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1]) : null;
  if (youtube && /^[\w-]{11}$/.test(youtube)) return { type: 'embed', media: 'video', src: `https://www.youtube-nocookie.com/embed/${youtube}`, href };
  const vimeo = pathname.match(/^\/(?:video\/)?(\d+)\/?$/);
  if (vimeo && ['vimeo.com', 'player.vimeo.com'].includes(hostname))
    return { type: 'embed', media: 'video', src: `https://player.vimeo.com/video/${vimeo[1]}`, href };
  return { type: 'link', src: href, href };
}
