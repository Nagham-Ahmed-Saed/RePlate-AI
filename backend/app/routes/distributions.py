from flask import Blueprint, request

from .. import repositories as repo
from ..db import get_db
from ..responses import ApiError, ok
from ..validation import validate_distribution_create, validate_distribution_update

bp = Blueprint("distributions", __name__, url_prefix="/api/distributions")


def _json_body():
    body = request.get_json(silent=True)
    if body is None:
        raise ApiError("INVALID_JSON", "Request body must be valid JSON.", 400)
    return body


@bp.get("")
def list_all():
    status = request.args.get("status")
    if status not in (None, "Pending", "Completed"):
        raise ApiError("VALIDATION_ERROR", "Invalid status filter.", 422,
                       [{"field": "status", "message": "status must be 'Pending' or 'Completed'."}])
    items = repo.list_distributions(get_db(), status)
    return ok(items, {"count": len(items)})


@bp.post("")
def create():
    clean = validate_distribution_create(_json_body())
    return ok(repo.create_distribution(get_db(), clean), status=201)


@bp.patch("/<int:distribution_id>")
def update_status(distribution_id):
    clean = validate_distribution_update(_json_body())
    return ok(repo.update_distribution_status(get_db(), distribution_id, clean["status"]))


@bp.delete("/<int:distribution_id>")
def delete(distribution_id):
    repo.delete_distribution(get_db(), distribution_id)
    return ok({"id": distribution_id, "deleted": True})
