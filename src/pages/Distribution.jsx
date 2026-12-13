export default function DistributionPage({ distributions, analysisResults, handleCreateDistribution, handleCompleteDistribution, handleDeleteDistribution }) {
  function render() {
    const completedCount = distributions.filter(
      (distribution) => distribution.status === 'Completed',
    ).length

    const pendingCount = distributions.filter(
      (distribution) => distribution.status === 'Pending',
    ).length

    const totalDistributed = distributions
      .filter((distribution) => distribution.status === 'Completed')
      .reduce(
        (total, distribution) => total + distribution.quantity,
        0,
      )

    return (
      <>
        <section className="mb-6">
          <h3 className="text-xl font-semibold">Food Distribution</h3>
          <p className="mt-2 text-sm text-gray-500">
            Manage food donations and track their delivery status.
          </p>
        </section>

        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Total Distributions</p>
            <p className="mt-3 text-3xl font-bold text-green-700">
              {distributions.length}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Pending</p>
            <p className="mt-3 text-3xl font-bold text-amber-600">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Completed</p>
            <p className="mt-3 text-3xl font-bold text-green-700">
              {completedCount}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {totalDistributed} kg delivered
            </p>
          </div>
        </section>

        <section className="mb-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h4 className="text-lg font-semibold">Suggested Matches</h4>
          <p className="mt-1 text-sm text-gray-500">
            Run AI Analysis first, then add suitable matches to Distribution.
          </p>

          {analysisResults === null ? (
            <p className="mt-5 rounded-xl bg-gray-50 p-5 text-center text-sm text-gray-500">
              No analysis results yet. Open AI Analysis and press Run Analysis.
            </p>
          ) : analysisResults.length === 0 ? (
            <p className="mt-5 rounded-xl bg-gray-50 p-5 text-center text-sm text-gray-500">
              No matches were found. Check the food type and locations.
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              {analysisResults.map((result) => {
                const isAdded = distributions.some(
                  (distribution) => distribution.matchId === result.id,
                )

                return (
                  <div
                    key={result.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-100 p-4"
                  >
                    <div>
                      <p className="font-medium">
                        {result.providerName} → {result.recipientName}
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {result.food} · {result.location} ·{' '}
                        {result.matchedQuantity} kg
                      </p>
                    </div>

                    <button
                      onClick={() => handleCreateDistribution(result)}
                      disabled={isAdded}
                      className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                        isAdded
                          ? 'cursor-not-allowed bg-gray-100 text-gray-400'
                          : 'bg-green-700 text-white hover:bg-green-800'
                      }`}
                    >
                      {isAdded ? 'Added' : 'Add to Distribution'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <section className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-5">
            <h4 className="font-semibold">Distribution Records</h4>
            <p className="mt-1 text-sm text-gray-500">
              Update the status when a donation has been delivered.
            </p>
          </div>

          {distributions.length === 0 ? (
            <p className="p-8 text-center text-gray-500">
              No distributions added yet.
            </p>
          ) : (
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Provider</th>
                  <th className="px-5 py-4 font-medium">Recipient</th>
                  <th className="px-5 py-4 font-medium">Food</th>
                  <th className="px-5 py-4 font-medium">Quantity</th>
                  <th className="px-5 py-4 font-medium">Location</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 font-medium">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {distributions.map((distribution) => (
                  <tr key={distribution.id} className="text-gray-700">
                    <td className="px-5 py-4 font-medium">
                      {distribution.providerName}
                    </td>
                    <td className="px-5 py-4">
                      {distribution.recipientName}
                    </td>
                    <td className="px-5 py-4">{distribution.food}</td>
                    <td className="px-5 py-4">
                      {distribution.quantity} kg
                    </td>
                    <td className="px-5 py-4">{distribution.location}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          distribution.status === 'Completed'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {distribution.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex gap-2">
                        {distribution.status === 'Pending' && (
                          <button
                            onClick={() =>
                              handleCompleteDistribution(distribution.id)
                            }
                            className="rounded-lg bg-green-50 px-3 py-2 font-medium text-green-700 transition hover:bg-green-100"
                          >
                            Complete
                          </button>
                        )}

                        <button
                          onClick={() =>
                            handleDeleteDistribution(distribution.id)
                          }
                          className="rounded-lg bg-red-50 px-3 py-2 font-medium text-red-600 transition hover:bg-red-100"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </>
    )
  }

  return render()
}
