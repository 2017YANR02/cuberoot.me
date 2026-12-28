import { flagHtml } from '@/components/Flag';
import { compHref } from '@/lib/comp-link';
import { localizeCity } from '@/lib/city-localize';
import { decodeEntities } from '@/lib/comp-localize';
import { formatDateRangeIso } from '@/lib/wca-date';
import { tr } from '@/i18n/tr';

export function globeHref(id: string, zh: boolean): string {
  const prefix = zh ? '/zh' : /^\/en(?:\/|$)/.test(window.location.pathname) ? '/en' : '';
  return prefix + compHref(encodeURIComponent(id));
}

// MapLibre owns these nodes. Append competition data as text, even after entity decoding.
export function competitionPopup(
  p: Record<string, unknown>, zh: boolean,
  name: (id: string, name: string, zh: boolean, date: string) => string,
  cityZh?: string, navigate?: (href: string) => void,
) {
  const id = String(p.id ?? '');
  const iso = String(p.country_iso2 ?? p.country ?? '');
  const start = String(p.start_date ?? '');
  const count = Number(p.stack_count);
  const root = document.createElement('div');
  root.className = 'mlp';
  const title = document.createElement(navigate ? 'a' : 'div');
  title.className = 'mlp-name';
  if (navigate && title instanceof HTMLAnchorElement) {
    const href = globeHref(id, zh);
    title.classList.add('mlp-name-link');
    title.href = href;
    title.addEventListener('click', e => { e.preventDefault(); navigate(href); });
  }
  if (/^[a-z]{2}$/i.test(iso)) {
    title.innerHTML = flagHtml(iso, { spanClassName: 'flag-span', imgClassName: 'flag-img' });
    title.append(' ');
  }
  if (p.index != null) title.append(`#${Number(p.index) + 1} `);
  title.append(count > 1 ? tr({ zh: `${count} 场比赛`, en: `${count} competitions` })
    : name(id, String(p.name ?? ''), zh, start));
  const meta = document.createElement('div');
  meta.className = 'mlp-meta';
  meta.textContent = zh && cityZh ? decodeEntities(cityZh) : localizeCity(decodeEntities(String(p.city ?? '')), zh, iso);
  if (!(count > 1) && start) {
    const date = document.createElement('span');
    date.className = 'mlp-date';
    date.textContent = formatDateRangeIso(start, String(p.end_date || start));
    meta.append(document.createElement('br'), date);
  }
  root.append(title, meta);
  return root;
}
