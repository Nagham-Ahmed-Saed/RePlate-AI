"""Input validation. Every function returns clean data or raises ApiError(422) with per-field details."""
import math
from datetime import date

from .responses import ApiError

PROVIDER_TYPES = ["Restaurant", "Hotel", "Bakery", "Supermarket"]
RECIPIENT_TYPES = ["Charity", "Care Home", "Community Kitchen", "Other"]
MAX_QUANTITY = 1_000_000


def _fail(errors):
    raise ApiError("VALIDATION_ERROR", "Invalid input.", 422, errors)


def _text(payload, field, errors, max_len=120):
    value = payload.get(field)
    if not isinstance(value, str) or not value.strip():
        errors.append({"field": field, "message": f"{field} is required."})
        return None
    value = value.strip()
    if len(value) > max_len:
        errors.append({"field": field, "message": f"{field} must be at most {max_len} characters."})
        return None
    return value


def _number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def _quantity(payload, errors):
    value = payload.get("quantity")
    if not _number(value) or value <= 0 or value > MAX_QUANTITY:
        errors.append(
            {"field": "quantity", "message": f"quantity must be a number greater than 0 (max {MAX_QUANTITY})."}
        )
        return None
    return float(value)


def _iso_date(payload, field, errors, allow_past):
    value = payload.get(field)
    if not isinstance(value, str):
        errors.append({"field": field, "message": f"{field} is required (YYYY-MM-DD)."})
        return None
    try:
        parsed = date.fromisoformat(value.strip())
    except ValueError:
        errors.append({"field": field, "message": f"{field} must be a valid date (YYYY-MM-DD)."})
        return None
    if not allow_past and parsed < date.today():
        errors.append({"field": field, "message": f"{field} must not be in the past."})
        return None
    return parsed.isoformat()


def _enum(payload, field, allowed, errors):
    value = payload.get(field)
    if value not in allowed:
        errors.append({"field": field, "message": f"{field} must be one of: {', '.join(allowed)}."})
        return None
    return value


def _coordinates(payload, errors):
    """Optional latitude/longitude. Returns (lat, lng) or (None, None); both or neither."""
    lat, lng = payload.get("latitude"), payload.get("longitude")
    if lat in (None, "") and lng in (None, ""):
        return None, None
    if lat in (None, "") or lng in (None, ""):
        errors.append({"field": "latitude", "message": "latitude and longitude must be sent together."})
        return None, None
    ok = True
    if not _number(lat) or not -90 <= lat <= 90:
        errors.append({"field": "latitude", "message": "latitude must be a number between -90 and 90."})
        ok = False
    if not _number(lng) or not -180 <= lng <= 180:
        errors.append({"field": "longitude", "message": "longitude must be a number between -180 and 180."})
        ok = False
    return (float(lat), float(lng)) if ok else (None, None)


def _require_object(payload):
    if not isinstance(payload, dict):
        raise ApiError("INVALID_JSON", "Request body must be a JSON object.", 400)


def validate_party(payload, kind, allow_past_dates=False):
    """Validate a provider (kind="provider") or recipient (kind="recipient")."""
    _require_object(payload)
    errors = []
    is_provider = kind == "provider"
    date_field = "expiry" if is_provider else "neededBy"
    clean = {
        "name": _text(payload, "name", errors),
        "type": _enum(payload, "type", PROVIDER_TYPES if is_provider else RECIPIENT_TYPES, errors),
        "location": _text(payload, "location", errors),
        "food": _text(payload, "food", errors),
        "quantity": _quantity(payload, errors),
        date_field: _iso_date(payload, date_field, errors, allow_past_dates),
    }
    clean["latitude"], clean["longitude"] = _coordinates(payload, errors)
    if errors:
        _fail(errors)
    return clean


def validate_distribution_create(payload):
    _require_object(payload)
    errors = []
    ids = {}
    for field in ("providerId", "recipientId"):
        value = payload.get(field)
        if isinstance(value, bool) or not isinstance(value, int) or value <= 0:
            errors.append({"field": field, "message": f"{field} must be a positive integer."})
        else:
            ids[field] = value
    quantity = _quantity(payload, errors)
    match_id = payload.get("matchId")
    if match_id is not None and (not isinstance(match_id, str) or not match_id.strip() or len(match_id) > 100):
        errors.append({"field": "matchId", "message": "matchId must be a non-empty string (max 100 chars)."})
    if errors:
        _fail(errors)
    return {
        "providerId": ids["providerId"],
        "recipientId": ids["recipientId"],
        "quantity": quantity,
        "matchId": match_id.strip() if isinstance(match_id, str) else None,
    }


def validate_distribution_update(payload):
    _require_object(payload)
    if payload.get("status") not in ("Pending", "Completed"):
        _fail([{"field": "status", "message": "status must be 'Pending' or 'Completed'."}])
    return {"status": payload["status"]}
