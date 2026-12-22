export type WallpaperCrop = { x: number; y: number; zoom: number };
export type WallpaperAdjustments = { portrait?: WallpaperCrop; landscape?: WallpaperCrop; opacity: number; blur: number };
export const wallpaperDefaults: WallpaperAdjustments = { opacity: 40, blur: 0 };
export const wallpaperCenter: WallpaperCrop = { x: .5, y: .5, zoom: 1 };
export const clampWallpaper = (value: number, max: number) => Math.max(0, Math.min(value, max));

// Store a normalized focal point, so resizing never exposes an empty edge.
export function wallpaperFrame(photo: { width: number; height: number }, crop: WallpaperCrop, w: number, h: number) {
  const scale = Math.max(w / photo.width, h / photo.height) * crop.zoom;
  const width = photo.width * scale, height = photo.height * scale;
  return { width, height, left: -clampWallpaper(width * crop.x - w / 2, width - w),
    top: -clampWallpaper(height * crop.y - h / 2, height - h) };
}


export function moveWallpaper(photo: { width: number; height: number }, crop: WallpaperCrop, w: number, h: number,
  from: { x: number; y: number }, to: { x: number; y: number }, zoom: number): WallpaperCrop {
  zoom = Math.min(4, Math.max(1, zoom));
  const before = wallpaperFrame(photo, crop, w, h);
  const after = wallpaperFrame(photo, { ...crop, zoom }, w, h);
  const x = clampWallpaper((from.x - before.left) * zoom / crop.zoom - to.x, after.width - w);
  const y = clampWallpaper((from.y - before.top) * zoom / crop.zoom - to.y, after.height - h);
  return { x: (x + w / 2) / after.width, y: (y + h / 2) / after.height, zoom };
}
