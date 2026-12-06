import type { TEACHER_CARD_ICON_KEYS } from '@cuberoot/shared/platform';
import { UserRound, BookOpen, ChartNoAxesColumn, Globe, Music, MapPin, Play, FileText, Heading, Image, Link2, MessageCircle, Mic, Quote } from '@app-foundation/icons/lucide';
import { isTeacherProfileCustomBlock, type TeacherProfileBlock } from '@cuberoot/shared/platform';
import { tr } from '@/i18n/tr';
import { localDirectoryText } from '@/lib/teacher-directory-presentation';

export const templateLabels = {
  bento: { zh: '自由网格', en: 'Freeform grid' },
  editorial: { zh: '博客名片', en: 'Editorial' },
  magazine: { zh: '杂志封面', en: 'Magazine' },
  portfolio: { zh: '作品集', en: 'Portfolio' },
} as const;
export const groups = {
  identity: { label: { zh: '个人名片', en: 'Profile card' }, Icon: UserRound },
  about: { label: { zh: '关于我', en: 'About' }, Icon: FileText },
  courses: { label: { zh: '在线课程', en: 'Online courses' }, Icon: BookOpen },
  teaching: { label: { zh: '教学相册', en: 'Photo gallery' }, Icon: Image },
  scripts: { label: { zh: '直播话术', en: 'Livestream scripts' }, Icon: Mic },
  contact: { label: { zh: '联系与关注', en: 'Contact and follow' }, Icon: MessageCircle },
  card: { label: { zh: '万能卡片', en: 'Card' }, Icon: FileText },
  embed: { label: { zh: '智能嵌入', en: 'Embed' }, Icon: Globe },
  section: { label: { zh: '分区标题', en: 'Section heading' }, Icon: Heading },
};

export function blockLabel(block: TeacherProfileBlock) {
  return (isTeacherProfileCustomBlock(block) ? localDirectoryText(block.titleZh, block.titleEn).trim() : '') || tr(groups[block.kind].label);
}

export const hints = {
  identity: { zh: '姓名、头像与授课地点。', en: 'Name, portrait and teaching location.' },
  about: { zh: '写下教学经历、擅长方向和适合的学员。', en: 'Introduce your teaching experience and specialties.' },
  courses: { zh: '自动展示已发布的在线课程。', en: 'Lists your published courses automatically.' },
  teaching: { zh: '上传课堂照片，为每张照片添加说明。', en: 'Add classroom photos and captions.' },
  scripts: { zh: '自动展示已公开的直播话术。', en: 'Lists your public livestream scripts automatically.' },
  contact: { zh: '添加学员可以找到你的联系方式。', en: 'Choose how students can reach you.' },
  card: { zh: '添加标题、正文、指标、配图或链接。', en: 'Add a title, text, metric, photo, or link.' },
  embed: { zh: '粘贴链接、经纬度或 GitHub 用户名。', en: 'Paste a link, coordinates, or a GitHub username.' },
  section: { zh: '给下方的内容加一个标题。', en: 'Add a heading for the content below.' },
};

export const bentoLibrary = ['card', 'embed', 'section'] as const;

export const cardIcons = { image: Image, link: Link2, quote: Quote, metric: ChartNoAxesColumn, map: MapPin, music: Music, video: Play, globe: Globe, book: BookOpen } satisfies Record<typeof TEACHER_CARD_ICON_KEYS[number], typeof Image>;
