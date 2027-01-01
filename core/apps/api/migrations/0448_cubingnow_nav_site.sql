INSERT INTO nav_sites (group_id, position, name, url, desc_zh, desc_en, tags)
SELECT 'competition', (SELECT COALESCE(MAX(position), -1) + 1 FROM nav_sites WHERE group_id = 'competition'),
       'CubingNow', 'https://cubingnow.com/',
       '实时追踪全球魔方比赛的成绩、纪录和选手的精彩表现。',
       'Follow live results, records and standout performances at speedcubing competitions worldwide.',
       '["Results Lookup 成绩查询", "Records 纪录"]'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM nav_sites WHERE rtrim(lower(url), '/') = 'https://cubingnow.com'
);
