# k10 — supply chain intelligence platform

k10 is an ERP-style research and intelligence workspace built around SEC EDGAR corporate disclosures. It combines a filing data engine with six explainable supply-chain and operations analytical modules.

## architecture

- **data engine:** SEC company resolution, filing search, on-demand source retrieval, filing metadata, and provenance.
- **analytical engine:** six contextual full-text review modules, traceable evidence, and separate SEC XBRL financial metrics.
- **workspace:** company directory, filing library, SEC-derived industry benchmark, module dashboards, user report uploads, comparisons, methodology, source lineage, and saved analyses.

## six modules

1. supply chain structure and procurement
2. inventory and logistics
3. production and operations
4. risk and resilience
5. operational performance
6. supply chain agility and adaptability

## live workspace

**open k10:** https://k10-edgar.k10edgar.workers.dev/

The production Worker now serves the ERP workspace from the deployed `erp-platform` implementation. The industry benchmark uses the SEC company-ticker index as its starting universe and SEC submissions SIC codes for industry classification. SIC is organized into the ten official divisions A–J, with the registrant’s four-digit SIC retained as a separate detail level. GICS is displayed as a distinct global hierarchy (11 sectors, 25 industry groups, 74 industries, 163 sub-industries); company-level GICS assignments are imported from an authorized mapping source and are never inferred from SIC. The initial SEC universe covers ticker-listed companies; filers without a ticker are not included in this first release. SIC enrichment is user-triggered in bounded batches, and report analysis remains opt-in. It retains the existing dashboard authentication and SEC contact configuration. The deployed version includes the company directory, filing library, six analytical modules, report upload and comparison, methodology and evidence views, and saved analysis history.

SEC analyses, normalized module results, and traceable evidence passages are stored in the existing D1 database. User-uploaded reports are processed in request memory; their source files are not retained centrally, and their analysis records remain in browser-local storage. The Worker deployment and its D1/AI bindings were confirmed through the Cloudflare API. The interactive browser workflow has not been independently exercised from this environment.

## scientific governance

- Distinguish disclosure evidence from realized operational performance.
- Do not interpret missing disclosure as absence of a capability.
- Do not invent numeric capability scores.
- Keep XBRL financial metrics separate from text-derived assessments.
- Preserve source filing identifiers, report dates, model versions, framework versions, and evidence passages.
- Treat industry benchmarking as valid only when peer groups and reporting periods are documented.

## persistence design

- D1 schema: `cloudflare/schema.sql`
- architecture and lifecycle: `docs/erp-architecture.md`
- active storage design: existing D1 for SEC filing metadata, analyses, module results, evidence passages, and audit events.
- SEC source documents remain on EDGAR and are fetched on demand.
- R2 is not enabled or required; no paid storage service is used.

## source and deployment

The SEC is the primary external source:
- https://www.sec.gov/edgar/search/
- https://www.sec.gov/files/company_tickers.json
- https://data.sec.gov/submissions/
- https://www.sec.gov/Archives/edgar/data/

The production configuration is `wrangler.jsonc`. The deployed Worker uses the existing account configuration and existing secrets; no new subscription, payment method, R2 bucket, or identity verification was activated. The account's billing usage is not visible through the connected API, so this deployment does not certify that future usage beyond the existing plan's included quota is free.
