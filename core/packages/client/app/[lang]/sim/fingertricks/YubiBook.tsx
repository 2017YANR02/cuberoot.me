import { useEffect, useRef, useState } from 'react';
import { persistItem } from '@/lib/safe-storage';
import SearchInput from '@/components/SearchInput';
import BoolToggle from '@/components/BoolToggle';
import { CompactSelect } from '@/components/CompactSelect';
import { caseLabel, useFingerT } from './finger-locale';
import { useYubiData } from './yubi';
import { RecordingNote } from './YubiTools';
import type { Api, Case, Runtime } from './yubi-types';

const families = ['', 'f2l', 'oll', 'pll', 'edge', 'corner', 'parity', 'll', 'bld'];
const familyKey = 'sim.fingertricks.yubi.family';
function lastFamily() {
  try {
    const value = localStorage.getItem(familyKey);
    return value && families.includes(value) ? value : '';
  } catch { return ''; }
}
async function load(lib: Runtime, api: Api) {
  // A recording is optional. A failed recording download must not hide
  // the case list or silently substitute a model for a requested replay.
  const [book, response] = await Promise.all([lib.loadMassan().catch(() => null), api('/api/label-tasks')]);
  if (!response.ok) throw Error();
  const { tasks }: { tasks: Case[] } = await response.json();
  return { book, tasks: tasks.map(lib.withoutLeadingY), source: new Map(tasks.map(row => [row.id, row.alg])), lib };
}

export default function YubiBook({ select, recorded, setRecorded, api, filter, setFilter, active }: {
  filter: string; setFilter(value: string): void; active?: string;
  select(id: string, alg: string, useRecording: boolean): void; recorded: boolean; setRecorded(value: boolean): void; api?: Api;
}) {
  const t = useFingerT();
  const list = useRef<HTMLDivElement>(null);
  const [family, setFamily] = useState(lastFamily);
  const { data, error, retry } = useYubiData(load, api);
  useEffect(() => {
    if (!data || !active) return;
    const panel = list.current;
    const selected = panel?.querySelector<HTMLElement>('[aria-current=true]');
    if (panel && selected) panel.scrollTop += selected.getBoundingClientRect().top - panel.getBoundingClientRect().top;
  }, [active, data]);
  if (error) return <p role="alert">{t('指法记录加载失败', 'Could not load recorded paths', '記録を読み込めませんでした')}
    <button data-finger-control data-ft-button onClick={retry}>{t('重试', 'Retry')}</button></p>;
  if (!data) return <p role="status">{t('加载公式库…', 'Loading algorithms…')}</p>;
  const { lib, book, tasks, source } = data;
  const rows = lib.filterTasks(tasks.map(row => ({ ...row, name: [row.name, caseLabel(row.id, t), book?.cases[row.id]?.alg, source.get(row.id)].join(' ') })), family, filter);
  const items = families.map(value => ({
    value, label: !value ? t('全部', 'All', 'すべて') : ['edge', 'corner', 'parity'].includes(value)
      ? caseLabel(value + ':', t).trim() : value.toUpperCase(),
  }));
  return <div className="ft-book">
    <div className="yf-search">
      <CompactSelect value={family} items={items} onChange={value => { setFamily(value); persistItem(familyKey, value); }} label={items.find(i => i.value === family)!.label}
        ariaLabel={t('案例分类', 'Case family', '種類')}/>
      <SearchInput value={filter} onChange={setFilter} ariaLabel={t('查找案例', 'Search cases', 'ケースを検索')}
        placeholder={t('名称、公式或 ID', 'Name, algorithm or ID', '名前、手順、ID')}/>
    </div>
    <div className="ft-compare">
      <BoolToggle label={t('显示藤原指法', 'Show Fujiwara’s recordings', 'まっさんの指遣いを表示')} value={recorded} onChange={setRecorded}/>
      <span>{rows.length} / {tasks.length}</span>
    </div>
    <div className="ft-results" ref={list} key={family + filter}>
      {!book && <p role="alert">{t('实录加载失败，仍可用模型搜索。', 'Recordings could not load. Model search is still available.', '記録を読み込めませんでした。モデル探索は利用できます。')}
        <button data-finger-control data-ft-button onClick={retry}>{t('重试', 'Retry')}</button></p>}
      {recorded && book && <RecordingNote/>}
      {!rows.length && <p>{t('没有匹配的记录', 'No matching records', '該当する記録はありません')}</p>}
      {rows.map(({ id, alg, support, family, verified }) => {
        const entry = book?.cases[id];
        const useRecord = recorded && entry;
        return <div key={id} className="ft-saved">
          <button data-finger-control data-ft-button disabled={recorded && !book} aria-current={active === id || undefined} title={[id, ['f2l', 'oll', 'pll'].includes(family)
            ? 'SpeedCubeDB ' + (support ?? '') + t(' 票', ' votes', '票')
            : 'Manmade Top1 ' + (support ?? '') + t(' 人', ' cubers', '人'),
            verified && t('已验证', 'Verified', '検証済み')].filter(Boolean).join('  ')} onClick={() => select(id, useRecord ? entry.alg : alg, !!useRecord)}>
            <span>{caseLabel(id, t)}　{book && !entry ? t('暂无实录，使用模型', 'No recording, use model', '記録なし、モデルで探索')
              : useRecord ? t('实录', 'Recorded', '記録') + ' × ' + entry.paths.length : t('模型搜索', 'Model', 'モデル')}</span>
            <b>{useRecord ? entry.alg : alg}</b>
            {source.get(id) !== alg && <small>{t('原公式', 'Source', '元の手順')}　{source.get(id)}</small>}
            {entry && alg !== entry.alg && <small>{useRecord ? t('默认公式', 'Default', '登録手順') + '　' + alg :
              t('实录公式', 'Recorded', '記録手順') + '　' + entry.alg}</small>}
          </button>
        </div>;
      })}
    </div>
  </div>;
}
