ALTER TABLE drive_nodes
  ADD COLUMN membership_shared BOOLEAN NOT NULL DEFAULT FALSE,
  ADD CONSTRAINT drive_membership_shared_folder CHECK (NOT membership_shared OR member_shared);
