"""TRADITIONAL vs AI comparison  -  optional, usually owned by whoever owns CSP  (NOT IMPLEMENTED)

Needs `context.results["csp"]` to compare an AI allocation with a naive baseline.

Return a dict, which the frontend reads in TraditionalVsAISimulation.jsx:
    {
      "traditional": { "label": "Traditional Method",
                       "metrics": {"foodDistributed": 720, "deliveryCost": 1250,
                                   "foodWaste": 18, "demandSatisfaction": 76},
                       "assignments": [ {"id": "t-1", "provider_name": "...", "recipient_name": "...",
                                         "food": "...", "quantity": 300} ] },
      "ai":          { "label": "AI Optimization", "metrics": {...}, "assignments": [...] }
    }
Return None until real numbers exist - never placeholder values.
"""


def run(context):
    raise NotImplementedError("Traditional-vs-AI comparison is not implemented yet.")
