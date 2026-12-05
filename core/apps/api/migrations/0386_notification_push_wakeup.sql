CREATE FUNCTION wake_notification_push() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_notify('cuberoot_notification_push', '');
  RETURN NULL;
END;
$$;

CREATE TRIGGER notification_push_insert AFTER INSERT ON notifications
FOR EACH ROW EXECUTE FUNCTION wake_notification_push();
