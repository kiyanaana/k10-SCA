-- k10 dictionary and adjudicated paragraph validation
ALTER TABLE validation_annotations ADD COLUMN paragraph_text TEXT;
CREATE TABLE IF NOT EXISTS dictionary_registry (dictionary_version TEXT PRIMARY KEY, dimension TEXT NOT NULL, seed_terms_json TEXT NOT NULL, expanded_terms_json TEXT NOT NULL DEFAULT '[]', expansion_method TEXT NOT NULL, source_references_json TEXT NOT NULL DEFAULT '[]', inclusion_criteria TEXT, exclusion_criteria TEXT, status TEXT NOT NULL DEFAULT 'draft', notes TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_dictionary_dimension ON dictionary_registry(dimension,created_at DESC);
