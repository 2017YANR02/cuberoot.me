import { isTeacherProfileCustomBlock, normalizeTeacherProfileLayout, teacherWidgetSource, type TeacherProfileLayout } from '@cuberoot/shared/platform';
import type { DirectoryContacts } from './teacher-directory-api';
import standardLayout from './teacher-profile-standard.json';

export function createStandardTeacherProfileLayout(contacts: DirectoryContacts) {
  const layout = normalizeTeacherProfileLayout(standardLayout);
  if (!layout) throw new Error('Invalid standard teacher profile layout');
  const wechat = teacherWidgetSource(`wechat:${contacts.wechat ?? ''}`);
  const email = teacherWidgetSource(`mailto:${contacts.email ?? ''}`);
  const publicWeChat = wechat?.type === 'contact' && wechat.channel === 'wechat' ? wechat : undefined;
  const publicEmail = email?.type === 'contact' && email.channel === 'mailto' ? email : undefined;
  const contactCopy = publicWeChat
    ? publicEmail
      ? { zh: '微信咨询上课，邮箱联系课程合作。', en: 'Use WeChat for lesson enquiries and email for collaborations.' }
      : { zh: '微信用于课程咨询。邮箱为示例，发布前请替换。', en: 'Use WeChat for lesson enquiries. Replace the example email before publishing.' }
    : publicEmail
      ? { zh: '邮箱用于课程合作。微信为示例，发布前请替换。', en: 'Use email for collaborations. Replace the example WeChat account before publishing.' }
      : undefined;
  return {
    ...layout,
    blocks: layout.blocks.map(block => {
      if (block.kind === 'embed' && block.id === 'contact-wechat' && publicWeChat) {
        return { ...block, source: publicWeChat.src, titleZh: '微信咨询课程', titleEn: 'Lesson enquiries via WeChat' };
      }
      if (block.kind === 'embed' && block.id === 'contact-email' && publicEmail) {
        return { ...block, source: publicEmail.src, titleZh: '邮件联系合作', titleEn: 'Collaborations via email' };
      }
      if (block.kind === 'card' && block.id === 'contact-heading' && contactCopy) {
        return { ...block, titleZh: '联系方式', titleEn: 'Contact details', bodyZh: contactCopy.zh, bodyEn: contactCopy.en };
      }
      return block;
    }),
  };
}

/** A new instructor starts with their actual identity and live course feed. */
export function createInstructorProfileStarter(): TeacherProfileLayout {
  return { template: 'bento', displayMode: 'canvas', blocks: [
    { kind: 'identity', grid: { x: 0, y: 0, w: 2, h: 1.5 }, mobileGrid: { x: 0, y: 0, w: 2, h: 1.5 } },
    { kind: 'courses', grid: { x: 2, y: 0, w: 2, h: 1.5 }, mobileGrid: { x: 0, y: 1.5, w: 2, h: 2 } },
    { kind: 'contact' },
  ] };
}

// Match only the original stock text. Punctuation edits to other labels belong to the instructor.
const legacySamples = new Map([
  ['虚构奖项（演示）', '虚构奖项 \u00b7 演示'], /* allow-middot: 兼容旧版已存数据的匹配值 */
  ['Fictional awards (demo)', 'Fictional awards \u00b7 Demo'], /* allow-middot: 兼容旧版已存数据的匹配值 */
  ['微信咨询课程（示例）', '微信 \u00b7 课程咨询（示例）'], /* allow-middot: 兼容旧版已存数据的匹配值 */
  ['Lesson enquiries via WeChat (example)', 'WeChat \u00b7 Lesson enquiries (example)'], /* allow-middot: 兼容旧版已存数据的匹配值 */
  ['邮件联系合作（示例）', '邮箱 \u00b7 合作联系（示例）'], /* allow-middot: 兼容旧版已存数据的匹配值 */
  ['Collaborations via email (example)', 'Email \u00b7 Collaborations (example)'], /* allow-middot: 兼容旧版已存数据的匹配值 */
]);

function matchesSampleLabel(label?: string, sample?: string) {
  return label === sample || (label != null && sample != null && legacySamples.get(sample) === label);
}

/** Retain authored edits and remove the untouched example text and sources. */
export function withoutInstructorProfileExamples(layout: TeacherProfileLayout): TeacherProfileLayout {
  const sample = createStandardTeacherProfileLayout({});
  const blocks = layout.blocks.flatMap((block): TeacherProfileLayout['blocks'] => {
    if (block.kind === 'identity' && block.illustration === 'identity') {
      const { illustration: _illustration, ...identity } = block;
      return [identity];
    }
    if (!isTeacherProfileCustomBlock(block)) return [block];
    const example = sample.blocks.find(item => isTeacherProfileCustomBlock(item) && item.id === block.id);
    if (!example || !isTeacherProfileCustomBlock(example) ||
      !matchesSampleLabel(block.titleZh, example.titleZh) || !matchesSampleLabel(block.titleEn, example.titleEn) ||
      (block.bodyZh ?? '') !== (example.bodyZh ?? '') || (block.bodyEn ?? '') !== (example.bodyEn ?? '') ||
      block.kind !== example.kind || block.source !== example.source || block.href !== example.href ||
      block.labelZh !== example.labelZh || block.labelEn !== example.labelEn ||
      !matchesSampleLabel(block.eyebrowZh, example.eyebrowZh) || !matchesSampleLabel(block.eyebrowEn, example.eyebrowEn) ||
      block.metric !== example.metric || block.illustration !== example.illustration ||
      block.imageId != null || block.coverImageId != null || block.imageIds?.length) return [block];
    if (block.id === 'online-courses') return [{ ...block, titleZh: '在线课程', titleEn: 'Online courses' }];
    return [];
  });
  if (blocks.length === 2 && blocks[0].kind === 'identity' && isTeacherProfileCustomBlock(blocks[1]) &&
    blocks[1].id === 'online-courses' && blocks.length < layout.blocks.length) {
    const [identity, courses] = createInstructorProfileStarter().blocks;
    return { ...layout, blocks: [
      { ...blocks[0], grid: identity.grid, mobileGrid: identity.mobileGrid },
      { ...blocks[1], grid: courses.grid, mobileGrid: courses.mobileGrid },
    ] };
  }
  return { ...layout, blocks };
}
