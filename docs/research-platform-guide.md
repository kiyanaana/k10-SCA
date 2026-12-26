# k-10 research platform guide

## access

open the protected research workspace at `/research` on the k-10 worker. use the same dashboard authentication. the main dashboard links to the research workspace.

## research data center

1. search the sec company universe by company name, ticker, cik, or sic division.
2. select **sync 10-k history** for a company to index its sec 10-k and 10-k/a filing history. the sync keeps accession numbers and amendments as separate filing records.
3. use the filing archive filters to find a filing and inspect the original sec document link.
4. select **queue analysis** to create a processing job. extracted text is stored after processing, with a normalized-text sha-256 digest.

## intelligence dashboard

the dashboard compares company coverage across sic divisions and sic industry groups, shows analysis history, and ranks companies by indexed research coverage. the ranking is explicitly a coverage ranking, not a financial or agility-performance ranking.

## text analysis engine

the full-filing engine performs contextual evidence discovery over paragraph-aware, sentence-identified text. it retains a limited set of source-verified passages per chunk; it is not an exhaustive sentence classifier, and unreturned passages must not be treated as negative labels. it stores model/pipeline versions and evidence embeddings. semantic search uses dense embeddings when available and lexical fallback otherwise. a separate blinded classifier predicts exact human-annotated sentence × dimension units for model validation.

## supply chain agility laboratory

the laboratory presents alertness, accessibility, decisiveness, swiftness, and flexibility independently. evidence passages retain source sentence, parent block, section, accession, report date, evidence type, uncertainty, and model confidence annotation. comparisons are evidence comparisons, not validated numeric performance scores. a lack of detected disclosure is not evidence that the firm lacks the capability.

## research validation center

1. register dictionary versions by dimension. seed and expanded terms must be accompanied by an expansion method, source references, and inclusion/exclusion criteria.
2. draw a reproducible sentence sample from an archived filing. choose a dimension, optional dictionary version, and seed. dictionary sampling returns both dictionary candidates and random non-candidates; the sampling frame, stratum, and inclusion probabilities are retained.
3. assign every company to one split only: development, holdout, or pilot. the backend blocks cross-split reuse of a company. do not change the split after annotation begins.
4. annotate exact archived source sentences. the accession, sentence id, parent block id, and normalized sentence text must match the archived filing. use two independent annotators before creating a separate adjudicated gold label; the adjudicator must use a distinct id.
5. estimate inter-rater reliability on independent holdout annotations using pairwise cohens kappa and nominal krippendorff alpha. adjudicated labels are not counted as independent raters.
6. evaluate dictionary versions on development or holdout, explicitly selecting the split. model predictions are blinded and holdout-only; the classifier never receives gold labels. predictions match by exact sentence hash, accession, sentence id, dimension, and model version.
7. inspect class support, firm/filing counts, precision, recall, f1, specificity, accuracy, abstention and selective coverage. confidence thresholds are exploratory, not calibrated probabilities. sentence-level observations are clustered within firms, so company-cluster bootstrap is required before population inference.

## system administration

- sync company universe: refresh the sec company directory.
- import sic catalog: refresh the official sec sic reference catalog.
- enrich next batch: enrich company metadata with sic fields.
- processing queue: monitor queued, running, failed, and completed analyses.
- retry: requeue a failed analysis job.
- quality report: inspect missing classification, filing metadata, and processing coverage.
- audit log: inspect system and research actions.
- stale running jobs are eligible for recovery after 30 minutes; attempts and events are retained.

## research integrity rules

- do not infer gics assignments from sic codes.
- do not treat no detected passage as no capability.
- do not interpret raw sentence counts as comparable scores without normalization and coverage controls.
- do not report a model as validated until an adjudicated test set and performance results exist.
- preserve the exact filing accession, source url, sentence id, dictionary version, model version, and analysis framework for each result.

## sic enrichment operations

sec sic enrichment is now tracked in a persistent per-company queue. scheduled batches are bounded to 20 companies, run with four concurrent lookups, and record attempt count, last error, lock time, and next retry time. transient failures use exponential backoff up to five attempts; companies with no reported sic are marked `no_sic` rather than retried indefinitely. administrators can requeue failed or exhausted lookups from the system administration page. this queue is separate from the 10-k analysis queue.

## production observability

production Worker logs are enabled at 100% head sampling for operational events, with traces enabled at 1% sampling to keep routine tracing overhead bounded. use structured event records and error severity for diagnosis; never log credentials, authorization headers, or filing text contents.

## scheduled processing cadence

- the analysis queue is checked every five minutes and atomically claims at most one full-filing job per scheduled invocation. concurrent invocations cannot claim the same job.
- the sec company universe and official sic enrichment are refreshed on the separate fifteen-minute schedule. sic enrichment is bounded to 20 lookups per run with four concurrent sec requests and persistent retry state.
- the cron pipeline writes distinct audit events for analysis processing and industry refresh. paused pilot jobs are resumed only after a validated analysis-engine release.

- filing version lineage: original 10-k and subsequent 10-k/a accessions are retained separately, ordered within the same company/reporting period, with amendment and supersession metadata.

- the text-analysis engine uses Workers AI JSON mode, disables GLM-4.7-Flash reasoning for compact structured extraction, and normalizes singular/plural assessment envelopes. model version: `k10-sec-alpha-11-json-mode-no-thinking`.

- structured response parser supports array, singular assessment, and module-keyed JSON envelopes from Workers AI.
