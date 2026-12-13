export default function AnalysisSection({
  title,
  description,
  loading = false,
  error = null,
  hasResults = false,
  onRetry,
  children,
}) {
  const errorMessage =
    typeof error === "string"
      ? error
      : error?.message || "Something went wrong while loading the results.";

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-800">{title}</h2>

        {description && (
          <p className="mt-2 text-sm leading-6 text-gray-500">
            {description}
          </p>
        )}
      </div>

      {/* Loading State */}
      {loading ? (
        <div
          className="flex min-h-56 flex-col items-center justify-center rounded-xl border border-gray-100 bg-gray-50 p-6 text-center"
          role="status"
          aria-live="polite"
        >
          <div className="mb-4 h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-emerald-600" />

          <h3 className="font-semibold text-gray-700">
            Loading results...
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Please wait while the results are being prepared.
          </p>
        </div>
      ) : error ? (
        /* Error State */
        <div
          className="rounded-xl border border-red-200 bg-red-50 px-5 py-8 text-center"
          role="alert"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-xl text-red-600">
            !
          </div>

          <h3 className="font-semibold text-red-800">
            Unable to load results
          </h3>

          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-red-700">
            {errorMessage}
          </p>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
            >
              Try Again
            </button>
          )}
        </div>
      ) : !hasResults ? (
        /* Empty State */
        <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-5 py-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-xl shadow-sm">
            📊
          </div>

          <h3 className="font-semibold text-gray-700">
            No Results Yet
          </h3>

          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-gray-500">
            Results will appear here when data is available.
          </p>
        </div>
      ) : (
        /* Results */
        children
      )}
    </section>
  );
}