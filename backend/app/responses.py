"""Standard response envelope (matches src/utils/apiResponse.js in the frontend).

Success: {"success": true,  "data": ..., "error": null, "meta": {...}}
Error:   {"success": false, "data": null, "error": {"code", "message", "details"}, "meta": {}}
"""
from flask import jsonify


class ApiError(Exception):
    def __init__(self, code, message, status=400, details=None):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status
        self.details = details if details is not None else []


def ok(data, meta=None, status=200):
    response = jsonify({"success": True, "data": data, "error": None, "meta": meta or {}})
    response.status_code = status
    return response


def fail(code, message, status=400, details=None):
    response = jsonify(
        {
            "success": False,
            "data": None,
            "error": {"code": code, "message": message, "details": details or []},
            "meta": {},
        }
    )
    response.status_code = status
    return response
