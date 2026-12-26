# k-10 research methodology

## research objective and construct

k-10 is designed to develop a reproducible, firm-year, text-based measure of supply chain agility from sec annual reports. the construct is **disclosure-based capability evidence**. it is not automatically equivalent to realized operational agility, supply chain performance, resilience, or financial performance.

the five-dimensional construct follows the firm-level conceptualization developed by gligor, holcomb, and stank (2013): alertness, accessibility, decisiveness, swiftness, and flexibility. the rand report rr-2774 summarizes the dimensions and adapts their operational definitions from christopher (2000) and gligor et al. (2013). the platform therefore keeps the five dimensions separate and does not calculate an aggregate agility score until a scoring rule is specified and validated.

| dimension | operational definition | candidate evidence |
|---|---|---|
| alertness | detecting changes, opportunities, and threats in the supply-chain environment | monitoring, detection, forecasting, anticipation, early warning |
| accessibility | accessing relevant information and resources needed to make an informed decision | information access, visibility, real-time data, information sharing |
| decisiveness | making resolute decisions using relevant information | decision-making, authorization, prioritization, sourcing and allocation decisions |
| swiftness | implementing decisions quickly | response time, lead-time reduction, rapid implementation, expedited sourcing |
| flexibility | modifying tactics and operations to implement a response | supplier substitution, capacity adjustment, rerouting, process reconfiguration |

the operational definitions are construct anchors, not a claim that the candidate words are valid indicators by themselves. the initial dictionaries are explicitly marked **draft**. they require contextual review and empirical validation.

## theoretical foundations

1. gligor, d. m., holcomb, m. c., & stank, t. p. (2013). a multidisciplinary approach to supply chain agility: conceptualization and scale development. *journal of business logistics, 34*(2), 94–108. https://doi.org/10.1111/jbl.12012
2. rand corporation (2020). *air force nonrated technical training: selected topics to improve efficiency*. rr-2774, part iii, chapter 10, “agility as an enabler to supply chain resilience,” pp. 41–42. https://www.rand.org/content/dam/rand/pubs/research_reports/RR2700/RR2774/RAND_RR2774.pdf#page=57
3. christopher, m. (2000). the agile supply chain: competing in volatile markets. *industrial marketing management, 29*(1), 37–44. https://doi.org/10.1016/S0019-8501(99)00110-8
4. sharifi, h., & zhang, z. (1999). a methodology for achieving agility in manufacturing organisations: an introduction. *international journal of production economics, 62*(1–2), 7–22. https://doi.org/10.1016/S0925-5273(98)00217-5

## textual measurement foundations

wu (2024) provides a relevant methodological precedent for seeded word embeddings and bag-of-words construction of firm-level supply-chain text measures. its construct is supply-chain risk exposure and its source is quarterly earnings-call discussion, not annual-report-based agility. k-10 adapts the text-measurement logic but does not transfer wu's construct or claim that the resulting measure is already validated.

loughran and mcdonald (2011) demonstrate why financial-domain dictionaries must be context-screened: ordinary-language dictionaries can misclassify common financial-report terms. gentzkow, kelly, and taddy (2019) provide the broader text-as-data framework for treating textual features as measured variables rather than self-validating outcomes. krippendorff (2018) informs the content-analysis and nominal reliability design, including the use of krippendorff's alpha when multiple raters or incomplete overlap are present.

references:
- wu, d. (2024). text-based measure of supply chain risk exposure. *management science, 70*(7), 4781–4801. https://doi.org/10.1287/mnsc.2023.4927
- loughran, t., & mcdonald, b. (2011). when is a liability not a liability? textual analysis, dictionaries, and 10-ks. *the journal of finance, 66*(1), 35–65. https://doi.org/10.1111/j.1540-6261.2010.01625.x
- gentzkow, m., kelly, b., & taddy, m. (2019). text as data. *journal of economic literature, 57*(3), 535–574. https://doi.org/10.1257/jel.20181020
- krippendorff, k. (2018). *content analysis: an introduction to its methodology* (4th ed.). sage.

## unit of analysis and data provenance

- unit of analysis: firm-year annual report.
- source: sec edgar 10-k and 10-k/a filings.
- company key: sec cik; ticker is a mutable display attribute, not the primary key.
- filing identity: accession number. amendments are retained as separate filing records; they must not silently overwrite the original 10-k.
- dates: filing date and report date are stored separately.
- original source: the sec filing url is retained.
- extracted text archive: normalized extracted text is stored in d1 chunks of 8,000 characters after a filing is processed. the sha-256 digest is calculated over the normalized extracted text, not the original html bytes. the original sec document remains the authoritative source.
- historical coverage: company filing history is synchronized on demand from the company row. a sync indexes up to 150 10-k/10-k/a records per company request. the initial company directory is not the same thing as a fully downloaded historical filing archive.

### industry classification

the primary operational classification is the sec standard industrial classification (sic) system. the sec sic reference catalog is represented by its ten divisions and official code list. sic is used for grouping and coverage controls; it is not a substitute for a firm's supply-chain structure.

the gics hierarchy is stored as a reference taxonomy only. no sic-to-gics mapping is inferred, and no company-level gics assignment is claimed without a licensed, authoritative company classification feed. the currently loaded gics hierarchy should be treated as a reference reproduction, not an authorized current gics dataset.

## text analysis pipeline

1. resolve the registrant and filing through the sec company and submissions data.
2. retrieve the primary filing document from the sec archive.
3. extract readable text from html; uploaded html and txt are supported separately.
4. normalize line endings and null characters, retain section labels, and segment text into sentences.
5. assign stable source identifiers: paragraph ids such as `p000001` and sentence ids such as `p000001-s001`.
6. send sentence-labeled chunks to the language model. the model must return a sentence id and a verbatim source quote for each evidence item.
7. verify that the quote is a substring of the identified source sentence before persistence.
8. persist model output, dimension assessments, evidence passages, model/pipeline version, and source metadata.
9. generate embeddings for persisted evidence passages using `@cf/baai/bge-small-en-v1.5`; semantic retrieval ranks by cosine similarity.
10. preserve the lexical fallback when embeddings are unavailable.

the current analysis chunk limit is 26,000 characters. paragraph identifiers are assigned to extracted text blocks, not asserted to be semantic paragraph units in the original filing html. paragraph-aware segmentation preserves blank-line-delimited text blocks, section headings and table-row boundaries. sentence boundaries use the runtime's english sentence segmenter with a deterministic regex fallback. table cells and inline lists can still create imperfect boundaries and are included in preprocessing error analysis. these cases require preprocessing tests before publication.

## measurement and interpretation policy

- evidence is stored at sentence level with parent paragraph id, sentence id, sentence index, source section, quote, dimension, evidence type, uncertainty, and model confidence annotation.
- the five dimensions are reported independently.
- evidence status means that the analysis pipeline found a relevant disclosure; it does not mean the firm has or lacks the underlying capability.
- no detected passage is **not** coded as absence of capability.
- raw evidence counts are not comparable across firms without controls for report length, filing coverage, industry, and disclosure practices.
- model confidence is not a calibrated probability.
- semantic similarity is a retrieval score, not a probability of relevance or construct validity.
- the model version is a composite of the provider model identifier and k-10 analysis pipeline version. the provider model identifier is an alias and does not pin immutable model weights.

## dictionary design and validation

each dictionary version records:
- dimension and version identifier;
- literature-derived seed terms;
- expanded candidate terms;
- expansion method;
- source references;
- inclusion and exclusion criteria;
- draft/evaluated status.

the initial five dictionaries are seed instruments, not validated vocabularies. the lexical baseline matches exact case-insensitive whole tokens or phrases against human-supplied source sentences. it records precision, recall, f1, specificity, accuracy, and term hit counts.

dictionary robustness and sensitivity outputs include:
- case-sensitive versus case-insensitive matching;
- seed-only versus full expanded dictionary;
- f1 change after vocabulary expansion;
- leave-one-term-out sensitivity.

lexical matching is context-blind. negation, semantic equivalents, polysemy, and long-distance context can produce errors. a dictionary hit is not sufficient evidence of a capability.

## human annotation and model validation

annotation labels:
- `present`: the sentence contains evidence of the dimension;
- `absent_in_text`: the sentence was reviewed and does not contain evidence of the dimension;
- `ambiguous`: the sentence cannot be classified reliably;
- `not_applicable`: the sentence is outside the dimension's scope.

only adjudicated `present` and `absent_in_text` annotations enter the primary dictionary and model metrics. the annotation record retains accession, sentence id, exact sentence text, optional paragraph context, dimension, annotator id, rationale, and adjudication status.

the validation classifier predicts each adjudicated sentence × dimension without seeing its gold label. predictions are matched using accession, sentence id, dimension, exact sentence sha-256, and model version. missing predictions are counted separately and excluded from the confusion matrix; conflicting gold labels are excluded.

reported metrics:
- precision = tp / (tp + fp)
- recall = tp / (tp + fn)
- f1 = 2 × precision × recall / (precision + recall)
- specificity = tn / (tn + fp)
- accuracy = (tp + tn) / n

model robustness and sensitivity outputs include:
- dimension-level performance breakdown;
- exploratory confidence-threshold sensitivity at 0, 0.25, 0.50, and 0.75.

the threshold analysis is exploratory because model confidence is not calibrated. inter-rater reliability reports pairwise cohens kappa and nominal krippendorff alpha over overlapping accession × sentence × dimension units. adjudicated labels are excluded from reliability estimation. alpha uses multiply-rated units and supports more than two annotators; if no units are independently double-coded, reliability is not estimable.

## robustness and publication-readiness protocol

before treating the text measure as a research variable, the study should complete:

1. a stratified human-annotated sample across sic divisions, firm sizes, years, and filing types;
2. independent double annotation and adjudication, with inter-rater agreement reported;
3. precision, recall, f1, specificity, and confusion matrices by dimension;
4. dictionary-only, model-only, and hybrid measurement comparisons;
5. document-length normalization and alternative denominator tests;
6. robustness to 10-k versus 10-k/a treatment, report section, year, and industry;
7. sensitivity to dictionary expansion, term removal, confidence thresholds, and model/prompt versions;
8. construct and criterion validity checks against external measures where defensible;
9. shock-based or event-based validation only when the shock definition, timing, and expected response mechanism are specified in advance;
10. a complete model, dictionary, framework, data, and code version record.

the platform can register benchmark protocols and persist robustness/sensitivity json. it does not claim that every possible robustness test is automatically computed. the automated evaluations currently cover the dictionary and sentence-evidence comparisons described above.

## known limitations at the initial build snapshot

- the live d1 database contains the company universe and indexed filing metadata, but no completed sec analyses or persisted evidence passages yet.
- filing text is archived when a filing is processed; the current indexed metadata set is not a complete full-text archive.
- there is no aggregate numeric supply-chain agility score.
- the initial dictionaries are draft candidates and have not been validated against a human-coded corpus.
- there is no inter-rater estimate until at least two annotators label overlapping sentences.
- sentence segmentation and html extraction require further error analysis.
- provider model aliases may change; the pipeline version is recorded, but immutable provider weights are not pinned.
- the gics hierarchy is reference-only and company assignments are not available.
- disclosure bias, reporting length, industry vocabulary, and missing filings may create systematic measurement error.

## current database snapshot

the production database was checked on 2026-12-26 at approximately 19:30 utc:
- 7,940 companies in the sec company universe;
- 955 companies have an sec sic assignment;
- 67 companies are explicitly marked as reporting no sic in their submissions;
- 6,918 companies remain not yet enriched;
- 908 indexed 10-k/10-k/a filing metadata records;
- five cross-division technical pilot jobs are queued for pipeline testing;
- 0 completed sec analyses and 0 persisted evidence passages at the time of this snapshot;
- 0 archived filing-text chunks;
- 5 draft dictionary versions and 1 methodology framework version.

these are dated operational counts, not a permanent system guarantee. the five pilot filings are technical smoke tests, not a representative sample or a model-validation set. the analysis queue is now scheduled independently every five minutes; sic enrichment remains on its separate fifteen-minute schedule. counts should be refreshed after the pilot completes.


## blinded sentence-level model validation

the full-filing analysis is a high-recall contextual evidence-discovery pass that retains a limited set of traceable passages per chunk. it is not an exhaustive sentence classifier, and its unreturned passages must not be treated as negative predictions. the validation center therefore has a separate, blinded sentence-level classifier. it predicts each unique adjudicated accession × sentence × dimension unit without receiving the human label. predictions are stored separately and matched to gold labels by exact sentence hash, accession, sentence id, dimension, and model version. conflicting adjudicated labels are excluded. ambiguous model outputs are abstentions; performance is reported with selective coverage. confidence-threshold sensitivity is exploratory until calibration is demonstrated.

### annotation protocol for the pilot

1. sample filings across sic divisions, firm size, and report years; sample at the filing level before selecting sentences.
2. create a dimension-specific sentence pool using the registered dictionary, then draw a reproducible stratified sample of dictionary-matched candidates and random non-candidates. record the dictionary version, seed, candidate-frame size, non-candidate-frame size, and selected counts for each stratum. if no dictionary version is supplied, use a reproducible simple random sample from the full eligible sentence frame.
3. two annotators independently label each sentence × dimension. do not show model predictions or dictionary hits to annotators.
4. use present only when the sentence contains contextual evidence of the specified capability; use absent_in_text when reviewed and not evidenced; use ambiguous when context is insufficient; use not_applicable only when the sentence is outside the construct.
5. adjudicate disagreements after independent labeling; preserve original labels and rationale. only adjudicated, non-conflicting present and absent_in_text units enter primary metrics.
6. split development and holdout sets by filing or company, never randomly by sentence, to prevent within-document leakage.
7. report class prevalence, confusion matrix, precision, recall, f1, specificity, accuracy, abstention rate, selective coverage, and dimension-level support. include confidence intervals and minimum sample-size rationale in the study protocol.
8. run dictionary baselines and model inference on the same held-out sentences; do not treat an unselected passage from the full-report evidence-discovery stage as a negative prediction.


## document segmentation version 2

html extraction inserts paragraph boundaries around block-level elements and line boundaries between table cells. the segmenter groups content into paragraph-like blocks, preserves item headings as section metadata rather than evidence text, and uses the english sentence segmenter where available. sentence identifiers are stable only within the exact normalized filing-text version; the archived text sha-256 is the document-level version key. annotations are accepted only when accession, sentence id, parent block id, and exact normalized sentence text match the archived text.


### inter-rater reliability

for two annotators with complete overlap, report pairwise cohens kappa. for multiple annotators or incomplete overlap, report krippendorff's alpha for nominal data. calculate reliability on independent pre-adjudication labels only; never include the adjudicated gold label as if it were an independent rater. report the number of multiply-rated units and the label distribution alongside the coefficient.


## development and holdout separation

every annotation is assigned before adjudication to one of three splits: development, holdout, or pilot. dictionary evaluation can select development or holdout; model validation uses holdout only. pilot and unassigned annotations never enter reported model metrics. the platform requires at least two independent, non-adjudicated annotators before a separate adjudicated gold label can be saved; the adjudicator must use a distinct annotator id. the backend prevents duplicate rater entries and prevents a company from appearing in more than one split. inter-rater reliability is calculated from independent pre-adjudication labels, not adjudicated labels. keep holdout filings or companies entirely separate from development filings or companies; do not split sentences randomly across the same report.

## construct-validity warning

the target variable is the presence and strength of disclosed textual evidence related to agility capabilities in a firm's annual report. it is not a direct observation of the firm's latent capability, realized response speed, or operating performance. reporting incentives, boilerplate, document length, industry-specific language, and selective disclosure can influence observed evidence. any eventual firm-year index must therefore specify its denominator, length normalization, aggregation rule, missingness treatment, and validation evidence before being interpreted as a capability measure.

## technical ingestion pilot cohort

the initial pipeline smoke cohort is a purposive cross-division sample of the latest indexed 2026 10-k for each selected sic division. the five filings are:
- division a, cal-maine foods (calm), report date 2026-05-30, accession 0001562762-26-000080.
- division d, deere & co (de), report date 2026-11-01, accession 0001104659-26-138268.
- division e, national fuel gas (nfg), report date 2026-09-30, accession 0000070145-26-000042.
- division f, applied industrial technologies (ait), report date 2026-06-30, accession 0000109563-26-000033.
- division g, flanigan's enterprises (bdl), report date 2026-10-03, accession 0001174947-26-001052.

this cohort tests sec retrieval, html extraction, paragraph-aware segmentation, evidence persistence, and dimension-level output across different filing contexts. it is not a representative industry sample, a model-validation set, or evidence that the five firms are more or less agile. results must be interpreted only as a technical pipeline pilot. all five filings have been placed in the persistent analysis queue.

## analysis engine release note

analysis engine version `k10-sec-alpha-8-missing-module-retry` retries an omitted module assessment using a reduced, explicit module list. a module that remains unassessed after retry is not silently assigned an empty result; the analysis fails visibly and follows the job retry policy. this is a completeness safeguard, not evidence of classifier accuracy.

## filing version lineage

10-k and 10-k/a filings are grouped by cik and reporting period. the version register records filing order, amendment status, the latest version, and the immediately superseded accession. this is a filing-history relationship, not an assumption that every amendment replaces every section of the original report. historical versions remain independently retrievable and analyzable; analyses must always point to the exact accession used.

## incomplete chunk coverage policy

if a chunk-module assessment remains absent after two targeted retries, the engine records that module/chunk pair as `unassessed` and continues the filing analysis. it is excluded from negative evidence. module and five-dimension outputs carry `review_incomplete` where applicable, and the result exposes assessed/unassessed chunk counts. this preserves usable positive evidence without falsely treating model omissions as `not_found`. model performance remains unvalidated until a blinded, adjudicated sentence-level test set is evaluated.

## model output configuration

the glm-4.7-flash engine is called in json mode with thinking disabled for chunk-level structured extraction. a production smoke test showed that reasoning mode can consume the token budget and return `content: null` with only a reasoning field, which is not a valid structured assessment. the parser accepts both plural `assessments` and singular `assessment` objects. this improves output reliability; it is not evidence of classifier validity.

## structured response normalization

inference smoke testing found that glm-4.7-flash may return a module-keyed json object rather than an `assessments` array, even when json mode is active. the parser now normalizes array, singular-object, and module-keyed response envelopes into the same internal assessment representation. the engine also accepts the model's `short_rationale` field as a rationale source. this is a response-format compatibility fix, not a change to the theoretical construct definitions.
