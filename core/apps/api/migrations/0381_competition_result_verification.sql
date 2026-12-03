ALTER TABLE platform_competition_match_games
  ADD COLUMN judge_verification BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN claim_a JSONB CHECK (jsonb_typeof(claim_a) = 'object'),
  ADD COLUMN claim_b JSONB CHECK (jsonb_typeof(claim_b) = 'object');

-- Preserve games already scored. Games with no result can use the new gate immediately.
UPDATE platform_competition_match_games
SET judge_verification=TRUE
WHERE resolved_at IS NULL AND result_a IS NULL AND result_b IS NULL;
ALTER TABLE platform_competition_match_games ALTER COLUMN judge_verification SET DEFAULT TRUE;

ALTER TABLE platform_event_registrations ADD COLUMN competition_disqualified_at TIMESTAMPTZ;

ALTER TABLE platform_competition_matches
  DROP CONSTRAINT platform_competition_matches_forfeit_reason_check,
  ADD CONSTRAINT platform_competition_matches_forfeit_reason_check
    CHECK (forfeit_reason IN ('no_show','double_no_show','disqualification'));

ALTER TABLE platform_competition_evidence
  ADD COLUMN match_id UUID,
  ADD COLUMN game_number INTEGER,
  ADD CONSTRAINT competition_evidence_game FOREIGN KEY (match_id, game_number)
    REFERENCES platform_competition_match_games(match_id, game_number) MATCH FULL ON DELETE CASCADE,
  ADD CONSTRAINT competition_evidence_one_target CHECK (match_id IS NULL OR attempt_number IS NULL);

CREATE INDEX idx_competition_evidence_game ON platform_competition_evidence (match_id, game_number, registration_id)
  WHERE match_id IS NOT NULL;
