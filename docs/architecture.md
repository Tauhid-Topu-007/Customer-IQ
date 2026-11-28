# Architecture

React (Vite) -> Node/Express API (JWT, RBAC, tenant scoping) -> MongoDB, and -> FastAPI ML service (joblib artifacts, SHAP).

- The browser only talks to the Node API. Node validates the token, scopes every query by `organizationId`, and calls the ML service over HTTP (optional shared secret `ML_INTERNAL_KEY`).
- The ML service loads artifacts from `artifacts/<kind>/` (`model.joblib`, `feature_schema.json`, `metadata.json`, optional `background.joblib`, `segment_rules.json`). It returns 503 for a model that has not been trained. Only load artifacts you trained yourself.
- Predictions are generic: `POST /predictions/:type` with `{ features | customerId, explain }`. Feature names are defined by each model's `feature_schema.json`, exposed to the UI through `GET /models/schemas`.
- SHAP uses a model-agnostic permutation explainer over the preprocessed features (about 1-3 s per row). It explains model behaviour, not causation.
