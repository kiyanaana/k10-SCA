"""Stage 2 (recommended for the final paper): semantic sentence classification against prototype
sentences = Gligor's validated survey items, plus 10-K-register paraphrases.
encoder='st'    -> sentence-transformers (e.g. all-MiniLM-L6-v2, or a finance model like FinBERT-sbert);
                   needs internet for the model download -> run on your own machine.  NOT run in my sandbox.
encoder='tfidf' -> offline fallback (weak; only to test the plumbing)."""
import numpy as np
from .config import DIMENSIONS

PROTOTYPES = {
 "alertness": ["Our firm can promptly identify opportunities in its environment.",
               "My organization can rapidly sense threats in its environment.",
               "We can quickly detect changes in our environment.",
               "We monitor demand signals and market trends to anticipate changes in customer demand.",
               "We use real-time sales data to detect supply disruptions early."],
 "accessibility": ["We always receive the information we demand from our suppliers.",
                   "We always obtain the information we request from our customers.",
                   "We share real-time inventory and demand data with our suppliers and vendors.",
                   "Our systems give us end-to-end visibility into inventory across the supply chain."],
 "decisiveness": ["We can make definite decisions to address opportunities in our environment.",
                  "My organization can make firm decisions to respond to threats in its environment.",
                  "My company can make resolute decisions to deal with changes in its environment.",
                  "We acted decisively to respond to supply chain disruptions."],
 "swiftness": ["We can swiftly deal with threats in our environment.",
               "My firm can quickly respond to changes in the business environment.",
               "We can rapidly address opportunities in our environment.",
               "We quickly adjusted our inventory and fulfillment in response to changes in demand."],
 "flexibility": ["When needed, we can adjust our supply chain operations to the extent necessary to execute our decisions.",
                 "My firm can increase its short-term capacity as needed.",
                 "We can adjust the specification of orders as requested by our customers.",
                 "We shifted sourcing to alternative suppliers and flexibly rerouted shipments."],
}

def _encoder(kind, corpus):
    if kind == "st":
        from sentence_transformers import SentenceTransformer
        m = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
        return lambda x: m.encode(x, normalize_embeddings=True, show_progress_bar=False)
    from sklearn.feature_extraction.text import TfidfVectorizer
    v = TfidfVectorizer(stop_words="english", sublinear_tf=True).fit(corpus + sum(PROTOTYPES.values(), []))
    def enc(x):
        a = v.transform(x).toarray(); n = np.linalg.norm(a, axis=1, keepdims=True); return a / np.where(n == 0, 1, n)
    return enc

def classify(sentences, kind="tfidf", tau=None, topq=0.97):
    """Per-sentence max cosine to each dimension's prototypes. tau=None -> flag the top (1-topq) share
    per dimension (temporary; calibrate tau on your human-labelled sample)."""
    enc = _encoder(kind, sentences); S = enc(sentences)
    out = {}
    for d in DIMENSIONS:
        P = enc(PROTOTYPES[d]); out[d] = (S @ P.T).max(axis=1)
    thr = {d: (tau[d] if tau else float(np.quantile(out[d], topq))) for d in DIMENSIONS}
    return out, thr
