"""Linear-trend forecast (OLS on filing year) with prediction intervals + a hold-out backtest.
Forecast = extrapolation of an 8-point trend, NOT a validated prediction. The backtest shows how it compares with naive guesses."""
import numpy as np
from scipy import stats

def _fit(x, y):
    n = len(x); b, a = np.polyfit(x, y, 1); res = y - (a + b * x)
    s = np.sqrt((res ** 2).sum() / max(n - 2, 1)); sxx = ((x - x.mean()) ** 2).sum()
    def pred(xn, conf=0.8):
        se = s * np.sqrt(1 + 1 / n + (xn - x.mean()) ** 2 / sxx); t = stats.t.ppf(.5 + conf / 2, max(n - 2, 1))
        return a + b * xn, t * se
    return pred

def build(scores, metrics, nonneg, horizon=2, holdout=2):
    """scores: DataFrame(firm, filing_year, metrics...). Returns (forecast dict, backtest list)."""
    fc, errs = {}, {m: {"trend": [], "last": [], "mean": []} for m in metrics}
    ymax = int(scores.filing_year.max())
    for f, g in scores.groupby("firm"):
        g = g.sort_values("filing_year"); x = g.filing_year.values.astype(float); fc[f] = {}
        for m in metrics:
            y = g[m].values.astype(float); lo = 0 if m in nonneg else -np.inf
            pr = _fit(x, y); rows = {"pts": [], "b80": [], "b95": []}
            for k in range(1, horizon + 1):
                xn = ymax + k; yh, w80 = pr(xn, .8); _, w95 = pr(xn, .95)
                rows["pts"].append([xn, round(max(yh, lo), 3)])
                rows["b80"].append([xn, round(max(yh - w80, lo), 3), round(yh + w80, 3)])
                rows["b95"].append([xn, round(max(yh - w95, lo), 3), round(yh + w95, 3)])
            fc[f][m] = rows
            tr = x <= ymax - holdout                                   # backtest: fit on early years, predict the last `holdout`
            if tr.sum() >= 4 and (~tr).sum() == holdout:
                p = _fit(x[tr], y[tr])
                for xn, yt in zip(x[~tr], y[~tr]):
                    errs[m]["trend"].append(abs(max(p(xn)[0], lo) - yt)); errs[m]["last"].append(abs(y[tr][-1] - yt)); errs[m]["mean"].append(abs(y[tr].mean() - yt))
    bt = [dict(metric=m, **{k: round(float(np.mean(v)), 3) for k, v in e.items()}, n=len(e["trend"])) for m, e in errs.items() if e["trend"]]
    return fc, bt
