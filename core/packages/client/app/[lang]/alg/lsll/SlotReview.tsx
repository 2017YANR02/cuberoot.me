'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Copy, Star } from 'lucide-react';
import { invertMoveString } from '@cuberoot/shared/alg-notation';
import Link from '@/components/AppLink';
import PageHeading from '@/components/PageHeading';
import { FaceletsCube } from '@/components/FaceletsCube';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useT } from '@/hooks/useT';
import { copyClipboardText } from '@/lib/clipboard';
import { persistItem } from '@/lib/safe-storage';
import { downloadCsv } from '@/lib/scramble-dist/download';
import { slots } from '@/lib/lsll/slot-htm';
import { zblsCardFacelets, zblsLibRefs } from '@/lib/lsll/class3';
import './slot-review.css';

type Candidate = [mcc: number, htm: number, alg: string];
type Pick = { rank: number; row: Candidate };
type Picks = Record<string, Pick[]>;
const cases = slots.filter(s => !s.pure).map(s => ({
  ...s, name: zblsLibRefs(s.id)?.[0]?.name ?? s.code, setup: invertMoveString(s.algs[0]),
}));
const batch = 20;
const noPicks: Pick[] = [];

export default function SlotReview({ method }: { method: 'ILS' | 'LLS' }) {
  const t = useT();
  useDocumentTitle(method + ' 公式筛选', method + ' review');
  const storage = 'lsll-mcc-v1-' + method;
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<Picks>({});
  const [ready, setReady] = useState(false);
  const [warning, setWarning] = useState(false);
  const [data, setData] = useState<{ code: string; rows: Candidate[] | null }>();
  const [limit, setLimit] = useState(12);
  const [faces, setFaces] = useState('');
  const [offset, setOffset] = useState(0);
  const [onlyPicks, setOnlyPicks] = useState(false);
  const current = cases[index];
  const kept = picks[current.code] ?? noPicks;
  const progress = cases.filter(c => picks[c.code]?.length).length;
  const selected = Object.values(picks).reduce((n, list) => n + list.length, 0);
  const rows = data?.code === current.code ? data.rows : undefined;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storage) ?? '{}');
      setPicks(saved.picks ?? {});
      setIndex(Math.max(0, cases.findIndex(s => s.code === saved.code)));
    } catch { setWarning(true); }
    setReady(true);
  }, [storage]);

  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    const code = current.code;
    fetch('/api/local/slot-mcc?method=' + method + '&code=' + code, { signal: controller.signal })
      .then(async r => {
        if (!r.ok) throw Error('Missing data');
        const list = await r.json();
        if (!controller.signal.aborted) setData({ code, rows: list });
      }).catch(() => { if (!controller.signal.aborted) setData({ code, rows: null }); });
    return () => controller.abort();
  }, [current, method, ready]);

  const filtered = useMemo(() => {
    if (onlyPicks) return kept;
    const result: Pick[] = [];
    rows?.forEach((row, i) => {
      if (row[1] <= limit && ![...faces].some(f => row[2].includes(f))) result.push({row, rank:i+1});
    });
    return result;
  }, [rows, kept, onlyPicks, limit, faces]);

  function save(i: number, next: Picks) {
    setWarning(!persistItem(storage, JSON.stringify({code: cases[i].code, picks: next})));
    setIndex(i);
    setPicks(next);
  }
  function go(i: number) {
    save((i + cases.length) % cases.length, picks);
    setOffset(0);
    setOnlyPicks(false);
  }
  function toggle(p: Pick) {
    const rest = kept.filter(x => x.row[2] !== p.row[2]);
    if (rest.length === kept.length) rest.push(p);
    if (onlyPicks && rest.length <= offset) setOffset(Math.max(0, offset - batch));
    save(index, {...picks, [current.code]: rest.sort((a,b) => a.rank-b.rank)});
  }
  function exportPicks() {
    downloadCsv(method + '-selected.csv','method,family,code,name,rank,mcc,htm,algorithm,scramble',
      cases.flatMap(c => (picks[c.code] ?? []).map(p =>
        [method, c.letter, c.code, c.name, p.rank, ...p.row, c.setup].join(','))));
  }
  const alt = method === 'ILS' ? 'LLS' : 'ILS';
  return <div className="alg-root">
    <div className="alg-cat-header">
      <PageHeading backHref="/alg/lsll?cls=htm" titleClassName="alg-cat-title">
        {method} {method === 'ILS' ? t('一字', 'Line') : t('L 形', 'L shape')}
      </PageHeading>
      <Link className="btn-secondary slot-entry" href={'/alg/lsll?cls=' + alt.toLowerCase()} prefetch={false}>
        {t('切换到', 'Open')} {alt}
      </Link>
      <button disabled={!selected} className="btn-primary slot-export" onClick={exportPicks}>
        {t('导出已选', 'Export picks')} ({selected})
      </button>
    </div>
    <div className="slot-review">
      <div className="sr-case">
        <FaceletsCube fd={zblsCardFacelets(current.id)} size={128} alt={current.letter+' '+current.name}/>
        <div>
          <div className="sr-controls">
            <button className="btn-secondary" aria-label={t('上一情况','Previous case')} onClick={() => go(index-1)}><ChevronLeft size={18}/></button>
            <select className="native-select" aria-label={t('末槽情况','Last slot case')} value={index} onChange={e => go(+e.target.value)}>
              {cases.map((c,i) => <option key={c.code} value={i}>
                {picks[c.code]?.length ? '✓ ' : ''}{i+1} / {cases.length}　{c.letter} {c.name}
              </option>)}
            </select>
            <button className="btn-secondary" aria-label={t('下一情况','Next case')} onClick={() => go(index+1)}><ChevronRight size={18}/></button>
          </div>
          <p>{t('打乱', 'Setup')} <code>{current.setup}</code>
            <button className="sr-action" onClick={() => void copyClipboardText(current.setup)} aria-label={t('复制打乱','Copy setup')}><Copy size={15}/></button></p>
          <p>{t('最短','Shortest')} {current.lengths[method==='ILS'?1:2]} HTM　{t('已选过','Cases with picks')} {progress}/{cases.length}</p>
        </div>
      </div>
      <div className="sr-controls">
        <select className="native-select" disabled={onlyPicks} aria-label={t('步数上限','Move limit')} value={limit} onChange={e => {setLimit(+e.target.value);setOffset(0);}}>
          {Array.from({length:10},(_,i)=>12-i).map(n=><option key={n} value={n}>≤ {n} HTM</option>)}
        </select>
        <select className="native-select" disabled={onlyPicks} aria-label={t('转面限制','Face filter')} value={faces} onChange={e => {setFaces(e.target.value);setOffset(0);}}>
          <option value="">{t('不限转面','All faces')}</option>
          <option value="B">{t('无 B','No B')}</option>
          <option value="BD">{t('无 B、D','No B or D')}</option>
          <option value="BDL">R U F</option>
          <option value="BDF">R U L</option>
          <option value="BDFL">R U</option>
        </select>
        <button className="btn-secondary" aria-pressed={onlyPicks} onClick={() => { setOffset(0); setOnlyPicks(!onlyPicks); }}>
          {onlyPicks ? t('显示全部','Show all') : t('只看已选','Picks only')} ({kept.length})
        </button>
        {rows && <span>{filtered.length.toLocaleString()} / {rows.length.toLocaleString()}</span>}
      </div>
      <p>{t('MCC 越低，预计越顺手。起手 U 调整要做，不计入 MCC 和 HTM。选择仅保存在本浏览器。',
        'Lower MCC predicts easier execution. Perform the opening AUF, excluded from both scores. Picks stay in this browser.')}</p>
      {warning && <p role="alert">{t('无法保存进度，请先导出已选公式。','Unable to save locally. Export your picks before leaving.')}</p>}
      {rows === null ? <p role="alert">{t('尚未生成本地候选文件。','Local candidates unavailable.')}</p> :
        !rows ? <p>{t('加载中…','Loading…')}</p> : !filtered.length ? <p>{t('没有符合条件的公式。','No matching algorithms.')}</p> :
        <>
          <table>
            <thead><tr><th>#</th><th>MCC</th><th>HTM</th><th>{t('公式','Algorithm')}</th><th colSpan={2}>{t('操作','Actions')}</th></tr></thead>
            <tbody>{filtered.slice(offset,offset+batch).map(p => {
              const [mcc,htm,alg]=p.row;
              const saved=kept.some(k=>k.row[2]===alg);
              const first=alg.startsWith('U') ? alg.indexOf(' ')+1 : 0;
              return <tr key={alg} data-saved={saved}>
                <td>{p.rank}</td><td><strong>{mcc.toFixed(1)}</strong></td><td>{htm}</td>
                <td><code><span>{alg.slice(0,first)}</span>{alg.slice(first)}</code></td>
                <td><button className="sr-action" aria-label={t('复制公式','Copy algorithm')+' '+p.rank} onClick={()=>void copyClipboardText(alg)}><Copy size={16}/></button></td>
                <td><button className="sr-action" aria-pressed={saved} aria-label={t('保留公式','Keep algorithm')+' '+p.rank} onClick={()=>toggle(p)}><Star size={18} fill={saved?'currentColor':'none'}/></button></td>
              </tr>;
            })}</tbody>
          </table>
          <div className="sr-controls sr-pages">
            <button className="btn-secondary" disabled={!offset} onClick={()=>setOffset(offset-batch)}>{t('上一页','Previous')}</button>
            <select className="native-select" aria-label={t('页码','Page')} value={offset} onChange={e=>setOffset(+e.target.value)}>
              {Array.from({length:Math.ceil(filtered.length/batch)},(_,i)=><option key={i} value={i*batch}>{i+1} / {Math.ceil(filtered.length/batch)}</option>)}
            </select>
            <button className="btn-secondary" disabled={offset+batch>=filtered.length} onClick={()=>setOffset(offset+batch)}>{t('下一页','Next')}</button>
          </div>
        </>}
    </div>
  </div>;
}
