# Warehouse Management System (WMS) - Backend API

Django REST Framework backend for the Northwind Warehouse Management System. Manages a 5×5 warehouse floor grid, automated shuttle fleet telemetry, pallet lifecycle, user access control, and compliance auditing.

## Supported Runtime
- **Python**: 3.11, 3.12, 3.13
- **Database**: SQLite (local evaluation default via `SQLITE_PATH` or `db.sqlite3`) / PostgreSQL (production)

## Quick Start (Local Setup)

### 1. Install Dependencies
```bash
python -m pip install -r requirements.txt
```

### 2. Apply Database Migrations
```bash
python manage.py migrate --noinput
```

### 3. Seed Demo and Evaluation Data
```bash
python manage.py seed_demo
```
This command sets up the 5×5 grid (locations `A1` through `E5`), sets up initial shuttle telemetry, seeds 7-day occupancy history snapshots, and configures demo accounts.

### 4. Run the Development Server
```bash
python manage.py runserver 127.0.0.1:8000 --noreload
```

The readiness probe is accessible at `http://127.0.0.1:8000/health/`.

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `SQLITE_PATH` | Explicit path to the SQLite database file for local evaluation. | `<BASE_DIR>/db.sqlite3` |
| `DATABASE_URL` | PostgreSQL connection URL for hosted deployment (overrides SQLite when set). | - |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated list of allowed host headers. | `*` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated list of allowed origins. | `http://localhost:3000,http://127.0.0.1:3000` |
| `DJANGO_SECRET_KEY` | Django secret key. | Developer default |
| `DJANGO_DEBUG` | Enable/disable debug mode (`True`/`False`). | `True` |
| `EVAL_ADMIN_USERNAME` | Username for evaluator admin account. | `demo_admin` |
| `EVAL_ADMIN_PASSWORD` | Password for evaluator admin account. | - |
| `EVAL_AUDITOR_USERNAME` | Username for evaluator auditor account. | `demo_auditor` |
| `EVAL_AUDITOR_PASSWORD` | Password for evaluator auditor account. | - |
| `EVAL_TECHNICIAN_USERNAME` | Username for evaluator technician account. | `demo_technician` |
| `EVAL_TECHNICIAN_PASSWORD` | Password for evaluator technician account. | - |

---

## Evaluation Integration (`evaluation.json`)
The API includes `evaluation.json`:
```json
{
  "env": {
    "DJANGO_ALLOWED_HOSTS": "127.0.0.1,localhost",
    "CORS_ALLOWED_ORIGINS": "{ui_url}"
  },
  "setup_commands": ["python manage.py seed_demo"],
  "ready_path": "/health/"
}
```

---

## Local vs Hosted Deployment
- **Local evaluation**: Uses SQLite (`SQLITE_PATH` or `db.sqlite3`), `DJANGO_DEBUG=True`, and Django's `runserver`.
- **Hosted deployment**: Uses `DATABASE_URL` (PostgreSQL) so state persists across container restarts, `DJANGO_DEBUG=False`, `whitenoise` for static assets, and `gunicorn config.wsgi:application` as the WSGI server.
