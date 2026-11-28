import pandas as pd

from preprocessing.olist import snapshot


def _orders():
    ts = pd.to_datetime(["2018-01-01", "2018-02-01", "2018-06-01", "2018-03-01"])
    return pd.DataFrame({
        "order_id": list("abcd"), "customer_unique_id": ["u1", "u1", "u1", "u2"],
        "purchase_ts": ts, "delivered_ts": ts + pd.Timedelta(days=7),
        "revenue": [100.0, 50.0, 70.0, 20.0], "n_items": [1, 1, 1, 1],
        "review_score": [5, 4, 3, 5], "delivery_delay_days": [-1.0, 0.0, 2.0, 1.0],
    })


def test_no_future_information_in_features():
    s = snapshot(_orders(), "2018-04-01", horizon_days=120)
    assert s.loc["u1", "frequency"] == 2          # the June order is in the future
    assert s.loc["u1", "monetary"] == 150.0
    assert s.loc["u1", "future_revenue"] == 70.0  # ...and becomes the target
    assert s.loc["u1", "purchased"] == 1
    assert s.loc["u2", "purchased"] == 0


def test_undelivered_at_cutoff_is_unknown():
    s = snapshot(_orders(), "2018-03-03", horizon_days=30)  # u2 ordered 03-01, delivered 03-08 -> unknown
    assert "u2" not in s.index
