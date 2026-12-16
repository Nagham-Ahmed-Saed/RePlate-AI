# 🍽️ RePlate AI

**AI-powered food redistribution platform** that connects food providers (restaurants, hotels, bakeries, supermarkets) that have surplus food with recipients (charities, care homes, community kitchens) that need it — reducing food waste and getting meals to the people who need them.

RePlate AI combines a React dashboard, a Flask + SQLite backend, and a set of classic AI techniques (supervised learning, clustering, graph search, and constraint-based optimization) to predict demand, plan delivery routes, and allocate food smartly.

---

## 🎬 Presentation & Demo

| | Link |
|---|---|
| 📊 **Presentation** | [RePlate AI — project presentation (Google Slides)](https://docs.google.com/presentation/d/1lJpwXfzcPSIYQWA-jK1Hp9GRX5CDpwhX/edit?usp=sharing) |
| 🎥 **Demo video** | [RePlate AI — full demo (Google Drive)](https://drive.google.com/file/d/1nAAeRd3mQyqPIy0VFRKx1JpKg7R-5xks/view?usp=sharing) |

---

## ✨ Features

- **Providers & Recipients management** — full CRUD with validation (quantity in kg, expiry / needed-by dates, food type).
- **Automatic geolocation** — coordinates are taken from the client or approximated from the city name (~30 Egyptian cities, Arabic + English).
- **Smart allocation** — assigns surplus food to recipients while respecting stock, need, expiry date, and urgency.
- **AI Analysis** — one click runs every AI module and returns the results to the dashboard.
- **Interactive map & routes** — Leaflet map showing providers, recipients, and delivery routes with estimated distance and duration.
- **Distribution tracking** — create allocations, mark them `Completed`, and keep a history.
- **Business rules enforced by the API** — a provider can never give more than its stock, a recipient can never receive more than it needs, and no match is counted twice.

---

## 🧠 AI Modules

All modules live in `backend/app/ai/` and are executed in this order by `POST /api/analysis/run`:

| # | Module | File | Technique | What it does |
|---|--------|------|-----------|--------------|
| 1 | Supervised Learning | `supervised.py` | Random Forest regression (leave-one-out validation) | Predicts how much food (kg) each recipient needs; reports MAE, RMSE, R² and a confidence per prediction. |
| 2 | Unsupervised Learning | `clustering.py` | K-Means (k = 3, standardized features) | Groups recipients into **High / Medium / Low Demand** clusters using location and quantity. |
| 3 | Search | `search.py` | BFS · UCS · A\* | Finds delivery paths between providers and recipients over a distance graph (haversine). |
| 4 | Smart Allocation (CSP) | `csp.py` | Constraint validation + Min-Cost Max-Flow | Allocates food under stock / need / food-type / expiry constraints and returns the assignments and which constraints are satisfied. |
| 5 | Traditional vs AI | `traditional_vs_ai.py` | Baseline comparison | Compares a first-come, first-served allocation with the AI one on the same data: food distributed, delivery distance, food at risk of expiring, and demand satisfaction. |

> If a module has not enough data or fails, it returns `null` and reports its status in `meta.modules.<name>`; the other modules keep running. The API never returns placeholder numbers.

---

## 🧰 Tech Stack

**Frontend**
- React 19 + Vite
- Tailwind CSS 4
- Leaflet / React-Leaflet (maps)

**Backend**
- Python + Flask
- SQLite (standard-library `sqlite3`)
- scikit-learn, NumPy (AI modules)

---

## 📁 Project Structure

```
RePlate-AI/
├── index.html
├── package.json
├── vite.config.js
├── .env.example              # frontend environment variables
├── public/                   # favicon and icons
├── src/
│   ├── main.jsx
│   ├── App.jsx               # app shell, navigation, state
│   ├── pages/                # Dashboard, Providers, Recipients, AIAnalysis, Distribution
│   ├── components/           # charts, tables, and the AI visualizations
│   │   └── analysis/         # Traditional-vs-AI simulation
│   ├── services/api.js       # backend client
│   ├── utils/                # API response + coordinates helpers
│   └── data/                 # mock data used in demo mode
└── backend/
    ├── run.py                # start the server
    ├── seed.py               # optional development data
    ├── requirements.txt
    ├── .env.example
    ├── app/
    │   ├── __init__.py       # app factory, CORS, error envelope
    │   ├── config.py  db.py  schema.sql  validation.py  repositories.py  geo.py  responses.py
    │   ├── routes/           # health, parties (providers + recipients), distributions, analysis
    │   ├── analysis/         # orchestrator, map builder, context
    │   └── ai/               # the AI modules
    ├── tests/                # test_api.py, test_csp.py, test_search.py
    └── docs/API_CONTRACT.md  # full request / response contract
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 18+ and npm
- **Python** 3.10+

### Clone the repository

```bash
git clone https://github.com/Nagham-Ahmed-Saed/RePlate-AI.git
cd RePlate-AI
```

### 1) Backend

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env        # optional, all values have defaults
python seed.py              # optional: insert development test data
python run.py               # http://localhost:8000
```

Check that it works: `GET http://localhost:8000/api/health`

`python seed.py --reset` clears the tables first, then inserts the test data.

### 2) Frontend

From the project root, in a second terminal:

```bash
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
```

Open the app, add (or seed) providers and recipients, then go to **AI Analysis** and click **Run AI Analysis**.

---

## ⚙️ Configuration

### Frontend — `.env`

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_BASE_URL` | `http://localhost:8000` | Backend base URL. |
| `VITE_USE_MOCK_DATA` | `false` | `true` = demo mode with local mock data for the AI sections (no analysis request). `false` = real backend. |

### Backend — `backend/.env`

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `8000` | Server port. |
| `DATABASE_PATH` | `data/replate.db` | SQLite file (created automatically, git-ignored). |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated list of allowed frontend origins. |
| `ALLOW_PAST_DATES` | `false` | Accept providers/recipients whose dates are already in the past (useful for loading old datasets). |
| `AVG_SPEED_KMH` | `40` | Average speed used to *estimate* route duration from straight-line distance. |

---

## 🔌 API Overview

Every response uses the same envelope: `{ success, data, error, meta }`.

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/health` | Liveness + database check |
| GET / POST | `/api/providers` | List / create providers |
| GET / PUT / DELETE | `/api/providers/{id}` | Read / replace / delete a provider |
| GET / POST | `/api/recipients` | List / create recipients |
| GET / PUT / DELETE | `/api/recipients/{id}` | Read / replace / delete a recipient |
| GET / POST | `/api/distributions` | List (`?status=Pending\|Completed`) / create |
| PATCH | `/api/distributions/{id}` | Mark as delivered (`{"status":"Completed"}`) |
| DELETE | `/api/distributions/{id}` | Remove (frees the stock) |
| POST | `/api/analysis/run` | Run all AI modules + build map data |
| GET | `/api/analysis/latest` | Last stored analysis result |
| GET | `/api/map` | Locations and routes from the database |

Try the analysis without the UI:

```bash
curl -X POST http://localhost:8000/api/analysis/run \
  -H "Content-Type: application/json" -d "{}"
```

Distances are **straight-line (haversine)** and durations are **estimates** — both are labelled in the response (`distance_type`, `duration_type`).

📄 Full contract with request/response samples and error codes: [`backend/docs/API_CONTRACT.md`](backend/docs/API_CONTRACT.md)

---

## 🧪 Tests

```bash
cd backend
python -m unittest discover -s tests -t .
```

Frontend linting:

```bash
npm run lint
```

---

## 🏗️ Build for Production

```bash
npm run build      # outputs to dist/
npm run preview    # preview the production build locally
```

---

## 📌 Project Status

| Area | Status |
|------|--------|
| Database, REST API, validation, CORS | ✅ Done |
| Map & routes | ✅ Done |
| Supervised Learning (Random Forest) | ✅ Done |
| K-Means clustering | ✅ Done |
| Search (BFS / UCS / A\*) | ✅ Done |
| Smart Allocation (CSP / Min-Cost Max-Flow) | ✅ Done |
| Traditional vs AI comparison | ✅ Done |

Adding or changing an AI module? Each module is a single file exposing `run(context)` — see [`backend/AI_HANDOFF.md`](backend/AI_HANDOFF.md) for the input/output shapes and the rules every allocation must respect.

---

## 🛠️ Troubleshooting

### Setup & environment

<details>
<summary><b><code>fatal: destination path 'RePlate-AI' already exists and is not an empty directory</code></b></summary>

The project folder is already on your machine, so there is no need to clone again. Just enter it and continue with the setup steps:
```bash
cd RePlate-AI
```
To get the latest changes from GitHub instead, run `git pull` inside the folder. If you really want a fresh copy, clone into a different folder name:
```bash
git clone https://github.com/Nagham-Ahmed-Saed/RePlate-AI.git RePlate-AI-new
```

</details>

<details>
<summary><b><code>ImportError: DLL load failed while importing _argkmin: An Application Control policy has blocked this file</code></b></summary>

Windows (Smart App Control or a school/work policy) is blocking an unsigned compiled file inside scikit-learn. The code itself is fine.

1. Reinstall scikit-learn, or try a different version:
   ```powershell
   pip uninstall scikit-learn -y
   pip install --no-cache-dir scikit-learn==1.5.2
   ```
   If it is still blocked, try `1.4.2` or `1.6.1`, then update `requirements.txt` with the version that works.
2. Check **Windows Security → App & browser control → Smart App Control settings**. If it is on, you can turn it off (Windows will not let you turn it back on without resetting the system). If the setting is missing or locked, the policy comes from your IT admin.
3. If the machine is locked down, run the backend somewhere else: another computer, WSL, or an Anaconda environment.

</details>

<details>
<summary><b><code>.venv\Scripts\activate</code> fails with "running scripts is disabled on this system" (PowerShell)</b></summary>

Allow scripts for the current session only, then activate again:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.venv\Scripts\activate
```
Or use Command Prompt (`cmd`) instead of PowerShell.

</details>

<details>
<summary><b><code>ModuleNotFoundError</code> (flask, sklearn, numpy…)</b></summary>

The virtual environment is not active or the dependencies are not installed. Activate `.venv`, then run:
```bash
pip install -r requirements.txt
```
</details>

<details>
<summary><b><code>'python' is not recognized</code> / wrong Python version</b></summary>

Install Python 3.10+ and tick **Add Python to PATH** during setup, or use `py -3.10 -m venv .venv` on Windows. Check with `python --version`.

</details>

<details>
<summary><b>Port already in use (<code>Address already in use</code> / <code>EADDRINUSE</code>)</b></summary>

- Backend: change `PORT` in `backend/.env`, and update `VITE_API_BASE_URL` in the frontend `.env` to match.
- Frontend: Vite automatically picks the next free port (e.g. `5174`). Add that origin to `CORS_ORIGINS` in `backend/.env`.

On Windows you can find the process using a port with `netstat -ano | findstr :8000`.

</details>

<details>
<summary><b><code>npm install</code> fails or the frontend does not start</b></summary>

Use Node.js 18+. Delete `node_modules` and `package-lock.json`, then run `npm install` again. Restart `npm run dev` after any change to `.env`, because Vite only reads it at startup.

</details>

### Frontend ↔ backend connection

<details>
<summary><b>"Failed to fetch" / network error / CORS error in the browser console</b></summary>

1. Make sure the backend is running: open `http://localhost:8000/api/health`.
2. `VITE_API_BASE_URL` must match the backend address and port.
3. The frontend origin must be listed in `CORS_ORIGINS` in `backend/.env` (for example `http://localhost:5173` vs `http://127.0.0.1:5173` — they count as different origins). Restart the backend after editing it.

</details>

<details>
<summary><b>The AI sections show demo numbers, or the backend is never called</b></summary>

`VITE_USE_MOCK_DATA=true` turns on demo mode (local mock data, no analysis request). Set it to `false` and restart `npm run dev` to use the real backend.

</details>

<details>
<summary><b>The database looks empty or out of date</b></summary>

The database file is created automatically at `backend/data/replate.db`. To load test data run `python seed.py`; to wipe it first run `python seed.py --reset`. Deleting `replate.db` (with the server stopped) recreates a clean database on the next start.

</details>

### API errors

Failed requests return `success: false` and an `error.code`. The most common ones:

| HTTP | Code | Meaning / fix |
|------|------|---------------|
| 400 | `INVALID_JSON` | The request body is not valid JSON. Send `Content-Type: application/json`. |
| 404 | `*_NOT_FOUND` | The provider / recipient / distribution id does not exist. |
| 404 | `NO_ANALYSIS_YET` | `GET /api/analysis/latest` was called before any analysis run. Run `POST /api/analysis/run` first. |
| 409 | `PROVIDER_STOCK_EXCEEDED` | The provider has less stock than the total requested. Lower the quantity. |
| 409 | `RECIPIENT_NEED_EXCEEDED` | The recipient needs less than the total allocated. Lower the quantity. |
| 409 | `DUPLICATE_MATCH` | This `matchId` was already used. |
| 409 | `INVALID_STATUS_TRANSITION` | Only `Pending → Completed` is allowed. |
| 409 | `QUANTITY_BELOW_ALLOCATED` | You cannot set a quantity lower than what is already allocated. |
| 409 | `HAS_PENDING_DISTRIBUTIONS` | Complete or delete the pending distributions before deleting this provider/recipient. |
| 422 | `VALIDATION_ERROR` | Invalid input. See `error.details` for each field. Past expiry / needed-by dates are rejected unless `ALLOW_PAST_DATES=true`. |
| 422 | `EMPTY_INPUT` | The analysis needs at least one provider **and** one recipient. |
| 500 | `INTERNAL_ERROR` | Unexpected server error. Check the backend terminal for the traceback. |

### AI analysis

Each module reports its own status in `meta.modules.<name>.status`; one failing module never breaks the others.

| Status | Meaning | What to do |
|--------|---------|------------|
| `ok` | Result returned. | — |
| `empty` | The module returned `null` because there is not enough valid data. | See the requirements below. |
| `not_implemented` | The module is not written yet (currently only `traditionalVsAI`). | Nothing to fix; implement `traditional_vs_ai.py`. |
| `error` | The module raised an exception (message in `meta.modules.<name>.message`). | Check the message and the backend terminal. A missing or blocked scikit-learn affects `clustering` and `supervised`. |

Minimum data for the modules to produce a result:

| Module | Needs |
|--------|-------|
| `supervised` | At least **6** recipients. |
| `clustering` | At least **3** recipients with valid coordinates and distinct feature combinations. |
| `search` | At least one provider **and** one recipient with coordinates. |
| `csp` | At least one provider and one recipient with the **same food type**, and a provider whose `expiry` is valid and not in the past (expired or invalid-date stock is skipped). |

Recipients and providers in a city the backend does not know (and with no coordinates sent) are **not drawn on the map** and a warning is returned. Send `latitude` + `longitude` for them, or use a supported city name.

If two parties share the same point (same city, no exact coordinates), their route shows `distance: null` with `distance_type: "unknown_same_location"` instead of a fake 0 km — this is expected.

---

## 🤝 Contributing

1. Fork the repository and create a feature branch.
2. Make your changes and add tests under `backend/tests/`.
3. Run the backend tests and `npm run lint`.
4. Open a pull request describing what changed and why.

---

## 👩‍💻 Author

**Nagham Ahmed Saed** — [@Nagham-Ahmed-Saed](https://github.com/Nagham-Ahmed-Saed)

---

## 📄 License

© 2026 RePlate AI team. **All rights reserved.** The source code is public for viewing and evaluation only; it may not be copied, modified, or reused without written permission. See [LICENSE](LICENSE).
