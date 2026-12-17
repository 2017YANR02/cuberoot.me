'use client';

import { useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from '@app-foundation/icons/lucide';
import { gan16Manual } from '@/lib/wca-hardware/gan16Profile';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import type { KitItem } from './inventory';
import type { createPlayer } from './unboxPlayer';
import type { Setup } from './config';
import { manualPanels } from './foldout';
import styles from './Unbox.module.css';

type Props = {
  item: KitItem;
  player: ReturnType<typeof createPlayer>;
  page: number;
  canFit: boolean;
  film: Setup['film'];
  tryFilm: (film: Setup['film']) => void;
  onLab: () => void;
  onApply: () => void;
};

export function ItemLegend({ item, player, page, canFit, film, tryFilm, onLab, onApply }: Props) {
  const t = useT();
  const sheets = item.id === 'stickers' || item.id === 'film';
  const [expanded, setExpanded] = useState(sheets);
  const lang = useLang();
  const [flip, setFlip] = useState(item.id === 'manual' && lang === 'en');
  const reading = item.id === 'manual' && expanded;
  const panels = reading ? manualPanels(flip, canFit) : [];
  const help = page < 0
    ? t('点任意一格放大阅读，或从目录选择。', 'Tap a panel to read it, or choose a topic.')
    : t('点纸面回到整张折页。', 'Tap the page to see the whole sheet.');

  return <footer className={styles.legend}>
    <p>{reading ? help : item.detail}</p>
    {reading && <span className={styles.spoken} lang={flip ? 'en' : 'zh'} aria-live="polite">
      {panels[page]?.text}
    </span>}
    <div>
      {item.expand && <button data-hardware-control type="button" onClick={() => {
        setExpanded(!expanded);
        player.adjust('open', expanded ? 0 : 1, item.id === 'manual' ? flip : undefined);
      }}>{item.expand[expanded ? 1 : 0]}</button>}
      {item.reversible && <button data-hardware-control type="button" onClick={() => {
        player.adjust('flip', flip ? 0 : 1);
        setFlip(!flip);
      }}>{flip ? t('看正面', 'Show front') : t('看背面', 'Show back')}</button>}
      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer">{t('查看原文', 'View source')} ↗</a>}
      {item.id === 'manual' && <>
        {expanded && <>
          <button data-hardware-control type="button" onClick={() => {
            player.adjust('flip', flip ? 0 : 1);
            setFlip(!flip);
          }}>{flip ? '中文' : 'English'}</button>
          <div className={styles.reader}>
            <button data-hardware-control type="button" disabled={page <= 0} aria-label={t('上一格', 'Previous panel')}
              onClick={() => player.adjust('page', page - 1)}><ChevronLeft size={15}/></button>
            <span className={styles.topic}>
              <span aria-hidden>{page < 0 ? t('整张', 'All') : (page + 1) + ' / ' + panels.length}</span>
              <ChevronDown size={13} aria-hidden />
              <select data-hardware-control aria-label={t('阅读折页', 'Read panel')} value={page} onChange={e => player.adjust('page', Number(e.target.value))}>
                <option value={-1}>{t('整张折页', 'Full sheet')}</option>
                {panels.map(({ title }, i) => <option key={i} value={i}>{i + 1} {title}</option>)}
              </select>
            </span>
            <button data-hardware-control type="button" disabled={page === panels.length - 1} aria-label={t('下一格', 'Next panel')}
              onClick={() => player.adjust('page', page + 1)}><ChevronRight size={15}/></button>
          </div>
        </>}
        <a href={gan16Manual} target="_blank" rel="noopener noreferrer">{t('原厂说明书', 'Original PDF')} ↗</a>
        <a href="https://www.cubestation.com/" target="_blank" rel="noopener noreferrer">{t('还原教程入口', 'Solving guide')} ↗</a>
      </>}
      {(sheets || item.sheet) && <button data-hardware-control type="button" onClick={() => tryFilm(item.id === 'film' ? 'theme' : '1')}>
        {t('试贴到魔方', 'Try on cube')}
      </button>}
      {item.id === 'cube' && <>
        {canFit && <select data-hardware-control aria-label={t('试贴', 'Preview stickers')} value={film ?? ''}
          onChange={e => tryFilm(e.target.value === 'theme' ? 'theme' : e.target.value === '1' ? '1' : null)}>
          <option value="">{t('不贴', 'Bare cube')}</option>
          <option value="1">{t('六色贴纸', 'Color stickers')}</option>
          <option value="theme">{t('主题图案膜', 'Pattern decals')}</option>
        </select>}
        <button data-hardware-control type="button" onClick={onApply}>{t('应用到模拟器', 'Apply to simulator')}</button>
      </>}
      {(item.tune || ['tool', 'key', 'spares', 'rods', 'rodsInsert'].includes(item.id)) &&
        <button data-hardware-control type="button" onClick={onLab}>{t('去实验室调校', 'Tune in Lab')}</button>}
      {item.id !== 'kit' && <button data-hardware-control type="button" className={styles.set} onClick={() => player.detail('kit')}>{t('查看全套', 'Full set')}</button>}
    </div>
  </footer>;
}
