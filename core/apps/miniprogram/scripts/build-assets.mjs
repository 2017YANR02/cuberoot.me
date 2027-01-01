import { fileURLToPath } from 'node:url';
import { posix, resolve } from 'node:path';
import { TIMER_INSPECTION_VOICE_COPY, TIMER_INSPECTION_VOICE_PHRASES } from '@cuberoot/shared/timer/sound-feedback';

// Both the builder and the WeChat package audit use paths relative to src/.
export function isDouyinSource(path, pages) {
  return path.startsWith('douyin/') || pages.some(page => path.startsWith(posix.dirname(page) + '/'));
}

export function isWechatSource(path, douyinPages) {
  // Both targets package the assistant and privacy pages.
  if (/^pages\/(assistant|privacy)\//.test(path)) return true;
  // Unregistered page files would otherwise still be compiled and shipped.
  if (path.startsWith('pages/payouts/')) return false;
  return !path.startsWith('custom-tab-bar/') && !isDouyinSource(path, douyinPages);
}

const contactAssetNames = [
  'author.png',
  'bilibili.png',
  'discord.png',
  'douyin.png',
  'email.png',
  'instagram.png',
  'kuaishou.png',
  'qq.png',
  'qr.png',
  'ruimin-wechat-qr.jpg',
  'tiktok.png',
  'wechat.png',
  'xiaohongshu.png',
  'youtube.png',
];

export const BUILD_ASSETS = [
  {
    source: resolve(
      import.meta.dirname,
      '..',
      '..',
      '..',
      'assets',
      'brand',
      'icon-192.png',
    ),
    output: 'assets/cuberoot-logo.png',
  },
  {
    source: resolve(
      import.meta.dirname,
      '..',
      'assets',
      'share-cover.png',
    ),
    output: 'assets/share-cover.png',
  },
  ...contactAssetNames.map((name) => ({
    source: resolve(import.meta.dirname, '..', 'assets', 'contact', name),
    output: `assets/contact/${name}`,
  })),
  {
    source: fileURLToPath(import.meta.resolve('@cuberoot/shared/timer/external-timer.css')),
    output: 'templates/external-timer.wxss',
  },
];

export const DOUYIN_TIMER_VOICE_ASSETS = Object.keys(TIMER_INSPECTION_VOICE_COPY)
  .filter((voice) => voice !== 'none')
  .flatMap((voice) => Object.keys(TIMER_INSPECTION_VOICE_PHRASES).map((cue) => {
    const output = `assets/timer-voice/${voice}-${cue}.mp3`;
    return { source: resolve(import.meta.dirname, '..', output), output };
  }));
