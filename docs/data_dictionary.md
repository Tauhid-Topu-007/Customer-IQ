# Data dictionary (Olist customer snapshot)

All features are computed from orders purchased AND delivered before the snapshot cutoff. Only `order_status = delivered` orders count. Customers are identified by `customer_unique_id`.

| Feature | Definition |
|---|---|
| recency_days | Days from last purchase to the cutoff |
| frequency | Number of distinct delivered orders |
| monetary | Sum of item `price` in BRL (freight excluded) |
| avg_order_value | monetary / frequency |
| total_items | Items purchased |
| avg_review_score | Mean review score of known orders (may be missing; median-imputed) |
| avg_delivery_delay_days | Mean of (delivered - estimated delivery); positive = late |
| tenure_days | Days between first and last purchase |

Targets (from the `horizon` days after the cutoff): `purchased` (any delivered order), `future_revenue` (sum of price, BRL; the CLV model learns log1p of it).

Note: the repeat-purchase target is rare in Olist (a few percent of customers). Always compare against the base rate and the zero-revenue baseline.
