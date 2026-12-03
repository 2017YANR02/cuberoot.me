CREATE INDEX idx_weekly_arena_pending_review ON weekly_arena_attempts (entry_id, recorded_at, id)
  WHERE review_required;

-- Withdraw unreviewed attempts from existing standings before serving them.
WITH affected AS (
  SELECT DISTINCT entry_id FROM weekly_arena_attempts WHERE review_required
), valid AS (
  SELECT a.entry_id, COUNT(*)::integer AS count
  FROM weekly_arena_attempts a JOIN affected f ON f.entry_id=a.entry_id
  WHERE a.effective_cs IS NOT NULL AND a.invalidated_at IS NULL AND NOT a.review_required
  GROUP BY a.entry_id
), scores AS (
  SELECT f.entry_id, COUNT(t.id)::integer AS slots, SUM(t.effective_cs)::integer AS sum_cs,
    ROUND(AVG(t.effective_cs))::integer AS mean_cs, MAX(t.effective_cs) AS cutoff_cs,
    MIN(t.effective_cs) AS single_cs, COALESCE(jsonb_agg(t.id::text ORDER BY t.effective_cs,t.recorded_at,t.id)
      FILTER (WHERE t.id IS NOT NULL),'[]'::jsonb) AS snapshot, MAX(t.recorded_at) AS achieved_at
  FROM affected f LEFT JOIN LATERAL (
    SELECT id,effective_cs,recorded_at FROM weekly_arena_attempts
    WHERE entry_id=f.entry_id AND effective_cs IS NOT NULL AND invalidated_at IS NULL AND NOT review_required
    ORDER BY effective_cs,recorded_at,id LIMIT 20
  ) t ON TRUE GROUP BY f.entry_id
)
UPDATE weekly_arena_entries e
SET valid_attempts=COALESCE(v.count,0), qualified=s.slots=20, top20_sum_cs=s.sum_cs, top20_mean_cs=s.mean_cs,
  top20_cutoff_cs=s.cutoff_cs, best_single_cs=s.single_cs, top20_snapshot=s.snapshot,
  achieved_at=CASE WHEN e.top20_snapshot IS DISTINCT FROM s.snapshot THEN s.achieved_at ELSE e.achieved_at END
FROM scores s LEFT JOIN valid v USING (entry_id) WHERE e.id=s.entry_id;
