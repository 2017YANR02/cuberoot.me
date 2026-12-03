INSERT INTO nav_sites (group_id, position, name, url, desc_zh, desc_en, tags)
SELECT 'recon', (SELECT COALESCE(MAX(position), -1) + 1 FROM nav_sites WHERE group_id = 'recon'),
       'cubiq', 'https://app.cubiq.coach/',
       '上传三阶 CFOP 还原视频并输入打乱，查看复盘报告。',
       'Upload a 3×3 CFOP solve video and enter the scramble to get a solve report.',
       '["Reconstruction 复盘", "3x3 三阶", "CFOP"]'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM nav_sites WHERE rtrim(url, '/') = 'https://app.cubiq.coach'
);
