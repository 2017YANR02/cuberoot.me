-- 0422_membership_lifetime_free.sql — Configure personal lifetime Pro as complimentary (¥0) and admin-granted only.
INSERT INTO membership_plans (
  slug, name_zh, name_en, period, period_count, price_cents, currency, perks, active, sort
) VALUES (
  'lifetime',
  'Pro 个人永久免费',
  'Pro Personal Lifetime (Free)',
  'lifetime',
  1,
  0,
  'CNY',
  '["unlimited_333_cloud_optimal","expert_recon_10_monthly","badge","early","thanks"]'::jsonb,
  FALSE,
  30
)
ON CONFLICT (slug) DO UPDATE SET
  name_zh = EXCLUDED.name_zh,
  name_en = EXCLUDED.name_en,
  period = EXCLUDED.period,
  period_count = EXCLUDED.period_count,
  price_cents = EXCLUDED.price_cents,
  currency = EXCLUDED.currency,
  perks = EXCLUDED.perks,
  active = EXCLUDED.active,
  sort = EXCLUDED.sort;
