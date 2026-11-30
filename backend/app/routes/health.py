from flask import Blueprint

from ..db import get_db
from ..responses import ok

bp = Blueprint("health", __name__)


@bp.get("/api/health")
def health():
    get_db().execute("SELECT 1").fetchone()
    return ok({"status": "ok", "database": "ok"})
