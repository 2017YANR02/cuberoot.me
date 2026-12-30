import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Camera, Check, ChevronLeft, ChevronRight, Compass, Footprints, MapPin, Play } from '@app-foundation/icons/lucide';
import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import { tr } from '@/i18n/tr';
import { isTourStart, type TourStart } from './space-bund-trails';
import { SHANGHAI_VIEWS, type ShanghaiView } from './space-shanghai';
import type { ShanghaiJournal } from './space-shanghai-landmarks-journal';
import { deleteShanghaiPhoto, listShanghaiPhotos, PHOTO_LIMIT, type ShanghaiPhoto } from './space-shanghai-landmarks-photos';
import styles from './ShanghaiJournal.module.css';

const sections = {
  routes: { label: { zh: '观光路线', en: 'Routes' }, icon: Compass },
  visits: { label: { zh: '足迹', en: 'Visits' }, icon: Footprints },
  photos: { label: { zh: '相册', en: 'Photos' }, icon: Camera },
};

export type JournalSection = keyof typeof sections;
type Choose = (key: ShanghaiView) => void;
export type JournalActions = {
  data: ShanghaiJournal;
  walk: Choose;
  guide: (key: TourStart) => void;
  starts: readonly ShanghaiView[];
  mark?: (x: number, z: number) => void;
  capture: () => void;
};

export function JournalLinks({ data, open, choose }: {
  data: ShanghaiJournal; open: (section: JournalSection) => void; choose: Choose;
}) {
  const next = data.next;
  return <>
    <div className={styles.links}>
      {(Object.keys(sections) as JournalSection[]).map(key => {
        const { icon: Icon, label } = sections[key];
        return <button key={key} type="button" className="space-control" data-journal={key} onClick={() => open(key)}>
          <Icon size={17} aria-hidden="true"/>{tr(label)}
        </button>;
      })}
    </div>
    {next && <button type="button" className="space-shortcut" onClick={() => choose(next)}>
      <Compass aria-hidden="true"/><small>{tr({ zh: '下一站', en: 'Next stop' })}</small><span>{tr(SHANGHAI_VIEWS[next])}</span>
      <ChevronRight aria-hidden="true"/>
    </button>}
  </>;
}

function PhotoPreview({ photo }: { photo: ShanghaiPhoto }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(photo.preview);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  return <img ref={image} loading="lazy" className={styles.preview}
    alt={photo.cameraId ? tr(SHANGHAI_VIEWS[photo.cameraId]) : tr({ zh: '上海取景', en: 'Shanghai scene' })}/>;
}

function Album({ journal, choose }: { journal: JournalActions; choose: Choose }) {
  const [photos, setPhotos] = useState<ShanghaiPhoto[]>();
  const [failed, setFailed] = useState(false);
  const [removing, setRemoving] = useState<number>();
  useEffect(() => {
    let active = true;
    void listShanghaiPhotos().then(result => {
      if (active) { setPhotos(result); setFailed(false); }
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [journal.data.photoVersion]);

  async function remove(createdAt: number) {
    try {
      await deleteShanghaiPhoto(createdAt);
      setPhotos(previous => previous?.filter(photo => photo.createdAt !== createdAt));
      setFailed(false);
    } catch { setFailed(true); }
    setRemoving(undefined);
  }

  return <>
    <p className="space-note">{tr({ zh: `本浏览器保留最近 ${PHOTO_LIMIT} 张上海照片的预览。原图保存在下载目录中。`,
      en: `This browser keeps your latest ${PHOTO_LIMIT} Shanghai previews. Your original photos are downloaded separately.` })}</p>
    {failed && <p className="space-note" role="alert">{tr({ zh: '暂时无法访问本机相册', en: 'Local photos are unavailable' })}</p>}
    {!photos && !failed && <p role="status" className="space-note">{tr({ zh: '正在读取相册…', en: 'Loading photos…' })}</p>}
    {photos?.length === 0 && <button className="btn-primary" type="button" onClick={journal.capture}>
      <Camera size={17} aria-hidden="true"/>{tr({ zh: '拍照', en: 'Take photo' })}
    </button>}
    {photos?.map(photo => {
      const view = photo.cameraId;
      return <figure className={styles.photo} key={photo.createdAt}>
        <PhotoPreview photo={photo}/>
        <figcaption>
          {view && <strong>{tr(SHANGHAI_VIEWS[view])}</strong>}
          <time dateTime={new Date(photo.createdAt).toISOString()}>{toLocalIsoDateTime(photo.createdAt)}</time>
        </figcaption>
        <div className={styles.actions}>
          {removing === photo.createdAt ? <>
            <button type="button" className="btn-secondary" onClick={() => setRemoving(undefined)}>{tr({ zh: '取消', en: 'Cancel' })}</button>
            <button type="button" className="space-control space-delete" onClick={() => void remove(photo.createdAt)}>
              {tr({ zh: '确认删除预览', en: 'Confirm deletion' })}
            </button>
          </> : <>
            {view && <button type="button" className="btn-secondary" onClick={() => choose(view)}>
              {tr({ zh: '回到机位', en: 'Revisit view' })}
            </button>}
            <button type="button" className="space-control space-delete" onClick={() => setRemoving(photo.createdAt)}>
              {tr({ zh: '删除预览', en: 'Delete preview' })}
            </button>
          </>}
        </div>
      </figure>;
    })}
  </>;
}

function Stop({ view, journal, choose }: { view: ShanghaiView; journal: JournalActions; choose: Choose }) {
  const { data, guide, walk, starts, mark } = journal;
  const preset = SHANGHAI_VIEWS[view];
  const [x, height, z] = preset.camera;
  const available = starts.includes(view);
  const visited = data.stops.has(view);
  const label = tr(preset);
  return <div className={styles.stop}>
    <button type="button" className="space-shortcut" onClick={() => choose(view)}>
      {visited ? <Check className={styles.check} aria-hidden="true"/> : <MapPin aria-hidden="true"/>}
      <span>{label}</span>
      {visited && <span className="sr-only">{tr({ zh: '已到访', en: 'Visited' })}</span>}
    </button>
    {isTourStart(view) ? <button type="button" className="space-control" onClick={() => guide(view)}
      aria-label={tr({ zh: `从${label}开始导览`, en: `Start a tour at ${label}` })}>
      <Play size={14} aria-hidden="true"/>{tr({ zh: '导览', en: 'Tour' })}
    </button> : available && <button type="button" className="space-control" onClick={() => walk(view)}
      aria-label={tr({ zh: `从${label}开始步行`, en: `Walk from ${label}` })}>
      <Footprints size={14} aria-hidden="true"/>{tr({ zh: '步行', en: 'Walk' })}
    </button>}
    {mark && available && !preset.inside && height >= -2 && height <= 9 &&
      <button type="button" className="space-icon" onClick={() => mark(x, z)}
        aria-label={tr({ zh: `在地图上标记${label}`, en: `Pin ${label} on the map` })}>
        <Compass size={17} aria-hidden="true"/>
      </button>}
  </div>;
}

export function JournalPage({ journal, section, choose, back, navigate }: {
  journal: JournalActions; section: JournalSection; choose: Choose; back: () => void;
  navigate: (event: KeyboardEvent<HTMLDivElement>) => void;
}) {
  const { data } = journal;
  const route = section === 'routes' ? data.route : undefined;
  const first = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    list.current?.scrollTo(0, 0);
  }, [route]);
  function up() {
    if (route) data.setRouteStart(undefined);
    else back();
  }
  const title = tr(route?.title ?? sections[section].label);
  return <div className="space-view-menu" onKeyDown={event => {
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229 ||
        event.metaKey || event.ctrlKey || event.altKey || (event.key === 'Escape' && event.repeat)) return;
    if (event.key === 'Escape' || event.key === 'ArrowLeft') { event.preventDefault(); up(); }
    else navigate(event);
  }}>
    <button ref={first} type="button" className="space-shortcut space-place-back" onClick={up}
      aria-label={tr({ zh: `返回，当前为${title}`, en: `Back from ${title}` })}>
      <ChevronLeft aria-hidden="true"/><span>{title}</span>
      {section === 'visits' && <small>{data.visited.length}</small>}
    </button>
    <div ref={list} className="space-view-choices">
      {section === 'photos' ? <Album journal={journal} choose={choose}/> : !data.catalogue ?
        <p role="status" className="space-note">{data.failed
          ? tr({ zh: '地标加载失败，请刷新重试', en: 'Could not load landmarks. Refresh to try again.' })
          : tr({ zh: '正在读取地标…', en: 'Loading landmarks…' })}</p> : <>
        {data.blocked && <p className="space-note" role="alert">
          {tr({ zh: '本机存储受限，新足迹可能无法保留。', en: 'Local storage is restricted. New visits may not be saved.' })}
        </p>}
        {section === 'visits' ? <>
          <p className="space-note">{tr({ zh: '抵达地标后会在本浏览器留下足迹。选择地点可再次前往。',
            en: 'Visits are saved in this browser when you reach a landmark. Select a place to return.' })}</p>
          {data.visited.slice().reverse().map(point => <Stop key={point.id} journal={journal} choose={choose} view={point.cameraId}/>)}
        </> : route ? <>
          {data.next ? <button type="button" className="btn-primary" onClick={() => data.next && choose(data.next)}>
            {tr({ zh: '前往下一站', en: 'Go to next stop' })}
          </button> : <p className="space-note" role="status">{tr({ zh: '已走完这条路线', en: 'Route complete' })}</p>}
          {route.stops.map(view => <Stop key={view} journal={journal} choose={choose} view={view}/>)}
        </> : <section className="space-place-area">
          {data.catalogue.shanghaiRoutes.map(item => <button key={item.stops[0]} type="button" className="space-shortcut"
            onClick={() => data.setRouteStart(item.stops[0])}>
            <Compass aria-hidden="true"/><span>{tr(item.title)}</span>
            <small>{item.stops.filter(key => data.stops.has(key)).length}/{item.stops.length}</small>
            <ChevronRight aria-hidden="true"/>
          </button>)}
        </section>}
      </>}
    </div>
  </div>;
}
