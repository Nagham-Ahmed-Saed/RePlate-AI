"""CSP & SMART ALLOCATION  -  owner: CSP team  (status: NOT IMPLEMENTED)

Allocate food from providers to recipients under constraints.

Input: context.providers / context.recipients (quantity in kg, expiry / neededBy dates),
context.distributions (quantity already promised, so you can subtract it),
context.results["supervised" | "clustering" | "search"] (earlier modules).

Return a dict, which the frontend reads in CSPVisualization.jsx:
    {
      "is_valid": true,                                           # optional
      "assignments": [
        { "id": "csp-1",
          "provider_name": "Hotel A", "recipient_name": "Hope Charity",
          "food": "Bread", "quantity": 20,
          "provider_id": 1, "recipient_id": 1 }                   # ids: needed to draw routes on the map
      ],
      "constraints": [
        { "id": "c1", "name": "Provider Capacity", "description": "...", "satisfied": true }
      ],
      "failure_reasons": []                                       # optional, not rendered yet
    }

Rules the backend/team agreed on (the /api/distributions endpoint already enforces them for
confirmed distributions; your allocation must respect them too):
  - sum of quantities taken from one provider  <=  provider stock
  - quantity given to one recipient            <=  recipient need
  - no allocation counted twice
  - a violated constraint must say why (satisfied=false + description / failure_reasons)
"""


def run(context):
    raise NotImplementedError("CSP module is not implemented yet.")
