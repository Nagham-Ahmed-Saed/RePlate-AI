// All backend calls live here. The backend replies with the standard envelope
//   { success, data, error: { code, message, details }, meta }
// (see backend/docs/API_CONTRACT.md and utils/apiResponse.js).

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

export class ApiError extends Error {
  constructor(message, { code = "UNKNOWN_ERROR", status = 0, details = [] } = {}) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/** Sends a request and returns the full envelope. Throws ApiError on any failure. */
export async function requestAPI(endpoint, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError(
      "Cannot reach the server. Make sure the backend is running and VITE_API_BASE_URL is correct.",
      { code: "NETWORK_ERROR" }
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // Non-JSON body: handled below.
  }

  if (!response.ok || payload?.success === false) {
    throw new ApiError(
      payload?.error?.message || `API Error: ${response.status}`,
      {
        code: payload?.error?.code || `HTTP_${response.status}`,
        status: response.status,
        details: payload?.error?.details || [],
      }
    );
  }

  if (payload === null || typeof payload !== "object") {
    throw new ApiError("The server returned an invalid response.", {
      code: "INVALID_RESPONSE",
      status: response.status,
    });
  }

  return payload;
}

/** Same as requestAPI but returns only `data`. */
async function requestData(endpoint, options) {
  const envelope = await requestAPI(endpoint, options);
  return envelope.data;
}

/** Readable text for alerts: message plus per-field problems, if any. */
export function describeError(error) {
  if (!error) return "Something went wrong.";

  const lines = [error.message || "Something went wrong."];

  if (Array.isArray(error.details)) {
    error.details.forEach((detail) => {
      if (detail?.field && detail?.message) {
        lines.push(`• ${detail.field}: ${detail.message}`);
      }
    });
  }

  return lines.join("\n");
}

const json = (method, body) => ({ method, body: JSON.stringify(body) });

// ---------------- Providers ----------------
export const fetchProviders = () => requestData("/api/providers");
export const createProvider = (provider) =>
  requestData("/api/providers", json("POST", provider));
export const deleteProvider = (id) =>
  requestData(`/api/providers/${id}`, { method: "DELETE" });

// ---------------- Recipients ----------------
export const fetchRecipients = () => requestData("/api/recipients");
export const createRecipient = (recipient) =>
  requestData("/api/recipients", json("POST", recipient));
export const deleteRecipient = (id) =>
  requestData(`/api/recipients/${id}`, { method: "DELETE" });

// ---------------- Distributions ----------------
export const fetchDistributions = () => requestData("/api/distributions");
export const createDistribution = (distribution) =>
  requestData("/api/distributions", json("POST", distribution));
export const completeDistribution = (id) =>
  requestData(`/api/distributions/${id}`, json("PATCH", { status: "Completed" }));
export const deleteDistribution = (id) =>
  requestData(`/api/distributions/${id}`, { method: "DELETE" });

// ---------------- AI analysis (returns the full envelope: data + meta) ----------------
export async function fetchAnalysis(data) {
  return requestAPI("/api/analysis/run", json("POST", data));
}
