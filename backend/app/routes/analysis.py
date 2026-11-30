from flask import Blueprint, current_app, request

from .. import repositories as repo
from ..analysis.map_builder import build_locations, build_routes
from ..analysis.service import run_analysis
from ..db import get_db
from ..responses import ApiError, ok

bp = Blueprint("analysis", __name__, url_prefix="/api")


@bp.post("/analysis/run")
def run():
    body = request.get_json(silent=True)
    if body is None:
        raise ApiError("INVALID_JSON", "Request body must be valid JSON.", 400)
    result = run_analysis(get_db(), body, current_app.config)
    return ok(result["data"], result["meta"])


@bp.get("/analysis/latest")
def latest():
    run_row = repo.latest_analysis_run(get_db())
    if run_row is None:
        raise ApiError("NO_ANALYSIS_YET", "No analysis has been run yet.", 404)
    stored = run_row["result"]
    meta = {**stored["meta"], "run_id": run_row["run_id"]}
    return ok(stored["data"], meta)


@bp.get("/map")
def map_data():
    """Locations + routes straight from the database (no AI modules involved)."""
    db = get_db()
    providers = repo.list_parties(db, "provider")
    recipients = repo.list_parties(db, "recipient")
    locations, warnings = build_locations(providers, recipients)
    routes, source = build_routes(
        locations, repo.list_distributions(db), None, current_app.config["AVG_SPEED_KMH"]
    )
    meta = {"units": current_app.config["UNITS"], "routes_source": source, "warnings": warnings}
    return ok({"locations": list(locations.values()), "routes": routes}, meta)
