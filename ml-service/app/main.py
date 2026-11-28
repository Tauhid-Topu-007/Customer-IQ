from fastapi import Depends, FastAPI, Header, HTTPException

from app.api.routes import router
from app.core.config import INTERNAL_API_KEY, MODEL_VERSION
from app.services.model_store import available


def check_key(x_internal_key: str = Header(default="")):
    if INTERNAL_API_KEY and x_internal_key != INTERNAL_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid internal key")


app = FastAPI(title="CustomerIQ ML Service", version=MODEL_VERSION)


@app.get("/health")
def health():
    return {"status": "healthy", "models": available()}


app.include_router(router, prefix="/api/v1", dependencies=[Depends(check_key)])
