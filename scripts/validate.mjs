import { readFileSync } from "node:fs";

const read = (path) => readFileSync(path, "utf8");
const production = JSON.parse(read("wrangler.jsonc"));
const staging = JSON.parse(read("wrangler.staging.jsonc"));
const schema = read("cloudflare/schema.sql");
const html = read("cloudflare/public/workspace.html");

const failures = [];
const check = (condition, message) => {
  if (!condition) failures.push(message);
};

const scripts = [...html.matchAll(/<script\\b[^>]*>([\\s\\S]*?)<\\/script>/gi)];
check(scripts.length > 0, "workspace must contain an inline script block");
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
  console.log("k10 validation passed: workspace syntax, Worker configs, D1 bindings, and schema checks.");
}
