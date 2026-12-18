"""python3 -I run_pipeline.py --txt txt --out out [--accept 0.55]
Input: one .txt per filing named <firm>-<year>.txt (see mh2txt.py for .mhtml -> txt)."""
import argparse, glob, os, re, csv, sys
if "--seeds" in sys.argv: os.environ["SCA_SEEDS"] = sys.argv[sys.argv.index("--seeds") + 1]   # must be set before sca.config is imported
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pandas as pd
from sca import text, lexicon, score
from sca.config import SETTINGS, DIMENSIONS

ap = argparse.ArgumentParser()
ap.add_argument("--txt", default="txt"); ap.add_argument("--out", default="out")
ap.add_argument("--accept", type=float, default=None, help="auto-accept embedding words with cosine >= this")
ap.add_argument("--seeds", default="core", choices=["core", "full"], help="core = literature seeds; full = core + extra guesses")
ap.add_argument("--full", action="store_true", help="use whole filing, not Items 1 and 7 only")
a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)

docs = {}
for p in sorted(glob.glob(f"{a.txt}/*.txt")):
    raw = open(p, encoding='utf-8').read(); name = os.path.basename(p)[:-4]
    docs[name] = text.sentences(raw if a.full else text.sections(raw, SETTINGS["sections"]))
    print(f"{name}: {len(docs[name])} sentences")

corpus = [text.tokens(s) for ss in docs.values() for s in ss]
model = lexicon.train(corpus)
lex, rows = lexicon.build(model, accept_threshold=a.accept)
pd.DataFrame(rows, columns=["dimension", "candidate", "cosine", "accepted"]).to_csv(f"{a.out}/lexicon_candidates.csv", index=False)
pd.DataFrame({d: pd.Series(sorted(w)) for d, w in lex.items()}).to_csv(f"{a.out}/lexicons_used.csv", index=False)

recs, audit_all = [], []
for name, ss in docs.items():
    firm, yr = name.rsplit("-", 1)
    r, au = score.score_doc(ss, lex); r.update(firm=firm, filing_year=int(yr)); recs.append(r)
    audit_all += [(name, *x) for x in au]
df = score.build_index(pd.DataFrame(recs))
cols = ["firm", "filing_year", "SCA_index", "SCA_within_firm", "SCA_cognitive", "SCA_physical"] + DIMENSIONS + \
       [f"{d}_sent_share" for d in DIMENSIONS] + ["n_words", "n_sents"]
df[cols].sort_values(["firm", "filing_year"]).to_csv(f"{a.out}/sca_scores.csv", index=False)
au = pd.DataFrame(audit_all, columns=["filing", "dimension", "matched_terms", "sentence"])
au.to_csv(f"{a.out}/matched_sentences.csv", index=False)
# stratified 150-sentence sample (30 per dimension) for human validation, with blank label column
samp = pd.concat([g.sample(min(30, len(g)), random_state=1) for _, g in au.groupby("dimension")])
samp.assign(human_label="").to_csv(f"{a.out}/validation_sample_to_label.csv", index=False)
print(df[cols[:11]].round(2).to_string(index=False))
