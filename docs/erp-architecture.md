# k10 erp-style intelligence platform

## product structure

k10 is organized as one integrated application with two primary engines:

1. **data engine** — company master data, SEC EDGAR retrieval, filing metadata, on-demand text extraction, and provenance.
2. **analytical engine** — six independent research modules operating on a shared filing and company data layer.
3. **workspace** — company records, filing library, module dashboards, user uploads, comparisons, methodology, and saved analyses.

## six analytical modules

- procurement and supply chain structure
- inventory and logistics
- production and operations
- risk and resilience
- operational performance
- supply chain agility and adaptability

The current Worker already exposes the six-module full-text analysis endpoint and an analysis-framework endpoint. The ERP-style workspace in `cloudflare/public/workspace.html` consumes those APIs.

## current preview scope

- SEC company and filing search uses the existing Worker endpoints.
- Filing text can be retrieved on demand.
- SEC filing analysis runs through the existing six-module analysis engine.
- The workspace provides company search, filing library, module workspaces, methodology/source pages, a saved-analysis register, and a basic evidence comparison view.
- The industry benchmark indexes the SEC company-ticker directory, classifies ticker-listed issuers using SIC metadata from SEC submissions, and displays industry-filtered company matrices across the six modules. SIC is organized into ten divisions A–J and detailed four-digit codes. GICS is maintained as a separate four-level hierarchy (11 sectors, 25 industry groups, 74 industries, 163 sub-industries); company-level assignments require an authorized GICS mapping import and are not inferred from SIC. The first release does not include SEC filers absent from the ticker directory. SIC enrichment is user-triggered in bounded batches; full-text retrieval and AI analysis remain opt-in.
- User-upload endpoint accepts HTML, HTM, and TXT reports for analysis.
- SEC analyses, module results, and evidence passages are wired to persist in the existing D1 database; the workspace history endpoint reads normalized module records from D1.
- User uploads are processed in memory and their analysis is retained only in browser local storage. Uploaded source files are not persisted.
- The existing analysis engine does not calculate numeric capability scores. It returns evidence status, findings, and selected XBRL-derived financial metrics. The UI must not invent a composite score.

## persistence architecture

Use the existing Cloudflare D1 database for SEC filing metadata, analysis records, module results, evidence passages, methodology versions, and audit events. The zero-budget configuration does not use R2.

- D1 schema: `cloudflare/schema.sql`
- SEC source documents remain on EDGAR and are fetched on demand; the platform does not retain full filing text.
- User uploads are processed in request memory and are not persisted to D1, R2, or the repository.
- D1 stores SEC company, filing, analysis, module-result, evidence-passage, and audit records.
- Raw SEC filing text and user-uploaded source files are not stored.
- SEC accession numbers and source URLs preserve source identity.
- Reprocessing creates a new analysis record with model and framework versions rather than overwriting old results.

## production data lifecycle

1. Resolve a company to its SEC CIK and upsert the company master record.
2. Fetch filing submissions metadata and upsert filing rows.
3. Retrieve the SEC primary document only when requested.
4. Extract and normalize text in memory; preserve paragraph identifiers during analysis.
5. Run the six modules; persist SEC analysis JSON, module results, and evidence passages in D1.
6. Render saved SEC analysis history and module dashboards from D1.
7. Preserve a lineage path from every finding to its SEC accession, source URL, and passage identifier.

## scientific governance

- Distinguish disclosure evidence from actual operational performance.
- Do not interpret absence of disclosure as absence of a capability.
- Do not create numeric capability scores until a construct-specific measurement model, normalization, reliability, and validation strategy have been specified.
- Keep financial ratios separate from text-derived assessments.
- Record model, prompt, framework, extraction, and analysis versions.
- Store direct quotations with filing accession, document URL, section, paragraph identifier, and evidence classification.
- Industry comparisons must use a documented peer-group definition and compatible reporting periods.

## next implementation milestones

1. Deploy the isolated staging Worker only after verifying no-charge account limits and setting staging-only authentication and SEC contact secrets.
2. Run authenticated browser end-to-end tests for SEC search, filing retrieval, analysis, D1 persistence, saved history, uploads, and evidence comparison.
3. Add industry/peer-group definitions and year-over-year benchmarking using comparable samples and documented coverage thresholds.
4. Add user accounts, workspace permissions, and audit history before multi-user use.
5. Add validation reports and methodology version controls before publishing comparative numeric indices.
