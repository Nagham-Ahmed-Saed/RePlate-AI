# RePlate AI — API Contract

Base URL (dev): `http://localhost:8000` · JSON only · samples come from the running backend (some fields shortened).

## Units (also returned in `meta.units`)
| Value | Unit |
|---|---|
| quantity | kg |
| distance | km (straight-line, see `distance_type`) |
| duration | min (estimated from `AVG_SPEED_KMH`, see `duration_type`) |
| dates | ISO `YYYY-MM-DD`; timestamps ISO-8601 UTC |

## Envelope (every endpoint)
```jsonc
// success
{ "success": true,  "data": <payload>, "error": null, "meta": { } }
// error
{ "success": false, "data": null,
  "error": { "code": "VALIDATION_ERROR", "message": "Invalid input.",
             "details": [ { "field": "quantity", "message": "quantity must be a number greater than 0 (max 1000000)." } ] },
  "meta": { } }
```
Empty results keep the same shape (`[]`, `null` for a section with no result) — never a missing key.

## Endpoints
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | liveness + database check |
| GET / POST | `/api/providers` | list / create |
| GET / PUT / DELETE | `/api/providers/{id}` | read / replace / delete |
| GET / POST | `/api/recipients` | list / create |
| GET / PUT / DELETE | `/api/recipients/{id}` | read / replace / delete |
| GET / POST | `/api/distributions` (`?status=Pending\|Completed`) | list / create |
| PATCH | `/api/distributions/{id}` body `{"status":"Completed"}` | mark delivered |
| DELETE | `/api/distributions/{id}` | remove (frees the stock) |
| POST | `/api/analysis/run` | run all AI modules + build map data |
| GET | `/api/analysis/latest` | last stored analysis result |
| GET | `/api/map` | locations + routes from the database only |

Single endpoint for all algorithms: `POST /api/analysis/run` returns every section; each section has its own status in `meta.modules`.

## Provider / Recipient
Request (`POST`, `PUT` = full replacement):
```json
{ "name": "Green Restaurant", "type": "Restaurant", "location": "Tanta",
  "food": "Cooked meals", "quantity": 40, "expiry": "2026-12-01" }
```
Recipients use `neededBy` instead of `expiry`. Optional: `latitude` + `longitude` (send both).
`type`: providers `Restaurant | Hotel | Bakery | Supermarket`; recipients `Charity | Care Home | Community Kitchen | Other`.
Dates in the past are rejected (set `ALLOW_PAST_DATES=true` to load old datasets).

Response item:
```json
{ "id": 1, "name": "Green Restaurant", "type": "Restaurant", "location": "Tanta",
  "food": "Cooked meals", "quantity": 40, "expiry": "2026-12-01",
  "latitude": 30.7865, "longitude": 31.0004, "coordinatesSource": "city_lookup",
  "createdAt": "2026-11-29T20:42:35+00:00", "updatedAt": "2026-11-29T20:42:35+00:00" }
```
`coordinatesSource`: `provided` (sent by the client) · `city_lookup` (approximate city centre from `location`, ~30 Egyptian cities, Arabic + English) · `null` (unknown city → not drawn on the map, a warning is returned).

## Distribution
Request: `{ "providerId": 1, "recipientId": 1, "quantity": 30, "matchId": "1-1" }` (`matchId` optional, unique).
Name, food and location are copied from the provider/recipient by the server.
```json
{ "id": 1, "matchId": "1-1", "providerId": 1, "recipientId": 1,
  "providerName": "Green Restaurant", "recipientName": "Hope Charity",
  "food": "Cooked meals", "quantity": 30, "location": "Tanta",
  "status": "Pending", "createdAt": "…", "completedAt": null }
```
Constraints enforced by the backend (HTTP 409 with the reason in `error`):
| Rule | Code |
|---|---|
| sum allocated from a provider ≤ its stock | `PROVIDER_STOCK_EXCEEDED` |
| sum allocated to a recipient ≤ its need | `RECIPIENT_NEED_EXCEEDED` |
| same `matchId` cannot be added twice | `DUPLICATE_MATCH` |
| Pending → Completed only | `INVALID_STATUS_TRANSITION` |
| cannot lower a quantity below what is already allocated | `QUANTITY_BELOW_ALLOCATED` |
| cannot delete a provider/recipient with Pending distributions (Completed ones stay as history) | `HAS_PENDING_DISTRIBUTIONS` |

## POST /api/analysis/run
Request: `{ "providers": [], "recipients": [] }`
- both empty/missing → the backend reads the database;
- non-empty → those objects are validated (same rules, `id` required, past dates allowed) and used as input.
- no providers or no recipients → `422 EMPTY_INPUT`.

Response `data` (sections owned by the AI teams are `null` until their module returns a result — **never placeholder numbers**):
```jsonc
{
  "supervised": null, "clustering": null, "search": null, "csp": null, "traditionalVsAI": null,
  "map": {
    "locations": [ { "id": "p1", "name": "Green Restaurant", "type": "provider",
                     "latitude": 30.7865, "longitude": 31.0004, "address": "Tanta",
                     "food": "Cooked meals", "coordinatesSource": "city_lookup", "availableFood": 40 } ],
    "routes": [ { "id": "route-p3-r4", "name": "Nile Bakery → Mansoura Food Bank",
                  "from": "p3", "to": "r4", "path": ["p3", "r4"],
                  "distance": "111.65 km", "duration": "168 min", "distance_km": 111.65, "duration_min": 168,
                  "distance_type": "straight_line", "duration_type": "estimated",
                  "quantity": 20, "food": "Bread" } ]
  }
}
```
Location ids: provider `p<id>`, recipient `r<id>`; recipients carry `requiredFood` instead of `availableFood`; route `path` = location ids.
If two parties share the same point (same city, no exact coordinates) the route has `distance`/`distance_km`/`duration_min` = `null` and `distance_type: "unknown_same_location"` instead of a fake 0 km.
Routes come from `csp.assignments` (when they include `provider_id` + `recipient_id`) or else from Pending distributions (`meta.routes_source`).

Response `meta`:
```json
{ "units": { "quantity": "kg", "distance": "km", "duration": "min" },
  "generated_at": "2026-11-29T20:42:45+00:00", "duration_ms": 0, "run_id": 2,
  "input": { "source": "database", "providers": 5, "recipients": 5 },
  "modules": {
    "supervised": { "status": "not_implemented", "message": "Supervised Learning module is not implemented yet.", "duration_ms": 0 },
    "map":        { "status": "ok", "message": null, "duration_ms": 0 } },
  "routes_source": "pending_distributions",
  "warnings": [] }
```
`modules.<key>.status`: `ok` · `empty` (module returned `None`) · `not_implemented` · `error` (message = exception; other modules are unaffected).

## Error codes
`VALIDATION_ERROR` 422 · `EMPTY_INPUT` 422 · `INVALID_JSON` 400 · `NOT_FOUND` / `PROVIDER_NOT_FOUND` / `RECIPIENT_NOT_FOUND` / `DISTRIBUTION_NOT_FOUND` / `NO_ANALYSIS_YET` 404 · `METHOD_NOT_ALLOWED` 405 · `INTERNAL_ERROR` 500 · the 409 codes in the table above.

## CORS
Allowed origins come from `CORS_ORIGINS` (default `http://localhost:5173,http://127.0.0.1:5173`).
