import { afterEach, describe, expect, it, vi } from 'vitest';
import { wallpaperCenter, wallpaperDefaults } from '@cuberoot/shared/appearance';
import { choosePicture, savePicture, type Picture } from '../src/lib/native-wallpaper';
import { createWallpaperMethods } from '../src/lib/wallpaper-editor';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function samplePicture(id = '1001'): Picture {
  const mode = { ...wallpaperDefaults, portrait: { ...wallpaperCenter }, landscape: { ...wallpaperCenter } };
  return {
    id,
    path: `/user/wallpaper-${id}.jpg`,
    width: 1000,
    height: 1000,
    light: mode,
    dark: { ...mode, portrait: { ...wallpaperCenter }, landscape: { ...wallpaperCenter } },
  };
}

describe('native photo wallpaper safety', () => {
  it('calls error cleanly instead of throwing when chooseMedia or chooseImage returns empty arrays', () => {
    const getImageInfo = vi.fn();
    const error = vi.fn();
    const onImage = vi.fn();
    vi.stubGlobal('wx', {
      chooseMedia: (options: { success?: (res: { tempFiles?: Array<{ tempFilePath?: string }> }) => void }) => {
        options.success?.({ tempFiles: [] });
      },
      getImageInfo,
    });
    expect(() => choosePicture(onImage, error)).not.toThrow();
    expect(error).toHaveBeenCalledTimes(1);
    expect(getImageInfo).not.toHaveBeenCalled();

    error.mockClear();
    vi.stubGlobal('wx', {
      chooseMedia: (options: { success?: (res: { tempFiles?: Array<{ tempFilePath?: string }> }) => void }) => {
        options.success?.({ tempFiles: [{}] });
      },
      getImageInfo,
    });
    expect(() => choosePicture(onImage, error)).not.toThrow();
    expect(error).toHaveBeenCalledTimes(1);
    expect(getImageInfo).not.toHaveBeenCalled();

    error.mockClear();
    vi.stubGlobal('wx', {
      chooseImage: (options: { success?: (res: { tempFilePaths?: string[] }) => void }) => {
        options.success?.({ tempFilePaths: [] });
      },
      getImageInfo,
    });
    expect(() => choosePicture(onImage, error)).not.toThrow();
    expect(error).toHaveBeenCalledTimes(1);
    expect(getImageInfo).not.toHaveBeenCalled();
  });

  it('preserves the original storage error if rollback storage write also fails', () => {
    const primaryError = new Error('storage quota exceeded');
    const rollbackError = new Error('rollback storage locked');
    let setCalls = 0;
    const unlinkSync = vi.fn();
    const copyFileSync = vi.fn();
    vi.stubGlobal('wx', {
      env: { USER_DATA_PATH: '/user' },
      getStorageSync: () => ({ items: [] }),
      setStorageSync: () => {
        setCalls++;
        if (setCalls === 1) throw primaryError;
        throw rollbackError;
      },
      getFileSystemManager: () => ({ copyFileSync, unlinkSync }),
    });

    const photo = { ...samplePicture('2001'), path: '/tmp/picked.jpg' };
    expect(() => savePicture(photo, 'light', false, () => true)).toThrow(primaryError);
    expect(setCalls).toBe(2);
    expect(unlinkSync).toHaveBeenCalledWith('/user/wallpaper-2001.jpg');
  });

  it('caches viewport dimensions across touchmove drag frames instead of querying system info each frame', () => {
    const photo = samplePicture('3001');
    const getWindowInfo = vi.fn(() => ({ windowWidth: 390, windowHeight: 844 }));
    const getSystemInfoSync = vi.fn(() => ({ windowWidth: 390, windowHeight: 844 }));
    vi.stubGlobal('wx', {
      getWindowInfo,
      getSystemInfoSync,
      getStorageSync: () => ({ items: [photo], light: photo.id }),
      showToast: vi.fn(),
    });

    const handlers = createWallpaperMethods({
      scheme: () => 'light',
      refresh: vi.fn(),
      commit: () => true,
    });
    const page: Record<string, any> = {
      data: { accountSection: 'settings', isTimelineEntry: false, wallEditor: null },
      setData(patch: Record<string, unknown>) { Object.assign(this.data, patch); },
      refreshLocale: vi.fn(),
      ...handlers,
    };

    page.selectPicture({ currentTarget: { dataset: { id: photo.id, edit: '1' } } } as unknown as WechatMiniprogram.TouchEvent);
    const callsAfterOpen = getWindowInfo.mock.calls.length + getSystemInfoSync.mock.calls.length;
    expect(callsAfterOpen).toBe(1);

    page.dragPicture({ type: 'touchstart', touches: [{ clientX: 100, clientY: 100 }] } as unknown as WechatMiniprogram.TouchEvent);
    const callsAfterStart = getWindowInfo.mock.calls.length + getSystemInfoSync.mock.calls.length;

    for (let i = 1; i <= 10; i++) {
      page.dragPicture({ type: 'touchmove', touches: [{ clientX: 100 + i * 5, clientY: 100 + i * 3 }] } as unknown as WechatMiniprogram.TouchEvent);
    }
    expect(getWindowInfo.mock.calls.length + getSystemInfoSync.mock.calls.length).toBe(callsAfterStart);
    expect(page.data.wallEditor).toBeTruthy();

    page.onResize();
    expect(getWindowInfo.mock.calls.length + getSystemInfoSync.mock.calls.length).toBe(callsAfterStart + 1);
  });
});
