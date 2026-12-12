ALTER TABLE workspace_members ADD COLUMN admin_grants TEXT NOT NULL DEFAULT '[]';

CREATE FUNCTION workspace_clear_delegation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT NEW.active OR NEW.admin_access OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    NEW.admin_grants := '[]';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER workspace_clear_delegation BEFORE UPDATE ON workspace_members
FOR EACH ROW EXECUTE FUNCTION workspace_clear_delegation();
