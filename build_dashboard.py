"""Builds docs/index.html (one self-contained file, no external requests) from out/*.csv."""
import argparse, json, os, sys
ap = argparse.ArgumentParser()
ap.add_argument("--out", default="out"); ap.add_argument("--seeds", default="core"); ap.add_argument("--dest", default="docs/index.html")
a = ap.parse_args(); os.environ["SCA_SEEDS"] = a.seeds
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here); os.chdir(here)
import pandas as pd, forecast
from sca import config as C, text as T
sc = pd.read_csv(f"{a.out}/sca_scores.csv").round(3)
m = pd.read_csv(f"{a.out}/matched_sentences.csv")
m[["firm", "year"]] = m["filing"].str.rsplit("-", n=1, expand=True)
metrics = ["SCA_index", "SCA_within_firm", "SCA_cognitive", "SCA_physical"] + C.DIMENSIONS
fc, bt = forecast.build(sc, metrics, set(C.DIMENSIONS))
pd.DataFrame([dict(firm=f, metric=mm, year=p[0], forecast=p[1], lo80=r["b80"][i][1], hi80=r["b80"][i][2], lo95=r["b95"][i][1], hi95=r["b95"][i][2]) for f, d in fc.items() for mm, r in d.items() for i, p in enumerate(r["pts"])]).to_csv(f"{a.out}/forecast.csv", index=False)
cfg = dict(exclude=sorted(C.EXCLUDE), negators=sorted(C.NEGATORS), stop=sorted(T.STOP), neg_window=C.SETTINGS['neg_window'],
           sections=list(C.SETTINGS['sections']), narrow={k: sorted(v) for k, v in C.NARROW_OBJECTS.items()},
           bigrams=[[list(k), v] for k, v in C.BIGRAMS.items()])
data = dict(cfg=cfg, fc=fc, bt=bt, dims=C.DIMENSIONS, cognitive=C.COGNITIVE, defs=C.DEFINITIONS, seeds=C.SEEDS, objects=C.OBJECTS,
            seeds_mode=a.seeds, window=C.SETTINGS["window"],
            scores=sc.to_dict("records"),
            sentences=[dict(f=r.firm, y=int(r.year), d=r.dimension, t=r.matched_terms, s=r.sentence) for r in m.itertuples()])
html = open("dashboard_template.html", encoding="utf-8").read().replace("__DATA__", json.dumps(data).replace("</", "<\\/"))
os.makedirs(os.path.dirname(a.dest), exist_ok=True)
open(a.dest, "w", encoding="utf-8").write(html); print(f"wrote {a.dest} ({len(html)/1024:.0f} KB)")
