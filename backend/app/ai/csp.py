from datetime import date, datetime
from math import inf


EPSILON = 1e-9


def _to_number(value):
    try:
        number = float(value)
        return max(0.0, number)
    except (TypeError, ValueError):
        return 0.0


def _parse_date(value):
    if not value:
        return None

    try:
        return datetime.strptime(
            str(value)[:10], "%Y-%m-%d"
        ).date()
    except (TypeError, ValueError):
        return None


def _food_key(food):
    return str(food or "").strip().lower()


def _get_id(item):
    return item.get("id")


def _get_provider_id(distribution):
    return distribution.get(
        "providerId",
        distribution.get("provider_id")
    )


def _get_recipient_id(distribution):
    return distribution.get(
        "recipientId",
        distribution.get("recipient_id")
    )


def _make_constraint(name, description, satisfied):
    return {
        "id": name.lower().replace(" ", "_"),
        "name": name,
        "description": description,
        "satisfied": bool(satisfied)
    }


# --------------------------------------------------
# MIN-COST MAX-FLOW GRAPH
# --------------------------------------------------

def _add_edge(graph, source, target, capacity, cost):
    forward = [
        target,
        len(graph[target]),
        capacity,
        cost,
        capacity
    ]

    backward = [
        source,
        len(graph[source]),
        0.0,
        -cost,
        0.0
    ]

    graph[source].append(forward)
    graph[target].append(backward)

    return forward


def _min_cost_max_flow(graph, source, sink):
    """
    Successive shortest augmenting path algorithm.
    Bellman-Ford handles negative reverse edges.
    """

    node_count = len(graph)

    total_flow = 0.0
    total_cost = 0.0

    while True:

        distances = [inf] * node_count
        previous_node = [-1] * node_count
        previous_edge = [-1] * node_count

        distances[source] = 0

        # Bellman-Ford
        for _ in range(node_count - 1):

            changed = False

            for node in range(node_count):

                if distances[node] == inf:
                    continue

                for edge_index, edge in enumerate(graph[node]):

                    target, reverse, capacity, cost, original = edge

                    if capacity <= EPSILON:
                        continue

                    new_distance = distances[node] + cost

                    if new_distance < distances[target] - EPSILON:

                        distances[target] = new_distance
                        previous_node[target] = node
                        previous_edge[target] = edge_index

                        changed = True

            if not changed:
                break

        # No more augmenting path
        if previous_node[sink] == -1:
            break

        # Find maximum possible flow along the path
        amount = inf
        node = sink

        while node != source:

            parent = previous_node[node]
            edge_index = previous_edge[node]

            amount = min(
                amount,
                graph[parent][edge_index][2]
            )

            node = parent

        if amount <= EPSILON:
            break

        # Update residual capacities
        node = sink

        while node != source:

            parent = previous_node[node]
            edge_index = previous_edge[node]

            edge = graph[parent][edge_index]

            reverse_index = edge[1]

            edge[2] -= amount

            graph[node][reverse_index][2] += amount

            node = parent

        total_flow += amount
        total_cost += amount * distances[sink]

    return total_flow, total_cost


# --------------------------------------------------
# MAIN CSP ALGORITHM
# --------------------------------------------------

def run(context):
    """
    Smart Food Allocation using:

    - Constraint validation
    - Maximum Flow
    - Minimum Cost Optimization
    - Expiry-date prioritization
    - Recipient urgency prioritization
    """

    providers = context.providers or []
    recipients = context.recipients or []
    distributions = context.distributions or []

    today = date.today()

    # ----------------------------------------------
    # 1. Calculate existing allocations
    # ----------------------------------------------

    provider_existing = {}
    recipient_existing = {}

    for distribution in distributions:

        provider_id = _get_provider_id(distribution)
        recipient_id = _get_recipient_id(distribution)

        quantity = _to_number(
            distribution.get("quantity", 0)
        )

        if provider_id is not None:
            provider_existing[provider_id] = (
                provider_existing.get(provider_id, 0)
                + quantity
            )

        if recipient_id is not None:
            recipient_existing[recipient_id] = (
                recipient_existing.get(recipient_id, 0)
                + quantity
            )

    # ----------------------------------------------
    # 2. Calculate remaining stock and demand
    # ----------------------------------------------

    provider_stock = {}
    recipient_demand = {}

    provider_capacity_valid = True
    recipient_capacity_valid = True

    for provider in providers:

        provider_id = _get_id(provider)

        original = _to_number(provider.get("quantity"))

        already_allocated = provider_existing.get(
            provider_id, 0
        )

        if already_allocated > original + EPSILON:
            provider_capacity_valid = False

        provider_stock[provider_id] = max(
            0.0,
            original - already_allocated
        )

    for recipient in recipients:

        recipient_id = _get_id(recipient)

        original = _to_number(recipient.get("quantity"))

        already_received = recipient_existing.get(
            recipient_id, 0
        )

        if already_received > original + EPSILON:
            recipient_capacity_valid = False

        recipient_demand[recipient_id] = max(
            0.0,
            original - already_received
        )

    # ----------------------------------------------
    # 3. Build optimization graph
    # ----------------------------------------------

    provider_count = len(providers)
    recipient_count = len(recipients)

    source = 0

    provider_start = 1

    recipient_start = provider_start + provider_count

    sink = recipient_start + recipient_count

    graph = [[] for _ in range(sink + 1)]

    provider_nodes = {}
    recipient_nodes = {}

    for index, provider in enumerate(providers):

        provider_id = _get_id(provider)

        node = provider_start + index

        provider_nodes[provider_id] = node

        _add_edge(
            graph,
            source,
            node,
            provider_stock.get(provider_id, 0),
            0
        )

    for index, recipient in enumerate(recipients):

        recipient_id = _get_id(recipient)

        node = recipient_start + index

        recipient_nodes[recipient_id] = node

        _add_edge(
            graph,
            node,
            sink,
            recipient_demand.get(recipient_id, 0),
            0
        )

    # ----------------------------------------------
    # 4. Create compatible allocation edges
    # ----------------------------------------------

    allocation_edges = {}

    for provider_index, provider in enumerate(providers):

        provider_id = _get_id(provider)

        available = provider_stock.get(
            provider_id, 0
        )

        if available <= EPSILON:
            continue

        expiry = _parse_date(
            provider.get("expiry")
        )

        # Missing or invalid expiry is treated as unsafe.
        if expiry is None or expiry < today:
            continue

        days_to_expiry = (expiry - today).days

        for recipient_index, recipient in enumerate(recipients):

            recipient_id = _get_id(recipient)

            needed = recipient_demand.get(
                recipient_id, 0
            )

            if needed <= EPSILON:
                continue

            # Food compatibility
            if _food_key(provider.get("food")) != _food_key(
                recipient.get("food")
            ):
                continue

            needed_by = _parse_date(
                recipient.get("neededBy")
            )

            if needed_by is None:
                urgency_days = 36500
            else:
                urgency_days = max(
                    0,
                    (needed_by - today).days
                )

            # Lower cost = higher priority.
            # Expiry priority has greater weight.
            cost = (
                days_to_expiry * 1_000_000
                + urgency_days * 1_000
                + provider_index * 10
                + recipient_index
            )

            edge = _add_edge(
                graph,
                provider_nodes[provider_id],
                recipient_nodes[recipient_id],
                min(available, needed),
                cost
            )

            allocation_edges[
                (provider_id, recipient_id)
            ] = edge

    # ----------------------------------------------
    # 5. Run optimization
    # ----------------------------------------------

    total_flow, total_cost = _min_cost_max_flow(
        graph,
        source,
        sink
    )

    # ----------------------------------------------
    # 6. Extract final assignments
    # ----------------------------------------------

    assignments = []

    for (provider_id, recipient_id), edge in allocation_edges.items():

        original_capacity = edge[4]
        remaining_capacity = edge[2]

        allocated = original_capacity - remaining_capacity

        if allocated <= EPSILON:
            continue

        provider = next(
            p for p in providers
            if _get_id(p) == provider_id
        )

        recipient = next(
            r for r in recipients
            if _get_id(r) == recipient_id
        )

        assignments.append({
            "id": len(assignments) + 1,
            "provider_id": provider_id,
            "recipient_id": recipient_id,
            "provider_name": provider.get("name", "Unknown"),
            "recipient_name": recipient.get("name", "Unknown"),
            "food": provider.get("food"),
            "quantity": round(allocated, 6)
        })

    # ----------------------------------------------
    # 7. Calculate remaining quantities
    # ----------------------------------------------

    provider_remaining = dict(provider_stock)
    recipient_remaining = dict(recipient_demand)

    for assignment in assignments:

        provider_id = assignment["provider_id"]
        recipient_id = assignment["recipient_id"]

        quantity = assignment["quantity"]

        provider_remaining[provider_id] -= quantity
        recipient_remaining[recipient_id] -= quantity

    # ----------------------------------------------
    # 8. Validate constraints
    # ----------------------------------------------

    food_compatible = True
    expiry_valid = True

    allocated_pairs = set()
    duplicate_pairs_valid = True

    for assignment in assignments:

        pair = (
            assignment["provider_id"],
            assignment["recipient_id"]
        )

        if pair in allocated_pairs:
            duplicate_pairs_valid = False

        allocated_pairs.add(pair)

        provider = next(
            p for p in providers
            if _get_id(p) == pair[0]
        )

        recipient = next(
            r for r in recipients
            if _get_id(r) == pair[1]
        )

        if _food_key(provider.get("food")) != _food_key(
            recipient.get("food")
        ):
            food_compatible = False

        expiry = _parse_date(provider.get("expiry"))

        if expiry is None or expiry < today:
            expiry_valid = False

    constraints = [

        _make_constraint(
            "Provider Capacity",
            "Total allocated food cannot exceed provider stock.",
            provider_capacity_valid
        ),

        _make_constraint(
            "Recipient Demand",
            "Total received food cannot exceed recipient demand.",
            recipient_capacity_valid
        ),

        _make_constraint(
            "Food Compatibility",
            "Only matching food types can be allocated.",
            food_compatible
        ),

        _make_constraint(
            "Expiry Date",
            "Expired or invalid-date food cannot be allocated.",
            expiry_valid
        ),

        _make_constraint(
            "No Duplicate Allocation",
            "A provider-recipient pair appears only once in this allocation run.",
            duplicate_pairs_valid
        )
    ]

    # ----------------------------------------------
    # 9. Explain unmet demand
    # ----------------------------------------------

    failure_reasons = []

    for recipient in recipients:

        recipient_id = _get_id(recipient)

        remaining = recipient_remaining.get(
            recipient_id, 0
        )

        if remaining <= EPSILON:
            continue

        recipient_food = _food_key(
            recipient.get("food")
        )

        compatible_stock = 0.0

        for provider in providers:

            if _food_key(provider.get("food")) != recipient_food:
                continue

            expiry = _parse_date(provider.get("expiry"))

            if expiry is None or expiry < today:
                continue

            compatible_stock += provider_remaining.get(
                _get_id(provider), 0
            )

        if compatible_stock <= EPSILON:
            reason = "No compatible non-expired food is available."
        else:
            reason = "Available compatible food is insufficient."

        failure_reasons.append({
            "recipient_id": recipient_id,
            "recipient_name": recipient.get("name", "Unknown"),
            "remaining_quantity": round(remaining, 6),
            "reason": reason
        })

    # ----------------------------------------------
    # 10. Final result
    # ----------------------------------------------

    total_allocated = sum(
        assignment["quantity"]
        for assignment in assignments
    )

    total_remaining = sum(
        recipient_remaining.values()
    )

    total_available = sum(
        provider_remaining.values()
    )

    is_valid = all(
        constraint["satisfied"]
        for constraint in constraints
    )

    return {
        "assignments": assignments,

        "constraints": constraints,

        "failure_reasons": failure_reasons,

        "summary": {
            "total_assignments": len(assignments),

            "total_allocated": round(total_allocated, 6),

            "total_available": round(total_available, 6),

            "total_remaining_demand": round(
                total_remaining, 6
            ),

            "optimization_cost": total_cost,

            "is_valid": is_valid,

            "fully_satisfied": (
                is_valid and total_remaining <= EPSILON
            )
        }
    }