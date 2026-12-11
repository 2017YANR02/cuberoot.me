CREATE TABLE workspace_expense_settings (
  singleton BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (singleton),
  config JSONB NOT NULL CHECK (jsonb_typeof(config) = 'object'),
  version INTEGER NOT NULL CHECK (version > 0)
);
