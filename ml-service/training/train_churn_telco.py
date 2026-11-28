"""IBM Telco churn benchmark. This is a TELECOM benchmark, not an e-commerce churn model.
The data is a static snapshot, so a stratified random split is used (no time axis exists).
"""
import argparse
from pathlib import Path

import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

from training.common import REPO, candidate_classifiers, clf_metrics, numeric_pre, save_bundle, write_report

NUM = ["SeniorCitizen", "tenure", "MonthlyCharges", "TotalCharges"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", default=str(REPO / "data/raw/telco/WA_Fn-UseC_-Telco-Customer-Churn.csv"))
    ap.add_argument("--seed", type=int, default=42)
    a = ap.parse_args()

    df = pd.read_csv(a.csv)
    df["TotalCharges"] = pd.to_numeric(df["TotalCharges"].replace(" ", pd.NA), errors="coerce")
    y = (df["Churn"].astype(str).str.strip().str.lower() == "yes").astype(int)
    X = df.drop(columns=["Churn", "customerID"], errors="ignore")
    cat = [c for c in X.columns if c not in NUM]

    X_tr, X_tmp, y_tr, y_tmp = train_test_split(X, y, test_size=0.4, stratify=y, random_state=a.seed)
    X_va, X_te, y_va, y_te = train_test_split(X_tmp, y_tmp, test_size=0.5, stratify=y_tmp, random_state=a.seed)

    results, fitted = {}, {}
    for name, clf in candidate_classifiers(a.seed).items():
        pipe = Pipeline([("prep", numeric_pre(NUM, cat)), ("clf", clf)]).fit(X_tr, y_tr)
        fitted[name] = pipe
        results[name] = {"validation": clf_metrics(y_va, pipe.predict_proba(X_va)[:, 1])}
        print(name, results[name]["validation"])

    best = max(results, key=lambda n: results[n]["validation"]["pr_auc"] or 0)
    final = Pipeline([("prep", numeric_pre(NUM, cat)), ("clf", candidate_classifiers(a.seed)[best])])
    final.fit(pd.concat([X_tr, X_va]), pd.concat([y_tr, y_va]))
    test = clf_metrics(y_te, final.predict_proba(X_te)[:, 1])
    results[best]["test_after_refit"] = test
    print("BEST:", best, "TEST:", test)

    schema = {
        "features": list(X.columns), "numeric": NUM, "categorical": cat,
        "categories": {c: sorted(X[c].dropna().astype(str).unique().tolist()) for c in cat},
    }
    meta = {"version": "1.0.0", "dataset": "IBM Telco Customer Churn", "algorithm": best,
            "selection_metric": "validation PR-AUC", "split": "stratified random 60/20/20 (static snapshot)",
            "test_metrics": test}
    save_bundle("churn", final, schema, meta, background=X_tr.sample(min(200, len(X_tr)), random_state=a.seed))
    write_report("churn_telco_model_comparison", {"selected": best, "results": results})


if __name__ == "__main__":
    main()
