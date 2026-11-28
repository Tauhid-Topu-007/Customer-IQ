# CustomerIQ

Customer intelligence platform: segmentation, repeat-purchase and future-value prediction on Olist, a churn benchmark on IBM Telco, and SHAP explanations. React + Node/Express + MongoDB + FastAPI.

## What is in this ZIP

| Area | Status |
|---|---|
| ML service (FastAPI): churn, CLV, purchase, segment, SHAP | Implemented; exercised against synthetic data |
| Training scripts: Olist segmentation / purchase / CLV (temporal snapshots), Telco churn, Online Retail RFM | Implemented |
| Backend: JWT auth, roles, tenant scoping, customers, CSV datasets, predictions, analytics | Implemented; not run against a live MongoDB here (syntax and imports checked) |
| Frontend: login, overview, data upload, customers, segments, churn, future value, repeat purchase, models | Implemented; production build verified |
| Not built yet | LLM assistant, MLflow, uplift/campaign modeling, report export, marketing and campaign pages, XGBoost/CatBoost/SVM, DBSCAN/GMM/hierarchical clustering, BG/NBD, PCA plots, notebooks |

No real metrics are included. Train on the real datasets and read `reports/evaluation/*.json` and the Models page.
There is no Olist churn model: Olist has no churn label, and "will not buy again" is the repeat-purchase model viewed from the other side. Churn here is the Telco benchmark, which does not apply to e-commerce data.

## Quick start

Prerequisites: Node 20+, Python 3.10+, MongoDB.

```bash
# 1. ML service
cd ml-service
python -m venv venv && source venv/bin/activate      # Windows: .\venv\Scripts\Activate.ps1
pip install -r requirements.txt
export PYTHONPATH=.                                   # Windows PowerShell: $env:PYTHONPATH="."

# 2. Data: put files as described below, then train (writes to ../artifacts and ../reports/evaluation)
python training/train_segmentation.py
python training/train_purchase_clv.py --horizon 120
python training/train_churn_telco.py
uvicorn app.main:app --reload --port 8000            # docs: http://localhost:8000/docs

# 3. Backend
cd ../backend && cp .env.example .env                 # set a long random JWT_SECRET
npm install && npm run dev

# 4. Frontend
cd ../frontend && cp .env.example .env
npm install && npm run dev                            # http://localhost:5173
```

No Kaggle account yet? `python training/make_demo_data.py --out ../data/demo` creates SYNTHETIC files in the Olist/Telco layout; run the training scripts with `--data-dir ../data/demo/olist` and `--csv ../data/demo/telco/telco_demo.csv`. Metrics on that data mean nothing.

Docker for the backend, ML service and MongoDB: train first, then `JWT_SECRET=... docker compose up --build`.

## Data layout

```
data/raw/olist/            9 Olist CSVs (customers, orders, order_items, order_reviews are used)
data/raw/online_retail/    Online Retail.xlsx
data/raw/telco/            WA_Fn-UseC_-Telco-Customer-Churn.csv
```
Sources and licenses: `docs/dataset_sources.md` (Olist is CC BY-NC-SA 4.0, non-commercial). Never overwrite raw data.

## Using the app

1. Register (this creates your organization), then open **Data** and upload a CSV: a customer id column plus numeric columns named like the model inputs (`recency_days`, `frequency`, `monetary`, ...). Validate, then import.
2. **Segments** scores stored customers (needs `recency_days`, `frequency`, `monetary`).
3. **Churn risk / Future value / Repeat purchase** score one customer at a time with the factors behind the score. Inputs must match the model's feature names (shown on the form).

## Method notes

- Temporal leakage control: Olist features use only orders purchased and delivered before the cutoff; targets come from the following `--horizon` days. Train, validation and test snapshots are consecutive windows; models are selected on validation PR-AUC (MAE for CLV), refit on train+validation, and reported once on the latest window.
- Revenue = sum of item price in BRL, freight excluded (`docs/data_dictionary.md`).
- Segments: rule-based names from RFM quintile scores (Olist customers mostly buy once, so frequency cuts fall back to fixed repeat-based cuts), plus a K-Means clustering (k chosen by silhouette) for exploration.
- SHAP explains model behaviour, not causes. Whether a discount keeps a customer needs treatment/control data.
- Security: passwords hashed with bcrypt, JWT, role checks, every query scoped by organization, upload type/size limits, rate limiting. Before production add HTTPS, token refresh/revocation, audit logs and a data retention policy.

## Tests

```bash
cd ml-service && pytest        # leakage checks on the snapshot builder
cd backend && npm test
```
