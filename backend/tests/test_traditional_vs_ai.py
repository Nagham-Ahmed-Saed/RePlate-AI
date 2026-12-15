import unittest
from datetime import date, timedelta
from types import SimpleNamespace

from app.ai import csp, traditional_vs_ai


def future(days):
    return (date.today() + timedelta(days=days)).isoformat()


def provider(pid, name, food, quantity, days):
    return {"id": pid, "name": name, "food": food, "quantity": quantity, "expiry": future(days)}


def recipient(rid, name, food, quantity, days=3):
    return {"id": rid, "name": name, "food": food, "quantity": quantity, "neededBy": future(days)}


def context(providers, recipients, locations=None, distributions=None):
    ctx = SimpleNamespace(providers=providers, recipients=recipients, distributions=distributions or [],
                          locations=locations or {}, results={})
    ctx.results["csp"] = csp.run(ctx)
    return ctx


class TraditionalVsAITests(unittest.TestCase):
    def test_returns_none_without_csp_result(self):
        ctx = SimpleNamespace(providers=[], recipients=[], distributions=[], locations={}, results={})
        self.assertIsNone(traditional_vs_ai.run(ctx))

    def test_returns_none_without_demand_or_stock(self):
        self.assertIsNone(traditional_vs_ai.run(context([provider(1, "P", "Bread", 10, 3)], [])))
        self.assertIsNone(traditional_vs_ai.run(context([], [recipient(1, "R", "Bread", 10)])))

    def test_ai_saves_food_that_expires_first(self):
        # The provider registered first expires later; first-come-first-served uses it up and leaves
        # the food that expires tomorrow to be thrown away. The AI uses the soonest expiry first.
        providers = [provider(1, "Late", "Dairy", 40, 5), provider(2, "Soon", "Dairy", 40, 1)]
        result = traditional_vs_ai.run(context(providers, [recipient(1, "R", "Dairy", 40)]))
        self.assertEqual(result["traditional"]["assignments"][0]["provider_name"], "Late")
        self.assertEqual(result["ai"]["assignments"][0]["provider_name"], "Soon")
        self.assertEqual(result["traditional"]["metrics"]["foodWaste"], 50.0)
        self.assertEqual(result["ai"]["metrics"]["foodWaste"], 0.0)
        self.assertEqual(result["ai"]["metrics"]["foodDistributed"], 40.0)
        self.assertEqual(result["ai"]["metrics"]["demandSatisfaction"], 100.0)

    def test_baseline_never_breaks_stock_need_food_or_expiry_rules(self):
        providers = [provider(1, "A", "Bread", 30, 2), provider(2, "B", "Rice", 50, 2),
                     {"id": 3, "name": "Old", "food": "Bread", "quantity": 99, "expiry": future(-1)}]
        recipients = [recipient(1, "R1", "Bread", 20), recipient(2, "R2", "Bread", 20)]
        result = traditional_vs_ai.run(context(providers, recipients))
        assignments = result["traditional"]["assignments"]
        self.assertEqual(sum(a["quantity"] for a in assignments), 30)
        self.assertTrue(all(a["food"] == "Bread" and a["provider_name"] == "A" for a in assignments))
        self.assertEqual(result["traditional"]["metrics"]["demandSatisfaction"], 75.0)

    def test_delivery_cost_is_none_without_coordinates_and_km_with_them(self):
        providers, recipients = [provider(1, "P", "Bread", 10, 3)], [recipient(1, "R", "Bread", 10)]
        self.assertIsNone(traditional_vs_ai.run(context(providers, recipients))["ai"]["metrics"]["deliveryCost"])
        locations = {"p1": {"latitude": 30.0444, "longitude": 31.2357}, "r1": {"latitude": 30.7865, "longitude": 31.0004}}
        cost = traditional_vs_ai.run(context(providers, recipients, locations))["ai"]["metrics"]["deliveryCost"]
        self.assertTrue(80 < cost < 95)


if __name__ == "__main__":
    unittest.main()
