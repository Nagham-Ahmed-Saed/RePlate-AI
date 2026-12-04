
"""SEARCH ALGORITHMS (BFS / UCS / A*).

Find delivery paths between providers and recipients using geographic distances.
"""

from collections import deque
import heapq
import itertools

from app.geo import haversine_km


def _distance(locations, node_a, node_b):
    """Calculate straight-line distance between two locations in km."""
    a = locations[node_a]
    b = locations[node_b]

    return haversine_km(
        a["latitude"],
        a["longitude"],
        b["latitude"],
        b["longitude"],
    )


def _build_graph(locations):
    """Build a complete weighted graph from locations with coordinates."""
    graph = {node_id: {} for node_id in locations}

    nodes = list(locations)

    for i, node_a in enumerate(nodes):
        for node_b in nodes[i + 1:]:
            distance = _distance(locations, node_a, node_b)

            graph[node_a][node_b] = distance
            graph[node_b][node_a] = distance

    return graph


def _reconstruct_path(parent, start, goal):
    """Reconstruct the path from start to goal."""
    path = []
    current = goal

    while current is not None:
        path.append(current)
        current = parent.get(current)

    path.reverse()

    if not path or path[0] != start:
        return []

    return path


def _make_result(path, cost, explored, steps):
    return {
        "path": path,
        "path_cost": round(cost, 2) if cost is not None else None,
        "explored_nodes": len(explored),
        "steps": steps,
    }


def _bfs(graph, start, goal):
    """Breadth-First Search: find a path with the fewest edges."""
    queue = deque([start])
    visited = {start}
    parent = {start: None}
    path_costs = {start: 0}
    explored = []
    steps = []

    while queue:
        current = queue.popleft()
        explored.append(current)

        steps.append({
    "step": len(steps) + 1,
    "node": current,
    "cost": round(path_costs[current], 2),
})

        if current == goal:
            path = _reconstruct_path(parent, start, goal)
            cost = sum(
                graph[path[i]][path[i + 1]]
                for i in range(len(path) - 1)
            )
            return _make_result(path, cost, explored, steps)

        for neighbor in graph[current]:
            if neighbor not in visited:
                visited.add(neighbor)
                parent[neighbor] = current
                path_costs[neighbor] = (
            path_costs[current] + graph[current][neighbor]
        )
                queue.append(neighbor)

    return _make_result([], None, explored, steps)


def _ucs(graph, start, goal):
    """Uniform Cost Search: find the minimum-distance path."""
    counter = itertools.count()
    frontier = [(0, next(counter), start)]
    parent = {start: None}
    best_cost = {start: 0}
    explored = []
    steps = []

    while frontier:
        cost, _, current = heapq.heappop(frontier)

        if cost > best_cost.get(current, float("inf")):
            continue

        explored.append(current)

        steps.append({
            "step": len(steps) + 1,
            "node": current,
            "cost": round(cost, 2),
        })

        if current == goal:
            path = _reconstruct_path(parent, start, goal)
            return _make_result(path, cost, explored, steps)

        for neighbor, edge_cost in graph[current].items():
            new_cost = cost + edge_cost

            if new_cost < best_cost.get(neighbor, float("inf")):
                best_cost[neighbor] = new_cost
                parent[neighbor] = current

                heapq.heappush(
                    frontier,
                    (new_cost, next(counter), neighbor),
                )

    return _make_result([], None, explored, steps)


def _astar(graph, locations, start, goal):
    """A* Search: use accumulated distance and geographic heuristic."""
    goal_location = locations[goal]

    def heuristic(node):
        current = locations[node]

        return haversine_km(
            current["latitude"],
            current["longitude"],
            goal_location["latitude"],
            goal_location["longitude"],
        )

    counter = itertools.count()
    initial_h = heuristic(start)

    frontier = [(initial_h, next(counter), 0, start)]
    parent = {start: None}
    best_cost = {start: 0}
    explored = []
    steps = []

    while frontier:
        _, _, cost, current = heapq.heappop(frontier)

        if cost > best_cost.get(current, float("inf")):
            continue

        h = heuristic(current)
        explored.append(current)

        steps.append({
            "step": len(steps) + 1,
            "node": current,
            "cost": round(cost, 2),
            "heuristic": round(h, 2),
            "total": round(cost + h, 2),
        })

        if current == goal:
            path = _reconstruct_path(parent, start, goal)
            return _make_result(path, cost, explored, steps)

        for neighbor, edge_cost in graph[current].items():
            new_cost = cost + edge_cost

            if new_cost < best_cost.get(neighbor, float("inf")):
                best_cost[neighbor] = new_cost
                parent[neighbor] = current

                priority = new_cost + heuristic(neighbor)

                heapq.heappush(
                    frontier,
                    (priority, next(counter), new_cost, neighbor),
                )

    return _make_result([], None, explored, steps)


def run(context):
    locations = context.locations

    providers = [
        f"p{item['id']}"
        for item in context.providers
        if f"p{item['id']}" in locations
    ]

    recipients = [
        f"r{item['id']}"
        for item in context.recipients
        if f"r{item['id']}" in locations
    ]

    if not providers or not recipients:
        return None

    graph = _build_graph(locations)

    results = {}

    for algorithm_name, algorithm in (
        ("bfs", _bfs),
        ("ucs", _ucs),
    ):
        candidates = []

        for start in providers:
            for goal in recipients:
                result = algorithm(graph, start, goal)

                if result["path"]:
                    candidates.append(result)

        if candidates:
            if algorithm_name == "bfs":
                best = min(
                    candidates,
                    key=lambda item: (
                        len(item["path"]),
                        item["path_cost"],
                    ),
                )
            else:
                best = min(candidates, key=lambda item: item["path_cost"])

            results[algorithm_name] = best
        else:
            results[algorithm_name] = _make_result([], None, [], [])

    astar_candidates = []

    for start in providers:
        for goal in recipients:
            result = _astar(graph, locations, start, goal)

            if result["path"]:
                astar_candidates.append(result)

    if astar_candidates:
        results["astar"] = min(
            astar_candidates,
            key=lambda item: item["path_cost"],
        )
    else:
        results["astar"] = _make_result([], None, [], [])

    results["bestPath"] = results["ucs"]["path"]

    return results
