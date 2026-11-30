"""Orchestrates POST /api/analysis/run: input -> context -> AI modules -> map -> stored response."""
import logging
import time
from datetime import datetime, timezone

from .. import repositories as repo
from ..ai import PIPELINE
from ..geo import lookup_city
from ..responses import ApiError
from ..validation import validate_party
from .context import AnalysisContext
from .jsonable import to_jsonable
from .map_builder import build_locations, build_routes

log = logging.getLogger(__name__)


def _clean_payload_parties(items, kind, key):
    """Validate providers/recipients sent in the request body (same rules as the CRUD endpoints,
    but past dates are allowed so old datasets can still be analysed)."""
    if not isinstance(items, list):
        raise ApiError("VALIDATION_ERROR", f"{key} must be a list.", 422, [{"field": key, "message": "must be a list"}])
    cleaned, errors = [], []
    date_field = "expiry" if kind == "provider" else "neededBy"
    for index, item in enumerate(items):
        try:
            if not isinstance(item, dict) or item.get("id") is None:
                raise ApiError("VALIDATION_ERROR", "bad item", 422, [{"field": "id", "message": "id is required."}])
            clean = validate_party(item, kind, allow_past_dates=True)
        except ApiError as error:
            errors.extend(
                {"field": f"{key}[{index}].{d['field']}", "message": d["message"]} for d in error.details
            )
            continue
        clean["id"] = item["id"]
        if clean["latitude"] is None:
            found = lookup_city(clean["location"])
            clean["latitude"], clean["longitude"] = found if found else (None, None)
            clean["coordinatesSource"] = "city_lookup" if found else None
        else:
            clean["coordinatesSource"] = "provided"
        cleaned.append(clean)
    if errors:
        raise ApiError("VALIDATION_ERROR", "Invalid providers/recipients in request body.", 422, errors)
    return cleaned


def _run_module(key, module, context):
    started = time.perf_counter()
    status, message, data = "ok", None, None
    try:
        raw = module.run(context)
        if raw is None:
            status, message = "empty", "The module returned no result for this input."
        else:
            data = to_jsonable(raw)
            if not isinstance(data, dict):
                data, status = None, "error"
                message = f"Module returned {type(raw).__name__}; expected a dict or None."
    except NotImplementedError as error:
        status, message = "not_implemented", str(error) or "Module is not implemented yet."
    except Exception as error:  # a broken module must never take the others down
        log.exception("AI module '%s' failed", key)
        status, message, data = "error", f"{type(error).__name__}: {error}", None
    elapsed = int((time.perf_counter() - started) * 1000)
    return data, {"status": status, "message": message, "duration_ms": elapsed}


def run_analysis(db, body, config):
    started = time.perf_counter()
    body = body if isinstance(body, dict) else {}

    in_providers, in_recipients = body.get("providers"), body.get("recipients")
    use_payload = bool(in_providers) or bool(in_recipients)
    if use_payload:
        providers = _clean_payload_parties(in_providers or [], "provider", "providers")
        recipients = _clean_payload_parties(in_recipients or [], "recipient", "recipients")
        input_source = "request_body"
    else:
        providers = repo.list_parties(db, "provider")
        recipients = repo.list_parties(db, "recipient")
        input_source = "database"

    if not providers or not recipients:
        raise ApiError(
            "EMPTY_INPUT",
            "At least one provider and one recipient are required to run the analysis.",
            422,
            [{"providers": len(providers), "recipients": len(recipients), "source": input_source}],
        )

    distributions = repo.list_distributions(db)
    locations, warnings = build_locations(providers, recipients)
    context = AnalysisContext(
        providers=providers,
        recipients=recipients,
        distributions=distributions,
        locations=locations,
        settings={"units": config["UNITS"], "avg_speed_kmh": config["AVG_SPEED_KMH"]},
    )

    data, modules = {}, {}
    for key, module in PIPELINE:
        result, info = _run_module(key, module, context)
        data[key] = result
        modules[key] = info
        if result is not None:
            context.results[key] = result  # later modules can read earlier outputs

    routes, routes_source = build_routes(
        locations, distributions, data.get("csp"), config["AVG_SPEED_KMH"]
    )
    data["map"] = {"locations": list(locations.values()), "routes": routes}
    modules["map"] = {"status": "ok" if locations else "empty", "message": None, "duration_ms": 0}

    duration_ms = int((time.perf_counter() - started) * 1000)
    meta = {
        "units": config["UNITS"],
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "duration_ms": duration_ms,
        "input": {"source": input_source, "providers": len(providers), "recipients": len(recipients)},
        "modules": modules,
        "routes_source": routes_source,
        "warnings": warnings,
    }
    response = {"data": data, "meta": meta}
    meta["run_id"] = repo.save_analysis_run(db, meta["input"], response, duration_ms)
    return response
