/**
 * 论坛短视频的唯一时长配置入口。客户端预检与服务端容器校验都必须引用这里。
 * 用户说“论坛视频时长限制改成 X”时只改这个值。
 */
export const FORUM_VIDEO_MAX_DURATION_SECONDS = 20;
export const FORUM_VIDEO_MAX_DURATION_MS = FORUM_VIDEO_MAX_DURATION_SECONDS * 1000;

export const COMP_CHAT_REACTIONS = ['👍', '❤️', '🔥', '😂', '😮'] as const;
export type CompChatReaction = (typeof COMP_CHAT_REACTIONS)[number];

export type ChatMention = { start: number; name: string } & (
  | { userId: string; person?: never }
  | { person: string; userId?: never }
);
export const CHAT_MENTION_LIMIT = 5;

// Reactions are scoped to a round or a specific result, never to its translated label.
export type ChatBroadcast = [round: string, kind: 'progress'] |
  [round: string, kind: 'single' | 'average', person: string, value: number];
export const broadcastKey = (target: ChatBroadcast) => JSON.stringify(target);

export const FORUM_MENTION_MAX_RECIPIENTS = 20;

const FORUM_MENTION_RE = /:mention\[((?:\\.|[^\]\r\n]){1,80})\]\{id=([1-9]\d{0,17})\}/g;

/** Format an inline forum mention directive `:mention[Name]{id=123}` safely. */
export function formatForumMention(name: string, userId: number): string {
  const clean = name.replace(/[\r\n]/g, ' ').trim().slice(0, 50) || `ID ${userId}`;
  const escaped = clean.replace(/[\\\]]/g, '\\$&');
  return `:mention[${escaped}]{id=${userId}}`;
}

/** Decode escaped characters inside a `:mention[...]` label. */
export function unescapeForumMentionLabel(raw: string): string {
  return raw.replace(/\\([\\\]])/g, '$1').trim();
}

/** Extract unique mentioned app_users IDs from markdown outside code spans/fences. */
export function extractMentionUserIds(markdown: string, limit = FORUM_MENTION_MAX_RECIPIENTS): number[] {
  const cap = Number.isInteger(limit) && limit > 0 ? limit : FORUM_MENTION_MAX_RECIPIENTS;
  const stripped = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ');
  const ids: number[] = [];
  const seen = new Set<number>();
  for (const match of stripped.matchAll(FORUM_MENTION_RE)) {
    const id = Number(match[2]);
    if (!Number.isSafeInteger(id) || id <= 0 || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
    if (ids.length >= cap) break;
  }
  return ids;
}

/** Plain-text preview shared by forum API responses and server-rendered SEO. */
export function excerptFromMarkdown(markdown: string, maxLength = 120): string {
  const limit = Number.isInteger(maxLength) && maxLength > 0 ? maxLength : 120;
  const withMentions = markdown.replace(FORUM_MENTION_RE, (_, label: string) => `@${unescapeForumMentionLabel(label)}`);
  const plain = stripMarkdownLinks(stripMarkdownLinks(withMentions
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' '), true))
    .replace(/^\s{0,3}#{1,6}\s+/gm, ' ')
    .replace(/^\s{0,3}>+\s?/gm, ' ')
    .replace(/[*_~|]+/g, '')
    .replace(/[>`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > limit ? `${plain.slice(0, limit).trimEnd()}…` : plain;
}

/** Extract safe, displayable image URLs for the compact forum feed media grid. */
export function imageUrlsFromMarkdown(markdown: string, maxImages = 4): string[] {
  const limit = Number.isInteger(maxImages) && maxImages > 0 ? maxImages : 4;
  const urls: string[] = [];
  const seen = new Set<string>();
  // Precompute delimiter boundaries once; failed/nested image prefixes must not
  // rescan the remainder of a post for each possible opening bracket.
  const n = markdown.length;
  const nonSpace = new Int32Array(n + 1);
  const urlEnd = new Int32Array(n + 1);
  const angleEnd = new Int32Array(n + 1);
  const quoteEnd = new Int32Array(n + 1);
  nonSpace[n] = urlEnd[n] = angleEnd[n] = quoteEnd[n] = n;
  for (let i = n - 1; i >= 0; i--) {
    const c = markdown[i];
    const space = /\s/.test(c);
    nonSpace[i] = space ? nonSpace[i + 1] : i;
    urlEnd[i] = space || c === ')' ? i : urlEnd[i + 1];
    angleEnd[i] = c === '>' ? i : angleEnd[i + 1];
    quoteEnd[i] = c === '"' || c === "'" ? i : quoteEnd[i + 1];
  }
  const closeImage = (end: number): number => {
    let cursor = nonSpace[end];
    if (cursor > end && (markdown[cursor] === '"' || markdown[cursor] === "'")) {
      const quote = quoteEnd[cursor + 1];
      if (quote < n && markdown[nonSpace[quote + 1]] === ')') return nonSpace[quote + 1] + 1;
    }
    return markdown[cursor] === ')' ? cursor + 1 : -1;
  };
  let cursor = 0;
  while (cursor < n) {
    const open = markdown.indexOf('![', cursor);
    if (open < 0) break;
    const bracket = markdown.indexOf(']', open + 2);
    if (bracket < 0) break;
    cursor = bracket + 1;
    if (markdown[cursor] !== '(') continue;
    const begin = nonSpace[cursor + 1];
    let url = '';
    let end = -1;
    if (markdown[begin] === '<' && angleEnd[begin + 1] > begin + 1 && angleEnd[begin + 1] < n) {
      end = closeImage(angleEnd[begin + 1] + 1);
      if (end >= 0) url = markdown.slice(begin + 1, angleEnd[begin + 1]);
    }
    if (end < 0 && urlEnd[begin] > begin) {
      end = closeImage(urlEnd[begin]);
      if (end >= 0) url = markdown.slice(begin, urlEnd[begin]);
    }
    if (end < 0) continue;
    cursor = end;
    url = url.trim();
    if ((!/^(?:https?:\/\/|\/[^/])/i.test(url) && !siteImageUrl(url)) || seen.has(url)) continue;
    seen.add(url);
    urls.push(url);
    if (urls.length >= limit) break;
  }
  return urls;
}

function stripMarkdownLinks(text: string, imagesOnly = false): string {
  let result = '';
  let cursor = 0;
  let search = 0;
  while (search < text.length) {
    const open = text.indexOf(imagesOnly ? '![' : '[', search);
    if (open < 0) break;
    const labelStart = open + (imagesOnly ? 2 : 1);
    const bracket = text.indexOf(']', labelStart);
    if (bracket < 0) break;
    search = bracket + 1;
    if (text[search] !== '(') continue;
    const close = text.indexOf(')', search + 1);
    if (close < 0) break;
    result += text.slice(cursor, open) + (imagesOnly ? ' ' : text.slice(labelStart, bracket));
    cursor = search = close + 1;
  }
  return result + text.slice(cursor);
}

const mediaHosts = new Set(['api.cuberoot.me', 'cuberoot.me', 'www.cuberoot.me']);

/** Recognize only first-party article images. Never forward a post ID to another host. */
export function siteImageUrl(value: string): URL | null {
  if (!/^(?:https?:\/\/|\/)/i.test(value)) return null;
  try {
    const url = new URL(value, 'https://cuberoot.me');
    return mediaHosts.has(url.hostname) && !url.port && !url.username && !url.password
      && url.pathname.startsWith('/v1/article/img/') ? url : null;
  } catch {
    return null;
  }
}

/** Bypass old immutable URLs; a declaration applies only within its own published post. */
export function forumDistributionUrl(value: string, declaredPostId?: number): string {
  const url = siteImageUrl(value);
  if (!url) return value;
  url.searchParams.delete('crPost');
  url.searchParams.set('crMedia', '1');
  if (declaredPostId) url.searchParams.set('crPost', String(declaredPostId));
  return value.startsWith('/') && !value.startsWith('//') ? url.pathname + url.search + url.hash : url.href;
}

export const FORUM_POSTS_PER_PAGE = 20;

/** Deleted and moderated posts retain their floor, just as in the thread view. */
export function forumPostAnchor(postId: number, postNo: number): string {
  const page = Math.ceil(postNo / FORUM_POSTS_PER_PAGE);
  return `${page > 1 ? `?page=${page}` : ''}#post-${postId}`;
}
