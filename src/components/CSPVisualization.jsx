export default function CSPVisualization({ results = null }) {
  const assignments = Array.isArray(results?.assignments)
    ? results.assignments
    : [];

  const constraints = Array.isArray(results?.constraints)
    ? results.constraints
    : [];

  const totalAssigned = assignments.reduce((total, item) => {
    return total + (Number(item.quantity) || 0);
  }, 0);

  const satisfiedCount = constraints.filter(
    (constraint) => constraint.satisfied === true
  ).length;

  const violatedCount = constraints.filter(
    (constraint) => constraint.satisfied === false
  ).length;

  const maxQuantity = Math.max(
    ...assignments.map((item) => Number(item.quantity) || 0),
    0
  );

  const formatQuantity = (value) => {
    const quantity = Number(value);

    if (!Number.isFinite(quantity)) return "—";

    return quantity.toLocaleString(undefined, {
      maximumFractionDigits: 2,
    });
  };

  const getConstraintStatus = (satisfied) => {
    if (satisfied === true) {
      return {
        label: "Satisfied",
        className: "bg-green-100 text-green-700",
        icon: "✓",
      };
    }

    if (satisfied === false) {
      return {
        label: "Violated",
        className: "bg-red-100 text-red-700",
        icon: "!",
      };
    }

    return {
      label: "Not Available",
      className: "bg-gray-100 text-gray-600",
      icon: "—",
    };
  };

  return (
    <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold text-gray-800">
            CSP Smart Allocation
          </h3>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            Food distribution results based on capacity, demand, and delivery
            constraints.
          </p>
        </div>

        <span className="rounded-full bg-purple-50 px-3 py-1.5 text-xs font-medium text-purple-700">
          AI Optimization
        </span>
      </div>

      {/* Empty State */}
      {results == null ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-5 py-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white text-2xl shadow-sm">
            ⚙️
          </div>

          <h4 className="font-semibold text-gray-700">
            No CSP Results Yet
          </h4>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
            Distribution assignments and constraint validation results will
            appear here when results are available.
          </p>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
              <p className="text-sm font-medium text-blue-700">
                Total Assignments
              </p>

              <p className="mt-2 text-2xl font-bold text-blue-900">
                {assignments.length}
              </p>
            </div>

            <div className="rounded-xl border border-green-100 bg-green-50 p-4">
              <p className="text-sm font-medium text-green-700">
                Total Food Assigned
              </p>

              <p className="mt-2 text-2xl font-bold text-green-900">
                {formatQuantity(totalAssigned)}{" "}
                <span className="text-sm font-medium">kg</span>
              </p>
            </div>

            <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
              <p className="text-sm font-medium text-emerald-700">
                Satisfied Constraints
              </p>

              <p className="mt-2 text-2xl font-bold text-emerald-900">
                {satisfiedCount}
                <span className="ml-1 text-sm font-medium">
                  / {constraints.length}
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-red-100 bg-red-50 p-4">
              <p className="text-sm font-medium text-red-700">
                Violated Constraints
              </p>

              <p className="mt-2 text-2xl font-bold text-red-900">
                {violatedCount}
              </p>
            </div>
          </div>

          {/* Distribution Visualization */}
          <div className="mb-6 rounded-xl border border-gray-200 p-4 sm:p-5">
            <div className="mb-5">
              <h4 className="font-semibold text-gray-800">
                Food Distribution Overview
              </h4>

              <p className="mt-1 text-sm text-gray-500">
                Compare the quantity assigned in each distribution.
              </p>
            </div>

            {assignments.length === 0 ? (
              <p className="rounded-lg bg-gray-50 p-5 text-center text-sm text-gray-500">
                No distribution data available to visualize.
              </p>
            ) : (
              <div className="space-y-5">
                {assignments.map((item, index) => {
                  const quantity = Number(item.quantity) || 0;
                  const percentage =
                    maxQuantity > 0 ? (quantity / maxQuantity) * 100 : 0;

                  return (
                    <div key={item.id ?? index}>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-gray-800">
                            {item.food || "Food item"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {item.provider_name || "Provider"} →{" "}
                            {item.recipient_name || "Recipient"}
                          </p>
                        </div>

                        <span className="whitespace-nowrap text-sm font-semibold text-green-700">
                          {formatQuantity(item.quantity)} kg
                        </span>
                      </div>

                      <div
                        className="h-3 overflow-hidden rounded-full bg-gray-100"
                        role="progressbar"
                        aria-label={`Quantity assigned for ${item.food || "food item"}`}
                        aria-valuemin={0}
                        aria-valuemax={maxQuantity}
                        aria-valuenow={quantity}
                      >
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-600 transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Constraint Validation */}
          <div className="mb-6 rounded-xl border border-gray-200 p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-semibold text-gray-800">
                  Constraint Validation
                </h4>

                <p className="mt-1 text-sm text-gray-500">
                  Check whether each distribution rule was satisfied.
                </p>
              </div>

              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                {constraints.length}{" "}
                {constraints.length === 1 ? "constraint" : "constraints"}
              </span>
            </div>

            {constraints.length === 0 ? (
              <p className="rounded-lg bg-gray-50 p-5 text-center text-sm text-gray-500">
                No constraint validation results available.
              </p>
            ) : (
              <div className="space-y-3">
                {constraints.map((constraint, index) => {
                  const status = getConstraintStatus(constraint.satisfied);

                  return (
                    <div
                      key={constraint.id ?? index}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gray-50 p-3 sm:p-4"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-gray-700">
                          {constraint.name || `Constraint ${index + 1}`}
                        </p>

                        {constraint.description && (
                          <p className="mt-1 text-xs leading-5 text-gray-500">
                            {constraint.description}
                          </p>
                        )}
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${status.className}`}
                      >
                        <span aria-hidden="true">{status.icon}</span>
                        {status.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Distribution Assignments Table */}
          <div className="overflow-hidden rounded-xl border border-gray-200">
            <div className="border-b border-gray-100 p-4 sm:p-5">
              <h4 className="font-semibold text-gray-800">
                Distribution Assignments
              </h4>

              <p className="mt-1 text-sm text-gray-500">
                Food allocation details for each provider and recipient.
              </p>
            </div>

            {assignments.length === 0 ? (
              <p className="p-8 text-center text-sm text-gray-500">
                No distribution assignments available.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-5 py-4 font-medium">Provider</th>
                      <th className="px-5 py-4 font-medium">Recipient</th>
                      <th className="px-5 py-4 font-medium">Food</th>
                      <th className="px-5 py-4 text-right font-medium">
                        Quantity
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {assignments.map((item, index) => (
                      <tr
                        key={item.id ?? index}
                        className="transition-colors hover:bg-gray-50"
                      >
                        <td className="px-5 py-4 font-medium text-gray-700">
                          {item.provider_name || "—"}
                        </td>

                        <td className="px-5 py-4 text-gray-700">
                          {item.recipient_name || "—"}
                        </td>

                        <td className="px-5 py-4 text-gray-700">
                          {item.food || "—"}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-right font-semibold text-green-700">
                          {formatQuantity(item.quantity)} kg
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
