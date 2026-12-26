# k10 — supply chain intelligence platform

k10 is an ERP-style research and intelligence workspace built around SEC EDGAR corporate disclosures. It combines a filing data engine with six explainable supply-chain and operations analytical modules.

## architecture

- **data engine:** SEC company resolution, filing search, on-demand source retrieval, filing metadata, and provenance.
- **analytical engine:** six contextual full-text review modules, traceable evidence, and separate SEC XBRL financial metrics.
- **workspace:** company directory, filing library, module dashboards, user report uploads, comparisons, methodology, source lineage, and saved analyses.

## six modules

1. supply chain structure and procurement
2. inventory and logistics
3. production and operations
4. risk and resilience
5. operational performance
6. supply chain agility and adaptability

## current branch preview

The ERP-style interface is served from `cloudflare/public/workspace.html`. The existing Worker API supports SEC company lookup, filing metadata, filing text retrieval, full-text analysis, and a live analytical-framework endpoint. The new upload endpoint accepts HTML, HTM, and TXT reports for six-module analysis.

SEC analyses, normalized module results, and traceable evidence passages are wired for persistence in the existing D1 database. The workspace retrieves saved SEC analysis history from D1. User-uploaded reports are processed in request memory and remain in browser-local storage only; their source files are not uploaded to D1 or the repository. The branch has passed JavaScript syntax checks but has not been deployed or browser-tested.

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

The production configuration is `wrangler.jsonc`. The isolated staging configuration is `wrangler.staging.jsonc`; it uses a separate Worker name and the existing D1 database, without copying production schedules. Before staging deployment, set `DASHBOARD_USERNAME`, `DASHBOARD_PASSWORD`, and `SEC_USER_AGENT` as staging-only secrets. Use `npx wrangler deploy --config wrangler.staging.jsonc`. Do not deploy with the production configuration as part of staging validation. Deployment is intentionally pending because account billing permissions do not allow verification that the account is on a no-charge Workers plan.
