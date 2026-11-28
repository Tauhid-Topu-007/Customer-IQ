from fastapi import APIRouter, HTTPException

from app.schemas.predict import PredictRequest
from app.services import inference
from app.services.model_store import ModelNotTrained, available, get_bundle
from explainability.shap_utils import explain_row

router = APIRouter()


def _bundle(kind: str):
    try:
        return get_bundle(kind)
    except ModelNotTrained as e:
        raise HTTPException(status_code=503, detail=str(e))


def _run(kind: str, req: PredictRequest, fn, task):
    b = _bundle(kind)
    try:
        out = fn(b, req.features)
        if req.explain and task:
            out["explanation"] = explain_row(b, inference.to_frame(b, req.features), task, req.top_k)
    except inference.FeatureError as e:
        raise HTTPException(status_code=422, detail=str(e))
    out["model_version"] = b.metadata.get("version")
    return out


@router.post("/predict/churn")
def predict_churn(req: PredictRequest):
    return _run("churn", req, inference.predict_probability, "classification")


@router.post("/predict/purchase")
def predict_purchase(req: PredictRequest):
    return _run("purchase", req, inference.predict_probability, "classification")


@router.post("/predict/clv")
def predict_clv(req: PredictRequest):
    return _run("clv", req, inference.predict_clv, "regression")


@router.post("/segment")
def segment(req: PredictRequest):
    return _run("segmentation", req, inference.segment, None)


@router.post("/explain")
def explain(kind: str, req: PredictRequest):
    if kind not in ("churn", "purchase", "clv"):
        raise HTTPException(422, "kind must be churn, purchase or clv")
    b = _bundle(kind)
    task = "regression" if kind == "clv" else "classification"
    try:
        return explain_row(b, inference.to_frame(b, req.features), task, req.top_k)
    except inference.FeatureError as e:
        raise HTTPException(422, str(e))


@router.get("/models")
def models():
    out = {}
    for k, ok in available().items():
        if ok:
            b = get_bundle(k)
            out[k] = {"trained": True, "schema": b.schema, "metadata": b.metadata}
        else:
            out[k] = {"trained": False}
    return out
