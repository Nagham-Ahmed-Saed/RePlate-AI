const METRICS = [
  {
    key: "foodDistributed",
    label: "Food Distributed",
    unit: "kg",
    better: "higher",
  },
  {
    key: "deliveryCost",
    label: "Delivery Cost",
    unit: "km",
    better: "lower",
  },
  {
    key: "foodWaste",
    label: "Food Waste",
    unit: "%",
    better: "lower",
  },
  {
    key: "demandSatisfaction",
    label: "Demand Satisfaction",
    unit: "%",
    better: "higher",
  },
];

function formatValue(value, unit) {
  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  return `${number.toLocaleString()}${unit ? ` ${unit}` : ""}`;
}

function getImprovement(traditionalValue, aiValue, better) {
  const traditional = Number(traditionalValue);
  const ai = Number(aiValue);

  if (
    !Number.isFinite(traditional) ||
    !Number.isFinite(ai) ||
    traditional === 0
  ) {
    return null;
  }

  const difference =
    better === "lower"
      ? traditional - ai
      : ai - traditional;

  return (difference / Math.abs(traditional)) * 100;
}

function MetricComparison({ metric, traditional, ai }) {
  const traditionalValue = Number(traditional);
  const aiValue = Number(ai);

  const validValues =
    Number.isFinite(traditionalValue) &&
    Number.isFinite(aiValue) &&
    traditionalValue >= 0 &&
    aiValue >= 0;

  const maxValue = Math.max(
    traditionalValue || 0,
    aiValue || 0,
    1
  );

  const traditionalWidth = validValues
    ? (traditionalValue / maxValue) * 100
    : 0;

  const aiWidth = validValues
    ? (aiValue / maxValue) * 100
    : 0;

  const improvement = getImprovement(
    traditionalValue,
    aiValue,
    metric.better
  );

  const aiIsBetter =
    metric.better === "lower"
      ? aiValue < traditionalValue
      : aiValue > traditionalValue;

  return (
    <div className="rounded-xl border border-gray-100 p-4">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <h4 className="font-medium text-gray-700">{metric.label}</h4>

        {improvement !== null && (
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              improvement > 0
                ? "bg-green-50 text-green-700"
                : improvement < 0
                ? "bg-red-50 text-red-700"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {improvement > 0 ? "+" : ""}
            {improvement.toFixed(1)}%
          </span>
        )}
      </div>

      <div className="space-y-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
            <span className="text-gray-500">Traditional</span>
            <span className="font-semibold text-gray-700">
              {formatValue(traditional, metric.unit)}
            </span>
          </div>

          <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-gray-400 transition-all duration-500"
              style={{ width: `${traditionalWidth}%` }}
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
            <span className="text-gray-500">AI Optimized</span>
            <span
              className={`font-semibold ${
                aiIsBetter ? "text-emerald-700" : "text-gray-700"
              }`}
            >
              {formatValue(ai, metric.unit)}
            </span>
          </div>

          <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${aiWidth}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TraditionalVsAISimulation({ results = null }) {
  const traditional = results?.traditional;
  const ai = results?.ai;

  const hasValidResults = Boolean(traditional && ai);

  if (!hasValidResults) {
    return (
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h3 className="text-xl font-semibold text-gray-800">
            Traditional vs AI Simulation
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Compare food distribution results from the traditional method and
            AI optimization.
          </p>
        </div>

        <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-5 py-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-xl shadow-sm">
            ⚖️
          </div>

          <h4 className="font-semibold text-gray-700">
            No Simulation Results Yet
          </h4>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
            The comparison will appear here when both simulation results are
            available.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-semibold text-gray-800">
            Traditional vs AI Simulation
          </h3>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            Compare food distribution efficiency, delivery cost, waste, and
            demand satisfaction.
          </p>
        </div>

        <span className="rounded-full bg-purple-50 px-3 py-1.5 text-xs font-medium text-purple-700">
          Simulation Comparison
        </span>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
          <p className="text-sm font-medium text-gray-500">
            Traditional Method
          </p>
          <p className="mt-1 text-lg font-semibold text-gray-800">
            {traditional.label || "Traditional"}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
          <p className="text-sm font-medium text-emerald-700">
            AI Optimization
          </p>
          <p className="mt-1 text-lg font-semibold text-emerald-900">
            {ai.label || "AI Optimized"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {METRICS.map((metric) => (
          <MetricComparison
            key={metric.key}
            metric={metric}
            traditional={traditional.metrics?.[metric.key]}
            ai={ai.metrics?.[metric.key]}
          />
        ))}
      </div>

      <div className="mt-6 rounded-xl border border-gray-200 p-4 sm:p-5">
        <h4 className="mb-4 font-semibold text-gray-800">
          Distribution Assignments
        </h4>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {[traditional, ai].map((simulation, index) => (
            <div key={simulation.label || index}>
              <h5
                className={`mb-3 font-medium ${
                  index === 1 ? "text-emerald-700" : "text-gray-700"
                }`}
              >
                {simulation.label ||
                  (index === 0 ? "Traditional" : "AI Optimized")}
              </h5>

              {simulation.assignments?.length ? (
                <div className="space-y-2">
                  {simulation.assignments.map((item, assignmentIndex) => (
                    <div
                      key={item.id ?? assignmentIndex}
                      className="rounded-lg bg-gray-50 p-3 text-sm"
                    >
                      <div className="flex flex-wrap justify-between gap-2">
                        <span className="font-medium text-gray-700">
                          {item.food || "Food"}
                        </span>

                        <span className="font-semibold text-gray-800">
                          {formatValue(item.quantity, "kg")}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-gray-500">
                        {item.provider_name || "Provider"} →{" "}
                        {item.recipient_name || "Recipient"}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                  No assignments available.
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}