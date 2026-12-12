-- Derived from the saved Yjs revision. Old and imported files are indexed on their first authorized search.
CREATE TABLE collaborative_document_search (
  document_id       UUID PRIMARY KEY REFERENCES collaborative_documents(id) ON DELETE CASCADE,
  source_updated_at TIMESTAMPTZ NOT NULL,
  body              TEXT NOT NULL
);
