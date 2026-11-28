"""Model-agnostic SHAP explanations computed in the model's preprocessed feature space."""
import numpy as np
import pandas as pd
import shap


def explain_row(bundle, df: pd.DataFrame, task: str, top_k: int = 5):
    """task: 'classification' (explains P(class 1)) or 'regression' (explains the log1p target)."""
    if bundle.background is None:
        return {"error": "No SHAP background data saved with this model."}
    prep, est = bundle.model[:-1], bundle.model[-1]
    names = list(prep.get_feature_names_out())
    dense = lambda X: X.toarray() if hasattr(X, "toarray") else np.asarray(X)
    Xb, Xr = dense(prep.transform(bundle.background)), dense(prep.transform(df))
    fn = (lambda X: est.predict_proba(X)[:, 1]) if task == "classification" else est.predict
    explainer = shap.Explainer(fn, shap.maskers.Independent(Xb, max_samples=100), algorithm="permutation")
    sv = explainer(Xr, max_evals=2 * Xr.shape[1] + 1)
    vals = np.asarray(sv.values)[0]
    order = np.argsort(-np.abs(vals))[:top_k]
    return {
        "base_value": float(np.asarray(sv.base_values).ravel()[0]),
        "top_factors": [
            {"feature": names[i].split("__", 1)[-1], "shap_value": float(vals[i]),
             "direction": "increases" if vals[i] > 0 else "decreases"}
            for i in order
        ],
        "note": "SHAP describes model behaviour, not causal effects.",
    }
