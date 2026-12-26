-- k10 industry taxonomy enhancement
-- adds the official sec sic division code to the company register.
-- gics hierarchy and assignments reuse industry_groups and company_industries.
ALTER TABLE companies ADD COLUMN sic_division TEXT;
CREATE INDEX IF NOT EXISTS idx_companies_sic_division ON companies(sic_division);
