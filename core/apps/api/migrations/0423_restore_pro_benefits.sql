-- Restore the six separate entries removed by 0353. Preserve admin copy,
-- disabled entries and ordering. Only split the exact combined translations.
WITH entries AS (
  SELECT revision, item, pos
  FROM membership_benefits CROSS JOIN LATERAL jsonb_array_elements(items) WITH ORDINALITY AS src(item, pos)
  WHERE id = 1
), originals AS (
  SELECT revision, pos, item, CASE
    WHEN item @> '{"enabled":true,"group":"common","id":"badge","zh":"展示 Pro 徽章，可在致谢名单署名","en":"Display a Pro badge and opt in to the supporters list"}'
      THEN 'thanks'
    WHEN item @> '{"enabled":true,"group":"common","id":"vip_group","zh":"加入魔方根会员群，可在群内分享二维码","en":"Join the CubeRoot member group and share QR codes there"}'
      THEN 'group_qr_sharing'
  END AS split_id
  FROM entries
), additions(anchor, seq, id, zh, en) AS (VALUES
  ('badge', 1, 'thanks', '可在致谢名单署名', 'Opt in to the supporters list'),
  ('badge', 2, 'early', '新功能抢先体验', 'Get early access to new features'),
  ('badge', 3, 'custom_5e9aa3b364634ef18986b545a4cb089b', '使用训练器的高级功能', 'Use advanced trainer features'),
  ('badge', 4, 'custom_68daa6649243469daad34d64891cce73', '更多的 AI 聊天额度', 'Get a higher AI chat quota'),
  ('vip_group', 1, 'group_qr_sharing', '在魔方根会员群分享二维码', 'Share QR codes in the CubeRoot member group'),
  ('vip_group', 2, 'custom_d9a1bd9a17f4424b8fa9b6c7d71e13a8', '最新资讯，魔方圈内幕', 'Get the latest news and insider updates from the cubing community')
), restored AS (
  SELECT revision, pos, 0 AS seq, CASE split_id
    WHEN 'thanks' THEN item || '{"zh":"展示 Pro 徽章","en":"Display a Pro badge"}'::jsonb
    WHEN 'group_qr_sharing' THEN item || '{"zh":"加入魔方根会员群","en":"Join the CubeRoot member group"}'::jsonb
    ELSE item END AS item
  FROM originals
  UNION ALL
  SELECT o.revision, o.pos, a.seq, jsonb_build_object(
    'id', a.id, 'zh', a.zh, 'en', a.en, 'group', 'common', 'enabled', true)
  FROM additions a JOIN originals o ON o.item->>'id' = a.anchor
  WHERE (a.id NOT IN ('thanks', 'group_qr_sharing') OR o.split_id = a.id)
    AND NOT EXISTS (SELECT FROM entries e WHERE e.item->>'id' = a.id OR e.item->>'zh' = a.zh)
), revised AS (
  SELECT revision, jsonb_agg(item ORDER BY pos, seq) AS items FROM restored GROUP BY revision
)
UPDATE membership_benefits b SET items = r.items, revision = b.revision + 1, updated_at = now()
FROM revised r WHERE b.id = 1 AND b.revision = r.revision AND b.items IS DISTINCT FROM r.items;
