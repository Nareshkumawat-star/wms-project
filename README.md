# Northwind Warehouse Management System (WMS)

A full-stack warehouse management application built with **React + TypeScript (Vite + Tailwind CSS)** and a **Django REST Framework API**.

---

## 📑 Core Documentation Links
- **[System Architecture & Design (DESIGN.md)](./DESIGN.md)**: Details domain models, RBAC rules, failure handling, and historical chart definitions.
- **[AI Usage Declaration (AI_USAGE.md)](./AI_USAGE.md)**: AI tools used, verification workflows, and technical ownership.
- **[Backend Setup & Runtime Guide (backend/README.md)](./backend/README.md)**: Python version, migrations, database options, and environment variables.

---

## 🚀 Quick Start (Local Execution)

### Prerequisites
- **Node.js**: v18+ (tested on v24)
- **Python**: 3.11 – 3.13

---

### 1. API Setup (Backend)
```bash
cd backend
python -m pip install -r requirements.txt
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```
Readiness check endpoint: `http://127.0.0.1:8000/health/`

---

### 2. UI Setup (Frontend)
```bash
cd frontend
npm install
npm start   # starts Vite dev server honoring HOST & PORT
```
Frontend application URL: `http://localhost:3000`

---

## 🔑 Demo Accounts (Local Evaluation)

The system seeds reproducible demo accounts for each role:

| Role | Hosted / Demo Username | Default Local Password |
|---|---|---|
| **Admin** | `demo_admin` (or `admin`) | `Admin@12345` |
| **Auditor** | `demo_auditor` (or `auditor`) | `Auditor@12345` |
| **Technician** | `demo_technician` (or `technician`) | `Tech@12345` |

*Note: For automated local evaluation, `seed_demo` automatically reads and sets passwords from `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD`, `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD`, `EVAL_TECHNICIAN_USERNAME`, and `EVAL_TECHNICIAN_PASSWORD`.*

---

## 🧪 Playwright End-to-End Tests

The UI repository contains a full non-interactive Playwright test suite exercising the live UI and API.

### Run Tests
```bash
cd frontend
npm test
```

### Configuration & Evaluation Options
- **Target UI URL**: Evaluator can set `UI_BASE_URL` or `BASE_URL` (defaults to `http://localhost:3000`).
- **JSON Output Reporter**: Evaluator can set `PLAYWRIGHT_JSON_OUTPUT_FILE` to export test results.
- **Target Browser**: Chromium (installed via `npx playwright install chromium`).

### Test Suite Coverage
1. **Health Readiness & Login Flow**: Validates server response and authentication.
2. **Role-Based Access Control**: Asserts that Technicians cannot access `/auditor` or `/users`, Auditors can view audit reports but not admin panels, and Admins have full access.
3. **Warehouse Map Layout**: Verifies the 5×5 floor matrix and the distinction of transfer point `A1`.
4. **Pallet Lifecycle**: Registers a new pallet, loads it into a free storage bay, verifies map state reflection, and unloads it.
5. **Shuttle Fleet & Auditor Dashboard**: Asserts live shuttle battery/status and 7-day historical capacity charts.

---

## ⚙️ Environment Configuration

### Backend Environment Variables
- `SQLITE_PATH`: File path for evaluation database.
- `DJANGO_ALLOWED_HOSTS`: Allowed HTTP hosts (e.g. `127.0.0.1,localhost`).
- `CORS_ALLOWED_ORIGINS`: Allowed origins (e.g. `http://localhost:3000`).
- `EVAL_*`: Evaluation usernames and passwords.

### Frontend Environment Variables
- `PORT`: Frontend port (default: `3000`).
- `HOST`: Frontend host bind (default: `0.0.0.0`).
- `VITE_API_BASE_URL`: Base URL of the backend API (if separate from Vite proxy).
- `UI_BASE_URL`: Base URL for Playwright tests.
- `PLAYWRIGHT_JSON_OUTPUT_FILE`: Path for Playwright JSON test report output.
