"""CRUD for providers and recipients (same handlers, parameterised by kind)."""
from flask import Blueprint, current_app, request

from .. import repositories as repo
from ..db import get_db
from ..responses import ApiError, ok
from ..validation import validate_party


def _json_body():
    body = request.get_json(silent=True)
    if body is None:
        raise ApiError("INVALID_JSON", "Request body must be valid JSON.", 400)
    return body


def _make_blueprint(kind, url_prefix):
    bp = Blueprint(f"{kind}s", __name__, url_prefix=url_prefix)
    allow_past = lambda: current_app.config["ALLOW_PAST_DATES"]  # noqa: E731

    @bp.get("")
    def list_all():
        items = repo.list_parties(get_db(), kind)
        return ok(items, {"count": len(items)})

    @bp.post("")
    def create():
        clean = validate_party(_json_body(), kind, allow_past())
        return ok(repo.create_party(get_db(), kind, clean), status=201)

    @bp.get("/<int:party_id>")
    def get_one(party_id):
        return ok(repo.party_to_json(repo.get_party_row(get_db(), kind, party_id), kind))

    @bp.put("/<int:party_id>")
    def update(party_id):
        clean = validate_party(_json_body(), kind, allow_past())
        return ok(repo.update_party(get_db(), kind, party_id, clean))

    @bp.delete("/<int:party_id>")
    def delete(party_id):
        repo.delete_party(get_db(), kind, party_id)
        return ok({"id": party_id, "deleted": True})

    # Distinct function names per blueprint are not required (endpoints are namespaced).
    return bp


providers_bp = _make_blueprint("provider", "/api/providers")
recipients_bp = _make_blueprint("recipient", "/api/recipients")
