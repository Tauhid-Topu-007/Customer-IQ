"""Independent RFM experiment on UCI Online Retail (one UK retailer). Not merged with Olist.
Cleaning: drop rows without CustomerID, cancellations (InvoiceNo starting with 'C'), non-positive quantity/price.
"""
import argparse

import pandas as pd

from app.services.inference import rules_to_name
from training.common import REPO, write_report


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--xlsx", default=str(REPO / "data/raw/online_retail/Online Retail.xlsx"))
    a = ap.parse_args()
    df = pd.read_excel(a.xlsx)
    n0 = len(df)
    df = df.dropna(subset=["CustomerID"])
    df = df[~df["InvoiceNo"].astype(str).str.startswith("C")]
    df = df[(df["Quantity"] > 0) & (df["UnitPrice"] > 0)]
    df["revenue"] = df["Quantity"] * df["UnitPrice"]
    ref = df["InvoiceDate"].max() + pd.Timedelta(days=1)
    rfm = df.groupby("CustomerID").agg(
        recency_days=("InvoiceDate", lambda s: (ref - s.max()).days),
        frequency=("InvoiceNo", "nunique"), monetary=("revenue", "sum"))
    for col, rev in (("recency_days", True), ("frequency", False), ("monetary", False)):
        # rank first so ties do not break qcut; 5 = best
        s = pd.qcut(rfm[col].rank(method="first"), 5, labels=[1, 2, 3, 4, 5]).astype(int)
        rfm[col[0].upper()] = 6 - s if rev else s
    rfm["segment"] = [rules_to_name(r, f, m) for r, f, m in zip(rfm["R"], rfm["F"], rfm["M"])]
    out = REPO / "data/processed"
    out.mkdir(parents=True, exist_ok=True)
    rfm.to_csv(out / "online_retail_rfm.csv")
    summary = rfm.groupby("segment").agg(customers=("monetary", "size"), revenue=("monetary", "sum")).round(2)
    write_report("online_retail_rfm", {"rows_raw": n0, "rows_clean": len(df), "reference_date": str(ref.date()),
                                       "segments": summary.reset_index().to_dict("records")})
    print(summary)


if __name__ == "__main__":
    main()
