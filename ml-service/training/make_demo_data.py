"""Generates SYNTHETIC demo data in the Olist and Telco schemas so you can exercise the pipeline without
downloading Kaggle data. Metrics on this data are meaningless - never report them."""
import argparse
from pathlib import Path

import numpy as np
import pandas as pd


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="data/demo")
    ap.add_argument("--customers", type=int, default=6000)
    a = ap.parse_args()
    rng = np.random.default_rng(0)
    out = Path(a.out)
    (out / "olist").mkdir(parents=True, exist_ok=True)
    (out / "telco").mkdir(parents=True, exist_ok=True)

    n = a.customers
    start, end = pd.Timestamp("2017-01-01"), pd.Timestamp("2018-08-20")
    span = (end - start).days
    rows = []
    for i in range(n):
        k = 1 + rng.poisson(0.12)
        t0 = rng.integers(0, span)
        for j in range(k):
            t = min(span - 1, t0 + (0 if j == 0 else int(rng.integers(20, 200))))
            rows.append((i, start + pd.Timedelta(days=int(t), hours=int(rng.integers(0, 24)))))
    o = pd.DataFrame(rows, columns=["u", "ts"]).reset_index(drop=True)
    o["order_id"] = [f"o{i}" for i in o.index]
    o["customer_id"] = [f"c{i}" for i in o.index]  # per-order id, like Olist
    est = o["ts"] + pd.to_timedelta(rng.integers(8, 25, len(o)), unit="D")
    delivered = o["ts"] + pd.to_timedelta(rng.integers(5, 30, len(o)), unit="D")
    pd.DataFrame({"customer_id": o["customer_id"], "customer_unique_id": [f"u{i}" for i in o["u"]]}) \
        .to_csv(out / "olist/olist_customers_dataset.csv", index=False)
    pd.DataFrame({"order_id": o["order_id"], "customer_id": o["customer_id"], "order_status": "delivered",
                  "order_purchase_timestamp": o["ts"], "order_delivered_customer_date": delivered,
                  "order_estimated_delivery_date": est}).to_csv(out / "olist/olist_orders_dataset.csv", index=False)
    m = rng.integers(1, 4, len(o))
    items = pd.DataFrame({"order_id": np.repeat(o["order_id"], m),
                          "price": np.round(rng.lognormal(4.3, 0.8, m.sum()), 2)})
    items.to_csv(out / "olist/olist_order_items_dataset.csv", index=False)
    pd.DataFrame({"order_id": o["order_id"], "review_score": rng.integers(1, 6, len(o))}) \
        .to_csv(out / "olist/olist_order_reviews_dataset.csv", index=False)

    t = 7043
    tenure = rng.integers(0, 73, t)
    monthly = np.round(rng.uniform(20, 115, t), 2)
    contract = rng.choice(["Month-to-month", "One year", "Two year"], t, p=[.55, .21, .24])
    logit = -0.5 - 0.04 * tenure + 0.015 * monthly + (contract == "Month-to-month") * 1.0
    churn = rng.random(t) < 1 / (1 + np.exp(-logit))
    pd.DataFrame({
        "customerID": [f"T{i}" for i in range(t)], "gender": rng.choice(["Male", "Female"], t),
        "SeniorCitizen": rng.integers(0, 2, t), "Partner": rng.choice(["Yes", "No"], t),
        "Dependents": rng.choice(["Yes", "No"], t), "tenure": tenure,
        "InternetService": rng.choice(["DSL", "Fiber optic", "No"], t), "Contract": contract,
        "PaymentMethod": rng.choice(["Electronic check", "Mailed check", "Bank transfer (automatic)",
                                     "Credit card (automatic)"], t),
        "MonthlyCharges": monthly, "TotalCharges": np.round(monthly * tenure, 2).astype(str),
        "Churn": np.where(churn, "Yes", "No"),
    }).to_csv(out / "telco/telco_demo.csv", index=False)
    print("Demo data written to", out)


if __name__ == "__main__":
    main()
