import type { Msg } from '@/i18n/tr';

const ASSET_BASE = '/assets/films/almost-christmas';

type Source = { youtube: string; bilibili?: string } | { bilibili: string; youtube?: string };
export type Film = {
  slug: string;
  title: Msg;
  description: Msg;
  genre: Msg;
  date: string;
  seconds: number;
  portrait: boolean;
  sources: Source;
  poster: Msg;
  wide: string;
  // Optional title treatment from the bilingual poster.
  posterTitle?: boolean;
  stills: { src: string; alt: Msg }[];
};

// Only public releases. One entry per film, regardless of the number of platforms.
export const films: Film[] = [
  {
    slug: 'almost-christmas',
    title: { zh: '圣诞，差一点', en: 'Almost Christmas' },
    description: { zh: '离星星差一点，离你近了一点。', en: 'Just shy of the star, a little closer to you.' },
    genre: { zh: '动画短片', en: 'Animated short' },
    date: '2026-12-25',
    seconds: 20,
    portrait: true,
    sources: {
      youtube: 'https://www.youtube.com/shorts/oXt6k9sO7pQ',
      bilibili: 'https://www.bilibili.com/video/BV11dSMz6EE9/',
    },
    poster: { zh: `${ASSET_BASE}/zh.webp`, en: `${ASSET_BASE}/en.webp` },
    wide: `${ASSET_BASE}/wide.webp`,
    posterTitle: true,
    stills: [
      { src: `${ASSET_BASE}/0008.webp`, alt: { zh: '根号兽抱着金星走向圣诞树', en: 'Root Beast carrying a gold star to the tree' } },
      { src: `${ASSET_BASE}/0188.webp`, alt: { zh: '围着绿围巾的根号兽试着推动魔方', en: 'A little helper in a green scarf tries to push the cube' } },
      { src: `${ASSET_BASE}/0389.webp`, alt: { zh: '跳过一次，还是差一点', en: 'One jump and still just short' } },
      { src: `${ASSET_BASE}/0565.webp`, alt: { zh: '壁炉前，两只根号兽和粉色魔方', en: 'Two companions and a pink cube by the fire' } },
      { src: `${ASSET_BASE}/0740.webp`, alt: { zh: '站在魔方上，终于够到了树梢', en: 'The top of the tree is finally within reach' } },
      { src: `${ASSET_BASE}/0842.webp`, alt: { zh: '圣诞树顶的星星亮了', en: 'The star lights up' } },
      { src: `${ASSET_BASE}/1035.webp`, alt: { zh: '转一下，靠近一点', en: 'One turn brings them closer' } },
    ],
  },
];
films.sort((a, b) => b.date.localeCompare(a.date));
