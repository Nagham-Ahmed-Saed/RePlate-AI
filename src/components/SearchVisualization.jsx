import { useState } from "react";

const algorithms = [
  {
    id: "bfs",
    label: "BFS",
    name: "Breadth-First Search",
    description: "Explores nodes level by level to find a path.",
    color: "blue",
  },
  {
    id: "ucs",
    label: "UCS",
    name: "Uniform Cost Search",
    description: "Explores the path with the lowest accumulated cost.",
    color: "green",
  },
  {
    id: "astar",
    label: "A*",
    name: "A* Search",
    description: "Uses path cost and heuristic estimation to find a path.",
    color: "purple",
  },
];

const resultKeys = {
  bfs: ["bfs", "BFS"],
  ucs: ["ucs", "UCS"],
  astar: ["astar", "A*", "a_star"],
};

function getNodeLabel(node) {
  if (node == null) return "Unknown";

  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  return (
    node.name ??
    node.label ??
    node.id ??
    node.node ??
    "Unknown"
  );
}

function getPathNodes(path) {
  if (!Array.isArray(path)) return [];
  return path.map(getNodeLabel);
}

function getExploredCount(value) {
  if (Array.isArray(value)) return value.length;
  return value ?? "—";
}

export default function SearchVisualization({ results = null }) {
  const [selectedAlgorithm, setSelectedAlgorithm] = useState("bfs");

  const currentAlgorithm = algorithms.find(
    (algorithm) => algorithm.id === selectedAlgorithm
  );

  const algorithmResult =
    resultKeys[selectedAlgorithm]
      .map((key) => results?.[key])
      .find((result) => result != null) ?? null;

  const pathNodes = getPathNodes(algorithmResult?.path);

  const steps = Array.isArray(algorithmResult?.steps)
    ? algorithmResult.steps
    : [];

  const exploredCount = getExploredCount(
    algorithmResult?.explored_nodes
  );

  return (
    <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      {/* Header */}
      <div className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-semibold text-gray-800">
              Search Algorithms Visualization
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Explore how search algorithms find delivery paths.
            </p>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
            AI Search
          </span>
        </div>
      </div>

      {/* Algorithm Selection */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {algorithms.map((algorithm) => {
          const isActive = selectedAlgorithm === algorithm.id;

          return (
            <button
              key={algorithm.id}
              type="button"
              onClick={() => setSelectedAlgorithm(algorithm.id)}
              aria-pressed={isActive}
              className={`rounded-xl border p-4 text-left transition ${
                isActive
                  ? "border-green-600 bg-green-50 ring-1 ring-green-600"
                  : "border-gray-200 bg-white hover:border-green-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold text-gray-800">
                  {algorithm.label}
                </span>

                {isActive && (
                  <span className="text-xs font-medium text-green-700">
                    Selected
                  </span>
                )}
              </div>

              <p className="mt-2 text-sm font-medium text-gray-700">
                {algorithm.name}
              </p>

              <p className="mt-1 text-xs leading-5 text-gray-500">
                {algorithm.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Algorithm */}
      <div className="mb-5 rounded-xl bg-gray-50 p-4">
        <h4 className="font-semibold text-gray-800">
          {currentAlgorithm.name}
        </h4>

        <p className="mt-1 text-sm text-gray-500">
          {currentAlgorithm.description}
        </p>
      </div>

      {/* Results */}
      {algorithmResult === null ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-5 py-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white text-2xl shadow-sm">
            <span>⌕</span>
          </div>

          <h4 className="font-semibold text-gray-700">
            No Search Results Yet
          </h4>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
            {currentAlgorithm.label} results will appear here when the
            backend provides the explored nodes, delivery path, and
            search statistics.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Search Statistics */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-blue-50 p-4">
              <p className="text-sm text-blue-700">Explored Nodes</p>

              <p className="mt-2 text-2xl font-bold text-blue-800">
                {exploredCount}
              </p>
            </div>

            <div className="rounded-xl bg-green-50 p-4">
              <p className="text-sm text-green-700">Path Cost</p>

              <p className="mt-2 text-2xl font-bold text-green-800">
                {algorithmResult.path_cost ?? "—"}
              </p>
            </div>

            <div className="rounded-xl bg-purple-50 p-4">
              <p className="text-sm text-purple-700">Path Length</p>

              <p className="mt-2 text-2xl font-bold text-purple-800">
                {pathNodes.length || "—"}
              </p>
            </div>
          </div>

          {/* Final Path Visualization */}
          <div className="rounded-xl border border-gray-200 p-5">
            <div className="mb-4">
              <h4 className="font-semibold text-gray-800">
                Final Delivery Path
              </h4>

              <p className="mt-1 text-sm text-gray-500">
                The route returned by the selected search algorithm.
              </p>
            </div>

            {pathNodes.length > 0 ? (
              <div className="overflow-x-auto pb-2">
                <div className="flex min-w-max items-center gap-2">
                  {pathNodes.map((node, index) => {
                    const isStart = index === 0;
                    const isGoal = index === pathNodes.length - 1;

                    return (
                      <div
                        key={`${node}-${index}`}
                        className="flex items-center gap-2"
                      >
                        <div
                          className={`flex min-w-20 flex-col items-center rounded-xl border px-4 py-3 ${
                            isStart
                              ? "border-blue-200 bg-blue-50"
                              : isGoal
                                ? "border-green-200 bg-green-50"
                                : "border-gray-200 bg-white"
                          }`}
                        >
                          <span
                            className={`mb-1 text-xs font-medium ${
                              isStart
                                ? "text-blue-700"
                                : isGoal
                                  ? "text-green-700"
                                  : "text-gray-400"
                            }`}
                          >
                            {isStart
                              ? "START"
                              : isGoal
                                ? "DESTINATION"
                                : `STEP ${index}`}
                          </span>

                          <span className="font-semibold text-gray-800">
                            {node}
                          </span>
                        </div>

                        {index < pathNodes.length - 1 && (
                          <span
                            className="text-xl font-semibold text-gray-400"
                            aria-hidden="true"
                          >
                            →
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                No path available in the returned results.
              </p>
            )}
          </div>

          {/* Search Steps */}
          <div className="rounded-xl border border-gray-200 p-5">
            <div className="mb-4">
              <h4 className="font-semibold text-gray-800">Search Steps</h4>

              <p className="mt-1 text-sm text-gray-500">
                Nodes explored by {currentAlgorithm.label}, in the order
                returned by the backend.
              </p>
            </div>

            {steps.length > 0 ? (
              <div className="space-y-3">
                {steps.map((step, index) => {
                  const nodeLabel = getNodeLabel(step.node ?? step);

                  return (
                    <div
                      key={step.id ?? step.step ?? index}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gray-50 p-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-gray-600 shadow-sm">
                          {step.step ?? index + 1}
                        </span>

                        <div>
                          <p className="text-xs text-gray-400">
                            Explored Node
                          </p>

                          <p className="font-medium text-gray-700">
                            {nodeLabel}
                          </p>
                        </div>
                      </div>

                      {step.cost != null && (
                        <span className="rounded-full bg-white px-3 py-1 text-sm text-gray-600">
                          Cost: {step.cost}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                No search steps available in the returned results.
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}