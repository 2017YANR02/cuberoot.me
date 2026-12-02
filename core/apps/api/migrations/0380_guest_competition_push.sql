ALTER TABLE notification_push_devices
  ALTER COLUMN user_id DROP NOT NULL,
  ADD COLUMN guest_countries TEXT[],
  ADD CONSTRAINT push_device_owner CHECK ((user_id IS NULL) = (guest_countries IS NOT NULL));
