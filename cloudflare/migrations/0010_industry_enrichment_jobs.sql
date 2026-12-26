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
