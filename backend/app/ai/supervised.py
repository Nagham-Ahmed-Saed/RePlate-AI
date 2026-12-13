"""SUPERVISED LEARNING - Food Demand Prediction (Random Forest regression).

Predicts how much food (kg) each recipient needs from its attributes:
type, food type, city, days until it is needed, and coordinates when available.
Every prediction is out-of-sample (leave-one-out): each recipient is predicted by a model
that never saw it, so the metrics are honest. Returns None when there is not enough data.
"""
from datetime import date

import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import LeaveOneOut

MIN_ROWS = 6
N_TREES = 100


def _days_left(value):
    try:
        return (date.fromisoformat(str(value)[:10]) - date.today()).days
    except (TypeError, ValueError):
        return 0


def _build_features(recipients):
    cats = {"type": [], "food": [], "location": []}
    for key in cats:
        cats[key] = sorted({str(r.get(key) or "") for r in recipients})
    rows = []
    for r in recipients:
        row = [float(_days_left(r.get("neededBy")))]
        for key, values in cats.items():
            row += [1.0 if str(r.get(key) or "") == v else 0.0 for v in values]
        lat, lng = r.get("latitude"), r.get("longitude")
        row += [float(lat) if lat is not None else 0.0, float(lng) if lng is not None else 0.0]
        rows.append(row)
    return np.array(rows, dtype=float)


def _forest():
    return RandomForestRegressor(n_estimators=N_TREES, random_state=42)


def run(context):
    recipients = [r for r in context.recipients if r.get("quantity") is not None]
    if len(recipients) < MIN_ROWS:
        return None

    X = _build_features(recipients)
    y = np.array([float(r["quantity"]) for r in recipients])

    predicted = np.zeros(len(y))
    confidence = np.zeros(len(y))
    for train_idx, test_idx in LeaveOneOut().split(X):
        model = _forest().fit(X[train_idx], y[train_idx])
        tree_preds = np.array([t.predict(X[test_idx])[0] for t in model.estimators_])
        predicted[test_idx] = tree_preds.mean()
        spread = tree_preds.std() / max(abs(tree_preds.mean()), 1e-9)
        confidence[test_idx] = max(0.0, min(1.0, 1.0 - spread)) * 100

    errors = y - predicted
    mae = float(np.mean(np.abs(errors)))
    rmse = float(np.sqrt(np.mean(errors ** 2)))
    ss_tot = float(np.sum((y - y.mean()) ** 2))
    r2 = float(1.0 - np.sum(errors ** 2) / ss_tot) if ss_tot > 0 else 0.0

    actual_vs_predicted = [
        {"id": r["id"], "actual": round(float(a), 1), "predicted": round(float(p), 1)}
        for r, a, p in zip(recipients, y, predicted)
    ]
    predictions = [
        {
            "id": r["id"],
            "recipient": r.get("name"),
            "foodType": r.get("food"),
            "actual": round(float(a), 1),
            "predicted": round(float(p), 1),
            "confidence": int(round(c)),
        }
        for r, a, p, c in zip(recipients, y, predicted, confidence)
    ]

    return {
        "mode": "regression",
        "modelName": "Food Demand Prediction",
        "algorithm": "Random Forest",
        "metrics": {"mae": round(mae, 2), "rmse": round(rmse, 2), "r2": round(r2, 3)},
        "actualVsPredicted": actual_vs_predicted,
        "predictions": predictions,
    }
