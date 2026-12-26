-- k10 research platform expansion; applied to production d1 on 2026-12-26
CREATE TABLE IF NOT EXISTS model_registry (model_version TEXT PRIMARY KEY, model_name TEXT NOT NULL, task_name TEXT NOT NULL, framework_version TEXT, configuration_json TEXT NOT NULL DEFAULT '{}', artifact_sha256 TEXT, is_active INTEGER NOT NULL DEFAULT 0, validation_status TEXT NOT NULL DEFAULT 'not_validated', notes TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS validation_runs (run_id TEXT PRIMARY KEY, model_version TEXT, framework_version TEXT, benchmark_name TEXT NOT NULL, sample_size INTEGER NOT NULL DEFAULT 0, metrics_json TEXT NOT NULL DEFAULT '{}', robustness_json TEXT NOT NULL DEFAULT '{}', sensitivity_json TEXT NOT NULL DEFAULT '{}', protocol_json TEXT NOT NULL DEFAULT '{}', limitations_json TEXT NOT NULL DEFAULT '[]', status TEXT NOT NULL DEFAULT 'draft', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS validation_annotations (annotation_id TEXT PRIMARY KEY, accession_number TEXT, paragraph_id TEXT NOT NULL, dimension TEXT NOT NULL, label TEXT NOT NULL, annotator_id TEXT NOT NULL, rationale TEXT, adjudicated INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS evidence_embeddings (evidence_id TEXT PRIMARY KEY REFERENCES evidence_passages(evidence_id) ON DELETE CASCADE, embedding_model TEXT NOT NULL, dimensions INTEGER NOT NULL, vector_json TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS analysis_job_events (event_id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES analysis_jobs(job_id) ON DELETE CASCADE, event_type TEXT NOT NULL, details_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
ALTER TABLE analysis_jobs ADD COLUMN attempt_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE analysis_jobs ADD COLUMN max_attempts INTEGER NOT NULL DEFAULT 3;
ALTER TABLE analysis_jobs ADD COLUMN next_attempt_at TEXT;
ALTER TABLE analysis_jobs ADD COLUMN locked_at TEXT;
ALTER TABLE analysis_jobs ADD COLUMN updated_at TEXT;
CREATE INDEX IF NOT EXISTS idx_evidence_embeddings_model ON evidence_embeddings(embedding_model);
CREATE INDEX IF NOT EXISTS idx_validation_runs_created ON validation_runs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_validation_annotations_dimension ON validation_annotations(dimension,label);
CREATE INDEX IF NOT EXISTS idx_jobs_due ON analysis_jobs(status,next_attempt_at,created_at);
CREATE INDEX IF NOT EXISTS idx_job_events_job ON analysis_job_events(job_id,created_at DESC);

CREATE TABLE IF NOT EXISTS dictionary_registry (dictionary_version TEXT PRIMARY KEY, dimension TEXT NOT NULL, seed_terms_json TEXT NOT NULL, expanded_terms_json TEXT NOT NULL DEFAULT '[]', expansion_method TEXT NOT NULL, source_references_json TEXT NOT NULL DEFAULT '[]', inclusion_criteria TEXT, exclusion_criteria TEXT, status TEXT NOT NULL DEFAULT 'draft', notes TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_dictionary_dimension ON dictionary_registry(dimension,created_at DESC);
