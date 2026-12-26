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
