// Helpers for the optional latitude / longitude fields in the Provider and Recipient forms.

/**
 * Reads the two text inputs. Both empty -> no coordinates (the backend then
 * uses the city name). Otherwise both must be valid numbers in range.
 */
export function parseCoordinates(latitudeText, longitudeText) {
  const latText = String(latitudeText ?? "").trim();
  const lngText = String(longitudeText ?? "").trim();

  if (!latText && !lngText) {
    return { ok: true, coordinates: {} };
  }

  if (!latText || !lngText) {
    return {
      ok: false,
      error: "Please enter both latitude and longitude, or leave both empty.",
    };
  }

  const latitude = Number(latText);
  const longitude = Number(lngText);

  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    return { ok: false, error: "Latitude must be a number between -90 and 90." };
  }

  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return {
      ok: false,
      error: "Longitude must be a number between -180 and 180.",
    };
  }

  return { ok: true, coordinates: { latitude, longitude } };
}

/** Text + colour classes for the "Map Position" column. */
export function describeMapPosition(item) {
  switch (item?.coordinatesSource) {
    case "provided":
      return {
        label: "Exact",
        className: "bg-green-50 text-green-700",
      };
    case "city_lookup":
      return {
        label: "City center",
        className: "bg-amber-50 text-amber-700",
      };
    default:
      return {
        label: "Not on map",
        className: "bg-gray-100 text-gray-500",
      };
  }
}
