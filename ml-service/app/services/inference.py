import numpy as np
import pandas as pd

from app.services.model_store import Bundle


class FeatureError(ValueError):
    pass


def to_frame(bundle: Bundle, features: dict) -> pd.DataFrame:
    cols = bundle.schema["features"]
    missing = [c for c in cols if c not in features]
    if missing:
        raise FeatureError(f"Missing features: {missing}")
    df = pd.DataFrame([{c: features[c] for c in cols}], columns=cols)
    for c in bundle.schema.get("numeric", []):
        df[c] = pd.to_numeric(df[c], errors="coerce")
    return df


def risk_level(p: float, thresholds=(0.33, 0.66)) -> str:
    return "high" if p >= thresholds[1] else "medium" if p >= thresholds[0] else "low"


def predict_probability(bundle: Bundle, features: dict) -> dict:
    df = to_frame(bundle, features)
    p = float(bundle.model.predict_proba(df)[0, 1])
    return {"probability": p, "risk_level": risk_level(p)}


def predict_clv(bundle: Bundle, features: dict) -> dict:
    df = to_frame(bundle, features)
    pred = float(np.expm1(bundle.model.predict(df)[0]))  # model is trained on log1p(revenue)
    return {"predicted_future_revenue": max(pred, 0.0), "currency": "BRL",
            "horizon_days": bundle.metadata.get("horizon_days")}


def rules_to_name(R: int, F: int, M: int) -> str:
    if R >= 4 and F >= 4 and M >= 4:
        return "Champions"
    if R >= 3 and F >= 3:
        return "Loyal Customers"
    if R >= 4 and F <= 2:
        return "New Customers"
    if R >= 3 and F <= 3:
        return "Potential Loyalists"
    if R <= 2 and F >= 3:
        return "At Risk"
    return "Hibernating"


def segment(bundle: Bundle, features: dict) -> dict:
    rules = bundle.rules
    df = to_frame(bundle, features)
    r, f, m = (float(df.iloc[0][c]) for c in ("recency_days", "frequency", "monetary"))

    def score(v, cuts, reverse=False):
        s = 1 + sum(v > c for c in cuts)
        return 6 - s if reverse else s

    R = score(r, rules["recency_cuts"], reverse=True)
    F = score(f, rules["frequency_cuts"])
    M = score(m, rules["monetary_cuts"])
    cluster = int(bundle.model.predict(df)[0])
    return {"segment": rules_to_name(R, F, M), "rfm_scores": {"R": R, "F": F, "M": M}, "cluster": cluster}
