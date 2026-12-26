# k10 — supply chain intelligence platform

k10 is an ERP-style research and intelligence workspace built around SEC EDGAR corporate disclosures. It combines a filing data engine with six explainable supply-chain and operations analytical modules.

## architecture

- **data engine:** SEC company resolution, filing search, source retrieval, filing metadata, and (planned) durable report storage.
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

The workspace currently stores saved analysis results in browser local storage. **D1 and R2 persistence are designed but not provisioned or connected yet.** The current interface is therefore a functional preview, not yet a multi-user ERP deployment or persistent filing warehouse.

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
- planned storage: D1 for structured records; R2 for immutable source reports and user uploads.

## source and deployment

The SEC is the primary external source:
- https://www.sec.gov/edgar/search/
- https://www.sec.gov/files/company_tickers.json
- https://data.sec.gov/submissions/
- https://www.sec.gov/Archives/edgar/data/

The Worker uses `wrangler.jsonc` and Cloudflare Workers Static Assets. Do not deploy this feature branch over the current production dashboard until the preview has been reviewed and the persistent-storage bindings have been configured.
