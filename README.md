# Supply Chain Agility Index from 10-K filings

Dictionary-based text-analysis model that scores how much a company's 10-K talks about the five dimensions of
supply chain agility (Gligor, 2013): alertness, accessibility, decisiveness (cognitive), swiftness, flexibility
(physical). Method adapted from Wu (2022). **Live dashboard:** `docs/index.html`.

## Run (macOS / Linux / Windows)
```bash
python3 -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
python -m pip install -r requirements.txt
# put your saved filings in filings/  (e.g. kroger-2024-k-10.mhtml, homedepot-2025-k-10.mhtml)
python run_all.py            # --seeds full | --full  are optional
open docs/index.html         # macOS (Linux: xdg-open)
```
`run_all.py` converts filings -> runs the model -> writes `out/*.csv` -> rebuilds `docs/index.html`.
Filing names must start with `<firm>-<year>` (e.g. `kroger-2024-...`).

## Put it online (GitHub Pages)
1. Create a GitHub repo, then `git init && git add . && git commit -m "SCA model" && git remote add origin <url> && git push -u origin main`
2. Repo -> Settings -> Pages -> Source: *Deploy from a branch* -> branch `main`, folder `/docs`.
3. Your dashboard appears at `https://<user>.github.io/<repo>/`. (Netlify: drag the `docs` folder.)
Re-run `python run_all.py` after changing data or seeds, commit `docs/` and `out/`, push.

## Test your own report in the browser
Open `docs/index.html` and drop a 10-K (`.mhtml`, `.htm`, `.html` or `.txt`) on the "Test your own annual report" box. It is scored in your
browser with the same rules as the Python model (checked: identical results on four filings) and compared with the filings in the dashboard.
Nothing is uploaded, so it also works on GitHub Pages. PDFs are not supported.

## Files
`sca/config.py` seeds, objects, filters, settings (edit seeds here) | `sca/` text, lexicon, score, semantic stage 2 |
`run_pipeline.py` model only | `build_dashboard.py` + `dashboard_template.html` dashboard | `out/` results |
`out/validation_sample_to_label.csv` 150 sentences to hand-label (precision/recall).
Raw filings and converted text are git-ignored (large). SEC filings are public documents; check the repo
license you choose before publishing excerpts.

## Forecast (2027-2028)
`forecast.py` fits a linear trend per firm and metric on filing year and extrapolates two years with 80%/95% prediction intervals
(`out/forecast.csv`, dashed line + band on the dashboard). A hold-out backtest (fit on early years, predict the last two) is
shown on the dashboard: on this data the trend forecast is about as accurate as simply repeating the last value, so treat it as an
illustration of direction, not a prediction.

## Caveats
Seeds come from a literature review and are not validated. Decisiveness has too few matches for a dictionary method.
Compare change within a firm over time rather than levels across firms. 48 filings cannot train word embeddings
(Wu used ~75,000); candidates in `out/lexicon_candidates.csv` are for review only. Validate before publishing.
