import { localizeCity } from '@cuberoot/shared/city-localize';
import { localizeCompName } from '@cuberoot/shared/comp-localize';
import { formatDateRangeIso } from '@cuberoot/shared/iso-date';
import { requestJson } from './auth';
import { getMiniProgramLocale } from './i18n';

interface Announcement {
  id: string;
  name: string;
  name_zh?: string | null;
  city: string;
  country?: string;
  start_date: string;
  end_date: string;
}

export async function fetchAnnouncedCompetitions() {
  const { comps } = await requestJson<{ comps: Announcement[] }>('/comp/announced');
  const chinese = getMiniProgramLocale() === 'zh';
  return comps.map(comp => ({
    id: comp.id,
    title: localizeCompName(comp.id, comp.name, chinese, { explicitNameZh: comp.name_zh, date: comp.start_date }),
    detail: [formatDateRangeIso(comp.start_date, comp.end_date), localizeCity(comp.city, chinese, comp.country)].filter(Boolean).join(' '),
  }));
}
