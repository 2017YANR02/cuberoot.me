INSERT INTO public.home_card_locks (item_id, locked)
VALUES ('platform', FALSE), ('learning-center', FALSE), ('teaching-management', FALSE)
ON CONFLICT (item_id) DO NOTHING;
