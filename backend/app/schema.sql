CREATE TABLE IF NOT EXISTS providers (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    name                TEXT    NOT NULL,
    type                TEXT    NOT NULL,
    location            TEXT    NOT NULL,
    food                TEXT    NOT NULL,
    quantity            REAL    NOT NULL CHECK (quantity > 0),
    expiry              TEXT    NOT NULL,              -- ISO date YYYY-MM-DD
    latitude            REAL,
    longitude           REAL,
    coordinates_source  TEXT CHECK (coordinates_source IN ('provided', 'city_lookup')),
    created_at          TEXT    NOT NULL,
    updated_at          TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS recipients (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    name                TEXT    NOT NULL,
    type                TEXT    NOT NULL,
    location            TEXT    NOT NULL,
    food                TEXT    NOT NULL,
    quantity            REAL    NOT NULL CHECK (quantity > 0),
    needed_by           TEXT    NOT NULL,              -- ISO date YYYY-MM-DD
    latitude            REAL,
    longitude           REAL,
    coordinates_source  TEXT CHECK (coordinates_source IN ('provided', 'city_lookup')),
    created_at          TEXT    NOT NULL,
    updated_at          TEXT    NOT NULL
);

-- Names/food/location are snapshots so history survives deleting a provider or recipient.
CREATE TABLE IF NOT EXISTS distributions (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    match_id        TEXT UNIQUE,
    provider_id     INTEGER REFERENCES providers(id)  ON DELETE SET NULL,
    recipient_id    INTEGER REFERENCES recipients(id) ON DELETE SET NULL,
    provider_name   TEXT    NOT NULL,
    recipient_name  TEXT    NOT NULL,
    food            TEXT    NOT NULL,
    quantity        REAL    NOT NULL CHECK (quantity > 0),
    location        TEXT    NOT NULL,
    status          TEXT    NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Completed')),
    created_at      TEXT    NOT NULL,
    completed_at    TEXT
);

CREATE INDEX IF NOT EXISTS idx_distributions_provider  ON distributions(provider_id);
CREATE INDEX IF NOT EXISTS idx_distributions_recipient ON distributions(recipient_id);

CREATE TABLE IF NOT EXISTS analysis_runs (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at   TEXT    NOT NULL,
    duration_ms  INTEGER NOT NULL,
    input_json   TEXT    NOT NULL,
    result_json  TEXT    NOT NULL
);
