"""Map data (owned by the backend): locations from the database + routes between real pairs.

Routes come from, in order of preference:
  1. csp.assignments that carry provider_id + recipient_id  (routes_source = "csp_assignments")
  2. Pending distributions stored in the database           (routes_source = "pending_distributions")
Distance is STRAIGHT-LINE (haversine) and duration is an ESTIMATE from AVG_SPEED_KMH. Both are
labelled in each route (distance_type / duration_type), never presented as road routing.
"""
from ..geo import estimate_duration_min, haversine_km
from .context import location_id


def build_locations(providers, recipients):
    locations, warnings = {}, []
    for kind, parties in (("provider", providers), ("recipient", recipients)):
        for party in parties:
            lat, lng = party.get("latitude"), party.get("longitude")
            if lat is None or lng is None:
                warnings.append(
                    f"{kind.capitalize()} '{party.get('name')}' (location '{party.get('location')}') "
                    "has no coordinates and was left off the map. Add latitude/longitude or use a known city."
                )
                continue
            loc_id = location_id(kind, party["id"])
            entry = {
                "id": loc_id,
                "name": party.get("name"),
                "type": kind,
                "latitude": lat,
                "longitude": lng,
                "address": party.get("location"),
                "food": party.get("food"),
                "coordinatesSource": party.get("coordinatesSource"),
            }
            entry["availableFood" if kind == "provider" else "requiredFood"] = party.get("quantity")
            locations[loc_id] = entry
    return locations, warnings


def _pairs_from_csp(csp_result):
    assignments = csp_result.get("assignments") if isinstance(csp_result, dict) else None
    pairs = []
    for item in assignments or []:
        if isinstance(item, dict) and item.get("provider_id") is not None and item.get("recipient_id") is not None:
            pairs.append((item["provider_id"], item["recipient_id"], item.get("quantity"), item.get("food")))
    return pairs


def _pairs_from_distributions(distributions):
    return [
        (d["providerId"], d["recipientId"], d["quantity"], d["food"])
        for d in distributions
        if d["status"] == "Pending" and d["providerId"] is not None and d["recipientId"] is not None
    ]


def build_routes(locations, distributions, csp_result, avg_speed_kmh):
    pairs, source = _pairs_from_csp(csp_result), "csp_assignments"
    if not pairs:
        pairs, source = _pairs_from_distributions(distributions), "pending_distributions"
    if not pairs:
        return [], "none"

    merged = {}
    for provider_id, recipient_id, quantity, food in pairs:
        src, dst = location_id("provider", provider_id), location_id("recipient", recipient_id)
        if src not in locations or dst not in locations:
            continue
        route = merged.setdefault((src, dst), {"quantity": 0, "foods": []})
        route["quantity"] += quantity or 0
        if food and food not in route["foods"]:
            route["foods"].append(food)

    routes = []
    for (src, dst), info in merged.items():
        a, b = locations[src], locations[dst]
        if (a["latitude"], a["longitude"]) == (b["latitude"], b["longitude"]):
            # Same point (typically two parties in the same city, both placed at the city centre):
            # the real distance is unknown, so say so instead of reporting a fake "0 km".
            km = minutes = None
            distance_type = "unknown_same_location"
        else:
            km = round(haversine_km(a["latitude"], a["longitude"], b["latitude"], b["longitude"]), 2)
            minutes = estimate_duration_min(km, avg_speed_kmh)
            distance_type = "straight_line"
        routes.append(
            {
                "id": f"route-{src}-{dst}",
                "name": f"{a['name']} → {b['name']}",
                "from": src,
                "to": dst,
                "path": [src, dst],
                "distance": f"{km:g} km" if km is not None else None,
                "duration": f"{minutes} min" if minutes is not None else None,
                "distance_km": km,
                "duration_min": minutes,
                "distance_type": distance_type,
                "duration_type": "estimated" if minutes is not None else None,
                "quantity": info["quantity"],
                "food": ", ".join(info["foods"]) or None,
            }
        )
    return routes, source if routes else "none"
