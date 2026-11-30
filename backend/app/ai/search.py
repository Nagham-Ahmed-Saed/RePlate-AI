"""SEARCH ALGORITHMS (BFS / UCS / A*)  -  owner: Search team  (status: NOT IMPLEMENTED)

Find delivery paths between providers and recipients.

Input: context.locations is a dict  {"p1": {...latitude, longitude...}, "r1": {...}}  of every
provider ("p<id>") and recipient ("r<id>") that has coordinates. Use
`from app.geo import haversine_km` to build edge costs / the A* heuristic.
`context.results["clustering"]` is available if you want to restrict the graph per cluster.

Return a dict, which the frontend reads in SearchVisualization.jsx. All three keys should have
the SAME shape (never `{}`):
    {
      "bfs":   { "path": ["p1", "r1"],               # list of node ids/names (strings)
                 "path_cost": 3.2,                   # NOTE: key is path_cost (not total_cost)
                 "explored_nodes": 5,                # number, or the list of explored nodes
                 "steps": [ {"step": 1, "node": "p1", "cost": 0}, ... ] },
      "ucs":   { ...same... },
      "astar": { ...same..., "steps": [ {"step": 1, "node": "p1", "cost": 0,
                                         "heuristic": 3.2, "total": 3.2}, ... ] },
      "bestPath": ["p1", "r1"]                       # optional
    }
Return None if there are no providers/recipients with coordinates.
"""


def run(context):
    raise NotImplementedError("Search algorithms module is not implemented yet.")
