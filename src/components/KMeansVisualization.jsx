
const CLUSTER_COLORS = [
  "#6366f1",
  "#06b6d4",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
];

export default function KMeansVisualization({ results }) {
  const clusters = Array.isArray(results?.clusters)
    ? results.clusters
    : [];

  const hasClusters = clusters.length > 0;

  const totalItems = clusters.reduce((total, cluster) => {
    const count = Number(
      cluster.members_count ?? cluster.items?.length ?? 0
    );

    return total + (Number.isFinite(count) ? count : 0);
  }, 0);

  const plotPoints = clusters
    .map((cluster, index) => {
      const x = Number(cluster.centroid?.x);
      const y = Number(cluster.centroid?.y);

      return {
        id: cluster.cluster_id ?? index,
        label: cluster.label || `Cluster ${index + 1}`,
        x,
        y,
        color: CLUSTER_COLORS[index % CLUSTER_COLORS.length],
      };
    })
    .filter(
      (point) => Number.isFinite(point.x) && Number.isFinite(point.y)
    );

  const minX =
    plotPoints.length > 0
      ? Math.min(...plotPoints.map((point) => point.x))
      : 0;

  const maxX =
    plotPoints.length > 0
      ? Math.max(...plotPoints.map((point) => point.x))
      : 1;

  const minY =
    plotPoints.length > 0
      ? Math.min(...plotPoints.map((point) => point.y))
      : 0;

  const maxY =
    plotPoints.length > 0
      ? Math.max(...plotPoints.map((point) => point.y))
      : 1;

  const xRange = maxX - minX || 1;
  const yRange = maxY - minY || 1;

  const getPlotX = (x) => 45 + ((x - minX) / xRange) * 510;
  const getPlotY = (y) => 270 - ((y - minY) / yRange) * 230;

  if (!hasClusters) {
    return (
      <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <h2 className="text-xl font-bold text-gray-800">
            K-Means Clustering Visualization
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Visual representation of the clustering results.
          </p>
        </div>

        <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-5 py-12 text-center">
          <div className="mb-3 text-4xl">📊</div>

          <h3 className="font-semibold text-gray-700">
            No Clustering Results Yet
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
            K-Means results will appear here after the backend runs the
            clustering algorithm and sends the results.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-800">
          K-Means Clustering Visualization
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          View the clusters returned by the AI backend.
        </p>
      </div>

      {/* Summary */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-indigo-50 p-4">
          <p className="text-sm text-indigo-600">Total Clusters</p>

          <p className="mt-1 text-2xl font-bold text-indigo-800">
            {clusters.length}
          </p>
        </div>

        <div className="rounded-xl bg-cyan-50 p-4">
          <p className="text-sm text-cyan-600">Total Clustered Items</p>

          <p className="mt-1 text-2xl font-bold text-cyan-800">
            {totalItems}
          </p>
        </div>
      </div>

      {/* Cluster Distribution Scatter Plot */}
      <div className="mb-8 rounded-xl border border-gray-200 p-5">
        <h3 className="mb-2 text-lg font-semibold text-gray-800">
          Cluster Distribution
        </h3>

        <p className="mb-5 text-sm text-gray-500">
          Distribution of cluster centroids based on their X and Y coordinates.
        </p>

        {plotPoints.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-10 text-center">
            <p className="font-medium text-gray-600">
              Centroid Coordinates Not Available
            </p>

            <p className="mt-2 text-sm text-gray-400">
              The chart will appear when valid centroid coordinates are received.
            </p>
          </div>
        ) : (
          <>
            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 600 320"
                className="w-full min-w-[320px]"
                role="img"
                aria-label="Scatter plot showing K-Means cluster centroids"
              >
                {[0, 1, 2, 3, 4].map((line) => (
                  <line
                    key={line}
                    x1="45"
                    x2="555"
                    y1={40 + line * 57}
                    y2={40 + line * 57}
                    stroke="#e5e7eb"
                    strokeDasharray="4 4"
                  />
                ))}

                <line
                  x1="45"
                  y1="40"
                  x2="45"
                  y2="270"
                  stroke="#9ca3af"
                />

                <line
                  x1="45"
                  y1="270"
                  x2="555"
                  y2="270"
                  stroke="#9ca3af"
                />

                {plotPoints.map((point) => (
                  <g key={point.id}>
                    <circle
                      cx={getPlotX(point.x)}
                      cy={getPlotY(point.y)}
                      r="9"
                      fill={point.color}
                      stroke="white"
                      strokeWidth="2"
                    >
                      <title>
                        {point.label}: X={point.x}, Y={point.y}
                      </title>
                    </circle>

                    <text
                      x={getPlotX(point.x)}
                      y={getPlotY(point.y) - 15}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#374151"
                    >
                      {point.label}
                    </text>
                  </g>
                ))}

                <text
                  x="300"
                  y="310"
                  textAnchor="middle"
                  fontSize="12"
                  fill="#6b7280"
                >
                  X Coordinate
                </text>

                <text
                  x="15"
                  y="155"
                  textAnchor="middle"
                  fontSize="12"
                  fill="#6b7280"
                  transform="rotate(-90 15 155)"
                >
                  Y Coordinate
                </text>
              </svg>
            </div>

            <div className="mt-4 flex flex-wrap gap-4">
              {plotPoints.map((point) => (
                <div
                  key={point.id}
                  className="flex items-center gap-2 text-sm text-gray-600"
                >
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: point.color }}
                  />

                  {point.label}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Cluster Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {clusters.map((cluster, index) => {
          const color = CLUSTER_COLORS[index % CLUSTER_COLORS.length];
          const items = Array.isArray(cluster.items) ? cluster.items : [];
          const membersCount = Number(
            cluster.members_count ?? items.length
          );

          return (
            <div
              key={cluster.cluster_id ?? index}
              className="rounded-xl border border-gray-200 p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: color }}
                  />

                  <h3 className="truncate font-semibold text-gray-800">
                    {cluster.label ||
                      `Cluster ${cluster.cluster_id ?? index + 1}`}
                  </h3>
                </div>

                <span className="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                  {Number.isFinite(membersCount) ? membersCount : 0} items
                </span>
              </div>

              {cluster.description && (
                <p className="mb-3 text-sm text-gray-500">
                  {cluster.description}
                </p>
              )}

              <div className="space-y-2">
                {items.length > 0 ? (
                  items.map((item, itemIndex) => (
                    <div
                      key={typeof item === "object" ? item.id ?? itemIndex : `${item}-${itemIndex}`}
                      className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700"
                    >
                      {(typeof item === "string"
                        ? item
                        : item.name || item.food) ||
                        `Item ${itemIndex + 1}`}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-400">
                    Item details are not available.
                  </p>
                )}
              </div>

              {cluster.centroid && (
                <div className="mt-4 border-t border-gray-100 pt-3 text-xs text-gray-500">
                  <p className="font-semibold text-gray-600">Centroid</p>

                  <p className="mt-1">
                    X: {cluster.centroid.x ?? "—"} | Y:{" "}
                    {cluster.centroid.y ?? "—"}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}