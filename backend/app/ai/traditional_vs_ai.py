"""TRADITIONAL vs AI comparison.

Compares the allocation made by the CSP module (min-cost max-flow with constraints, from
`context.results["csp"]`) with a naive baseline run on exactly the same data.

Baseline ("Traditional Method") = first-come, first-served: recipients are served in the order
they were registered, and each one takes food from the first provider (in registration order)
that still has stock of the same food type and food that is not already expired. It does NOT
look at how soon the food expires, how urgent the recipient is, or how far the delivery is.

Metrics (computed the same way for both methods, from the assignments only):
  foodDistributed     kg delivered.
  deliveryCost        km: sum of the straight-line (haversine) distance of every assignment.
                      None when an assignment has no coordinates (never guessed). Two parties in
                      the same city share the city-centre point, so their distance counts as 0.
  foodWaste           % of the total surplus that is left undistributed AND expires within
                      EXPIRY_RISK_DAYS days (or is expired / has no valid date), so it is likely
                      to be thrown away.
  demandSatisfaction  % of the total requested food that was delivered.

Returns None when the CSP result is missing or there is no surplus or no demand, never
placeholder numbers.
"""
from datetime import date

from app.geo import haversine_km

from .csp import EPSILON, _food_key, _get_id, _get_provider_id, _get_recipient_id, _parse_date, _to_number

EXPIRY_RISK_DAYS = 2


def _remaining(items, existing_by_id):
    remaining = {}
    for item in items:
        item_id = _get_id(item)
        remaining[item_id] = max(0.0, _to_number(item.get("quantity")) - existing_by_id.get(item_id, 0.0))
    return remaining


def _existing_totals(distributions):
    by_provider, by_recipient = {}, {}
    for distribution in distributions:
        quantity = _to_number(distribution.get("quantity", 0))
        provider_id, recipient_id = _get_provider_id(distribution), _get_recipient_id(distribution)
        if provider_id is not None:
            by_provider[provider_id] = by_provider.get(provider_id, 0.0) + quantity
        if recipient_id is not None:
            by_recipient[recipient_id] = by_recipient.get(recipient_id, 0.0) + quantity
    return by_provider, by_recipient


def _traditional_assignments(providers, recipients, stock, demand, today):
    stock, demand = dict(stock), dict(demand)
    assignments = []
    for recipient in recipients:
        recipient_id = _get_id(recipient)
        for provider in providers:
            provider_id = _get_id(provider)
            if demand[recipient_id] <= EPSILON:
                break
            if stock[provider_id] <= EPSILON:
                continue
            if _food_key(provider.get("food")) != _food_key(recipient.get("food")):
                continue
            expiry = _parse_date(provider.get("expiry"))
            if expiry is None or expiry < today:
                continue
            quantity = min(stock[provider_id], demand[recipient_id])
            stock[provider_id] -= quantity
            demand[recipient_id] -= quantity
            assignments.append({
                "id": f"t-{len(assignments) + 1}",
                "provider_id": provider_id,
                "recipient_id": recipient_id,
                "provider_name": provider.get("name", "Unknown"),
                "recipient_name": recipient.get("name", "Unknown"),
                "food": provider.get("food"),
                "quantity": round(quantity, 6),
            })
    return assignments


def _distance_km(locations, assignment):
    src = locations.get(f"p{assignment['provider_id']}")
    dst = locations.get(f"r{assignment['recipient_id']}")
    if not src or not dst:
        return None
    return haversine_km(src["latitude"], src["longitude"], dst["latitude"], dst["longitude"])


def _metrics(assignments, providers, stock, total_demand, locations, today):
    distributed = sum(a["quantity"] for a in assignments)

    distances = [_distance_km(locations, a) for a in assignments]
    cost = None if any(d is None for d in distances) else round(sum(distances), 1)

    used = {}
    for a in assignments:
        used[a["provider_id"]] = used.get(a["provider_id"], 0.0) + a["quantity"]
    total_stock = sum(stock.values())
    at_risk = 0.0
    for provider in providers:
        provider_id = _get_id(provider)
        leftover = max(0.0, stock[provider_id] - used.get(provider_id, 0.0))
        expiry = _parse_date(provider.get("expiry"))
        if expiry is None or (expiry - today).days <= EXPIRY_RISK_DAYS:
            at_risk += leftover

    return {
        "foodDistributed": round(distributed, 1),
        "deliveryCost": cost,
        "foodWaste": round(at_risk / total_stock * 100, 1),
        "demandSatisfaction": round(distributed / total_demand * 100, 1),
    }


def _clean_ai_assignments(csp_assignments):
    return [
        {
            "id": f"a-{index}",
            "provider_id": a.get("provider_id"),
            "recipient_id": a.get("recipient_id"),
            "provider_name": a.get("provider_name"),
            "recipient_name": a.get("recipient_name"),
            "food": a.get("food"),
            "quantity": a.get("quantity"),
        }
        for index, a in enumerate(csp_assignments, start=1)
    ]


def run(context):
    csp_result = context.results.get("csp") if getattr(context, "results", None) else None
    if not isinstance(csp_result, dict) or not isinstance(csp_result.get("assignments"), list):
        return None

    providers, recipients = context.providers or [], context.recipients or []
    by_provider, by_recipient = _existing_totals(context.distributions or [])
    stock = _remaining(providers, by_provider)
    demand = _remaining(recipients, by_recipient)
    total_demand, total_stock = sum(demand.values()), sum(stock.values())
    if total_demand <= EPSILON or total_stock <= EPSILON:
        return None

    today = date.today()
    locations = getattr(context, "locations", None) or {}
    traditional = _traditional_assignments(providers, recipients, stock, demand, today)
    ai = _clean_ai_assignments(csp_result["assignments"])

    return {
        "traditional": {
            "label": "Traditional Method",
            "description": "First-come, first-served: no expiry priority, no urgency, no distance.",
            "metrics": _metrics(traditional, providers, stock, total_demand, locations, today),
            "assignments": traditional,
        },
        "ai": {
            "label": "AI Optimization",
            "description": "Min-cost max-flow with constraints: nearest expiry first, then most urgent recipient.",
            "metrics": _metrics(ai, providers, stock, total_demand, locations, today),
            "assignments": ai,
        },
    }
