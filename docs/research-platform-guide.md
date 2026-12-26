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

the engine segments extracted filing text into sentence ids, runs sentence-level evidence classification, checks model quotes against the source sentence, stores model/pipeline versions, and indexes evidence embeddings. semantic search uses dense embeddings when available and lexical fallback otherwise.

## supply chain agility laboratory

the laboratory presents the five dimensions independently. evidence passages retain source sentence, parent paragraph, section, accession, report date, evidence type, uncertainty, and model confidence annotation. comparisons are evidence comparisons, not validated numeric performance scores.

## research validation center

1. register dictionary versions by dimension. seed and expanded terms must be accompanied by an expansion method, source references, and inclusion/exclusion criteria.
2. annotate exact source sentences. use the adjudicated checkbox only after the label has completed the intended review/adjudication process.
3. use at least two annotator ids on overlapping accession × sentence × dimension units to estimate pairwise cohens kappa.
4. run the dictionary baseline against adjudicated labels.
5. run model evaluation after the corresponding filings have been analyzed with the registered model/pipeline version.
6. inspect the reported robustness and sensitivity outputs. confidence thresholds are exploratory, not calibrated probabilities.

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
