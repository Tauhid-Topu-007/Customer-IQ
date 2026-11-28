from typing import Any, Dict
from pydantic import BaseModel, Field


class PredictRequest(BaseModel):
    features: Dict[str, Any] = Field(..., description="Feature name -> value; must match the model's feature_schema.json")
    explain: bool = False
    top_k: int = Field(5, ge=1, le=20)
