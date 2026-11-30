"""SUPERVISED LEARNING  -  owner: Supervised Learning team  (status: NOT IMPLEMENTED)

Predict food demand / distribution priority per recipient.

Input  (`context`, see app/analysis/context.py)
    context.providers, context.recipients   lists of dicts (camelCase, with latitude/longitude)
    context.distributions                   existing allocations (can be used as training history)
    context.results                         outputs of earlier modules (none for this one)

Return a dict, which the frontend reads in SupervisedLearningVisualization.jsx:
    {
      "mode": "regression" | "classification",
      "modelName": "Food Demand Prediction",
      "algorithm": "Random Forest",
      "metrics": {                       # send ALL that apply, values as numbers
          "mae": 4.2, "rmse": 6.1, "r2": 0.91,                          # regression
          "accuracy": 0.91, "precision": 0.88, "recall": 0.9, "f1Score": 0.89   # classification (0-1)
      },
      "actualVsPredicted": [ {"id": 1, "actual": 40, "predicted": 42}, ... ],
      "confusionMatrix": {"labels": ["Low", "High"], "matrix": [[42, 5], [4, 49]]},   # classification only
      "predictions": [ {"id": 1, "recipient": "Hope Charity", "foodType": "Vegetables",
                        "actual": 40, "predicted": 42, "confidence": 94}, ... ]
    }

WARNING: normalizeResults() in SupervisedLearningVisualization.jsx fills every MISSING field
(metrics, actualVsPredicted, predictions) from its built-in DEMO_DATA. Return all fields you
have, or remove that fallback, otherwise demo numbers will look like real results.

Return None if there is not enough data to train (the UI then shows an empty state).
"""


def run(context):
    raise NotImplementedError("Supervised Learning module is not implemented yet.")
