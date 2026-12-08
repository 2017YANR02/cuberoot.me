UPDATE workspace_members SET role = 'member' WHERE role = 'manager';

ALTER TABLE workspace_members
  DROP CONSTRAINT workspace_members_role_check,
  ADD CONSTRAINT workspace_members_role_check CHECK (role = 'member');
