"""RePlate AI backend (Flask + SQLite)."""
import logging

from flask import Flask, request
from werkzeug.exceptions import HTTPException

from .config import Config
from .db import close_db, init_db
from .responses import ApiError, fail
from .routes import BLUEPRINTS

HTTP_CODES = {
    404: "NOT_FOUND",
    405: "METHOD_NOT_ALLOWED",
    413: "PAYLOAD_TOO_LARGE",
    415: "UNSUPPORTED_MEDIA_TYPE",
}


def create_app(overrides=None):
    app = Flask(__name__)
    app.config.from_object(Config)
    app.json.ensure_ascii = False
    app.json.sort_keys = False
    app.config["MAX_CONTENT_LENGTH"] = 2 * 1024 * 1024
    if overrides:
        app.config.update(overrides)

    logging.basicConfig(level=logging.INFO)
    init_db(app.config["DATABASE_PATH"])
    app.teardown_appcontext(close_db)

    for blueprint in BLUEPRINTS:
        app.register_blueprint(blueprint)

    # ---- CORS (so the Vite dev server can call the API) ----
    @app.after_request
    def add_cors_headers(response):
        origin = request.headers.get("Origin")
        allowed = app.config["CORS_ORIGINS"]
        if origin and ("*" in allowed or origin in allowed):
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Vary"] = "Origin"
            response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
            response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
            response.headers["Access-Control-Max-Age"] = "600"
        return response

    # ---- Errors always use the standard envelope ----
    @app.errorhandler(ApiError)
    def handle_api_error(error):
        return fail(error.code, error.message, error.status, error.details)

    @app.errorhandler(HTTPException)
    def handle_http_error(error):
        code = HTTP_CODES.get(error.code, "HTTP_ERROR")
        return fail(code, error.description or error.name, error.code)

    @app.errorhandler(Exception)
    def handle_unexpected(error):
        app.logger.exception("Unhandled error")
        return fail("INTERNAL_ERROR", "Unexpected server error.", 500)

    return app
