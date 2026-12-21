// Animation gallery data for the desk-pet "图鉴 / Animations" panel.
// Each character's showcase animations (internal mini-/react-/drag poses omitted).
// Files live under public/deskpet/<base>; the gallery renders them as plain <img>,
// so states the runtime state-machine doesn't drive yet still preview here.

import { CLAWD_AVATAR_PRESETS } from '@cuberoot/shared/account-avatar';
import { PLAYTIME_SCENES } from './deskpet-playtime';
import { ROOTBEAST_BASE, ROOTBEAST_SCENES, ROOTBEAST_VERSION } from './deskpet-rootbeast';
import { ORIGINAL_BASE, ORIGINAL_CHARACTERS, ORIGINAL_SCENES, ORIGINAL_VERSION } from './deskpet-originals';

export interface PetAnim {
  file: string;
  legacyFile?: string;
  posterSrc?: string;
  zh: string;
  en: string;
  state?: string;
  src?: string;
}

export interface PetGalleryGroup {
  id: string;
  zh: string;
  en: string;
  base: string;
  anims: PetAnim[];
  // SVGs whose animation is driven by an embedded <script> (cloudling). Scripts
  // don't run inside <img>, so these must render via <object> or they show a
  // blank/initial frame. CSS-keyframe SVGs (Clawd) and .png animate in <img>.
  scripted?: boolean;
  // Cache-buster appended as ?v= to each file URL. /deskpet/* ships a 1-year
  // immutable Cache-Control (next.config.ts), so regenerated files MUST bump
  // this or returning visitors keep the stale cached animation forever.
  v?: string;
  // Optional CSS zoom: several characters are authored small inside a large canvas
  // (cloud centered with float headroom; pixel crab/pig sitting low with jump
  // headroom above), so they read tiny at native scale — bump to match the cats.
  // The media cell clips overflow, so scaleOrigin anchors where the figure sits
  // (e.g. 'center 82%' keeps a ground-standing sprite's feet in frame).
  scale?: number;
  scaleOrigin?: string;
  pixel?: boolean;
  lightBackground?: boolean;
}

export const PET_GALLERY: PetGalleryGroup[] = [
  ...ORIGINAL_CHARACTERS.map(character => ({
    ...character, base: ORIGINAL_BASE, v: ORIGINAL_VERSION, lightBackground: true,
    anims: ORIGINAL_SCENES.filter(scene => scene.character === character.id),
  })),
  {
    id: 'rootbeast', zh: '根号兽', en: 'Root Beast',
    base: ROOTBEAST_BASE, v: ROOTBEAST_VERSION, anims: ROOTBEAST_SCENES,
  },
  {
    id: 'clawd', zh: '螃蟹 Clawd', en: 'Clawd', base: '/deskpet/', scale: 1.85, scaleOrigin: 'center 82%',
    anims: [
      ...CLAWD_AVATAR_PRESETS.map(({ file, zh, en }) => ({ file, zh, en })),
      ...PLAYTIME_SCENES,
    ],
  },
  {
    id: 'calico', zh: '三花猫 Calico', en: 'Calico', base: '/deskpet/calico/',
    anims: [
      { file: 'calico-idle.png', zh: '待机', en: 'Idle'
    },
      { file: 'calico-thinking.png', zh: '思考', en: 'Thinking' },
      { file: 'calico-working-typing.png', zh: '打字', en: 'Typing' },
      { file: 'calico-working-building.png', zh: '搭建', en: 'Building' },
      { file: 'calico-working-juggling.png', zh: '抛接', en: 'Juggling'
    },
      { file: 'calico-working-conducting.png', zh: '指挥', en: 'Conducting'
    },
      { file: 'calico-working-sweeping.png', zh: '打扫', en: 'Sweeping'
    },
      { file: 'calico-working-carrying.png', zh: '搬运', en: 'Carrying'
    },
      { file: 'calico-happy.png', zh: '开心', en: 'Happy'
    },
      { file: 'calico-error.png', zh: '出错', en: 'Error'
    },
      { file: 'calico-notification.png', zh: '提醒', en: 'Notification' },
      { file: 'calico-yawning.png', zh: '打哈欠', en: 'Yawn' },
      { file: 'calico-sleeping.png', zh: '睡觉', en: 'Sleeping'
    },
      { file: 'calico-waking.png', zh: '醒来', en: 'Waking'
    },
    ]
},
  {
    id: 'cloudling', zh: '云宝 Cloudling', en: 'Cloudling', base: '/deskpet/cloudling/', scripted: true, scale: 1.5, scaleOrigin: 'center 45%',
    anims: [
      { file: 'cloudling-idle.svg', zh: '待机', en: 'Idle'
    },
      { file: 'cloudling-thinking.svg', zh: '思考', en: 'Thinking' },
      { file: 'cloudling-typing.svg', zh: '打字', en: 'Typing' },
      { file: 'cloudling-building.svg', zh: '搭建', en: 'Building' },
      { file: 'cloudling-juggling.svg', zh: '抛接', en: 'Juggling'
    },
      { file: 'cloudling-conducting.svg', zh: '指挥', en: 'Conducting'
    },
      { file: 'cloudling-sweeping.svg', zh: '打扫', en: 'Sweeping'
    },
      { file: 'cloudling-carrying.svg', zh: '搬运', en: 'Carrying'
    },
      { file: 'cloudling-attention.svg', zh: '注意', en: 'Attention' },
      { file: 'cloudling-error.svg', zh: '出错', en: 'Error'
    },
      { file: 'cloudling-notification.svg', zh: '提醒', en: 'Notification' },
      { file: 'cloudling-idle-reading.svg', zh: '阅读', en: 'Reading'
    },
      { file: 'cloudling-dozing.svg', zh: '打盹', en: 'Doze' },
      { file: 'cloudling-sleeping.svg', zh: '睡觉', en: 'Sleeping'
    },
    ]
},
];

// Only catalogue entries can be addressed. Legacy images get stable IDs without
// adding new states to the desktop pet engine.
export function galleryGroups(character: string) {
  return PET_GALLERY.filter(group => group.id === character);
}

export function galleryMedia(group: PetGalleryGroup, anim: PetAnim) {
  return {
    ...anim,
    state: anim.state ?? `art:${group.id}:${anim.file}`,
    src: anim.src ?? group.base + anim.file + (group.v ? `?v=${group.v}` : ''),
    scripted: group.scripted,
  };
}

export function galleryItem(character: string, state: string) {
  for (const group of galleryGroups(character)) {
    const item = group.anims.find(anim => (anim.state ?? `art:${group.id}:${anim.file}`) === state);
    if (item) return galleryMedia(group, item);
  }
}
