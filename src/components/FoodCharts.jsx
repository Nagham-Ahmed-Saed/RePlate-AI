
function getFoodData(providers, recipients) {
  const foodTypes = new Set([
    ...providers.map((item) => item.food?.trim()).filter(Boolean),
    ...recipients.map((item) => item.food?.trim()).filter(Boolean),
  ]);

  return Array.from(foodTypes).map((food) => {
    const available = providers
      .filter(
        (item) => item.food?.trim().toLowerCase() === food.toLowerCase()
      )
      .reduce((sum, item) => sum + Number(item.quantity || 0), 0);

    const needed = recipients
      .filter(
        (item) => item.food?.trim().toLowerCase() === food.toLowerCase()
      )
      .reduce((sum, item) => sum + Number(item.quantity || 0), 0);

    return {
      food,
      available,
      needed,
    };
  });
}

function Bar({ value, max, color }) {
  const width = max > 0 ? (value / max) * 100 : 0;

  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100">
      <div
        className={`h-full rounded-full ${color}`}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

export default function FoodCharts({ providers = [], recipients = [] }) {
  const foodData = getFoodData(providers, recipients);

  const totalAvailable = foodData.reduce(
    (sum, item) => sum + item.available,
    0
  );

  const totalNeeded = foodData.reduce(
    (sum, item) => sum + item.needed,
    0
  );

  const maxQuantity = Math.max(
    ...foodData.flatMap((item) => [item.available, item.needed]),
    1
  );

  const availableData = foodData.filter((item) => item.available > 0);
  const neededData = foodData.filter((item) => item.needed > 0);

  return (
    <section className="mt-8 space-y-6">
      <div>
        <h3 className="text-xl font-bold text-gray-800">
          Food & Needs Analytics
        </h3>
        <p className="mt-2 text-sm text-gray-500">
          Visual overview of available surplus food and recipient needs.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
          <p className="text-sm text-green-800">Total Available</p>
          <p className="mt-2 text-2xl font-bold text-green-700">
            {totalAvailable} kg
          </p>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
          <p className="text-sm text-blue-800">Total Needed</p>
          <p className="mt-2 text-2xl font-bold text-blue-700">
            {totalNeeded} kg
          </p>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-purple-50 p-5">
          <p className="text-sm text-purple-800">Food Categories</p>
          <p className="mt-2 text-2xl font-bold text-purple-700">
            {foodData.length}
          </p>
        </div>
      </div>

      {foodData.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-lg font-semibold text-gray-700">
            No analytics data available
          </p>
          <p className="mt-2 text-sm text-gray-500">
            Add providers and recipients to display the charts.
          </p>
        </div>
      ) : (
        <>
          {/* Available Food Chart */}
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h4 className="text-lg font-semibold text-gray-800">
              Available Food by Category
            </h4>
            <p className="mt-1 text-sm text-gray-500">
              Surplus quantities provided by restaurants and hotels.
            </p>

            <div className="mt-6 space-y-5">
              {availableData.length === 0 ? (
                <p className="text-sm text-gray-400">
                  No available food quantities yet.
                </p>
              ) : (
                availableData.map((item) => (
                  <div key={item.food}>
                    <div className="mb-2 flex justify-between gap-3 text-sm">
                      <span className="font-medium text-gray-700">
                        {item.food}
                      </span>
                      <span className="font-semibold text-green-700">
                        {item.available} kg
                      </span>
                    </div>

                    <Bar
                      value={item.available}
                      max={maxQuantity}
                      color="bg-green-500"
                    />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recipient Needs Chart */}
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h4 className="text-lg font-semibold text-gray-800">
              Recipient Needs by Category
            </h4>
            <p className="mt-1 text-sm text-gray-500">
              Requested food quantities by charities and care homes.
            </p>

            <div className="mt-6 space-y-5">
              {neededData.length === 0 ? (
                <p className="text-sm text-gray-400">
                  No food requests available yet.
                </p>
              ) : (
                neededData.map((item) => (
                  <div key={item.food}>
                    <div className="mb-2 flex justify-between gap-3 text-sm">
                      <span className="font-medium text-gray-700">
                        {item.food}
                      </span>
                      <span className="font-semibold text-blue-700">
                        {item.needed} kg
                      </span>
                    </div>

                    <Bar
                      value={item.needed}
                      max={maxQuantity}
                      color="bg-blue-500"
                    />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Comparison Chart */}
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div>
              <h4 className="text-lg font-semibold text-gray-800">
                Available vs Needed
              </h4>
              <p className="mt-1 text-sm text-gray-500">
                Compare food surplus with recipient demand.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-5 text-xs">
              <span className="flex items-center gap-2 text-gray-600">
                <span className="h-3 w-3 rounded-sm bg-green-500" />
                Available
              </span>

              <span className="flex items-center gap-2 text-gray-600">
                <span className="h-3 w-3 rounded-sm bg-blue-500" />
                Needed
              </span>
            </div>

            <div className="mt-6 space-y-6">
              {foodData.map((item) => (
                <div key={item.food}>
                  <p className="mb-3 font-medium text-gray-700">
                    {item.food}
                  </p>

                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="w-16 text-xs text-gray-500">
                        Available
                      </span>
                      <div className="flex-1">
                        <Bar
                          value={item.available}
                          max={maxQuantity}
                          color="bg-green-500"
                        />
                      </div>
                      <span className="w-14 text-right text-xs font-semibold">
                        {item.available} kg
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="w-16 text-xs text-gray-500">
                        Needed
                      </span>
                      <div className="flex-1">
                        <Bar
                          value={item.needed}
                          max={maxQuantity}
                          color="bg-blue-500"
                        />
                      </div>
                      <span className="w-14 text-right text-xs font-semibold">
                        {item.needed} kg
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <p className="text-xs text-gray-400">
        Charts are calculated from the current project data.
        They are descriptive analytics, not AI predictions.
      </p>
    </section>
  );
}
