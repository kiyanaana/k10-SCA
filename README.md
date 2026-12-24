# K10 EDGAR Cloud Starter

A cloud-first SEC EDGAR filing browser. It does **not** bulk-download or persist complete 10-K documents. It retrieves filing metadata from SEC submissions data and fetches an individual filing only when requested.

## Current MVP
- Search SEC registrants by ticker or company name.
- List 10-K and 10-K/A filings by fiscal/report year.
- Retrieve one filing's HTML on demand and convert it to text in memory.
- A simple browser dashboard.
- No local database, no filing archive, and no model yet.

## Deploy for free (subject to provider limits)
1. Push this repository/branch to GitHub.
2. Create a free Web Service on Render from this repository.
3. Set **Root Directory** to `backend`.
4. Set **Build Command** to `pip install -r requirements.txt`.
5. Set **Start Command** to `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
6. Add environment variable `SEC_USER_AGENT` with a descriptive app name and a monitored contact email, e.g. `K10Research/0.1 contact your-email@example.com`.
7. Add `DASHBOARD_PASSWORD` and set a strong password. The dashboard uses HTTP Basic authentication (username: `k10`).
8. Deploy. Open the Render service URL; the dashboard is served by the same service and the browser will request your credentials.

Free hosting can sleep, have usage limits, and change its terms. This is a prototype, not a guaranteed permanently available service.

## Run locally (optional)
Requires Python 3.11+:
```bash
cd backend
pip install -r requirements.txt
export SEC_USER_AGENT="K10Research/0.1 contact your-email@example.com"
uvicorn app.main:app --reload
```
Open `http://127.0.0.1:8000`.

## API
- `GET /api/search?query=WMT`
- `GET /api/filings?query=WMT&year=2023`
- `GET /api/filing/{cik}/{accession}?item=1A` (omit item for full text)

The SEC filing HTML is fetched only for the specific filing request. Text is processed in memory and returned to the caller; this app does not save it to disk or a database.

## Important
- Respect SEC fair-access rules. The backend uses a configurable User-Agent and a conservative request interval.
- Do not expose credentials or secrets in GitHub.
- The MVP currently has no persistent database or NLP model. Those are later additions, once the SEC retrieval path is validated.
