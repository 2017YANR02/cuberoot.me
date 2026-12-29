// NOTE: bar-chart-race 横条配色 — 按大洲固定 hue + 选手 ID 微调亮度/饱和度
//   6 大洲 + Multiple Continents 各自一个固定色相;country(WCA id)→ continent 走静态映射表
//   图表与导出使用同一组底色和文字颜色。
import { customAccentColor } from '@cuberoot/shared/appearance';
import { COUNTRY_TO_CONTINENT, type Continent } from '@/lib/country-continents';

export const CONTINENT_HUE: Record<Continent, number> = {
  'Asia': 0,                  // 红
  'Europe': 220,              // 蓝
  'Africa': 30,               // 橙
  'North America': 140,       // 绿
  'South America': 280,       // 紫
  'Oceania': 180,             // 青
  'Multiple Continents': 0,   // 灰(下方特判,降饱和)
};

export function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

// Convert the generated HSL swatch to the same sRGB bytes used to choose
// the site accent foreground. Hue alone cannot account for the per-person tint.
function swatch(hue: number, saturation: number, lightness: number) {
  const amplitude = saturation * Math.min(lightness, 1 - lightness);
  function channel(offset: number) {
    const k = (offset + hue / 30) % 12;
    const value = lightness - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255).toString(16).padStart(2, '0');
  }
  return '#' + channel(0) + channel(8) + channel(4);
}

export function barColors(pid: string, country?: string | null, gold = false) {
  const hash = hashStr(pid) >>> 0;
  const continent = (country && COUNTRY_TO_CONTINENT[country]) || 'Multiple Continents';
  const hue = CONTINENT_HUE[continent];
  const colored = continent !== 'Multiple Continents' && typeof hue === 'number';
  const background = gold ? '#e9b341' : swatch(
    colored ? hue : 0,
    colored ? (55 + ((hash >>> 4) % 20)) / 100 : 0,
    (42 + hash % 16) / 100,
  );
  return { background, color: customAccentColor(background)!.foreground! };
}
