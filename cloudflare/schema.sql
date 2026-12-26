PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS companies (
  cik TEXT PRIMARY KEY,
  ticker TEXT,
  company_name TEXT NOT NULL,
  sic_code TEXT,
  industry TEXT,
  exchange TEXT,
  first_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_companies_ticker ON companies(ticker);
CREATE INDEX IF NOT EXISTS idx_companies_name ON companies(company_name);

CREATE TABLE IF NOT EXISTS filings (
  accession_number TEXT PRIMARY KEY,
  cik TEXT NOT NULL REFERENCES companies(cik),
  form_type TEXT NOT NULL,
  filing_date TEXT NOT NULL,
  report_date TEXT,
  primary_document TEXT,
  sec_document_url TEXT NOT NULL,
  r2_object_key TEXT,
  content_sha256 TEXT,
  content_type TEXT,
  byte_size INTEGER,
  retrieval_status TEXT NOT NULL DEFAULT 'metadata_only',
  retrieved_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_filings_company_date ON filings(cik, report_date DESC);
CREATE INDEX IF NOT EXISTS idx_filings_form_date ON filings(form_type, filing_date DESC);
CREATE INDEX IF NOT EXISTS idx_filings_status ON filings(retrieval_status);

CREATE TABLE IF NOT EXISTS filing_text_chunks (
  accession_number TEXT NOT NULL REFERENCES filings(accession_number) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  text_content TEXT NOT NULL,
  char_count INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (accession_number, chunk_index)
);

CREATE INDEX IF NOT EXISTS idx_filing_text_chunks_accession ON filing_text_chunks(accession_number, chunk_index);

CREATE TABLE IF NOT EXISTS analyses (
  analysis_id TEXT PRIMARY KEY,
  accession_number TEXT REFERENCES filings(accession_number),
  source_type TEXT NOT NULL CHECK (source_type IN ('sec', 'user_upload')),
  company_name TEXT NOT NULL,
  ticker TEXT,
  cik TEXT,
  report_date TEXT,
  industry TEXT,
  model_name TEXT,
  model_version TEXT,
  framework_version TEXT,
  analysis_version TEXT,
  overall_summary TEXT,
  raw_result_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_analyses_company_date ON analyses(company_name, report_date DESC);
CREATE INDEX IF NOT EXISTS idx_analyses_accession ON analyses(accession_number);
CREATE INDEX IF NOT EXISTS idx_analyses_source ON analyses(source_type);

CREATE TABLE IF NOT EXISTS module_results (
  result_id TEXT PRIMARY KEY,
  analysis_id TEXT NOT NULL REFERENCES analyses(analysis_id) ON DELETE CASCADE,
  module_id TEXT NOT NULL,
  evidence_status TEXT,
  interpretation TEXT,
  findings_json TEXT NOT NULL DEFAULT '[]',
  metrics_json TEXT NOT NULL DEFAULT '[]',
  dimensions_json TEXT NOT NULL DEFAULT '[]',
  limitations_json TEXT NOT NULL DEFAULT '[]',
  coverage_json TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(analysis_id, module_id)
);

CREATE INDEX IF NOT EXISTS idx_module_results_module ON module_results(module_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_module_results_analysis ON module_results(analysis_id);

CREATE TABLE IF NOT EXISTS uploaded_documents (
  upload_id TEXT PRIMARY KEY,
  analysis_id TEXT REFERENCES analyses(analysis_id),
  company_name TEXT NOT NULL,
  ticker TEXT,
  report_date TEXT,
  industry TEXT,
  original_filename TEXT NOT NULL,
  r2_object_key TEXT NOT NULL,
  content_sha256 TEXT,
  byte_size INTEGER,
  mime_type TEXT,
  upload_status TEXT NOT NULL DEFAULT 'stored',
  uploaded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_uploads_company ON uploaded_documents(company_name, report_date DESC);

CREATE TABLE IF NOT EXISTS methodology_versions (
  framework_version TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  model_name TEXT,
  model_version TEXT,
  definitions_json TEXT NOT NULL,
  theoretical_sources_json TEXT NOT NULL DEFAULT '[]',
  scoring_policy_json TEXT NOT NULL DEFAULT '{}',
  validation_notes TEXT,
  limitations_json TEXT NOT NULL DEFAULT '[]',
  effective_from TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_events (
  event_id TEXT PRIMARY KEY,
  actor_type TEXT NOT NULL DEFAULT 'system',
  actor_id TEXT,
  event_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_events(entity_type, entity_id, created_at DESC);

CREATE TABLE IF NOT EXISTS industry_groups (
  industry_id TEXT PRIMARY KEY,
  industry_name TEXT NOT NULL,
  classification_system TEXT NOT NULL,
  classification_code TEXT NOT NULL,
  parent_code TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(classification_system, classification_code)
);

CREATE TABLE IF NOT EXISTS company_industries (
  cik TEXT NOT NULL REFERENCES companies(cik),
  industry_id TEXT NOT NULL REFERENCES industry_groups(industry_id),
  assignment_source TEXT NOT NULL,
  effective_from TEXT NOT NULL,
  effective_to TEXT,
  PRIMARY KEY(cik, industry_id, effective_from)
);

CREATE TABLE IF NOT EXISTS evidence_passages (
  evidence_id TEXT PRIMARY KEY,
  analysis_id TEXT NOT NULL REFERENCES analyses(analysis_id) ON DELETE CASCADE,
  module_id TEXT NOT NULL,
  chunk_id TEXT,
  paragraph_id TEXT,
  sentence_id TEXT,
  sentence_index INTEGER,
  source_section TEXT,
  quote TEXT NOT NULL,
  topic TEXT,
  rationale TEXT,
  evidence_type TEXT NOT NULL,
  dimension TEXT,
  tone TEXT,
  uncertainty TEXT,
  confidence REAL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS analysis_jobs (
  job_id TEXT PRIMARY KEY,
  accession_number TEXT REFERENCES filings(accession_number),
  source_type TEXT NOT NULL CHECK (source_type IN ('sec','user_upload')),
  company_name TEXT NOT NULL,
  ticker TEXT,
  report_date TEXT,
  status TEXT NOT NULL DEFAULT 'queued',
  progress_json TEXT NOT NULL DEFAULT '{}',
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  started_at TEXT,
  completed_at TEXT,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  next_attempt_at TEXT,
  locked_at TEXT,
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_evidence_analysis ON evidence_passages(analysis_id, module_id);
CREATE INDEX IF NOT EXISTS idx_industry_classification ON industry_groups(classification_system, classification_code);
CREATE INDEX IF NOT EXISTS idx_company_industries_effective ON company_industries(cik, effective_from, effective_to);
CREATE INDEX IF NOT EXISTS idx_analysis_jobs_status ON analysis_jobs(status, created_at);

CREATE TABLE IF NOT EXISTS model_registry (model_version TEXT PRIMARY KEY, model_name TEXT NOT NULL, task_name TEXT NOT NULL, framework_version TEXT, configuration_json TEXT NOT NULL DEFAULT '{}', artifact_sha256 TEXT, is_active INTEGER NOT NULL DEFAULT 0, validation_status TEXT NOT NULL DEFAULT 'not_validated', notes TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS validation_runs (run_id TEXT PRIMARY KEY, model_version TEXT, framework_version TEXT, benchmark_name TEXT NOT NULL, sample_size INTEGER NOT NULL DEFAULT 0, metrics_json TEXT NOT NULL DEFAULT '{}', robustness_json TEXT NOT NULL DEFAULT '{}', sensitivity_json TEXT NOT NULL DEFAULT '{}', protocol_json TEXT NOT NULL DEFAULT '{}', limitations_json TEXT NOT NULL DEFAULT '[]', status TEXT NOT NULL DEFAULT 'draft', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS validation_annotations (annotation_id TEXT PRIMARY KEY, accession_number TEXT, paragraph_id TEXT NOT NULL,
  sentence_id TEXT, dimension TEXT NOT NULL, label TEXT NOT NULL, annotator_id TEXT NOT NULL, rationale TEXT,
  paragraph_text TEXT,
  sentence_text TEXT, sample_split TEXT NOT NULL DEFAULT 'unassigned', sampling_seed TEXT, sampling_stratum TEXT NOT NULL DEFAULT 'manual', dictionary_version TEXT, sampling_design_json TEXT NOT NULL DEFAULT '{}', adjudicated INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_annotation_split ON validation_annotations(sample_split, adjudicated, dimension);
CREATE INDEX IF NOT EXISTS idx_annotation_sampling_design ON validation_annotations(dictionary_version, sampling_stratum, sample_split);
CREATE UNIQUE INDEX IF NOT EXISTS idx_annotation_unique_rater ON validation_annotations(accession_number, sentence_id, dimension, annotator_id, sample_split);
CREATE TABLE IF NOT EXISTS evidence_embeddings (evidence_id TEXT PRIMARY KEY REFERENCES evidence_passages(evidence_id) ON DELETE CASCADE, embedding_model TEXT NOT NULL, dimensions INTEGER NOT NULL, vector_json TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS analysis_job_events (event_id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES analysis_jobs(job_id) ON DELETE CASCADE, event_type TEXT NOT NULL, details_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_evidence_embeddings_model ON evidence_embeddings(embedding_model);
CREATE INDEX IF NOT EXISTS idx_validation_runs_created ON validation_runs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_validation_annotations_dimension ON validation_annotations(dimension,label);
CREATE INDEX IF NOT EXISTS idx_jobs_due ON analysis_jobs(status,next_attempt_at,created_at);
CREATE INDEX IF NOT EXISTS idx_job_events_job ON analysis_job_events(job_id,created_at DESC);

CREATE TABLE IF NOT EXISTS dictionary_registry (dictionary_version TEXT PRIMARY KEY, dimension TEXT NOT NULL, seed_terms_json TEXT NOT NULL, expanded_terms_json TEXT NOT NULL DEFAULT '[]', expansion_method TEXT NOT NULL, source_references_json TEXT NOT NULL DEFAULT '[]', inclusion_criteria TEXT, exclusion_criteria TEXT, status TEXT NOT NULL DEFAULT 'draft', notes TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_dictionary_dimension ON dictionary_registry(dimension,created_at DESC);

CREATE TABLE IF NOT EXISTS validation_predictions (
  prediction_id TEXT PRIMARY KEY,
  accession_number TEXT NOT NULL,
  sentence_id TEXT NOT NULL,
  dimension TEXT NOT NULL,
  model_version TEXT NOT NULL,
  predicted_label TEXT NOT NULL CHECK (predicted_label IN ('present','absent_in_text','ambiguous')),
  confidence REAL,
  rationale TEXT,
  sentence_sha256 TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(accession_number, sentence_id, dimension, model_version, sentence_sha256)
);
CREATE INDEX IF NOT EXISTS idx_validation_predictions_model ON validation_predictions(model_version, dimension, predicted_label);
CREATE INDEX IF NOT EXISTS idx_validation_predictions_unit ON validation_predictions(accession_number, sentence_id, dimension);

-- persistent SIC enrichment retry state
CREATE TABLE IF NOT EXISTS industry_enrichment_jobs (
  cik TEXT PRIMARY KEY REFERENCES companies(cik),
  status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','running','completed','no_sic','failed','exhausted')),
  attempt_count INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  next_retry_at TEXT,
  last_attempt_at TEXT,
  locked_at TEXT,
  last_error TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_industry_enrichment_due ON industry_enrichment_jobs(status, next_retry_at, updated_at);

CREATE TABLE IF NOT EXISTS filing_versions (
  accession_number TEXT PRIMARY KEY REFERENCES filings(accession_number) ON DELETE CASCADE,
  cik TEXT NOT NULL REFERENCES companies(cik),
  report_date TEXT NOT NULL,
  form_family TEXT NOT NULL,
  form_type TEXT NOT NULL,
  filing_date TEXT NOT NULL,
  version_number INTEGER NOT NULL,
  is_amendment INTEGER NOT NULL DEFAULT 0 CHECK(is_amendment IN (0,1)),
  is_latest INTEGER NOT NULL DEFAULT 0 CHECK(is_latest IN (0,1)),
  supersedes_accession TEXT REFERENCES filings(accession_number),
  source TEXT NOT NULL DEFAULT 'sec_submissions',
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(cik, report_date, form_family, version_number)
);
CREATE INDEX IF NOT EXISTS idx_filing_versions_period ON filing_versions(cik, report_date, form_family, version_number);
CREATE INDEX IF NOT EXISTS idx_filing_versions_latest ON filing_versions(cik, report_date, is_latest);
CREATE INDEX IF NOT EXISTS idx_filing_versions_period ON filing_versions(cik, report_date, form_family, version_number);
CREATE INDEX IF NOT EXISTS idx_filing_versions_latest ON filing_versions(cik, report_date, is_latest);
