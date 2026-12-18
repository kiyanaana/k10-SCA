import re
STOP = set("""a about above after again against all am an and any are as at be because been before being below between both
but by could did do does doing down during each few for from further had has have having he her here hers herself him himself
his how i if in into is it its itself just me more most my myself nor of off on once only or other our ours ourselves out over
own same she should so some such than that the their theirs them themselves then there these they this those through to too
under until up very was we were what when where which while who whom why will with would you your yours yourself yourselves
also may might must shall can us""".split())   # NB: negators deliberately kept (see config.NEGATORS)
# Replace with the Loughran-McDonald stop list (https://sraf.nd.edu/) to match Wu exactly.

def sections(raw, keep=("1", "7")):
    """Keep the longest segment of each wanted 10-K Item (the longest skips the table of contents)."""
    heads = [(m.start(), m.group(1).upper()) for m in
             re.finditer(r"(?im)^\s*item\s+(\d{1,2}[AB]?)\s*[\.\:\-—–]", raw)]
    if not heads: return raw
    best = {}
    for i, (pos, item) in enumerate(heads):
        end = heads[i + 1][0] if i + 1 < len(heads) else len(raw)
        if item in keep and (item not in best or end - pos > best[item][1] - best[item][0]):
            best[item] = (pos, end)
    if not best: return raw
    return "\n".join(raw[a:b] for a, b in sorted(best.values()))

def sentences(raw):
    t = re.sub(r"\s+", " ", raw.replace("\ufffd", "'"))
    out = []
    for s in re.split(r"(?<=[\.\!\?])\s+(?=[A-Z“\"(])", t):
        w = s.split()
        if not (6 <= len(w) <= 120): continue
        if sum(c.isdigit() for c in s) / max(len(s), 1) > 0.15: continue   # table debris
        out.append(s)
    return out

def tokens(s):
    """Wu Appendix A: lowercase, drop punctuation and numbers, drop stop words, no lemmatising."""
    s = re.sub(r"[-–—/]", " ", s.lower())
    s = re.sub(r"[^a-z\s]", " ", s)
    ws = s.split()
    from .config import BIGRAMS                      # join multi-word seeds (time to market, response time ...)
    out, i = [], 0
    while i < len(ws):
        for k in (3, 2):
            if tuple(ws[i:i + k]) in BIGRAMS:
                out.append(BIGRAMS[tuple(ws[i:i + k])]); i += k; break
        else:
            if ws[i] not in STOP and len(ws[i]) > 1: out.append(ws[i])
            i += 1
    return out
