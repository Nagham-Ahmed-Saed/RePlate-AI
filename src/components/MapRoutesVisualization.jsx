
import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

// --------------------------------------------------
// Demo Data
// Clearly marked as demonstration data.
// Replace with backend data when available.
// --------------------------------------------------

const DEMO_LOCATIONS = [
  {
    id: "p1",
    name: "Fresh Restaurant",
    type: "provider",
    latitude: 27.2579,
    longitude: 33.8116,
    address: "Hurghada, Egypt",
    availableFood: 120,
  },
  {
    id: "p2",
    name: "Food Donation Center",
    type: "provider",
    latitude: 27.265,
    longitude: 33.817,
    address: "Hurghada, Egypt",
    availableFood: 80,
  },
  {
    id: "r1",
    name: "Hope Charity",
    type: "recipient",
    latitude: 27.251,
    longitude: 33.805,
    address: "Hurghada, Egypt",
    requiredFood: 60,
  },
  {
    id: "r2",
    name: "Community Kitchen",
    type: "recipient",
    latitude: 27.27,
    longitude: 33.825,
    address: "Hurghada, Egypt",
    requiredFood: 50,
  },
];

const DEMO_ROUTES = [
  {
    id: "route1",
    name: "Route 1",
    path: ["p1", "r1"],
    distance: "3.2 km",
    duration: "12 min",
  },
  {
    id: "route2",
    name: "Route 2",
    path: ["p2", "r2"],
    distance: "2.8 km",
    duration: "10 min",
  },
];

// --------------------------------------------------
// Validate Coordinates
// --------------------------------------------------

function getCoordinates(location) {
  if (!location) return null;

  const latitude = Number(
    location.latitude ?? location.lat
  );

  const longitude = Number(
    location.longitude ?? location.lng ?? location.lon
  );

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return [latitude, longitude];
}

// --------------------------------------------------
// Custom Map Markers
// --------------------------------------------------

function createMarkerIcon(type) {
  const isProvider = type === "provider";

  const color = isProvider ? "#16a34a" : "#2563eb";
  const symbol = isProvider ? "🏪" : "❤️";

  return L.divIcon({
    className: "replate-map-marker",
    html: `
      <div style="
        width: 38px;
        height: 38px;
        background: white;
        border: 3px solid ${color};
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 19px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.25);
      ">
        ${symbol}
      </div>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -19],
  });
}

// --------------------------------------------------
// Automatically Fit Map Bounds
// --------------------------------------------------

function FitMapBounds({ positions }) {
  const map = useMap();

  useEffect(() => {
    if (positions.length === 0) return;

    if (positions.length === 1) {
      map.setView(positions[0], 14);
      return;
    }

    map.fitBounds(positions, {
      padding: [40, 40],
      maxZoom: 15,
    });
  }, [map, positions]);

  return null;
}

// --------------------------------------------------
// Main Component
// --------------------------------------------------

export default function MapRoutesVisualization({
  locations = null,
  routes = null,
  loading = false,
  error = null,
  demoMode = true,
}) {
  const [filter, setFilter] = useState("all");

  // Use demo data only when backend data is not supplied.
  const isDemo =
    demoMode &&
    locations == null &&
    routes == null;

  const availableLocations = useMemo(() => {
    const data = isDemo
      ? DEMO_LOCATIONS
      : Array.isArray(locations)
        ? locations
        : [];

    return data.map((location, index) => ({
      ...location,
      id: location.id ?? `location-${index}`,
      type: String(location.type ?? "")
        .toLowerCase()
        .replace(/s$/, ""),
      coordinates: getCoordinates(location),
    }));
  }, [locations, isDemo]);

  const availableRoutes = useMemo(() => {
    return isDemo
      ? DEMO_ROUTES
      : Array.isArray(routes)
        ? routes
        : [];
  }, [routes, isDemo]);

  // Filter locations.
  const filteredLocations = availableLocations.filter(
    (location) =>
      filter === "all" || location.type === filter
  );

  const validLocations = filteredLocations.filter(
    (location) => location.coordinates
  );

  // Convert route paths into geographic coordinates.
  const processedRoutes = useMemo(() => {
    return availableRoutes.map((route, index) => {
      const rawPath =
        route.coordinates ??
        route.path ??
        [];

      const positions = rawPath
        .map((point) => {
          // Coordinates supplied directly.
          if (typeof point === "object" && point !== null) {
            return getCoordinates(point);
          }

          // Location ID or name supplied by backend.
          const location = availableLocations.find(
            (item) =>
              String(item.id) === String(point) ||
              item.name === point
          );

          return location?.coordinates ?? null;
        })
        .filter(Boolean);

      return {
        ...route,
        id: route.id ?? `route-${index}`,
        positions,
      };
    });
  }, [availableRoutes, availableLocations]);

  const visibleRoutes = processedRoutes.filter(
    (route) => route.positions.length >= 2
  );

  // Include markers and route points in map bounds.
  const mapPositions = [
    ...validLocations.map(
      (location) => location.coordinates
    ),
    ...visibleRoutes.flatMap(
      (route) => route.positions
    ),
  ];

  const hasMapData = mapPositions.length > 0;

  const mapCenter = hasMapData
    ? mapPositions[0]
    : [27.2579, 33.8116];

  const providerCount = availableLocations.filter(
    (location) => location.type === "provider"
  ).length;

  const recipientCount = availableLocations.filter(
    (location) => location.type === "recipient"
  ).length;

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">

      {/* Header */}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

        <div>
          <h3 className="text-xl font-bold text-gray-800">
            Map & Delivery Routes
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Interactive geographic visualization of food
            providers, recipients and optimized delivery routes.
          </p>
        </div>

        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
          {isDemo ? "Demo Mode" : "Geographic Map"}
        </span>

      </div>

      {/* Demo Warning */}

      {isDemo && (
        <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Demo data is being displayed for testing.
          These locations and routes are not real delivery results.
        </div>
      )}

      {/* Statistics */}

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">

        <div className="rounded-xl bg-green-50 p-4">
          <p className="text-sm text-green-700">
            Food Providers
          </p>

          <p className="mt-1 text-2xl font-bold text-green-800">
            {providerCount}
          </p>
        </div>

        <div className="rounded-xl bg-blue-50 p-4">
          <p className="text-sm text-blue-700">
            Food Recipients
          </p>

          <p className="mt-1 text-2xl font-bold text-blue-800">
            {recipientCount}
          </p>
        </div>

        <div className="rounded-xl bg-purple-50 p-4">
          <p className="text-sm text-purple-700">
            Delivery Routes
          </p>

          <p className="mt-1 text-2xl font-bold text-purple-800">
            {visibleRoutes.length}
          </p>
        </div>

      </div>

      {/* Filters */}

      <div className="mb-4 flex flex-wrap gap-2">

        {[
          { id: "all", label: "All Locations" },
          { id: "provider", label: "Providers" },
          { id: "recipient", label: "Recipients" },
        ].map((item) => (

          <button
            key={item.id}
            onClick={() => setFilter(item.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              filter === item.id
                ? "bg-green-700 text-white"
                : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            {item.label}
          </button>

        ))}

      </div>

      {/* Map */}

      <div className="relative overflow-hidden rounded-xl border border-gray-200">

        {loading ? (

          <div className="flex min-h-[420px] flex-col items-center justify-center bg-gray-50">

            <div className="mb-4 h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-green-700" />

            <p className="font-medium text-gray-700">
              Loading Map Data...
            </p>

          </div>

        ) : error ? (

          <div className="flex min-h-[420px] flex-col items-center justify-center bg-red-50 p-6 text-center">

            <span className="text-4xl">⚠️</span>

            <h4 className="mt-3 font-semibold text-red-700">
              Unable to Load Map Data
            </h4>

            <p className="mt-2 text-sm text-red-600">
              {error}
            </p>

          </div>

        ) : !hasMapData ? (

          <div className="flex min-h-[420px] flex-col items-center justify-center bg-gray-50 p-6 text-center">

            <span className="text-5xl">🗺️</span>

            <h4 className="mt-4 font-semibold text-gray-700">
              No Geographic Data Available
            </h4>

            <p className="mt-2 max-w-md text-sm leading-6 text-gray-500">
              Locations with valid latitude and longitude
              coordinates will appear here when data becomes available.
            </p>

          </div>

        ) : (

          <MapContainer
            center={mapCenter}
            zoom={13}
            scrollWheelZoom={true}
            className="h-[420px] w-full z-0"
          >

            {/* OpenStreetMap Tiles */}

            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <FitMapBounds positions={mapPositions} />

            {/* Location Markers */}

            {validLocations.map((location) => (

              <Marker
                key={location.id}
                position={location.coordinates}
                icon={createMarkerIcon(location.type)}
              >

                <Popup>

                  <div className="min-w-[160px]">

                    <h4 className="font-bold text-gray-800">
                      {location.name || "Unnamed Location"}
                    </h4>

                    <p className="mt-1 text-sm text-gray-600">
                      {location.type}
                    </p>

                    {location.address && (
                      <p className="mt-1 text-xs text-gray-500">
                        {location.address}
                      </p>
                    )}

                    {location.availableFood != null && (
                      <p className="mt-2 text-sm text-green-700">
                        Available Food: {location.availableFood}
                      </p>
                    )}

                    {location.requiredFood != null && (
                      <p className="mt-2 text-sm text-blue-700">
                        Required Food: {location.requiredFood}
                      </p>
                    )}

                    <p className="mt-2 text-xs text-gray-500">
                      {location.coordinates.join(", ")}
                    </p>

                  </div>

                </Popup>

              </Marker>

            ))}

            {/* Delivery Route Lines */}

            {visibleRoutes.map((route, index) => (

              <Polyline
                key={route.id}
                positions={route.positions}
                pathOptions={{
                  color: [
                    "#9333ea",
                    "#ea580c",
                    "#0891b2",
                    "#db2777",
                  ][index % 4],
                  weight: 5,
                  opacity: 0.8,
                }}
              >

                <Popup>

                  <div>
                    <h4 className="font-bold">
                      {route.name || `Route ${index + 1}`}
                    </h4>

                    <p className="mt-2 text-sm">
                      Distance: {route.distance ?? "—"}
                    </p>

                    <p className="text-sm">
                      Duration: {route.duration ?? "—"}
                    </p>
                  </div>

                </Popup>

              </Polyline>

            ))}

          </MapContainer>

        )}

      </div>

      {/* Map Legend */}

      <div className="mt-5 flex flex-wrap gap-5">

        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span>🏪</span>
          Food Providers
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span>❤️</span>
          Food Recipients
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span className="text-purple-600">━━</span>
          Delivery Routes
        </div>

      </div>

      {/* Locations Without Coordinates */}

      {availableLocations.some(
        (location) => !location.coordinates
      ) && (

        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">

          <p className="text-sm font-medium text-amber-800">
            Some locations have missing or invalid coordinates.
          </p>

          <p className="mt-1 text-xs text-amber-700">
            These locations cannot be displayed on the map.
          </p>

        </div>

      )}

      {/* Delivery Routes Details */}

      <div className="mt-6 rounded-xl border border-gray-200 p-5">

        <div className="mb-4 flex items-center justify-between">

          <h4 className="font-semibold text-gray-800">
            Delivery Routes
          </h4>

          <span className="text-sm text-gray-500">
            {visibleRoutes.length} Routes
          </span>

        </div>

        {visibleRoutes.length === 0 ? (

          <div className="rounded-lg bg-gray-50 p-5 text-center">

            <p className="font-medium text-gray-600">
              No Valid Delivery Routes
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Routes need at least two valid geographic points
              to be displayed.
            </p>

          </div>

        ) : (

          <div className="space-y-3">

            {visibleRoutes.map((route, index) => (

              <div
                key={route.id}
                className="rounded-lg border border-gray-100 bg-gray-50 p-4"
              >

                <div className="flex flex-wrap items-center justify-between gap-2">

                  <p className="font-semibold text-gray-800">
                    {route.name || `Route ${index + 1}`}
                  </p>

                  <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-medium text-purple-700">
                    Route {index + 1}
                  </span>

                </div>

                <div className="mt-3 flex flex-wrap gap-5 text-sm text-gray-600">

                  <span>
                    📍 Distance: {route.distance ?? "—"}
                  </span>

                  <span>
                    ⏱️ Duration: {route.duration ?? "—"}
                  </span>

                  <span>
                    🛑 Stops: {route.positions.length}
                  </span>

                </div>

              </div>

            ))}

          </div>

        )}

      </div>

    </section>
  );
}
