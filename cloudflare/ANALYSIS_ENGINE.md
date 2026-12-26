# K10 Supply Chain & Operations Intelligence

## Current implementation

K10 uses the Cloudflare Worker `k10-edgar` as a cloud-only SEC retrieval and analysis service. Filing HTML is retrieved from SEC EDGAR on demand, converted to text in Worker memory, analyzed, and discarded. The application does not persist complete filing documents.

## Full-text analysis pipeline

1. Resolve the company and selected 10-K filing through SEC submissions metadata.
2. Retrieve the primary filing document from SEC EDGAR.
3. Remove non-document executable markup and normalize line endings and whitespace while preserving extracted filing text.
4. Segment the complete normalized text into paragraph-aware chunks. Paragraph identifiers and section labels are retained for evidence traceability.
5. Send every chunk to Workers AI. There is no keyword, dictionary, or module-specific relevance filter before model review. The model receives all paragraphs and decides contextually which material is relevant to each requested module.
6. Each chunk review assesses every requested module and returns candidate evidence with an exact quote, paragraph identifier, section, evidence type, qualitative tone, uncertainty label, and confidence category.
7. The Worker validates every returned quote against the original source paragraph. Evidence that cannot be matched to the source text is discarded.
8. Aggregate the chunk-level assessments, then run module-level synthesis. Supply Chain Agility & Adaptability is assessed across Alertness, Accessibility, Decisiveness, Swiftness, and Flexibility.
9. Run a cross-module synthesis to describe observed relationships without treating co-occurrence as causality.
10. Retrieve SEC Company Facts XBRL data independently and calculate supported financial/operational metrics deterministically.
11. Render the six-module report with text-coverage diagnostics and traceable evidence.

If a text chunk cannot be analyzed after retry, the full-text analysis request fails rather than silently presenting an incomplete report as complete. This protects the completeness claim.

### Segmentation and coverage

- Maximum extracted filing text: 1,500,000 characters.
- Target chunk size: 26,000 characters.
- Paragraphs are assigned source identifiers; oversized paragraphs are split into traceable subsegments.
- Chunks are processed in batches with bounded concurrency.
- No keyword-based passage selection occurs before AI review.
- The report returns total characters, segmented paragraphs, total chunks, and successfully processed chunks.
- The model sees each chunk once; there is no claim that the entire 10-K is placed into one model context window.

### Evidence validation

Evidence quotes must be 20–900 characters and must match a contiguous span in the cited source paragraph after whitespace normalization. Each accepted evidence record retains its chunk ID, paragraph ID, section label, and qualitative descriptors. This is a source-integrity check, not a human validation of the model's interpretation.

## Six analytical modules and research foundation

The six-module taxonomy is a composite research architecture. It is not presented as an established or independently validated standard.

1. **Supply Chain Structure & Procurement** — supplier relationships/dependencies, supplier concentration, sourcing strategies, procurement risks, and geographic sourcing exposure. Core anchor: Smyth et al. (2024). Supporting work: Phengsuk et al. (2026).
2. **Inventory & Logistics** — inventory and replenishment, distribution networks, transportation/logistics, warehousing, delivery, and fulfillment. Core anchor: Smyth et al. (2024). Supporting work: Owusu-Berko (2025).
3. **Production & Operations** — production processes and capacity, manufacturing, resource allocation, utilization, efficiency, and disruptions. Core anchor: Smyth et al. (2024). Supporting work: Owusu-Berko (2025).
4. **Risk & Resilience** — supply disruption, supplier/geopolitical risk, continuity, and the capacity to withstand, adapt, and recover. Core anchor: Hosseini et al. (2019). Supporting work: Lang et al. (2026), Shekarabi et al. (2025), and Padovano & Ivanov (2025).
5. **Operational Performance** — cost efficiency, revenue, operating margin, working capital, cash conversion, asset productivity, and balanced performance. Core anchor: Dahinine et al. (2024). Supporting work: Akyüz & Erkan (2009), Piotrowicz et al. (2021), and Madanchi et al. (2026).
6. **Supply Chain Agility & Adaptability** — Alertness, Accessibility, Decisiveness, Swiftness, and Flexibility. Core anchor: Gligor et al. (2013). Supporting work: Patel & Sambasivan (2021), Sharifi & Zhang (1999, 2000, 2001), Yusuf et al. (1999), and Christopher (2000).

The broader architecture references supplied for the framework include Smyth et al. (2024), Rukh et al. (2024), Miah (2026), and Gomaa (2026). Integration and measurement cautions draw on Phengsuk et al. (2026), Padovano & Ivanov (2025), Madanchi et al. (2026), Shekarabi et al. (2025), Akyüz & Erkan (2009), Dahinine et al. (2024), and Piotrowicz et al. (2021).

The six modules are related analytical lenses, not independent causal systems. Cross-module observations are descriptive unless supported by a separate causal design.

## AI interpretation and measurement safeguards

- The model determines contextual relevance after receiving the complete text chunks.
- Model-generated relevance counts are estimates, not deterministic counts of ground-truth disclosures.
- Qualitative tone and uncertainty labels are interpretive annotations, not validated sentiment scales.
- No numeric agility or resilience score is generated by this release.
- No disclosure found in a filing does not prove that the capability or activity is absent.
- AI confidence is not a measure of truth.
- The six-module taxonomy is a research synthesis that requires empirical validation.
- Before academic use, build a manually labeled benchmark and report precision, recall, F1, inter-rater agreement, and robustness across sections and industries.

## SEC API

- `GET /api/analysis-framework` — returns the six-module taxonomy, references, dimensions, and full-text processing policy.
- `POST /api/analyze` — request body: `{"cik":"0000104169","accessionNumber":"0000104169-25-000021","ticker":"WMT","company":"Walmart Inc."}`.
- Existing `GET /api/filings` and `GET /api/filing/{cik}/{accession}` remain available.

All routes remain protected by the existing HTTP Basic Authentication.

## Deterministic XBRL metrics

Where SEC Company Facts contains suitable standard US-GAAP facts, K10 calculates:

- Revenue and revenue growth.
- Cost of revenue and operating income.
- Operating margin = operating income / revenue × 100.
- Working capital = current assets − current liabilities.
- Inventory turnover = annual cost of revenue / average inventory.
- DIO = average inventory / annual cost of revenue × 365.
- DSO = average accounts receivable / annual revenue × 365.
- DPO = average accounts payable / annual cost of revenue × 365.
- Cash conversion cycle = DIO + DSO − DPO.
- Asset turnover = annual revenue / average total assets.

Average-balance ratios require both current and prior fiscal year-end balances. Facts are limited to those filed on or before the analyzed filing date to avoid historical look-ahead bias. Where inputs are missing, metrics are unavailable rather than zero. Cost of revenue is used as a COGS proxy where needed and is disclosed in the metric notes.

## Data handling and release boundary

Filing text is retrieved and processed in Worker memory only. Complete filing documents and analysis chunks are not stored by the application. SEC Company Facts responses may be cached temporarily in the Worker isolate; that cache is ephemeral and is not a durable database.

This release remains an alpha research instrument. It is not a validated operational performance scorecard, predictive model, or complete operations data warehouse. Supplier master data, purchase orders, inventory transactions, shipments, production output, and ERP integrations are not implemented.
