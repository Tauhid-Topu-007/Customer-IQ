# CustomerIQ

<p align="center">
  <strong>Turn customer data into clear, explainable business decisions.</strong>
</p>

<p align="center">
  An AI-powered customer intelligence platform for customer segmentation, repeat-purchase prediction, customer lifetime value estimation, and churn-risk benchmarking.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black" alt="React and Vite" />
  <img src="https://img.shields.io/badge/Backend-Node.js%20%7C%20Express-339933?logo=nodedotjs&logoColor=white" alt="Node and Express" />
  <img src="https://img.shields.io/badge/ML-FastAPI-009688?logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Database-MongoDB-47A248?logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Explainability-SHAP-orange" alt="SHAP" />
</p>

---

## Overview

**CustomerIQ** is a full-stack customer analytics and machine-learning application designed to help businesses understand customer behaviour and make more informed decisions. Users can upload customer datasets, explore customer records and segments, estimate future customer value, identify likely repeat purchasers, and inspect model explanations through a web dashboard.

The project combines a React frontend, a Node.js/Express API, MongoDB persistence, and a separate FastAPI machine-learning service. The ML service loads locally trained model artifacts and exposes prediction and explanation endpoints to the backend.

> **Important scope note:** Olist is used for e-commerce segmentation, repeat-purchase prediction, and customer lifetime value (CLV) experiments. It does not provide a direct churn label, so the churn model is trained and evaluated separately on the IBM Telco Customer Churn dataset. Telco churn predictions should not be interpreted as e-commerce churn predictions.

## Key capabilities

| Module | What it does | Current implementation |
|---|---|---|
| Customer data | Upload CSV datasets, validate records, and manage customer profiles | Implemented |
| Customer segmentation | RFM-based segment labels and K-Means exploration | Implemented |
| Repeat-purchase prediction | Estimate whether a customer will purchase again within a future horizon | Implemented |
| Customer lifetime value | Estimate future customer value over a defined horizon | Implemented |
| Churn benchmark | Estimate churn risk using the IBM Telco dataset | Implemented |
| Model explanations | Generate SHAP-based feature contribution explanations | Implemented |
| Dashboard and analytics | Overview, customers, segments, prediction modules, and model information | Implemented |
| Authentication and tenancy | JWT authentication, role checks, and organization-scoped data access | Implemented |

### Planned / not yet implemented

The following are not represented as completed features: an LLM assistant, MLflow experiment tracking, uplift or campaign-response modelling, report export, marketing/campaign pages, XGBoost/CatBoost/SVM model options, DBSCAN/GMM/hierarchical clustering, BG/NBD CLV modelling, PCA visualizations, and dedicated research notebooks.

## Machine-learning workflow

### 1. Customer segmentation

Customer transactions are transformed into **RFM features**:

- **Recency:** days since the customer's most recent purchase.
- **Frequency:** number of qualifying purchases/orders.
- **Monetary:** total qualifying item spend.

The application creates interpretable RFM score-based segment labels and also supports K-Means clustering for exploratory segmentation. Because many Olist customers purchase only once, frequency scoring uses a repeat-purchase-aware fallback rather than assuming evenly distributed frequency quintiles.

### 2. Repeat-purchase prediction

The Olist training pipeline builds customer snapshots at historical cut-off dates. Features are calculated using information available before each cut-off, while the target represents purchasing activity in the subsequent prediction horizon.

This is a forward-looking purchase-propensity task—not a churn-labelled Olist task.

### 3. Customer lifetime value (CLV)

The CLV pipeline estimates future customer value for a configurable horizon. Revenue is calculated from item price in Brazilian real (BRL); freight is excluded. The training workflow uses temporal snapshots to reduce leakage from future transactions.

### 4. Churn-risk benchmark

A separate churn classifier is trained using the IBM Telco Customer Churn dataset. This module demonstrates the churn workflow on a dataset with an explicit churn label. Its predictions are specific to the Telco feature space and should not be transferred to Olist customers.

### 5. Explainability

SHAP explanations provide feature-contribution information for individual predictions. The current service uses a model-agnostic permutation explainer over preprocessed features. Explanation latency is approximately 1–3 seconds per row, depending on the input and runtime.

**Interpretation caution:** SHAP describes how model inputs contribute to a model output; it does not establish causation. For example, it cannot prove that offering a discount will prevent a customer from leaving.

## Datasets

Download the datasets independently and place them in the expected directories. Do not merge the datasets into one training table.

| Dataset | Purpose | Source / license |
|---|---|---|
| Olist Brazilian E-Commerce | Segmentation, repeat-purchase prediction, CLV | [Kaggle](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce) · CC BY-NC-SA 4.0 (non-commercial, share-alike) |
| UCI Online Retail | Independent RFM and segmentation experiment | [UCI Machine Learning Repository](https://archive.ics.uci.edu/dataset/352/online+retail) · CC BY 4.0 |
| IBM Telco Customer Churn | Churn classification benchmark | [Kaggle](https://www.kaggle.com/datasets/blastchar/telco-customer-churn) · Check the dataset publisher's and Kaggle's current terms |

Expected data layout:

```text
data/
└── raw/
    ├── olist/
    │   ├── olist_customers_dataset.csv
    │   ├── olist_orders_dataset.csv
    │   ├── olist_order_items_dataset.csv
    │   └── olist_order_reviews_dataset.csv
    ├── online_retail/
    │   └── Online Retail.xlsx
    └── telco/
        └── WA_Fn-UseC_-Telco-Customer-Churn.csv
```

The Olist training workflow uses the customer, orders, order-items, and order-reviews tables. Refer to [dataset_sources.md](docs/dataset_sources.md) and [data_dictionary.md](docs/data_dictionary.md) for source details and field definitions.

Keep raw data unchanged. Record dataset download dates, versions, and checksums in `data/metadata/dataset_sources.json` when maintaining a reproducible experiment. Respect each dataset's license, especially the non-commercial restriction on Olist.

## System architecture

```mermaid
flowchart LR
    U[User] --> FE[React + Vite]
    FE --> API[Node.js / Express API]
    API --> AUTH[JWT / RBAC / Tenant Scoping]
    API <--> DB[(MongoDB)]
    API --> ML[FastAPI ML Service]
    ML --> MODELS[Trained Model Artifacts]
    ML --> SHAP[SHAP Explanations]
    ML --> API
    API --> FE
```

- **Frontend:** React application built with Vite. The browser communicates with the Node API rather than calling the ML service directly.
- **Backend:** Express API responsible for authentication, authorization, organization-scoped database access, dataset/customer operations, analytics, and prediction orchestration.
- **Database:** MongoDB stores application and customer data.
- **ML service:** FastAPI loads trained artifacts and performs segmentation, prediction, and explanation tasks.
- **Model artifacts:** Stored locally under `artifacts/<model-kind>/`. Each trained model directory can contain `model.joblib`, `feature_schema.json`, `metadata.json`, and optional supporting files.

The backend validates the user's token, scopes database queries by `organizationId`, and communicates with the ML service over HTTP. An optional `ML_INTERNAL_KEY` can protect internal ML-service requests. The ML service returns HTTP 503 when the requested model has not been trained and its artifacts are unavailable.

More details: [Architecture](docs/architecture.md) · [API documentation](docs/api_documentation.md).

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| ML API | Python, FastAPI, Uvicorn |
| Machine learning | scikit-learn, pandas, NumPy, joblib |
| Explainable AI | SHAP |
| Authentication | JWT, bcrypt, role-based access control |
| Deployment | Docker, Docker Compose |

## Repository structure

```text
Customer-IQ/
├── artifacts/              # Trained model artifact locations
│   ├── churn/
│   ├── clv/
│   ├── purchase/
│   └── segmentation/
├── backend/                # Express API, routes, models, middleware, tests
├── data/                   # Dataset storage (raw/external/interim/processed)
├── docs/                   # Architecture, API, datasets, data dictionary
├── frontend/               # React + Vite dashboard
├── ml-service/             # FastAPI application and ML training pipelines
├── notebooks/              # Notebook workspace
├── reports/                # Model evaluation output
├── docker-compose.yml
└── README.md
```

Generated datasets, trained artifacts, and evaluation reports may be empty until you download data and run the training workflows.

## Getting started

### Prerequisites

- Node.js 20 or newer
- Python 3.10 or newer
- MongoDB (local instance or accessible MongoDB URI)
- Git
- The datasets listed above, or synthetic demo data for a smoke test

### 1. Clone the repository

```bash
git clone https://github.com/Tauhid-Topu-007/Customer-IQ.git
cd Customer-IQ
```

### 2. Set up and train the ML service

Create a virtual environment:

```bash
cd ml-service
python -m venv venv
```

Activate it:

```bash
# Windows PowerShell
.\\venv\\Scripts\\Activate.ps1

# macOS / Linux
source venv/bin/activate
```

Install dependencies and configure the Python import path:

```bash
pip install -r requirements.txt

# Windows PowerShell
$env:PYTHONPATH = "."

# macOS / Linux
export PYTHONPATH=.
```

Place the source datasets in the directories described in the [Datasets](#datasets) section, then run the training scripts:

```bash
python training/train_segmentation.py
python training/train_purchase_clv.py --horizon 120
python training/train_churn_telco.py
```

The scripts write trained artifacts under the repository's `artifacts/` directory and evaluation JSON files under `reports/evaluation/`.

Start the ML API:

```bash
uvicorn app.main:app --reload --port 8000
```

Interactive API documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs).

### 3. Configure and start the backend

Open a second terminal:

```bash
cd backend
```

Create your local environment file:

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Update the values in `.env`, especially the MongoDB connection string and a strong, randomly generated `JWT_SECRET`. Configure the ML service URL and optional internal key to match your local setup.

Install dependencies and run the API:

```bash
npm install
npm run dev
```

### 4. Configure and start the frontend

Open another terminal:

```bash
cd frontend
```

Create the environment file and configure the backend API URL according to `frontend/.env.example`:

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Install dependencies and start Vite:

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Demo data

If you want to test the training pipeline before downloading the real datasets, generate synthetic data:

```bash
cd ml-service
python training/make_demo_data.py --out ../data/demo
```

Then run the applicable training scripts with the generated data paths:

```bash
python training/train_segmentation.py --data-dir ../data/demo/olist
python training/train_purchase_clv.py --data-dir ../data/demo/olist --horizon 120
python training/train_churn_telco.py --csv ../data/demo/telco/telco_demo.csv
```

Synthetic data is useful for checking the pipeline and application integration only. **Metrics obtained from synthetic data are not evidence of real-world model performance and must not be reported as such.**

## Using CustomerIQ

1. Start MongoDB, the ML service, the backend, and the frontend.
2. Register an account. Registration creates an organization for the account.
3. Open the **Data** area and upload a customer CSV file.
4. Validate and import the dataset. Include a customer identifier and the required feature columns for the selected model.
5. Open **Customers** to inspect imported customer records.
6. Use **Segments** with customer RFM fields such as `recency_days`, `frequency`, and `monetary`.
7. Use the **Churn Risk**, **Future Value**, and **Repeat Purchase** modules to score customers with the feature names required by the selected model.
8. Review the prediction factors and model information to understand the output.

The model feature schemas are exposed through `GET /models/schemas`; use the schema for the selected model rather than guessing feature names. Predictions can be requested with a feature payload or a stored customer identifier.

## Model evaluation and experiment discipline

No benchmark scores are hard-coded in this README. Train the models on the intended real datasets and inspect the generated files under `reports/evaluation/` and the Models page before making performance claims.

The Olist temporal workflow is designed to reduce look-ahead leakage:

1. Build customer features only from orders purchased and delivered before a historical cut-off.
2. Define the target using the subsequent prediction horizon.
3. Use consecutive train, validation, and test time windows.
4. Select models using validation PR-AUC for classification and MAE for CLV.
5. Refit on train plus validation data.
6. Evaluate once on the latest held-out time window.

For classification, consider precision, recall, F1, ROC-AUC, PR-AUC, and confusion matrices—especially when classes are imbalanced. For CLV, report MAE and other suitable regression metrics alongside clear currency and horizon definitions. For clustering, inspect silhouette score and whether the resulting segments are interpretable and actionable.

Avoid comparing scores across unrelated datasets as if they measured the same business task. Keep preprocessing and feature engineering inside the training pipeline, and do not use test data for model selection.

## API overview

The frontend communicates with the Express backend. The backend communicates with the FastAPI service.

| Endpoint / route | Purpose |
|---|---|
| `GET /models/schemas` | Retrieve model feature schemas for UI forms |
| `POST /predictions/:type` | Request a prediction using features or a customer ID |
| Backend auth routes | Registration and authentication |
| Backend customer routes | Customer records and customer operations |
| Backend dataset routes | Dataset upload, validation, and import |
| Backend analytics routes | Organization-scoped analytics |

Prediction requests support a payload containing `features` or `customerId`, with an optional `explain` flag. Consult [API documentation](docs/api_documentation.md) for the project-specific details.

## Security and responsible use

The project includes several baseline protections:

- Password hashing with bcrypt.
- JWT-based authentication.
- Role-based authorization checks.
- Organization-scoped database queries.
- Upload type and size limits.
- API rate limiting.
- Optional shared-key protection for internal ML-service communication.

Before production deployment, add and verify HTTPS, token refresh and revocation, audit logging, secure secret management, backup and recovery procedures, monitoring, and a documented data-retention policy. Do not commit real customer data, credentials, `.env` files, or private model artifacts.

CustomerIQ provides decision support, not automated guarantees. Validate model quality and fairness for the intended population, review predictions before acting on them, and comply with applicable privacy and data-protection requirements.

## Tests

Run the available tests from their respective directories:

```bash
# ML service
cd ml-service
pytest

# Backend (in a separate terminal)
cd backend
npm test
```

The ML tests include leakage checks for the snapshot builder. A successful frontend production build has been verified during development; run the frontend's configured build script again in your environment before release.

## Docker

The repository includes a Docker Compose configuration for the backend, ML service, and MongoDB. Train the required models first so the ML service has the artifacts it needs, then start the stack:

```bash
JWT_SECRET="replace-with-a-long-random-secret" docker compose up --build
```

Review the Compose file and service environment configuration before exposing any service publicly. Do not use example secrets in production.

## Documentation

- [System architecture](docs/architecture.md)
- [API documentation](docs/api_documentation.md)
- [Dataset sources and licenses](docs/dataset_sources.md)
- [Data dictionary](docs/data_dictionary.md)

## Roadmap

- [ ] Add experiment tracking and model version management with MLflow.
- [ ] Add uplift modelling and campaign-response evaluation.
- [ ] Add downloadable business reports.
- [ ] Add an LLM-powered natural-language analytics assistant.
- [ ] Expand clustering algorithms and dimensionality-reduction visualizations.
- [ ] Explore BG/NBD and Gamma-Gamma approaches for CLV.
- [ ] Add further model comparisons, calibration, and monitoring.
- [ ] Add richer integration and end-to-end tests.

## Contributing

Contributions, bug reports, and suggestions are welcome. For substantial changes, open an issue first to discuss the proposed improvement. Keep experiments reproducible, document data provenance, and avoid committing licensed datasets or sensitive customer information.

## License and dataset terms

Unless a separate license file states otherwise, do not assume that the datasets' licenses apply to the application source code. Dataset terms are independent: Olist is marked CC BY-NC-SA 4.0 in the project documentation, UCI Online Retail is CC BY 4.0, and the IBM Telco dataset's publisher/Kaggle terms should be checked before redistribution or commercial use.

## Author

**Tauhidul Islam Topu**  
CSE Student | AI & Machine Learning | Full-Stack Development

- GitHub: [@Tauhid-Topu-007](https://github.com/Tauhid-Topu-007)
- LinkedIn: [Tauhidul Islam Topu](https://www.linkedin.com/in/tauhidul-islam-topu-1a04b31ab/)

---

<p align="center">
  If you find CustomerIQ useful, consider giving the repository a star.
</p>
