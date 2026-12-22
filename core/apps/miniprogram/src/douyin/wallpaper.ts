import { miniProgramApi } from '../lib/platform';
import { clearPicture, gallery, pictureView } from '../lib/native-wallpaper';
export { gallery };

export function systemScheme() {
  const api = miniProgramApi();
  return (api.getAppBaseInfo?.().theme ?? api.getSystemInfoSync().theme) === 'dark' ? 'dark' : 'light';
}
export function refreshQueryWallpaper() {
  const photos = gallery();
  const scheme = systemScheme();
  const selected = photos.items.find(p => p.id === photos[scheme]);
  const nativeWallpaper = selected ? pictureView(selected, scheme) : null;
  for (const page of getCurrentPages()) page.setData({ nativeWallpaper, wallScheme: scheme });
}
export function setSolid() {
  clearPicture(systemScheme());
  refreshQueryWallpaper();
}
