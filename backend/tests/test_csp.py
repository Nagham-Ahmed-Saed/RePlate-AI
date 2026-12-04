import unittest

from datetime import date, timedelta
from types import SimpleNamespace

from app.ai import csp


def future_date(days):
    return (date.today() + timedelta(days=days)).isoformat()


def past_date(days):
    return (date.today() - timedelta(days=days)).isoformat()


def make_context(providers, recipients, distributions=None):
    return SimpleNamespace(
        providers=providers,
        recipients=recipients,
        distributions=distributions or []
    )


class CSPAlgorithmTests(unittest.TestCase):

    def test_maximum_possible_quantity_is_allocated(self):
        providers = [
            {
                "id": 1,
                "name": "Provider 1",
                "food": "Cooked meals",
                "quantity": 8,
                "expiry": future_date(5)
            },
            {
                "id": 2,
                "name": "Provider 2",
                "food": "Cooked meals",
                "quantity": 7,
                "expiry": future_date(8)
            }
        ]

        recipients = [
            {
                "id": 1,
                "name": "Recipient 1",
                "food": "Cooked meals",
                "quantity": 10,
                "neededBy": future_date(2)
            },
            {
                "id": 2,
                "name": "Recipient 2",
                "food": "Cooked meals",
                "quantity": 10,
                "neededBy": future_date(5)
            }
        ]

        result = csp.run(make_context(providers, recipients))

        self.assertAlmostEqual(
            result["summary"]["total_allocated"],
            15
        )

        self.assertFalse(
            result["summary"]["fully_satisfied"]
        )

    def test_earlier_expiring_food_gets_priority(self):
        providers = [
            {
                "id": 1,
                "name": "Soon Expiring",
                "food": "Cooked meals",
                "quantity": 10,
                "expiry": future_date(2)
            },
            {
                "id": 2,
                "name": "Later Expiring",
                "food": "Cooked meals",
                "quantity": 10,
                "expiry": future_date(8)
            }
        ]

        recipients = [
            {
                "id": 1,
                "name": "Recipient",
                "food": "Cooked meals",
                "quantity": 10,
                "neededBy": future_date(5)
            }
        ]

        result = csp.run(make_context(providers, recipients))

        self.assertEqual(
            result["assignments"][0]["provider_id"],
            1
        )

    def test_urgent_recipient_gets_priority(self):
        providers = [
            {
                "id": 1,
                "name": "Provider",
                "food": "Cooked meals",
                "quantity": 10,
                "expiry": future_date(10)
            }
        ]

        recipients = [
            {
                "id": 1,
                "name": "Urgent Recipient",
                "food": "Cooked meals",
                "quantity": 10,
                "neededBy": future_date(1)
            },
            {
                "id": 2,
                "name": "Less Urgent Recipient",
                "food": "Cooked meals",
                "quantity": 10,
                "neededBy": future_date(10)
            }
        ]

        result = csp.run(make_context(providers, recipients))

        self.assertEqual(
            result["assignments"][0]["recipient_id"],
            1
        )

    def test_incompatible_food_is_never_allocated(self):
        providers = [
            {
                "id": 1,
                "name": "Bread Provider",
                "food": "Bread",
                "quantity": 20,
                "expiry": future_date(5)
            }
        ]

        recipients = [
            {
                "id": 1,
                "name": "Meals Recipient",
                "food": "Cooked meals",
                "quantity": 10,
                "neededBy": future_date(3)
            }
        ]

        result = csp.run(make_context(providers, recipients))

        self.assertEqual(
            result["assignments"],
            []
        )

        self.assertEqual(
            result["summary"]["total_allocated"],
            0
        )

    def test_expired_food_is_never_allocated(self):
        providers = [
            {
                "id": 1,
                "name": "Expired Provider",
                "food": "Cooked meals",
                "quantity": 20,
                "expiry": past_date(1)
            }
        ]

        recipients = [
            {
                "id": 1,
                "name": "Recipient",
                "food": "Cooked meals",
                "quantity": 10,
                "neededBy": future_date(3)
            }
        ]

        result = csp.run(make_context(providers, recipients))

        self.assertEqual(
            result["assignments"],
            []
        )

    def test_existing_distributions_are_subtracted(self):
        providers = [
            {
                "id": 1,
                "name": "Provider",
                "food": "Cooked meals",
                "quantity": 10,
                "expiry": future_date(5)
            }
        ]

        recipients = [
            {
                "id": 1,
                "name": "Recipient",
                "food": "Cooked meals",
                "quantity": 10,
                "neededBy": future_date(5)
            }
        ]

        distributions = [
            {
                "providerId": 1,
                "recipientId": 1,
                "quantity": 4,
                "status": "Pending"
            }
        ]

        result = csp.run(
            make_context(
                providers,
                recipients,
                distributions
            )
        )

        self.assertAlmostEqual(
            result["summary"]["total_allocated"],
            6
        )

    def test_provider_capacity_is_never_exceeded(self):
        providers = [
            {
                "id": 1,
                "name": "Provider",
                "food": "Bread",
                "quantity": 5,
                "expiry": future_date(5)
            }
        ]

        recipients = [
            {
                "id": 1,
                "name": "Recipient",
                "food": "Bread",
                "quantity": 20,
                "neededBy": future_date(5)
            }
        ]

        result = csp.run(make_context(providers, recipients))

        allocated = sum(
            item["quantity"]
            for item in result["assignments"]
        )

        self.assertLessEqual(allocated, 5)

    def test_recipient_demand_is_never_exceeded(self):
        providers = [
            {
                "id": 1,
                "name": "Provider 1",
                "food": "Bread",
                "quantity": 20,
                "expiry": future_date(5)
            },
            {
                "id": 2,
                "name": "Provider 2",
                "food": "Bread",
                "quantity": 20,
                "expiry": future_date(8)
            }
        ]

        recipients = [
            {
                "id": 1,
                "name": "Recipient",
                "food": "Bread",
                "quantity": 7,
                "neededBy": future_date(5)
            }
        ]

        result = csp.run(make_context(providers, recipients))

        allocated = sum(
            item["quantity"]
            for item in result["assignments"]
        )

        self.assertLessEqual(allocated, 7)


if __name__ == "__main__":
    unittest.main()