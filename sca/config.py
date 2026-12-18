"""Seed words and settings. EDIT THIS FILE: seeds are derived from Gligor (2013) definitions and
survey items (Appendix 4.A) and adapted to retail 10-K language. They are a starting point,
not a validated dictionary -- review the candidate CSV the pipeline writes."""

DIMENSIONS = ["alertness", "accessibility", "decisiveness", "swiftness", "flexibility"]
COGNITIVE = ["alertness", "accessibility", "decisiveness"]   # Gligor: information processing
PHYSICAL = ["swiftness", "flexibility"]                      # Gligor: physical response

DEFINITIONS = {  # Gligor (2013), Ch. 2
    "alertness": "ability to quickly detect changes, opportunities and threats",
    "accessibility": "ability to access relevant data",
    "decisiveness": "ability to make decisions resolutely",
    "swiftness": "ability to implement decisions quickly",
    "flexibility": "ability to modify the range of tactics and operations to the extent needed",
}


import os
# ---- CORE seeds: your literature-review list (Gligor 2013; Gligor et al. 2013; Altay 2018; Chan 2016;
# Mogaka & Njururi 2024; Jindal 2021), with inflections added because text is NOT lemmatised (Wu).
# Left out on purpose: "range", "volume", "mix" (too generic in retail text: "wide range of products"),
# and adaptability/resilience/responsiveness (the review says keep them separate from agility -> SEEDS_EXT).
SEEDS_CORE = {
    "alertness": ["detect", "detects", "detected", "detecting", "detection", "sense", "senses", "sensing",
                  "identify", "identifies", "identified", "identifying", "scan", "scans", "scanning",
                  "anticipate", "anticipates", "anticipating", "monitor", "monitors",
                  "monitored", "monitoring"],
    "accessibility": ["access", "accessed", "accessing", "accessible", "accessibility", "collect", "collects",
                      "collected", "collecting", "share", "shares", "shared", "sharing", "visibility"],
    "decisiveness": ["decide", "decides", "decided", "deciding", "decision", "decisions", "decisive",
                     "decisively", "commit", "commits", "committed", "committing", "resolve", "resolved",
                     "resolute"],
    "swiftness": ["speed", "speeds", "quick", "quickly", "quickness", "velocity", "rapid", "rapidly",
                  "rapidity", "swift", "swiftly", "fast", "faster", "expedite", "expedited"],
    "flexibility": ["modify", "modified", "modifying", "modification", "adjust", "adjusts",
                    "adjusting", "reconfigure", "reconfigured", "reconfiguring",
                    "flexible", "flexibility", "flexibly"],
}
# Time-to-market / response time are two-word items -> handled by joining into single tokens in text.py
BIGRAMS = {("time", "to", "market"): "timetomarket", ("response", "time"): "responsetime",
           ("lead", "time"): "leadtime", ("lead", "times"): "leadtimes", ("real", "time"): "realtime"}
CORE_EXTRA_ACTION = {"swiftness": ["timetomarket", "responsetime", "leadtime", "leadtimes"]}
SEEDS_MODE = os.environ.get("SCA_SEEDS", "core")      # core = literature seeds | full = core + my earlier guesses

# Each dimension = ACTION terms (what Gligor's items say the firm can do) x OBJECT terms (what it does it
# to). A hit needs one of each within `window` tokens -- Wu's joint bag-of-words logic, but with a
# dimension-specific partner instead of a generic "risk" lexicon. Single words only (unigram text).
SEEDS_EXT = {
    "alertness": ["detect", "sense", "monitor", "monitoring", "anticipate", "anticipated", "forecast",
                  "forecasting", "visibility", "track", "tracking", "spot", "scan"],
    "accessibility": ["data", "analytics", "visibility", "sharing", "shared", "transparency",
                      "integrated", "integration", "communicate", "communication", "collaborate", "collaboration"],
    "decisiveness": ["decisive", "decisively", "decided", "committed", "resolved", "prioritize",
                     "prioritized", "prioritizing", "acted", "empowered", "swift"],
    "swiftness": ["quickly", "rapidly", "swiftly", "promptly", "speed", "faster", "accelerate", "accelerated",
                  "accelerating", "expedite", "expedited", "shorten", "shorter", "fast"],
    "flexibility": ["flexible", "flexibility", "adjust", "adapt", "adapted", "adapting", "adaptable",
                    "pivot", "pivoted", "scalable", "scale", "reconfigure", "alternative", "alternatives",
                    "redeploy", "reroute", "diversify", "diversified"],
}
SEEDS_EXT = {d: v for d, v in SEEDS_EXT.items()}
SEEDS = {d: sorted(set(SEEDS_CORE[d]) | set(CORE_EXTRA_ACTION.get(d, [])) |
                   (set(SEEDS_EXT[d]) if SEEDS_MODE == "full" else set())) for d in SEEDS_CORE}
OBJECTS = {
    "alertness": ["demand", "supply", "customer", "customers", "consumer", "consumers", "market", "trends",
                  "disruption", "disruptions", "conditions", "inventory", "shortages", "delays", "threats",
                  "opportunities", "changes", "risks", "suppliers", "shipments"],
    "accessibility": ["suppliers", "supplier", "vendors", "vendor", "partners", "customers", "members", "sales",
                      "inventory", "demand", "pointofsale", "realtime", "real", "supply", "stores", "merchants"],
    "decisiveness": ["disruption", "disruptions", "changes", "conditions", "challenges", "respond", "response",
                     "opportunities", "threats", "shortages", "delays", "demand", "supply", "inventory",
                     "pandemic", "tariffs", "costs", "sourcing"],
    "swiftness": ["deliver", "delivery", "deliveries", "fulfill", "fulfillment", "fulfil", "ship", "shipping",
                  "respond", "response", "replenish", "replenishment", "restock", "launch", "turn", "turns",
                  "lead", "times", "transit", "inventory", "orders", "pickup", "demand", "changes", "market"],
    "flexibility": ["supply", "sourcing", "sources", "capacity", "fulfillment", "operations", "network",
                    "assortment", "inventory", "suppliers", "vendors", "supplier", "logistics", "distribution",
                    "delivery", "fleet", "labor", "staffing", "orders", "costs", "chain"],
}
# Sentences about these topics are dropped (they use agility words in non-supply-chain senses).
EXCLUDE = {"court", "courts", "supreme", "ruling", "earnings", "fifo", "identical", "comparable", "adjusted", "adjustments", "adjustment", "wage", "wages", "compensation", "401", "pension", "pensions", "retirement", "benefits", "tax",
           "taxes", "creditworthiness", "ratings", "lifo", "impairment", "goodwill", "amortization", "dividends",
           "shareholders", "stockholders", "audit", "sec", "esg", "diversity", "dei", "harassment", "union", "cybersecurity", "cyberattack", "cyberattacks", "cyber", "privacy",
           "laundering", "fraud", "gaap", "nongaap", "reconciliation", "eps", "plan", "plans", "pension",
           "leases", "lease", "derivative", "hedging", "securities", "litigation", "regulatory"}

NEGATORS = {"not", "no", "never", "cannot", "unable", "without", "lack", "lacking", "limited", "inability"}

SETTINGS = dict(
    window=10,            # Wu: ten-word distance
    neg_window=3,         # negator within 3 tokens before a dimension term cancels the hit
    sim_threshold=0.30,   # Wu: cosine > 0.3 to the seed (centroid of seeds here)
    max_expand=40,        # cap on embedding-added words per dimension (review them!)
    vector_size=100,      # Wu used 300 on 75,000 10-Ks; 300 needs a large corpus
    w2v_window=5, epochs=40, min_count=3,
    sections=("1", "1A", "7"),  # Business, Risk Factors, MD&A (skip financial-statement notes)
)

# Generic supply-chain lexicon (Wu's SupplyChainWords idea): seed "supplier" expanded by embedding.
# Reported as a covariate (share of supply-chain sentences); dimension hits do not require it.
CONTEXT_SEED = ["supplier"]
CONTEXT_EXTRA = ["supply", "suppliers", "vendors", "inventory", "demand", "customers", "stores",
                 "fulfillment", "delivery", "logistics", "distribution", "merchandise", "assortment",
                 "freight", "shipping", "sourcing", "network"]

# Broad action words ("identify") only count when paired with a narrow object (threat/opportunity/change) --
# otherwise "customers identify products" counts as alertness.
NARROW_OBJECTS = {"identify": {"opportunities", "threats", "changes", "risks", "trends", "disruptions", "shortages", "delays"}}
for _w in ("identifies", "identified", "identifying"): NARROW_OBJECTS[_w] = NARROW_OBJECTS["identify"]
