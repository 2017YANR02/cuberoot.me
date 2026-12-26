import {
  wallpaperCenter, wallpaperDefaults, wallpaperFrame, moveWallpaper, type WallpaperAdjustments,
  decodeMiniProgramPreferences,
} from '@cuberoot/shared/appearance';
import { nativeUserDataPath } from './native-file-path';
import { miniProgramApi, isDouyinMiniProgram } from './platform';

type Scheme = 'light' | 'dark';
export type Picture = { id: string; path: string; width: number; height: number } & Record<Scheme, WallpaperAdjustments>;
type Gallery = { items: Picture[]; light?: string; dark?: string };
const storage = 'cuberoot.wallpapers.v1';
export function gallery(): Gallery {
  try {
    const saved = miniProgramApi().getStorageSync(storage);
    if (Array.isArray(saved?.items)) return saved;
  } catch { /* Native storage may be unavailable. */ }
  return { items: [] };
}
export type Viewport = { w: number; h: number; scale: number };
export function screenViewport(): Viewport {
  const api = miniProgramApi();
  const { windowWidth: w, windowHeight: h } = api.getWindowInfo?.() ?? api.getSystemInfoSync();
  return { w, h, scale: 1 };
}
export function viewport(rotated = false, screen?: Viewport): Viewport {
  const base = screen ?? screenViewport();
  const scale = rotated ? Math.min(base.w / base.h, base.h / base.w) : 1;
  return { w: rotated ? base.h * scale : base.w, h: rotated ? base.w * scale : base.h, scale };
}
export function pictureView(photo: Picture, scheme: Scheme, rotated = false, screen?: Viewport) {
  const { w, h, scale } = viewport(rotated, screen);
  const orientation = h > w ? 'portrait' : 'landscape';
  const settings = photo[scheme];
  const crop = settings[orientation] ?? settings.portrait ?? settings.landscape ?? wallpaperCenter;
  const { width, height, left, top } = wallpaperFrame(photo, crop, w, h);
  return { path: photo.path, orientation, crop, w, h, opacity: settings.opacity, blur: settings.blur,
    zoom: Math.round(crop.zoom * 100),
    style: `width:${width}px;height:${height}px;left:${left}px;top:${top}px;opacity:${settings.opacity / 100};filter:blur(${settings.blur * scale}px)` };
}
export function selectedPicture(scheme: Scheme) {
  try {
    const prefs = decodeMiniProgramPreferences(miniProgramApi().getStorageSync('cuberoot.preferences.v1'));
    if (prefs?.[scheme === 'light' ? 'lightBackground' : 'darkBackground'] !== 'auto') return null;
    const list = gallery();
    const photo = list.items.find(item => item.id === list[scheme]);
    return photo ? pictureView(photo, scheme) : null;
  } catch { return null; }
}

export function choosePicture(ready: (photo: Picture) => void, error: () => void) {
  const api = miniProgramApi();
  const fail = (result: { errMsg?: string }) => { if (!/cancel/i.test(result.errMsg ?? '')) error(); };
  const read = (path: string) => api.getImageInfo({ src: path, fail, success(info) {
    if (!info.width || !info.height) { error(); return; }
    ready({ id: String(Date.now()), path, width: info.width, height: info.height,
      light: wallpaperDefaults, dark: wallpaperDefaults });
  } });
  const pick = (path?: string) => { if (path) read(path); else error(); };
  if (!isDouyinMiniProgram() && typeof api.chooseMedia === 'function') {
    api.chooseMedia({ count: 1, mediaType: ['image'], sourceType: ['album'], sizeType: ['compressed'],
      success: result => pick(result?.tempFiles?.[0]?.tempFilePath), fail });
  } else {
    api.chooseImage({ count: 1, sourceType: ['album'], sizeType: ['compressed'],
      success: result => pick(result?.tempFilePaths?.[0]), fail });
  }
}

function filePath(photo: Picture) {
  const root = nativeUserDataPath(miniProgramApi());
  if (!root || !/^\d+$/.test(photo.id)) throw Error();
  const ext = photo.path.match(/\.(png|jpeg|jpg|webp|heic|avif)$/i)?.[1] ?? 'jpg';
  return root + '/wallpaper-' + photo.id + '.' + ext;
}
function unlink(photo: Picture) {
  try {
    if (photo.path === filePath(photo)) miniProgramApi().getFileSystemManager().unlinkSync(photo.path);
  } catch { /* The host may have already reclaimed the file. */ }
}
export function savePicture(photo: Picture, scheme: Scheme, both: boolean, commit: () => boolean) {
  const api = miniProgramApi();
  const before = gallery();
  const next = { ...before, items: before.items.filter(item => item.id !== photo.id) };
  const fresh = before.items.length === next.items.length;
  const path = fresh ? filePath(photo) : photo.path;
  const saved = { ...photo, path };
  next[scheme] = photo.id;
  if (both) {
    const other = scheme === 'light' ? 'dark' : 'light';
    saved[other] = photo[scheme];
    next[other] = photo.id;
  }
  next.items.unshift(saved);
  if (fresh) api.getFileSystemManager().copyFileSync(photo.path, path);
  try {
    api.setStorageSync(storage, next);
    if (!commit()) throw Error();
  } catch (error) {
    if (fresh) unlink(saved);
    try { api.setStorageSync(storage, before); } catch { /* Preserve the original save failure. */ }
    throw error;
  }
}
export function clearPicture(scheme: Scheme) {
  const list = gallery();
  delete list[scheme];
  miniProgramApi().setStorageSync(storage, list);
}
export function deletePicture(photo: Picture) {
  const list = gallery();
  list.items = list.items.filter(item => item.id !== photo.id);
  if (list.light === photo.id) delete list.light;
  if (list.dark === photo.id) delete list.dark;
  miniProgramApi().setStorageSync(storage, list);
  unlink(photo);
}
type Point = { x: number; y: number; distance?: number };
export function touchPoint(touches: readonly { clientX: number; clientY: number }[], rotated: boolean, screen?: Viewport) {
  const [a, b = a] = touches;
  const base = screen ?? screenViewport();
  const { w, h } = viewport(rotated, base);
  return { x: (a.clientX + b.clientX - base.w + w) / 2, y: (a.clientY + b.clientY - base.h + h) / 2,
    distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) };
}
export function adjustPicture(photo: Picture, scheme: Scheme, rotated: boolean, from?: Point, to?: Point, zoom?: number, screen?: Viewport) {
  const { crop, w, h, orientation } = pictureView(photo, scheme, rotated, screen);
  const mid = { x: w / 2, y: h / 2 };
  const factor = from?.distance && to?.distance ? to.distance / from.distance : 1;
  const next = moveWallpaper(photo, crop, w, h, from ?? mid, to ?? mid, zoom ?? crop.zoom * factor);
  return { ...photo, [scheme]: { ...photo[scheme], [orientation]: next } };
}
