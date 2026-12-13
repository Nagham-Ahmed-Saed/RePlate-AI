import { useMemo, useState } from "react";

// --------------------------------------------------
// Demo Data
// --------------------------------------------------

const DEMO_DATA = {
  mode: "regression",
  modelName: "Food Demand Prediction",
  algorithm: "Random Forest",
  metrics: {
    accuracy: 0.91,
    precision: 0.88,
    recall: 0.9,
    f1Score: 0.89,
    mae: 4.2,
    rmse: 6.1,
    r2: 0.91,
  },
  actualVsPredicted: [
    { id: 1, actual: 40, predicted: 42 },
    { id: 2, actual: 60, predicted: 58 },
    { id: 3, actual: 80, predicted: 84 },
    { id: 4, actual: 50, predicted: 48 },
    { id: 5, actual: 100, predicted: 96 },
    { id: 6, actual: 70, predicted: 74 },
    { id: 7, actual: 30, predicted: 32 },
    { id: 8, actual: 90, predicted: 87 },
  ],
  confusionMatrix: {
    labels: ["Low Demand", "High Demand"],
    matrix: [
      [42, 5],
      [4, 49],
    ],
  },
  predictions: [
    {
      id: 1,
      recipient: "Hope Charity",
      foodType: "Vegetables",
      actual: 40,
      predicted: 42,
      confidence: 94,
    },
    {
      id: 2,
      recipient: "Community Kitchen",
      foodType: "Rice",
      actual: 60,
      predicted: 58,
      confidence: 91,
    },
    {
      id: 3,
      recipient: "Al Noor Charity",
      foodType: "Bread",
      actual: 80,
      predicted: 84,
      confidence: 96,
    },
    {
      id: 4,
      recipient: "Helping Hands",
      foodType: "Fruits",
      actual: 50,
      predicted: 48,
      confidence: 89,
    },
    {
      id: 5,
      recipient: "Hope Center",
      foodType: "Rice",
      actual: 100,
      predicted: 96,
      confidence: 93,
    },
  ],
};

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function isObject(value) {
  return value !== null && typeof value === "object";
}

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function formatNumber(value, digits = 2) {
  const number = toNumber(value);

  return number === null ? "—" : number.toFixed(digits);
}

function formatPercent(value) {
  const number = toNumber(value);

  if (number === null) return "—";

  return `${(number <= 1 ? number * 100 : number).toFixed(1)}%`;
}

function normalizeMetrics(metrics = {}) {
  const normalized = {};

  Object.entries(metrics).forEach(([key, value]) => {
    const number = toNumber(value);

    if (number !== null) {
      normalized[key] = number;
    }
  });

  return normalized;
}

function normalizeResults(results) {
  if (!isObject(results)) return null;

  const data = results.data ?? results.results ?? results;

  if (!isObject(data)) return null;

  return {
    ...DEMO_DATA,
    ...data,
    metrics: {
      ...DEMO_DATA.metrics,
      ...normalizeMetrics(data.metrics),
    },
    actualVsPredicted: Array.isArray(data.actualVsPredicted)
      ? data.actualVsPredicted
      : DEMO_DATA.actualVsPredicted,
    predictions: Array.isArray(data.predictions)
      ? data.predictions
      : DEMO_DATA.predictions,
  };
}

function getMetricValue(metrics, key) {
  const value = metrics?.[key];

  if (value === undefined || value === null) return null;

  return toNumber(value);
}

function getErrorText(error) {
  if (!error) return "";

  if (typeof error === "string") return error;

  return error.message || "Something went wrong.";
}

// --------------------------------------------------
// Reusable Components
// --------------------------------------------------

function MetricCard({ label, value, description }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
      <p className="text-sm text-gray-500">{label}</p>

      <p className="mt-2 text-2xl font-bold text-gray-800">
        {value}
      </p>

      {description && (
        <p className="mt-1 text-xs text-gray-400">
          {description}
        </p>
      )}
    </div>
  );
}

function SectionCard({ title, description, children }) {
  return (
    <section className="rounded-xl border border-gray-100 bg-white p-5">
      <div className="mb-4">
        <h4 className="font-semibold text-gray-800">{title}</h4>

        {description && (
          <p className="mt-1 text-sm text-gray-500">
            {description}
          </p>
        )}
      </div>

      {children}
    </section>
  );
}

function EmptyState({ message }) {
  return (
    <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-8 text-center">
      <div className="text-3xl">📊</div>

      <p className="mt-3 font-medium text-gray-700">
        No Data Available
      </p>

      <p className="mt-1 text-sm text-gray-500">{message}</p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl bg-gray-50">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-green-700" />

      <p className="mt-4 text-sm font-medium text-gray-600">
        Loading supervised learning results...
      </p>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-xl border border-red-100 bg-red-50 p-6 text-center">
      <div className="text-3xl">⚠️</div>

      <p className="mt-2 font-semibold text-red-700">
        Unable to Load Results
      </p>

      <p className="mt-2 text-sm text-red-600">{message}</p>

      {typeof onRetry === "function" && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Retry
        </button>
      )}
    </div>
  );
}

// --------------------------------------------------
// Model Performance
// --------------------------------------------------

function ModelPerformance({ metrics, mode }) {
  const isClassification = mode === "classification";

  const items = isClassification
    ? [
        {
          key: "accuracy",
          label: "Accuracy",
          description: "Correct predictions",
        },
        {
          key: "precision",
          label: "Precision",
          description: "Correct positive predictions",
        },
        {
          key: "recall",
          label: "Recall",
          description: "Detected positive cases",
        },
        {
          key: "f1Score",
          label: "F1 Score",
          description: "Balance between precision and recall",
        },
      ]
    : [
        {
          key: "mae",
          label: "MAE",
          description: "Mean Absolute Error",
        },
        {
          key: "rmse",
          label: "RMSE",
          description: "Root Mean Squared Error",
        },
        {
          key: "r2",
          label: "R² Score",
          description: "Explained variance",
        },
      ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => {
        const value = getMetricValue(metrics, item.key);

        const displayValue =
          value === null
            ? "—"
            : ["accuracy", "precision", "recall", "f1Score"].includes(
                item.key
              )
              ? formatPercent(value)
              : formatNumber(value);

        return (
          <MetricCard
            key={item.key}
            label={item.label}
            value={displayValue}
            description={item.description}
          />
        );
      })}
    </div>
  );
}

// --------------------------------------------------
// Actual vs Predicted
// --------------------------------------------------

function ActualVsPredicted({ data }) {
  const validData = data.filter(
    (item) =>
      toNumber(item.actual) !== null &&
      toNumber(item.predicted) !== null
  );

  if (validData.length === 0) {
    return <EmptyState message="No actual or predicted values available." />;
  }

  const maxValue = Math.max(
    ...validData.flatMap((item) => [
      Number(item.actual),
      Number(item.predicted),
    ]),
    1
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-green-600" />
          Actual
        </div>

        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-blue-600" />
          Predicted
        </div>
      </div>

      <div className="space-y-4">
        {validData.map((item, index) => {
          const actual = Number(item.actual);
          const predicted = Number(item.predicted);

          return (
            <div key={item.id ?? index}>
              <div className="mb-2 flex justify-between text-xs text-gray-500">
                <span>Sample {item.id ?? index + 1}</span>

                <span>
                  Actual: {actual} | Predicted: {predicted}
                </span>
              </div>

              <div className="space-y-1">
                <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-green-600"
                    style={{
                      width: `${(actual / maxValue) * 100}%`,
                    }}
                  />
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{
                      width: `${(predicted / maxValue) * 100}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --------------------------------------------------
// Confusion Matrix
// --------------------------------------------------

function ConfusionMatrix({ confusionMatrix }) {
  const matrix = confusionMatrix?.matrix;
  const labels = confusionMatrix?.labels;

  if (
    !Array.isArray(matrix) ||
    matrix.length === 0 ||
    !Array.isArray(labels)
  ) {
    return (
      <EmptyState message="Confusion Matrix is not available for this model." />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="mx-auto w-full max-w-xl border-collapse text-center text-sm">
        <thead>
          <tr>
            <th className="border border-gray-200 bg-gray-50 p-3">
              Actual / Predicted
            </th>

            {labels.map((label) => (
              <th
                key={label}
                className="border border-gray-200 bg-gray-50 p-3"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {matrix.map((row, rowIndex) => (
            <tr key={rowIndex}>
              <th className="border border-gray-200 bg-gray-50 p-3">
                {labels[rowIndex] ?? `Class ${rowIndex + 1}`}
              </th>

              {row.map((value, columnIndex) => (
                <td
                  key={columnIndex}
                  className={`border border-gray-200 p-5 text-lg font-bold ${
                    rowIndex === columnIndex
                      ? "bg-green-100 text-green-800"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-3 text-center text-xs text-gray-500">
        Green cells represent correct predictions. Red cells represent
        incorrect predictions.
      </p>
    </div>
  );
}

// --------------------------------------------------
// Prediction Results
// --------------------------------------------------

function PredictionResults({ predictions }) {
  if (!Array.isArray(predictions) || predictions.length === 0) {
    return <EmptyState message="No prediction results are available." />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[650px] text-left text-sm">
        <thead className="bg-gray-50 text-gray-500">
          <tr>
            <th className="px-4 py-3">Recipient</th>
            <th className="px-4 py-3">Food Type</th>
            <th className="px-4 py-3">Actual</th>
            <th className="px-4 py-3">Predicted</th>
            <th className="px-4 py-3">Confidence</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100">
          {predictions.map((item, index) => (
            <tr key={item.id ?? index} className="text-gray-700">
              <td className="px-4 py-3 font-medium">
                {item.recipient ?? "—"}
              </td>

              <td className="px-4 py-3">{item.foodType ?? "—"}</td>

              <td className="px-4 py-3">
                {item.actual ?? "—"}
              </td>

              <td className="px-4 py-3 font-semibold text-green-700">
                {item.predicted ?? "—"}
              </td>

              <td className="px-4 py-3">
                {item.confidence != null
                  ? formatPercent(item.confidence)
                  : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// --------------------------------------------------
// Main Component
// --------------------------------------------------

export default function SupervisedLearningVisualization({
  results = null,
  loading = false,
  error = null,
  onRetry,
  demoMode = true,
}) {
  const [selectedView, setSelectedView] = useState("performance");

  const hasBackendResults =
    results !== null &&
    results !== undefined &&
    Object.keys(results).length > 0;

  const isDemo = demoMode && !hasBackendResults;

  const normalizedResults = useMemo(() => {
    if (hasBackendResults) {
      return normalizeResults(results);
    }

    return isDemo ? DEMO_DATA : null;
  }, [results, hasBackendResults, isDemo]);

  const mode =
    normalizedResults?.mode === "classification"
      ? "classification"
      : "regression";

  const metrics = normalizedResults?.metrics ?? {};

  const actualVsPredicted = Array.isArray(
    normalizedResults?.actualVsPredicted
  )
    ? normalizedResults.actualVsPredicted
    : [];

  const predictions = Array.isArray(normalizedResults?.predictions)
    ? normalizedResults.predictions
    : [];

  const tabs = [
    { id: "performance", label: "Model Performance" },
    { id: "comparison", label: "Actual vs Predicted" },
    ...(mode === "classification"
      ? [{ id: "matrix", label: "Confusion Matrix" }]
      : []),
    { id: "predictions", label: "Prediction Results" },
  ];

  if (loading) return <LoadingState />;

  if (error) {
    return <ErrorState message={getErrorText(error)} onRetry={onRetry} />;
  }

  if (!normalizedResults) {
    return (
      <EmptyState message="Run the analysis to display supervised learning results." />
    );
  }

  return (
    <div className="space-y-5">
      {/* Demo Notice */}

      {isDemo && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <strong>Demo Mode:</strong> These are sample results for interface
          testing only. They are not real model predictions.
        </div>
      )}

      {/* Model Information */}

      <div className="rounded-xl border border-gray-100 bg-gray-50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-lg font-bold text-gray-800">
              {normalizedResults.modelName ?? "Supervised Learning Model"}
            </h4>

            <p className="mt-1 text-sm text-gray-500">
              Algorithm: {normalizedResults.algorithm ?? "—"}
            </p>
          </div>

          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
            {mode === "classification" ? "Classification" : "Regression"}
          </span>
        </div>
      </div>

      {/* Performance */}

      <SectionCard
        title="Model Performance"
        description="Evaluation metrics for the selected model."
      >
        <ModelPerformance metrics={metrics} mode={mode} />
      </SectionCard>

      {/* Navigation */}

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSelectedView(tab.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              selectedView === tab.id
                ? "bg-green-700 text-white"
                : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Selected Visualization */}

      {selectedView === "performance" && (
        <SectionCard
          title="Model Evaluation"
          description="A summary of the model's evaluation metrics."
        >
          <ModelPerformance metrics={metrics} mode={mode} />
        </SectionCard>
      )}

      {selectedView === "comparison" && (
        <SectionCard
          title="Actual vs Predicted"
          description="Compare actual food demand with model predictions."
        >
          <ActualVsPredicted data={actualVsPredicted} />
        </SectionCard>
      )}

      {selectedView === "matrix" && mode === "classification" && (
        <SectionCard
          title="Confusion Matrix"
          description="Compare the actual classes with the predicted classes."
        >
          <ConfusionMatrix
            confusionMatrix={normalizedResults.confusionMatrix}
          />
        </SectionCard>
      )}

      {selectedView === "predictions" && (
        <SectionCard
          title="Prediction Results"
          description="Detailed prediction results for food recipients."
        >
          <PredictionResults predictions={predictions} />
        </SectionCard>
      )}

      <p className="text-xs text-gray-400">
        Supervised Learning Visualization — RePlate AI
      </p>
    </div>
  );
}