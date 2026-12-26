# k10 erp-style intelligence platform

## product structure

k10 is organized as one integrated application with two primary engines:

1. **data engine** — company master data, sec edgar retrieval, filing metadata, original filing storage, extracted text, and provenance.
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
- User-upload endpoint accepts HTML, HTM, and TXT reports for analysis.
- Saved analysis results currently use browser local storage. This is a local preview, not shared or durable multi-user storage.
- The existing analysis engine does not calculate numeric capability scores. It returns evidence status, findings, and selected XBRL-derived financial metrics. The UI must not invent a composite score.

## persistence architecture

Use Cloudflare D1 for relational records and R2 for source documents and user uploads.

- D1 schema: `cloudflare/schema.sql`
- R2 stores original SEC filing documents and uploaded report files.
- D1 stores company, filing, analysis, module result, methodology-version, upload metadata, and audit records.
- Store content hashes and SEC accession numbers to prevent duplicate documents and preserve source identity.
- Keep raw source documents immutable. Reprocessing creates a new analysis record with model and framework versions rather than overwriting old results.

## production data lifecycle

1. Resolve a company to its SEC CIK and upsert the company master record.
2. Fetch filing submissions metadata and upsert filing rows.
3. Retrieve the SEC primary document only when requested or scheduled.
4. Save the original document to R2 and record its SHA-256 hash and source URL in D1.
5. Extract and normalize text; retain paragraph identifiers and extraction version.
6. Run the six modules; persist the raw analysis JSON and normalized module results.
7. Render company and industry dashboards from D1 queries.
8. Preserve a complete lineage path from every finding to the source filing and passage.

## scientific governance

- Distinguish disclosure evidence from actual operational performance.
- Do not interpret absence of disclosure as absence of a capability.
- Do not create numeric capability scores until a construct-specific measurement model, normalization, reliability, and validation strategy have been specified.
- Keep financial ratios separate from text-derived assessments.
- Record model, prompt, framework, extraction, and analysis versions.
- Store direct quotations with filing accession, document URL, section, paragraph identifier, and evidence classification.
- Industry comparisons must use a documented peer-group definition and compatible reporting periods.

## next implementation milestones

1. Provision D1 and R2 and bind them to a staging Worker.
2. Add durable API endpoints for company, filing, upload, analysis, and module-result records.
3. Move the workspace saved-analysis register from browser local storage to D1.
4. Add persistent SEC document retrieval and duplicate detection.
5. Add industry/peer-group definitions and year-over-year benchmarking.
6. Add user accounts, workspace permissions, and audit history before multi-user use.
7. Add validation reports and methodology version controls before publishing comparative numeric indices.
