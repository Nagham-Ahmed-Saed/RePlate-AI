"""Backend configuration, read from environment variables (and backend/.env if present)."""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _load_dotenv():
    env_file = BASE_DIR / ".env"
    if not env_file.exists():
        return
    for line in env_file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_dotenv()


def _bool(name, default):
    return os.environ.get(name, str(default)).strip().lower() in ("1", "true", "yes", "on")


class Config:
    PORT = int(os.environ.get("PORT", "8000"))
    DATABASE_PATH = os.environ.get("DATABASE_PATH", "data/replate.db")
    CORS_ORIGINS = [
        origin.strip()
        for origin in os.environ.get(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]
    ALLOW_PAST_DATES = _bool("ALLOW_PAST_DATES", False)
    AVG_SPEED_KMH = float(os.environ.get("AVG_SPEED_KMH", "40"))
    JSON_AS_ASCII = False
    JSON_SORT_KEYS = False

    # Units used everywhere in API responses (also returned in meta.units).
    UNITS = {"quantity": "kg", "distance": "km", "duration": "min"}


def resolve_db_path(path_value):
    path = Path(path_value)
    return path if path.is_absolute() else BASE_DIR / path
