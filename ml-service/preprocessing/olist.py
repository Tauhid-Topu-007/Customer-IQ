"""Olist loading and temporal customer snapshots.

Conventions (document any change in docs/data_dictionary.md):
- Only orders with status 'delivered' count as purchases.
- Customers are identified by customer_unique_id (NOT customer_id).
- Revenue = sum(price) of order items, in BRL. Freight is excluded.
- A snapshot at `cutoff` only uses information known before the cutoff:
  orders purchased AND delivered before it. Targets come from purchases in [cutoff, cutoff + horizon).
"""
from pathlib import Path

import numpy as np
import pandas as pd

FEATURES = [
    "recency_days", "frequency", "monetary", "avg_order_value",
    "total_items", "avg_review_score", "avg_delivery_delay_days", "tenure_days",
]


def load_orders(data_dir) -> pd.DataFrame:
    d = Path(data_dir)
    customers = pd.read_csv(d / "olist_customers_dataset.csv", usecols=["customer_id", "customer_unique_id"])
    orders = pd.read_csv(
        d / "olist_orders_dataset.csv",
        usecols=["order_id", "customer_id", "order_status", "order_purchase_timestamp",
                 "order_delivered_customer_date", "order_estimated_delivery_date"],
    )
    items = pd.read_csv(d / "olist_order_items_dataset.csv", usecols=["order_id", "price"])
    reviews = pd.read_csv(d / "olist_order_reviews_dataset.csv", usecols=["order_id", "review_score"])

    for c in ["order_purchase_timestamp", "order_delivered_customer_date", "order_estimated_delivery_date"]:
        orders[c] = pd.to_datetime(orders[c], errors="coerce")
    items["price"] = pd.to_numeric(items["price"], errors="coerce")

    orders = orders[orders["order_status"] == "delivered"].dropna(subset=["order_purchase_timestamp"])
    agg = items.groupby("order_id").agg(revenue=("price", "sum"), n_items=("price", "size")).reset_index()
    rev = reviews.groupby("order_id")["review_score"].mean().reset_index()

    df = (orders.merge(customers, on="customer_id", how="inner")
                .merge(agg, on="order_id", how="inner")
                .merge(rev, on="order_id", how="left"))
    df["delivery_delay_days"] = (
        df["order_delivered_customer_date"] - df["order_estimated_delivery_date"]
    ).dt.total_seconds() / 86400
    df = df.rename(columns={"order_purchase_timestamp": "purchase_ts", "order_delivered_customer_date": "delivered_ts"})
    return df[["order_id", "customer_unique_id", "purchase_ts", "delivered_ts", "revenue", "n_items",
               "review_score", "delivery_delay_days"]]


def snapshot(orders: pd.DataFrame, cutoff, horizon_days: int | None = None) -> pd.DataFrame:
    """Customer-level features at `cutoff`; adds targets when horizon_days is given."""
    cutoff = pd.Timestamp(cutoff)
    known = orders[(orders["purchase_ts"] < cutoff) & (orders["delivered_ts"] < cutoff)]
    g = known.groupby("customer_unique_id")
    feat = g.agg(
        last_ts=("purchase_ts", "max"), first_ts=("purchase_ts", "min"),
        frequency=("order_id", "nunique"), monetary=("revenue", "sum"),
        total_items=("n_items", "sum"), avg_review_score=("review_score", "mean"),
        avg_delivery_delay_days=("delivery_delay_days", "mean"),
    )
    feat["recency_days"] = (cutoff - feat["last_ts"]).dt.total_seconds() / 86400
    feat["tenure_days"] = (feat["last_ts"] - feat["first_ts"]).dt.total_seconds() / 86400
    feat["avg_order_value"] = feat["monetary"] / feat["frequency"]
    feat = feat.drop(columns=["last_ts", "first_ts"])

    if horizon_days is not None:
        end = cutoff + pd.Timedelta(days=horizon_days)
        fut = orders[(orders["purchase_ts"] >= cutoff) & (orders["purchase_ts"] < end)]
        fr = fut.groupby("customer_unique_id")["revenue"].sum()
        feat["future_revenue"] = fr.reindex(feat.index).fillna(0.0)
        feat["purchased"] = (feat["future_revenue"] > 0).astype(int)
    return feat[FEATURES + [c for c in ("future_revenue", "purchased") if c in feat]]


def three_snapshots(orders: pd.DataFrame, horizon_days: int):
    """Train / validation / test snapshots, each later than the previous one."""
    max_ts = orders["purchase_ts"].max()
    c_test = max_ts - pd.Timedelta(days=horizon_days)
    c_val = c_test - pd.Timedelta(days=horizon_days)
    c_train = c_val - pd.Timedelta(days=horizon_days)
    return {
        "train": (c_train, snapshot(orders, c_train, horizon_days)),
        "val": (c_val, snapshot(orders, c_val, horizon_days)),
        "test": (c_test, snapshot(orders, c_test, horizon_days)),
    }
