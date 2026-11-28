"""Repeat-purchase and future-revenue (CLV) models on Olist using temporal snapshots.

Train / validation / test snapshots are each `horizon` days apart. Features only use information known before
each snapshot's cutoff; targets come from the following `horizon` days. Models are selected on the validation
snapshot, refit on train+validation, and reported once on the (latest) test snapshot.
"""
import argparse

import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline

from preprocessing.olist import FEATURES, load_orders, three_snapshots
from training.common import (REPO, candidate_classifiers, candidate_regressors, clf_metrics, numeric_pre,
                             save_bundle, write_report)


def reg_metrics(y, pred):
    return {"mae": float(mean_absolute_error(y, pred)), "rmse": float(np.sqrt(mean_squared_error(y, pred))),
            "r2": float(r2_score(y, pred)), "mean_actual": float(np.mean(y)),
            "baseline_mae_predict_zero": float(mean_absolute_error(y, np.zeros_like(y)))}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data-dir", default=str(REPO / "data/raw/olist"))
    ap.add_argument("--horizon", type=int, default=120, help="prediction horizon in days")
    ap.add_argument("--seed", type=int, default=42)
    a = ap.parse_args()

    orders = load_orders(a.data_dir)
    snaps = three_snapshots(orders, a.horizon)
    for k, (c, df) in snaps.items():
        print(f"{k}: cutoff={c.date()} customers={len(df)} repeat-rate={df['purchased'].mean():.4f}")
    tr, va, te = (snaps[k][1] for k in ("train", "val", "test"))
    trva = pd.concat([tr, va])
    schema = {"features": FEATURES, "numeric": FEATURES}
    bg = tr[FEATURES].sample(min(200, len(tr)), random_state=a.seed)
    base_meta = {"version": "1.0.0", "dataset": "Olist Brazilian E-Commerce", "horizon_days": a.horizon,
                 "cutoffs": {k: str(v[0].date()) for k, v in snaps.items()},
                 "revenue_definition": "sum(price) of delivered orders, BRL, freight excluded"}

    # ---- purchase classification ----
    res = {}
    for n, clf in candidate_classifiers(a.seed).items():
        p = Pipeline([("prep", numeric_pre(FEATURES)), ("clf", clf)]).fit(tr[FEATURES], tr["purchased"])
        res[n] = {"validation": clf_metrics(va["purchased"], p.predict_proba(va[FEATURES])[:, 1])}
        print("purchase", n, res[n]["validation"])
    best = max(res, key=lambda n: res[n]["validation"]["pr_auc"] or 0)
    final = Pipeline([("prep", numeric_pre(FEATURES)), ("clf", candidate_classifiers(a.seed)[best])])
    final.fit(trva[FEATURES], trva["purchased"])
    test = clf_metrics(te["purchased"], final.predict_proba(te[FEATURES])[:, 1])
    res[best]["test_after_refit"] = test
    print("PURCHASE BEST", best, test)
    save_bundle("purchase", final, schema, {**base_meta, "algorithm": best, "test_metrics": test}, background=bg)
    write_report("purchase_model_comparison", {"selected": best, "results": res})

    # ---- CLV regression (target: log1p of future revenue) ----
    res = {}
    for n, reg in candidate_regressors(a.seed).items():
        p = Pipeline([("prep", numeric_pre(FEATURES)), ("reg", reg)]).fit(tr[FEATURES], np.log1p(tr["future_revenue"]))
        pred = np.expm1(p.predict(va[FEATURES])).clip(min=0)
        res[n] = {"validation": reg_metrics(va["future_revenue"], pred)}
        print("clv", n, res[n]["validation"])
    best = min(res, key=lambda n: res[n]["validation"]["mae"])
    final = Pipeline([("prep", numeric_pre(FEATURES)), ("reg", candidate_regressors(a.seed)[best])])
    final.fit(trva[FEATURES], np.log1p(trva["future_revenue"]))
    pred = np.expm1(final.predict(te[FEATURES])).clip(min=0)
    test = reg_metrics(te["future_revenue"], pred)
    res[best]["test_after_refit"] = test
    print("CLV BEST", best, test)
    save_bundle("clv", final, schema, {**base_meta, "algorithm": best, "test_metrics": test,
                                       "note": "Most Olist customers buy once; zero-heavy target. Compare with the zero baseline."},
                background=bg)
    write_report("clv_model_comparison", {"selected": best, "results": res})


if __name__ == "__main__":
    main()
