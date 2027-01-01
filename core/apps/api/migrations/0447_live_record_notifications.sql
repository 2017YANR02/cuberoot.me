-- The v1 monitor inserted its marker and every first-snapshot ID in one
-- statement, without delivery. Preserve those rows separately. A later poll
-- still requires a fresh, timestamped result from the live feed.
UPDATE monitor_pushed_state AS silent
SET monitor = 'wca_live_record_baseline'
FROM monitor_pushed_state AS marker
WHERE marker.monitor = 'wca_live_record' AND marker.uid = 'website-live-v1'
  AND silent.monitor = marker.monitor AND silent.uid LIKE 'site:%'
  AND silent.pushed_at = marker.pushed_at
  AND silent.pushed_at > NOW() - INTERVAL '24 hours';

-- Carry forward only the exact previous "all events" selection. Do this once
-- so explicitly deselecting FTO in the new picker remains effective.
WITH previous AS (
  SELECT '["333","222","444","555","666","777","333bf","333fm","333oh","clock","minx","pyram","skewb","sq1","444bf","555bf","333mbf"]'::jsonb AS events
)
UPDATE record_notification_preferences AS p
SET preferences = jsonb_set(p.preferences, '{events}', (p.preferences->'events') || '["fto"]'::jsonb)
FROM previous
WHERE p.preferences->'events' @> previous.events
  AND jsonb_array_length(p.preferences->'events') = jsonb_array_length(previous.events);

-- The monitor may already have sent Bark while FTO was missing from the
-- subscription picker. Re-evaluate only recent record events, retaining their
-- observation time, recipient filters and inbox uniqueness constraint.
UPDATE record_notification_events
SET delivered = FALSE
WHERE delivered AND observed_at > NOW() - INTERVAL '24 hours'
  AND payload->>'eventId' = 'fto'
  AND payload->>'tag' IN ('WR','CR','AsR','AfR','ER','NAR','SAR','OcR','NR','FWR');
