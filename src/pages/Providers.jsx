export default function ProvidersPage({ providers, showForm, setShowForm, formData, handleAddProvider, handleInputChange, handleDeleteProvider }) {
  function render() {
    return (
      <>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-semibold">Food Providers</h3>
            <p className="mt-1 text-sm text-gray-500">
              Manage restaurants, hotels, and their available food.
            </p>
          </div>

          <button
            onClick={() => setShowForm(!showForm)}
            className="rounded-xl bg-green-700 px-5 py-3 font-medium text-white transition hover:bg-green-800"
          >
            {showForm ? 'Cancel' : '+ Add Provider'}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleAddProvider}
            className="mb-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
          >
            <h4 className="mb-5 text-lg font-semibold">
              Add New Provider
            </h4>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-gray-700">
                Provider Name
                <input
                  required
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g. Green Restaurant"
                  className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2.5 font-normal outline-none focus:border-green-600"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Provider Type
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleInputChange}
                  className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-green-600"
                >
                  <option>Restaurant</option>
                  <option>Hotel</option>
                  <option>Bakery</option>
                  <option>Supermarket</option>
                </select>
              </label>

              <label className="text-sm font-medium text-gray-700">
                Location
                <input
                  required
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  placeholder="e.g. Tanta"
                  className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2.5 font-normal outline-none focus:border-green-600"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Food Available
                <input
                  required
                  name="food"
                  value={formData.food}
                  onChange={handleInputChange}
                  placeholder="e.g. Cooked meals"
                  className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2.5 font-normal outline-none focus:border-green-600"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Quantity (kg)
                <input
                  required
                  min="1"
                  type="number"
                  name="quantity"
                  value={formData.quantity}
                  onChange={handleInputChange}
                  placeholder="e.g. 20"
                  className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2.5 font-normal outline-none focus:border-green-600"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Safe Until
                <input
                  required
                  type="date"
                  name="expiry"
                  value={formData.expiry}
                  onChange={handleInputChange}
                  className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2.5 font-normal outline-none focus:border-green-600"
                />
              </label>
            </div>

            <button
              type="submit"
              className="mt-5 rounded-xl bg-green-700 px-5 py-3 font-medium text-white transition hover:bg-green-800"
            >
              Save Provider
            </button>
          </form>
        )}

        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="px-5 py-4 font-medium">Provider</th>
                <th className="px-5 py-4 font-medium">Type</th>
                <th className="px-5 py-4 font-medium">Location</th>
                <th className="px-5 py-4 font-medium">Food</th>
                <th className="px-5 py-4 font-medium">Quantity</th>
                <th className="px-5 py-4 font-medium">Safe Until</th>
                <th className="px-5 py-4 font-medium">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {providers.map((provider) => (
                <tr key={provider.id} className="text-gray-700">
                  <td className="px-5 py-4 font-medium">{provider.name}</td>
                  <td className="px-5 py-4">{provider.type}</td>
                  <td className="px-5 py-4">{provider.location}</td>
                  <td className="px-5 py-4">{provider.food}</td>
                  <td className="px-5 py-4">{provider.quantity} kg</td>
                  <td className="px-5 py-4">{provider.expiry}</td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => handleDeleteProvider(provider.id)}
                      className="rounded-lg bg-red-50 px-3 py-2 font-medium text-red-600 transition hover:bg-red-100"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {providers.length === 0 && (
            <p className="p-8 text-center text-gray-500">
              No providers added yet.
            </p>
          )}
        </div>
      </>
    )
  }

  return render()
}
