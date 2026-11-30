import { mockAnalysisResponse } from "../data/mockAnalysisData";
import DataState from "../components/DataState";
import MapRoutesVisualization from "../components/MapRoutesVisualization";
import CSPVisualization from "../components/CSPVisualization";
import SearchVisualization from "../components/SearchVisualization";
import KMeansVisualization from "../components/KMeansVisualization";
import SupervisedLearningVisualization from "../components/SupervisedLearningVisualization";
import TraditionalVsAISimulation from "../components/analysis/TraditionalVsAISimulation";
import FoodCharts from "../components/FoodCharts.jsx";

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function safeNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function hasData(data) {
  if (data === null || data === undefined) return false;

  if (Array.isArray(data)) {
    return data.length > 0;
  }

  if (typeof data === "object") {
    return Object.values(data).some((value) => hasData(value));
  }

  if (typeof data === "string") {
    return data.trim().length > 0;
  }

  return true;
}

function getErrorMessage(error) {
  if (!error) return null;

  if (typeof error === "string") return error;

  return error.message || "Something went wrong. Please try again.";
}

// --------------------------------------------------
// Reusable Analysis Section
// --------------------------------------------------

function AnalysisSection({
  title,
  description,
  loading = false,
  error = null,
  hasResults = false,
  onRetry,
  children,
}) {
  return (
    <section className="mb-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-800">
          {title}
        </h3>

        {description && (
          <p className="mt-1 text-sm text-gray-500">
            {description}
          </p>
        )}
      </div>

      <DataState
        loading={loading}
        error={getErrorMessage(error)}
        isEmpty={!hasResults}
        emptyMessage={`No ${title} results yet. Run AI Analysis to display results.`}
        onRetry={onRetry}
      >
        {children}
      </DataState>
    </section>
  );
}

// --------------------------------------------------
// Main Analysis Page
// --------------------------------------------------

export default function AnalysisPage({
  providers = [],
  recipients = [],
  analysisResults = null,
  handleRunAnalysis,
  apiResults = {},
  apiLoading = false,
  algorithmStates = {},
  handleRetryAlgorithm,
}) {
  // --------------------------------------------------
  // Mock Data
  // --------------------------------------------------

  const mockResults = mockAnalysisResponse?.data ?? {};

  // Use mock data only when API results are not available.
  // API data always takes priority over mock data.
  const hasApiResults = hasData(apiResults);

  // Mock data is shown ONLY when VITE_USE_MOCK_DATA is not "false".
  // With the real backend on, an empty/failed response shows an empty state,
  // never demo numbers presented as results.
  const useMockData =
    import.meta.env.VITE_USE_MOCK_DATA !== "false";

  const displayedApiResults = hasApiResults
    ? apiResults
    : useMockData
    ? mockResults
    : {};

  // --------------------------------------------------
  // API / Mock Results
  // --------------------------------------------------

  const clusteringResults =
    displayedApiResults?.clustering ?? null;

  const searchResults =
    displayedApiResults?.search ?? null;

  const cspResults =
    displayedApiResults?.csp ?? null;

  const supervisedResults =
    displayedApiResults?.supervised ?? null;

  const traditionalVsAIResults =
    displayedApiResults?.traditionalVsAI ?? null;

  // Map API results
  const rawMapLocations = displayedApiResults?.map?.locations;
  const rawMapRoutes = displayedApiResults?.map?.routes;

  // --------------------------------------------------
  // Safe Data
  // --------------------------------------------------

  const safeProviders = Array.isArray(providers)
    ? providers
    : [];

  const safeRecipients = Array.isArray(recipients)
    ? recipients
    : [];

  const safeAnalysisResults = Array.isArray(analysisResults)
    ? analysisResults
    : null;

  const safeMapLocations = Array.isArray(rawMapLocations)
    ? rawMapLocations
    : [];

  const safeMapRoutes = Array.isArray(rawMapRoutes)
    ? rawMapRoutes
    : [];

  // --------------------------------------------------
  // Map Data
  // --------------------------------------------------

  const hasRealMapResults =
    safeMapLocations.length > 0 ||
    safeMapRoutes.length > 0;

  const mapLocationsForDisplay = hasRealMapResults
    ? safeMapLocations
    : null;

  const mapRoutesForDisplay = hasRealMapResults
    ? safeMapRoutes
    : null;

  // --------------------------------------------------
  // Summary Calculations
  // --------------------------------------------------

  const totalAvailable = safeProviders.reduce(
    (total, provider) =>
      total + safeNumber(provider?.quantity),
    0
  );

  const totalNeeded = safeRecipients.reduce(
    (total, recipient) =>
      total + safeNumber(recipient?.quantity),
    0
  );

  const totalMatched = (safeAnalysisResults ?? []).reduce(
    (total, result) =>
      total + safeNumber(result?.matchedQuantity),
    0
  );

  const matchingPercentage =
    totalNeeded > 0
      ? Math.min((totalMatched / totalNeeded) * 100, 100)
      : 0;

  // --------------------------------------------------
  // Results Checks
  // --------------------------------------------------

  const hasClusteringResults = hasData(clusteringResults);
  const hasSearchResults = hasData(searchResults);
  const hasCspResults = hasData(cspResults);
  const hasSupervisedResults = hasData(supervisedResults);
  const hasTraditionalVsAIResults = hasData(traditionalVsAIResults);

  // --------------------------------------------------
  // Algorithm States
  // --------------------------------------------------

  function getAlgorithmState(key) {
    return algorithmStates[key] || {
      loading: false,
      error: null,
    };
  }

  function retryAlgorithm(key) {
    if (typeof handleRetryAlgorithm === "function") {
      handleRetryAlgorithm(key);
    } else if (typeof handleRunAnalysis === "function") {
      handleRunAnalysis();
    }
  }

  const canRunAnalysis =
    typeof handleRunAnalysis === "function";

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <div className="space-y-6">
      {/* =========================================
          FOOD MATCHING HEADER
      ========================================= */}

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">
              AI Food Matching Analysis
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Analyze food availability, recipient needs,
              intelligent matching and smart distribution.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunAnalysis}
            disabled={apiLoading || !canRunAnalysis}
            className={`rounded-xl px-6 py-3 font-semibold text-white transition ${
              apiLoading || !canRunAnalysis
                ? "cursor-not-allowed bg-gray-400"
                : "bg-green-700 hover:bg-green-800"
            }`}
          >
            {apiLoading ? "Analyzing..." : "Run AI Analysis"}
          </button>
        </div>

        {/* Summary Cards */}

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-green-50 p-5">
            <p className="text-sm text-green-800">
              Food Available
            </p>

            <h3 className="mt-2 text-2xl font-bold text-green-700">
              {totalAvailable} kg
            </h3>
          </div>

          <div className="rounded-xl bg-blue-50 p-5">
            <p className="text-sm text-blue-800">
              Food Needed
            </p>

            <h3 className="mt-2 text-2xl font-bold text-blue-700">
              {totalNeeded} kg
            </h3>
          </div>

          <div className="rounded-xl bg-amber-50 p-5">
            <p className="text-sm text-amber-800">
              Matched Quantity
            </p>

            <h3 className="mt-2 text-2xl font-bold text-amber-700">
              {totalMatched} kg
            </h3>
          </div>

          <div className="rounded-xl bg-purple-50 p-5">
            <p className="text-sm text-purple-800">
              Matching Progress
            </p>

            <h3 className="mt-2 text-2xl font-bold text-purple-700">
              {matchingPercentage.toFixed(1)}%
            </h3>
          </div>
        </div>

        {useMockData && (
          <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Demo Mode: displaying mock data for frontend testing.
          </p>
        )}
      </section>

      {/* =========================================
          FOOD CHARTS
      ========================================= */}

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-lg font-semibold text-gray-800">
          Food Statistics
        </h3>

        {safeProviders.length === 0 &&
        safeRecipients.length === 0 ? (
          <DataState
            loading={false}
            error={null}
            isEmpty={true}
            emptyMessage="No provider or recipient data available for charts."
          />
        ) : (
          <FoodCharts
            providers={safeProviders}
            recipients={safeRecipients}
          />
        )}
      </section>

      {/* =========================================
          K-MEANS CLUSTERING
      ========================================= */}

      <AnalysisSection
        title="K-Means Clustering"
        description="Group recipients according to location, food type and demand."
        loading={getAlgorithmState("clustering").loading}
        error={getAlgorithmState("clustering").error}
        hasResults={hasClusteringResults}
        onRetry={() => retryAlgorithm("clustering")}
      >
        <KMeansVisualization results={clusteringResults} />
      </AnalysisSection>

      {/* =========================================
          SEARCH ALGORITHMS
      ========================================= */}

      <AnalysisSection
        title="Search Algorithms"
        description="Compare BFS, UCS, A* and Greedy search algorithms."
        loading={getAlgorithmState("search").loading}
        error={getAlgorithmState("search").error}
        hasResults={hasSearchResults}
        onRetry={() => retryAlgorithm("search")}
      >
        <SearchVisualization results={searchResults} />
      </AnalysisSection>

      {/* =========================================
          CSP SMART ALLOCATION
      ========================================= */}

      <AnalysisSection
        title="CSP Smart Allocation"
        description="Allocate food while respecting capacity, demand and delivery constraints."
        loading={getAlgorithmState("csp").loading}
        error={getAlgorithmState("csp").error}
        hasResults={hasCspResults}
        onRetry={() => retryAlgorithm("csp")}
      >
        <CSPVisualization results={cspResults} />
      </AnalysisSection>

      {/* =========================================
          TRADITIONAL VS AI SIMULATION
      ========================================= */}

      <AnalysisSection
        title="Traditional vs AI Simulation"
        description="Compare traditional food distribution with AI optimization."
        loading={getAlgorithmState("traditionalVsAI").loading}
        error={getAlgorithmState("traditionalVsAI").error}
        hasResults={hasTraditionalVsAIResults}
        onRetry={() => retryAlgorithm("traditionalVsAI")}
      >
        <TraditionalVsAISimulation
          results={traditionalVsAIResults}
        />
      </AnalysisSection>

      {/* =========================================
          SMART DISTRIBUTION MAP
      ========================================= */}

      <section className="mb-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-800">
            Smart Distribution Map
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Visualize providers, recipients and optimized delivery routes.
          </p>
        </div>

        <MapRoutesVisualization
          locations={mapLocationsForDisplay}
          routes={mapRoutesForDisplay}
          loading={getAlgorithmState("map").loading}
          error={getErrorMessage(getAlgorithmState("map").error)}
          demoMode={useMockData}
        />

        {hasRealMapResults && !useMockData && (
          <p className="mt-3 text-xs text-green-700">
            Displaying map data received from the API.
          </p>
        )}
      </section>

      {/* =========================================
          SUPERVISED LEARNING
      ========================================= */}

      <AnalysisSection
        title="Supervised Learning"
        description="Display supervised learning predictions and model evaluation results."
        loading={getAlgorithmState("supervised").loading}
        error={getAlgorithmState("supervised").error}
        hasResults={hasSupervisedResults}
        onRetry={() => retryAlgorithm("supervised")}
      >
        <SupervisedLearningVisualization
          results={supervisedResults}
          loading={getAlgorithmState("supervised").loading}
          error={getAlgorithmState("supervised").error}
          onRetry={() => retryAlgorithm("supervised")}
          demoMode={useMockData}
        />
      </AnalysisSection>

      {/* =========================================
          FOOD MATCHING RESULTS
      ========================================= */}

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-5">
          <h3 className="text-lg font-semibold text-gray-800">
            Suggested Food Matches
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Recommended food allocations between providers and recipients.
          </p>
        </div>

        {safeAnalysisResults === null ? (
          <div className="p-10 text-center">
            <h4 className="font-semibold text-gray-700">
              Ready to Analyze
            </h4>

            <p className="mt-2 text-sm text-gray-500">
              Press Run AI Analysis to generate food matching results.
            </p>
          </div>
        ) : safeAnalysisResults.length === 0 ? (
          <DataState
            loading={false}
            error={null}
            isEmpty={true}
            emptyMessage="No suitable matches were found. Check food types, quantities and locations."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-5 py-4">Provider</th>
                  <th className="px-5 py-4">Recipient</th>
                  <th className="px-5 py-4">Food</th>
                  <th className="px-5 py-4">Location</th>
                  <th className="px-5 py-4">Suggested Qty.</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {safeAnalysisResults.map((result, index) => (
                  <tr
                    key={result?.id ?? index}
                    className="text-gray-700"
                  >
                    <td className="px-5 py-4 font-medium">
                      {result?.providerName ?? "N/A"}
                    </td>

                    <td className="px-5 py-4">
                      {result?.recipientName ?? "N/A"}
                    </td>

                    <td className="px-5 py-4">
                      {result?.food ?? "N/A"}
                    </td>

                    <td className="px-5 py-4">
                      {result?.location ?? "N/A"}
                    </td>

                    <td className="px-5 py-4 font-semibold text-green-700">
                      {safeNumber(result?.matchedQuantity)} kg
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* FOOTER */}

      <p className="pb-4 text-center text-xs text-gray-400">
        RePlate AI – Intelligent Food Rescue & Redistribution System
      </p>
    </div>
  );
}