import { Check, ChevronLeft, ChevronRight, MapPin, Search } from '@app-foundation/icons/lucide';
import { useRef, useState } from 'react';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import SearchInput from '@/components/SearchInput';
import { tr } from '@/i18n/tr';
import { posters } from './space-shanghai-photos';
import { SHANGHAI_VIEWS, type ShanghaiView } from './space-shanghai';

import { areaNames, district, districts, groupCovers, keys, places, type District } from './space-shanghai-places';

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
  if (key.startsWith('tank')) return SHANGHAI_VIEWS.alibabaTanks;
  if (key.startsWith('tomson')) return SHANGHAI_VIEWS.tomson;
}
const options = keys.map(key => {
  const { zh, en } = SHANGHAI_VIEWS[key];
  const parent = building(key);
  const nearby = SHANGHAI_VIEWS[key].tour === 'waibaidu';
  const terms = [zh, en, key, parent?.zh ?? '', parent?.en ?? ''];
  if (/^(tank|alibaba|westBund)/.test(key)) terms.push('徐汇滨江','西岸','Xuhui','West Bund');
  if (key.startsWith('alibaba') && key !== 'alibabaTanks') terms.push('阿里巴巴滨江园区','阿里园区','Alibaba');
  if (key.startsWith('tank') || key === 'alibabaTanks') terms.push('上海油罐艺术中心','油罐中心','Tank Shanghai');
  if (/^westBund(Air|Heli|Apron|Bend)/.test(key)) terms.push('龙华机场','直升机','飞机','heliport','helicopter','Longhua');
  if (/^westBund(Gate|Dream|Dock|Waves)/.test(key)) terms.push('西岸梦中心','船坞','Gate M','West Bund Dream Center');
  if (/^westBund(Longteng|Crossing)/.test(key)) terms.push('龙腾大道','单车','骑行','Longteng','Cycling');
  if (key.startsWith('westBundAI')) terms.push('西岸智塔','西岸凤巢','AI Plaza','AI Tower','西岸国际人工智能中心');
  if (key==='westBundAIHotel') terms.push('上海西岸美高梅酒店','MGM Shanghai');
  if (key.startsWith('westBundLumina')) terms.push('星扬西岸中心','Lumina Shanghai');
  if (key.startsWith('westBundMedia')) terms.push('西岸传媒港','媒体港','West Bund Media Port');
  if (/^westBundMedia(Lobby|Steps)/.test(key)) terms.push('腾讯上海总部','Tencent');
  if (/^westBundMedia(Nobu|Galleries|Stair|Spiral)/.test(key)) terms.push('诺布中心','Norbuland','云绣路','Yunxiu Road');
  if (key === 'tankMeadow') terms.push('马鞭草','紫色花海','verbena');
  if (key === 'tankTulips' || key === 'tankPerennials') terms.push('郁金香','tulips','喜林草','nemophila');
  if (key === 'tankPlumes' || key === 'tankGrasses') terms.push('芒草','银色草坡','plumes','grasses');
  if (key === 'tankPoppies') terms.push('喜林草','虞美人','poppies','nemophila');
  if (key === 'tankProject') terms.push('项目空间','水泵房','project space');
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
type Area = 'all' | District;

// A short list of one-tap destinations before the building directory. The
// search field remains global, including when a single building is open.
const highlights: ShanghaiView[] = [
  'alibabaTanks','tankMeadow','alibabaRiverside','bundNorthEnd','regent','lujiazui','bundPanorama','huangpu',
];
const featuredStarts: ShanghaiView[] = ['tankMeadow','tankMist','westBundRun','regentDoor','regentLobby','creekBridge'];

function searchViews(words: string[]) {
  function directScore(row: typeof options[number]) {
    return words.reduce((score, word) => score + (row.direct.includes(word) ? 3
      : row.direct.some(term => term.startsWith(word)) ? 2
      : row.direct.some(term => term.includes(word)) ? 1 : 0), 0);
  }
  return options.filter(row => words.every(word => row.terms.some(term => term.includes(word))))
    .sort((a,b) => directScore(b) - directScore(a)).map(row => row.key);
}

function Thumbnail({ view }: { view: ShanghaiView }) {
  if (!posters.has(view) && !groupCovers.has(view)) return <MapPin size={16} aria-hidden="true"/>;
  return <img className="space-thumb" loading="lazy" alt="" width="64" height="44"
    src={'/assets/space/shanghai-v1/places/'+view+'.webp'}/>;
}

type Collection = (typeof places)[District][number];
export default function ShanghaiViews({ current, choose, starts }: {
  current?: ShanghaiView | null; choose: Choose; starts?: readonly ShanghaiView[];
}) {
  const [query, setQuery] = useState('');
  const [area, setArea] = useState<Area>(starts && current && district(current)==='west' ? 'west' : 'all');
  const [collection, setCollection] = useState<Collection | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const previousScroll = useRef(0);
  const words = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  const eligible = (key: ShanghaiView) => !starts || starts.includes(key);
  const rows = (words.length ? searchViews(words) : collection ? collection.views :
    area === 'all' ? starts ? featuredStarts : highlights : []).filter(eligible);
  const browse = !words.length && !collection;
  const hint = starts ? tr({zh:'搜索步行起点',en:'Search walking locations'})
    : tr({ zh: '搜索建筑或机位', en: 'Search buildings or views' });

  function openGroup(group: Collection) {
    previousScroll.current = list.current?.scrollTop ?? 0;
    setCollection(group);
    requestAnimationFrame(() => {
      const el = list.current;
      if (!el) return;
      el.scrollTo(0, 0);
      el.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
    });
  }
  function back() {
    const key = collection?.cover;
    setCollection(null);
    requestAnimationFrame(() => {
      const el = list.current;
      if (!el) return;
      el.scrollTop = previousScroll.current;
      el.querySelector<HTMLButtonElement>('[data-collection="'+key+'"]')?.focus({ preventScroll: true });
    });
  }
  function viewButton(key: ShanghaiView) {
    return <button type="button" className="space-shortcut" aria-current={key===current?'location':undefined}
      key={key} onClick={()=>choose(key)}>
      <Thumbnail view={key}/>
      <span>{tr(SHANGHAI_VIEWS[key])}</span>
      {key===current && <Check size={16} aria-hidden="true"/>}
    </button>;
  }
  return <div className="space-view-menu" onKeyDown={event => {
    if (!event.defaultPrevented && collection && event.key==='Escape' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      back();
    }
  }}>
    {/* allow-manual-search: Return selects the first matching view. */}
    <SearchInput className="space-view-search" value={query} withSearchIcon
      placeholder={hint} ariaLabel={hint}
      onChange={value => {
        setQuery(value);
        setCollection(null);
        list.current?.scrollTo(0, 0);
      }}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          list.current?.querySelector('button')?.focus();
        } else if (event.key === 'Enter' && rows.length) {
          event.preventDefault();
          choose(rows[0]);
        }
      }}
    />
    {browse && <LiquidGlassChips<Area> value={area} onChange={value=>{
      setArea(value);
      list.current?.scrollTo(0, 0);
    }} ariaLabel={tr({ zh: '区域', en: 'Area' })} items={[
      {value:'all',label:tr({zh:'全部',en:'All'})},
      {value:'west',label:tr(areaNames.west)},
      {value:'bund',label:tr(areaNames.bund)},
      ...(!starts ? [{value:'pudong' as const,label:tr(areaNames.pudong)}] : []),
    ]}/>}
    {collection && <button type="button" className="space-shortcut space-place-back" onClick={back}>
      <ChevronLeft aria-hidden="true"/><span>{tr(collection.title)}</span>
      <small>{tr({zh:'返回',en:'Back'})}</small>
    </button>}
    <div className="space-view-choices" ref={list} onKeyDown={event => {
      if (!(event.target instanceof HTMLButtonElement)) return;
      if (event.key === 'ArrowLeft' && collection) { event.preventDefault(); back(); return; }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
      const adjacent = buttons[buttons.indexOf(event.target) + (event.key==='ArrowDown' ? 1 : -1)];
      if (adjacent) adjacent.focus();
      else if (event.key === 'ArrowUp') list.current?.parentElement?.querySelector('input')?.focus();
    }}>
      {rows.map(viewButton)}
      {browse && districts.map(region => {
        if ((area!=='all' && area!==region) || (starts && region==='pudong')) return null;
        return <section key={region} className="space-place-area">
          {area==='all' && <h3>{tr(areaNames[region])}</h3>}
          {places[region].map(group=>{
            const views = group.views.filter(eligible);
            if (!views.length) return null;
            if (views.length===1) return viewButton(views[0]);
            return <button type="button" key={group.cover} className="space-shortcut"
              data-collection={group.cover} onClick={()=>openGroup(group)}>
              <Thumbnail view={group.cover}/>
              <span>{tr(group.title)}</span>
              <small aria-hidden="true">{views.length}</small>
              <span className="sr-only">{starts
                ? tr({zh:`${views.length} 个步行起点`,en:`${views.length} starting points`})
                : tr({zh:`${views.length} 个机位`,en:`${views.length} views`})}</span>
              <ChevronRight aria-hidden="true"/>
            </button>;
          })}
        </section>;
      })}
      {!browse && !rows.length && <div className="space-view-empty" role="status">
        {tr({ zh: '未找到匹配的机位', en: 'No matching views' })}
      </div>}
    </div>
  </div>;
}

// Previous and next stay local to the chosen neighbourhood. Don't send a
// visitor to the Bund when they are inspecting the tanks across town.
const westTour=keys.filter(key=>district(key)==='west');
export function inTour(key: ShanghaiView) { return westTour.includes(key) || tour.includes(key); }
type TourProps = {
  current: ShanghaiView; disabled: boolean; onChange: Choose;
  search?: () => void; expanded?:boolean;
};
export function BundTour({ current, disabled, onChange, search, expanded }: TourProps) {
  const group=westTour.includes(current) ? westTour : tour;
  const i=group.indexOf(current);
  if(i<0) return null;
  const previous=group[(i+group.length-1)%group.length];
  const next=group[(i+1)%group.length];
  return <div className="space-tour" role="group" aria-label={tr(SHANGHAI_VIEWS[group[0]])}>
    <button type="button" className="space-icon" disabled={disabled}
      aria-label={tr({ zh: '上一个机位', en: 'Previous camera' })} onClick={() => onChange(previous)}>
      <ChevronLeft size={18} aria-hidden="true" />
    </button>
    <button type="button" className="space-tour-current" disabled={disabled} onClick={search ?? (() => onChange(group[i]))}
      data-space-panel={search ? 'places' : undefined} aria-expanded={expanded}
      aria-label={search ? tr({zh:'黄浦江沿岸',en:'Huangpu waterfront'}) : tr({ zh: '回到这个机位', en: 'Return to this camera' })}>
      {search && <Search size={16} aria-hidden="true"/>}
      <span aria-live="polite">{tr(SHANGHAI_VIEWS[group[i]])}</span>{!search && <small>{i+1} / {group.length}</small>}
    </button>
    <button type="button" className="space-icon" disabled={disabled}
      aria-label={tr({ zh: '下一个机位', en: 'Next camera' })} onClick={() => onChange(next)}>
      <ChevronRight size={18} aria-hidden="true" />
    </button>
  </div>;
}
