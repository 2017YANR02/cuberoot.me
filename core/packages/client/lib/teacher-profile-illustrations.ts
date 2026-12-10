import type { TeacherCardIllustration } from '@cuberoot/shared/platform';
import type { DirectoryImage } from './teacher-directory-api';

const illustrations: Record<TeacherCardIllustration | 'identity', DirectoryImage> = {
  identity: { id: -1, kind: 'teaching', url: '/images/teacher-profile-template/identity.jpg',
    captionZh: 'AI 示意图：二阶魔方和计时器', captionEn: 'AI illustration of a 2×2 cube and timer' },
  studio: { id: -2, kind: 'organization', url: '/images/teacher-profile-template/studio.jpg',
    captionZh: 'AI 示意图：转角魔方工作室', captionEn: 'AI illustration of Turning Point Cube Studio' },
  'small-group': { id: -3, kind: 'teaching', url: '/images/teacher-profile-template/small-group.jpg',
    captionZh: 'AI 示意图：两人练习二阶魔方', captionEn: 'AI illustration of two people practicing the 2×2 cube' },
  review: { id: -4, kind: 'teaching', url: '/images/teacher-profile-template/review.jpg',
    captionZh: 'AI 示意图：二阶魔方与复盘笔记', captionEn: 'AI illustration of a 2×2 cube and practice notebook' },
};

export function teacherProfileIllustration(key: keyof typeof illustrations | undefined) {
  return key ? illustrations[key] : undefined;
}
