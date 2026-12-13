"""SQLite access (standard library only). One connection per request."""
import sqlite3
from contextlib import contextmanager
from pathlib import Path

from flask import current_app, g

from .config import resolve_db_path

SCHEMA_FILE = Path(__file__).resolve().parent / "schema.sql"


def _connect(db_path):
    path = resolve_db_path(db_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    # isolation_level=None -> autocommit; transactions are explicit (see transaction()).
    conn = sqlite3.connect(str(path), isolation_level=None, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    return conn


def get_db():
    if "db" not in g:
        g.db = _connect(current_app.config["DATABASE_PATH"])
    return g.db


def close_db(_error=None):
    conn = g.pop("db", None)
    if conn is not None:
        conn.close()


def init_db(db_path):
    conn = _connect(db_path)
    try:
        conn.executescript(SCHEMA_FILE.read_text(encoding="utf-8"))
    finally:
        conn.close()


@contextmanager
def transaction(conn):
    """BEGIN IMMEDIATE so check-then-write sequences (stock limits) cannot race."""
    conn.execute("BEGIN IMMEDIATE")
    try:
        yield conn
    except BaseException:
        conn.execute("ROLLBACK")
        raise
    else:
        conn.execute("COMMIT")
