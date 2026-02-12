/**
 * Weather Forecast HTTP Server
 *
 * Exposes GET /forecast?latitude={lat}&longitude={lon}
 *
 * Shortcuts / Notes:
 *   - No auth/rate-limiting on our server.
 *   - Error handling is basic — we surface NWS error messages but a production
 *     service would have structured logging, correlation IDs, etc.
 *   - Single-process; production would use cluster mode or a process manager.
 */

const express = require("express");
const { getForecast, NwsError } = require("./forecastService");

const app = express();
const PORT = process.env.PORT || 8080;

/**
 * GET /forecast?latitude={lat}&longitude={lon}
 *
 * Returns the short forecast and temperature characterization for today.
 *
 * Example:
 *   GET /forecast?latitude=39.7456&longitude=-97.0892
 *
 *   {
 *     "latitude": 39.7456,
 *     "longitude": -97.0892,
 *     "shortForecast": "Mostly Sunny",
 *     "temperatureF": 72,
 *     "temperatureCharacterization": "moderate"
 *   }
 *
 * Note: The NWS API only covers US locations.
 */
app.get("/forecast", async (req, res) => {
  const { latitude, longitude } = req.query;

  // Validate presence
  if (latitude === undefined || longitude === undefined) {
    return res
      .status(400)
      .json({ error: "Both 'latitude' and 'longitude' query parameters are required." });
  }

  const lat = parseFloat(latitude);
  const lon = parseFloat(longitude);

  // Validate numeric
  if (isNaN(lat) || isNaN(lon)) {
    return res
      .status(400)
      .json({ error: "latitude and longitude must be valid numbers." });
  }

  // Validate range
  if (lat < -90 || lat > 90) {
    return res
      .status(400)
      .json({ error: "Latitude must be between -90 and 90." });
  }
  if (lon < -180 || lon > 180) {
    return res
      .status(400)
      .json({ error: "Longitude must be between -180 and 180." });
  }

  try {
    const forecast = await getForecast(lat, lon);
    return res.json(forecast);
  } catch (err) {
    if (err instanceof NwsError) {
      return res.status(502).json({ error: err.message });
    }
    console.error("Unexpected error:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
});

// Only start listening if this file is run directly (not imported for testing)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Weather service listening on http://localhost:${PORT}`);
    console.log(`Try: curl "http://localhost:${PORT}/forecast?latitude=39.7456&longitude=-97.0892"`);
  });
}

module.exports = app;
