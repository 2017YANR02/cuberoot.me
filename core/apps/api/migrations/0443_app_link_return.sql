-- Existing requests retain browser confirmation. New clients can require proof of return.
ALTER TABLE auth_app_links
  ADD COLUMN app_language TEXT CHECK (app_language IN ('zh', 'en')),
  ADD COLUMN auto_return BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN return_receipt_hash CHAR(64),
  ADD CONSTRAINT app_link_return_guard CHECK (
    (NOT auto_return AND return_receipt_hash IS NULL)
    OR (auto_return AND return_scheme IS NOT NULL AND
        (provider_uid IS NULL) = (return_receipt_hash IS NULL))
  );
