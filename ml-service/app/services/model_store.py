"""Loads trained artifacts from MODEL_DIR. Only load artifacts you trained yourself:
joblib/pickle files can execute code when loaded."""
import json
from functools import lru_cache
from typing import Any, Dict, Optional

import joblib

from app.core.config import MODEL_DIR

KINDS = ("churn", "segmentation", "clv", "purchase")


class ModelNotTrained(Exception):
    pass


class Bundle:
    def __init__(self, kind: str):
        d = MODEL_DIR / kind
        if not (d / "model.joblib").exists():
            raise ModelNotTrained(
                f"No trained '{kind}' model found in {d}. Run the training script (see README)."
            )
        self.kind = kind
        self.model = joblib.load(d / "model.joblib")
        self.schema: Dict[str, Any] = json.loads((d / "feature_schema.json").read_text())
        self.metadata: Dict[str, Any] = json.loads((d / "metadata.json").read_text())
        bg = d / "background.joblib"
        self.background = joblib.load(bg) if bg.exists() else None
        extra = d / "segment_rules.json"
        self.rules: Optional[Dict[str, Any]] = json.loads(extra.read_text()) if extra.exists() else None


@lru_cache(maxsize=8)
def get_bundle(kind: str) -> Bundle:
    return Bundle(kind)


def clear_cache() -> None:
    get_bundle.cache_clear()


def available() -> Dict[str, bool]:
    return {k: (MODEL_DIR / k / "model.joblib").exists() for k in KINDS}
