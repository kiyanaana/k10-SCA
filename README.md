# K10 EDGAR Research — Cloudflare deployment

This branch contains a Cloudflare Workers version of the K10 SEC EDGAR filing explorer.

## Architecture

- **Cloudflare Worker:** serves the dashboard and API from one application.
- **SEC EDGAR:** source of company ticker metadata, filing submissions metadata, and filing documents.
- **No filing database:** the Worker retrieves a requested filing from SEC on demand and processes it in request memory. It does not write filing bodies to a database or object store.
- **GitHub:** source code and deployment history.

## Deploy

1. Open Cloudflare Dashboard → **Workers & Pages** → **Create application** → **GitHub**.
2. Authorize the Cloudflare Workers & Pages GitHub App for the GitHub account that owns this repository. Grant access only to `kiyanaana/k10-SCA`.
3. Select repository `kiyanaana/k10-SCA` and branch `cloud-rebuild`.
4. The repository has `wrangler.jsonc` at its root. Set the deploy command to `npx wrangler deploy`. No build command is required.
5. Save and deploy. Cloudflare should create a `workers.dev` address.

## Required Worker settings

In the Worker → **Settings → Variables and Secrets**, add:

- `SEC_USER_AGENT` (text): a descriptive User-Agent with a real contact email, e.g. `K10 EDGAR Research contact your-email@example.com`.
- `DASHBOARD_PASSWORD` (secret): choose a strong password. The dashboard username is `k10`.

The browser will show a Basic Authentication prompt. Use username `k10` and the password you configured.

## API

- `GET /health`
- `GET /api/search?query=WMT`
- `GET /api/filings?query=WMT&year=2023&limit=100`
- `GET /api/filing/{cik}/{accessionNumber}`
- Optional section extraction: `GET /api/filing/{cik}/{accessionNumber}?item=1A`

## Current scope and limitations

Company name/ticker resolution currently uses the SEC company ticker directory. This is not yet a complete search index of every CIK-only SEC registrant. Historical filing metadata is read from SEC submissions JSON shards when needed. Filing HTML is parsed in memory with Cloudflare's HTMLRewriter; extraction is best-effort and should be validated against a range of filings before research use.

The application has no NLP model yet. It is an initial retrieval layer intended for later integration with the K10 text-analysis model.

## Free-plan note

Cloudflare currently lists a Workers Free request allowance of 100,000 requests per day, with CPU and other limits. Large filing extraction may encounter the Free plan's per-invocation CPU limit. Check current Cloudflare limits before scaling.
