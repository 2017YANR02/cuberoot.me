// Only generated provider URLs are used as iframe sources. Direct media uses native elements.
export type TeacherWidgetSource =
  | { type: 'audio' | 'video' | 'image' | 'embed' | 'github' | 'link'; src: string; href: string; media?: 'audio' | 'video' }
  | { type: 'map'; src: string; href: string; coordinates: [number, number] };

function mapSource(lat: number, lon: number): TeacherWidgetSource | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) return null;
  const bbox = [Math.max(-180, lon - .015), lat - .009, Math.min(180, lon + .015), lat + .009].join(',');
  return { type: 'map', coordinates: [lat, lon], src: `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`,
    href: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}` };
}

export function teacherWidgetSource(input: string): TeacherWidgetSource | null;
export function teacherWidgetSource(kind: string, input: string): TeacherWidgetSource | null;
export function teacherWidgetSource(kindOrInput: string, input?: string): TeacherWidgetSource | null {
  const raw = (input ?? kindOrInput).trim();
  if (!raw || raw.length > 2000) return null;
  const pair = raw.match(/^(-?\d{1,3}(?:\.\d+)?)\s*[,，]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (pair) return mapSource(Number(pair[1]), Number(pair[2]));

  const username = raw.replace(/^(?:https:\/\/(?:www\.)?github\.com\/|@)/i, '').replace(/\/$/, '');
  if (/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(username))
    return { type: 'github', src: `https://ghchart.rshah.org/${username}`, href: `https://github.com/${username}` };
  let url: URL;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const { hostname, pathname, href } = url;
  if (hostname === 'www.openstreetmap.org' || hostname === 'openstreetmap.org') {
    const lat = url.searchParams.get('mlat'), lon = url.searchParams.get('mlon');
    const coords = url.hash.match(/^#map=\d+\/(-?[\d.]+)\/(-?[\d.]+)/);
    if (lat && lon) return mapSource(Number(lat), Number(lon));
    if (coords) return mapSource(Number(coords[1]), Number(coords[2]));
  }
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
