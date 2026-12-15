"""OPTIONAL development data:  python seed.py [--reset]

Inserts a small, coherent TEST dataset (so teammates can try the API / the UI without typing
forms). These are fictional rows meant for development only - do not use them as real results.
"""
import sys
from datetime import date, timedelta

from app import create_app
from app import repositories as repo
from app.db import get_db

SOON = lambda days: (date.today() + timedelta(days=days)).isoformat()  # noqa: E731

PROVIDERS = [
    {"name": "Green Restaurant", "type": "Restaurant", "location": "Tanta", "food": "Cooked meals", "quantity": 40, "expiry": SOON(2)},
    {"name": "Sunrise Hotel", "type": "Hotel", "location": "Tanta", "food": "Bakery items", "quantity": 25, "expiry": SOON(1)},
    {"name": "Nile Bakery", "type": "Bakery", "location": "Cairo", "food": "Bread", "quantity": 60, "expiry": SOON(1)},
    {"name": "Delta Supermarket", "type": "Supermarket", "location": "Mansoura", "food": "Vegetables", "quantity": 80, "expiry": SOON(4)},
    {"name": "Palace Hotel", "type": "Hotel", "location": "Alexandria", "food": "Cooked meals", "quantity": 50, "expiry": SOON(2)},
    # Scenario where the registration order and the expiry order differ (shows Traditional vs AI):
    {"name": "Safe Dairy", "type": "Supermarket", "location": "Cairo", "food": "Dairy", "quantity": 40, "expiry": SOON(4)},
    {"name": "Fresh Dairy Co", "type": "Supermarket", "location": "Cairo", "food": "Dairy", "quantity": 40, "expiry": SOON(1)},
]
RECIPIENTS = [
    {"name": "Hope Charity", "type": "Charity", "location": "Tanta", "food": "Cooked meals", "quantity": 30, "neededBy": SOON(2)},
    {"name": "Al Noor Care Home", "type": "Care Home", "location": "Tanta", "food": "Bakery items", "quantity": 20, "neededBy": SOON(1)},
    {"name": "Cairo Community Kitchen", "type": "Community Kitchen", "location": "Cairo", "food": "Bread", "quantity": 45, "neededBy": SOON(2)},
    {"name": "Mansoura Food Bank", "type": "Charity", "location": "Mansoura", "food": "Vegetables", "quantity": 70, "neededBy": SOON(5)},
    {"name": "Helping Hands", "type": "Charity", "location": "Alexandria", "food": "Cooked meals", "quantity": 35, "neededBy": SOON(3)},
    {"name": "Orman Charity", "type": "Charity", "location": "Cairo", "food": "Dairy", "quantity": 40, "neededBy": SOON(3)},
]


def main():
    app = create_app()
    with app.app_context():
        db = get_db()
        if "--reset" in sys.argv:
            for table in ("distributions", "analysis_runs", "providers", "recipients"):
                db.execute(f"DELETE FROM {table}")
        for item in PROVIDERS:
            item = {**item, "latitude": None, "longitude": None}
            repo.create_party(db, "provider", item)
        for item in RECIPIENTS:
            item = {**item, "latitude": None, "longitude": None}
            repo.create_party(db, "recipient", item)
    print(f"Inserted {len(PROVIDERS)} providers and {len(RECIPIENTS)} recipients (development data).")


if __name__ == "__main__":
    main()
