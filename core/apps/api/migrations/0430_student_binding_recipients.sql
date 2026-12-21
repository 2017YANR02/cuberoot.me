CREATE TABLE student_binding_recipients (
  invite_id UUID PRIMARY KEY REFERENCES student_account_binding_invites(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE
);
CREATE INDEX idx_student_binding_recipients_user ON student_binding_recipients (user_id);
