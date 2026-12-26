-- explicit annual-report filing version lineage, including 10-K amendments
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

WITH ordered AS (
  SELECT
    accession_number,
    cik,
    COALESCE(report_date, filing_date) AS report_date,
    '10-K' AS form_family,
    form_type,
    filing_date,
    ROW_NUMBER() OVER (PARTITION BY cik, COALESCE(report_date, filing_date) ORDER BY filing_date, accession_number) AS version_number,
    CASE WHEN form_type='10-K/A' THEN 1 ELSE 0 END AS is_amendment,
    CASE WHEN ROW_NUMBER() OVER (PARTITION BY cik, COALESCE(report_date, filing_date) ORDER BY filing_date DESC, accession_number DESC)=1 THEN 1 ELSE 0 END AS is_latest,
    LAG(accession_number) OVER (PARTITION BY cik, COALESCE(report_date, filing_date) ORDER BY filing_date, accession_number) AS supersedes_accession
  FROM filings
  WHERE form_type IN ('10-K','10-K/A')
)
INSERT OR REPLACE INTO filing_versions
  (accession_number,cik,report_date,form_family,form_type,filing_date,version_number,is_amendment,is_latest,supersedes_accession,source,updated_at)
SELECT accession_number,cik,report_date,form_family,form_type,filing_date,version_number,is_amendment,is_latest,supersedes_accession,'sec_submissions',CURRENT_TIMESTAMP
FROM ordered;
