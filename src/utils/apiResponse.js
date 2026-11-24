/**
 * Standard API response contract
 *
 * Success:
 * {
 *   success: true,
 *   data: {},
 *   error: null,
 *   meta: {}
 * }
 *
 * Error:
 * {
 *   success: false,
 *   data: null,
 *   error: {
 *     code: "ERROR_CODE",
 *     message: "Readable error message"
 *   },
 *   meta: {}
 * }
 */

export function createSuccessResponse(data, meta = {}) {
  return {
    success: true,
    data,
    error: null,
    meta,
  };
}

export function createErrorResponse(
  message = "Something went wrong.",
  code = "UNKNOWN_ERROR",
  meta = {}
) {
  return {
    success: false,
    data: null,
    error: {
      code,
      message,
    },
    meta,
  };
}

/**
 * Converts a response into a predictable frontend format.
 * Supports both the standard contract and a plain data object.
 */
export function normalizeApiResponse(response) {
  if (response == null) {
    return createErrorResponse(
      "No response was received.",
      "EMPTY_RESPONSE"
    );
  }

  if (response.success === true) {
    return {
      success: true,
      data: response.data ?? null,
      error: null,
      meta: response.meta ?? {},
    };
  }

  if (response.success === false) {
    return {
      success: false,
      data: null,
      error: {
        code: response.error?.code ?? "REQUEST_FAILED",
        message:
          response.error?.message ??
          "The request could not be completed.",
      },
      meta: response.meta ?? {},
    };
  }

  // Allows the frontend to use mock data or plain objects during development.
  return createSuccessResponse(response);
}

/**
 * Use this helper when converting an API response into AnalysisSection props.
 */
export function getAnalysisState(response, loading = false) {
  const normalized = normalizeApiResponse(response);

  return {
    loading,
    error: normalized.success ? null : normalized.error,
    hasResults: normalized.success && normalized.data != null,
    results: normalized.success ? normalized.data : null,
  };
}