import { readFileSync } from "node:fs";

const read = (path) => readFileSync(path, "utf8");
const production = JSON.parse(read("wrangler.jsonc"));
const staging = JSON.parse(read("wrangler.staging.jsonc"));
const schema = read("cloudflare/schema.sql");
const html = read("cloudflare/public/workspace.html");
const worker = read("cloudflare/src/index.js");

const failures = [];
const check = (condition, message) => {
  if (!condition) failures.push(message);
};

const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)];
check(scripts.length > 0, "workspace must contain an inline script block");
check(worker.includes("const RESEARCH_REFERENCES = "), "Worker must define a curated research reference register");
check((worker.match(/"source_type":/g) || []).length >= 30, "research register must include at least 30 categorized sources");
check(worker.includes("k10-framework-3-research-references"), "framework endpoint must expose the research reference version");
check(worker.includes("loughran & mcdonald") && worker.includes("gentzkow, kelly & taddy"), "text-method references must include 10-k dictionary and text-as-data foundations");
check(html.includes('id="referenceCount"') && html.includes('id="referenceModule"') && html.includes("function renderReferences()"), "methodology page must render a searchable, filterable reference library");
check(!worker.includes("Smyth et al. (2024)") && !worker.includes("Owusu-Berko (2025)"), "remove poorly matched generic citations from module foundations");
check(html.includes('id="page-industry"'), "workspace must include the industry benchmark page");
check(html.includes('data-page="industry"'), "workspace must link to the industry benchmark page");
check(worker.includes("function k10SyncIndustryUniverse") && worker.includes("function k10EnrichIndustryBatch"), "Worker must support full SEC company indexing and SIC enrichment");
check(worker.includes("/api/industry/universe/sync") && worker.includes("/api/industry/enrich"), "Worker must expose user-triggered SEC universe and SIC enrichment endpoints");
check(worker.includes("/api/industries") && worker.includes("/api/industry/companies"), "Worker must expose industry directory and company matrix endpoints");
check(worker.includes("sicDescription") && worker.includes("sec_sic"), "industry assignments must originate from SEC submissions SIC metadata");
check(!worker.includes("const RETAIL_COHORT = [") && !html.includes("20-firm retail cohort"), "industry benchmark must not depend on a fixed 20-company cohort");
check(html.includes('id="syncIndustryUniverse"') && html.includes('id="classifyIndustryUniverse"') && html.includes('id="industrySelect"'), "industry page must provide universe sync, SIC classification, and industry selection controls");
check(html.includes("industryModuleCoverage") && html.includes("industryCompanyMatrix"), "industry page must render six-module evidence coverage and a company matrix");
check(schema.includes("sic_code TEXT") && schema.includes("sic_division TEXT") && schema.includes("CREATE TABLE IF NOT EXISTS industry_groups") && schema.includes("CREATE TABLE IF NOT EXISTS company_industries"), "schema must support SEC SIC divisions and company-industry assignments");
check(worker.includes("const SIC_DIVISIONS") && (worker.match(/code:"[A-J]"/g)||[]).length===10, "SIC taxonomy must contain the ten official divisions A–J");
check(worker.includes("classification_system='gics_sub_industry'") && worker.includes("k10ImportGicsAssignments"), "GICS must remain a separate four-level imported classification");
check(worker.includes("gics_sub_industry") && html.includes("gicsMappingFile"), "industry matrix must display GICS assignments and provide a mapping import");
check(html.includes("11") && html.includes("25") && html.includes("74") && html.includes("163"), "GICS hierarchy counts must be visible");
check(worker.includes("min:100,max:999") && worker.includes("min:9100,max:9729"), "SIC divisions must use published SIC numeric ranges");
check(worker.includes("codes.some((x,j)=>x.length!==[2,4,6,8][j]"), "GICS import must validate the 2/4/6/8-digit hierarchy");
check(worker.includes("DELETE FROM company_industries WHERE cik=? AND assignment_source='gics_import'"), "GICS import must version company assignments rather than retain stale active mappings");
check(html.includes("sec sic") && html.includes("gics"), "industry matrix must distinguish SEC SIC and GICS columns");
check(html.includes("standard-industrial-classification-sic-code-list") && html.includes("index-resources/gics"), "industry taxonomy must cite official SEC and GICS sources");
check(worker.includes("filing_text_chunks"), "Worker must read and write cached SEC filing text");
check(schema.includes("CREATE TABLE IF NOT EXISTS filing_text_chunks"), "schema must include the SEC filing text cache");
const dashboardStart = worker.indexOf("const DASHBOARD_HTML = ");
const dashboardEnd = worker.indexOf(";\n\nfunction json", dashboardStart);
check(dashboardStart >= 0 && dashboardEnd > dashboardStart, "Worker must contain its fallback dashboard");
if (dashboardStart >= 0 && dashboardEnd > dashboardStart) {
  try { check(JSON.parse(worker.slice(dashboardStart + "const DASHBOARD_HTML = ".length, dashboardEnd)) === html, "embedded Worker dashboard must match public/workspace.html"); }
  catch { failures.push("embedded Worker dashboard must be valid JSON-escaped HTML"); }
}
for (const [index, match] of scripts.entries()) {
  try {
    new Function(match[1]);
  } catch (error) {
    failures.push(`workspace script ${index + 1}: ${error.message}`);
  }
}

check(production.name === "k10-edgar", "production Worker name must remain k10-edgar");
check(staging.name === "k10-edgar-staging", "staging must use a separate Worker name");
check(production.name !== staging.name, "production and staging Worker names must differ");
check(production.ai?.binding === "AI", "production config must retain the AI binding");
check(staging.ai?.binding === "AI", "staging config must include the AI binding");
check(production.d1_databases?.some((item) => item.binding === "DB"), "production config must bind D1 as DB");
check(staging.d1_databases?.some((item) => item.binding === "DB"), "staging config must bind D1 as DB");
check(
  production.d1_databases?.[0]?.database_id === staging.d1_databases?.[0]?.database_id,
  "staging must use the already-created D1 database"
);
check(!staging.triggers?.crons?.length, "staging must not inherit production cron schedules");
check(!staging.r2_buckets?.length, "zero-budget staging must not require R2");
for (const table of ["companies", "filings", "analyses", "module_results", "evidence_passages", "audit_events"]) {
  check(schema.includes(`CREATE TABLE IF NOT EXISTS ${table}`), `schema missing required table: ${table}`);
}

if (failures.length) {
  console.error("k10 validation failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("k10 validation passed: workspace syntax, SEC-wide industry universe, SIC enrichment, Worker configs, D1 bindings, and schema checks.");
}
