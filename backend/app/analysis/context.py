"""AnalysisContext: everything an AI module receives in run(context)."""
from dataclasses import dataclass, field


def location_id(kind, party_id):
    """Stable id used on the map and in search graphs: provider 3 -> "p3", recipient 3 -> "r3"."""
    return f"{'p' if kind == 'provider' else 'r'}{party_id}"


@dataclass
class AnalysisContext:
    providers: list          # dicts: id, name, type, location, food, quantity(kg), expiry, latitude, longitude
    recipients: list         # dicts: id, name, type, location, food, quantity(kg), neededBy, latitude, longitude
    distributions: list      # existing allocations (Pending + Completed) from the database
    locations: dict          # {"p1": {...}, "r1": {...}} only parties that have coordinates
    settings: dict           # {"units": {...}, "avg_speed_kmh": 40.0}
    results: dict = field(default_factory=dict)  # outputs of modules that already ran, by response key
