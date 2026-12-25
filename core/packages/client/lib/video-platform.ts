// Keep regional defaults identical for original films and reconstruction videos.
export function videoPlatformOrder(country: string | null): ['bilibili' | 'youtube', ...string[]] {
  return country === 'cn'
    ? ['bilibili', 'douyin', 'youtube', 'other']
    : ['youtube', 'bilibili', 'douyin', 'other'];
}

export const videoPlatformLogos = {
  youtube: '/assets/youtube_logo.svg',
  bilibili: '/assets/bilibili_logo.svg',
  douyin: '/assets/douyin_logo.svg',
};
