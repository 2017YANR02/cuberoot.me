import { useRef, useState } from 'react';
import { persistItem } from '@/lib/safe-storage';
import { useT } from '@/hooks/useT';
import BoolToggle from '@/components/BoolToggle';
import { simulated } from '@/lib/video-tools/round/simulation';
import MoreToggle from '@/components/MoreToggle';
import type { Project } from '@/lib/video-tools/round/project';

const key = 'cuberoot.roundFilm.defaults.v1';
type Defaults = Pick<Project, 'signature' | 'logo' | 'mute' | 'highlights'>;

// Deliberately exclude the previous competitor, files, results and caption.
function defaults(p: Defaults): Defaults {
  return { mute: p.mute === true, highlights: p.highlights === true,
    signature: typeof p.signature === 'string' ? p.signature.slice(0, 18) : '',
    logo: typeof p.logo === 'string' && p.logo.startsWith('data:image/png;base64,') ? p.logo : undefined };
}

export function filmDefaults(): Partial<Defaults> {
  try { return defaults(JSON.parse(localStorage.getItem(key) ?? '{}')); }
  catch { return {}; }
}

async function smallLogo(file: File) {
  if (!['image/png', 'image/webp', 'image/jpeg'].includes(file.type)) throw new Error('Invalid image');
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 500 / image.width, 144 / image.height);
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL();
  } finally { image.close(); }
}

export function Signature({ project: p, change }: { project: Project; change: (patch: Partial<Project>) => void }) {
  const t = useT();
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  function save(clear: boolean) {
    const unavailable = t('本机存储不可用', 'Local storage unavailable');
    try {
      if (clear) localStorage.removeItem(key);
      else if (!persistItem(key, JSON.stringify(defaults(p)))) return setStatus(unavailable);
      setStatus(clear ? t('已恢复新项目默认设置', 'New project defaults reset') :
        t('新项目将沿用署名、声音和高光设置', 'New films will use this credit, sound and highlight setting.'));
    } catch { setStatus(unavailable); }
  }
  return <details><MoreToggle as="summary">{t('署名、配文和声音', 'Credit, caption and audio')}</MoreToggle>
    <input className="rf-field" value={p.note} maxLength={48} placeholder={t('添加一句话', 'Short caption')} aria-label={t('配文', 'Caption')}
      onChange={e => change({ note: e.target.value })} />
    <BoolToggle label={p.clips.some(simulated) ? t('原声和仿真音效', 'Original audio and simulation sounds') : t('保留原声', 'Keep original audio')} value={!p.mute} onChange={v => change({ mute: !v })} />
    <div className="rf-row rf-credit">
      {!p.logo && <input className="rf-field" value={p.signature ?? ''} maxLength={18} placeholder={t('个人或战队署名', 'Personal or team credit')}
        aria-label={t('署名', 'Credit')} onChange={e => change({ signature: e.target.value })} />}
      <input ref={input} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={async e => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setLoading(true);
        setStatus('');
        try {
          const logo = await smallLogo(file);
          if (input.current) change({ logo });
        } catch { setStatus(t('请选择 PNG、JPEG 或 WebP 图片', 'Choose a PNG, JPEG or WebP image.')); }
        finally { setLoading(false); }
      }} />
      {p.logo ? <button className="rf-button rf-delete" onClick={() => change({ logo: undefined })}>{t('移除标志', 'Remove logo')}</button> :
        <button className="rf-button" disabled={loading} onClick={() => input.current?.click()}>{t('使用标志', 'Use logo')}</button>}
    </div>
    <div className="rf-row">
      <button className="rf-button" disabled={loading} onClick={() => save(false)}>{t('存为本机默认设置', 'Save as local defaults')}</button>
      <button className="rf-button" onClick={() => save(true)}>{t('恢复默认设置', 'Reset defaults')}</button>
    </div>
    {status && <small role="status">{status}</small>}
  </details>;
}
