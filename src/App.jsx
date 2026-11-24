import { useState } from "react";

import { fetchAnalysis } from "./services/api";
import { mockAnalysisResponse } from "./data/mockAnalysisData";

import Providers from "./pages/Providers.jsx";
import Recipients from "./pages/Recipients.jsx";
import AIAnalysis from "./pages/AIAnalysis.jsx";
import Distribution from "./pages/Distribution.jsx";
import Dashboard from "./pages/Dashboard.jsx";

import {
  initialProviders,
  initialRecipients,
} from "./data/initialData.js";

// ========================================
// 1. CONSTANTS
// ========================================

const menuItems = [
  "Dashboard",
  "Providers",
  "Recipients",
  "AI Analysis",
  "Distribution",
];

function createEmptyApiResults() {
  return {
    supervised: null,
    clustering: null,
    search: null,
    csp: null,
    map: {
      locations: [],
      routes: [],
    },
  };
}

function createInitialAlgorithmStates() {
  return {
    clustering: { loading: false, error: null },
    search: { loading: false, error: null },
    csp: { loading: false, error: null },
    map: { loading: false, error: null },
    supervised: { loading: false, error: null },
  };
}

// ========================================
// 2. MAIN APP
// ========================================

function App() {
  // Main states
  const [activePage, setActivePage] = useState("Dashboard");
  const [providers, setProviders] = useState(initialProviders);
  const [recipients, setRecipients] = useState(initialRecipients);
  const [showForm, setShowForm] = useState(false);
  const [showRecipientForm, setShowRecipientForm] = useState(false);

  // API states
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [apiResults, setApiResults] = useState(createEmptyApiResults);
  const [analysisResults, setAnalysisResults] = useState(null);

  // Independent UI states for each algorithm.
  // The current backend integration is one request, so they currently
  // start/finish together. They are separated in state for future endpoints.
  const [algorithmStates, setAlgorithmStates] = useState(
    createInitialAlgorithmStates
  );

  // Distribution states
  const [distributions, setDistributions] = useState([]);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    type: "Restaurant",
    location: "",
    food: "",
    quantity: "",
    expiry: "",
  });

  const [recipientFormData, setRecipientFormData] = useState({
    name: "",
    type: "Charity",
    location: "",
    food: "",
    quantity: "",
    neededBy: "",
  });

  // ========================================
  // 3. RESET ANALYSIS
  // ========================================

  function resetAnalysis() {
    setAnalysisResults(null);
    setApiResults(createEmptyApiResults());
    setApiError(null);
    setAlgorithmStates(createInitialAlgorithmStates());
  }

  // ========================================
  // 4. PROVIDER FUNCTIONS
  // ========================================

  function handleInputChange(event) {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  }

  function handleAddProvider(event) {
    event.preventDefault();

    const quantity = Number(formData.quantity);

    if (
      !formData.name.trim() ||
      !formData.food.trim() ||
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) {
      window.alert(
        "Please enter valid provider information and quantity."
      );
      return;
    }

    const newProvider = {
      ...formData,
      id: Date.now(),
      quantity,
    };

    setProviders((previousProviders) => [
      ...previousProviders,
      newProvider,
    ]);

    setFormData({
      name: "",
      type: "Restaurant",
      location: "",
      food: "",
      quantity: "",
      expiry: "",
    });

    setShowForm(false);
    resetAnalysis();
  }

  function handleDeleteProvider(providerId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this provider?"
    );

    if (!confirmed) return;

    setProviders((previousProviders) =>
      previousProviders.filter((provider) => provider.id !== providerId)
    );

    resetAnalysis();
  }

  // ========================================
  // 5. RECIPIENT FUNCTIONS
  // ========================================

  function handleRecipientInputChange(event) {
    const { name, value } = event.target;

    setRecipientFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  }

  function handleAddRecipient(event) {
    event.preventDefault();

    const quantity = Number(recipientFormData.quantity);

    if (
      !recipientFormData.name.trim() ||
      !recipientFormData.food.trim() ||
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) {
      window.alert(
        "Please enter valid recipient information and quantity."
      );
      return;
    }

    const newRecipient = {
      ...recipientFormData,
      id: Date.now(),
      quantity,
    };

    setRecipients((previousRecipients) => [
      ...previousRecipients,
      newRecipient,
    ]);

    setRecipientFormData({
      name: "",
      type: "Charity",
      location: "",
      food: "",
      quantity: "",
      neededBy: "",
    });

    setShowRecipientForm(false);
    resetAnalysis();
  }

  function handleDeleteRecipient(recipientId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this recipient?"
    );

    if (!confirmed) return;

    setRecipients((previousRecipients) =>
      previousRecipients.filter((recipient) => recipient.id !== recipientId)
    );

    resetAnalysis();
  }

  // ========================================
  // 6. LOCAL FOOD MATCHING
  // ========================================

  function generateLocalMatches(providersData, recipientsData) {
    const results = [];

    // Track remaining stock for every provider.
    const providerRemaining = providersData.map(
      (provider) => Number(provider.quantity) || 0
    );

    // Track remaining demand for every recipient.
    const recipientRemaining = recipientsData.map(
      (recipient) => Number(recipient.quantity) || 0
    );

    providersData.forEach((provider, providerIndex) => {
      recipientsData.forEach((recipient, recipientIndex) => {
        const availableQuantity = providerRemaining[providerIndex];
        const neededQuantity = recipientRemaining[recipientIndex];

        if (availableQuantity <= 0 || neededQuantity <= 0) return;

        const providerFood = String(provider.food || "")
          .trim()
          .toLowerCase();

        const recipientFood = String(recipient.food || "")
          .trim()
          .toLowerCase();

        const providerLocation = String(provider.location || "")
          .trim()
          .toLowerCase();

        const recipientLocation = String(recipient.location || "")
          .trim()
          .toLowerCase();

        const sameFood = providerFood === recipientFood;
        const sameLocation = providerLocation === recipientLocation;

        if (!sameFood || !sameLocation) return;

        // Never exceed available stock or recipient demand.
        const matchedQuantity = Math.min(
          availableQuantity,
          neededQuantity
        );

        if (matchedQuantity <= 0) return;

        results.push({
          id: `${provider.id}-${recipient.id}`,
          providerId: provider.id,
          recipientId: recipient.id,
          providerName: provider.name,
          recipientName: recipient.name,
          food: provider.food,
          providerQuantity: Number(provider.quantity),
          recipientQuantity: Number(recipient.quantity),
          matchedQuantity,
          location: provider.location,
        });

        // Update remaining quantities.
        providerRemaining[providerIndex] -= matchedQuantity;
        recipientRemaining[recipientIndex] -= matchedQuantity;
      });
    });

    return results;
  }

  // ========================================
  // 7. AI ANALYSIS
  // ========================================

  async function handleRunAnalysis() {
    if (apiLoading) return;

    if (!providers.length || !recipients.length) {
      const message =
        "You need at least one provider and one recipient to run the analysis.";

      setApiError(message);
      return;
    }

    setApiLoading(true);
    setApiError(null);
    setApiResults(createEmptyApiResults());
    setAnalysisResults(null);

    // Frontend demo mode: run entirely from local mock data, without a backend.
    // Set VITE_USE_MOCK_DATA=false in .env to enable the real API request later.
    if (import.meta.env.VITE_USE_MOCK_DATA !== "false") {
      const localResults = generateLocalMatches(providers, recipients);
      const demoData = mockAnalysisResponse.data;
      setAnalysisResults(localResults);
      setApiResults(demoData);
      setAlgorithmStates({
        clustering: { loading: false, error: null },
        search: { loading: false, error: null },
        csp: { loading: false, error: null },
        map: { loading: false, error: null },
        supervised: { loading: false, error: null },
      });
      setApiLoading(false);
      return;
    }

    // Start each algorithm's UI state.
    setAlgorithmStates({
      clustering: { loading: true, error: null },
      search: { loading: true, error: null },
      csp: { loading: true, error: null },
      map: { loading: true, error: null },
      supervised: { loading: true, error: null },
    });

    try {
      // STEP 1: LOCAL FOOD MATCHING
      const localResults = generateLocalMatches(providers, recipients);
      setAnalysisResults(localResults);

      // STEP 2: SEND DATA TO BACKEND
      const response = await fetchAnalysis({
        providers,
        recipients,
      });

      // STEP 3: VALIDATE RESPONSE
      if (
        !response ||
        typeof response !== "object" ||
        Array.isArray(response)
      ) {
        throw new Error("Invalid response received from backend.");
      }

      // STEP 4: NORMALIZE API RESPONSE
      const normalizedResults = {
        supervised: response.supervised ?? null,
        clustering: response.clustering ?? null,
        search: response.search ?? null,
        csp: response.csp ?? null,
        map: {
          locations: Array.isArray(response.map?.locations)
            ? response.map.locations
            : [],
          routes: Array.isArray(response.map?.routes)
            ? response.map.routes
            : [],
        },
      };

      // STEP 5: SAVE API RESULTS
      setApiResults(normalizedResults);
      setApiError(null);

      // Mark each section as finished independently in state.
      // With the current single API request, they finish together.
      setAlgorithmStates({
        clustering: { loading: false, error: null },
        search: { loading: false, error: null },
        csp: { loading: false, error: null },
        map: { loading: false, error: null },
        supervised: { loading: false, error: null },
      });

      console.log("AI Analysis Results:", normalizedResults);
    } catch (error) {
      console.error("AI Analysis Error:", error);

      const message =
        error.message ||
        "Failed to load AI analysis results. Please try again.";

      setApiError(message);

      // Since all algorithms currently share one API request,
      // a request failure is shown in each algorithm section.
      setAlgorithmStates({
        clustering: { loading: false, error: message },
        search: { loading: false, error: message },
        csp: { loading: false, error: message },
        map: { loading: false, error: message },
        supervised: { loading: false, error: message },
      });
    } finally {
      setApiLoading(false);
    }
  }

  // Retry button for a specific algorithm section.
  // Until separate backend endpoints exist, this reruns the shared request.
  function handleRetryAlgorithm(algorithmKey) {
    const validAlgorithms = [
      "clustering",
      "search",
      "csp",
      "map",
      "supervised",
    ];

    if (!validAlgorithms.includes(algorithmKey)) return;
    if (apiLoading) return;

    handleRunAnalysis();
  }

  // ========================================
  // 8. DISTRIBUTION FUNCTIONS
  // ========================================

  function handleCreateDistribution(result) {
    const alreadyDistributed = distributions.some(
      (distribution) => distribution.matchId === result.id
    );

    if (alreadyDistributed) {
      window.alert(
        "This match has already been added to Distribution."
      );
      return;
    }

    const newDistribution = {
      id: Date.now(),
      matchId: result.id,
      providerId: result.providerId,
      recipientId: result.recipientId,
      providerName: result.providerName,
      recipientName: result.recipientName,
      food: result.food,
      quantity: result.matchedQuantity,
      location: result.location,
      status: "Pending",
    };

    setDistributions((previousDistributions) => [
      ...previousDistributions,
      newDistribution,
    ]);
  }

  function handleCompleteDistribution(distributionId) {
    setDistributions((previousDistributions) =>
      previousDistributions.map((distribution) =>
        distribution.id === distributionId
          ? { ...distribution, status: "Completed" }
          : distribution
      )
    );
  }

  function handleDeleteDistribution(distributionId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this distribution?"
    );

    if (!confirmed) return;

    setDistributions((previousDistributions) =>
      previousDistributions.filter(
        (distribution) => distribution.id !== distributionId
      )
    );
  }

  // ========================================
  // 9. MAIN APPLICATION UI
  // ========================================

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      {/* SIDEBAR */}
      <aside className="fixed left-0 top-0 flex h-screen w-64 flex-col bg-white p-6 shadow-sm">
        <h1 className="mb-10 text-2xl font-bold text-green-700">
          RePlate AI
        </h1>

        <nav className="space-y-2">
          {menuItems.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setActivePage(item);
                setShowForm(false);
                setShowRecipientForm(false);
              }}
              className={`w-full rounded-xl px-4 py-3 text-left transition ${
                activePage === item
                  ? "bg-green-100 font-semibold text-green-800"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {item}
            </button>
          ))}
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="ml-64 p-8">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">Welcome to</p>
            <h2 className="text-2xl font-bold">{activePage}</h2>
          </div>

          <div className="rounded-full bg-green-100 px-4 py-2 text-sm font-medium text-green-800">
            Admin
          </div>
        </header>

        {/* DASHBOARD */}
        {activePage === "Dashboard" ? (
          <Dashboard
            providers={providers}
            recipients={recipients}
            distributions={distributions}
          />
        ) : activePage === "Providers" ? (
          /* PROVIDERS */
          <Providers
            providers={providers}
            showForm={showForm}
            setShowForm={setShowForm}
            formData={formData}
            handleAddProvider={handleAddProvider}
            handleInputChange={handleInputChange}
            handleDeleteProvider={handleDeleteProvider}
          />
        ) : activePage === "Recipients" ? (
          /* RECIPIENTS */
          <Recipients
            recipients={recipients}
            showRecipientForm={showRecipientForm}
            setShowRecipientForm={setShowRecipientForm}
            recipientFormData={recipientFormData}
            handleAddRecipient={handleAddRecipient}
            handleRecipientInputChange={handleRecipientInputChange}
            handleDeleteRecipient={handleDeleteRecipient}
            apiResults={apiResults}
          />
        ) : activePage === "AI Analysis" ? (
          /* AI ANALYSIS */
          <AIAnalysis
            providers={providers}
            recipients={recipients}
            analysisResults={analysisResults}
            handleRunAnalysis={handleRunAnalysis}
            apiResults={apiResults}
            apiLoading={apiLoading}
            apiError={apiError}
            algorithmStates={algorithmStates}
            handleRetryAlgorithm={handleRetryAlgorithm}
          />
        ) : activePage === "Distribution" ? (
          /* DISTRIBUTION */
          <Distribution
            distributions={distributions}
            analysisResults={analysisResults}
            handleCreateDistribution={handleCreateDistribution}
            handleCompleteDistribution={handleCompleteDistribution}
            handleDeleteDistribution={handleDeleteDistribution}
          />
        ) : (
          /* FALLBACK */
          <section className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
            <h3 className="text-xl font-semibold">{activePage}</h3>
            <p className="mt-2 text-gray-500">
              This page is under development.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
