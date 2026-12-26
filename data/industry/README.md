# industry taxonomy reference data

## sec standard industrial classification

the sec's official sic code list is the source of record for company-level sic values and descriptions. the worker imports the live list from:

- https://www.sec.gov/search-filings/standard-industrial-classification-sic-code-list

the taxonomy is kept separate from gics. company sic values are retrieved from the sec submissions data for each cik. the 10 division grouping is used for filtering and display; it does not replace the detailed sic code.

## global industry classification standard (gics)

`gics_2023_reference.csv` is a third-party reproduction of the 2023 four-level hierarchy sourced from:

- https://github.com/skysaint/gics-data/blob/main/en/gics.csv

validated node counts at import: 11 sectors, 25 industry groups, 74 industries and 163 sub-industries (273 total).

**licensing and currency limitation:** gics is proprietary to msci and s&p dow jones indices. this file is included as a research-navigation/reference dataset, not as an official licensed distribution or proof of current 2026 taxonomy. before using it for commercial publication, client deliverables, or formal company assignments, verify the current taxonomy and usage rights with msci/s&p. no company-level gics assignments are inferred from sic.

## assignment policy

- sic: use the sic code published in the sec submissions record; retain the cik and retrieval provenance.
- gics: assign only from a separately sourced, authorized company-level gics record, retaining source and effective date.
- do not assume a one-to-one sic-to-gics mapping.
- unclassified and unavailable values remain explicitly unclassified; do not impute them from company names.
