'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Bookmark, Check, Link2, PackageOpen, Trash2 } from '@app-foundation/icons/lucide';
import { browserClipboardTransport, useClipboardFeedback } from '@cuberoot/timer-ui/clipboard-feedback';
import { persistItem } from '@/lib/safe-storage';
import { tr } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { localized, type Discipline } from '@/lib/wca-hardware/events';
import type { FactoryChoice } from '../factorySelection';
import { tuningLabels } from '../factoryLabels';
import { captureSetup, setupChoice, setupKey, setupLink, shelfKey, unpack } from './config';
import { requestFrame } from './program';
import { drawCover } from './covers';
import { createStudio } from './studio';
import styles from './Cabinet.module.css';

const changed = 'sim-cabinet-changed';
function read(storage: string) {
  try { return localStorage.getItem(storage); } catch { return null; }
}
function subscribe(notify: () => void) {
  window.addEventListener('storage', notify);
  window.addEventListener(changed, notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener(changed, notify);
  };
}
// Render at most one distinct edition per frame. Release the thumbnail
// context when complete, even if the shelf stays open.
function useCovers(current: FactoryChoice, editions: string) {
  const [covers, setCovers] = useState<Record<string, string>>({});
  useEffect(() => {
    let studio: ReturnType<typeof createStudio> | undefined;
    const canvas = document.createElement('canvas');
    let cancel: (() => void) | undefined;
    const pending = editions.split('/');
    function release() { studio?.dispose(); studio = undefined; }
    function next() {
      const edition = pending.shift();
      if (!edition) { release(); return; }
      const choice = setupChoice(current.product, { ...captureSetup(current), edition });
      cancel = requestFrame(choice, () => {
        try {
          if (!studio) {
            studio = createStudio(canvas, false);
            studio.renderer.setSize(420, 310, false);
            studio.camera.aspect = 420 / 310;
            studio.camera.updateProjectionMatrix();
          }
          drawCover(studio, choice);
          const url = canvas.toDataURL('image/png');
          setCovers(prev => ({ ...prev, [edition]: url }));
        } catch {
          // The user can still save and restore without a spare GPU context.
          release();
          return;
        }
        next();
      });
    }
    next();
    return () => { cancel?.(); release(); };
  }, [current, editions]);
  return covers;
}

function Tuning({ choice }: { choice: FactoryChoice }) {
  const t = useT();
  const s = captureSetup(choice);
  const { cap, carriers } = tuningLabels(t, choice);
  return <div className={styles.gauges}>
    {s.travel != null && <span>{t('轴距', 'Travel')} {s.travel}</span>}
    {s.tension != null && <span>{t('弹力', 'Tension')} {s.tension}</span>}
    {s.magnet != null && <span>{t('磁力', 'Magnets')} {s.magnet}</span>}
    {s.edgeMagnet != null && <span>{t('棱磁', 'Edge magnets')} {s.edgeMagnet}</span>}
    {s.capMagnet != null && <span>{cap} {carriers?.[s.capMagnet - 1] ?? s.capMagnet}</span>}
    {s.screw != null && <span>{t('螺丝', 'Screw')} {s.screw / 8} {t('圈', 'turns')}</span>}
    {s.spring && <span>{t('弹簧', 'Springs')}</span>}
    {s.repulsion === '0' && <span>{t('已取下棱脚斥力棒', 'Edge rods removed')}</span>}
    {s.film && <span>{s.film === 'theme' ? t('主题贴纸', 'Theme stickers') : t('六色贴纸', 'Color stickers')}</span>}
  </div>;
}

export default function Cabinet({ current, discipline, onApply, onUnbox }: {
  discipline?: Discipline;
  current: FactoryChoice;
  onApply: (choice: FactoryChoice) => void;
  onUnbox: (choice: FactoryChoice) => void;
}) {
  const t = useT();
  const storage = shelfKey(current.product.id);
  const raw = useSyncExternalStore(subscribe, () => read(storage), () => null);
  const items = useMemo(() => unpack(raw, current.product), [raw, current.product]);
  const here = setupKey(captureSetup(current));
  const saved = items.some(item => setupKey(captureSetup(item)) === here);
  const editions = Array.from(new Set(items.map(item => item.edition.id))).sort().join('/') || current.edition.id;
  const covers = useCovers(current, editions);
  const { feedback, copy } = useClipboardFeedback(here, browserClipboardTransport);
  const [removed, setRemoved] = useState<FactoryChoice>();
  const [error, setError] = useState(false);

  function save(choice: FactoryChoice, remove = false) {
    const next = captureSetup(choice);
    const all = unpack(read(storage), current.product).map(captureSetup).filter(s => setupKey(s) !== setupKey(next));
    if (!remove) all.unshift(next);
    const ok = persistItem(storage, JSON.stringify(all));
    setError(!ok);
    if (!ok) return;
    window.dispatchEvent(new Event(changed));
    setRemoved(remove ? choice : undefined);
  }
  return <div className={styles.cabinet}>
    <div className={styles.current}>
      <div>
        <strong>{t('当前调校', 'Current setup')}</strong>
        <Tuning choice={current}/>
      </div>
      <button data-hardware-control type="button" className={styles.save} disabled={saved} onClick={() => save(current)}>
        {saved ? <Check size={16}/> : <Bookmark size={16}/>}
        {saved ? t('已收藏', 'Saved') : t('收藏当前调校', 'Save setup')}
      </button>
    </div>
    <div className={styles.notice} role="status">
      {error ? t('浏览器存储不可用，未能保存更改。', 'Storage unavailable. Changes were not saved.')
        : removed ? <>{t('已移出收藏柜', 'Removed from shelf')}
          <button data-hardware-control type="button" onClick={() => save(removed)}>{t('撤销', 'Undo')}</button></>
        : t('按型号保存在本机。分享只包含项目、型号、版本和调校。', 'Saved per model in this browser. Links include only the event, model, edition and setup.')}
    </div>
    <div className={styles.grid}>
      {items.map(choice => {
        const id = setupKey(captureSetup(choice)), edition = tr(localized(choice.edition.name));
        return <article key={id} className={styles.item}>
          <button data-hardware-control className={styles.box} type="button" onClick={() => onUnbox(choice)}
            aria-label={t('开箱 ', 'Unbox ') + edition}>
            {covers[choice.edition.id] ? <img alt="" width="210" height="155" src={covers[choice.edition.id]}/> : <PackageOpen size={42}/>}
          </button>
          <strong>{edition}</strong>
          <Tuning choice={choice}/>
          <div className={styles.row}>
            <button data-hardware-control type="button" onClick={() => onApply(choice)}>{t('应用调校', 'Apply')}</button>
            <button data-hardware-control type="button" onClick={() => void copy(setupLink(choice, discipline), id)}>
              <Link2 size={14}/>{feedback?.target === id ? (feedback.copied ? t('已复制', 'Copied') : t('复制失败', 'Copy failed')) : t('分享', 'Share')}
            </button>
            <button data-hardware-control type="button" aria-label={t('移出收藏柜 ', 'Remove ') + edition} onClick={() => save(choice, true)}><Trash2 size={15}/></button>
          </div>
        </article>;
      })}
    </div>
    {!items.length && <div className={styles.empty}>
      <button data-hardware-control type="button" onClick={() => onUnbox(current)} aria-label={t('打开当前版本', 'Unbox current edition')}>
        {covers[current.edition.id] ? <img alt="" width="300" height="221" src={covers[current.edition.id]}/> : <PackageOpen strokeWidth={1.2} size={46}/>}
      </button>
      {t('点包装盒可开箱。收藏后，可随时恢复这套调校。', 'Select the box to unbox it. Save this setup to restore it later.')}
    </div>}
  </div>;
}
