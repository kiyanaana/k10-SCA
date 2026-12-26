import { readFileSync } from "node:fs";

const read = (path) => readFileSync(path, "utf8");
const production = JSON.parse(read("wrangler.jsonc"));
const staging = JSON.parse(read("wrangler.staging.jsonc"));
const schema = read("cloudflare/schema.sql");
const html = read("cloudflare/public/workspace.html");
const worker = read("cloudflare/src/index.js");
const research = read("cloudflare/public/research.html");
const migration = read("cloudflare/migrations/0002_research_platform.sql");
const migration3 = read("cloudflare/migrations/0003_dictionary_validation.sql");
const migration4 = read("cloudflare/migrations/0004_sentence_level_evidence.sql");
const migration5 = read("cloudflare/migrations/0005_sentence_text.sql");
const migration6 = read("cloudflare/migrations/0006_blinded_validation_predictions.sql");
const migration7 = read("cloudflare/migrations/0007_validation_sample_splits.sql");
const migration8 = read("cloudflare/migrations/0008_unique_annotation_raters.sql");
const migration9 = read("cloudflare/migrations/0009_annotation_sampling_provenance.sql");
const migration10 = read("cloudflare/migrations/0010_industry_enrichment_jobs.sql");
const migration11 = read("cloudflare/migrations/0011_filing_version_lineage.sql");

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
check(worker.includes("function k10SyncSicCatalog") && worker.includes("SEC_SIC_URL"), "Worker must import the SEC official SIC code catalog");
check(worker.includes("const GICS_SECTORS") && worker.includes("async function k10GicsOverview"), "Worker must expose the distinct GICS sector hierarchy");
check(html.includes("444 codes") && html.includes("11 sectors, 25 industry groups, 74 industries and 163 sub-industries"), "industry page must present the specified SIC and GICS structures");
check(html.includes("standard-industrial-classification-sic-code-list") && html.includes("methodology-gics.pdf"), "industry page must link to official SEC and GICS sources");

check(html.includes('data-page="industry"'), "workspace must link to the industry benchmark page");
check(worker.includes("SEC_SIC_URL") && worker.includes("SIC_DIVISIONS") && worker.includes("k10SyncSicCatalog"), "worker must import the official SEC SIC catalog and ten divisions");
check(worker.includes("classification_system='sec_sic'") && worker.includes("k10SicDivision"), "company SIC assignments must retain official SIC codes and division hierarchy");
check(worker.includes("GICS_SECTORS") && worker.includes('["10","energy"]') && worker.includes('["60","real estate"]'), "worker must define the 11 GICS sectors separately from SEC SIC");
check(worker.includes("/api/industry/gics") && worker.includes("/api/industry/sic-catalog/sync"), "worker must expose separate GICS and SIC catalog endpoints");
check(html.includes("import official sic catalog") && html.includes("10 sic divisions") && html.includes("gics global industry classification"), "industry UI must expose SEC SIC divisions, catalog import, and GICS framework");
check(html.includes("authorized gics data source or license") && html.includes("sic-to-gics mappings will not be guessed"), "industry UI must disclose GICS licensing and mapping limitations");
check(worker.includes("function k10SyncIndustryUniverse") && worker.includes("function k10EnrichIndustryBatch"), "Worker must support full SEC company indexing and SIC enrichment");
check(worker.includes("/api/industry/universe/sync") && worker.includes("/api/industry/enrich"), "Worker must expose user-triggered SEC universe and SIC enrichment endpoints");
check(worker.includes("/api/industries") && worker.includes("/api/industry/companies"), "Worker must expose industry directory and company matrix endpoints");
check(worker.includes("sicDescription") && worker.includes("sec_sic"), "industry assignments must originate from SEC submissions SIC metadata");
check(!worker.includes("const RETAIL_COHORT = [") && !html.includes("20-firm retail cohort"), "industry benchmark must not depend on a fixed 20-company cohort");
check(html.includes('id="syncIndustryUniverse"') && html.includes('id="classifyIndustryUniverse"') && html.includes('id="industrySelect"'), "industry page must provide universe sync, SIC classification, and industry selection controls");
check(html.includes("industryModuleCoverage") && html.includes("industryCompanyMatrix"), "industry page must render six-module evidence coverage and a company matrix");
check(schema.includes("sic_code TEXT") && schema.includes("CREATE TABLE IF NOT EXISTS industry_groups") && schema.includes("CREATE TABLE IF NOT EXISTS company_industries"), "schema must support SEC SIC classifications and company-industry assignments");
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
check(production.observability?.enabled === true && production.observability?.logs?.enabled === true && production.observability?.logs?.invocation_logs === true && production.observability?.logs?.persist === true && production.observability?.traces?.enabled === true && production.observability?.traces?.persist === true && production.observability?.redact_query_string === true, "production observability logs, traces, persistence and query-string redaction must be enabled");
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

check(worker.includes('const RESEARCH_HTML = ') && worker.includes('requestUrl.pathname === "/research"'), "research platform route must be served by the protected Worker");
const researchStart = worker.indexOf('const RESEARCH_HTML = ');
const researchEnd = worker.indexOf(';\nconst DASHBOARD_HTML', researchStart);
if (researchStart >= 0 && researchEnd > researchStart) { try { check(JSON.parse(worker.slice(researchStart + 'const RESEARCH_HTML = '.length, researchEnd)) === research, 'embedded research page must match public/research.html'); } catch { failures.push('embedded research page must be valid JSON-escaped HTML'); } }
check(['id="page-data"','id="page-intelligence"','id="page-engine"','id="page-agility"','id="page-validation"','id="page-admin"'].every(x => research.includes(x)), 'research platform must include all six requested modules');
check(worker.includes('/api/research/overview') && worker.includes('/api/research/companies') && worker.includes('/api/research/filings'), 'research data center endpoints must exist');
check(worker.includes('/api/research/semantic-search') && worker.includes('@cf/baai/bge-small-en-v1.5'), 'embedding-based evidence search must exist');
check(worker.includes('async function k10ProcessAnalysisJobs') && worker.includes('/api/admin/jobs/retry'), 'analysis queue must support processing and failed-job recovery');
check(worker.includes('/api/research/validation/annotations') && worker.includes('/api/research/validation/runs'), 'validation endpoints must persist annotations and benchmark runs');
check(schema.includes('CREATE TABLE IF NOT EXISTS model_registry') && schema.includes('CREATE TABLE IF NOT EXISTS validation_runs') && schema.includes('CREATE TABLE IF NOT EXISTS evidence_embeddings') && schema.includes('CREATE TABLE IF NOT EXISTS analysis_job_events'), 'schema must include model, validation, embedding and job-event tables');
check(migration.includes('ALTER TABLE analysis_jobs ADD COLUMN attempt_count') && migration.includes('CREATE TABLE IF NOT EXISTS validation_annotations'), 'research migration must document production schema extension');
const researchScripts = research.split("<script>").slice(1).map((part) => part.split("</script>")[0]);
for (const [index, script] of researchScripts.entries()) { try { new Function(script); } catch (error) { failures.push("research workspace script " + (index + 1) + ": " + error.message); } }

check(worker.includes('/api/research/rankings') && worker.includes('ranking_type:"research_coverage"'), "research intelligence must expose company coverage rankings");
check(worker.includes('/api/research/dictionaries') && worker.includes('async function k10EvaluateDictionary'), "dictionary registry and lexical baseline evaluation must exist");
check(worker.includes('/api/research/validation/evaluate-model') && worker.includes('async function k10EvaluateModel'), "model evaluation must calculate metrics from adjudicated labels");
check(schema.includes('CREATE TABLE IF NOT EXISTS dictionary_registry') && schema.includes('paragraph_text TEXT'), "schema must store versioned dictionaries and annotated source paragraphs");
check(migration3.includes('ALTER TABLE validation_annotations ADD COLUMN paragraph_text TEXT'), "dictionary validation migration must include paragraph text storage");

check(worker.includes('sentence_id') && worker.includes('sentence_index') && worker.includes('sentences_segmented'), 'text analysis must classify and persist sentence-level evidence');
check(worker.includes('sentence_sha256') && worker.includes('sentence_sha256].join') && worker.includes('source sentence text must match the archived filing source exactly') === false, 'validation predictions must bind to exact source sentence hashes');
check(worker.includes('async function k10ValidationSample') && worker.includes('source sentence text must match the archived filing source exactly') === false && worker.includes('sentence id, paragraph id and text must match the archived filing source exactly'), 'annotations must be verified against archived filing text');
check(schema.includes('sentence_id TEXT') && schema.includes('sentence_text TEXT'), 'schema must persist sentence-level evidence and validation text');
check(migration4.includes('ALTER TABLE evidence_passages ADD COLUMN sentence_id TEXT') && migration5.includes('ALTER TABLE validation_annotations ADD COLUMN sentence_text TEXT'), 'sentence-level migrations must be documented');

check(['k10ResearchOverview','k10ResearchCompanies','k10ResearchFilings','k10ResearchAgility','k10ResearchEvidence','k10SemanticSearch'].every(name => worker.includes('async function '+name)), 'all research data and evidence retrieval handlers must be defined');

check(worker.includes('if(rank.length)return {query,search_mode:"dense_embedding_cosine"') && worker.includes('search_mode:"lexical_fallback"'), 'dense search must fall back when no evidence embeddings exist');

check(schema.includes('CREATE TABLE IF NOT EXISTS validation_predictions') && migration6.includes('CREATE TABLE IF NOT EXISTS validation_predictions'), "schema must persist blinded sentence-level model predictions");
check(worker.includes('/api/research/validation/predict-model') && worker.includes('async function k10PredictValidationSample'), "validation must support blinded sentence-level inference");
check(worker.includes('sentence_sha256') && worker.includes("task_name='validation_sentence_classifier'"), "model evaluation must match exact sentence hashes and dedicated classifier versions");
check(!worker.includes('prediction_count>0&&o.score>=threshold'), "model evaluation must not treat sparse evidence discovery as exhaustive sentence classification");

check(worker.includes("krippendorff_alpha_nominal") && worker.includes("AND adjudicated=0"), "inter-rater reliability must exclude adjudications and report nominal Krippendorff alpha");
check(worker.includes("new Intl.Segmenter") && worker.includes("paragraph-aware-sentence-v2") && worker.includes("paragraphTags"), "document extraction must preserve paragraph-aware segmentation provenance");
const segmentStart = worker.indexOf("function k10SegmentDocument(");
const segmentEnd = worker.indexOf("\nfunction k10ParseJson", segmentStart);
if (segmentStart >= 0 && segmentEnd > segmentStart) {
  try {
    const segmentDocument = new Function(worker.slice(segmentStart, segmentEnd) + "; return k10SegmentDocument;")();
    const sample = "ITEM 1. BUSINESS\n\nWe monitor supplier lead times, e.g. 3.5 days. We update forecasts rapidly.\nWe can redirect capacity across facilities.\n\nITEM 1A. RISK FACTORS\n\nA disruption may delay inbound materials.";
    const parsed = segmentDocument(sample);
    const units = parsed.chunks.flatMap((chunk) => chunk.units);
    check(parsed.paragraphs === 2, "segmenter must preserve paragraph-like source blocks");
    check(units.length === 4, "segmenter must not split common abbreviations or decimal numbers");
    check(units.some((unit) => unit.text.includes("e.g. 3.5 days")), "segmenter must preserve e.g. and decimal expressions");
    check(new Set(units.map((unit) => unit.paragraph_id)).size === 2, "sentence ids must retain parent block identifiers");
    check(!units.some((unit) => unit.text.includes("ITEM 1.")), "item headings must be section metadata, not evidence sentences");
  } catch (error) { failures.push("paragraph-aware segmenter test: " + error.message); }
} else { failures.push("paragraph-aware segmenter function not found for tests"); }

const sampleStart = worker.indexOf("async function k10ValidationSample(env,b){");
const sampleEnd = worker.indexOf("\nasync function k10PredictValidationSample", sampleStart);
if (segmentStart >= 0 && segmentEnd > segmentStart && sampleStart >= 0 && sampleEnd > sampleStart) {
  try {
    const sampleFunction = new Function(worker.slice(segmentStart, segmentEnd) + "\n" + worker.slice(sampleStart, sampleEnd) + "; return k10ValidationSample;")();
    const source = "ITEM 1. BUSINESS\n\nWe monitor supplier delivery performance and identify emerging risks in the global supply chain. We adjust sourcing plans when demand changes.\n\nOur distribution network provides access to multiple regional warehouses and transport providers. We can reallocate capacity quickly when disruption occurs.\n\nITEM 1A. RISK FACTORS\n\nSupplier interruptions may delay production and increase costs. We review alternate suppliers and forecast material needs.";
    const mock = { DB: { prepare(sql) { return { bind() { return this; }, async first() { if (sql.includes("FROM filings f JOIN companies")) return { accession_number: "0001104659-26-138268", form_type: "10-K", report_date: "2026-11-01", filing_date: "2026-12-17", company_name: "Deere & Co", ticker: "DE" }; if (sql.includes("FROM dictionary_registry")) return { dictionary_version: "sca-alertness-v1", dimension: "Alertness", seed_terms_json: '["monitor"]', expanded_terms_json: '["access"]' }; return null; }, async all() { return { results: [{ text_content: source }] }; } }; } } };
    const randomA = await sampleFunction(mock, { accessionNumber: "0001104659-26-138268", dimension: "Alertness", limit: 3, seed: "test-seed" });
    const randomB = await sampleFunction(mock, { accessionNumber: "0001104659-26-138268", dimension: "Alertness", limit: 3, seed: "test-seed" });
    const hybrid = await sampleFunction(mock, { accessionNumber: "0001104659-26-138268", dimension: "Alertness", dictionaryVersion: "sca-alertness-v1", limit: 4, seed: "test-seed" });
    check(randomA.sample_size === 3 && randomA.sentences.map(x => x.sentence_id).join("|") === randomB.sentences.map(x => x.sentence_id).join("|"), "sentence sampling must be deterministic for a fixed seed");
    check(hybrid.candidate_sample_size === 2 && hybrid.noncandidate_sample_size === 2 && hybrid.sentences.some(x => x.stratum === "dictionary_candidate") && hybrid.sentences.some(x => x.stratum === "random_non_candidate"), "dictionary sampling must include both candidate and random non-candidate strata");
  } catch (error) { failures.push("reproducible sampling test: " + error.message); }
} else { failures.push("validation sampling function not found for tests"); }

const agreementStart = worker.indexOf("async function k10InterRaterAgreement(env){");
const agreementEnd = worker.indexOf("\nfunction k10Cosine", agreementStart);
if (agreementStart >= 0 && agreementEnd > agreementStart) {
  try {
    const agreementFunction = new Function(worker.slice(agreementStart, agreementEnd) + "; return k10InterRaterAgreement;")();
    const rows = [
      { accession_number: "a", unit_id: "s1", dimension: "Alertness", annotator_id: "r1", label: "present" },
      { accession_number: "a", unit_id: "s1", dimension: "Alertness", annotator_id: "r2", label: "present" },
      { accession_number: "a", unit_id: "s2", dimension: "Alertness", annotator_id: "r1", label: "present" },
      { accession_number: "a", unit_id: "s2", dimension: "Alertness", annotator_id: "r2", label: "absent_in_text" }
    ];
    const result = await agreementFunction({ DB: { prepare() { return { async all() { return { results: rows }; } }; } } });
    check(result.pairwise.length === 1 && result.pairwise[0].cohens_kappa === 0, "pairwise Cohen kappa must match the nominal example");
    check(result.krippendorff_alpha_nominal.value === 0 && result.krippendorff_alpha_nominal.multiply_rated_units === 2, "nominal Krippendorff alpha must match the multi-rater example");
  } catch (error) { failures.push("inter-rater reliability test: " + error.message); }
}

check(schema.includes("sample_split TEXT NOT NULL DEFAULT 'unassigned'") && migration7.includes("ALTER TABLE validation_annotations ADD COLUMN sample_split"), "validation annotations must carry a preassigned development/holdout split");
check(worker.includes("sample_split='holdout'") && worker.includes("sample_split=?"), "model validation must be holdout-only and dictionary evaluation split-aware");
check(worker.includes("adjudication requires two independent annotators and a separate adjudicator id"), "gold adjudication must require independent annotations first");
check(schema.includes("idx_annotation_unique_rater") && migration8.includes("CREATE UNIQUE INDEX IF NOT EXISTS idx_annotation_unique_rater") && worker.includes("all filings from the same company must remain in one sample split"), "validation must prevent rater duplicates and company-level split leakage");
check(schema.includes("sampling_design_json TEXT NOT NULL DEFAULT") && migration9.includes("ALTER TABLE validation_annotations ADD COLUMN sampling_seed"), "annotations must retain reproducible sampling provenance");
check(schema.includes("CREATE TABLE IF NOT EXISTS industry_enrichment_jobs") && migration10.includes("CREATE TABLE IF NOT EXISTS industry_enrichment_jobs"), "SIC enrichment must use a persistent retry queue");
check(schema.includes("CREATE TABLE IF NOT EXISTS filing_versions") && migration11.includes("LAG(accession_number)") && worker.includes("k10RefreshFilingVersions"), "10-K and 10-K/A filing version lineage must be explicit, backfilled and maintained");
check(worker.includes("fv.version_number") && worker.includes("fv.supersedes_accession") && research.includes("supersedes"), "filing archive must expose amendment sequence and superseded accession");
check(worker.includes("k10EnrichIndustryBatch(env, 20)") && worker.includes("/api/industry/enrich/retry-failed"), "scheduled SIC enrichment must be bounded and support failed-job recovery");
check(worker.includes('skipped:"active_analysis_job"') && worker.includes("active_jobs:Number(active.n)") && worker.includes("attempt_count<max_attempts AND (status='queued'"), "analysis queue must limit concurrency and atomically claim jobs");
check(worker.includes('controller.cron === "*/5 * * * *"') && worker.includes("scheduled_analysis_queue") && production.triggers?.crons?.includes("*/5 * * * *"), "analysis queue must have its own five-minute schedule separate from industry enrichment");
check(worker.includes("k10_scheduled_analysis_queue") && worker.includes("k10_scheduled_industry_refresh_failed") && worker.includes("console.log(JSON.stringify"), "scheduled processing and failures must emit structured operational logs");
check(worker.includes("STRICT SINGLE-PURPOSE MODULE COMPLETION") && worker.includes("k10MissingModuleIds") && worker.includes("assessment_status:\"unassessed\"") && worker.includes("review_incomplete") && worker.includes("chunks_with_unassessed_modules"), "full-text analysis must retain explicit incomplete coverage and never turn omitted assessments into negative evidence");

const missingHelperStart = worker.indexOf("function k10AssessmentList(");
const missingHelperEnd = worker.indexOf("\nasync function k10Analyze", missingHelperStart);
if (missingHelperStart >= 0 && missingHelperEnd > missingHelperStart) {
  try {
    const missingIds = new Function(worker.slice(missingHelperStart, missingHelperEnd) + "; return {missing:k10MissingModuleIds,list:k10AssessmentList};")();
    const requested = [{ id: "finance", name: "Finance" }, { id: "procurement", name: "Supply Chain Structure & Procurement" }, { id: "risk", name: "Risk" }];
    const singular = missingIds.list({ assessment: { module_id: "procurement", module_name: "Supply Chain Structure & Procurement" } }, requested);
    check(singular.length === 1 && singular[0].module_id === "procurement", "parser must normalize a singular assessment response");
    const keyed = missingIds.list({ finance: { relevant: false }, procurement: { relevant: true }, risk: { relevant: false } }, requested);
    check(keyed.length === 3 && keyed.every((item, index) => item.module_id === ["finance","procurement","risk"][index]), "parser must normalize module-keyed JSON responses");
    const missing = missingIds.missing({ assessments: [{ module_id: "finance" }, { module_id: "wrong-id", module_name: "Supply Chain Structure & Procurement" }, { module_id: "risk" }] }, requested);
    check(missing.length === 0, "missing-module detector must resolve exact module-name fallback");
    const trulyMissing = missingIds.missing({ assessments: [{ module_id: "finance" }, { module_id: "risk" }] }, requested);
    check(trulyMissing.length === 1 && trulyMissing[0] === "procurement", "missing-module detector must isolate omitted modules exactly");
  } catch (error) { failures.push("missing-module detection test: " + error.message); }
} else { failures.push("missing-module detector not found for tests"); }

if (failures.length) {
  console.error("k10 validation failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("k10 validation passed: workspace syntax, SEC-wide industry universe, SIC enrichment, Worker configs, D1 bindings, and schema checks.");
}
