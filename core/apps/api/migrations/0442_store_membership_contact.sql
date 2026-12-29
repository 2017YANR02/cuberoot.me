-- Store-only subscribers have no memberships row. Keep their reminder details
-- private to the account, separate from public profiles and billing records.
ALTER TABLE app_users
  ADD COLUMN store_renewal_contact VARCHAR(200),
  ADD COLUMN store_renewal_contact_kind VARCHAR(12);
