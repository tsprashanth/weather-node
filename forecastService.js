/**
 * NWS Forecast Service
 *
 * Calls the National Weather Service API to retrieve forecasts.
 *
 * NWS API flow:
 *   1. GET /points/{lat},{lon}  -> returns metadata including a forecast URL
 *   2. GET {forecastUrl}        -> returns period-based forecasts (Today, Tonight, etc.)
 *
 * Shortcuts / trade-offs:
 *   - No caching: The /points response is essentially static for a given coordinate and
 *     could be cached indefinitely. The forecast itself updates roughly hourly. In production
 *     we'd add an in-memory or Redis cache to reduce latency and NWS load.
 *   - No retry/circuit-breaker logic. NWS can be intermittent; we'd add something like
 *     cockatiel or p-retry in production.
 *   - Uses the built-in fetch API (Node 18+) — no extra HTTP library needed.
 *   - Temperature thresholds are subjective: >=85°F = hot, <=50°F = cold, else moderate.
 */

const NWS_BASE = "https://api.weather.gov";

const NWS_HEADERS = {
  "User-Agent": "(weather-service, contact@example.com)",
  Accept: "application/geo+json",
};

const HOT_THRESHOLD_F = 85;
const COLD_THRESHOLD_F = 50;

/**
 * Maps a temperature in Fahrenheit to a human-readable characterization.
 *
 * Thresholds:
 *   - Hot:      >= 85°F  (feels like a warm summer day)
 *   - Cold:     <= 50°F  (you'd want a jacket)
 *   - Moderate: everything in between
 */
function characterizeTemperature(temperatureF) {
  if (temperatureF >= HOT_THRESHOLD_F) return "hot";
  if (temperatureF <= COLD_THRESHOLD_F) return "cold";
  return "moderate";
}

/**
 * Calls GET /points/{lat},{lon} and extracts the forecast URL.
 */
async function resolveForecastUrl(latitude, longitude) {
  const url = `${NWS_BASE}/points/${latitude.toFixed(4)},${longitude.toFixed(4)}`;
  const res = await fetch(url, { headers: NWS_HEADERS });

  if (!res.ok) {
    throw new NwsError(
      `Failed to resolve grid point from NWS (HTTP ${res.status}). ` +
        "The coordinates may be outside US coverage."
    );
  }

  const data = await res.json();
  const forecastUrl = data?.properties?.forecast;

  if (!forecastUrl) {
    throw new NwsError(
      "NWS did not return a forecast URL for the given coordinates."
    );
  }

  return forecastUrl;
}

/**
 * Fetches the forecast for today at the given coordinates.
 *
 * Returns the first forecast period (typically "Today", "This Afternoon", or "Tonight").
 * Shortcut: A production version might let callers specify which period they want,
 * or return both daytime and nighttime forecasts.
 */
async function getForecast(latitude, longitude) {
  const forecastUrl = await resolveForecastUrl(latitude, longitude);

  const res = await fetch(forecastUrl, { headers: NWS_HEADERS });
  if (!res.ok) {
    throw new NwsError(`Failed to fetch forecast from NWS (HTTP ${res.status}).`);
  }

  const data = await res.json();
  const periods = data?.properties?.periods;

  if (!periods || periods.length === 0) {
    throw new NwsError("NWS returned no forecast periods.");
  }

  // The first period is always the current/next period
  const today = periods[0];

  return {
    latitude,
    longitude,
    shortForecast: today.shortForecast,
    temperatureF: today.temperature,
    temperatureCharacterization: characterizeTemperature(today.temperature),
  };
}

class NwsError extends Error {
  constructor(message) {
    super(message);
    this.name = "NwsError";
  }
}

module.exports = { getForecast, characterizeTemperature, NwsError };
