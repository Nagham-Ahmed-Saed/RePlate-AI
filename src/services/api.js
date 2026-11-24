
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

export async function requestAPI(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorMessage = await response.text();

    throw new Error(
      errorMessage || `API Error: ${response.status}`
    );
  }

  return response.json();
}

export async function fetchAnalysis(data) {
  return requestAPI("/api/analysis/run", {
    method: "POST",
    body: JSON.stringify(data),
  });
}
