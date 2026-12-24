import os
import re
import time
import secrets
from functools import lru_cache
from typing import Any

import requests
from bs4 import BeautifulSoup
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from fastapi.responses import FileResponse
from pathlib import Path
from fastapi.middleware.cors import CORSMiddleware

SEC_USER_AGENT = os.getenv("SEC_USER_AGENT", "K10CloudResearch/0.1 contact admin@example.com")
SEC_TIMEOUT = int(os.getenv("SEC_TIMEOUT", "25"))
SEC_BASE = "https://data.sec.gov"
ARCHIVES_BASE = "https://www.sec.gov/Archives/edgar/data"

app = FastAPI(
    title="K10 EDGAR API",
    description="On-demand SEC 10-K/10-K-A search and retrieval. Filing bodies are not persisted.",
    version="0.1.0",
)

security = HTTPBasic()


def require_auth(credentials: HTTPBasicCredentials = Depends(security)):
    expected = os.getenv("DASHBOARD_PASSWORD")
    if not expected:
        raise HTTPException(status_code=503, detail="Dashboard is not configured. Set DASHBOARD_PASSWORD in the hosting environment.")
    valid_user = secrets.compare_digest(credentials.username, "k10")
    valid_password = secrets.compare_digest(credentials.password, expected)
    if not (valid_user and valid_password):
        raise HTTPException(status_code=401, detail="Incorrect dashboard credentials.", headers={"WWW-Authenticate": "Basic"})
    return credentials.username


@app.middleware("http")
async def prevent_response_caching(request, call_next):
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    response.headers["Pragma"] = "no-cache"
    return response


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict to the deployed dashboard domain before production use.
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)

_last_request_at = 0.0


def sec_get(url: str) -> requests.Response:
    """Conservative process-local pacing and a declared SEC User-Agent."""
    global _last_request_at
    elapsed = time.monotonic() - _last_request_at
    if elapsed < 0.12:
        time.sleep(0.12 - elapsed)
    try:
        response = requests.get(
            url,
            headers={"User-Agent": SEC_USER_AGENT, "Accept-Encoding": "gzip, deflate"},
            timeout=SEC_TIMEOUT,
        )
        _last_request_at = time.monotonic()
        response.raise_for_status()
        return response
    except requests.RequestException as exc:
        raise HTTPException(status_code=502, detail=f"SEC request failed: {exc}") from exc


@lru_cache(maxsize=1)
def company_tickers() -> list[dict[str, Any]]:
    response = sec_get("https://www.sec.gov/files/company_tickers.json")
    raw = response.json()
    return [
        {
            "cik": str(int(item["cik_str"])).zfill(10),
            "ticker": item.get("ticker", ""),
            "name": item.get("title", ""),
        }
        for item in raw.values()
    ]


def resolve_company(query: str) -> dict[str, Any]:
    q = query.strip().lower()
    if not q:
        raise HTTPException(status_code=400, detail="Provide a ticker or company name.")
    companies = company_tickers()
    exact_ticker = [c for c in companies if c["ticker"].lower() == q]
    if exact_ticker:
        return exact_ticker[0]
    exact_name = [c for c in companies if c["name"].lower() == q]
    if exact_name:
        return exact_name[0]
    matches = [
        c for c in companies
        if q in c["name"].lower() or c["ticker"].lower().startswith(q)
    ]
    if len(matches) == 1:
        return matches[0]
    if matches:
        raise HTTPException(
            status_code=409,
            detail={"message": "Multiple companies matched. Search by ticker for an exact match.", "matches": matches[:15]},
        )
    raise HTTPException(status_code=404, detail=f"No SEC registrant found for: {query}")


def filing_records(submissions: dict[str, Any]) -> list[dict[str, Any]]:
    recent = submissions.get("filings", {}).get("recent", {})
    fields = ("form", "filingDate", "reportDate", "accessionNumber", "primaryDocument")
    count = len(recent.get("form", []))
    records = []
    for i in range(count):
        row = {field: recent.get(field, [None] * count)[i] for field in fields}
        if row["form"] in {"10-K", "10-K/A"}:
            records.append(row)
    return records


def all_company_filings(cik: str) -> list[dict[str, Any]]:
    submissions = sec_get(f"{SEC_BASE}/submissions/CIK{cik}.json").json()
    records = filing_records(submissions)
    # SEC provides older submissions as separate JSON shards. Fetch only metadata,
    # never the full filing documents.
    for shard in submissions.get("filings", {}).get("files", []):
        name = shard.get("name")
        if not name or not name.endswith(".json"):
            continue
        history = sec_get(f"{SEC_BASE}/submissions/{name}").json()
        records.extend(filing_records(history))
    unique = {r["accessionNumber"]: r for r in records if r.get("accessionNumber")}
    return sorted(unique.values(), key=lambda r: r.get("filingDate") or "", reverse=True)


@app.get("/", dependencies=[Depends(require_auth)])
def root():
    dashboard = Path(__file__).parent / "static" / "index.html"
    return FileResponse(dashboard)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/api/search", dependencies=[Depends(require_auth)])
def search_companies(query: str = Query(..., min_length=1, max_length=100)):
    try:
        company = resolve_company(query)
        return {"company": company}
    except HTTPException as exc:
        if exc.status_code == 409:
            return exc.detail
        raise


@app.get("/api/filings", dependencies=[Depends(require_auth)])
def list_filings(
    query: str = Query(..., min_length=1, max_length=100),
    year: int | None = Query(default=None, ge=1993, le=2100),
    limit: int = Query(default=50, ge=1, le=200),
):
    company = resolve_company(query)
    records = all_company_filings(company["cik"])
    if year is not None:
        records = [r for r in records if (r.get("reportDate") or "").startswith(str(year))]
    results = []
    for row in records[:limit]:
        accession = row["accessionNumber"]
        document = row.get("primaryDocument")
        filing_url = None
        if document:
            filing_url = f"{ARCHIVES_BASE}/{int(company['cik'])}/{accession.replace('-', '')}/{document}"
        results.append({
            **row,
            "cik": company["cik"],
            "company": company["name"],
            "ticker": company["ticker"],
            "filingUrl": filing_url,
        })
    return {"company": company, "count": len(results), "filings": results}


def extract_item(text: str, item: str) -> str:
    normalized = item.upper().replace("ITEM", "").strip()
    if not re.fullmatch(r"\d{1,2}[A-Z]?", normalized):
        raise HTTPException(status_code=400, detail="Item must look like 1, 1A, 7, or 7A.")
    heading = re.compile(
        rf"(?im)^\s*item\s+{re.escape(normalized)}\.?\s+[^\n]{{0,180}}$"
    )
    starts = list(heading.finditer(text))
    if not starts:
        raise HTTPException(status_code=404, detail=f"Could not reliably locate Item {normalized} in this filing.")
    start = starts[0].start()
    next_heading = re.compile(r"(?im)^\s*item\s+\d{1,2}[A-Z]?\.?\s+[^\n]{0,180}$")
    end_match = next_heading.search(text, starts[0].end())
    end = end_match.start() if end_match else min(len(text), start + 250_000)
    return text[start:end].strip()


@app.get("/api/filing/{cik}/{accession}", dependencies=[Depends(require_auth)])
def get_filing(
    cik: str,
    accession: str,
    item: str | None = Query(default=None, description="Optional SEC item, e.g. 1A or 7"),
):
    if not re.fullmatch(r"\d{1,10}", cik):
        raise HTTPException(status_code=400, detail="Invalid CIK.")
    if not re.fullmatch(r"\d{10}-\d{2}-\d{6}", accession):
        raise HTTPException(status_code=400, detail="Invalid accession number.")
    company_cik = cik.zfill(10)
    submissions = sec_get(f"{SEC_BASE}/submissions/CIK{company_cik}.json").json()
    records = filing_records(submissions)
    if accession not in {r["accessionNumber"] for r in records}:
        # The filing may be in an older metadata shard.
        found = False
        for shard in submissions.get("filings", {}).get("files", []):
            history = sec_get(f"{SEC_BASE}/submissions/{shard['name']}").json()
            if accession in {r["accessionNumber"] for r in filing_records(history)}:
                found = True
                break
        if not found:
            raise HTTPException(status_code=404, detail="10-K filing not found in SEC submissions metadata.")
    # Resolve the canonical primary document from the accession's metadata.
    all_rows = records
    if accession not in {r["accessionNumber"] for r in all_rows}:
        for shard in submissions.get("filings", {}).get("files", []):
            history = sec_get(f"{SEC_BASE}/submissions/{shard['name']}").json()
            all_rows.extend(filing_records(history))
    row = next((r for r in all_rows if r["accessionNumber"] == accession), None)
    if not row or not row.get("primaryDocument"):
        raise HTTPException(status_code=404, detail="Primary filing document is unavailable.")
    url = f"{ARCHIVES_BASE}/{int(company_cik)}/{accession.replace('-', '')}/{row['primaryDocument']}"
    response = sec_get(url)
    soup = BeautifulSoup(response.content, "lxml")
    for node in soup(["script", "style", "ix:header"]):
        node.decompose()
    text = re.sub(r"[ \t]+", " ", soup.get_text("\n"))
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    if item:
        text = extract_item(text, item)
    # Guard response size; never persist the filing body.
    text = text[:1_500_000]
    return {
        "cik": company_cik,
        "accession": accession,
        "form": row["form"],
        "filingDate": row["filingDate"],
        "reportDate": row.get("reportDate"),
        "documentUrl": url,
        "item": item,
        "text": text,
        "truncated": len(text) >= 1_500_000,
        "storage": "not_persisted",
    }
