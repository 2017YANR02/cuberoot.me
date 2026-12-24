import { ChevronLeft, ChevronRight, MapPin } from '@app-foundation/icons/lucide';
import { useRef, useState } from 'react';
import { CompactSelect } from '@/components/CompactSelect';
import SearchInput from '@/components/SearchInput';
import { tr } from '@/i18n/tr';
import { SHANGHAI_VIEWS, type ShanghaiView } from './space-shanghai';

const keys = Object.keys(SHANGHAI_VIEWS) as ShanghaiView[];
const tour = keys.filter(key => SHANGHAI_VIEWS[key].tour === 'waibaidu');
function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().replace(/[\s'-]/g, '');
}

// Keep both names searchable whichever language the page uses. Include
// the building name when a close-up is labelled only by the floor or detail.
function building(key: ShanghaiView) {
  if (key.startsWith('regent')) return SHANGHAI_VIEWS.regent;
  if (key.startsWith('broadway')) return SHANGHAI_VIEWS.broadway;
  if (key.startsWith('union')) return SHANGHAI_VIEWS.unionChurch;
  if (key.startsWith('creek')) return SHANGHAI_VIEWS.creekPark;
  if (key.startsWith('redHall')) return SHANGHAI_VIEWS.redHall;
  if (key.startsWith('reception')) return SHANGHAI_VIEWS.receptionHall;
  if (key.startsWith('heroes')) return SHANGHAI_VIEWS.heroes;
  if (key.startsWith('waitanyuan')) return SHANGHAI_VIEWS.waitanyuan;
  if (key.startsWith('panorama')) return SHANGHAI_VIEWS.panorama;
  if (key.startsWith('quay')) return SHANGHAI_VIEWS.suzhouQuay;
  if (key.startsWith('astor')) return SHANGHAI_VIEWS.astor;
  if (key.startsWith('consulate')) return SHANGHAI_VIEWS.consulate;
  if (key.startsWith('waibaidu')) return SHANGHAI_VIEWS.waibaidu;
  if (key.startsWith('swfc')) return SHANGHAI_VIEWS.swfc;
  if (key.startsWith('jinmao')) return SHANGHAI_VIEWS.jinmao;
  if (/^(tower|shanghai(?!Arch|Star))/.test(key)) return SHANGHAI_VIEWS.shanghaiTower;
  if (key.startsWith('shimao')) return SHANGHAI_VIEWS.shimaoRiver;
  if (key.startsWith('tomson')) return SHANGHAI_VIEWS.tomson;
}
const options = keys.map(key => {
  const { zh, en } = SHANGHAI_VIEWS[key];
  const parent = building(key);
  const nearby = SHANGHAI_VIEWS[key].tour === 'waibaidu';
  const terms = [zh, en, key, parent?.zh ?? '', parent?.en ?? ''];
  if (nearby) terms.push(SHANGHAI_VIEWS.bundNorthEnd.zh, SHANGHAI_VIEWS.bundNorthEnd.en);
  if (key.startsWith('waitanyuan')) terms.push('外滩源一号','原英国领事馆','former british consulate');
  if (key.startsWith('consulate')) terms.push(SHANGHAI_VIEWS.consulateGable.zh);
  if (key.startsWith('union')) terms.push('新天安堂', '不止空间', '原教会公寓', 'union church');
  if (key.startsWith('creek')) terms.push('苏州河口', '外白渡桥', 'suzhou creek', 'waibaidu');
  if (key.startsWith('redHall')) terms.push('北外滩', '黄浦路106号', '红楼', '灰楼', 'red house', 'grey house');
  if (key.startsWith('reception')) terms.push('北外滩', '世界会客厅', 'grand halls');
  if (key.startsWith('astor')) terms.push(SHANGHAI_VIEWS.astorGate.zh, SHANGHAI_VIEWS.astorGate.en,
    '中国证券博物馆', '浦江饭店', '孔雀厅', '上交所', 'peacock hall', 'securities museum');
  return { key, terms: terms.map(normalize), direct: [zh, en, key].map(normalize) };
});

type Choose = (view: ShanghaiView) => void;
function ViewList({ choose }: { choose: Choose }) {
  const [query, setQuery] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const words = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  function directScore(row: typeof options[number]) {
    return words.reduce((score, word) => score + (row.direct.includes(word) ? 2
      : row.direct.some(term => term.includes(word)) ? 1 : 0), 0);
  }
  const rows = words.length
    ? options.filter(row => words.every(word => row.terms.some(term => term.includes(word))))
      .sort((a, b) => directScore(b) - directScore(a))
    : options;
  const hint = tr({ zh: '搜索建筑或机位', en: 'Search buildings or views' });
  return <>
    {/* allow-manual-search: Typing filters views immediately. Enter selects the first visible camera. */}
    <SearchInput className="space-view-search" value={query} withSearchIcon
      placeholder={hint} ariaLabel={hint}
      onChange={value => {
        setQuery(value);
        if (list.current) list.current.scrollTop = 0;
      }}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing || event.keyCode === 229 || !rows.length) return;
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          list.current?.querySelector('button')?.focus();
        } else if (event.key === 'Enter') {
          event.preventDefault();
          choose(rows[0].key);
        }
      }}
    />
    <div className="compact-select-options space-view-choices" ref={list} onKeyDown={event => {
      if (!(event.target instanceof HTMLButtonElement)) return;
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      const adjacent = event.key === 'ArrowDown' ? event.target.nextElementSibling : event.target.previousElementSibling;
      if (adjacent instanceof HTMLButtonElement) adjacent.focus();
      else if (event.key === 'ArrowUp') list.current?.previousElementSibling?.querySelector('input')?.focus();
    }}>
      {rows.map(({ key }) => <button className="compact-select-option" type="button"
        key={key} onClick={() => choose(key)}>{tr(SHANGHAI_VIEWS[key])}</button>)}
      {!rows.length && <div className="space-view-empty" role="status">
        {tr({ zh: '未找到匹配的机位', en: 'No matching views' })}
      </div>}
    </div>
  </>;
}

// The ordered presets double as a short, local walking tour. Keep the
// ordinary waterfront picker and cruise independently accessible.
type TourProps = { current?: ShanghaiView | null; disabled: boolean; onChange: Choose };
export function BundTour({ current, disabled, onChange }: TourProps) {
  if (!tour.length) return null;
  const i = current ? tour.indexOf(current) : -1;
  if (i < 0) return <button className="space-destination space-tour-start" type="button"
    disabled={disabled} onClick={() => onChange(tour[0])}>
    <MapPin size={15} aria-hidden="true" />{tr(SHANGHAI_VIEWS[tour[0]])}
  </button>;
  const previous = tour[(i + tour.length - 1) % tour.length];
  const next = tour[(i + 1) % tour.length];
  const title = tr(SHANGHAI_VIEWS[tour[i]]);
  return <div className="space-tour" role="group" aria-label={tr(SHANGHAI_VIEWS[tour[0]])}>
    <button type="button" className="space-tour-button" disabled={disabled} title={tr(SHANGHAI_VIEWS[previous])}
      aria-label={tr({ zh: '上一个机位', en: 'Previous camera' })} onClick={() => onChange(previous)}>
      <ChevronLeft size={17} aria-hidden="true" />
    </button>
    <button type="button" className="space-tour-button space-tour-current" disabled={disabled} onClick={() => onChange(tour[i])}
      title={tr({ zh: '回到这个机位', en: 'Return to this camera' })}>
      <span aria-live="polite">{title}</span><span>{i + 1} / {tour.length}</span>
    </button>
    <button type="button" className="space-tour-button" disabled={disabled} title={tr(SHANGHAI_VIEWS[next])}
      aria-label={tr({ zh: '下一个机位', en: 'Next camera' })} onClick={() => onChange(next)}>
      <ChevronRight size={17} aria-hidden="true" />
    </button>
  </div>;
}

export default function ShanghaiViews({ disabled, onChange }: { disabled: boolean; onChange: Choose }) {
  const label = tr({ zh: '黄浦江沿岸', en: 'Huangpu waterfront' });
  return <CompactSelect<ShanghaiView> label={label} ariaLabel={label} showArrow disabled={disabled}
    items={[]} onChange={onChange} popupClassName="space-view-menu"
    panelContent={close => <ViewList choose={view => { close(); onChange(view); }} />} />;
}
