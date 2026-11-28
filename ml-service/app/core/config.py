import os
from pathlib import Path

# MODEL_DIR defaults to <repo>/artifacts
MODEL_DIR = Path(os.getenv("MODEL_DIR", Path(__file__).resolve().parents[3] / "artifacts"))
MODEL_VERSION = os.getenv("MODEL_VERSION", "1.0.0")
INTERNAL_API_KEY = os.getenv("ML_INTERNAL_KEY", "")  # optional shared secret with the Node backend
