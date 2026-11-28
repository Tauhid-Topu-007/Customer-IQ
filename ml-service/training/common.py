import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.metrics import average_precision_score, brier_score_loss, roc_auc_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

REPO = Path(__file__).resolve().parents[2]
ARTIFACTS = REPO / "artifacts"
REPORTS = REPO / "reports" / "evaluation"


def numeric_pre(num, cat=()):
    parts = [("num", Pipeline([("imp", SimpleImputer(strategy="median")), ("sc", StandardScaler())]), list(num))]
    if cat:
        parts.append(("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), list(cat)))
    return ColumnTransformer(parts, verbose_feature_names_out=True)


def candidate_classifiers(seed=42):
    from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
    from sklearn.linear_model import LogisticRegression
    models = {
        "LogisticRegression": LogisticRegression(max_iter=2000, class_weight="balanced"),
        "RandomForest": RandomForestClassifier(n_estimators=300, min_samples_leaf=5, class_weight="balanced_subsample",
                                               n_jobs=-1, random_state=seed),
        "HistGradientBoosting": HistGradientBoostingClassifier(learning_rate=0.05, max_iter=300, random_state=seed),
    }
    try:
        from lightgbm import LGBMClassifier
        models["LightGBM"] = LGBMClassifier(n_estimators=300, learning_rate=0.05, num_leaves=31, verbose=-1,
                                            random_state=seed)
    except ImportError:
        pass
    return models


def candidate_regressors(seed=42):
    from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor
    from sklearn.linear_model import Ridge
    models = {
        "Ridge": Ridge(alpha=1.0),
        "RandomForest": RandomForestRegressor(n_estimators=300, min_samples_leaf=5, n_jobs=-1, random_state=seed),
        "HistGradientBoosting": HistGradientBoostingRegressor(learning_rate=0.05, max_iter=300, random_state=seed),
    }
    try:
        from lightgbm import LGBMRegressor
        models["LightGBM"] = LGBMRegressor(n_estimators=300, learning_rate=0.05, verbose=-1, random_state=seed)
    except ImportError:
        pass
    return models


def clf_metrics(y, p, top_frac=0.1):
    y, p = np.asarray(y), np.asarray(p)
    k = max(1, int(len(y) * top_frac))
    top = np.argsort(-p)[:k]
    return {
        "n": int(len(y)), "positive_rate": float(y.mean()),
        "roc_auc": float(roc_auc_score(y, p)) if 0 < y.sum() < len(y) else None,
        "pr_auc": float(average_precision_score(y, p)) if y.sum() > 0 else None,
        "brier": float(brier_score_loss(y, p)),
        f"precision_at_top_{int(top_frac*100)}pct": float(y[top].mean()),
        f"recall_at_top_{int(top_frac*100)}pct": float(y[top].sum() / max(y.sum(), 1)),
    }


def save_bundle(kind, model, schema, metadata, background=None, extra_json=None):
    d = ARTIFACTS / kind
    d.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, d / "model.joblib")
    (d / "feature_schema.json").write_text(json.dumps(schema, indent=2))
    metadata = {**metadata, "kind": kind, "trained_at": datetime.now(timezone.utc).isoformat()}
    (d / "metadata.json").write_text(json.dumps(metadata, indent=2, default=str))
    if background is not None:
        joblib.dump(background, d / "background.joblib")
    for name, obj in (extra_json or {}).items():
        (d / name).write_text(json.dumps(obj, indent=2))
    print(f"Saved {kind} artifacts to {d}")


def write_report(name, payload):
    REPORTS.mkdir(parents=True, exist_ok=True)
    (REPORTS / f"{name}.json").write_text(json.dumps(payload, indent=2, default=str))
    print(f"Wrote report {REPORTS / (name + '.json')}")
