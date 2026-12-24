const SEC_TICKERS_URL = "https://www.sec.gov/files/company_tickers.json";
const SEC_DATA = "https://data.sec.gov";
const SEC_ARCHIVES = "https://www.sec.gov/Archives/edgar/data";
const MAX_TEXT_CHARS = 1_500_000;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      "Pragma": "no-cache",
      ...extraHeaders
    }
  });
}

function error(message, status = 400) {
  return json({ detail: message }, status);
}

function authorized(request, env) {
  const header = request.headers.get("Authorization") || "";
  const match = header.match(/^Basic\\s+(.+)$/i);
  if (!match || !env.DASHBOARD_USERNAME || !env.DASHBOARD_PASSWORD) {
    return { ok: false, status: 401 };
  }
  let supplied;
  try {
    supplied = atob(match[1].trim());
  } catch {
    return { ok: false, status: 401 };
  }
  const separator = supplied.indexOf(":");
  if (separator < 0) return { ok: false, status: 401 };
  const username = supplied.slice(0, separator);
  const password = supplied.slice(separator + 1);
  if (username !== env.DASHBOARD_USERNAME || password !== env.DASHBOARD_PASSWORD) {
    return { ok: false, status: 401 };
  }
  return { ok: true };
}

async function secFetch(url, env) {
  const contact = env.SEC_USER_AGENT;
  if (!contact) throw new Error("SEC_USER_AGENT is not configured. Add a User-Agent containing your name and contact email in Worker settings.");
  const response = await fetch(url, {
    headers: {
      "User-Agent": contact,
      "Accept": "application/json, text/html, */*"
    },
    redirect: "follow"
  });
  if (!response.ok) throw new Error("SEC returned HTTP " + response.status + " for " + url);
  return response;
}

async function companyIndex(env) {
  const response = await secFetch(SEC_TICKERS_URL, env);
  const raw = await response.json();
  return Object.values(raw).map((item) => ({
    cik: String(Number(item.cik_str)).padStart(10, "0"),
    ticker: item.ticker || "",
    name: item.title || ""
  }));
}

async function resolveCompany(query, env) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) throw Object.assign(new Error("Provide a ticker or company name."), { status: 400 });
  const companies = await companyIndex(env);
  const ticker = companies.find((c) => c.ticker.toLowerCase() === q);
  if (ticker) return ticker;
  const exactName = companies.find((c) => c.name.toLowerCase() === q);
  if (exactName) return exactName;
  const matches = companies.filter((c) => c.name.toLowerCase().includes(q) || c.ticker.toLowerCase().startsWith(q));
  if (matches.length === 1) return matches[0];
  if (matches.length > 1) throw Object.assign(new Error("Multiple companies matched. Search by ticker for an exact match."), { status: 409, matches: matches.slice(0, 15) });
  throw Object.assign(new Error("No SEC registrant found for: " + query), { status: 404 });
}

function filingRecords(submissions) {
  const recent = submissions?.filings?.recent || {};
  const fields = ["form", "filingDate", "reportDate", "accessionNumber", "primaryDocument"];
  const count = (recent.form || []).length;
  const records = [];
  for (let i = 0; i < count; i++) {
    const row = {};
    for (const field of fields) row[field] = recent[field]?.[i] ?? null;
    if (row.form === "10-K" || row.form === "10-K/A") records.push(row);
  }
  return records;
}

async function allCompanyFilings(cik, env) {
  const response = await secFetch(`${SEC_DATA}/submissions/CIK${cik}.json`, env);
  const submissions = await response.json();
  const records = filingRecords(submissions);
  for (const shard of submissions?.filings?.files || []) {
    if (!shard.name || !shard.name.endsWith(".json")) continue;
    const historyResponse = await secFetch(`${SEC_DATA}/submissions/${shard.name}`, env);
    records.push(...filingRecords(await historyResponse.json()));
  }
  const unique = new Map();
  for (const row of records) if (row.accessionNumber) unique.set(row.accessionNumber, row);
  return [...unique.values()].sort((a, b) => (b.filingDate || "").localeCompare(a.filingDate || ""));
}

async function findFiling(cik, accession, env) {
  const response = await secFetch(`${SEC_DATA}/submissions/CIK${cik}.json`, env);
  const submissions = await response.json();
  let rows = filingRecords(submissions);
  let row = rows.find((r) => r.accessionNumber === accession);
  if (!row) {
    for (const shard of submissions?.filings?.files || []) {
      if (!shard.name || !shard.name.endsWith(".json")) continue;
      const historyResponse = await secFetch(`${SEC_DATA}/submissions/${shard.name}`, env);
      rows = filingRecords(await historyResponse.json());
      row = rows.find((r) => r.accessionNumber === accession);
      if (row) break;
    }
  }
  return row || null;
}

function extractItem(text, item) {
  const normalized = String(item).toUpperCase().replace(/^ITEM\s*/, "").trim();
  if (!/^\d{1,2}[A-Z]?$/.test(normalized)) {
    throw Object.assign(new Error("Item must look like 1, 1A, 7, or 7A."), { status: 400 });
  }
  const heading = new RegExp("^\\s*item\\s+" + normalized + "\\.?\\s+[^\\n]{0,180}$", "im");
  const startMatch = heading.exec(text);
  if (!startMatch) throw Object.assign(new Error("Could not reliably locate Item " + normalized + " in this filing."), { status: 404 });
  const start = startMatch.index;
  const afterHeading = start + startMatch[0].length;
  const nextHeading = /^\s*item\s+\d{1,2}[A-Z]?\.?\s+[^\n]{0,180}$/im;
  const endMatch = nextHeading.exec(text.slice(afterHeading));
  const end = endMatch ? afterHeading + endMatch.index : Math.min(text.length, start + 250_000);
  return text.slice(start, end).trim();
}

async function extractHtmlText(response) {
  const chunks = [];
  let length = 0;
  const blockTags = "p,div,br,tr,td,th,h1,h2,h3,h4,h5,li,section,article";
  const rewriter = new HTMLRewriter()
    .on("script,style,noscript,ix\\:header", { element(element) { element.remove(); } })
    .on(blockTags, { element(element) { element.before("\\n"); element.after("\\n"); } })
    .on("*", {
      text(part) {
        if (length >= MAX_TEXT_CHARS) return;
        const piece = part.text.slice(0, MAX_TEXT_CHARS - length);
        chunks.push(piece);
        length += piece.length;
      }
    });
  await rewriter.transform(response).arrayBuffer();
  return chunks.join("").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

async function route(request, env) {
  const url = new URL(request.url);
  if (url.pathname === "/health") return json({ status: "ok" });
  if (request.method !== "GET") return error("Only GET requests are supported.", 405);

  if (url.pathname === "/api/search") {
    const company = await resolveCompany(url.searchParams.get("query"), env);
    return json({ company });
  }

  if (url.pathname === "/api/filings") {
    const query = url.searchParams.get("query");
    const year = url.searchParams.get("year");
    const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit") || 50)));
    if (year && (!/^\d{4}$/.test(year) || Number(year) < 1993 || Number(year) > 2100)) return error("Year must be between 1993 and 2100.");
    const company = await resolveCompany(query, env);
    let records = await allCompanyFilings(company.cik, env);
    if (year) records = records.filter((r) => (r.reportDate || "").startsWith(year));
    const filings = records.slice(0, limit).map((row) => {
      const accession = row.accessionNumber;
      const document = row.primaryDocument;
      const filingUrl = document ? `${SEC_ARCHIVES}/${Number(company.cik)}/${accession.replace(/-/g, "")}/${document}` : null;
      return { ...row, cik: company.cik, company: company.name, ticker: company.ticker, filingUrl };
    });
    return json({ company, count: filings.length, filings });
  }

  const filingMatch = url.pathname.match(/^\/api\/filing\/(\d{1,10})\/(\d{10}-\d{2}-\d{6})$/);
  if (filingMatch) {
    const cik = filingMatch[1].padStart(10, "0");
    const accession = filingMatch[2];
    const row = await findFiling(cik, accession, env);
    if (!row || !row.primaryDocument) return error("10-K filing or primary document not found in SEC submissions metadata.", 404);
    const documentUrl = `${SEC_ARCHIVES}/${Number(cik)}/${accession.replace(/-/g, "")}/${row.primaryDocument}`;
    const filingResponse = await secFetch(documentUrl, env);
    let text = await extractHtmlText(filingResponse);
    const item = url.searchParams.get("item");
    if (item) text = extractItem(text, item);
    return json({
      cik, accession, form: row.form, filingDate: row.filingDate,
      reportDate: row.reportDate, documentUrl, item,
      text: text.slice(0, MAX_TEXT_CHARS),
      truncated: text.length >= MAX_TEXT_CHARS,
      storage: "not_persisted"
    });
  }
  return error("Not found.", 404);
}

export default {
  async fetch(request, env) {
    const auth = authorized(request, env);
    if (!auth.ok) {
      if (auth.status === 401) return new Response("Authentication required.", {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="K10 EDGAR Research"', "Cache-Control": "no-store" }
      });
      return error(auth.message, auth.status);
    }
    try {
      if (new URL(request.url).pathname.startsWith("/api/") || new URL(request.url).pathname === "/health") {
        const response = await route(request, env);
        response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
        response.headers.set("Pragma", "no-cache");
        return response;
      }
      const assetResponse = await env.ASSETS.fetch(request);
      const headers = new Headers(assetResponse.headers);
      headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
      headers.set("Pragma", "no-cache");
      return new Response(assetResponse.body, { status: assetResponse.status, headers });
    } catch (err) {
      return json({ detail: err.message || "Unexpected server error." }, err.status || 502);
    }
  }
};
