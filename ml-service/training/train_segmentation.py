"""RFM segmentation on Olist: rule-based named segments + a K-Means clustering for exploration."""
import argparse

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import calinski_harabasz_score, davies_bouldin_score, silhouette_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import FunctionTransformer, StandardScaler

from app.services.inference import rules_to_name
from preprocessing.olist import load_orders, snapshot
from training.common import REPO, save_bundle, write_report

RFM = ["recency_days", "frequency", "monetary"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data-dir", default=str(REPO / "data/raw/olist"))
    ap.add_argument("--seed", type=int, default=42)
    a = ap.parse_args()

    orders = load_orders(a.data_dir)
    ref = orders["purchase_ts"].max() + pd.Timedelta(days=1)  # documented reference date
    # use every delivered order up to the reference date for descriptive segmentation
    orders = orders.assign(delivered_ts=orders["delivered_ts"].fillna(ref - pd.Timedelta(days=1)))
    rfm = snapshot(orders, ref)[RFM].dropna()

    cuts = {"recency_cuts": rfm["recency_days"].quantile([.2, .4, .6, .8]).tolist(),
            "monetary_cuts": rfm["monetary"].quantile([.2, .4, .6, .8]).tolist()}
    fq = rfm["frequency"].quantile([.2, .4, .6, .8]).tolist()
    cuts["frequency_cuts"] = fq if fq[-1] > 1 else [1, 1, 2, 2]  # most Olist customers buy once -> fixed repeat-based cuts

    rules = {**cuts, "reference_date": str(ref.date())}
    R = 6 - (1 + (rfm["recency_days"].values[:, None] > np.array(cuts["recency_cuts"])).sum(1))
    F = 1 + (rfm["frequency"].values[:, None] > np.array(cuts["frequency_cuts"])).sum(1)
    M = 1 + (rfm["monetary"].values[:, None] > np.array(cuts["monetary_cuts"])).sum(1)
    rfm["segment"] = [rules_to_name(r, f, m) for r, f, m in zip(R, F, M)]

    sample = rfm[RFM].sample(min(10000, len(rfm)), random_state=a.seed)
    best_k, best_s, scores = None, -1, {}
    for k in range(3, 8):
        pipe = Pipeline([("log", FunctionTransformer(np.log1p)), ("sc", StandardScaler()),
                         ("km", KMeans(k, n_init=10, random_state=a.seed))]).fit(sample)
        Z = pipe[:-1].transform(sample)
        s = silhouette_score(Z, pipe[-1].labels_)
        scores[k] = {"silhouette": float(s), "davies_bouldin": float(davies_bouldin_score(Z, pipe[-1].labels_)),
                     "calinski_harabasz": float(calinski_harabasz_score(Z, pipe[-1].labels_))}
        if s > best_s:
            best_k, best_s = k, s
    final = Pipeline([("log", FunctionTransformer(np.log1p)), ("sc", StandardScaler()),
                      ("km", KMeans(best_k, n_init=10, random_state=a.seed))]).fit(rfm[RFM])
    rfm["cluster"] = final.predict(rfm[RFM])

    summary = (rfm.groupby("segment").agg(customers=("monetary", "size"), revenue=("monetary", "sum"),
               avg_recency=("recency_days", "mean"), avg_frequency=("frequency", "mean")).round(2)
               .reset_index().to_dict("records"))
    out = REPO / "data/processed"
    out.mkdir(parents=True, exist_ok=True)
    rfm.to_csv(out / "customer_rfm_features.csv")
    save_bundle("segmentation", final, {"features": RFM, "numeric": RFM},
                {"version": "1.0.0", "dataset": "Olist", "k": best_k, "silhouette": best_s},
                extra_json={"segment_rules.json": rules})
    write_report("segmentation", {"k_scores": scores, "chosen_k": best_k, "segments": summary, "rules": rules})


if __name__ == "__main__":
    main()
