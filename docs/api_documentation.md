# API (Node, base `/api/v1`; all but `/auth/register|login` need `Authorization: Bearer <token>`)

| Method | Path | Notes |
|---|---|---|
| POST | /auth/register | Creates an organization; registrant becomes admin |
| POST | /auth/login, GET /auth/me, POST /auth/logout | |
| GET/POST | /customers | List (page, limit<=100, search, segment) / create (admin, analyst) |
| GET/PUT/DELETE | /customers/:id | Delete is admin only |
| POST | /datasets/upload | multipart `file`, CSV only, 25 MB |
| GET | /datasets, /datasets/:id | Detail includes a 10-row preview |
| POST | /datasets/:id/validate, /datasets/:id/process | Validate, then import rows as customers |
| GET | /analytics/overview, /analytics/segments, /analytics/risk/:churn\|purchase | |
| POST | /predictions/:type | type = churn, clv, purchase, segment. Body `{features?, customerId?, explain?}` |
| POST | /predictions/batch/:type | Scores up to 500 stored customers |
| GET | /predictions/:id | |
| GET | /models/metrics, /models/schemas, /models/versions | Proxied from the ML service |

ML service (FastAPI, `/api/v1`): `POST /predict/churn|clv|purchase`, `POST /segment`, `POST /explain?kind=`, `GET /models`, and `GET /health`. Interactive docs at `http://localhost:8000/docs`.
