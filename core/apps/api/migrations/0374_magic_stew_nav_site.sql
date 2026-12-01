INSERT INTO nav_sites (group_id, position, name, url, github, author, desc_zh, desc_en, tags)
SELECT 'recon', (SELECT COALESCE(MAX(position), -1) + 1 FROM nav_sites WHERE group_id = 'recon'),
       'Magic Stew', 'https://joongpa.github.io/magic-stew/', 'https://github.com/joongpa/magic-stew', 'joongpa',
       '从三阶魔方还原视频中识别转动，生成复盘。',
       'Recognizes moves in a 3×3 solve video and reconstructs the solution.',
       '["Reconstruction 复盘", "3x3 三阶"]'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM nav_sites
  WHERE rtrim(url, '/') IN ('https://joongpa.github.io/magic-stew', 'https://github.com/joongpa/magic-stew')
     OR rtrim(github, '/') = 'https://github.com/joongpa/magic-stew'
);
