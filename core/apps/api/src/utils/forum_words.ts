// 敏感词(Discourse watched words):论坛命中送审，比赛聊天提示修改。逗号分隔,大小写不敏感。
const WATCH_WORDS = (process.env.FORUM_WATCH_WORDS ?? '')
  .split(',').map((w) => w.trim().toLowerCase()).filter(Boolean);

export function needsWordReview(text: string): boolean {
  const lower = text.toLowerCase();
  return WATCH_WORDS.some(word => lower.includes(word));
}
