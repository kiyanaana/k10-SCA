import sys; sys.path.insert(0, "."); 
from sca import text, score, lexicon
from sca.config import SETTINGS
# Wu's own example sentence -> SCRisk must be > 0
t = text.tokens("We have experienced increased uncertainties in production from our Asia-based suppliers in the last quarter")
assert score.scr_risk(t, {"suppliers", "production"}, {"uncertainties"}) > 0
assert score.scr_risk(t, {"suppliers"}, {"uncertainties"}, window=1) == 0
lex = {d: set() for d in ["alertness","accessibility","decisiveness","swiftness","flexibility"]}
lex.update({"_obj_" + d: set() for d in list(lex)})
lex["swiftness"] = {"quickly"}; lex["_obj_swiftness"] = {"deliver"}
assert score.score_sentence(text.tokens("We can quickly deliver orders to stores"), lex) == {"swiftness": ["quickly"]}
assert score.score_sentence(text.tokens("We are not able to quickly deliver orders"), lex) == {}   # negation
print("tests ok")
