'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ImageOff, ImagePlus, Images } from '@app-foundation/icons/lucide';
import { Glass, GlassButton } from '@cuberoot/app-ui/appearance';
import { usePanelClamp } from '@/hooks/usePanelClamp';
import { usePopoverDismiss } from '@/hooks/usePopoverDismiss';
import { useT } from '@/hooks/useT';
import { compressImage } from '@/lib/image-compression';
import type { AtlasGlobe } from './globe';
import pier from './liandao.json';
import { photoPosition } from './photo-position';
import './photos.css';

type Point = { lat: number; lon: number };
type Photo = { id: number; preview: string | null; point: Point | null; manual?: boolean };

// Local tangent plane around the breakwater. This only controls the shortcut
// into the scene, never the position of a geotagged photo.
function nearPier({ lat, lon }: Point) {
  const east = (lon - pier.lon) * Math.cos(pier.lat * Math.PI / 180);
  return Math.hypot(east, lat - pier.lat) * 111195 <= 1250;
}

function Thumbnail({ photo }: { photo: Photo }) {
  const t = useT();
  return photo.preview
    ? <img src={photo.preview} alt="" draggable={false} width={48} height={48} />
    : <ImageOff aria-label={t('无法预览', 'Preview unavailable')} size={20} />;
}

function PhotoPin({ globe, point, photo, travel }: {
  globe: AtlasGlobe; point: Point; photo: Photo; travel: (point: Point) => void;
}) {
  const t = useT();
  const [host] = useState(() => document.createElement('div'));
  useEffect(() => globe.pin(host, point.lon, point.lat), [globe, host, point]);
  return createPortal(
    <button type="button" className="atlas-photo-pin"
      aria-label={t(`飞到照片 ${photo.id} 的位置`, `Fly to photo ${photo.id}`)}
      onClick={event => { event.stopPropagation(); travel(point); }}>
      <Thumbnail photo={photo} />
    </button>, host,
  );
}

export function Photos({ globe, enter }: { globe: AtlasGlobe; enter: () => void }) {
  const t = useT();
  const panelId = useId();
  const picker = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const generation = useRef(0);
  const previews = useRef(new Set<string>());
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  usePopoverDismiss(open, () => setOpen(false), panel, trigger);
  usePanelClamp(open, panel);

  const release = useCallback(() => {
    generation.current++;
    previews.current.forEach(url => URL.revokeObjectURL(url));
    previews.current.clear();
  }, []);
  useEffect(() => release, [release]);

  async function add(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length || busy) return;
    const batch = ++generation.current;
    setBusy(true);
    setOpen(true);
    // Decode one photo at a time. Only keep a small local thumbnail, with
    // metadata stripped. HEIC GPS can still work without a browser decoder.
    for (const file of files) {
      const point = await photoPosition(file);
      if (generation.current !== batch) return;
      const thumbnail = await compressImage(file, { maxEdge: 160 }).catch(() => null);
      if (generation.current !== batch) return;
      const preview = thumbnail ? URL.createObjectURL(thumbnail) : null;
      if (preview) previews.current.add(preview);
      setPhotos(previous => [...previous, { id: previous.length + 1, point, preview }]);
    }
    setBusy(false);
  }

  function clear() {
    release();
    setPhotos([]);
    setBusy(false);
    setOpen(false);
    trigger.current?.focus();
  }

  function travel(point: Point) {
    setOpen(false);
    void globe.fly(point.lon, point.lat, nearPier(point));
  }

  function link(photo: Photo) {
    setPhotos(previous => previous.map(item => item === photo
      ? { ...item, point: { lat: pier.lat, lon: pier.lon }, manual: true }
      : item));
  }

  const addLabel = t('添加照片', 'Add photos');
  const hasList = photos.length > 0 || busy;
  const placed = new Set<string>();
  return <>
    <input ref={picker} hidden multiple type="file" aria-label={addLabel}
      accept="image/jpeg,image/heic,image/heif,image/tiff,image/png,.jpg,.jpeg,.heic,.heif,.tif,.tiff,.dng,.png"
      onChange={event => void add(event.currentTarget)} />
    <GlassButton ref={trigger} type="button" size="lg" className="atlas-photo-trigger"
      aria-label={hasList ? t(`照片 ${photos.length}`, `Photos ${photos.length}`) : addLabel}
      aria-expanded={hasList ? open : undefined} aria-controls={open ? panelId : undefined}
      icon={hasList ? <Images /> : <ImagePlus />}
      onClick={() => hasList ? setOpen(!open) : picker.current?.click()}>
      <span>{hasList ? t(`照片 ${photos.length}`, `Photos ${photos.length}`) : addLabel}</span>
    </GlassButton>
    {open && <Glass ref={panel} id={panelId} className="atlas-photo-panel" variant="regular"
      role="region" aria-label={t('本机照片', 'Local photos')}>
      <div className="atlas-photo-scroll">
        <div className="atlas-photo-actions">
          <button type="button" className="btn-primary" disabled={busy} onClick={() => picker.current?.click()}>
            {busy ? t('正在读取', 'Reading photos') : addLabel}
          </button>
          <button type="button" className="atlas-photo-clear" onClick={clear}>{t('清空', 'Clear all')}</button>
        </div>
        <p>{t('照片和定位仅在本机处理。查看位置时，地图服务商会收到该区域的瓦片请求。',
          'Photos and GPS stay on this device. Viewing a location requests tiles for that area from map providers.')}</p>
        <ul>
          {photos.map(photo => {
            const { point, id } = photo;
            const nearby = point && nearPier(point);
            const status = !point ? t('未读取到定位', 'No GPS found')
              : photo.manual ? t('手动关联连岛', 'Linked to Liandao')
              : nearby ? t('连岛附近', 'Near Liandao') : t('已定位', 'GPS available');
            return <li key={id}>
              <button type="button" className="atlas-photo-item" disabled={!point}
                onClick={() => point && travel(point)}>
                <span className="atlas-photo-thumb"><Thumbnail photo={photo} /></span>
                <span>{t(`照片 ${id}`, `Photo ${id}`)}<small>{status}</small></span>
              </button>
              {!point && <button type="button" className="btn-secondary" onClick={() => link(photo)}>
                {t('关联连岛', 'Link to Liandao')}
              </button>}
              {nearby && <button type="button" className="btn-secondary"
                onClick={() => { setOpen(false); enter(); }}>{t('进入 3D', 'Enter 3D')}</button>}
            </li>;
          })}
        </ul>
      </div>
    </Glass>}
    {photos.map(photo => {
      if (!photo.point) return null;
      const key = `${photo.point.lon},${photo.point.lat}`;
      if (placed.has(key)) return null;
      placed.add(key);
      return <PhotoPin key={photo.id} photo={photo} point={photo.point} globe={globe} travel={travel} />;
    })}
  </>;
}
