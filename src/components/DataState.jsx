
import React from "react";

function DataState({
  loading = false,
  error = null,
  isEmpty = false,
  emptyMessage = "لا توجد بيانات متاحة حاليًا",
  onRetry,
  children,
}) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-gray-500">
        <div className="w-10 h-10 border-4 border-green-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p>جاري تحميل البيانات...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-10 px-4 rounded-xl border border-red-200 bg-red-50">
        <p className="text-red-600 font-semibold mb-2">
          حدث خطأ أثناء تحميل البيانات
        </p>
        <p className="text-sm text-red-500 mb-4">{error}</p>

        {onRetry && (
          <button
            onClick={onRetry}
            className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700"
          >
            حاول مرة أخرى
          </button>
        )}
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p className="text-lg mb-2">📭</p>
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return children;
}

export default DataState;
