"""All SQL lives here. Row -> JSON conversion uses the same camelCase field names as the frontend."""
import json
import sqlite3
from datetime import datetime, timezone

from .db import transaction
from .geo import lookup_city
from .responses import ApiError

EPSILON = 1e-9

# kind -> (table, date column, date JSON field, human label)
PARTY = {
    "provider": ("providers", "expiry", "expiry", "Provider"),
    "recipient": ("recipients", "needed_by", "neededBy", "Recipient"),
}
_ALLOCATION_COLUMN = {"provider": "provider_id", "recipient": "recipient_id"}


def _now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _num(value):
    if value is None:
        return None
    return int(value) if float(value).is_integer() else round(float(value), 6)


# ---------------------------------------------------------------- serializers
def party_to_json(row, kind):
    _, _, date_field, _ = PARTY[kind]
    date_column = PARTY[kind][1]
    return {
        "id": row["id"],
        "name": row["name"],
        "type": row["type"],
        "location": row["location"],
        "food": row["food"],
        "quantity": _num(row["quantity"]),
        date_field: row[date_column],
        "latitude": row["latitude"],
        "longitude": row["longitude"],
        "coordinatesSource": row["coordinates_source"],
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }


def distribution_to_json(row):
    return {
        "id": row["id"],
        "matchId": row["match_id"],
        "providerId": row["provider_id"],
        "recipientId": row["recipient_id"],
        "providerName": row["provider_name"],
        "recipientName": row["recipient_name"],
        "food": row["food"],
        "quantity": _num(row["quantity"]),
        "location": row["location"],
        "status": row["status"],
        "createdAt": row["created_at"],
        "completedAt": row["completed_at"],
    }


# ---------------------------------------------------------------- providers / recipients
def _resolve_coordinates(clean, previous=None):
    """Explicit coordinates win; otherwise keep previous explicit ones; otherwise city lookup."""
    if clean["latitude"] is not None:
        return clean["latitude"], clean["longitude"], "provided"
    if (
        previous is not None
        and previous["coordinates_source"] == "provided"
        and previous["location"] == clean["location"]
    ):
        return previous["latitude"], previous["longitude"], "provided"
    found = lookup_city(clean["location"])
    if found:
        return found[0], found[1], "city_lookup"
    return None, None, None


def list_parties(db, kind):
    table = PARTY[kind][0]
    rows = db.execute(f"SELECT * FROM {table} ORDER BY id").fetchall()
    return [party_to_json(row, kind) for row in rows]


def get_party_row(db, kind, party_id):
    table, _, _, label = PARTY[kind]
    row = db.execute(f"SELECT * FROM {table} WHERE id = ?", (party_id,)).fetchone()
    if row is None:
        raise ApiError(f"{kind.upper()}_NOT_FOUND", f"{label} {party_id} was not found.", 404)
    return row


def allocated_quantity(db, kind, party_id):
    column = _ALLOCATION_COLUMN[kind]
    row = db.execute(
        f"SELECT COALESCE(SUM(quantity), 0) AS total FROM distributions WHERE {column} = ?",
        (party_id,),
    ).fetchone()
    return float(row["total"])


def create_party(db, kind, clean):
    table, date_column, date_field, _ = PARTY[kind]
    lat, lng, source = _resolve_coordinates(clean)
    now = _now()
    cursor = db.execute(
        f"""INSERT INTO {table}
            (name, type, location, food, quantity, {date_column},
             latitude, longitude, coordinates_source, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (clean["name"], clean["type"], clean["location"], clean["food"], clean["quantity"],
         clean[date_field], lat, lng, source, now, now),
    )
    return party_to_json(get_party_row(db, kind, cursor.lastrowid), kind)


def update_party(db, kind, party_id, clean):
    table, date_column, date_field, label = PARTY[kind]
    with transaction(db):
        previous = get_party_row(db, kind, party_id)
        allocated = allocated_quantity(db, kind, party_id)
        if clean["quantity"] + EPSILON < allocated:
            raise ApiError(
                "QUANTITY_BELOW_ALLOCATED",
                f"{label} quantity cannot be lower than the {_num(allocated)} kg already allocated "
                "in distributions.",
                409,
                [{"field": "quantity", "allocated": _num(allocated), "requested": _num(clean["quantity"])}],
            )
        lat, lng, source = _resolve_coordinates(clean, previous)
        db.execute(
            f"""UPDATE {table} SET name=?, type=?, location=?, food=?, quantity=?, {date_column}=?,
                latitude=?, longitude=?, coordinates_source=?, updated_at=? WHERE id=?""",
            (clean["name"], clean["type"], clean["location"], clean["food"], clean["quantity"],
             clean[date_field], lat, lng, source, _now(), party_id),
        )
    return party_to_json(get_party_row(db, kind, party_id), kind)


def delete_party(db, kind, party_id):
    table, _, _, label = PARTY[kind]
    column = _ALLOCATION_COLUMN[kind]
    with transaction(db):
        get_party_row(db, kind, party_id)
        pending = db.execute(
            f"SELECT COUNT(*) AS n FROM distributions WHERE {column} = ? AND status = 'Pending'",
            (party_id,),
        ).fetchone()["n"]
        if pending:
            raise ApiError(
                "HAS_PENDING_DISTRIBUTIONS",
                f"This {label.lower()} has {pending} pending distribution(s). "
                "Complete or delete them first.",
                409,
                [{"pending_distributions": pending}],
            )
        # Completed distributions stay as history (provider_id/recipient_id become NULL).
        db.execute(f"DELETE FROM {table} WHERE id = ?", (party_id,))


# ---------------------------------------------------------------- distributions
def list_distributions(db, status=None):
    if status:
        rows = db.execute(
            "SELECT * FROM distributions WHERE status = ? ORDER BY id", (status,)
        ).fetchall()
    else:
        rows = db.execute("SELECT * FROM distributions ORDER BY id").fetchall()
    return [distribution_to_json(row) for row in rows]


def get_distribution_row(db, distribution_id):
    row = db.execute("SELECT * FROM distributions WHERE id = ?", (distribution_id,)).fetchone()
    if row is None:
        raise ApiError("DISTRIBUTION_NOT_FOUND", f"Distribution {distribution_id} was not found.", 404)
    return row


def create_distribution(db, clean):
    """Enforces: provider stock limit, recipient need limit, no duplicate match."""
    with transaction(db):
        provider = get_party_row(db, "provider", clean["providerId"])
        recipient = get_party_row(db, "recipient", clean["recipientId"])

        if clean["matchId"] and db.execute(
            "SELECT 1 FROM distributions WHERE match_id = ?", (clean["matchId"],)
        ).fetchone():
            raise ApiError("DUPLICATE_MATCH", "This match has already been added to Distribution.", 409)

        quantity = clean["quantity"]
        provider_left = float(provider["quantity"]) - allocated_quantity(db, "provider", provider["id"])
        if quantity > provider_left + EPSILON:
            raise ApiError(
                "PROVIDER_STOCK_EXCEEDED",
                f"{provider['name']} only has {_num(max(provider_left, 0))} kg left to allocate.",
                409,
                [{"constraint": "provider_stock_limit", "available": _num(max(provider_left, 0)),
                  "requested": _num(quantity)}],
            )
        recipient_left = float(recipient["quantity"]) - allocated_quantity(db, "recipient", recipient["id"])
        if quantity > recipient_left + EPSILON:
            raise ApiError(
                "RECIPIENT_NEED_EXCEEDED",
                f"{recipient['name']} only needs {_num(max(recipient_left, 0))} kg more.",
                409,
                [{"constraint": "recipient_need_limit", "remaining_need": _num(max(recipient_left, 0)),
                  "requested": _num(quantity)}],
            )

        try:
            cursor = db.execute(
                """INSERT INTO distributions
                   (match_id, provider_id, recipient_id, provider_name, recipient_name,
                    food, quantity, location, status, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)""",
                (clean["matchId"], provider["id"], recipient["id"], provider["name"],
                 recipient["name"], provider["food"], quantity, provider["location"], _now()),
            )
        except sqlite3.IntegrityError:
            raise ApiError("DUPLICATE_MATCH", "This match has already been added to Distribution.", 409)
        new_id = cursor.lastrowid
    return distribution_to_json(get_distribution_row(db, new_id))


def update_distribution_status(db, distribution_id, status):
    with transaction(db):
        row = get_distribution_row(db, distribution_id)
        if row["status"] == status:
            return distribution_to_json(row)
        if row["status"] == "Completed":
            raise ApiError(
                "INVALID_STATUS_TRANSITION",
                "A completed distribution cannot be moved back to Pending.",
                409,
            )
        db.execute(
            "UPDATE distributions SET status = 'Completed', completed_at = ? WHERE id = ?",
            (_now(), distribution_id),
        )
    return distribution_to_json(get_distribution_row(db, distribution_id))


def delete_distribution(db, distribution_id):
    get_distribution_row(db, distribution_id)
    db.execute("DELETE FROM distributions WHERE id = ?", (distribution_id,))


# ---------------------------------------------------------------- analysis runs
def save_analysis_run(db, input_summary, result, duration_ms):
    cursor = db.execute(
        "INSERT INTO analysis_runs (created_at, duration_ms, input_json, result_json) VALUES (?, ?, ?, ?)",
        (_now(), duration_ms, json.dumps(input_summary, ensure_ascii=False),
         json.dumps(result, ensure_ascii=False)),
    )
    return cursor.lastrowid


def latest_analysis_run(db):
    row = db.execute("SELECT * FROM analysis_runs ORDER BY id DESC LIMIT 1").fetchone()
    if row is None:
        return None
    return {
        "run_id": row["id"],
        "created_at": row["created_at"],
        "duration_ms": row["duration_ms"],
        "result": json.loads(row["result_json"]),
    }
