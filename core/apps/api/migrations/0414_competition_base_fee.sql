-- Project prices live on tickets. Existing competitions have no additional entry fee.
ALTER TABLE platform_competitions
  ADD COLUMN base_fee_minor INTEGER NOT NULL DEFAULT 0 CHECK (base_fee_minor BETWEEN 0 AND 10000000);
