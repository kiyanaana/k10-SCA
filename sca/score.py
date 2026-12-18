import bisect
from .config import DIMENSIONS, COGNITIVE, PHYSICAL, NEGATORS, SETTINGS, EXCLUDE, NARROW_OBJECTS
from .text import tokens

def _near(pos_list, i, w):
    k = bisect.bisect_left(pos_list, i - w)
    return k < len(pos_list) and pos_list[k] <= i + w

def scr_risk(doc_tokens, sc_words, risk_words, window=10):
    """Wu (2022) Eq.(1): supply-chain words within `window` tokens of a risk word / total words."""
    rp = [i for i, t in enumerate(doc_tokens) if t in risk_words]
    hits = sum(1 for i, t in enumerate(doc_tokens) if t in sc_words and _near(rp, i, window))
    return hits / max(len(doc_tokens), 1)

def score_sentence(toks, lex, S=SETTINGS):
    """A dimension fires when an ACTION term has an OBJECT term within `window` tokens and is not
    negated by a negator in the preceding `neg_window` tokens. Excluded-topic sentences are skipped."""
    out = {}
    if EXCLUDE & set(toks): return out
    for d in DIMENSIONS:
        obj = [i for i, t in enumerate(toks) if t in lex["_obj_" + d]]
        if not obj: continue
        for i, t in enumerate(toks):
            ok_obj = NARROW_OBJECTS.get(t)
            objs = obj if ok_obj is None else [j for j in obj if toks[j] in ok_obj]
            if t in lex[d] and any(j != i and abs(j - i) <= S["window"] for j in objs[bisect.bisect_left(objs, i - S["window"]):bisect.bisect_right(objs, i + S["window"])]):
                if any(x in NEGATORS for x in toks[max(0, i - S["neg_window"]):i]): continue
                out.setdefault(d, []).append(t)
    return out

def score_doc(sents, lex, S=SETTINGS):
    """Returns per-dimension intensity (matched terms per 1,000 words, Wu-style length scaling),
    sentence hit-share, and the matched sentences for audit."""
    n_words, cnt, sh, audit = 0, {d: 0 for d in DIMENSIONS}, {d: 0 for d in DIMENSIONS}, []
    for s in sents:
        tk = tokens(s); n_words += len(tk)
        h = score_sentence(tk, lex, S)
        for d, ts in h.items():
            cnt[d] += len(ts); sh[d] += 1
            audit.append((d, ", ".join(ts), s))
    row = {f"{d}": 1000 * cnt[d] / max(n_words, 1) for d in DIMENSIONS}
    row.update({f"{d}_sent_share": sh[d] / max(len(sents), 1) for d in DIMENSIONS})
    row["n_words"], row["n_sents"] = n_words, len(sents)
    return row, audit

def build_index(df):
    """SCA index = mean of dimension z-scores (Gligor treats the 5 dimensions as formative -> equal
    weights is the neutral default). Also cognitive / physical sub-indices."""
    z = df[DIMENSIONS].apply(lambda c: (c - c.mean()) / (c.std(ddof=0) or 1))
    for d in DIMENSIONS: df[f"z_{d}"] = z[d]
    df["SCA_index"] = z.mean(axis=1)
    df["SCA_within_firm"] = df.groupby("firm")["SCA_index"].transform(lambda x: (x - x.mean()) / (x.std(ddof=0) or 1))
    df["SCA_cognitive"] = z[COGNITIVE].mean(axis=1)
    df["SCA_physical"] = z[PHYSICAL].mean(axis=1)
    return df
