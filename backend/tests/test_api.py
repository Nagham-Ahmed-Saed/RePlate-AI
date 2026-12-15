import os
import sys
import tempfile
import unittest
from datetime import date, timedelta
from types import SimpleNamespace
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import create_app  # noqa: E402
from app import ai  # noqa: E402

FUTURE = (date.today() + timedelta(days=5)).isoformat()
PAST = (date.today() - timedelta(days=2)).isoformat()


def provider(**kw):
    base = {"name": "Green Restaurant", "type": "Restaurant", "location": "Tanta",
            "food": "Cooked meals", "quantity": 25, "expiry": FUTURE}
    return {**base, **kw}


def recipient(**kw):
    base = {"name": "Hope Charity", "type": "Charity", "location": "Tanta",
            "food": "Cooked meals", "quantity": 30, "neededBy": FUTURE}
    return {**base, **kw}


class ApiTestCase(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.app = create_app({"DATABASE_PATH": os.path.join(self.tmp.name, "test.db"), "TESTING": True,
                               "CORS_ORIGINS": ["http://localhost:5173"]})
        self.client = self.app.test_client()

    def tearDown(self):
        self.tmp.cleanup()

    def post(self, url, body):
        return self.client.post(url, json=body)

    def make_provider(self, **kw):
        r = self.post("/api/providers", provider(**kw))
        self.assertEqual(r.status_code, 201, r.get_json())
        return r.get_json()["data"]

    def make_recipient(self, **kw):
        r = self.post("/api/recipients", recipient(**kw))
        self.assertEqual(r.status_code, 201, r.get_json())
        return r.get_json()["data"]


class PartyTests(ApiTestCase):
    def test_create_list_get_update_delete(self):
        created = self.make_provider()
        self.assertEqual(created["quantity"], 25)
        self.assertEqual(created["expiry"], FUTURE)
        self.assertEqual(created["coordinatesSource"], "city_lookup")
        self.assertAlmostEqual(created["latitude"], 30.7865, places=3)

        listed = self.client.get("/api/providers").get_json()
        self.assertTrue(listed["success"])
        self.assertEqual(listed["meta"]["count"], 1)

        updated = self.client.put(f"/api/providers/{created['id']}", json=provider(quantity=40, location="Cairo")).get_json()
        self.assertEqual(updated["data"]["quantity"], 40)
        self.assertAlmostEqual(updated["data"]["latitude"], 30.0444, places=3)  # re-resolved for new city

        self.assertEqual(self.client.delete(f"/api/providers/{created['id']}").status_code, 200)
        self.assertEqual(self.client.get(f"/api/providers/{created['id']}").status_code, 404)

    def test_recipient_uses_needed_by(self):
        created = self.make_recipient()
        self.assertEqual(created["neededBy"], FUTURE)
        self.assertNotIn("expiry", created)

    def test_validation_errors_are_per_field(self):
        r = self.post("/api/providers", {"name": " ", "type": "Spaceship", "quantity": -3, "expiry": "nope"})
        body = r.get_json()
        self.assertEqual(r.status_code, 422)
        self.assertFalse(body["success"])
        self.assertEqual(body["error"]["code"], "VALIDATION_ERROR")
        fields = {d["field"] for d in body["error"]["details"]}
        self.assertTrue({"name", "type", "location", "food", "quantity", "expiry"} <= fields)

    def test_rejects_past_dates_and_bool_quantity(self):
        self.assertEqual(self.post("/api/providers", provider(expiry=PAST)).status_code, 422)
        self.assertEqual(self.post("/api/providers", provider(quantity=True)).status_code, 422)
        self.assertEqual(self.post("/api/providers", provider(quantity="25")).status_code, 422)

    def test_explicit_coordinates_win_and_must_be_paired(self):
        c = self.make_provider(latitude=31.0, longitude=30.5)
        self.assertEqual((c["latitude"], c["longitude"], c["coordinatesSource"]), (31.0, 30.5, "provided"))
        self.assertEqual(self.post("/api/providers", provider(latitude=31.0)).status_code, 422)
        self.assertEqual(self.post("/api/providers", provider(latitude=99, longitude=30)).status_code, 422)

    def test_unknown_city_has_no_coordinates(self):
        c = self.make_provider(location="Nowhereville")
        self.assertIsNone(c["latitude"])
        self.assertIsNone(c["coordinatesSource"])

    def test_arabic_city_lookup(self):
        c = self.make_recipient(location="طنطا")
        self.assertAlmostEqual(c["latitude"], 30.7865, places=3)

    def test_invalid_json_and_404_use_envelope(self):
        r = self.client.post("/api/providers", data="{bad", content_type="application/json")
        self.assertEqual(r.status_code, 400)
        self.assertEqual(r.get_json()["error"]["code"], "INVALID_JSON")
        r = self.client.get("/api/nope")
        self.assertEqual(r.status_code, 404)
        self.assertEqual(r.get_json()["error"]["code"], "NOT_FOUND")

    def test_cors_headers(self):
        r = self.client.get("/api/health", headers={"Origin": "http://localhost:5173"})
        self.assertEqual(r.headers["Access-Control-Allow-Origin"], "http://localhost:5173")
        r = self.client.options("/api/providers", headers={"Origin": "http://localhost:5173",
                                                           "Access-Control-Request-Method": "POST"})
        self.assertIn("POST", r.headers["Access-Control-Allow-Methods"])
        r = self.client.get("/api/health", headers={"Origin": "http://evil.example"})
        self.assertNotIn("Access-Control-Allow-Origin", r.headers)


class DistributionTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.p = self.make_provider(quantity=25)
        self.r = self.make_recipient(quantity=30)

    def create(self, quantity, **kw):
        return self.post("/api/distributions", {"providerId": self.p["id"], "recipientId": self.r["id"],
                                                "quantity": quantity, **kw})

    def test_create_derives_names_and_starts_pending(self):
        r = self.create(10, matchId="m1")
        d = r.get_json()["data"]
        self.assertEqual(r.status_code, 201)
        self.assertEqual((d["providerName"], d["recipientName"], d["status"], d["food"], d["location"]),
                         ("Green Restaurant", "Hope Charity", "Pending", "Cooked meals", "Tanta"))

    def test_provider_stock_limit(self):
        self.assertEqual(self.create(20).status_code, 201)
        r = self.create(10)  # 20 + 10 > 25
        self.assertEqual(r.status_code, 409)
        self.assertEqual(r.get_json()["error"]["code"], "PROVIDER_STOCK_EXCEEDED")
        self.assertEqual(r.get_json()["error"]["details"][0]["available"], 5)

    def test_recipient_need_limit(self):
        big = self.make_provider(quantity=100, name="Big Hotel")
        small = self.make_recipient(quantity=10, name="Small Kitchen")
        r = self.post("/api/distributions", {"providerId": big["id"], "recipientId": small["id"], "quantity": 11})
        self.assertEqual(r.get_json()["error"]["code"], "RECIPIENT_NEED_EXCEEDED")

    def test_duplicate_match_rejected(self):
        self.assertEqual(self.create(5, matchId="same").status_code, 201)
        r = self.create(5, matchId="same")
        self.assertEqual((r.status_code, r.get_json()["error"]["code"]), (409, "DUPLICATE_MATCH"))

    def test_unknown_provider_404_and_bad_quantity_422(self):
        r = self.post("/api/distributions", {"providerId": 999, "recipientId": self.r["id"], "quantity": 1})
        self.assertEqual((r.status_code, r.get_json()["error"]["code"]), (404, "PROVIDER_NOT_FOUND"))
        self.assertEqual(self.create(0).status_code, 422)

    def test_status_transitions(self):
        d = self.create(5).get_json()["data"]
        done = self.client.patch(f"/api/distributions/{d['id']}", json={"status": "Completed"}).get_json()["data"]
        self.assertEqual(done["status"], "Completed")
        self.assertIsNotNone(done["completedAt"])
        r = self.client.patch(f"/api/distributions/{d['id']}", json={"status": "Pending"})
        self.assertEqual(r.get_json()["error"]["code"], "INVALID_STATUS_TRANSITION")
        self.assertEqual(self.client.patch(f"/api/distributions/{d['id']}", json={"status": "x"}).status_code, 422)

    def test_delete_distribution_frees_stock(self):
        d = self.create(25).get_json()["data"]
        self.assertEqual(self.create(1).status_code, 409)
        self.client.delete(f"/api/distributions/{d['id']}")
        self.assertEqual(self.create(1).status_code, 201)

    def test_cannot_delete_party_with_pending_but_history_survives(self):
        d = self.create(5).get_json()["data"]
        r = self.client.delete(f"/api/providers/{self.p['id']}")
        self.assertEqual((r.status_code, r.get_json()["error"]["code"]), (409, "HAS_PENDING_DISTRIBUTIONS"))
        self.client.patch(f"/api/distributions/{d['id']}", json={"status": "Completed"})
        self.assertEqual(self.client.delete(f"/api/providers/{self.p['id']}").status_code, 200)
        kept = self.client.get("/api/distributions").get_json()["data"][0]
        self.assertEqual(kept["providerName"], "Green Restaurant")
        self.assertIsNone(kept["providerId"])

    def test_cannot_shrink_quantity_below_allocated(self):
        self.create(20)
        r = self.client.put(f"/api/providers/{self.p['id']}", json=provider(quantity=10))
        self.assertEqual((r.status_code, r.get_json()["error"]["code"]), (409, "QUANTITY_BELOW_ALLOCATED"))


def _no_ai_pipeline():
    """Every module returns None, so routes fall back to the pending distributions."""
    empty = SimpleNamespace(run=lambda ctx: None)
    return [(k, empty) for k in ("supervised", "clustering", "search", "csp")]


class AnalysisTests(ApiTestCase):
    def test_empty_input_is_rejected_clearly(self):
        r = self.post("/api/analysis/run", {"providers": [], "recipients": []})
        self.assertEqual((r.status_code, r.get_json()["error"]["code"]), (422, "EMPTY_INPUT"))

    def test_run_uses_database_when_body_is_empty(self):
        self.make_provider()
        self.make_recipient(location="Cairo")
        r = self.post("/api/analysis/run", {"providers": [], "recipients": []})
        body = r.get_json()
        self.assertEqual(r.status_code, 200, body)
        self.assertEqual(body["meta"]["input"], {"source": "database", "providers": 1, "recipients": 1})
        self.assertEqual(body["meta"]["units"], {"quantity": "kg", "distance": "km", "duration": "min"})
        self.assertEqual(len(body["data"]["map"]["locations"]), 2)

    def test_traditional_vs_ai_is_computed_from_real_assignments(self):
        self.make_provider()
        self.make_recipient()
        body = self.post("/api/analysis/run", {}).get_json()
        self.assertEqual(body["meta"]["modules"]["traditionalVsAI"]["status"], "ok")
        comparison = body["data"]["traditionalVsAI"]
        for side in ("traditional", "ai"):
            self.assertEqual(set(comparison[side]["metrics"]),
                             {"foodDistributed", "deliveryCost", "foodWaste", "demandSatisfaction"})

    def test_modules_without_enough_data_return_null_not_fake_data(self):
        # supervised needs >= 6 recipients: with 1 it must say "empty", never invent numbers.
        self.make_provider()
        self.make_recipient()
        body = self.post("/api/analysis/run", {}).get_json()
        self.assertIsNone(body["data"]["supervised"])
        self.assertEqual(body["meta"]["modules"]["supervised"]["status"], "empty")

    def test_payload_mode_validates_and_uses_body(self):
        body = {"providers": [{**provider(), "id": 7}], "recipients": [{**recipient(), "id": 9}]}
        out = self.post("/api/analysis/run", body).get_json()
        ids = {loc["id"] for loc in out["data"]["map"]["locations"]}
        self.assertEqual(ids, {"p7", "r9"})
        self.assertEqual(out["meta"]["input"]["source"], "request_body")
        bad = self.post("/api/analysis/run", {"providers": [{"id": 1, "name": "x"}], "recipients": [recipient()]})
        self.assertEqual(bad.status_code, 422)
        self.assertTrue(bad.get_json()["error"]["details"][0]["field"].startswith("providers[0]."))

    def test_map_routes_come_from_pending_distributions(self):
        p, r = self.make_provider(location="Tanta"), self.make_recipient(location="Cairo")
        self.post("/api/distributions", {"providerId": p["id"], "recipientId": r["id"], "quantity": 10})
        with mock.patch("app.analysis.service.PIPELINE", _no_ai_pipeline()):
            out = self.post("/api/analysis/run", {}).get_json()
        route = out["data"]["map"]["routes"][0]
        self.assertEqual(route["path"], [f"p{p['id']}", f"r{r['id']}"])
        self.assertEqual(out["meta"]["routes_source"], "pending_distributions")
        self.assertTrue(84 < route["distance_km"] < 88)  # Tanta -> Cairo straight line ~ 85.5 km
        self.assertEqual((route["distance_type"], route["duration_type"]), ("straight_line", "estimated"))
        self.assertEqual(route["distance"], f"{route['distance_km']:g} km")

    def test_same_location_route_has_unknown_distance_not_zero(self):
        p, r = self.make_provider(location="Cairo"), self.make_recipient(location="Cairo")
        self.post("/api/distributions", {"providerId": p["id"], "recipientId": r["id"], "quantity": 5})
        with mock.patch("app.analysis.service.PIPELINE", _no_ai_pipeline()):
            route = self.post("/api/analysis/run", {}).get_json()["data"]["map"]["routes"][0]
        self.assertIsNone(route["distance"])
        self.assertIsNone(route["distance_km"])
        self.assertIsNone(route["duration_min"])
        self.assertEqual(route["distance_type"], "unknown_same_location")
        # exact coordinates make the distance known again
        p2 = self.make_provider(location="Cairo", latitude=30.00, longitude=31.20, name="Exact Hotel")
        self.post("/api/distributions", {"providerId": p2["id"], "recipientId": r["id"], "quantity": 5})
        with mock.patch("app.analysis.service.PIPELINE", _no_ai_pipeline()):
            routes = self.post("/api/analysis/run", {}).get_json()["data"]["map"]["routes"]
        exact = [x for x in routes if x["from"] == f"p{p2['id']}"][0]
        self.assertGreater(exact["distance_km"], 0)

    def test_unknown_city_is_warned_not_hidden(self):
        self.make_provider(location="Nowhereville")
        self.make_recipient()
        out = self.post("/api/analysis/run", {}).get_json()
        self.assertEqual(len(out["data"]["map"]["locations"]), 1)
        self.assertIn("Nowhereville", out["meta"]["warnings"][0])

    def test_latest_run_is_stored(self):
        self.assertEqual(self.client.get("/api/analysis/latest").status_code, 404)
        self.make_provider()
        self.make_recipient()
        first = self.post("/api/analysis/run", {}).get_json()
        latest = self.client.get("/api/analysis/latest").get_json()
        self.assertEqual(latest["data"]["map"], first["data"]["map"])
        self.assertEqual(latest["meta"]["run_id"], first["meta"]["run_id"])

    def test_plugged_module_is_served_and_failures_are_isolated(self):
        """Simulates the AI teams: a working module, a crashing module, a numpy-like result."""
        class FakeNumber:  # behaves like numpy.float64
            def item(self):
                return 0.91

        working = SimpleNamespace(run=lambda ctx: {
            "clusters": [{"cluster_id": 1, "members_count": len(ctx.recipients),
                          "centroid": {"x": FakeNumber(), "y": float("nan")}}]})

        def boom(ctx):
            raise ValueError("model exploded")

        pipeline = [("clustering", working), ("csp", SimpleNamespace(run=boom)),
                    ("search", SimpleNamespace(run=lambda ctx: None)),
                    ("supervised", SimpleNamespace(run=lambda ctx: [1, 2]))]
        self.make_provider()
        self.make_recipient()
        with mock.patch("app.analysis.service.PIPELINE", pipeline):
            body = self.post("/api/analysis/run", {}).get_json()
        self.assertTrue(body["success"])
        self.assertEqual(body["data"]["clustering"]["clusters"][0]["centroid"], {"x": 0.91, "y": None})
        self.assertEqual(body["meta"]["modules"]["clustering"]["status"], "ok")
        self.assertEqual(body["meta"]["modules"]["csp"]["status"], "error")
        self.assertIn("model exploded", body["meta"]["modules"]["csp"]["message"])
        self.assertEqual(body["meta"]["modules"]["search"]["status"], "empty")
        self.assertEqual(body["meta"]["modules"]["supervised"]["status"], "error")
        self.assertEqual(len(body["data"]["map"]["locations"]), 2)  # map still built

    def test_csp_assignments_with_ids_drive_routes(self):
        p, r = self.make_provider(location="Tanta"), self.make_recipient(location="Alexandria")
        csp = SimpleNamespace(run=lambda ctx: {"assignments": [
            {"id": "a", "provider_name": "x", "recipient_name": "y", "food": "Bread", "quantity": 7,
             "provider_id": p["id"], "recipient_id": r["id"]}], "constraints": []})
        with mock.patch("app.analysis.service.PIPELINE", [("csp", csp)]):
            out = self.post("/api/analysis/run", {}).get_json()
        self.assertEqual(out["meta"]["routes_source"], "csp_assignments")
        self.assertEqual(out["data"]["map"]["routes"][0]["quantity"], 7)

    def test_pipeline_registry_matches_response_keys(self):
        self.assertEqual([key for key, _ in ai.PIPELINE],
                         ["supervised", "clustering", "search", "csp", "traditionalVsAI"])


if __name__ == "__main__":
    unittest.main()
