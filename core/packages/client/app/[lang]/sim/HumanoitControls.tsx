'use client';

import { useEffect, useRef, useState } from 'react';
import type World from './engine/world';
import { savedStudioModel, saveStudioModel, studioPreview } from './engine/hands/humanoit';

export default function HumanoitControls({ world, fullBody, t }: {
  world: World | null;
  fullBody: boolean;
  t: (zh: string, en: string) => string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const relay = useRef<HTMLIFrameElement>(null);
  const [channel, setChannel] = useState('');
  const [saved, setSaved] = useState<{draft: string}>();
  const [detail, setDetail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const local = studioPreview();
  const editor = local ? 'http://' + location.hostname + ':5848' : '';
  useEffect(() => {
    let active = true;
    void savedStudioModel().then(model => { if (active) setSaved(model); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!world || !fullBody || !detail) return;
    world.setCharacterDetail(true);
    return () => world.setCharacterDetail(false);
  }, [world, fullBody, detail]);

  async function apply(file: File | null, draft = '') {
    if (busy) return false;
    setBusy(true);
    setMessage('');
    try {
      await saveStudioModel(file, draft);
      setSaved(file ? {draft} : undefined);
      world?.hands?.setHumanoit(true, fullBody, true);
      setMessage(file ? t('已保存到此浏览器', 'Saved in this browser') : '');
      return true;
    } catch {
      setMessage(t('无法导入。请检查浏览器存储，并用 T 姿势导出带骨骼的 GLB，最大 96 MB。', 'Check browser storage and export a T-pose rigged GLB up to 96 MB.'));
      return false;
    } finally { setBusy(false); }
  }

  useEffect(() => {
    if (!local) return;
    const receive = (event: MessageEvent) => {
      if (event.origin !== editor || !relay.current || event.source !== relay.current.contentWindow ||
        event.data?.type !== 'cuberoot:rigged-model' || !(event.data.bytes instanceof ArrayBuffer)) return;
      const source = relay.current.contentWindow;
      void apply(new File([event.data.bytes], 'humanoit.glb'), channel)
        .then(ok => source?.postMessage(ok ? 'received' : 'rejected', editor));
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  });

  return <div className="sim-person-avatar">
    <span>{saved ? t('自定义人物', 'Custom character') : local ? 'Humanoit Studio' : 'Humanoit MHR'}</span>
    {fullBody && <button type="button" aria-pressed={detail} onClick={() => setDetail(value => !value)}>
      {detail ? t('查看全身', 'Full view') : t('脸和双手', 'Face and hands')}
    </button>}
    {local && <button type="button" onClick={() => {
      // The editor must stay cross-origin isolated for its workers. Relay
      // the export via its own origin with a fresh channel per window.
      const key = crypto.randomUUID();
      setChannel(key);
      const query = new URLSearchParams({preset:'asian', motion:'off', pose:'t', sim:location.origin});
      if (saved?.draft) query.set('resume', saved.draft);
      window.open(editor + '/editor.html?' + query + '#' + key, '_blank', 'noopener');
    }}>{saved && !saved.draft ? t('编辑默认人物', 'Edit default character') : t('编辑人物', 'Edit character')}</button>}
    <button type="button" disabled={busy} onClick={() => input.current?.click()}>
      {busy ? t('正在读取…', 'Loading…') : t('导入人物', 'Import character')}
    </button>
    {saved && <button type="button" disabled={busy} onClick={() => void apply(null)}>
      {t('恢复默认人物', 'Restore default character')}
    </button>}
    {channel && <iframe ref={relay} hidden title="Humanoit" src={editor + '/cuberoot-bridge#' + channel} />}
    <input hidden type="file" ref={input} accept=".glb,model/gltf-binary" aria-label={t('导入 Humanoit 人物', 'Import Humanoit character')}
      onChange={e => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (file) void apply(file);
      }} />
    <small>{local ? t('编辑后点击「应用到模拟器」，也可以直接导入 T 姿势的 GLB 文件。', 'Choose Send to CubeRoot in the editor or import a T-pose GLB.') : t('在 Humanoit 选择 T 姿势，穿好服装，再导出 Rigged model。文件只保存在此浏览器。', 'Dress your character in Humanoit, choose T-pose and export Rigged model. Files stay in this browser.')}</small>
    {message && <small role="status">{message}</small>}
  </div>;
}
