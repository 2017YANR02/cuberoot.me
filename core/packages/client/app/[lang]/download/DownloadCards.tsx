'use client';

import { useState } from 'react';
import { Download } from '@app-foundation/icons/lucide';
import { tr, useLang } from '@/i18n/tr';

const base = '/deskpet/rootbeast-3d/cards-v1/';
const designs = [
  { id: 'airmail', zh: '空中邮局', en: 'Sky Mail' },
  { id: 'skateboard', zh: '追浪滑板', en: 'Sunset Skate' },
  { id: 'fishing', zh: '星河垂钓', en: 'Fishing in the Milky Way' },
  { id: 'cubing', zh: '最后一转', en: 'The Final Turn' },
  { id: 'paper-boat', zh: '萤火小舟', en: 'Firefly Creek' },
  { id: 'moon-hug', zh: '月亮摇篮', en: 'Moon Cradle' },
  { id: 'wizard', zh: '魔法失控', en: 'A Spell Gone Wild' },
  { id: 'sakura', zh: '樱花喷嚏', en: 'Cherry Blossom Sneeze' },
  { id: 'bubblegum', zh: '泡泡糖工厂', en: 'Bubblegum Factory' },
  { id: 'catch-star', zh: '极光接星', en: 'Catch a Falling Star' },
];

type Format = 'front' | 'back' | 'pdf';

// Artwork includes 3 mm of bleed around the 60 × 90 mm trim.
async function exportCard(format: Format, front: string, back: string) {
  if (format === 'pdf') {
    // Pass JPEG bytes directly so jsPDF does not issue a synchronous image request.
    const load = async (name: string) => {
      const response = await fetch(base + name + '.jpg');
      if (!response.ok) throw new Error('Card artwork unavailable');
      return new Uint8Array(await response.arrayBuffer());
    };
    const [{ jsPDF }, face, reverse] = await Promise.all([import('jspdf'), load(front), load(back)]);
    const pdf = new jsPDF({ format: [66, 96], unit: 'mm', orientation: 'portrait' });
    const pt = 72 / 25.4;
    for (const image of [face, reverse]) {
      if (image === reverse) pdf.addPage([66, 96]);
      const page = pdf.getCurrentPageInfo().pageContext;
      page.trimBox = { bottomLeftX: 3 * pt, bottomLeftY: 3 * pt, topRightX: 63 * pt, topRightY: 93 * pt };
      page.bleedBox = page.mediaBox;
      pdf.addImage(image, 'JPEG', 0, 0, 66, 96);
    }
    pdf.save('CubeRoot-' + back + '.pdf');
    return;
  }
  const name = format === 'front' ? front : back;
  const image = new Image();
  image.src = base + name + '.jpg';
  const [, { saveBlob }] = await Promise.all([image.decode(), import('@/lib/document-export')]);
  const bleed = image.naturalWidth / 22;
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth - 2 * bleed;
  canvas.height = image.naturalHeight - 2 * bleed;
  canvas.getContext('2d')!.drawImage(image, -bleed, -bleed);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
  if (!blob) throw new Error('Image export failed');
  saveBlob(blob, 'CubeRoot-' + name + '.png');
}

export default function DownloadCards() {
  const [selected, select] = useState(designs[0]);
  const [busy, setBusy] = useState<Format | null>(null);
  const [failed, setFailed] = useState(false);
  const front = 'front-' + useLang();
  const save = async (format: Format) => {
    setBusy(format);
    setFailed(false);
    try { await exportCard(format, front, selected.id); }
    catch { setFailed(true); }
    finally { setBusy(null); }
  };

  return <section id="app-cards" className="download-cards" aria-labelledby="app-cards-title">
    <h2 id="app-cards-title">{tr({ zh: '扫码牌', en: 'QR download cards' })}</h2>
    <div className="download-card-layout">
      <div className="download-card-pair">
        <div><img src={base + front + '.jpg'} loading="lazy" alt={tr({ zh: '扫码牌正面，扫码下载 CubeRoot', en: 'Front with a QR code to download CubeRoot' })} /></div>
        <div><img src={base + selected.id + '.jpg'} loading="lazy" alt={tr(selected)} /></div>
      </div>
      <div className="download-card-options">
        <h3 aria-live="polite">{tr(selected)}</h3>
        <div className="download-card-picker" role="group" aria-label={tr({ zh: '选择卡背', en: 'Choose a card back' })}>
          {designs.map(design => <button className="download-card-choice" key={design.id} type="button" aria-pressed={selected === design}
            aria-label={tr(design)} onClick={() => { select(design); setFailed(false); }}>
            <img loading="lazy" src={base + design.id + '.webp'} alt="" width={160} height={240} />
          </button>)}
        </div>
        <div className="download-card-actions">
          {(['front', 'back', 'pdf'] as const).map(format => <button type="button" key={format} disabled={!!busy}
            className={`download-card-action ${format === 'pdf' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => void save(format)}>
            {format === 'pdf' && <Download size={16} aria-hidden />}
            {busy === format ? tr({ zh: '正在生成…', en: 'Preparing…' }) : tr({
              front: { zh: '保存正面', en: 'Save front' },
              back: { zh: '保存背面', en: 'Save back' },
              pdf: { zh: '双面印刷 PDF', en: 'Print PDF' },
            }[format])}
          </button>)}
        </div>
        <p className="download-requirement">{tr({ zh: '成品 60 × 90 毫米，印刷版四周各留 3 毫米出血。', en: '60 × 90 mm after trimming. The two-page PDF includes 3 mm bleed on each side.' })}</p>
        {failed && <p role="alert">{tr({ zh: '文件生成失败，请重试。', en: 'Could not prepare the file. Please try again.' })}</p>}
      </div>
    </div>
  </section>;
}
