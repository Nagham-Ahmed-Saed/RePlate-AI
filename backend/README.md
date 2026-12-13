# RePlate AI — Backend

Flask + SQLite (standard-library `sqlite3`). One dependency: `Flask`.

## Run
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows   (Mac/Linux: source .venv/bin/activate)
pip install -r requirements.txt
python seed.py                  # optional: development test data
python run.py                   # http://localhost:8000   ->  GET /api/health
```
Frontend (separate terminal, project root): `npm install && npm run dev` — `.env` already points to `http://localhost:8000` and `VITE_USE_MOCK_DATA=false` (real backend).

Tests: `python -m unittest discover -s tests -t .`

## Layout
```
backend/
  run.py                 start the server
  seed.py                optional dev data (python seed.py --reset to start clean)
  app/
    __init__.py          app factory, CORS, error envelope
    config.py  db.py  schema.sql  responses.py  validation.py  repositories.py  geo.py
    routes/              health, parties (providers+recipients), distributions, analysis
    analysis/            service.py (orchestrator), map_builder.py, context.py, jsonable.py
    ai/                  <-- AI teams plug in here (see AI_HANDOFF.md)
  tests/test_api.py
  docs/API_CONTRACT.md   request/response contract + samples
  AI_HANDOFF.md          what is done, what is left, where each team adds code
```
Database file: `backend/data/replate.db` (created automatically, git-ignored). Tables: `providers`, `recipients`, `distributions`, `analysis_runs`.

Settings (`backend/.env`, see `.env.example`): `PORT`, `DATABASE_PATH`, `CORS_ORIGINS`, `ALLOW_PAST_DATES`, `AVG_SPEED_KMH`.
