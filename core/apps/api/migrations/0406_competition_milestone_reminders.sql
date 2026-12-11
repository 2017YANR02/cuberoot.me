ALTER TABLE notification_push_devices ADD COLUMN guest_milestones TEXT[] NOT NULL DEFAULT ARRAY['comp_registration_open']::text[];
ALTER TABLE competition_registration_checks
  ADD COLUMN paused BOOLEAN,
  ADD COLUMN paused_at TIMESTAMPTZ;
