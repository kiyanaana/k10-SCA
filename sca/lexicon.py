import numpy as np
from gensim.models import Word2Vec
from .config import SEEDS, OBJECTS, CONTEXT_SEED, CONTEXT_EXTRA, SETTINGS

def train(sent_tokens, S=SETTINGS, seed=1):
    """CBOW (sg=0), window 5, as in Wu / Mikolov et al. 2013. Single worker + fixed seed = reproducible."""
    return Word2Vec(sent_tokens, sg=0, vector_size=S["vector_size"], window=S["w2v_window"],
                    min_count=S["min_count"], epochs=S["epochs"], workers=1, seed=seed)

def expand(model, seeds, thr, cap):
    """Cosine similarity of every word to the centroid of the seed vectors (Wu: single seed, >0.3)."""
    kv = model.wv
    ok = [s for s in seeds if s in kv]
    if not ok: return [], ok
    c = np.mean([kv[s] / np.linalg.norm(kv[s]) for s in ok], axis=0)
    words = kv.similar_by_vector(c, topn=cap + len(ok))
    cand = [(w, float(sim)) for w, sim in words if sim >= thr and w not in seeds]
    return cand[:cap], ok

def build(model, S=SETTINGS, accept_threshold=None):
    """Returns lexicons + a candidate table for human review. accept_threshold: auto-accept embedding
    words above this similarity (None = seeds only; review candidates, then add accepted ones to config)."""
    lex, rows = {}, []
    for d, seeds in SEEDS.items():
        cand, ok = expand(model, seeds, S["sim_threshold"], S["max_expand"])
        acc = [w for w, s in cand if accept_threshold is not None and s >= accept_threshold]
        lex[d] = set(seeds) | set(acc)
        lex["_obj_" + d] = set(OBJECTS[d])
        rows += [(d, w, round(s, 3), w in acc) for w, s in cand]
    cand, _ = expand(model, CONTEXT_SEED, S["sim_threshold"], 250)   # Wu's SupplyChainWords
    lex["_context"] = set(CONTEXT_SEED) | {w for w, _ in cand} | set(CONTEXT_EXTRA)
    rows += [("_context", w, round(s, 3), True) for w, s in cand]
    return lex, rows
