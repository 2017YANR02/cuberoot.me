-- Only upgrade the exact three unlocked cards seeded by earlier local installs.
-- The directory already keeps teaching and learning in the admin menu by default.
UPDATE public.home_card_locks
SET locked = TRUE
WHERE item_id IN ('learning-center', 'teaching-management')
  AND (SELECT count(*) = 3 AND bool_and(NOT locked AND item_id IN
        ('platform', 'learning-center', 'teaching-management'))
       FROM public.home_card_locks);

INSERT INTO public.home_card_locks (item_id, locked)
VALUES ('platform', FALSE), ('teachers', TRUE), ('space', TRUE)
ON CONFLICT (item_id) DO NOTHING;

-- The other menus already use the public order. Never mix defaults into a
-- group that an administrator has reordered, even if new cards were added.
INSERT INTO public.home_card_positions (group_id, item_id, position)
SELECT defaults.group_id, card.item_id, card.ordinal - 1
FROM (VALUES
  ('main', ARRAY['timer', 'alg', 'sim', 'algdb', 'recon', 'scramble']),
  ('train', ARRAY['comp-sim', 'predict', 'color-test', 'blddb', 'trainer', 'memo', 'cstimer']),
  ('learn', ARRAY['platform', 'learning-center', 'teachers', 'teaching-management']),
  ('other', ARRAY['forum', 'dev', 'feedback', 'site', 'music', 'blog'])
) AS defaults(group_id, items)
CROSS JOIN LATERAL unnest(defaults.items) WITH ORDINALITY AS card(item_id, ordinal)
WHERE NOT EXISTS (
  SELECT 1 FROM public.home_card_positions saved WHERE saved.group_id = defaults.group_id
);
