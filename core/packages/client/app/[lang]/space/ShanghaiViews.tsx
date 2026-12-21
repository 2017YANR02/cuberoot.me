import { useRef, useState } from 'react';
import { CompactSelect } from '@/components/CompactSelect';
import SearchInput from '@/components/SearchInput';
import { tr } from '@/i18n/tr';
import { SHANGHAI_VIEWS, type ShanghaiView } from './space-shanghai';

const keys = Object.keys(SHANGHAI_VIEWS) as ShanghaiView[];
function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().replace(/[\s'-]/g, '');
}

// Keep both names searchable whichever language the page uses. Include
// the building name when a close-up is labelled only by the floor or detail.
function building(key: ShanghaiView) {
  if (key.startsWith('swfc')) return SHANGHAI_VIEWS.swfc;
  if (key.startsWith('jinmao')) return SHANGHAI_VIEWS.jinmao;
  if (/^(tower|shanghai(?!Arch|Star))/.test(key)) return SHANGHAI_VIEWS.shanghaiTower;
  if (key.startsWith('shimao')) return SHANGHAI_VIEWS.shimaoRiver;
  if (key.startsWith('tomson')) return SHANGHAI_VIEWS.tomson;
}
const options = keys.map(key => {
  const { zh, en } = SHANGHAI_VIEWS[key];
  const parent = building(key);
  const terms = [zh, en, key, parent?.zh ?? '', parent?.en ?? ''].map(normalize);
  return { key, terms };
});

type Choose = (view: ShanghaiView) => void;
function ViewList({ choose }: { choose: Choose }) {
  const [query, setQuery] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const words = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  const rows = words.length
    ? options.filter(row => words.every(word => row.terms.some(term => term.includes(word))))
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

export default function ShanghaiViews({ disabled, onChange }: { disabled: boolean; onChange: Choose }) {
  const label = tr({ zh: '黄浦江沿岸', en: 'Huangpu waterfront' });
  return <CompactSelect<ShanghaiView> label={label} ariaLabel={label} showArrow disabled={disabled}
    items={[]} onChange={onChange} popupClassName="space-view-menu"
    panelContent={close => <ViewList choose={view => { close(); onChange(view); }} />} />;
}
