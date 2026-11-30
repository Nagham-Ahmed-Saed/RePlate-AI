"""UNSUPERVISED LEARNING (K-Means)  -  owner: Unsupervised team  (status: NOT IMPLEMENTED)

Group areas / charities by demand pattern.

Input: context.providers, context.recipients (latitude/longitude + quantity are ready to use
as features), context.results["supervised"] (if you want predicted demand as a feature).

Return a dict, which the frontend reads in KMeansVisualization.jsx:
    {
      "k": 3,                                                    # optional
      "clusters": [
        {
          "cluster_id": 1,
          "label": "High Demand",
          "members_count": 2,
          "items": ["Hope Charity", "Community Kitchen"],        # member names shown in the card
          "centroid": {"x": 31.2, "y": 30.0},                    # plotted on a 2-D scatter chart
          "description": "optional text"
        }
      ]
    }
`centroid.x / centroid.y` can be any two features (e.g. longitude / latitude, or quantity / distance).
Return None if there are fewer than k recipients.
"""


def run(context):
    raise NotImplementedError("K-Means clustering module is not implemented yet.")
