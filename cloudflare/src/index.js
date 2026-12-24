const SEC_TICKERS_URL = "https://www.sec.gov/files/company_tickers.json";
const SEC_DATA = "https://data.sec.gov";
const SEC_ARCHIVES = "https://www.sec.gov/Archives/edgar/data";
const MAX_TEXT_CHARS = 1_500_000;

const DASHBOARD_HTML = String.raw`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>K10 EDGAR Research</title>
<style>
:root{font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#20242b;background:#f5f6f8}*{box-sizing:border-box}body{margin:0}header{padding:28px max(5vw,24px);background:#111827;color:white}header small{letter-spacing:.16em;color:#9ca3af}h1{font-size:clamp(28px,4vw,42px);font-weight:600;margin:10px 0}main{max-width:1100px;margin:32px auto;padding:0 22px}.panel{background:white;border:1px solid #e5e7eb;border-radius:16px;padding:22px;margin-bottom:18px}label{display:block;font-size:13px;color:#6b7280;margin:0 0 7px}input,button{font:inherit;border-radius:9px;padding:12px;border:1px solid #d1d5db}input{width:100%;background:#fff}button{background:#111827;color:white;border:0;cursor:pointer}button:disabled{opacity:.5}.controls{display:grid;grid-template-columns:2fr 1fr auto;gap:12px;align-items:end}.muted{color:#6b7280;font-size:13px}.filing{padding:16px 0;border-top:1px solid #eee;display:flex;justify-content:space-between;gap:18px;align-items:center}.filing strong{display:block;margin-bottom:5px}.actions{display:flex;gap:8px;flex-wrap:wrap}.actions a{color:#2563eb;font-size:13px}pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:520px;overflow:auto;background:#f8fafc;padding:16px;border-radius:10px;font-size:12px}#status{margin-top:12px}.hidden{display:none}@media(max-width:650px){.controls{grid-template-columns:1fr}.filing{display:block}.actions{margin-top:12px}}
</style></head><body><header><small>SEC EDGAR · RESEARCH WORKSPACE</small><h1>K10 Filing Explorer</h1><div class="muted">Search SEC submissions and retrieve individual reports on demand.</div></header>
<main><section class="panel"><h2>Find a company</h2><div class="controls"><div><label for="company">Ticker or company</label><input id="company" value="WMT" placeholder="e.g. WMT"></div><div><button id="search">Search all years</button></div></div><div id="status" class="muted">Search SEC filings by ticker or company name.</div></section>
<section id="results" class="panel hidden"><h2 id="companyTitle">Filings</h2><div id="filings"></div></section><section id="reader" class="panel hidden"><div class="actions" style="justify-content:space-between"><h2 id="readerTitle">Filing text</h2><button id="closeReader">Close</button></div><pre id="text"></pre></section><p class="muted">Filing text is retrieved from SEC EDGAR only when you open a filing. Report documents are not saved by this application.</p></main>
<script>
const $=id=>document.getElementById(id);function status(message){$("status").textContent=message}
$("search").addEventListener("click",async()=>{const query=$("company").value.trim();if(!query){status("Enter a ticker or company name.");return}$("search").disabled=true;status("Searching SEC submissions…");$("results").classList.add("hidden");try{const params=new URLSearchParams({query,limit:"200"});const response=await fetch("/api/filings?"+params);const data=await response.json();if(!response.ok)throw new Error(data.detail?.message||data.detail||"Request failed");$("companyTitle").textContent=data.company.name+" ("+data.company.ticker+") · "+data.count+" filings";$("filings").innerHTML="";let activeYear="";for(const f of data.filings){const year=(f.reportDate||f.filingDate||"Unknown").slice(0,4);if(year!==activeYear){activeYear=year;const heading=document.createElement("h3");heading.textContent=activeYear;heading.style.margin="22px 0 4px";$("filings").append(heading)}const row=document.createElement("div");row.className="filing";const info=document.createElement("div");const title=document.createElement("strong");title.textContent=f.form+" · "+(f.reportDate||"Report date unavailable");const meta=document.createElement("span");meta.className="muted";meta.textContent="Filed "+f.filingDate+" · "+f.accessionNumber;info.append(title,meta);const actions=document.createElement("div");actions.className="actions";const open=document.createElement("button");open.textContent="Retrieve text";open.addEventListener("click",()=>readFiling(f));const source=document.createElement("a");source.href=f.filingUrl;source.target="_blank";source.rel="noopener";source.textContent="SEC original";actions.append(open,source);row.append(info,actions);$("filings").append(row)}$("results").classList.remove("hidden");status("Years found: "+((data.diagnostics&&data.diagnostics.years&&data.diagnostics.years.length)?data.diagnostics.years.join(", "):"none")+". Historical submission files checked: "+(data.diagnostics?.historyFiles??"unknown")+".")}catch(e){status("Error: "+e.message)}finally{$("search").disabled=false}});
async function readFiling(f){$("reader").classList.remove("hidden");$("readerTitle").textContent=f.form+" · "+f.reportDate;$("text").textContent="Retrieving filing from SEC…";try{const response=await fetch("/api/filing/"+f.cik+"/"+f.accessionNumber);const data=await response.json();if(!response.ok)throw new Error(data.detail||"Retrieval failed");$("text").textContent=data.text+"\n\n---\nSource: "+data.documentUrl+"\nStorage: "+data.storage;$("reader").scrollIntoView({behavior:"smooth"})}catch(e){$("text").textContent="Error: "+e.message}}
$("closeReader").addEventListener("click",()=>$("reader").classList.add("hidden"));
</script></body></html>`;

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
  const match = header.match(/^Basic\s+(.+)$/i);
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
  let response;
  try {
    response = await fetch(url, {
      headers: {
        "User-Agent": contact,
        "Accept": "application/json, text/html, */*"
      },
      redirect: "follow",
      signal: AbortSignal.timeout(12000)
    });
  } catch (err) {
    throw new Error("SEC request timed out or failed after 12 seconds: " + url + " (" + (err?.name || "network error") + ")");
  }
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
  // The main SEC submissions response nests filing arrays under filings.recent.
  // Historical shard files expose those same parallel arrays at the top level.
  const recent = submissions?.filings?.recent || submissions?.recent || submissions || {};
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
  const recentRecords = filingRecords(submissions);
  const shardFiles = (submissions?.filings?.files || []).filter((shard) => shard.name && shard.name.toLowerCase().endsWith(".json"));
  // A slow or unavailable history shard must not leave the dashboard spinning forever.
  const shardResults = await Promise.allSettled(shardFiles.map(async (shard) => {
    const historyResponse = await secFetch(`${SEC_DATA}/submissions/${shard.name}`, env);
    return { name: shard.name, records: filingRecords(await historyResponse.json()) };
  }));
  const historicalRecords = [];
  const historyErrors = [];
  for (let i = 0; i < shardResults.length; i++) {
    const result = shardResults[i];
    if (result.status === "fulfilled") historicalRecords.push(...result.value.records);
    else historyErrors.push({ file: shardFiles[i].name, error: result.reason?.message || "Historical file request failed" });
  }
  const unique = new Map();
  for (const row of [...recentRecords, ...historicalRecords]) {
    if (row.accessionNumber && (String(row.form).trim().toUpperCase() === "10-K" || String(row.form).trim().toUpperCase() === "10-K/A")) {
      unique.set(row.accessionNumber, row);
    }
  }
  const filings = [...unique.values()].sort((a, b) => (b.filingDate || "").localeCompare(a.filingDate || ""));
  return { filings, diagnostics: { recent10K: recentRecords.filter((r) => /^10-K/.test(String(r.form))).length, historical10K: historicalRecords.length, historyFiles: shardFiles.length, historyErrors, years: [...new Set(filings.map((row) => (row.reportDate || row.filingDate || "").slice(0, 4)).filter(Boolean))].sort() } };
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
    const result = await allCompanyFilings(company.cik, env);
    let records = result.filings;
    if (year) records = records.filter((r) => (r.reportDate || "").startsWith(year));
    const filings = records.slice(0, limit).map((row) => {
      const accession = row.accessionNumber;
      const document = row.primaryDocument;
      const filingUrl = document ? `${SEC_ARCHIVES}/${Number(company.cik)}/${accession.replace(/-/g, "")}/${document}` : null;
      return { ...row, cik: company.cik, company: company.name, ticker: company.ticker, filingUrl };
    });
    return json({ company, count: filings.length, filings, diagnostics: result.diagnostics });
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
      return new Response(DASHBOARD_HTML, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
          "Pragma": "no-cache"
        }
      });
    } catch (err) {
      return json({ detail: err.message || "Unexpected server error." }, err.status || 502);
    }
  }
};
