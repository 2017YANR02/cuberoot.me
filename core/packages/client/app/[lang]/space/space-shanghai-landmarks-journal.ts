import { spaceHidden, watchSpaceWindow } from './space-window';
import { isRoadVehicle } from './space-travel-modes';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { SpaceScene } from './space-scene';
import { loadSpaceDiscoveries, saveSpaceDiscoveries, type SpaceNavigation, type SpaceSession } from './space-save';
import { SHANGHAI_VIEWS, type ShanghaiView } from './space-shanghai';
import type { ShanghaiLandmark } from './space-shanghai-landmarks';
import { saveShanghaiPhoto } from './space-shanghai-landmarks-photos';

type Catalogue = typeof import('./space-shanghai-landmarks');
type JournalInput = {
  scene: RefObject<SpaceScene | null>;
  cityReady: boolean;
  active: boolean;
  camera?: ShanghaiView | null;
  navigation: SpaceNavigation;
};

function spot(world: SpaceScene | null, catalogue?: Catalogue, player = world?.getPlayerSnapshot?.()) {
  if (!player || !catalogue) return;
  const onVehicle = isRoadVehicle(player.navigation) || player.navigation === 'ship';
  return catalogue.landmarkAt(player, onVehicle ? world?.mapOrigin?.() : undefined);
}

export function useShanghaiJournal({ scene, cityReady, active, camera, navigation }: JournalInput) {
  const [catalogue, setCatalogue] = useState<Catalogue>();
  const [failed, setFailed] = useState(false);
  const [entries, setEntries] = useState<string[]>([]);
  const [blocked, setBlocked] = useState(false);
  const [arrival, setArrival] = useState<ShanghaiLandmark>();
  const [previewBlocked, setPreviewBlocked] = useState(false);
  const [photoVersion, setPhotoVersion] = useState(0);
  const [routeStart, setRouteStart] = useState<ShanghaiView>();
  const seen = useRef(new Set<string>());

  function restore(session: SpaceSession | null) {
    setEntries(loadSpaceDiscoveries(session));
  }
  // Old sessions used camera keys. Only show known records and use one
  // canonical ID per stop when the session is next saved.
  const visited = useMemo(() => {
    const known = new Set<ShanghaiLandmark>();
    if (catalogue) for (const id of entries) {
      const value = catalogue.landmarkById(id) ?? catalogue.landmarkForCamera(id);
      if (value) known.add(value);
    }
    return [...known];
  }, [entries, catalogue]);
  const discovered = useMemo(() => catalogue ? visited.map(item => item.id) : entries, [catalogue, visited, entries]);
  const stops = useMemo(() => new Set(visited.map(item => item.cameraId)), [visited]);
  const route = catalogue?.shanghaiRoutes.find(item => item.stops[0] === routeStart);
  const next = route?.stops.find(key => !stops.has(key));
  useEffect(() => { seen.current = new Set(discovered); }, [discovered]);

  useEffect(() => {
    if (!cityReady || catalogue) return;
    let cancelled = false;
    void import('./space-shanghai-landmarks').then(module => {
      if (!cancelled) { setCatalogue(module); setFailed(false); }
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [cityReady, catalogue]);

  useEffect(() => {
    if (!active || !catalogue) return;
    function sample() {
      if (spaceHidden()) return;
      const here = spot(scene.current, catalogue);
      if (!here || seen.current.has(here.id)) return;
      seen.current.add(here.id);
      const updated = [...seen.current];
      setEntries(updated);
      setBlocked(!saveSpaceDiscoveries(updated));
      setArrival(here);
    }
    // A view switch begins a 450 ms flight. Do not award the destination
    // when it is requested. Free movement samples avoid the render loop.
    const initial = window.setTimeout(sample, 0);
    const moving = navigation !== 'orbit';
    const timer = moving ? window.setInterval(sample, 400) : window.setTimeout(sample, 600);
    const settled = moving ? undefined : window.setTimeout(sample, 1500);
    const stopWatchingWindow = watchSpaceWindow(sample);
    return () => {
      window.clearTimeout(initial);
      if (moving) window.clearInterval(timer);
      else window.clearTimeout(timer);
      window.clearTimeout(settled);
      stopWatchingWindow();
    };
  }, [active, camera, navigation, catalogue, scene]);

  useEffect(() => {
    if (!arrival) return;
    const timeout = window.setTimeout(() => setArrival(undefined), 2100);
    return () => window.clearTimeout(timeout);
  }, [arrival]);

  function photoFrame() {
    const world = scene.current;
    const player = world?.getPlayerSnapshot?.();
    // Shanghai can also display a player's own room. This album is only
    // for city scenes. Never save the layout or a free-roaming position.
    if (!player || !Object.hasOwn(SHANGHAI_VIEWS, player.view)) {
      setPreviewBlocked(false);
      return;
    }
    return { view: player.navigation === 'orbit'
      ? catalogue?.arrivedCamera(player) : spot(world, catalogue, player)?.cameraId };
  }

  async function rememberPhoto(image: Blob, createdAt: number, view?: ShanghaiView) {
    try {
      await saveShanghaiPhoto(image, createdAt, view);
      setPreviewBlocked(false);
      setPhotoVersion(version => version + 1);
    } catch { setPreviewBlocked(true); }
  }

  return { restore, discovered, visited, catalogue, blocked, failed, stops, route, next, setRouteStart,
    arrival: active ? arrival : undefined,
    previewBlocked, photoVersion, rememberPhoto, photoFrame };
}

export type ShanghaiJournal = ReturnType<typeof useShanghaiJournal>;
