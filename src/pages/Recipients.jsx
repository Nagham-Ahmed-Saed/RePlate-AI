import { describeMapPosition } from '../utils/coordinates'

export default function RecipientsPage({ recipients, showRecipientForm, setShowRecipientForm, recipientFormData, handleAddRecipient, handleRecipientInputChange, handleDeleteRecipient }) {
  function render() {
    return (
      <>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-semibold">Food Recipients</h3>
            <p className="mt-1 text-sm text-gray-500">
              Manage charities, care homes, and their food needs.
            </p>
          </div>

          <button
            onClick={() => setShowRecipientForm(!showRecipientForm)}
            className="rounded-xl bg-green-700 px-5 py-3 font-medium text-white transition hover:bg-green-800"
          >
            {showRecipientForm ? 'Cancel' : '+ Add Recipient'}
          </button>
        </div>

        {showRecipientForm && (
          <form
            onSubmit={handleAddRecipient}
            className="mb-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
          >
            <h4 className="mb-5 text-lg font-semibold">
              Add New Recipient
            </h4>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-gray-700">
                Organization Name
                <input
                  required
                  name="name"
                  value={recipientFormData.name}
                  onChange={handleRecipientInputChange}
                  placeholder="e.g. Hope Charity"
                  className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2.5 font-normal outline-none focus:border-green-600"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Organization Type
                <select
                  name="type"
                  value={recipientFormData.type}
                  onChange={handleRecipientInputChange}
                  className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-green-600"
                >
                  <option>Charity</option>
                  <option>Care Home</option>
                  <option>Community Kitchen</option>
                  <option>Other</option>
                </select>
              </label>

              <label className="text-sm font-medium text-gray-700">
                Location
                <input
                  required
                  name="location"
                  value={recipientFormData.location}
                  onChange={handleRecipientInputChange}
                  placeholder="e.g. Tanta"
                  className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2.5 font-normal outline-none focus:border-green-600"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Food Needed
                <input
                  required
                  name="food"
                  value={recipientFormData.food}
                  onChange={handleRecipientInputChange}
                  placeholder="e.g. Cooked meals"
                  className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2.5 font-normal outline-none focus:border-green-600"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Quantity Needed (kg)
                <input
                  required
                  min="1"
                  type="number"
                  name="quantity"
                  value={recipientFormData.quantity}
                  onChange={handleRecipientInputChange}
                  placeholder="e.g. 30"
                  className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2.5 font-normal outline-none focus:border-green-600"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Needed By
                <input
                  required
                  type="date"
                  name="neededBy"
                  value={recipientFormData.neededBy}
                  onChange={handleRecipientInputChange}
                  className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2.5 font-normal outline-none focus:border-green-600"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Latitude (optional)
                <input
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  name="latitude"
                  value={recipientFormData.latitude}
                  onChange={handleRecipientInputChange}
                  placeholder="e.g. 30.7865"
                  className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2.5 font-normal outline-none focus:border-green-600"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Longitude (optional)
                <input
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  name="longitude"
                  value={recipientFormData.longitude}
                  onChange={handleRecipientInputChange}
                  placeholder="e.g. 31.0004"
                  className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2.5 font-normal outline-none focus:border-green-600"
                />
              </label>

              <p className="text-xs text-gray-500 sm:col-span-2">
                Leave latitude and longitude empty to place this on the map
                by city name (approximate). Enter both for an exact position,
                e.g. copy them from Google Maps.
              </p>
            </div>

            <button
              type="submit"
              className="mt-5 rounded-xl bg-green-700 px-5 py-3 font-medium text-white transition hover:bg-green-800"
            >
              Save Recipient
            </button>
          </form>
        )}

        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="px-5 py-4 font-medium">Organization</th>
                <th className="px-5 py-4 font-medium">Type</th>
                <th className="px-5 py-4 font-medium">Location</th>
                <th className="px-5 py-4 font-medium">Food Needed</th>
                <th className="px-5 py-4 font-medium">Quantity</th>
                <th className="px-5 py-4 font-medium">Needed By</th>
                <th className="px-5 py-4 font-medium">Map Position</th>
                <th className="px-5 py-4 font-medium">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {recipients.map((recipient) => (
                <tr key={recipient.id} className="text-gray-700">
                  <td className="px-5 py-4 font-medium">{recipient.name}</td>
                  <td className="px-5 py-4">{recipient.type}</td>
                  <td className="px-5 py-4">{recipient.location}</td>
                  <td className="px-5 py-4">{recipient.food}</td>
                  <td className="px-5 py-4">{recipient.quantity} kg</td>
                  <td className="px-5 py-4">{recipient.neededBy}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${describeMapPosition(recipient).className}`}
                    >
                      {describeMapPosition(recipient).label}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => handleDeleteRecipient(recipient.id)}
                      className="rounded-lg bg-red-50 px-3 py-2 font-medium text-red-600 transition hover:bg-red-100"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {recipients.length === 0 && (
            <p className="p-8 text-center text-gray-500">
              No recipients added yet.
            </p>
          )}
        </div>
      </>
    )
  }

  return render()
}
