import { wallpaperCenter, wallpaperDefaults } from '@cuberoot/shared/appearance';
import { adjustPicture, choosePicture, deletePicture, gallery, pictureView, savePicture, screenViewport, touchPoint, type Picture, type Viewport } from './native-wallpaper';
import { miniProgramApi } from './platform';
import { tr } from './i18n';

export function wallpaperLabels() {
  return {
    title: tr({ zh: '背景', en: 'Background' }), cancel: tr({ zh: '取消', en: 'Cancel' }),
    solid: tr({ zh: '纯色', en: 'Solid color' }),
    add: tr({ zh: '添加图片', en: 'Add photo' }), edit: tr({ zh: '编辑', en: 'Edit' }),
    done: tr({ zh: '完成', en: 'Done' }), preview: tr({ zh: '预览', en: 'Preview' }),
    zoom: tr({ zh: '缩放', en: 'Zoom' }), opacity: tr({ zh: '不透明度', en: 'Opacity' }),
    blur: tr({ zh: '模糊', en: 'Blur' }), both: tr({ zh: '同时用于浅色和深色', en: 'Apply to light and dark' }),
    replace: tr({ zh: '换图', en: 'Replace' }), reset: tr({ zh: '重置', en: 'Reset' }),
    portrait: tr({ zh: '竖屏', en: 'Portrait' }), landscape: tr({ zh: '横屏', en: 'Landscape' }),
    remove: tr({ zh: '删除', en: 'Delete' }), photo: tr({ zh: '图片', en: 'Photo' }),
  };
}
type Draft = { photo: Picture; scheme: 'light' | 'dark'; rotated: boolean; both: boolean; preview: boolean; saved: boolean };
export type Editor = Draft & { view: ReturnType<typeof pictureView> };
type Context = {
  data: { wallEditor: Editor | null; accountSection: string; isTimelineEntry: boolean };
  setData(patch: object): void;
  refreshLocale(): void;
};
const touches = new WeakMap<Context, ReturnType<typeof touchPoint>>();
const screens = new WeakMap<Context, Viewport>();
function cachedScreen(page: Context, refresh = false): Viewport {
  if (!refresh) {
    const existing = screens.get(page);
    if (existing) return existing;
  }
  const current = screenViewport();
  screens.set(page, current);
  return current;
}
function render(page: Context, draft: Draft, screen = cachedScreen(page)) {
  const view = pictureView(draft.photo, draft.scheme, draft.rotated, screen);
  page.setData({ wallEditor: { ...draft, view } });
}
export function createWallpaperMethods(host: {
  scheme(): 'light' | 'dark';
  refresh(): void;
  commit(scheme: 'light' | 'dark', both: boolean): boolean;
}) {
  function close(page: Context) {
    touches.delete(page);
    screens.delete(page);
    page.setData({ wallEditor: null });
    host.refresh();
  }
  function error() {
    miniProgramApi().showToast({ title: tr({ zh: '请检查图片或存储空间', en: 'Check photo or storage' }), icon: 'none' });
  }
  function commit(page: Context, draft: Draft) {
    try {
      savePicture(draft.photo, draft.scheme, draft.both, () => host.commit(draft.scheme, draft.both));
      close(page);
      page.refreshLocale();
    } catch { error(); }
  }
  return {
    addPicture(this: Context) {
      if (this.data.isTimelineEntry || this.data.accountSection !== 'settings') return;
      choosePicture(photo => render(this, { photo, scheme: host.scheme(), both: false, preview: false, rotated: false, saved: false }, cachedScreen(this, true)), error);
    },
    selectPicture(this: Context, e: WechatMiniprogram.TouchEvent) {
      const photo = gallery().items.find(item => item.id === e.currentTarget.dataset.id);
      if (!photo || this.data.accountSection !== 'settings' || this.data.isTimelineEntry) return;
      const draft = { photo, scheme: host.scheme(), both: false, rotated: false, preview: false, saved: true };
      if (e.currentTarget.dataset.edit) render(this, draft, cachedScreen(this, true));
      else commit(this, draft);
    },
    changePicture(this: Context, e: WechatMiniprogram.CustomEvent<{ value: number }>) {
      const draft = this.data.wallEditor;
      if (!draft) return;
      const { photo, scheme, rotated } = draft;
      const field = e.currentTarget.dataset.field;
      const value = Number(e.detail.value);
      if (!Number.isFinite(value)) return;
      const screen = cachedScreen(this);
      render(this, { ...draft, photo: field === 'zoom' ? adjustPicture(photo, scheme, rotated, undefined, undefined, value / 100, screen)
        : { ...photo, [scheme]: { ...photo[scheme], [field]: value } } }, screen);
    },
    dragPicture(this: Context, e: WechatMiniprogram.TouchEvent) {
      const draft = this.data.wallEditor;
      if (!draft || !e.touches.length) { touches.delete(this); return; }
      const screen = cachedScreen(this, e.type === 'touchstart');
      const next = touchPoint(e.touches, draft.rotated, screen);
      const last = touches.get(this);
      touches.set(this, next);
      if (e.type === 'touchmove' && last) render(this, { ...draft,
        photo: adjustPicture(draft.photo, draft.scheme, draft.rotated, last, next, undefined, screen) }, screen);
    },
    pictureAction(this: Context, e: WechatMiniprogram.TouchEvent) {
      const draft = this.data.wallEditor;
      if (!draft) return;
      const { photo, scheme, view } = draft;
      switch (e.currentTarget.dataset.action) {
        case 'done': commit(this, draft); break;
        case 'cancel': close(this); break;
        case 'rotate': render(this, { ...draft, rotated: !draft.rotated }); break;
        case 'both': render(this, { ...draft, both: !draft.both }); break;
        case 'reset': render(this, { ...draft, photo: { ...photo,
          [scheme]: { ...photo[scheme], ...wallpaperDefaults, [view.orientation]: wallpaperCenter } } }); break;
        case 'preview':
          if (draft.preview) host.refresh();
          else this.setData({ nativeWallpaper: pictureView(photo, scheme, false, cachedScreen(this)) });
          render(this, { ...draft, preview: !draft.preview }); break;
        case 'delete':
          miniProgramApi().showModal({ title: tr({ zh: '从本机删除这张背景图片？', en: 'Delete this background?' }),
            success: result => {
              if (!result.confirm) return;
              try { deletePicture(photo); close(this); this.refreshLocale(); } catch { error(); }
            } });
      }
    },
    onResize(this: Context) {
      const draft = this.data.wallEditor;
      if (draft) render(this, draft, cachedScreen(this, true));
    },
  };
}
